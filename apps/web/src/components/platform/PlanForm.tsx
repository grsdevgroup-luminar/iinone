import { MODULES, MODULE_KEYS, parseModules } from "@iinone/core/subscription";
import { ActionForm, Submit } from "@/components/ActionForm";
import { savePlan } from "@/app/platform-actions";
import { CurrencySelect, Req } from "@/components/ui";
import { CURRENCIES } from "@/lib/currencies";

export type PlanFields = {
  id: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  trialDays: number;
  modules: string;
  maxStaff: number;
  maxClients: number;
  public: boolean;
  featured: boolean;
  archived: boolean;
  sortOrder: number;
};

const BLANK: PlanFields = {
  id: "",
  name: "",
  description: "",
  monthlyPrice: 0,
  yearlyPrice: 0,
  currency: "AUD",
  trialDays: 14,
  modules: MODULE_KEYS.join(","),
  maxStaff: 0,
  maxClients: 0,
  public: true,
  featured: false,
  archived: false,
  sortOrder: 0,
};

function Num({ name, label, help, value, step = "1" }: { name: string; label: string; help?: string; value: number; step?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} type="number" min="0" step={step} defaultValue={value} className="input" />
      {help && <p className="help">{help}</p>}
    </div>
  );
}

/**
 * The plan builder: price, trial, which modules, how many seats and clients,
 * and where it is shown. One form for create and edit; ids are scoped by the
 * plan so several can sit on one page.
 */
export function PlanForm({ plan = BLANK }: { plan?: PlanFields }) {
  const on = new Set(parseModules(plan.modules));
  const k = (f: string) => `${plan.id || "new"}-${f}`;
  return (
    <ActionForm action={savePlan} success={plan.id ? "Plan saved" : "Plan created"} keep={Boolean(plan.id)} className="space-y-6">
      <input type="hidden" name="id" value={plan.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={k("name")}>
            Plan name
            <Req />
          </label>
          <input id={k("name")} name="name" required defaultValue={plan.name} className="input" placeholder="e.g. Growth" />
        </div>
        <div>
          <label className="label" htmlFor={k("description")}>
            One-line description
          </label>
          <input id={k("description")} name="description" defaultValue={plan.description} className="input" placeholder="For bodies with a full audit team" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <label className="label" htmlFor={k("currency")}>
            Currency
          </label>
          <CurrencySelect id={k("currency")} name="currency" options={CURRENCIES} defaultValue={plan.currency} />
        </div>
        <Num name="monthlyPrice" label="Monthly price" value={plan.monthlyPrice} step="0.01" />
        <Num name="yearlyPrice" label="Yearly price" help="0 = monthly only" value={plan.yearlyPrice} step="0.01" />
        <Num name="trialDays" label="Free trial (days)" value={plan.trialDays} />
      </div>

      <fieldset>
        <legend className="label">Modules included</legend>
        <p className="help mb-3">Core work (clients, cycles, audits, findings, certificates, invoices) is in every plan.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {MODULE_KEYS.map((m) => (
            <label key={m} className="flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant px-3 py-2.5 hover:bg-surface-container-low">
              <input type="checkbox" name="modules" value={m} defaultChecked={on.has(m)} className="mt-1" />
              <span>
                <span className="block text-sm font-semibold text-ink">{MODULES[m].label}</span>
                <span className="block text-xs text-muted">{MODULES[m].help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Num name="maxStaff" label="Staff seats" help="0 = unlimited" value={plan.maxStaff} />
        <Num name="maxClients" label="Client organisations" help="0 = unlimited. Leads count." value={plan.maxClients} />
        <Num name="sortOrder" label="Order on pricing page" help="Lowest first" value={plan.sortOrder} />
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="public" defaultChecked={plan.public} /> Show on the pricing page
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="featured" defaultChecked={plan.featured} /> Mark as recommended
        </label>
        {plan.id && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="archived" defaultChecked={plan.archived} /> Archived (no new sign-ups)
          </label>
        )}
      </div>

      <div className="flex justify-end">
        <Submit>{plan.id ? "Save plan" : "Create plan"}</Submit>
      </div>
    </ActionForm>
  );
}
