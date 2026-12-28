"use client";

import { useActionState, useEffect, useState } from "react";

import type { ActionResult } from "@/lib/action-result";
import { localPath } from "@iinone/core/routes";
import { CODE_LENGTH, CODE_MINUTES } from "@iinone/core/sign-in-code";
import { Callout, Spinner } from "@/components/ui";
import { CurrencyPicker } from "@/components/CurrencyPicker";
import { Check } from "@/components/icons";
import { ROLES, type Role } from "@iinone/core/domain";

type Result = ActionResult | null;

async function post<T>(path: string, body: unknown): Promise<{ data: T } | { error: string }> {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) return { error: "We could not reach the server. Check your connection and try again." };
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: typeof data.message === "string" ? data.message : "Something went wrong. Try again." };
  return { data };
}

/**
 * Posts to the API from the browser, so the session cookie it sets lands here
 * (through the /api rewrite). On success, a full load to `next` or the
 * person's home, so every server component renders with the new cookie.
 */
async function enter(path: string, body: unknown, next = ""): Promise<Result> {
  const r = await post<{ home: string }>(path, body);
  if ("error" in r) return r;
  window.location.assign(localPath(next) || r.data.home);
  return null;
}

/** One field, the house way: label above, input below, ids matching. */
function Field({
  id,
  label,
  help,
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  help?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input id={id} name={id} className="input" aria-describedby={help ? `${id}-help` : undefined} {...input} />
      {help && (
        <p id={`${id}-help`} className="help mt-1.5">
          {help}
        </p>
      )}
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button className="btn btn-lg w-full" type="submit" disabled={pending} aria-busy={pending}>
      {pending && <Spinner />}
      {pending ? "Please wait…" : children}
    </button>
  );
}

const RESEND_SECONDS = 30;

/**
 * Step two of both doors. `resend` asks for a fresh code and returns its
 * challenge; `path` and `body` are what the code is posted with.
 */
function CodeStep({
  email,
  challenge: first,
  path,
  body,
  next = "",
  submit,
  resend,
  onBack,
  children,
}: {
  email: string;
  challenge: string;
  path: string;
  body: object;
  next?: string;
  submit: string;
  resend: () => Promise<{ data: { challenge: string } } | { error: string }>;
  onBack: () => void;
  children?: React.ReactNode;
}) {
  const [challenge, setChallenge] = useState(first);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [note, setNote] = useState<Result>(null);
  const [state, action, pending] = useActionState((_: Result, fd: FormData) => {
    setNote(null);
    return enter(path, { ...body, challenge, code: fd.get("code") }, next);
  }, null as Result);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function again() {
    setWait(RESEND_SECONDS);
    const r = await resend();
    if ("error" in r) return setNote(r);
    setChallenge(r.data.challenge);
    setNote({ ok: true });
  }

  const error = note?.error ?? (note ? undefined : state?.error);
  return (
    <form action={action} className="space-y-5">
      {error && <Callout tone="danger">{error}</Callout>}
      {note?.ok && <Callout tone="info">We sent a new code. Use the newest one.</Callout>}
      <p className="text-sm text-muted">
        {children} <strong className="font-semibold text-on-surface">{email}</strong>. It expires in {CODE_MINUTES} minutes.
      </p>
      <Field
        id="code"
        label={`${CODE_LENGTH}-digit code`}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[\d\s\-]*"
        title={`The ${CODE_LENGTH} digits from the email`}
        maxLength={CODE_LENGTH + 4}
        required
        autoFocus
        help="Nothing after a minute? Check your spam folder."
      />
      <Submit pending={pending}>{submit}</Submit>
      <div className="flex justify-between text-sm">
        <button type="button" onClick={onBack} className="font-semibold text-primary hover:underline">
          Change email
        </button>
        <button
          type="button"
          onClick={again}
          disabled={wait > 0}
          className="font-semibold text-primary hover:underline disabled:text-muted disabled:no-underline"
        >
          {wait > 0 ? `Send again in ${wait}s` : "Send a new code"}
        </button>
      </div>
    </form>
  );
}

