import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanCode, hashCode, hashToken, mintCode, mintToken, tokenExpiry, verifyCode } from "./auth.ts";

test("codes are always six digits, leading zeros included", () => {
  for (let i = 0; i < 2000; i++) assert.match(mintCode(), /^\d{6}$/);
});

test("code round trip", async () => {
  const h = await hashCode("012345");
  assert.ok(!h.includes("012345"));
  assert.ok(await verifyCode("012345", h));
  assert.equal(await verifyCode("12345", h), false);
  assert.equal(await verifyCode("012345", "garbage"), false);
  assert.notEqual(await hashCode("012345"), h);
});

test("a pasted code loses its spaces and dash", () => {
  assert.equal(cleanCode(" 012 345 "), "012345");
  assert.equal(cleanCode("012-345"), "012345");
});

test("tokens are opaque and hash deterministically", () => {
  const { token, hash } = mintToken();
  assert.equal(hashToken(token), hash);
  assert.notEqual(mintToken().token, token);
});

test("expiry", () => {
  const now = new Date("2026-09-12T00:00:00Z");
  assert.equal(tokenExpiry("CODE", now).toISOString(), "2026-09-12T00:10:00.000Z");
  assert.equal(tokenExpiry("SESSION", now).toISOString(), "2026-10-12T00:00:00.000Z");
});
