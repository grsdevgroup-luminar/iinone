import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { setup } from "../dist/setup.js";
import { captureCodes, codesFor, login as codeLogin, requestCode, send, signup, throughResend } from "./sign-in.mjs";

/**
 * The routes the other suites leave out: logout, invites, link misuse, the
 * people admin and the platform's per-user tools.
 */
const schema = `test_features_${process.pid}`;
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

const call = (method, path, body, cookie = "") =>
  fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: body && JSON.stringify(body) });
const cookieOf = (res) => res.headers.getSetCookie()[0].split(";")[0];
const login = async (email) => cookieOf(await codeLogin(base, email));
const wrongFor = (code) => String((Number(code) + 1) % 1e6).padStart(6, "0");

let admin;

test("signup validates its input", async () => {
  const ok = { bodyName: "Feat Cert", name: "Fay", email: "fay@feat.example" };
  assert.equal((await call("POST", "/auth/signup/code", { ...ok, email: "not-an-email" })).status, 400);
  assert.equal((await call("POST", "/auth/signup/code", { ...ok, bodyName: "  " })).status, 400);
  assert.equal((await call("POST", "/auth/signup/code", { ...ok, slug: "signup" })).status, 400);
  assert.equal((await call("POST", "/auth/signup", ok)).status, 400, "no code, no account");
  assert.equal(codesFor(ok.email).length, 0, "a refused form sends nothing");
  const res = await signup(base, ok);
  assert.equal(res.status, 201);
  admin = cookieOf(res);
  const taken = await signup(base, { ...ok, email: "x@feat.example" });
  assert.match((await taken.json()).message, /web address is taken/);
});

test("login ignores email case; logout kills the session server-side", async () => {
  const c = await login("FAY@Feat.Example");
  assert.equal((await call("GET", "/auth/me", undefined, c)).status, 200);
  const out = await call("POST", "/auth/logout", undefined, c);
  assert.equal(out.status, 204);
  assert.match(out.headers.getSetCookie()[0], /session=;/);
  assert.equal((await call("GET", "/auth/me", undefined, c)).status, 401);
  assert.equal((await call("POST", "/auth/logout")).status, 204); // no cookie is fine
});

test("a garbage code is refused without burning the real one, which may be typed with spaces or dashes", async () => {
  const mine = await requestCode(base, "FAY@feat.example");
  for (const code of ["nope", "", wrongFor(mine.code)])
    assert.equal((await send(base, "/auth/login", { ...mine, code })).status, 401, code);
  const spaced = ` ${mine.code.slice(0, 3)}-${mine.code.slice(3)} `;
  const res = await send(base, "/auth/login", { ...mine, code: spaced });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).home, "/work");
  admin = cookieOf(res);
});

test("an expired code is refused", async () => {
  const mine = await requestCode(base, "fay@feat.example");
  await db.loginCode.update({ where: { id: mine.challenge }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await send(base, "/auth/login", mine)).status, 401);
});

