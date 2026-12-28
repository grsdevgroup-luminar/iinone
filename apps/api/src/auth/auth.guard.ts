import {
  BadRequestException,
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request } from "express";
import { hashToken } from "@iinone/core/auth";
import { parseRoles, type Role } from "@iinone/core/domain";
import { isSuperAdmin } from "@iinone/core/platform";
import { safeZone } from "@iinone/core/timezone";
import { entitlement, MODULES, type Entitlement, type ModuleKey } from "@iinone/core/subscription";
import { PrismaService } from "../prisma/prisma.service.js";

export const SESSION_COOKIE = "session";

/** The operator's address is never handed to a tenant account, so it cannot be confused with one. */
export function refuseOperatorEmail(email: string) {
  if (isSuperAdmin(email, process.env.SUPER_ADMIN_EMAIL)) throw new BadRequestException("That email address is reserved.");
}

/**
 * The platform operator is not a user: SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD
 * in the env are the whole account, and either one left blank switches it off.
 * They sign in with an emailed code like everyone else; the password is never
 * typed, it only signs the session.
 * Its session is a signed cookie, not a Session row, so changing either value
 * signs it out everywhere.
 * ponytail: the password is also the signing key, so a stolen cookie can be
 * guessed against offline; use a long random password, or add a separate
 * SESSION_SECRET if that ever matters.
 */
const OPERATOR_TOKEN = "op.";
const OPERATOR_HOURS = 12;
const operatorEnv = () => {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = process.env.SUPER_ADMIN_PASSWORD ?? "";
  return email && password ? { email, password } : null;
};
const sign = (key: string, payload: string) => createHmac("sha256", key).update(payload).digest("base64url");
const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const isOperator = (email: string) => operatorEnv()?.email === email;

/** Only for an address whose emailed code has been checked. */
export function operatorSession(email: string) {
  const op = operatorEnv();
  if (!op || email !== op.email) return null;
  const expires = new Date(Date.now() + OPERATOR_HOURS * 3_600_000);
  return { token: `${OPERATOR_TOKEN}${expires.getTime()}.${sign(op.password, `${op.email}.${expires.getTime()}`)}`, expires };
}

function operatorActor(token: string): Actor | null {
  const op = operatorEnv();
  const [exp = "", sig = ""] = token.slice(OPERATOR_TOKEN.length).split(".");
  if (!op || !(Number(exp) > Date.now()) || !same(sig, sign(op.password, `${op.email}.${exp}`))) return null;
  return {
    id: "",
    name: "Platform operator",
    email: op.email,
    roles: [],
    bodyId: "",
    organizationId: null,
    timeZone: "",
    zone: "Australia/Sydney",
    bodyZone: "Australia/Sydney",
    currency: "AUD",
    activitySeenAt: null,
    superAdmin: true,
    plan: FULL_ACCESS,
  };
}

/** The operator, sweeps and anything else that is not a body's own session. */
export const FULL_ACCESS: Entitlement = entitlement({ subStatus: "ACTIVE", trialEndsAt: null }, null);

export type Actor = {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  /** The certification body this person belongs to. Every query is scoped to it. */
  bodyId: string;
  /** Set for CLIENT users. Every portal query is scoped to it. */
  organizationId: string | null;
  timeZone: string;
  /** The zone this person reads clock times in: their own, else the body's. */
  zone: string;
  /** The office's zone. What "today" means for every calendar date (todayIn(bodyZone)). */
  bodyZone: string;
  /** The body's base currency, for figures not tied to one invoice. */
  currency: string;
  activitySeenAt: Date | null;
  /** The platform operator (SUPER_ADMIN_EMAIL). Belongs to no body; sees every body through /platform. */
  superAdmin: boolean;
  /** What the body's subscription allows. The web reads it from /auth/me for nav and banners. */
  plan: Entitlement;
};

type AuthedRequest = Request & { actor?: Actor };

/** Opts a route out of the global session guard. */
export const Public = () => SetMetadata("public", true);

/**
 * Lets portal (CLIENT) users through. Everything else is staff-only by default,
 * so a forgotten decorator fails closed.
 */
export const ClientsAllowed = () => SetMetadata("clients", true);

/** Platform operators only. Reads across every body, so it is refused to everyone else. */
export const PlatformOnly = () => SetMetadata("platform", true);

/** The route belongs to a plan module. Public routes find the body from their :body or :slug param. */
export const Feature = (key: ModuleKey) => SetMetadata("feature", key);

/** Who am I, sign out: answered whatever the plan says, so the web can explain what is off. */
export const PlanExempt = () => SetMetadata("planExempt", true);

