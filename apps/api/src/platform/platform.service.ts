import { BadRequestException, Injectable } from "@nestjs/common";
import type { Response } from "express";
import { bucket } from "@iinone/core/platform";
import { parseRoles } from "@iinone/core/domain";
import { AuthService } from "../auth/auth.service.js";
import type { Actor } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";

/**
 * The platform console: every certification body at once.
 *
 * This is the one service that reads across tenants, so it uses the unscoped
 * client on purpose and is reachable only through @PlatformOnly routes. Every
 * change it makes to a body is written into that body's own audit trail, so a
 * tenant can always see what the operator did to them.
 */

const DAY = 86_400_000;

const monthsAgo = (n: number, now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, 1));

const search = (q?: string) => q?.trim() || undefined;

/** What an operator may change on a tenant's profile. Billing and fee book stay with the tenant. */
export const EDITABLE = ["tradingName", "legalName", "email", "phone", "website", "country", "timeZone", "baseCurrency", "address"] as const;
export type BodyPatch = Partial<Record<(typeof EDITABLE)[number], string>>;

const validZone = (z: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: z });
    return true;
  } catch {
    return false;
  }
};

/** Sums money per currency. Bodies bill in their own currencies and there is no platform FX table. */
function byCurrency(rows: { amount: number; invoice: { currency: string } }[]) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.invoice.currency, (m.get(r.invoice.currency) ?? 0) + r.amount);
  return [...m].map(([currency, amount]) => ({ currency, amount })).sort((a, b) => b.amount - a.amount);
}

/** passwordHash marks people who joined before sign-in went passwordless. */
const NEVER_JOINED = { passwordHash: null, lastLoginAt: null };