test("an expired session is refused", async () => {
  const c = await login("fay@feat.example");
  const me = await (await call("GET", "/auth/me", undefined, c)).json();
  await db.session.updateMany({ where: { userId: me.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await call("GET", "/auth/me", undefined, c)).status, 401);
  admin = await login("fay@feat.example");
});

let audId;

test("people: invite → sign in with a code; resend; edit roles; delete", async () => {
  const dupe = await call("POST", "/settings/people", { name: "Fay2", email: "fay@feat.example", roles: ["AUDITOR"] }, admin);
  assert.equal(dupe.status, 400);

  ({ id: audId } = await (await call("POST", "/settings/people", { name: "Aud", email: "aud@feat.example", roles: ["AUDITOR"] }, admin)).json());
  const person = async () => (await call("GET", `/settings/people/${audId}`, undefined, admin)).json();
  const invited = await person();
  assert.equal(invited.user.active, false);
  assert.equal("pendingLink" in invited, false);

  const invite = await db.emailMessage.findFirstOrThrow({ where: { to: "aud@feat.example", kind: "AUTH" } });
  assert.match(invite.bodyHtml, /\/login"/);
  assert.equal((await codeLogin(base, "aud@feat.example")).status, 200);
  assert.equal((await (await call("GET", `/settings/people/${audId}`, undefined, admin)).json()).user.active, true);

  const count = () => db.emailMessage.count({ where: { to: "aud@feat.example", kind: "AUTH" } });
  const sentBefore = await count();
  assert.equal((await call("POST", `/settings/people/${audId}/invite`, undefined, admin)).status, 204);
  assert.equal(await count(), sentBefore + 1);

  assert.equal(
    (await call("PUT", `/settings/people/${audId}`, { name: "Aud Two", email: "aud@feat.example", roles: ["AUDITOR", "TECHNICAL_REVIEWER"], competences: ["ISO9001"] }, admin)).status,
    204,
  );
  const u = await db.user.findUniqueOrThrow({ where: { id: audId } });
  assert.equal(u.roles, "AUDITOR,TECHNICAL_REVIEWER");
  assert.equal(u.competences, "ISO9001");

  const { id: tmp } = await (await call("POST", "/settings/people", { name: "Tmp", email: "tmp@feat.example", roles: ["SALES"] }, admin)).json();
  assert.equal((await call("DELETE", `/settings/people/${tmp}`, undefined, admin)).status, 204);
  assert.equal((await call("GET", `/settings/people/${tmp}`, undefined, admin)).status, 404);
});

test("people: an edit cannot blank the name, or take another's email", async () => {
  const put = (body) => call("PUT", `/settings/people/${audId}`, { name: "Aud Two", email: "aud@feat.example", roles: ["AUDITOR"], ...body }, admin);
  assert.equal((await put({ name: "  " })).status, 400, "blank name");
  assert.equal((await put({ email: "" })).status, 400, "blank email");
  assert.equal((await put({ email: "fay@feat.example" })).status, 400, "duplicate email");
  // No roles is how someone is deactivated (settings-access.ts), so it is allowed.
  assert.equal((await put({ roles: [] })).status, 204);
  await put({});
});

test("people: an admin cannot delete or demote themselves", async () => {
  const me = await (await call("GET", "/auth/me", undefined, admin)).json();
  const demote = await call("PUT", `/settings/people/${me.id}`, { name: me.name, email: me.email, roles: ["AUDITOR"] }, admin);
  assert.equal(demote.status, 400, "self-demote");
  assert.equal((await call("DELETE", `/settings/people/${me.id}`, undefined, admin)).status, 400, "self-delete");
});

test("declarations can be removed", async () => {
  const org = await (await call("POST", "/clients", { name: "Delta Ltd", employees: 5 }, admin)).json();
  assert.equal((await call("POST", `/settings/people/${audId}/declarations`, { organizationId: org.id, reason: "Cousin" }, admin)).status, 204);
  const d = await db.impartialityDeclaration.findFirstOrThrow({ where: { userId: audId } });
  assert.equal((await call("DELETE", `/settings/declarations/${d.id}`, undefined, admin)).status, 204);
  assert.equal(await db.impartialityDeclaration.count({ where: { userId: audId } }), 0);
});

test("templates: an unused one archives", async () => {
  const { key } = await (await call("POST", "/settings/templates", { name: "Scratch" }, admin)).json();
  assert.equal((await call("POST", `/settings/templates/${key}/archive`, undefined, admin)).status, 204);
  assert.equal((await db.formTemplate.findFirstOrThrow({ where: { key } })).archived, true);
});

test("a non-admin can read settings but change none of it", async () => {
  const aud = await login("aud@feat.example");
  assert.equal((await call("GET", "/settings/body", undefined, aud)).status, 200);
  const writes = [
    ["PUT", "/settings/identity", { tradingName: "Hijack" }],
    ["PUT", "/settings/billing", { paymentTermsDays: 5 }],
    ["PUT", "/settings/fees", { dayRate: 1 }],
    ["POST", "/settings/people", { name: "X", email: "x2@feat.example", roles: ["ADMIN"] }],
    ["PUT", `/settings/people/${audId}`, { name: "Aud", email: "aud@feat.example", roles: ["ADMIN"] }],
    ["DELETE", `/settings/people/${audId}`],
    ["POST", "/settings/schemes/ISO9001/sign-off", { controlledCopy: "x" }],
  ];
  for (const [m, p, b] of writes) assert.equal((await call(m, p, b, aud)).status, 403, `${m} ${p}`);
});

test("duration tables: a scheme manager signs off; other roles read them and are told why not", async () => {
  await call("POST", "/settings/people", { name: "Sam", email: "sam@feat.example", roles: ["SCHEME_MANAGER"] }, admin);
  const sm = await login("sam@feat.example");
  assert.equal((await call("POST", "/settings/schemes/ISO9001/sign-off", { controlledCopy: "x" }, sm)).status, 204);

  await call("POST", "/settings/people", { name: "Rev", email: "rev@feat.example", roles: ["APP_REVIEWER"] }, admin);
  const rev = await login("rev@feat.example");
  assert.equal((await call("GET", "/settings/schemes/ISO9001", undefined, rev)).status, 200);
  const refused = await call("POST", "/settings/schemes/ISO9001/sign-off", { controlledCopy: "x" }, rev);
  assert.equal(refused.status, 403);
  assert.match((await refused.json()).message, /Certification Administrator or a Scheme Manager/);
  assert.equal((await call("PUT", "/settings/schemes/ISO9001", { bandOverrides: "", notes: "" }, rev)).status, 403);
});

test("platform: every route is refused to a tenant admin", async () => {
  const me = await (await call("GET", "/auth/me", undefined, admin)).json();
  for (const [m, p] of [
    ["GET", "/platform/overview"],
    ["GET", "/platform/bodies"],
    ["GET", `/platform/bodies/${me.bodyId}`],
    ["POST", `/platform/bodies/${me.bodyId}/suspend`],
    ["POST", `/platform/bodies/${me.bodyId}/reactivate`],
    ["GET", "/platform/users"],
    ["POST", `/platform/users/${me.id}/invite`],
    ["POST", `/platform/users/${me.id}/sign-out`],
    ["POST", `/platform/users/${me.id}/impersonate`],
  ])
    assert.equal((await call(m, p, m === "GET" ? undefined : { reason: "x" }, admin)).status, 403, `${m} ${p}`);
});

const operator = async () => {
  process.env.SUPER_ADMIN_EMAIL = "root@platform.example";
  process.env.SUPER_ADMIN_PASSWORD = "operator-secret";
  return login("root@platform.example");
};

test("platform: body detail, user search, resend invite, sign-out everywhere", async () => {
  // A plain tenant; later tests use it as one.
  await signup(base, { bodyName: "Platform HQ", name: "Ops", email: "ops@platform.example" });
  const ops = await operator();
  assert.equal((await (await call("GET", "/auth/me", undefined, ops)).json()).superAdmin, true);

  const { bodyId } = await db.user.findUniqueOrThrow({ where: { email: "fay@feat.example" } });
  const detail = await call("GET", `/platform/bodies/${bodyId}`, undefined, ops);
  assert.equal(detail.status, 200);
  assert.ok(JSON.stringify(await detail.json()).includes("Feat Cert"));
  assert.equal((await call("GET", "/platform/bodies/nope", undefined, ops)).status, 404);

  const users = await (await call("GET", "/platform/users?q=aud@feat", undefined, ops)).json();
  assert.deepEqual(users.map((u) => u.email), ["aud@feat.example"]);
  assert.ok(users.every((u) => !("passwordHash" in u)));

  const aud = await login("aud@feat.example");
  const invites = () => db.emailMessage.count({ where: { to: "aud@feat.example", kind: "AUTH" } });
  const sentBefore = await invites();
  const resent = await call("POST", `/platform/users/${users[0].id}/invite`, undefined, ops);
  assert.ok(resent.ok, `resend → ${resent.status}`);
  assert.equal(await resent.text(), "");
  assert.equal(await invites(), sentBefore + 1);
  assert.equal((await call("POST", `/platform/users/${users[0].id}/reset`, undefined, ops)).status, 404);

  const out = await (await call("POST", `/platform/users/${users[0].id}/sign-out`, undefined, ops)).json();
  assert.ok(out.count >= 1);
  assert.equal((await call("GET", "/auth/me", undefined, aud)).status, 401);
  assert.equal((await call("POST", "/platform/users/nope/sign-out", undefined, ops)).status, 404);

  const trail = await db.auditLog.findMany({ where: { bodyId, action: { startsWith: "Platform:" } } });
  assert.ok(trail.length >= 2);
});

test("an operator impersonating keeps the console, and logout ends it", async () => {
  const ops = await operator();
  const fay = await db.user.findUniqueOrThrow({ where: { email: "fay@feat.example" } });
  const as = cookieOf(await call("POST", `/platform/users/${fay.id}/impersonate`, undefined, ops));
  assert.equal((await call("GET", "/platform/overview", undefined, as)).status, 403);
  assert.equal((await call("POST", "/auth/logout", undefined, as)).status, 204);
  assert.equal((await call("GET", "/auth/me", undefined, as)).status, 401);
});

test("a hand-made client user lands on the portal", async () => {
  const org = await db.organization.findFirstOrThrow({ where: { name: "Delta Ltd" } });
  await db.user.create({
    data: { bodyId: org.bodyId, organizationId: org.id, name: "Del", email: "del@delta.example", roles: "CLIENT" },
  });
  const res = await codeLogin(base, "del@delta.example");
  assert.equal((await res.json()).home, "/portal");
  assert.equal((await call("GET", "/settings/body", undefined, cookieOf(res))).status, 403);
});

test("SaaS mail: each body sends under its own name, replies go to its own inbox", async () => {
  // Fay is back to admin; give two bodies their own reply addresses.
  await db.user.update({ where: { email: "fay@feat.example" }, data: { roles: "ADMIN" } });
  const fay = await login("fay@feat.example");
  assert.equal((await call("PUT", "/settings/identity", { tradingName: "Feat Cert", email: "office@feat.example" }, fay)).status, 204);
  const ops = await login("ops@platform.example");
  await call("PUT", "/settings/identity", { tradingName: "Platform HQ", email: "help@hq.example" }, ops);

  const idOf = async (email) => (await db.user.findUniqueOrThrow({ where: { email } })).id;
  const aud = await idOf("aud@feat.example");
  const hq = await idOf("ops@platform.example");
  const sent = await throughResend(4, async () => {
    assert.equal((await call("POST", `/settings/people/${aud}/invite`, undefined, fay)).status, 204);
    assert.equal((await call("POST", `/settings/people/${hq}/invite`, undefined, ops)).status, 204);
    await call("POST", "/auth/code", { email: "aud@feat.example" });
    // Codes go out in the background, so wait for the first to keep the order.
    await new Promise((r) => setTimeout(r, 500));
    await call("POST", "/auth/code", { email: "ops@platform.example" });
  });
  const [a, b, codeA, codeB] = sent;
  assert.equal(a.from, '"Feat Cert" <mail@iinone.example>');
  assert.equal(a.reply_to ?? a.replyTo, "office@feat.example");
  assert.equal(b.from, '"Platform HQ" <mail@iinone.example>');
  assert.equal(b.reply_to ?? b.replyTo, "help@hq.example");
  assert.deepEqual([codeA.from, codeB.from], [a.from, b.from]);

  // Each body's outbox holds only its own mail.
  const { bodyId } = await db.user.findUniqueOrThrow({ where: { email: "fay@feat.example" } });
  const outbox = await db.emailMessage.findMany({ where: { bodyId }, select: { to: true } });
  assert.ok(outbox.every((m) => !m.to.includes("platform.example")));
});

test("SaaS: invites and references carry the body, not the platform", async () => {
  const fay = await login("fay@feat.example");
  await call("POST", "/settings/people", { name: "New", email: "new@feat.example", roles: ["SALES"] }, fay);
  const invite = await db.emailMessage.findFirstOrThrow({ where: { to: "new@feat.example" } });
  assert.match(invite.subject, /^Feat Cert has invited you/);

  const org = await (await call("POST", "/clients", { name: "Epsilon", employees: 3 }, fay)).json();
  const cycle = await (await call("POST", `/clients/${org.id}/cycles`, { standards: ["ISO9001"] }, fay)).json();
  const { reference } = await db.certificationCycle.findUniqueOrThrow({ where: { id: cycle.id } });
  assert.match(reference, /^FEAT-CERT-\d{4}-0001$/);
});
