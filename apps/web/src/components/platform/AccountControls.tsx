"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { ROLES } from "@iinone/core/domain";
import { createBody, reactivateBody, resetUser, setRoles, signOutUser, suspendBody, updateBody, type Result } from "@/app/platform-actions";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { CopyLink } from "@/components/CopyLink";
import { useToast } from "@/components/Toast";
import { Lock, Power, User } from "@/components/icons";
import { ActionForm, Submit } from "@/components/ActionForm";
import { CurrencySelect, Req } from "@/components/ui";

/** Announces an action's outcome as a toast, once per result. */
function useOutcome(state: Result) {
  const { notify } = useToast();
  useEffect(() => {
    if (state?.done) notify(state.done, "success");
    if (state?.error) notify(state.error, "danger");
  }, [state, notify]);
}

export function SuspendControl({ id, name, suspended }: { id: string; name: string; suspended: boolean }) {
  const [state, action, pending] = useActionState(suspendBody, null);
  const [open, setOpen] = useState(false);
  useOutcome(state);

  if (suspended)
    return (
      <ActionForm action={reactivateBody} success="Account reactivated">
        <input type="hidden" name="id" value={id} />
        <Submit>
          <Power size={16} aria-hidden />
          Reactivate account
        </Submit>
      </ActionForm>
    );

  return open ? (
    <form action={action} className="flex w-full max-w-md flex-col gap-2 sm:w-96">
      <input type="hidden" name="id" value={id} />
      <label className="eyebrow" htmlFor="suspend-reason">
        Reason (written to their audit trail)
        <Req />
      </label>
      <textarea id="suspend-reason" name="reason" required rows={2} className="input" placeholder="e.g. Subscription unpaid since September" />
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <ConfirmSubmit message={`Suspend ${name}? Everyone in it is signed out at once and cannot sign back in.`}>
          {pending ? "Suspending…" : "Suspend"}
        </ConfirmSubmit>
      </div>
    </form>
  ) : (
    <button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>
      <Lock size={16} aria-hidden />
      Suspend account
    </button>
  );
}

