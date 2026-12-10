import { entitlement, MODULES, SUB_LABEL, SUB_STATUSES, type SubStatus } from "@iinone/core/subscription";
import { ActionForm, Submit } from "@/components/ActionForm";
import { setSubscription } from "@/app/platform-actions";
import { Tag, fmtDate, fmtMoney, type Pen } from "@/components/ui";

export const SUB_PEN: Record<string, Pen> = { TRIALING: "blue", ACTIVE: "green", PAST_DUE: "amber", CANCELED: "red", COMPLIMENTARY: "green" };

type Body = {
  id: string;
  planId: string | null;
  plan: { id: string; name: string; monthlyPrice: number; yearlyPrice: number; currency: string } | null;
  subStatus: string;
  trialEndsAt: Date | string | null;
  currentPeriodEnd: Date | string | null;
  billingInterval: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
};
type Plan = { id: string; name: string; archived: boolean; public: boolean; modules: string; maxStaff: number; maxClients: number };

/**
 * One tenant's subscription, and the operator's hands on it: which plan (and
 * so which modules and limits), the status, and the trial end. A body paying
 * through Stripe is moved in Stripe as well.
 */
export function SubscriptionPanel({ body, plans }: { body: Body; plans: Plan[] }) {
  const current = plans.find((p) => p.id === body.planId) ?? null;
  const e = entitlement(body, current);
  const stripeLink = body.stripeCustomerId && `https://dashboard.stripe.com/customers/${body.stripeCustomerId}`;
  const day = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");

  return (
    <section className="panel">
      <div className="panel-head flex-wrap gap-y-2">
        <div>
          <h2 className="panel-title flex flex-wrap items-center gap-2">
            Subscription
            {body.plan ? (
              <>
                <Tag pen={SUB_PEN[body.subStatus] ?? "muted"}>{SUB_LABEL[body.subStatus as SubStatus] ?? body.subStatus}</Tag>
                {e.readOnly && <Tag pen="red">Read-only</Tag>}
              </>
            ) : (
              <Tag>No plan · full access</Tag>
            )}
          </h2>
          <p className="stamp mt-0.5 whitespace-normal">
            {body.plan
              ? [
                  `${body.plan.name}, ${fmtMoney(body.billingInterval === "year" ? body.plan.yearlyPrice : body.plan.monthlyPrice, body.plan.currency)}/${body.billingInterval === "year" ? "yr" : "mo"}`,
                  body.subStatus === "TRIALING" && body.trialEndsAt && `trial ends ${fmtDate(body.trialEndsAt)}`,
                  body.currentPeriodEnd && body.subStatus !== "TRIALING" && `renews ${fmtDate(body.currentPeriodEnd)}`,
                  body.stripeSubscriptionId ? "billed through Stripe" : "not yet paying through Stripe",
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "Existing bodies keep full access until you assign a plan."}
          </p>
        </div>
        {stripeLink && (
          <a href={stripeLink} target="_blank" rel="noreferrer" className="btn btn-sm btn-quiet">
            Open in Stripe
          </a>
        )}
      </div>

      <div className="panel-body space-y-4">
        <p className="text-sm text-muted">
          Modules on: {e.modules.map((m) => MODULES[m].label).join(", ") || "core only"}. Staff seats: {e.maxStaff || "unlimited"}. Clients:{" "}
          {e.maxClients || "unlimited"}.
        </p>
        <ActionForm action={setSubscription} success="Subscription updated" keep className="grid items-end gap-4 sm:grid-cols-4">
          <input type="hidden" name="id" value={body.id} />
          <div>
            <label className="label" htmlFor="sub-plan">
              Plan
            </label>
            <select id="sub-plan" name="planId" defaultValue={body.planId ?? "none"} className="input">
              <option value="none">No plan (full access)</option>
              {plans
                .filter((p) => !p.archived || p.id === body.planId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.public ? "" : " (private)"}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sub-status">
              Status
            </label>
            <select id="sub-status" name="subStatus" defaultValue={body.subStatus} className="input">
              {SUB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {SUB_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sub-trial">
              Trial ends
            </label>
            <input id="sub-trial" name="trialEndsAt" type="date" defaultValue={day(body.trialEndsAt)} className="input" />
          </div>
          <Submit>Save</Submit>
        </ActionForm>
        <p className="help">
          Complimentary: full use of the plan, never billed. A body paying through Stripe follows Stripe: a status set here is overwritten
          at its next billing event. Changing its plan here moves it in Stripe too, prorated.
        </p>
      </div>
    </section>
  );
}