@Injectable()
export class PlatformService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  // ponytail: series are bucketed in JS from raw timestamps. Fine to a few
  // hundred thousand rows; move to date_trunc GROUP BY when the logs outgrow it.
  async overview() {
    const now = new Date();
    const since30 = new Date(now.getTime() - 30 * DAY);
    const since12m = monthsAgo(11, now);
    const db = this.prisma;

    const [bodies, suspended, staff, clients, orgs, cycles, activeCerts, states, logs, newCycles, payments, active, recent, newBodies] =
      await Promise.all([
        db.certificationBody.count(),
        db.certificationBody.count({ where: { suspendedAt: { not: null } } }),
        db.user.count({ where: { NOT: { roles: { contains: "CLIENT" } } } }),
        db.user.count({ where: { roles: { contains: "CLIENT" } } }),
        db.organization.count(),
        db.certificationCycle.count(),
        db.certificate.count({ where: { status: "ACTIVE" } }),
        db.certificationCycle.groupBy({ by: ["state"], _count: { _all: true } }),
        db.auditLog.findMany({ where: { at: { gte: since30 } }, select: { at: true, bodyId: true } }),
        db.certificationCycle.findMany({ where: { createdAt: { gte: since12m } }, select: { createdAt: true } }),
        db.payment.findMany({
          where: { receivedAt: { gte: since12m } },
          select: { amount: true, receivedAt: true, invoice: { select: { currency: true } } },
        }),
        db.user.findMany({ where: { lastLoginAt: { gte: since30 } }, select: { id: true } }),
        db.certificationBody.findMany({
          orderBy: { createdAt: "desc" },
          take: 6,
          select: { id: true, tradingName: true, slug: true, country: true, createdAt: true, suspendedAt: true },
        }),
        db.certificationBody.findMany({ where: { createdAt: { gte: since12m } }, select: { createdAt: true } }),
      ]);

    const revenue = byCurrency(payments);
    // The chart plots one currency honestly rather than adding dollars to taka.
    const lead = revenue[0]?.currency ?? "AUD";

    const perBody = new Map<string, number>();
    for (const l of logs) perBody.set(l.bodyId, (perBody.get(l.bodyId) ?? 0) + 1);
    const busiest = [...perBody].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const names = await db.certificationBody.findMany({
      where: { id: { in: busiest.map(([id]) => id) } },
      select: { id: true, tradingName: true, slug: true },
    });

    return {
      totals: { bodies, suspended, staff, clients, orgs, cycles, activeCerts, activeUsers: active.length },
      activity: bucket(logs.map((l) => ({ at: l.at })), "day", 30, now),
      cyclesByMonth: bucket(newCycles.map((c) => ({ at: c.createdAt })), "month", 12, now),
      bodiesByMonth: bucket(newBodies.map((b) => ({ at: b.createdAt })), "month", 12, now),
      revenue,
      revenueCurrency: lead,
      revenueByMonth: bucket(
        payments.filter((p) => p.invoice.currency === lead).map((p) => ({ at: p.receivedAt, value: p.amount })),
        "month",
        12,
        now,
      ),
      states: states.map((s) => ({ state: s.state, count: s._count._all })).sort((a, b) => b.count - a.count),
      busiest: busiest.map(([id, events]) => ({ ...names.find((n) => n.id === id)!, events })),
      recent,
    };
  }

  async bodies(q?: string) {
    const term = search(q);
    const since = new Date(Date.now() - 14 * DAY);
    const [rows, last, logs] = await Promise.all([
      this.prisma.certificationBody.findMany({
        where: term
          ? {
              OR: ["tradingName", "legalName", "slug", "email", "country"].map((k) => ({
                [k]: { contains: term, mode: "insensitive" as const },
              })),
            }
          : {},
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          slug: true,
          tradingName: true,
          legalName: true,
          country: true,
          baseCurrency: true,
          createdAt: true,
          suspendedAt: true,
          subStatus: true,
          trialEndsAt: true,
          plan: { select: { name: true } },
          _count: { select: { users: true, organizations: true, cycles: true, certificates: true } },
        },
      }),
      this.prisma.auditLog.groupBy({ by: ["bodyId"], _max: { at: true } }),
      this.prisma.auditLog.findMany({ where: { at: { gte: since } }, select: { at: true, bodyId: true } }),
    ]);
    return rows.map((b) => ({
      ...b,
      lastActive: last.find((l) => l.bodyId === b.id)?._max.at ?? null,
      spark: bucket(
        logs.filter((l) => l.bodyId === b.id).map((l) => ({ at: l.at })),
        "day",
        14,
      ).map((x) => x.value),
    }));
  }

  async body(id: string) {
    const now = new Date();
    const db = this.prisma;
    const [body, users, logs, activity, states, payments, invoices] = await Promise.all([
      db.certificationBody.findUniqueOrThrow({
        where: { id },
        include: {
          plan: { select: { id: true, name: true, monthlyPrice: true, yearlyPrice: true, currency: true } },
          _count: {
            select: { users: true, organizations: true, cycles: true, certificates: true, invoices: true, appointments: true },
          },
        },
      }),
      db.user.findMany({
        where: { bodyId: id },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          roles: true,
          passwordHash: true,
          lastLoginAt: true,
        },
      }),
      db.auditLog.findMany({
        where: { bodyId: id },
        orderBy: { at: "desc" },
        take: 25,
        select: { id: true, action: true, detail: true, at: true, actor: { select: { name: true } } },
      }),
      db.auditLog.findMany({ where: { bodyId: id, at: { gte: new Date(now.getTime() - 90 * DAY) } }, select: { at: true } }),
      db.certificationCycle.groupBy({ by: ["state"], where: { bodyId: id }, _count: { _all: true } }),
      db.payment.findMany({
        where: { invoice: { bodyId: id } },
        select: { amount: true, invoice: { select: { currency: true } } },
      }),
      db.invoice.count({ where: { bodyId: id, status: { in: ["ISSUED", "PART_PAID"] } } }),
    ]);

    return {
      body,
      // The hash itself never leaves; only whether they have ever joined.
      users: users.map(({ passwordHash, ...u }) => ({ ...u, invited: !passwordHash && !u.lastLoginAt })),
      logs,
      activity: bucket(activity.map((a) => ({ at: a.at })), "day", 90, now),
      states: states.map((s) => ({ state: s.state, count: s._count._all })).sort((a, b) => b.count - a.count),
      collected: byCurrency(payments),
      openInvoices: invoices,
    };
  }

  async users(q?: string, invited = false) {
    const term = search(q);
    const rows = await this.prisma.user.findMany({
      where: {
        ...(invited ? NEVER_JOINED : {}),
        ...(term
          ? {
              OR: [
                { name: { contains: term, mode: "insensitive" } },
                { email: { contains: term, mode: "insensitive" } },
                { body: { tradingName: { contains: term, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: { name: "asc" },
      take: 60,
      select: {
        id: true,
        name: true,
        email: true,
        roles: true,
        body: { select: { id: true, tradingName: true, slug: true, suspendedAt: true } },
        lastLoginAt: true,
        passwordHash: true,
      },
    });
    // The hash itself never leaves; only whether they have ever joined.
    return rows.map(({ passwordHash, ...u }) => ({ ...u, invited: !passwordHash && !u.lastLoginAt }));
  }

  /** The console's status rail: the handful of numbers that say whether anything needs the operator now. */
  async pulse() {
    const now = new Date();
    const since7 = new Date(now.getTime() - 7 * DAY);
    const db = this.prisma;
    const [bodies, suspended, liveSessions, failedEmails, pendingEmails, pendingInvites] = await Promise.all([
      db.certificationBody.count(),
      db.certificationBody.count({ where: { suspendedAt: { not: null } } }),
      db.session.count({ where: { expiresAt: { gt: now } } }),
      db.emailMessage.count({ where: { status: "FAILED", createdAt: { gte: since7 } } }),
      db.emailMessage.count({ where: { status: "PENDING" } }),
      db.user.count({ where: NEVER_JOINED }),
    ]);
    return { bodies, suspended, liveSessions, failedEmails, pendingEmails, pendingInvites };
  }

  /** A tenant made by the operator: the founder gets an invite. */
  async createBody(input: { bodyName: string; name: string; email: string; slug?: string; country?: string; currency?: string }, op: Actor) {
    const user = await this.auth.createBody(input, op.email);
    await this.auth.sendInvite(user.id);
    return { id: user.bodyId };
  }

  async updateBody(id: string, patch: BodyPatch, op: Actor) {
    const data: BodyPatch = {};
    for (const k of EDITABLE) if (typeof patch[k] === "string") data[k] = patch[k]!.trim();
    if (data.tradingName === "") throw new BadRequestException("A tenant needs a trading name.");
    if (data.email && !data.email.includes("@")) throw new BadRequestException("That email address does not look right.");
    if (data.timeZone !== undefined && !validZone(data.timeZone)) throw new BadRequestException("Choose a time zone like Australia/Sydney.");
    if (data.baseCurrency !== undefined && !/^[A-Z]{3}$/.test(data.baseCurrency))
      throw new BadRequestException("Use a three-letter currency code like AUD.");

    const before = await this.prisma.certificationBody.findUniqueOrThrow({ where: { id } });
    const changed = (Object.keys(data) as (keyof BodyPatch)[]).filter((k) => before[k] !== data[k]);
    if (!changed.length) return;
    await this.prisma.certificationBody.update({ where: { id }, data });
    await this.log(id, op, "profile edited", changed.map((k) => `${k}: “${before[k]}” → “${data[k]}”`).join("; "));
  }

  /** Staff roles only: who is a client is decided by the portal invite, not here. */
  async setRoles(userId: string, roles: string[], op: Actor) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (u.roles.includes("CLIENT")) throw new BadRequestException("Client portal accounts have no staff roles.");
    const next = parseRoles(roles.join(",")).filter((r) => r !== "CLIENT");
    if (!next.length) throw new BadRequestException("Give this person at least one role.");
    const value = next.join(",");
    if (value === u.roles) return;
    await this.prisma.user.update({ where: { id: userId }, data: { roles: value } });
    await this.log(u.bodyId, op, "roles changed", `${u.email}: ${u.roles} → ${value}`);
  }

  /** Every tenant's trail in one stream, newest first. */
  audit(opts: { q?: string; body?: string; platform?: boolean }) {
    const term = search(opts.q);
    return this.prisma.auditLog.findMany({
      where: {
        ...(opts.body ? { bodyId: opts.body } : {}),
        ...(opts.platform ? { action: { startsWith: "Platform:" } } : {}),
        ...(term
          ? {
              OR: [
                { action: { contains: term, mode: "insensitive" as const } },
                { detail: { contains: term, mode: "insensitive" as const } },
                { body: { tradingName: { contains: term, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      },
      orderBy: { at: "desc" },
      take: 150,
      select: {
        id: true,
        action: true,
        detail: true,
        at: true,
        actor: { select: { name: true } },
        body: { select: { id: true, tradingName: true, slug: true } },
      },
    });
  }

  sessions() {
    return this.prisma.session.findMany({
      where: { expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        user: { select: { id: true, name: true, email: true, body: { select: { id: true, tradingName: true, slug: true } } } },
      },
    });
  }

  async revokeSession(id: string, op: Actor) {
    const s = await this.prisma.session.findUniqueOrThrow({ where: { id }, include: { user: true } });
    await this.prisma.session.delete({ where: { id } });
    await this.log(s.user.bodyId, op, "session ended", s.user.email);
  }

  /** The outbox across tenants. The rendered HTML stays out: subject, recipient and outcome are what support needs. */
  emails(status?: string) {
    return this.prisma.emailMessage.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: "desc" },
      take: 150,
      select: {
        id: true,
        to: true,
        subject: true,
        kind: true,
        status: true,
        provider: true,
        error: true,
        createdAt: true,
        sentAt: true,
        body: { select: { id: true, tradingName: true, slug: true } },
      },
    });
  }

  /** What the operator did, in the tenant's own trail. No actorId: the operator is not one of their people. */
  private log(bodyId: string, op: Actor, action: string, detail = "") {
    return this.prisma.auditLog.create({
      data: { bodyId, action: `Platform: ${action}`, detail: [detail, `by ${op.email}`].filter(Boolean).join(" — ") },
    });
  }

  async suspend(id: string, reason: string, op: Actor) {
    if (!reason.trim()) throw new BadRequestException("Say why the account is being suspended.");
    await this.prisma.$transaction([
      this.prisma.certificationBody.update({ where: { id }, data: { suspendedAt: new Date(), suspendReason: reason.trim() } }),
      // Everyone out now, not when their cookie happens to expire.
      this.prisma.session.deleteMany({ where: { user: { bodyId: id } } }),
    ]);
    await this.log(id, op, "account suspended", reason.trim());
  }

  async reactivate(id: string, op: Actor) {
    await this.prisma.certificationBody.update({ where: { id }, data: { suspendedAt: null, suspendReason: "" } });
    await this.log(id, op, "account reactivated");
  }

  async resendInvite(userId: string, op: Actor) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await this.auth.sendInvite(u.id);
    await this.log(u.bodyId, op, "invite resent", u.email);
  }

  async signOut(userId: string, op: Actor) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const { count } = await this.prisma.session.deleteMany({ where: { userId } });
    await this.log(u.bodyId, op, "signed out of every device", u.email);
    return { count };
  }

  /** Support: become this person. The operator's own session is replaced, so signing out ends it. */
  async impersonate(userId: string, op: Actor, res: Response) {
    const u = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { body: { select: { suspendedAt: true } } },
    });
    if (u.body.suspendedAt) throw new BadRequestException("This account is suspended. Reactivate it first.");
    await this.log(u.bodyId, op, "support signed in as", u.email);
    await this.auth.startSession(res, u.id, true);
    return { home: u.roles.includes("CLIENT") ? "/portal" : "/work" };
  }
}
