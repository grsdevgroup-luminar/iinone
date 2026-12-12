"use server";

import { redirect } from "next/navigation";
import { send } from "@/lib/api";

/**
 * The body's own subscription. Checkout and the billing portal are Stripe's
 * hosted pages, so both actions end in a redirect off-site; a plan change for
 * a body already paying happens in place and says so.
 */
export async function checkout(fd: FormData) {
  const r = await send<{ url: string | null; done: string | null }>("POST", "/billing/checkout", {
    planId: String(fd.get("planId") ?? ""),
    interval: String(fd.get("interval") ?? "month"),
  });
  if ("error" in r) return { error: r.error };
  if (r.data.url) redirect(r.data.url);
  redirect(`/settings/subscription?changed=1`);
}

export async function billingPortal() {
  const r = await send<{ url: string }>("POST", "/billing/portal");
  if ("error" in r) return { error: r.error };
  redirect(r.data.url);
}
