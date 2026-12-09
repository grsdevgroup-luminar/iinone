import test from "node:test";
import assert from "node:assert/strict";

import { manual } from "./manual.ts";
import { stripe } from "./stripe.ts";
import { provider } from "./index.ts";
import { mintToken } from "./provider.ts";

const args = {
  invoiceId: "inv1",
  amount: 1200,
  currency: "USD",
  reference: "IINONE/INV/2026/0001",
  returnUrl: "https://x.test/pay/tok",
};

test("the manual adapter is ready only in development or test: anywhere else it fails closed", () => {
  const env = process.env.NODE_ENV;
  try {
    for (const [value, ready] of [["development", true], ["test", true], ["production", false], ["staging", false], [undefined, false]] as const) {
      if (value === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = value;
      assert.equal(manual.ready(), ready, `NODE_ENV=${value}`);
    }
  } finally {
    if (env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = env;
  }
});

test("the manual adapter hosts its own pay page", async () => {
  const intent = await manual.createIntent(args);
  assert.match(intent.externalId, /^man_[0-9a-f]{24}$/);
  assert.equal(intent.redirectUrl, undefined, "no redirect: this app renders the page");
});

test("each intent gets its own id", async () => {
  const ids = await Promise.all([manual.createIntent(args), manual.createIntent(args)]);
  assert.notEqual(ids[0].externalId, ids[1].externalId);
});

test("a well-formed webhook parses", () => {
  const out = manual.verifyWebhook(JSON.stringify({ externalId: "man_x", amount: 1200 }), null);
  assert.deepEqual(out, { externalId: "man_x", status: "SUCCEEDED", amount: 1200 });
});

test("a failure event is carried through rather than assumed successful", () => {
  const out = manual.verifyWebhook(
    JSON.stringify({ externalId: "man_x", amount: 1200, status: "FAILED" }),
    null,
  );
  assert.equal(out?.status, "FAILED");
});

test("garbage returns null and never throws", () => {
  // A throw here becomes a 500, and a provider will retry a hostile request
  // for days. Refusing quietly is the whole contract.
  for (const body of ["", "not json", "{}", '{"externalId":""}', '{"externalId":"x"}', "null", "[]"]) {
    assert.doesNotThrow(() => manual.verifyWebhook(body, null));
    assert.equal(manual.verifyWebhook(body, null), null, `accepted: ${body}`);
  }
});

test("a non-numeric amount is refused", () => {
  assert.equal(manual.verifyWebhook('{"externalId":"x","amount":"1200"}', null), null);
});

test("stripe is not ready without its keys, and verifies webhook signatures", async () => {
  const { createHmac } = await import("node:crypto");
  const saved = [process.env.STRIPE_SECRET_KEY, process.env.STRIPE_WEBHOOK_SECRET];
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_WEBHOOK_SECRET;
  assert.equal(stripe.ready(), false);

  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
  const event = (type: string, status: string, currency = "usd", amount = 120000) =>
    JSON.stringify({ type, data: { object: { metadata: { ref: "ref_1" }, amount_total: amount, currency, payment_status: status } } });
  const sign = (body: string, t = Math.floor(Date.now() / 1000), secret = "whsec_test") =>
    `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

  const paid = event("checkout.session.completed", "paid");
  assert.deepEqual(stripe.verifyWebhook(paid, sign(paid)), { externalId: "ref_1", status: "SUCCEEDED", amount: 1200 });
  assert.equal(stripe.verifyWebhook(paid, sign(paid, undefined, "wrong")), null, "bad secret");
  assert.equal(stripe.verifyWebhook(paid, sign(paid, Math.floor(Date.now() / 1000) - 3600)), null, "stale timestamp");
  assert.equal(stripe.verifyWebhook(paid, null), null, "unsigned");
  assert.equal(stripe.verifyWebhook(`${paid} `, sign(paid)), null, "body altered");

  const unpaid = event("checkout.session.completed", "unpaid");
  assert.equal(stripe.verifyWebhook(unpaid, sign(unpaid))?.status, "IGNORED");
  const yen = event("checkout.session.completed", "paid", "jpy", 5000);
  assert.equal(stripe.verifyWebhook(yen, sign(yen))?.amount, 5000, "zero-decimal currency");

  delete process.env.STRIPE_WEBHOOK_SECRET;
  if (saved[0]) process.env.STRIPE_SECRET_KEY = saved[0];
  if (saved[1]) process.env.STRIPE_WEBHOOK_SECRET = saved[1];
});

test("a half-configured provider falls back to manual instead of breaking billing", () => {
  assert.equal(provider("stripe").key, "manual");
  assert.equal(provider("nonsense").key, "manual");
  assert.equal(provider("manual").key, "manual");
});

test("pay tokens are long, URL-safe and unique", async () => {
  const a = await mintToken();
  const b = await mintToken();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
});
