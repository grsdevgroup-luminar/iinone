import Link from "next/link";
import type { Entitlement } from "@iinone/core/subscription";

/** Read-only, a trial in its last week, or a failed card: one line above every page, linking to the fix. */
export function PlanBanner({ plan }: { plan: Entitlement }) {
  const msg = plan.readOnly
    ? { tone: "border-error/30 bg-error-container text-on-error-container", text: "Your subscription has lapsed, so the account is read-only. Everything is still here to view." }
    : plan.status === "PAST_DUE"
      ? { tone: "border-warning/30 bg-warning-container text-on-warning-container", text: "Your last subscription payment failed. Update your card to avoid interruption." }
      : plan.trialDaysLeft !== null && plan.trialDaysLeft <= 7
        ? { tone: "border-outline-variant bg-surface-container text-ink", text: `${plan.trialDaysLeft} day${plan.trialDaysLeft === 1 ? "" : "s"} left of your free trial.` }
        : null;
  if (!msg) return null;
  return (
    <div role="status" className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${msg.tone}`}>
      <span>{msg.text}</span>
      <Link href="/settings/subscription" className="font-semibold underline underline-offset-4">
        Subscription
      </Link>
    </div>
  );
}
