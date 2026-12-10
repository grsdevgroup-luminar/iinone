"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { useFormStatus } from "react-dom";
import { unstable_rethrow } from "next/navigation";
import { useToast } from "@/components/Toast";
import { Spinner } from "@/components/ui";

/** Whatever a server action hands back; only an `error` string in it means a refusal. */
type Outcome = unknown;

const refusalOf = (r: Outcome) =>
  r && typeof r === "object" && "error" in r && typeof r.error === "string" && r.error ? r.error : null;

export const FAILED = "That didn't go through. Check your connection and try again.";

/** True while the enclosing ActionForm or SettingsForm is in flight. */
export const Busy = createContext(false);

/**
 * A server-action form for a server component page. The action's refusal comes
 * back as a toast instead of an error page, a success can say so, and the
 * typed values survive a refusal — a bare `<form action>` clears them either way.
 */
export function ActionForm({
  action,
  success,
  keep = false,
  className,
  children,
}: {
  action: (fd: FormData) => Promise<Outcome>;
  /** The toast on success. Leave out where the page change already says it. */
  success?: string;
  /** Keep the values after a success too (an edit form, rather than an "add" form). */
  keep?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const run = useAction();

  return (
    <form
      className={className}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const fd = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        start(async () => {
          if (!(await run(() => action(fd)))) return;
          if (!keep) form.reset();
          form.dispatchEvent(new Event(SAVED));
          if (success) notify(success);
        });
      }}
    >
      <Busy.Provider value={pending}>{children}</Busy.Provider>
    </form>
  );
}

/**
 * Runs an action and toasts its refusal or failure. Resolves true when it
 * went through. For buttons that call an action directly, inside a transition.
 */
export function useAction() {
  const { notify } = useToast();
  return async (fn: () => Promise<Outcome>) => {
    try {
      const error = refusalOf(await fn());
      if (error) {
        notify(error, "danger");
        return false;
      }
      return true;
    } catch (e) {
      unstable_rethrow(e); // a redirect is a success, not a failure
      console.error(e);
      notify(FAILED, "danger");
      return false;
    }
  };
}

/** True while the enclosing form is submitting, whether an ActionForm or a plain action form. */
export function useBusy() {
  const inActionForm = useContext(Busy);
  const { pending } = useFormStatus();
  return inActionForm || pending;
}

/** Fired on a form once its submit went through, so its current values become the new baseline. */
export const SAVED = "form:saved";

/** What the form would send, or null when it has nothing a person can edit (a bare action button). */
function snapshot(form: HTMLFormElement) {
  const editable = [...form.elements].some(
    (el) =>
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLInputElement && !["hidden", "submit", "button", "reset", "image"].includes(el.type)),
  );
  if (!editable) return null;
  return JSON.stringify([...new FormData(form)].map(([k, v]) => [k, typeof v === "string" ? v : `${v.name}:${v.size}`]));
}

/**
 * True while the button's form still holds what it started with (or last saved),
 * so a submit would send nothing new. Typing it back to the original counts as
 * unchanged again. Always false for forms with no editable field.
 */
export function useUnchanged(ref: RefObject<HTMLButtonElement | null>, enabled = true) {
  const [unchanged, setUnchanged] = useState(false);
  useEffect(() => {
    const form = ref.current?.form;
    let base = form && enabled ? snapshot(form) : null;
    if (!form || base === null) return setUnchanged(false);
    const check = () => setUnchanged(snapshot(form) === base);
    const rebase = () => {
      base = snapshot(form);
      check();
    };
    // After a reset the fields hold their defaults: the server's latest values, once an action re-rendered them.
    // `reset` fires before the fields revert, hence the tick.
    const later = () => setTimeout(rebase);
    // Controlled fields and pickers that write hidden inputs change without an input event.
    const watch = new MutationObserver(check);
    watch.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ["value", "checked", "selected"] });
    form.addEventListener("input", check);
    form.addEventListener("change", check);
    form.addEventListener("reset", later);
    form.addEventListener(SAVED, rebase);
    check();
    return () => {
      watch.disconnect();
      form.removeEventListener("input", check);
      form.removeEventListener("change", check);
      form.removeEventListener("reset", later);
      form.removeEventListener(SAVED, rebase);
    };
  }, [ref, enabled]);
  return unchanged;
}

/**
 * The submit button: disabled with a spinner while its form is in flight, and
 * disabled while the form holds nothing new to send.
 */
export function Submit({
  children,
  busyText,
  className = "btn",
  pending = false,
  always = false,
}: {
  children: ReactNode;
  /** Replaces the label while busy, e.g. "Saving…". */
  busyText?: string;
  className?: string;
  /** In flight, for a form that tracks its own pending state. */
  pending?: boolean;
  /** Never wait for a change: the defaults alone are a valid submission. */
  always?: boolean;
}) {
  const busy = useBusy() || pending;
  const ref = useRef<HTMLButtonElement>(null);
  const unchanged = useUnchanged(ref, !always);
  return (
    <button ref={ref} type="submit" className={className} disabled={busy || unchanged} aria-busy={busy}>
      {busy && <Spinner />}
      {busy && busyText ? busyText : children}
    </button>
  );
}
