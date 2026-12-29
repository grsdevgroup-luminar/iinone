import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { setup } from "../dist/setup.js";
import { captureCodes, login, requestCode, send, signup as signUp } from "./sign-in.mjs";

/**
 * The platform console over HTTP: only an operator gets in, and suspending a
 * body locks its people out at once while leaving the operator untouched.
 */
const schema = `test_platform_${process.pid}`;
const base0 = process.env.DATABASE_URL;
process.env.DATABASE_URL = `${base0}${base0.includes("?") ? "&" : "?"}schema=${schema}`;
execSync("pnpm exec prisma migrate deploy", { env: process.env, stdio: "ignore" });

let app;
let db;
let base;

before(async () => {
  app = setup(await NestFactory.create(AppModule, { logger: false, rawBody: true }));
  await app.listen(0);
  base = `${await app.getUrl()}/api`;
  db = app.get(PrismaService);
  captureCodes(app);
});
after(async () => {
  await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
  await app.close();
});

const post = (path, body, cookie = "") =>
  fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body ?? {}),
  });
const get = (path, cookie = "") => fetch(`${base}${path}`, { headers: { cookie } });
const cookieOf = (res) => res.headers.getSetCookie()[0].split(";")[0];

const signup = async (bodyName, email) => cookieOf(await signUp(base, { bodyName, name: bodyName, email }));

let ops;
let tenant;

test("the operator signs in from the environment, not from an account", async () => {
  process.env.SUPER_ADMIN_EMAIL = "ops@platform.example";
  process.env.SUPER_ADMIN_PASSWORD = "operator-secret";
  const mine = await requestCode(base, "ops@platform.example");
  const wrong = String((Number(mine.code) + 1) % 1e6).padStart(6, "0");
  assert.equal((await send(base, "/auth/login", { ...mine, code: wrong })).status, 401);
  const res = await send(base, "/auth/login", { ...mine, email: " OPS@platform.example" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).home, "/platform");
  ops = cookieOf(res);
  assert.equal(await db.user.count({ where: { email: "ops@platform.example" } }), 0, "no user row behind it");

  const me = await (await get("/auth/me", ops)).json();
  assert.equal(me.superAdmin, true);
  assert.equal(me.bodyId, "");
  // Belongs to no body, so no tenant route will take it.
  assert.equal((await get("/settings/body", ops)).status, 403);
  // Forged or stale tokens get nothing; changing SUPER_ADMIN_PASSWORD revokes the cookie.
  assert.equal((await get("/platform/overview", "session=op.9999999999999.forged")).status, 401);
  process.env.SUPER_ADMIN_PASSWORD = "rotated";
  assert.equal((await get("/platform/overview", ops)).status, 401);
  process.env.SUPER_ADMIN_PASSWORD = "operator-secret";
  // The address cannot be taken by a tenant account either.
  assert.equal((await signUp(base, { bodyName: "Evil", name: "E", email: "ops@platform.example" })).status, 400);
});

test("only an operator reaches the console", async () => {
  tenant = await signup("Tenant Cert", "boss@tenant.example");

  assert.equal((await get("/platform/overview")).status, 401);
  assert.equal((await get("/platform/overview", tenant)).status, 403);
  assert.equal((await get("/platform/bodies", tenant)).status, 403);
  assert.equal((await get("/auth/me", tenant).then((r) => r.json())).superAdmin, false);

  const o = await (await get("/platform/overview", ops)).json();
  assert.equal(o.totals.bodies, 1);
  assert.equal(o.activity.length, 30);
  assert.equal(o.cyclesByMonth.length, 12);

  const list = await (await get("/platform/bodies?q=tenant", ops)).json();
  assert.deepEqual(list.map((b) => b.slug), ["tenant-cert"]);
  assert.equal(list[0].spark.length, 14);
});

test("suspension signs everyone out and refuses login until reactivated", async () => {
  const { id } = await db.certificationBody.findUniqueOrThrow({ where: { slug: "tenant-cert" } });

  assert.equal((await post(`/platform/bodies/${id}/suspend`, { reason: "" }, ops)).status, 400);
  assert.equal((await post(`/platform/bodies/${id}/suspend`, { reason: "Unpaid" }, ops)).status, 204);

  assert.equal((await get("/auth/me", tenant)).status, 401);
  const refused = await login(base, "boss@tenant.example");
  assert.equal(refused.status, 401);
  assert.match((await refused.json()).message, /suspended/);

  const user = await db.user.findUniqueOrThrow({ where: { email: "boss@tenant.example" } });
  assert.equal((await post(`/platform/users/${user.id}/impersonate`, {}, ops)).status, 400);

  assert.equal((await post(`/platform/bodies/${id}/reactivate`, {}, ops)).status, 204);
  assert.equal((await login(base, "boss@tenant.example")).status, 200);

  const trail = await db.auditLog.findMany({ where: { bodyId: id, action: { startsWith: "Platform:" } } });
  assert.equal(trail.length, 2);
});