/** Still writable when the body's subscription has lapsed: paying is how they get out of read-only. */
export const BillingOpen = () => SetMetadata("billingOpen", true);

const PLAN_SELECT = { planId: true, subStatus: true, trialEndsAt: true, plan: { select: { modules: true, maxStaff: true, maxClients: true } } } as const;
const rulesOf = (b: { subStatus: string; trialEndsAt: Date | null; plan: { modules: string; maxStaff: number; maxClients: number } | null }) =>
  entitlement(b, b.plan);
const READS = new Set(["GET", "HEAD", "OPTIONS"]);

function enforce(plan: Entitlement, feature: ModuleKey | undefined, method: string, billingOpen: boolean) {
  if (feature && !plan.modules.includes(feature))
    throw new ForbiddenException(`${MODULES[feature].label} is not part of your plan. An admin can change plans under Settings → Subscription.`);
  if (plan.readOnly && !READS.has(method) && !billingOpen)
    throw new HttpException(
      "Your subscription has lapsed, so this account is read-only. An admin can subscribe under Settings → Subscription.",
      HttpStatus.PAYMENT_REQUIRED,
    );
}

/** Lets the operator through as well. The operator belongs to no body, so only routes that need none. */
export const OperatorAllowed = () => SetMetadata("operator", true);

export const need = (actor: Actor, roles: Role[], what: string) => {
  if (!roles.some((r) => actor.roles.includes(r)))
    throw new ForbiddenException(`${what} requires the ${roles.join(" or ")} role.`);
};

/** The signed-in person; only on routes the guard let through. */
export const CurrentActor = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthedRequest>().actor!,
);

/** Every route needs a live staff session unless marked @Public() or @ClientsAllowed(). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const meta = (key: string) => this.reflector.getAllAndOverride<boolean>(key, [ctx.getHandler(), ctx.getClass()]);
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const feature = this.reflector.getAllAndOverride<ModuleKey | undefined>("feature", [ctx.getHandler(), ctx.getClass()]);

    if (meta("public")) {
      // A public page of a body: gone if its plan lacks the module, and no new
      // bookings or enquiries while the body is read-only.
      const param = (k: string) => (typeof req.params?.[k] === "string" ? (req.params[k] as string) : undefined);
      const slug = param("body") ?? (feature ? param("slug") : undefined);
      if (!slug || (!feature && READS.has(req.method))) return true;
      const b = await this.prisma.certificationBody.findUnique({ where: { slug }, select: PLAN_SELECT });
      if (!b) return true; // the handler answers its own not-found
      const plan = rulesOf(b);
      if (feature && !plan.modules.includes(feature)) throw new NotFoundException();
      enforce(plan, undefined, param("body") ? req.method : "GET", false);
      return true;
    }

    const token: string | undefined = req.cookies?.[SESSION_COOKIE];
    if (!token) throw new UnauthorizedException();

    if (token.startsWith(OPERATOR_TOKEN)) {
      const op = operatorActor(token);
      if (!op) throw new UnauthorizedException();
      if (!meta("platform") && !meta("operator")) throw new ForbiddenException();
      req.actor = op;
      return true;
    }

    const s = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { include: { body: { select: { suspendedAt: true, timeZone: true, baseCurrency: true, ...PLAN_SELECT } } } } },
    });
    if (!s || s.expiresAt < new Date()) throw new UnauthorizedException();

    const u = s.user;
    // Suspension also deletes the body's sessions; this catches any minted since.
    if (u.body.suspendedAt) throw new UnauthorizedException();
    req.actor = {
      id: u.id,
      name: u.name,
      email: u.email,
      roles: parseRoles(u.roles),
      bodyId: u.bodyId,
      organizationId: u.organizationId,
      timeZone: u.timeZone,
      zone: safeZone(u.timeZone, safeZone(u.body.timeZone)),
      bodyZone: safeZone(u.body.timeZone),
      currency: u.body.baseCurrency,
      activitySeenAt: u.activitySeenAt,
      superAdmin: false,
      plan: rulesOf(u.body),
    };
    // Removing every role is how a person is deactivated; it has to mean something.
    if (req.actor.roles.length === 0) throw new ForbiddenException("This account has been deactivated.");
    if (meta("platform")) throw new ForbiddenException();
    if (req.actor.roles.includes("CLIENT") && !meta("clients")) throw new ForbiddenException();
    if (meta("planExempt")) return true;
    // A client signs in only through the portal; without it they have nothing here.
    if (req.actor.roles.includes("CLIENT")) enforce(req.actor.plan, "portal", req.method, meta("billingOpen"));
    enforce(req.actor.plan, feature, req.method, meta("billingOpen"));
    return true;
  }
}
