import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { appUrl } from "@iinone/core/routes";
import { verifyStripeSignature } from "@iinone/core/payments";
import { fromStripeStatus, parseModules, SUB_LABEL, SUB_STATUSES, type SubStatus } from "@iinone/core/subscription";
import { need, type Actor } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { billingReady, stripeApi, toMinor, type StripeSubscription } from "./stripe-api.js";

export type PlanInput = {
  name: string;
  description?: string;
  monthlyPrice: number;
  yearlyPrice?: number;
  currency?: string;
  trialDays?: number;
  modules?: string[];
  maxStaff?: number;
  maxClients?: number;
  public?: boolean;
  archived?: boolean;
  featured?: boolean;
  sortOrder?: number;
};

export type Interval = "month" | "year";

const DAY = 86_400_000;
const unix = (d: Date) => Math.floor(d.getTime() / 1000);
const fromUnix = (n: number | null | undefined) => (n ? new Date(n * 1000) : null);
/** A subscription Stripe is still charging (or about to). */
const LIVE = new Set<string>(["ACTIVE", "PAST_DUE", "TRIALING"]);

const PUBLIC_PLAN = {
  id: true,
  name: true,
  description: true,
  monthlyPrice: true,
  yearlyPrice: true,
  currency: true,
  trialDays: true,
  modules: true,
  maxStaff: true,
  maxClients: true,
  featured: true,
} as const;

/**
 * Platform subscriptions: what each certification body pays to use iinone.
 *
 * The operator builds plans in the console. Stripe products and prices are
 * created from a plan the first time someone checks out on it, so a plan can
 * be drafted before Stripe is configured. Stripe is the source of truth for
 * whether a body is paying; the webhook re-reads the subscription from Stripe
 * on every event and mirrors it onto the body, so events arriving out of
 * order or twice cannot leave the wrong state behind.
 */