test("an operator can sign in as a tenant user", async () => {
  const user = await db.user.findUniqueOrThrow({ where: { email: "boss@tenant.example" } });
  const res = await post(`/platform/users/${user.id}/impersonate`, {}, ops);
  assert.equal(res.status, 200);
  const me = await (await get("/auth/me", cookieOf(res))).json();
  assert.equal(me.email, "boss@tenant.example");

});

const patch = (path, body, cookie = "") =>
  fetch(`${base}${path}`, { method: "PATCH", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });

test("an operator creates a tenant whose founder is only invited", async () => {
  const boss = cookieOf(await login(base, "boss@tenant.example"));
  assert.equal((await post("/platform/bodies", { bodyName: "Made By Ops", name: "Founder", email: "f@ops-made.example" }, boss)).status, 403);
  const res = await post("/platform/bodies", { bodyName: "Made By Ops", name: "Founder", email: "f@ops-made.example" }, ops);
  assert.equal(res.status, 201);
  const made = await res.json();
  assert.deepEqual(Object.keys(made), ["id"]);
  const { id } = made;
  const invite = await db.emailMessage.findFirstOrThrow({ where: { to: "f@ops-made.example", kind: "AUTH" } });
  assert.match(invite.bodyHtml, /\/login"/);
  const founder = await db.user.findUniqueOrThrow({ where: { email: "f@ops-made.example" }, omit: { passwordHash: false } });
  assert.equal(founder.bodyId, id);
  assert.equal(founder.passwordHash, null);
  // Same rules as signup: the address is unique and reserved slugs stay reserved.
  assert.equal((await post("/platform/bodies", { bodyName: "Again", name: "F", email: "f@ops-made.example" }, ops)).status, 400);
  assert.equal((await post("/platform/bodies", { bodyName: "X", name: "F", email: "x@x.example", slug: "platform" }, ops)).status, 400);
});

test("profile edits and role changes are validated and land in the tenant's trail", async () => {
  const { id } = await db.certificationBody.findUniqueOrThrow({ where: { slug: "tenant-cert" } });
  assert.equal((await patch(`/platform/bodies/${id}`, { timeZone: "Mars/Olympus" }, ops)).status, 400);
  assert.equal((await patch(`/platform/bodies/${id}`, { tradingName: "  " }, ops)).status, 400);
  assert.equal((await patch(`/platform/bodies/${id}`, { tradingName: "Renamed Cert", timeZone: "Europe/London", dayRate: 1 }, ops)).status, 204);
  const b = await db.certificationBody.findUniqueOrThrow({ where: { id } });
  assert.equal(b.tradingName, "Renamed Cert");
  assert.equal(b.dayRate, 550, "the fee book is not the operator's to change");

  const user = await db.user.findUniqueOrThrow({ where: { email: "boss@tenant.example" } });
  assert.equal((await patch(`/platform/users/${user.id}/roles`, { roles: ["CLIENT"] }, ops)).status, 400);
  assert.equal((await patch(`/platform/users/${user.id}/roles`, { roles: ["AUDITOR", "ADMIN", "BOGUS"] }, ops)).status, 204);
  assert.equal((await db.user.findUniqueOrThrow({ where: { id: user.id } })).roles, "AUDITOR,ADMIN");

  const trail = await (await get(`/platform/audit?body=${id}&platform=1`, ops)).json();
  assert.ok(trail.some((l) => l.action === "Platform: profile edited" && l.detail.includes("Renamed Cert")));
  assert.ok(trail.some((l) => l.action === "Platform: roles changed"));
});

test("pulse, sessions and outbox see across tenants; ending a session signs that device out", async () => {
  const pulse = await (await get("/platform/pulse", ops)).json();
  assert.equal(pulse.bodies, 2);
  assert.ok(pulse.pendingInvites >= 1);

  const cookie = cookieOf(await login(base, "boss@tenant.example"));
  const live = await (await get("/platform/sessions", ops)).json();
  const mine = live.filter((s) => s.user.email === "boss@tenant.example");
  assert.ok(mine.length >= 1);
  for (const s of mine) assert.equal((await fetch(`${base}/platform/sessions/${s.id}`, { method: "DELETE", headers: { cookie: ops } })).status, 204);
  assert.equal((await get("/auth/me", cookie)).status, 401);

  const emails = await (await get("/platform/emails", ops)).json();
  assert.ok(emails.some((m) => m.to === "f@ops-made.example" && m.kind === "AUTH"));
  assert.ok(!("bodyHtml" in emails[0]));

  assert.equal((await login(base, "f@ops-made.example")).status, 200);
  assert.equal((await (await get("/platform/pulse", ops)).json()).pendingInvites, pulse.pendingInvites - 1);
});