/** Reset link, sign out everywhere, sign in as. One row of quiet buttons per person. */
export function UserControls({ id, name, canImpersonate }: { id: string; name: string; canImpersonate: boolean }) {
  const [reset, resetAction, resetting] = useActionState(resetUser, null);
  const [out, outAction] = useActionState(signOutUser, null);
  const { confirm, notify } = useToast();
  useOutcome(reset);
  useOutcome(out);

  // Client-side, like login: the new session cookie has to land in this browser, not on the Next server.
  async function impersonate() {
    if (!(await confirm(`Sign in as ${name}? You will leave the console; sign out to end it. This is logged in their audit trail.`))) return;
    const res = await fetch(`/api/platform/users/${id}/impersonate`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return notify(typeof body.message === "string" ? body.message : "That did not work.", "danger");
    window.location.assign(body.home);
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-1.5">
        <form action={resetAction}>
          <input type="hidden" name="id" value={id} />
          <button className="btn btn-sm btn-quiet" type="submit" disabled={resetting}>
            Reset link
          </button>
        </form>
        <form action={outAction}>
          <input type="hidden" name="id" value={id} />
          <ConfirmSubmit className="btn btn-sm btn-quiet" message={`Sign ${name} out of every device?`}>
            Sign out
          </ConfirmSubmit>
        </form>
        {canImpersonate && (
          <button type="button" className="btn btn-sm btn-quiet" onClick={impersonate}>
            <User size={14} aria-hidden />
            Sign in as
          </button>
        )}
      </div>
      {reset?.url && (
        <div className="w-full max-w-sm">
          <CopyLink url={reset.url} label="Single-use reset link (also emailed)" />
        </div>
      )}
    </div>
  );
}

/** A visible label that is also the input's accessible name. */
function L({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block text-sm ${wide ? "sm:col-span-2" : ""}`}>
      <span className="eyebrow mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

export function CreateTenantForm({ currencies }: { currencies: [string, string][] }) {
  const [state, action, pending] = useActionState(createBody, null);
  useOutcome(state);

  if (state?.id && state.url)
    return (
      <section className="panel pc-created max-w-2xl p-6" aria-live="polite">
        <h2 className="panel-title">Tenant created</h2>
        <p className="mt-1 text-sm text-muted">The founder has been emailed this invite. It works once; copy it if you are onboarding them yourself.</p>
        <div className="mt-4">
          <CopyLink url={state.url} label="Founder invite link" />
        </div>
        <div className="mt-6 flex gap-2">
          <Link href={`/platform/tenants/${state.id}`} className="btn">
            Open tenant
          </Link>
          <button type="button" className="btn btn-quiet" onClick={() => window.location.reload()}>
            Create another
          </button>
        </div>
      </section>
    );

  return (
    <form action={action} className="panel grid max-w-2xl gap-5 p-6 sm:grid-cols-2">
      <L label="Certification body name">
        <input name="bodyName" required className="input" placeholder="Northwind Certification Ltd" />
      </L>
      <L label="Web address (optional)">
        <input name="slug" className="input" placeholder="northwind" pattern="[a-zA-Z0-9\-]*" />
      </L>
      <L label="Founder's name">
        <input name="name" required className="input" autoComplete="off" />
      </L>
      <L label="Founder's email">
        <input name="email" type="email" required className="input" autoComplete="off" />
      </L>
      <L label="Country">
        <input name="country" className="input" placeholder="United Kingdom" />
      </L>
      <L label="Billing currency">
        <CurrencySelect options={currencies} defaultValue="USD" />
      </L>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Link href="/platform/tenants" className="btn btn-quiet">
          Cancel
        </Link>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create tenant and send invite"}
        </button>
      </div>
    </form>
  );
}

const PROFILE: { key: string; label: string; type?: string; wide?: boolean }[] = [
  { key: "tradingName", label: "Trading name" },
  { key: "legalName", label: "Legal name" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Phone" },
  { key: "website", label: "Website" },
  { key: "country", label: "Country" },
  { key: "timeZone", label: "Time zone" },
  { key: "address", label: "Address", wide: true },
];

/** The tenant's profile, editable by the operator. Every change lands in their audit trail with before and after. */
export function EditTenantForm({
  id,
  values,
  currencies,
  zones,
}: {
  id: string;
  values: Record<string, string>;
  currencies: [string, string][];
  zones: string[];
}) {
  return (
    <ActionForm action={updateBody} success="Profile saved" keep className="grid gap-5 p-6 sm:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      {PROFILE.map((f) => (
        <L key={f.key} label={f.label} wide={f.wide}>
          <input
            name={f.key}
            type={f.type ?? "text"}
            defaultValue={values[f.key]}
            className="input"
            list={f.key === "timeZone" ? "pc-zones" : undefined}
            required={f.key === "tradingName" || f.key === "timeZone"}
          />
        </L>
      ))}
      <L label="Billing currency">
        <CurrencySelect name="baseCurrency" id="baseCurrency" options={currencies} defaultValue={values.baseCurrency} />
      </L>
      <datalist id="pc-zones">
        {zones.map((z) => (
          <option key={z} value={z} />
        ))}
      </datalist>
      <div className="flex justify-end sm:col-span-2">
        <Submit busyText="Saving…">Save profile</Submit>
      </div>
    </ActionForm>
  );
}

/** Staff roles as a row of toggles. Clients are managed from the tenant's own portal invites. */
export function RoleEditor({ id, roles }: { id: string; roles: string[] }) {
  return (
    <ActionForm action={setRoles} success="Roles saved" keep className="pc-roles">
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend className="sr-only">Roles</legend>
        {Object.entries(ROLES)
          .filter(([r]) => r !== "CLIENT")
          .map(([r, label]) => (
            <label key={r} className="pc-role">
              <input type="checkbox" name="roles" value={r} defaultChecked={roles.includes(r)} />
              <span>{label}</span>
            </label>
          ))}
      </fieldset>
      <Submit className="btn btn-sm">Save roles</Submit>
    </ActionForm>
  );
}