@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  /* ---------------------------------------------------------------- plans */

  /** The pricing page and the body's plan picker. */
  publicPlans() {
    return this.prisma.plan.findMany({ where: { public: true, archived: false }, orderBy: [{ sortOrder: "asc" }, { monthlyPrice: "asc" }], select: PUBLIC_PLAN });
  }

  async plans() {
    const rows = await this.prisma.plan.findMany({
      orderBy: [{ archived: "asc" }, { sortOrder: "asc" }, { monthlyPrice: "asc" }],
      include: { _count: { select: { bodies: true } } },
    });
    return { plans: rows, stripeReady: billingReady() };
  }

  private clean(f: PlanInput) {
    const name = f.name.trim();
    if (!name) throw new BadRequestException("Give the plan a name.");
    const money = (n: number | undefined, what: string) => {
      const v = Number(n ?? 0);
      if (!Number.isFinite(v) || v < 0) throw new BadRequestException(`${what} must be zero or more.`);
      return Math.round(v * 100) / 100;
    };
    const whole = (n: number | undefined, what: string) => {
      const v = Number(n ?? 0);
      if (!Number.isInteger(v) || v < 0) throw new BadRequestException(`${what} must be a whole number, zero or more.`);
      return v;
    };
    const monthlyPrice = money(f.monthlyPrice, "The monthly price");
    if (monthlyPrice <= 0) throw new BadRequestException("Set a monthly price above zero. Use Complimentary on a tenant for free access.");
    const currency = (f.currency ?? "AUD").trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new BadRequestException("Use a three-letter currency code, like AUD.");
    return {
      name,
      description: (f.description ?? "").trim(),
      monthlyPrice,
      yearlyPrice: money(f.yearlyPrice, "The yearly price"),
      currency,
      trialDays: Math.min(whole(f.trialDays ?? 14, "Trial days"), 365),
      modules: parseModules((f.modules ?? []).join(",")).join(","),
      maxStaff: whole(f.maxStaff, "Staff limit"),
      maxClients: whole(f.maxClients, "Client limit"),
      public: f.public ?? true,
      archived: f.archived ?? false,
      featured: f.featured ?? false,
      sortOrder: whole(f.sortOrder, "Order"),
    };
  }

  createPlan(f: PlanInput) {
    return this.prisma.plan.create({ data: this.clean(f), select: { id: true } });
  }

  async updatePlan(id: string, f: PlanInput) {
    const before = await this.prisma.plan.findUnique({ where: { id } });
    if (!before) throw new NotFoundException();
    const data = this.clean(f);
    // Stripe prices cannot change. A new amount gets a new price at the next
    // checkout; bodies already subscribed keep paying the old one until moved.
    const sameCurrency = data.currency === before.currency;
    const stale = [
      !sameCurrency || data.monthlyPrice !== before.monthlyPrice ? before.stripeMonthlyPriceId : "",
      !sameCurrency || data.yearlyPrice !== before.yearlyPrice ? before.stripeYearlyPriceId : "",
    ].filter(Boolean);
    await this.prisma.plan.update({
      where: { id },
      data: {
        ...data,
        ...(stale.includes(before.stripeMonthlyPriceId) ? { stripeMonthlyPriceId: "" } : {}),
        ...(stale.includes(before.stripeYearlyPriceId) ? { stripeYearlyPriceId: "" } : {}),
      },
    });
    if (billingReady()) {
      // Best effort: Stripe's copy of the name, and old prices out of new checkouts.
      await Promise.allSettled([
        ...stale.map((p) => stripeApi(`prices/${p}`, { active: false })),
        before.stripeProductId && data.name !== before.name ? stripeApi(`products/${before.stripeProductId}`, { name: `iinone ${data.name}` }) : null,
      ]);
    }
  }

  /** The Stripe price for a plan and interval, created on first use. */
  private async priceFor(planId: string, interval: Interval) {
    let plan = await this.prisma.plan.findUniqueOrThrow({ where: { id: planId } });
    const amount = interval === "year" ? plan.yearlyPrice : plan.monthlyPrice;
    if (amount <= 0) throw new BadRequestException("This plan has no yearly price. Choose monthly.");
    // ponytail: two first checkouts at the same instant can each create a product; harmless, one is left unused.
    if (!plan.stripeProductId) {
      const product = await stripeApi<{ id: string }>("products", { name: `iinone ${plan.name}`, "metadata[planId]": plan.id });
      plan = await this.prisma.plan.update({ where: { id: plan.id }, data: { stripeProductId: product.id } });
    }
    const field = interval === "year" ? "stripeYearlyPriceId" : "stripeMonthlyPriceId";
    if (plan[field]) return plan[field];
    const price = await stripeApi<{ id: string }>("prices", {
      product: plan.stripeProductId,
      currency: plan.currency.toLowerCase(),
      unit_amount: toMinor(amount, plan.currency),
      "recurring[interval]": interval,
      "metadata[planId]": plan.id,
    });
    await this.prisma.plan.update({ where: { id: plan.id }, data: { [field]: price.id } });
    return price.id;
  }

  /* ------------------------------------------------------ the body's side */

  async subscription(actor: Actor) {
    const body = await this.prisma.certificationBody.findUniqueOrThrow({
      where: { id: actor.bodyId },
      select: {
        planId: true,
        plan: { select: PUBLIC_PLAN },
        subStatus: true,
        trialEndsAt: true,
        currentPeriodEnd: true,
        billingInterval: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
      },
    });
    const [plans, staff, clients] = await Promise.all([
      this.publicPlans(),
      this.prisma.user.count({ where: { bodyId: actor.bodyId, roles: { not: "" }, NOT: { roles: { contains: "CLIENT" } } } }),
      this.prisma.organization.count({ where: { bodyId: actor.bodyId } }),
    ]);
    // A custom plan the operator built for this body is offered alongside the public ones.
    const offered = body.plan && !plans.some((p) => p.id === body.plan!.id) ? [body.plan, ...plans] : plans;
    const { stripeCustomerId, stripeSubscriptionId, ...rest } = body;
    return {
      ...rest,
      hasBillingAccount: Boolean(stripeCustomerId),
      subscribed: Boolean(stripeSubscriptionId) && LIVE.has(body.subStatus),
      plans: offered,
      usage: { staff, clients },
      entitlement: actor.plan,
      stripeReady: billingReady(),
    };
  }

  /** Stripe Checkout for a first subscription, or a straight price swap for a body already paying. */
  async checkout(actor: Actor, planId: string, interval: Interval) {
    need(actor, ["ADMIN"], "Changing the subscription");
    if (!billingReady()) throw new BadRequestException("Online subscriptions are not switched on yet. Contact support to subscribe.");
    if (interval !== "month" && interval !== "year") throw new BadRequestException("Choose monthly or yearly.");
    const body = await this.prisma.certificationBody.findUniqueOrThrow({ where: { id: actor.bodyId } });
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan || plan.archived || (!plan.public && plan.id !== body.planId)) throw new BadRequestException("That plan is not available.");

    const price = await this.priceFor(plan.id, interval);

    if (body.stripeSubscriptionId && LIVE.has(body.subStatus)) {
      const sub = await stripeApi<StripeSubscription>(`subscriptions/${body.stripeSubscriptionId}`, {}, "GET");
      const item = sub.items.data[0];
      if (sub.status !== "canceled" && item) {
        await stripeApi(`subscriptions/${sub.id}`, {
          "items[0][id]": item.id,
          "items[0][price]": price,
          proration_behavior: "create_prorations",
          "metadata[planId]": plan.id,
          "metadata[bodyId]": body.id,
        });
        await this.sync(sub.id, body.id);
        return { url: null, done: `Moved to ${plan.name}, billed ${interval === "year" ? "yearly" : "monthly"}. The difference is prorated on your next invoice.` };
      }
    }

    let customer = body.stripeCustomerId;
    if (!customer) {
      const admin = await this.prisma.user.findUnique({ where: { id: actor.id }, select: { email: true } });
      const c = await stripeApi<{ id: string }>("customers", {
        name: body.legalName || body.tradingName,
        email: body.email || admin?.email,
        "metadata[bodyId]": body.id,
        "metadata[slug]": body.slug,
      });
      customer = c.id;
      await this.prisma.certificationBody.update({ where: { id: body.id }, data: { stripeCustomerId: customer } });
    }

    // Days left on the free trial carry over, so subscribing early costs nothing extra.
    const trialEnd = body.subStatus === "TRIALING" && body.trialEndsAt && body.trialEndsAt.getTime() > Date.now() + 2 * DAY ? unix(body.trialEndsAt) : undefined;
    const back = `${appUrl()}/settings/subscription`;
    const session = await stripeApi<{ url: string }>("checkout/sessions", {
      mode: "subscription",
      customer,
      client_reference_id: body.id,
      "line_items[0][price]": price,
      "line_items[0][quantity]": 1,
      allow_promotion_codes: true,
      success_url: `${back}?done=1`,
      cancel_url: back,
      "metadata[bodyId]": body.id,
      "subscription_data[metadata][bodyId]": body.id,
      "subscription_data[metadata][planId]": plan.id,
      "subscription_data[trial_end]": trialEnd,
    });
    return { url: session.url, done: null };
  }

  /** Stripe's hosted page for the card, invoices and cancelling. */
  async portal(actor: Actor) {
    need(actor, ["ADMIN"], "Managing billing");
    if (!billingReady()) throw new BadRequestException("Online subscriptions are not switched on yet.");
    const body = await this.prisma.certificationBody.findUniqueOrThrow({ where: { id: actor.bodyId }, select: { stripeCustomerId: true } });
    if (!body.stripeCustomerId) throw new BadRequestException("Subscribe to a plan first.");
    const s = await stripeApi<{ url: string }>("billing_portal/sessions", {
      customer: body.stripeCustomerId,
      return_url: `${appUrl()}/settings/subscription`,
    });
    return { url: s.url };
  }

  /* -------------------------------------------------------------- webhook */

  /** [status, text]. 400 only for a bad signature; anything authentic is acknowledged so Stripe stops retrying. */
  async webhook(raw: string, signature: string | null): Promise<[number, string]> {
    if (!verifyStripeSignature(raw, signature, process.env.STRIPE_BILLING_WEBHOOK_SECRET ?? "")) return [400, "Bad signature"];
    const event = JSON.parse(raw) as { type: string; data: { object: Record<string, any> } }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const o = event.data.object;
    let subId: string | undefined;
    let bodyHint: string | undefined;
    if (event.type === "checkout.session.completed" && o.mode === "subscription") {
      subId = o.subscription;
      bodyHint = o.metadata?.bodyId ?? o.client_reference_id;
    } else if (event.type.startsWith("customer.subscription.")) {
      subId = o.id;
      bodyHint = o.metadata?.bodyId;
    } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
      subId = o.subscription ?? o.parent?.subscription_details?.subscription;
    }
    if (!subId) return [200, "Ignored"];
    await this.sync(subId, bodyHint);
    return [200, "OK"];
  }

  /** Mirrors one Stripe subscription onto its body, re-read from Stripe rather than trusted from the event. */
  private async sync(subId: string, bodyHint?: string) {
    const sub = await stripeApi<StripeSubscription>(`subscriptions/${subId}`, {}, "GET");
    const bodyId = sub.metadata?.bodyId || bodyHint;
    const body =
      (bodyId && (await this.prisma.certificationBody.findUnique({ where: { id: bodyId } }))) ||
      (await this.prisma.certificationBody.findFirst({ where: { stripeCustomerId: sub.customer } }));
    if (!body) return;

    const status = fromStripeStatus(sub.status);
    // An old subscription ending must not cancel the newer one that replaced it.
    if (body.stripeSubscriptionId && body.stripeSubscriptionId !== sub.id && status === "CANCELED") return;

    const item = sub.items.data[0];
    const planId = item?.price.metadata?.planId || sub.metadata?.planId;
    const plan = planId ? await this.prisma.plan.findUnique({ where: { id: planId }, select: { id: true, name: true } }) : null;
    const data = {
      stripeCustomerId: sub.customer,
      stripeSubscriptionId: sub.id,
      ...(status ? { subStatus: status } : {}),
      ...(plan ? { planId: plan.id } : {}),
      currentPeriodEnd: fromUnix(sub.current_period_end ?? item?.current_period_end),
      billingInterval: item?.price.recurring?.interval ?? "",
      ...(sub.trial_end ? { trialEndsAt: fromUnix(sub.trial_end) } : {}),
    };
    await this.prisma.certificationBody.update({ where: { id: body.id }, data });
    if ((status && status !== body.subStatus) || (plan && plan.id !== body.planId))
      await this.prisma.auditLog.create({
        data: {
          bodyId: body.id,
          action: `Subscription: ${SUB_LABEL[status ?? (body.subStatus as SubStatus)] ?? body.subStatus}`,
          detail: [plan?.name, data.billingInterval && `billed ${data.billingInterval}ly`].filter(Boolean).join(", "),
        },
      });
  }

  /* --------------------------------------------------------- operator side */

  /** The founder's plan at signup: the one they picked on the pricing page, else the first public plan. */
  async startingPlan(planId?: string) {
    const plan =
      (planId && (await this.prisma.plan.findFirst({ where: { id: planId, public: true, archived: false } }))) ||
      (await this.prisma.plan.findFirst({ where: { public: true, archived: false }, orderBy: [{ sortOrder: "asc" }, { monthlyPrice: "asc" }] }));
    if (!plan) return {};
    return { planId: plan.id, subStatus: "TRIALING", trialEndsAt: new Date(Date.now() + plan.trialDays * DAY) };
  }

  /**
   * The operator moves a body between plans, extends a trial or makes it
   * complimentary. A body paying through Stripe is moved in Stripe too, so the
   * next webhook agrees with what was set here.
   */
  async setSubscription(bodyId: string, f: { planId?: string | null; subStatus?: string; trialEndsAt?: string | null }, op: Actor) {
    const body = await this.prisma.certificationBody.findUnique({ where: { id: bodyId } });
    if (!body) throw new NotFoundException();
    if (f.subStatus && !(SUB_STATUSES as readonly string[]).includes(f.subStatus)) throw new BadRequestException("Unknown status.");
    const plan = f.planId ? await this.prisma.plan.findUnique({ where: { id: f.planId } }) : null;
    if (f.planId && !plan) throw new BadRequestException("That plan does not exist.");
    let trialEndsAt: Date | null | undefined;
    if (f.trialEndsAt !== undefined) {
      trialEndsAt = f.trialEndsAt ? new Date(`${f.trialEndsAt.slice(0, 10)}T23:59:59Z`) : null;
      if (trialEndsAt && Number.isNaN(trialEndsAt.getTime())) throw new BadRequestException("Enter a real trial end date.");
    }

    const paying = Boolean(body.stripeSubscriptionId) && LIVE.has(body.subStatus);
    if (plan && plan.id !== body.planId && paying && billingReady()) {
      const interval: Interval = body.billingInterval === "year" && plan.yearlyPrice > 0 ? "year" : "month";
      const price = await this.priceFor(plan.id, interval);
      const sub = await stripeApi<StripeSubscription>(`subscriptions/${body.stripeSubscriptionId}`, {}, "GET");
      if (sub.items.data[0])
        await stripeApi(`subscriptions/${sub.id}`, {
          "items[0][id]": sub.items.data[0].id,
          "items[0][price]": price,
          proration_behavior: "create_prorations",
          "metadata[planId]": plan.id,
        });
    }

    await this.prisma.certificationBody.update({
      where: { id: bodyId },
      data: {
        ...(f.planId !== undefined ? { planId: plan?.id ?? null } : {}),
        ...(f.subStatus ? { subStatus: f.subStatus } : {}),
        ...(trialEndsAt !== undefined ? { trialEndsAt } : {}),
      },
    });
    const what = [
      f.planId !== undefined && (plan ? `plan ${plan.name}` : "no plan (full access)"),
      f.subStatus && f.subStatus !== body.subStatus && SUB_LABEL[f.subStatus as SubStatus],
      trialEndsAt && `trial to ${trialEndsAt.toISOString().slice(0, 10)}`,
    ].filter(Boolean);
    if (what.length)
      await this.prisma.auditLog.create({ data: { bodyId, action: "Platform: subscription changed", detail: `${what.join(", ")} — by ${op.email}` } });
  }
}