export function LoginForm({ next = "" }: { next?: string }) {
  const [sent, setSent] = useState<{ email: string; challenge: string } | null>(null);
  const [email, setEmail] = useState("");
  const ask = (to: string) => post<{ challenge: string }>("/auth/code", { email: to });
  const [state, action, pending] = useActionState(async (_: Result, fd: FormData): Promise<Result> => {
    const to = String(fd.get("email")).trim();
    setEmail(to);
    const r = await ask(to);
    if ("error" in r) return r;
    setSent({ email: to, challenge: r.data.challenge });
    return null;
  }, null as Result);

  // Never confirms the account exists: this must read the same either way, so it can't be used to probe.
  if (sent)
    return (
      <CodeStep
        {...sent}
        path="/auth/login"
        body={{ email: sent.email }}
        next={next}
        submit="Sign in"
        resend={() => ask(sent.email)}
        onBack={() => setSent(null)}
      >
        If an account exists, we have emailed a code to
      </CodeStep>
    );
  return (
    <form action={action} className="space-y-5">
      {state?.error && <Callout tone="danger">{state.error}</Callout>}
      <Field id="email" label="Email" type="email" autoComplete="email" defaultValue={email} required autoFocus />
      <Submit pending={pending}>Email me a code</Submit>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-4 text-sm font-semibold text-on-surface">{title}</legend>
      {children}
    </fieldset>
  );
}

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

/** Typing is forgiving: spaces and stray characters become hyphens as you go, so the pattern never bites. */
const tidySlug = (v: string) => v.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-/, "").slice(0, 40);

type SlugCheck = { slug: string; available: boolean };

function SlugField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [check, setCheck] = useState<SlugCheck | null>(null);
  const slug = slugify(value);

  useEffect(() => {
    if (!slug) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/auth/slug/${encodeURIComponent(slug)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<SlugCheck>) : null))
        .then((c) => c && setCheck(c))
        .catch(() => {});
    }, 350);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [slug]);

  const status = !slug ? "empty" : check?.slug !== slug ? "checking" : check.available ? "ok" : "taken";
  const suggestion = `${slug.slice(0, 37)}-${new Date().getFullYear() % 100}`;
  const ring =
    status === "taken"
      ? "border-error focus-within:border-error"
      : status === "ok"
        ? "border-success/60 focus-within:border-primary"
        : "focus-within:border-primary";

  return (
    <div>
      <label className="label" htmlFor="slug">
        Public page address
      </label>
      <div
        className={`input flex items-stretch gap-0 overflow-hidden p-0 transition-colors focus-within:shadow-[0_0_0_2px_var(--color-surface-container),0_0_0_4px_var(--color-iris-400)] ${ring}`}
      >
        <input
          id="slug"
          name="slug"
          placeholder="your-company"
          value={value}
          onChange={(e) => onChange(tidySlug(e.target.value))}
          onBlur={() => onChange(slug)}
          autoComplete="off"
          spellCheck={false}
          aria-describedby="slug-status"
          aria-invalid={status === "taken"}
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-medium shadow-none! outline-none placeholder:font-normal placeholder:text-charcoal-500"
        />
        <span className="flex w-10 items-center justify-center" aria-hidden>
          {status === "checking" && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-charcoal-300 border-t-primary" />
          )}
          {status === "ok" && (
            <svg viewBox="0 0 16 16" className="h-4 w-4 text-success">
              <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          {status === "taken" && (
            <svg viewBox="0 0 16 16" className="h-4 w-4 text-error">
              <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
            </svg>
          )}
        </span>
      </div>
      <p id="slug-status" className="help mt-1.5 min-h-5" aria-live="polite">
        {status === "taken" ? (
          <span className="text-error">
            Already taken.{" "}
            <button type="button" className="font-semibold underline underline-offset-2" onClick={() => onChange(suggestion)}>
              Use {suggestion}
            </button>
          </span>
        ) : status === "ok" ? (
          <span className="text-success">Available</span>
        ) : (
          "Where clients send enquiries and book audits. Filled in from your name."
        )}
      </p>
    </div>
  );
}

