import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { CheckoutArgs, IntentArgs, Provider, WebhookResult } from "./provider.ts";

/**
 * Stripe Checkout over its REST API, no SDK.
 *
 * A Checkout Session lives 24 hours and our pay links live 30 days, so the
 * intent holds our own reference and a session is opened only when the payer
 * clicks Pay. The session carries that reference in `metadata.ref`, which is
 * how the webhook finds the intent again.
 */
const ZERO_DECIMAL = new Set("BIF CLP DJF GNF JPY KMF KRW MGA PYG RWF UGX VND VUV XAF XOF XPF".split(" "));
const minorPerMajor = (currency: string) => (ZERO_DECIMAL.has(currency.toUpperCase()) ? 1 : 100);

/** Stripe's signature header tolerance, as its own libraries default to. */
const TOLERANCE_SECONDS = 300;

/**
 * Stripe's `Stripe-Signature` check: HMAC-SHA256 of `t.body` under the
 * endpoint's secret, inside the timestamp tolerance. Shared by invoice
 * payments and platform subscriptions, which are separate endpoints with
 * separate secrets.
 */
export function verifyStripeSignature(rawBody: string, signature: string | null, secret: string, nowMs = Date.now()): boolean {
  if (!secret || !signature) return false;
  const parts = Object.fromEntries(signature.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(nowMs / 1000 - t) > TOLERANCE_SECONDS) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest();
  return signature
    .split(",")
    .filter((p) => p.startsWith("v1="))
    .map((p) => Buffer.from(p.slice(3), "hex"))
    .some((g) => g.length === expected.length && timingSafeEqual(g, expected));
}

export const stripe: Provider = {
  key: "stripe",

  ready: () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),

  async createIntent(_args: IntentArgs) {
    return { externalId: `ref_${randomBytes(12).toString("hex")}` };
  },

  async checkout(args: CheckoutArgs) {
    const form = new URLSearchParams({
      mode: "payment",
      success_url: `${args.returnUrl}?paid=1`,
      cancel_url: args.returnUrl,
      client_reference_id: args.externalId,
      "metadata[ref]": args.externalId,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": args.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(Math.round(args.amount * minorPerMajor(args.currency))),
      "line_items[0][price_data][product_data][name]": `Invoice ${args.reference}`,
    });
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "content-type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const body = (await res.json()) as { url?: string; error?: { message?: string } };
    if (!res.ok || !body.url) throw new Error(body.error?.message ?? `Stripe answered ${res.status}`);
    return body.url;
  },

  verifyWebhook(rawBody: string, signature: string | null): WebhookResult | null {
    try {
      if (!verifyStripeSignature(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET ?? "")) return null;

      const event = JSON.parse(rawBody) as {
        type?: string;
        data?: { object?: { metadata?: { ref?: string }; amount_total?: number; currency?: string; payment_status?: string } };
      };
      const session = event.data?.object;
      const ref = session?.metadata?.ref;
      if (!ref || !session?.currency) return { externalId: "", status: "IGNORED", amount: 0 };
      const amount = (session.amount_total ?? 0) / minorPerMajor(session.currency);
      if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded")
        return { externalId: ref, status: session.payment_status === "paid" ? "SUCCEEDED" : "IGNORED", amount };
      if (event.type === "checkout.session.async_payment_failed") return { externalId: ref, status: "FAILED", amount };
      return { externalId: ref, status: "IGNORED", amount };
    } catch {
      // Malformed input is an unauthenticated caller, not a crash.
      return null;
    }
  },
};
