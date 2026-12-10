/**
 * What a certification body's subscription lets it do. Pure: the API's guard
 * and the web's nav both read the same answer from here.
 *
 * A body with no plan predates subscriptions (or no plan exists yet): it keeps
 * full access, so turning billing on never locks out a running tenant.
 */

/** The areas a plan can switch on. Everything not listed here is core and always on. */
export const MODULES = {
  cases: { label: "Complaints & appeals", help: "Case register, plus the public and portal case forms." },
  appointments: { label: "Appointments & booking links", help: "Diary, shareable booking pages and client self-booking." },
  portal: { label: "Client portal", help: "Clients sign in to see their cycle, files, invoices and findings." },
  payments: { label: "Online invoice payments", help: "Pay links and card payments on invoices." },
  enquiry: { label: "Public enquiry form", help: "A public page that drops new leads on the sales board." },
  competence: { label: "Competence register", help: "Auditor allocations, witness audits and evaluations." },
  payouts: { label: "Auditor payouts", help: "Earnings and payout statements for contract auditors." },
} as const;

export type ModuleKey = keyof typeof MODULES;
export const MODULE_KEYS = Object.keys(MODULES) as ModuleKey[];

export const SUB_STATUSES = ["TRIALING", "ACTIVE", "PAST_DUE", "CANCELED", "COMPLIMENTARY"] as const;
export type SubStatus = (typeof SUB_STATUSES)[number];

export const SUB_LABEL: Record<SubStatus, string> = {
  TRIALING: "Trial",
  ACTIVE: "Active",
  PAST_DUE: "Payment overdue",
  CANCELED: "Cancelled",
  COMPLIMENTARY: "Complimentary",
};

export type PlanRules = { modules: string; maxStaff: number; maxClients: number };
export type BodySub = { subStatus: string; trialEndsAt: Date | string | null };

export type Entitlement = {
  /** No plan on file: full access, nothing to bill. */
  unmanaged: boolean;
  status: SubStatus;
  /** Signed in, can look and export, cannot change anything until they pay. */
  readOnly: boolean;
  modules: ModuleKey[];
  /** 0 means no limit. */
  maxStaff: number;
  maxClients: number;
  /** Whole days left on a trial; null when not on one. */
  trialDaysLeft: number | null;
};

const DAY = 86_400_000;

export const parseModules = (csv: string): ModuleKey[] =>
  [...new Set(csv.split(",").map((m) => m.trim()))].filter((m): m is ModuleKey => m in MODULES);

export function entitlement(body: BodySub, plan: PlanRules | null, now = new Date()): Entitlement {
  if (!plan)
    return { unmanaged: true, status: "ACTIVE", readOnly: false, modules: MODULE_KEYS, maxStaff: 0, maxClients: 0, trialDaysLeft: null };

  const status: SubStatus = (SUB_STATUSES as readonly string[]).includes(body.subStatus) ? (body.subStatus as SubStatus) : "TRIALING";
  const trialEnd = body.trialEndsAt ? new Date(body.trialEndsAt).getTime() : 0;
  const trialOver = status === "TRIALING" && trialEnd <= now.getTime();
  return {
    unmanaged: false,
    status,
    // PAST_DUE keeps working while Stripe retries the card; Stripe cancels when it gives up.
    readOnly: trialOver || status === "CANCELED",
    modules: parseModules(plan.modules),
    maxStaff: Math.max(0, plan.maxStaff),
    maxClients: Math.max(0, plan.maxClients),
    trialDaysLeft: status === "TRIALING" ? Math.max(0, Math.ceil((trialEnd - now.getTime()) / DAY)) : null,
  };
}

/** Whether one more of something fits under a limit. 0 is unlimited. */
export const hasRoom = (limit: number, used: number) => limit === 0 || used < limit;

/**
 * Stripe's subscription status, in ours. Null: a state that says nothing yet
 * (checkout still in progress), so the body keeps the status it has.
 */
export function fromStripeStatus(s: string): SubStatus | null {
  switch (s) {
    case "trialing":
      return "TRIALING";
    case "active":
      return "ACTIVE";
    case "past_due":
      return "PAST_DUE";
    case "canceled":
    case "unpaid":
    case "paused":
      return "CANCELED";
    default:
      return null;
  }
}
