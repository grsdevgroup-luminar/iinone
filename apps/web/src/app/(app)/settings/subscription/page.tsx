import { api, type Data } from "@/lib/api";
import type { BillingService } from "api/billing/billing.service";
import { MODULES, MODULE_KEYS, SUB_LABEL, parseModules, type SubStatus } from "@iinone/core/subscription";
import { canEditSettings } from "@iinone/core/settings-access";
import { currentActor } from "@/lib/session";
import { ActionForm } from "@/components/ActionForm";
import { billingPortal, checkout } from "@/app/billing-actions";
import { Callout, Tag, fmtDate, fmtMoney } from "@/components/ui";
import { Check } from "@/components/icons";
import { SUB_PEN } from "@/components/platform/SubscriptionPanel";

export const metadata = { title: "Subscription" };

const cap = (n: number) => (n === 0 ? "Unlimited" : String(n));

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ done?: string; changed?: string }> }) {
  const [{ done, changed }, actor, s] = await Promise.all([
    searchParams,
    currentActor(),
    api<Data<BillingService["subscription"]>>("/billing/subscription"),
  ]);
  const admin = canEditSettings(actor.roles) && actor.roles.includes("ADMIN");
  const e = s.entitlement;

  return (
    <div className="space-y-6">
      {done && <Callout tone="success" title="Thank you">Payment set up. It can take a few seconds for the status below to update.</Callout>}
      {changed && <Callout tone="success">Plan changed.</Callout>}
      {e.readOnly && (
        <Callout tone="danger" title="Your account is read-only">
          {s.subStatus === "TRIALING" ? "Your free trial has ended." : "Your subscription has ended."} Everything is still here to view and
          export. Choose a plan below to carry on working.
        </Callout>
      )}

      <section className="panel">
        <div className="panel-head flex-wrap gap-y-2">
          <div>
            <h2 className="panel-title flex flex-wrap items-center gap-2">
              {s.plan ? s.plan.name : "Full access"}
              {s.plan &&
                (e.readOnly ? (
                  <Tag pen="red">{s.subStatus === "TRIALING" ? "Trial ended" : "Ended"}</Tag>
                ) : (
                  <Tag pen={SUB_PEN[s.subStatus] ?? "muted"}>{SUB_LABEL[s.subStatus as SubStatus] ?? s.subStatus}</Tag>
                ))}
            </h2>
            <p className="stamp mt-0.5 whitespace-normal">
              {!s.plan
                ? "Your account is not on a plan. Nothing is billed."
                : s.subStatus === "TRIALING" && e.readOnly
                  ? `Your free trial ended${s.trialEndsAt ? ` on ${fmtDate(s.trialEndsAt)}` : ""}.`
                  : s.subStatus === "TRIALING" && e.trialDaysLeft !== null
                  ? `${e.trialDaysLeft} day${e.trialDaysLeft === 1 ? "" : "s"} left of your free trial${s.trialEndsAt ? `, ending ${fmtDate(s.trialEndsAt)}` : ""}.`
                  : s.subStatus === "COMPLIMENTARY"
                    ? "Provided free of charge."
                    : s.currentPeriodEnd
                      ? `Billed ${s.billingInterval === "year" ? "yearly" : "monthly"}. ${s.subStatus === "CANCELED" ? "Ended" : "Renews"} ${fmtDate(s.currentPeriodEnd)}.`
                      : ""}
            </p>
          </div>
          {admin && s.hasBillingAccount && s.stripeReady && (
            <ActionForm action={billingPortal}>
              <button type="submit" className="btn btn-quiet">
                Card, invoices &amp; cancelling
              </button>
            </ActionForm>
          )}
        </div>
        <dl className="panel-body grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="eyebrow">Staff seats</dt>
            <dd className="num mt-1 text-lg font-semibold text-ink">
              {s.usage.staff} <span className="text-sm font-normal text-muted">of {cap(e.maxStaff)}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Client organisations</dt>
            <dd className="num mt-1 text-lg font-semibold text-ink">
              {s.usage.clients} <span className="text-sm font-normal text-muted">of {cap(e.maxClients)}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Modules</dt>
            <dd className="mt-1 text-sm text-ink">{e.modules.length === MODULE_KEYS.length ? "All" : e.modules.map((m) => MODULES[m].label).join(", ") || "Core only"}</dd>
          </div>
        </dl>
      </section>

      {s.plans.length > 0 && (
        <section className="space-y-3">
          <h2 className="panel-title">{s.subscribed ? "Change plan" : "Choose a plan"}</h2>
          {!admin && <p className="text-sm text-muted">A Certification Administrator can change the plan.</p>}
          {admin && !s.stripeReady && <Callout tone="info">Online payment is not switched on yet. Contact iinone support to subscribe.</Callout>}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {s.plans.map((p) => {
              const current = p.id === s.planId && s.subscribed;
              const mods = new Set(parseModules(p.modules));
              return (
                <div key={p.id} className={`panel flex flex-col p-5 ${p.featured ? "ring-2 ring-primary" : ""}`}>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-ink">{p.name}</h3>
                    {current && <Tag pen="green">Current</Tag>}
                  </div>
                  {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                  <p className="mt-3 text-2xl font-semibold text-ink">
                    {fmtMoney(p.monthlyPrice, p.currency)}
                    <span className="text-sm font-normal text-muted"> /month</span>
                  </p>
                  {p.yearlyPrice > 0 && <p className="text-sm text-muted">or {fmtMoney(p.yearlyPrice, p.currency)} /year</p>}
                  <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                    <li>{cap(p.maxStaff)} staff seats</li>
                    <li>{cap(p.maxClients)} client organisations</li>
                    {MODULE_KEYS.filter((m) => mods.has(m)).map((m) => (
                      <li key={m} className="flex gap-2">
                        <Check size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden />
                        {MODULES[m].label}
                      </li>
                    ))}
                  </ul>
                  {admin && s.stripeReady && (
                    <ActionForm action={checkout} className="mt-5 flex flex-wrap gap-2">
                      <input type="hidden" name="planId" value={p.id} />
                      <button type="submit" name="interval" value="month" className="btn flex-1" disabled={current && s.billingInterval === "month"}>
                        {s.subscribed ? "Switch, monthly" : "Subscribe monthly"}
                      </button>
                      {p.yearlyPrice > 0 && (
                        <button type="submit" name="interval" value="year" className="btn btn-quiet flex-1" disabled={current && s.billingInterval === "year"}>
                          Yearly
                        </button>
                      )}
                    </ActionForm>
                  )}
                </div>
              );
            })}
          </div>
          <p className="help">Payment is handled by Stripe. Any free-trial days you have left carry over when you subscribe.</p>
        </section>
      )}
    </div>
  );
}
