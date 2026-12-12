/**
 * Stripe's REST API for subscriptions, no SDK — the same choice as invoice
 * payments in @iinone/core/payments. Pinned to one API version so the shapes
 * read below (current_period_end on the subscription, invoice.subscription)
 * do not move under us when the account's default version changes.
 */
const VERSION = "2024-06-20";

/** Secret key and the subscriptions webhook's signing secret: both, or online billing stays off. */
export const billingReady = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_BILLING_WEBHOOK_SECRET);

const ZERO_DECIMAL = new Set("BIF CLP DJF GNF JPY KMF KRW MGA PYG RWF UGX VND VUV XAF XOF XPF".split(" "));
export const toMinor = (amount: number, currency: string) => Math.round(amount * (ZERO_DECIMAL.has(currency.toUpperCase()) ? 1 : 100));

export async function stripeApi<T = Record<string, unknown>>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  method: "GET" | "POST" = "POST",
): Promise<T> {
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") form.set(k, String(v));
  const url = `https://api.stripe.com/v1/${path}${method === "GET" && [...form].length ? `?${form}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "stripe-version": VERSION,
      ...(method === "POST" ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    body: method === "POST" ? form : undefined,
  });
  const body = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(body.error?.message ?? `Stripe answered ${res.status}`);
  return body;
}

export type StripeSubscription = {
  id: string;
  status: string;
  customer: string;
  metadata: Record<string, string>;
  trial_end: number | null;
  current_period_end?: number;
  items: {
    data: {
      id: string;
      current_period_end?: number;
      price: { id: string; metadata: Record<string, string>; recurring: { interval: string } | null };
    }[];
  };
};
