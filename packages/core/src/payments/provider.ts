/**
 * The gateway boundary.
 *
 * One interface, two adapters. `manual` needs no secrets and runs only in
 * development and test; `stripe` is Stripe Checkout. Swapping one for the other
 * is an env var, and nothing outside this directory knows which is in use.
 */

export type IntentArgs = {
  invoiceId: string;
  /** Minor units are the provider convention; we hold major units everywhere else. */
  amount: number;
  currency: string;
  reference: string;
  returnUrl: string;
};

export type CreatedIntent = {
  externalId: string;
  /** Where to send the payer. Undefined means this app hosts the page itself. */
  redirectUrl?: string;
};

/** Opening a hosted checkout for an intent already on file. */
export type CheckoutArgs = IntentArgs & { externalId: string };

export type WebhookResult = {
  externalId: string;
  /** IGNORED: authentic, but nothing to act on. Acknowledged so the provider stops retrying. */
  status: "SUCCEEDED" | "FAILED" | "IGNORED";
  amount: number;
};

export type Provider = {
  key: string;
  /** Whether this adapter has what it needs to run. */
  ready(): boolean;
  createIntent(args: IntentArgs): Promise<CreatedIntent>;
  /** A hosted payment page for the payer, opened at the moment they click Pay. Absent: this app hosts it. */
  checkout?(args: CheckoutArgs): Promise<string>;
  /**
   * Parse and authenticate a webhook body. Returns null for anything it cannot
   * vouch for — malformed, unsigned, or an event we do not care about. Never
   * throws, because a throw here becomes a 500 and the provider retries forever.
   */
  verifyWebhook(rawBody: string, signature: string | null): WebhookResult | null;
};

/** 32 bytes of entropy, URL-safe. The unguessable half of /pay/[token]. */
export async function mintToken(): Promise<string> {
  const { randomBytes } = await import("node:crypto");
  return randomBytes(32).toString("base64url");
}
