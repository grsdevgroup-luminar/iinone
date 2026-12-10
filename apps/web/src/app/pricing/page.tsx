import Link from "next/link";
import { api } from "@/lib/api";
import type { Data } from "@/lib/api";
import type { BillingService } from "api/billing/billing.service";
import { MODULES, MODULE_KEYS, parseModules } from "@iinone/core/subscription";
import { LogoMark } from "@/components/Logo";
import { Check, X } from "@/components/icons";
import { fmtMoney } from "@/components/ui";

export const metadata = {
  title: "Pricing",
  description: "Plans for ISO/IEC 17021-1 certification bodies. Every plan starts with a free trial.",
};

const cap = (n: number, what: string) => (n === 0 ? `Unlimited ${what}` : `Up to ${n} ${what}`);

/** The public price list. Plans come from the platform console; nothing here is hard-coded. */
export default async function PricingPage() {
  const plans = await api<Data<BillingService["publicPlans"]>>("/plans");

  return (
    <div className="theme-light flex min-h-full flex-col bg-surface text-on-surface">
      <header className="border-b border-outline-variant bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg outline-offset-4">
            <LogoMark className="h-10 w-10" />
            <span className="text-[0.9375rem] font-semibold">iinone</span>
          </Link>
          <Link href="/login" className="btn btn-sm btn-quiet ml-auto">
            Sign in
          </Link>
          <Link href="/signup" className="btn btn-sm">
            Get started
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-14">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Pricing</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Every plan includes clients, certification cycles, audits, findings, certificates and invoicing. Start with a free trial; no card
          needed until you subscribe.
        </p>

        {plans.length === 0 ? (
          <p className="mt-10 rounded-xl border border-outline-variant bg-surface-container px-6 py-8 text-muted">
            Plans are being finalised. <Link href="/signup" className="font-semibold text-primary underline">Create your register</Link> to start now.
          </p>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((p) => {
              const mods = new Set(parseModules(p.modules));
              return (
                <section
                  key={p.id}
                  className={`flex flex-col rounded-2xl border bg-surface-container p-6 ${p.featured ? "border-primary ring-1 ring-primary" : "border-outline-variant"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-ink">{p.name}</h2>
                    {p.featured && <span className="tag bg-wash-green text-pen-green">Recommended</span>}
                  </div>
                  {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                  <p className="mt-5 text-3xl font-semibold text-ink">
                    {fmtMoney(p.monthlyPrice, p.currency)}
                    <span className="text-sm font-normal text-muted"> /month</span>
                  </p>
                  <p className="mt-1 h-5 text-sm text-muted">
                    {p.yearlyPrice > 0 && `or ${fmtMoney(p.yearlyPrice, p.currency)} billed yearly`}
                  </p>
                  <ul className="mt-6 flex-1 space-y-2 text-sm">
                    <li className="font-medium text-ink">{cap(p.maxStaff, "staff")}</li>
                    <li className="font-medium text-ink">{cap(p.maxClients, "client organisations")}</li>
                    {MODULE_KEYS.map((m) => (
                      <li key={m} className={`flex gap-2 ${mods.has(m) ? "text-ink" : "text-muted line-through decoration-muted/40"}`}>
                        {mods.has(m) ? (
                          <Check size={16} className="mt-0.5 shrink-0 text-primary" aria-label="Included" />
                        ) : (
                          <X size={16} className="mt-0.5 shrink-0" aria-label="Not included" />
                        )}
                        {MODULES[m].label}
                      </li>
                    ))}
                  </ul>
                  <Link href={`/signup?plan=${p.id}`} className={`btn mt-6 ${p.featured ? "" : "btn-quiet"}`}>
                    Start {p.trialDays}-day free trial
                  </Link>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
