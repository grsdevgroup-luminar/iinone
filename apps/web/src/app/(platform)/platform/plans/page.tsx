import Link from "next/link";
import { api, type Data } from "@/lib/api";
import type { BillingService } from "api/billing/billing.service";
import { MODULES, parseModules } from "@iinone/core/subscription";
import { Callout, PageHeader, Tag, fmtMoney } from "@/components/ui";
import { PlanForm } from "@/components/platform/PlanForm";

export const metadata = { title: "Plans" };

const limit = (n: number, what: string) => (n === 0 ? `Unlimited ${what}` : `${n} ${what}`);

export default async function PlansPage() {
  const { plans, stripeReady } = await api<Data<BillingService["plans"]>>("/platform/plans");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Plans"
        lead="What certification bodies subscribe to. Public plans appear on the pricing page; a private plan can be built for one body and assigned from its tenant page."
        actions={
          <Link href="/pricing" className="btn btn-quiet" target="_blank">
            View pricing page
          </Link>
        }
      />

      {!stripeReady && (
        <Callout tone="warn" title="Stripe is not connected yet">
          Plans work without it: new bodies get a trial and you can assign plans by hand. To take payments, set STRIPE_SECRET_KEY and
          STRIPE_BILLING_WEBHOOK_SECRET in the API&apos;s environment (see apps/api/.env.example). Products and prices are created in Stripe
          automatically on the first checkout.
        </Callout>
      )}

      {plans.length === 0 && (
        <Callout tone="info">
          No plans yet, so every body has full access with no billing. Create the first plan below; new sign-ups start a trial on the first
          public plan.
        </Callout>
      )}

      {plans.map((p) => (
        <details key={p.id} className="panel pc-disclosure">
          <summary className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{p.name}</span>
                {p.featured && <Tag pen="green">Recommended</Tag>}
                {!p.public && <Tag>Private</Tag>}
                {p.archived && <Tag pen="amber">Archived</Tag>}
              </div>
              <p className="mt-0.5 text-sm text-muted">
                {fmtMoney(p.monthlyPrice, p.currency)}/mo
                {p.yearlyPrice > 0 && ` · ${fmtMoney(p.yearlyPrice, p.currency)}/yr`} · {p.trialDays}-day trial ·{" "}
                {limit(p.maxStaff, "staff")} · {limit(p.maxClients, "clients")}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {parseModules(p.modules)
                  .map((m) => MODULES[m].label)
                  .join(" · ") || "Core only"}
              </p>
            </div>
            <span className="text-sm text-muted">
              {p._count.bodies} bod{p._count.bodies === 1 ? "y" : "ies"}
            </span>
            <span className="btn btn-sm btn-quiet">Edit</span>
          </summary>
          <div className="px-6 py-5">
            <PlanForm plan={p} />
          </div>
        </details>
      ))}

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">New plan</h2>
        </div>
        <div className="panel-body">
          <PlanForm />
        </div>
      </section>
    </div>
  );
}
