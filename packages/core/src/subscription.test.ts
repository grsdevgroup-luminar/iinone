import { test } from "node:test";
import assert from "node:assert/strict";

import { entitlement, fromStripeStatus, hasRoom, MODULE_KEYS } from "./subscription.ts";

const now = new Date("2026-12-10T12:00:00Z");
const plan = { modules: "cases, portal,bogus,cases", maxStaff: 5, maxClients: 0 };

test("a body with no plan keeps full access", () => {
  const e = entitlement({ subStatus: "TRIALING", trialEndsAt: null }, null, now);
  assert.equal(e.unmanaged, true);
  assert.equal(e.readOnly, false);
  assert.deepEqual(e.modules, MODULE_KEYS);
});

test("plan modules are parsed, deduped and unknown keys dropped", () => {
  const e = entitlement({ subStatus: "ACTIVE", trialEndsAt: null }, plan, now);
  assert.deepEqual(e.modules, ["cases", "portal"]);
  assert.equal(e.readOnly, false);
});

test("a live trial counts days; an expired one is read-only", () => {
  const live = entitlement({ subStatus: "TRIALING", trialEndsAt: "2026-12-13T00:00:00Z" }, plan, now);
  assert.equal(live.trialDaysLeft, 3);
  assert.equal(live.readOnly, false);
  const over = entitlement({ subStatus: "TRIALING", trialEndsAt: "2026-12-09T00:00:00Z" }, plan, now);
  assert.equal(over.readOnly, true);
  assert.equal(over.trialDaysLeft, 0);
});

test("cancelled is read-only; past due and complimentary still work", () => {
  assert.equal(entitlement({ subStatus: "CANCELED", trialEndsAt: null }, plan, now).readOnly, true);
  assert.equal(entitlement({ subStatus: "PAST_DUE", trialEndsAt: null }, plan, now).readOnly, false);
  assert.equal(entitlement({ subStatus: "COMPLIMENTARY", trialEndsAt: null }, plan, now).readOnly, false);
});

test("limits: zero is unlimited", () => {
  assert.equal(hasRoom(0, 999), true);
  assert.equal(hasRoom(5, 4), true);
  assert.equal(hasRoom(5, 5), false);
});

test("stripe statuses map, and in-progress ones change nothing", () => {
  assert.equal(fromStripeStatus("active"), "ACTIVE");
  assert.equal(fromStripeStatus("unpaid"), "CANCELED");
  assert.equal(fromStripeStatus("incomplete"), null);
});

test("stripe signatures: right secret passes, tampering and stale timestamps fail", async () => {
  const { createHmac } = await import("node:crypto");
  const { verifyStripeSignature } = await import("./payments/stripe.ts");
  const body = '{"id":"evt_1"}';
  const t = Math.floor(now.getTime() / 1000);
  const sig = (secret: string, at = t, b = body) => `t=${at},v1=${createHmac("sha256", secret).update(`${at}.${b}`).digest("hex")}`;
  assert.equal(verifyStripeSignature(body, sig("whsec_a"), "whsec_a", now.getTime()), true);
  assert.equal(verifyStripeSignature(body, sig("whsec_b"), "whsec_a", now.getTime()), false);
  assert.equal(verifyStripeSignature('{"id":"evt_2"}', sig("whsec_a"), "whsec_a", now.getTime()), false);
  assert.equal(verifyStripeSignature(body, sig("whsec_a", t - 3600), "whsec_a", now.getTime()), false);
  assert.equal(verifyStripeSignature(body, sig("whsec_a"), "", now.getTime()), false);
});
