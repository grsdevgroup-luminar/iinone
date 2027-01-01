"use client";

import { useMemo, useState } from "react";

import {
  computeAudit,
  sampleSize,
  type SchemeId,
  type Site,
  type Step,
} from "@iinone/core/manday";
import { computeFees } from "@iinone/core/manday/fees";
import { SCHEME_NAMES } from "@iinone/core/domain";

/*
  The same engine the product quotes from, wired to a set of dials.

  Nothing here is a mock-up of a calculation: this imports `computeAudit` from
  `@iinone/core/manday` and renders the `Derivation.steps` it returns. The point of
  showing the working on a marketing page is that showing the working is the
  product — an accreditation assessor asks why a quote said nine days, and this
  is the answer, with the clause beside every line.
*/

const SCHEMES: SchemeId[] = ["ISO9001", "ISO14001", "ISO45001", "ISO22000", "ISO27001", "ISO20000"];


const DAY_RATE = 1100;

const money = (n: number) =>
  n.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });

export function DerivationMachine() {
  const [employees, setEmployees] = useState(240);
  const [siteCount, setSiteCount] = useState(3);
  const [schemes, setSchemes] = useState<SchemeId[]>(["ISO9001", "ISO22000"]);

  const result = useMemo(() => {
    const per = Math.max(1, Math.round(employees / siteCount));
    const sites: Site[] = Array.from({ length: siteCount }, (_, i) => ({
      id: `s${i}`,
      name: i === 0 ? "Head office" : `Satellite ${i}`,
      employees: per,
      isHeadOffice: i === 0,
    }));

    const derivation = computeAudit({
      schemes: schemes.map((scheme) => ({ scheme })),
      sites,
      shifts: { count: 1, identical: true },
      adjustments: [],
      integrated: schemes.length > 1,
    });

    const fees = computeFees(derivation, {
      currency: "AUD",
      dayRate: DAY_RATE,
      travelDaysPerVisit: 0.5,
      travelDayRate: DAY_RATE / 2,
      expensesPerVisit: 400,
      annualFee: 900,
      applicationFee: 500,
      certificateFee: 350,
      annualIncreasePercent: 3,
    });

    return { derivation, fees };
  }, [employees, siteCount, schemes]);

  const { derivation, fees } = result;

  const groups: { title: string; total: number; steps: Step[] }[] = [
    ...derivation.perScheme.map((d) => ({
      title: SCHEME_NAMES[d.scheme!],
      total: d.initial,
      steps: d.steps,
    })),
    // Only worth its own block when combining actually did something.
    ...(derivation.steps.length > 1
      ? [{ title: "Combined programme", total: derivation.initial, steps: derivation.steps }]
      : []),
  ];

  const toggle = <T,>(list: T[], value: T, set: (next: T[]) => void, min = 0) => {
    const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
    if (next.length >= min) set(next);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-forest-800 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.6)]">
      <div className="grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* Inputs: only the three a client can answer on the first call. */}
        <div className="site-machine min-w-0 space-y-8 border-b border-forest-800 p-8 lg:border-b-0 lg:border-r">
          <Dial label="Employees" value={employees.toLocaleString()}>
            <input
              type="range"
              min={5}
              max={1500}
              step={5}
              value={employees}
              onChange={(e) => setEmployees(Number(e.target.value))}
              aria-label="Employees"
              className="w-full cursor-pointer accent-mint-300"
            />
          </Dial>

          <Dial
            label="Sites"
            value={String(siteCount)}
            hint={siteCount > 1 ? `Head office + ${sampleSize(siteCount - 1)} sampled` : undefined}
          >
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={siteCount}
              onChange={(e) => setSiteCount(Number(e.target.value))}
              aria-label="Sites"
              className="w-full cursor-pointer accent-mint-300"
            />
          </Dial>

          <Dial label="Standards">
            <div className="flex flex-wrap gap-1.5">
              {SCHEMES.map((s) => (
                <Chip key={s} on={schemes.includes(s)} onClick={() => toggle(schemes, s, setSchemes, 1)}>
                  {SCHEME_NAMES[s]}
                </Chip>
              ))}
            </div>
          </Dial>
        </div>

        {/* The answer. */}
        <div className="site-machine site-grid flex min-w-0 flex-col justify-between gap-10 p-8">
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div>
              <p className="site-eyebrow text-forest-300">Initial audit</p>
              <p className="num mt-2 font-display text-7xl font-semibold leading-none tracking-tight text-cream-100">
                {derivation.initial}
                <span className="ml-3 text-2xl font-medium text-forest-300">days</span>
              </p>
            </div>
            <div className="text-right">
              <p className="site-eyebrow text-forest-300">Three-year programme</p>
              <p className="num mt-2 font-display text-3xl font-semibold text-mint-300">
                {money(fees.total)}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-y-4 border-t border-forest-800 pt-6 sm:grid-cols-4">
            {(
              [
                ["Stage 1", derivation.stages.STAGE1],
                ["Stage 2", derivation.stages.STAGE2],
                ["Surveillance", derivation.stages.SURVEILLANCE],
                ["Recertification", derivation.stages.RECERTIFICATION],
              ] as const
            ).map(([label, days]) => (
              <div key={label}>
                <dt className="site-clause text-forest-300">{label}</dt>
                <dd className="num mt-0.5 font-display text-xl font-semibold text-cream-100">{days}d</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* The working, one click away: every rule applied, with its clause. */}
      <details className="site-machine group border-t border-forest-800">
        <summary className="flex cursor-pointer list-none items-center justify-between px-8 py-4 text-sm font-semibold text-cream-100 hover:text-mint-300 [&::-webkit-details-marker]:hidden">
          Show the working
          <span className="text-forest-300 transition-transform duration-200 group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <div className="space-y-6 px-8 pb-8">
          {groups.map((group) => (
            <section key={group.title}>
              <div className="flex items-baseline justify-between border-b border-forest-800 pb-1.5">
                <h3 className="site-eyebrow text-mint-300">{group.title}</h3>
                <span className="num text-sm font-semibold text-cream-100">{group.total}d</span>
              </div>
              <ol className="mt-2">
                {group.steps.map((step, i) => {
                  const delta = step.to - step.from;
                  return (
                    <li key={i} className="flex flex-wrap items-baseline gap-x-4 py-1.5 text-sm">
                      <span className="text-cream-100">{step.label}</span>
                      <span className="site-clause ml-auto text-forest-300">{step.rule}</span>
                      <span
                        className="num w-14 text-right font-semibold"
                        style={{ color: delta < 0 ? "var(--color-warning-container)" : "var(--color-mint-300)" }}
                      >
                        {step.op === "base" || delta === 0
                          ? `${step.to.toFixed(1)}d`
                          : `${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(1)}d`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          {derivation.warnings.map((w, i) => (
            <p key={i} className="site-clause" style={{ color: "var(--color-warning-container)" }}>
              ⚠ {w}
            </p>
          ))}
        </div>
      </details>
    </div>
  );
}

function Dial({
  label,
  value,
  hint,
  children,
}: {
  label: string;
  value?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="site-eyebrow text-forest-300">{label}</span>
        {value && <span className="num font-display text-lg font-semibold text-cream-100">{value}</span>}
      </div>
      <div className="mt-2.5">{children}</div>
      {hint && <p className="site-clause mt-1.5 text-forest-300">{hint}</p>}
    </div>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 pointer-coarse:min-h-11 ${
        on
          ? "border-mint-300 bg-mint-300 text-forest-900"
          : "border-forest-800 text-forest-300 hover:border-forest-600 hover:text-cream-100"
      }`}
    >
      {children}
    </button>
  );
}