export function SignupForm({ planId }: { planId?: string }) {
  const [sent, setSent] = useState<{ body: { email: string }; challenge: string } | null>(null);
  const ask = (body: object) => post<{ challenge: string }>("/auth/signup/code", body);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  // onSubmit, not action: React clears an action's fields, and "Change email" has to find them as they were.
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // Checkboxes repeat a name, which Object.fromEntries would collapse to one.
    const body = { ...Object.fromEntries(fd), email: String(fd.get("email")).trim(), roles: fd.getAll("roles") };
    setPending(true);
    setError("");
    const r = await ask(body);
    setPending(false);
    if ("error" in r) return setError(r.error);
    setSent({ body, challenge: r.data.challenge });
  }
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  return (
    <>
    {sent && (
      <CodeStep
        email={sent.body.email}
        challenge={sent.challenge}
        path="/auth/signup"
        body={sent.body}
        submit="Create account"
        resend={() => ask(sent.body)}
        onBack={() => setSent(null)}
      >
        We have emailed a code to
      </CodeStep>
    )}
    <form onSubmit={submit} className="space-y-7" hidden={Boolean(sent)}>
      {error && <Callout tone="danger">{error}</Callout>}
      {planId && <input type="hidden" name="planId" value={planId} />}

      <Section title="Your certification body">
        <Field
          id="bodyName"
          label="Name"
          required
          autoComplete="organization"
          placeholder="GRS Certification"
          autoFocus
          onChange={(e) => !slugEdited && setSlug(slugify(e.target.value.replace(/\bcertification\b/i, "")))}
        />
        <SlugField
          value={slug}
          onChange={(v) => {
            setSlugEdited(true);
            setSlug(v);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="country" label="Country" autoComplete="country-name" placeholder="Australia" />
          <div>
            <label className="label" htmlFor="currency">
              Currency
            </label>
            <CurrencyPicker />
          </div>
        </div>
      </Section>

      <Section title="Your account">
        <Field id="name" label="Full name" required autoComplete="name" />
        <Field id="email" label="Work email" type="email" required autoComplete="email" />
      </Section>

      <FounderRoles />

      <Submit pending={pending}>Continue</Submit>
    </form>
    </>
  );
}

/** What each certification role does, in one line, for someone choosing their own. */
const ROLE_BLURB: Partial<Record<Role, string>> = {
  SALES: "Enquiries, proposals and contracts",
  APP_REVIEWER: "Reviews applications before contract",
  SCHEME_MANAGER: "Owns schemes, plans audits, appoints teams",
  AUDITOR: "Conducts audits and writes reports",
  TECHNICAL_REVIEWER: "Independently reviews audit outcomes",
  DECISION_MAKER: "Grants, maintains or withdraws certification",
};

/**
 * The founder runs the account as Administrator. The certification roles are
 * declared, not assumed: ISO/IEC 17021-1 ties them to competence.
 */
function FounderRoles() {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-on-surface">Your roles</legend>
      <p className="mt-1 text-sm text-muted">
        You will run the account as administrator. Tick the certification work you also do yourself. You can change
        this later in Settings, and invite colleagues for the rest.
      </p>
      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-3 rounded-lg border border-primary/40 bg-primary/5 px-3.5 py-2.5">
          <Check size={16} className="shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{ROLES.ADMIN}</span>
            <span className="block text-xs text-muted">Settings, people, billing. Always yours.</span>
          </span>
        </div>
        {(Object.keys(ROLE_BLURB) as Role[]).map((r) => (
          <label
            key={r}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-outline-variant px-3.5 py-2.5 transition-colors hover:bg-primary/5 has-[:checked]:border-primary/40 has-[:checked]:bg-primary/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
          >
            <input type="checkbox" name="roles" value={r} className="shrink-0 accent-primary" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{ROLES[r]}</span>
              <span className="block text-xs text-muted">{ROLE_BLURB[r]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Development only: one-click sign-in as someone. The API refuses it outside development. */
export function DevLoginButton({ userId, children }: { userId: string; children: React.ReactNode }) {
  return (
    <form action={() => enter("/auth/dev/login", { userId }).then(() => {})}>
      <button
        type="submit"
        className="flex w-full items-center gap-3 px-1 py-2 text-left text-sm hover:bg-cream-200"
      >
        {children}
      </button>
    </form>
  );
}
