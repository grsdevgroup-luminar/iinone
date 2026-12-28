import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { setup } from "../dist/setup.js";
import { allCodes, captureCodes, codesFor, login, requestCode, send, signup, throughResend } from "./sign-in.mjs";

/**
 * The front door, end to end over HTTP, in a throwaway Postgres schema built
 * by the real migrations and dropped afterwards.
 */
const schema = `test_${process.pid}`;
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
    body: JSON.stringify(body),
  });
const get = (path, cookie = "") => fetch(`${base}${path}`, { headers: { cookie } });
const cookieOf = (res) => res.headers.getSetCookie()[0].split(";")[0];

const founder = { bodyName: "Acme Cert", name: "Ada", email: "ada@acme.example" };
const wrongFor = (code) => String((Number(code) + 1) % 1e6).padStart(6, "0");
const tryCode = (attempt) => send(base, "/auth/login", attempt);
/** A user with an account and no history of code requests, so limits start from zero. */
const member = async (email) => {
  const { bodyId } = await db.user.findUniqueOrThrow({ where: { email: founder.email } });
  return db.user.create({ data: { bodyId, name: "Mem", email, roles: "AUDITOR" } });
};

test("signup creates a body, signs the founder in, and refuses a duplicate", async () => {
  const res = await signup(base, founder);
  assert.equal(res.status, 201);
  assert.equal((await res.json()).home, "/work");
  const me = await (await get("/auth/me", cookieOf(res))).json();
  assert.equal(me.email, founder.email);
  assert.ok(!me.roles.includes("CLIENT"));
  assert.equal(await db.pipelineStage.count({ where: { bodyId: me.bodyId } }) > 0, true);

  const dup = await signup(base, { ...founder, bodyName: "Other" });
  assert.equal(dup.status, 400);
  assert.match((await dup.json()).message, /already has an account/);
});

test("no session is refused", async () => {
  assert.equal((await get("/clients")).status, 401);
  assert.equal((await tryCode({ email: founder.email, challenge: "none", code: "000000" })).status, 401);
});

test("login round trip; a wrong code is refused and the right one works exactly once", async () => {
  const mine = await requestCode(base, founder.email);
  assert.match(mine.code, /^\d{6}$/);
  const row = await db.loginCode.findUniqueOrThrow({ where: { id: mine.challenge } });
  assert.ok(!row.codeHash.includes(mine.code));

  const wrong = await tryCode({ ...mine, code: wrongFor(mine.code) });
  assert.equal(wrong.status, 401);
  const res = await tryCode(mine);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).home, "/work");
  assert.equal((await (await get("/auth/me", cookieOf(res))).json()).email, founder.email);

  const reused = await tryCode(mine);
  assert.equal(reused.status, 401);
  assert.equal((await reused.json()).message, (await wrong.json()).message);
});

test("parallel submissions of the right code open one session", async () => {
  const mine = await requestCode(base, founder.email);
  const statuses = (await Promise.all(Array.from({ length: 4 }, () => tryCode(mine)))).map((r) => r.status);
  assert.deepEqual(statuses.sort(), [200, 401, 401, 401]);
});

test("an unknown email gets the same answer and no code", async () => {
  const known = await send(base, "/auth/code", { email: founder.email });
  const unknown = await send(base, "/auth/code", { email: "nobody@x.example" });
  assert.deepEqual([known.status, unknown.status], [200, 200]);
  const [a, b] = [await known.json(), await unknown.json()];
  assert.deepEqual(Object.keys(b), Object.keys(a));
  assert.equal(b.challenge.length, a.challenge.length);
  // Nothing signals that the background work for an unknown address is over.
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(await db.loginCode.count({ where: { email: "nobody@x.example" } }), 0);
  assert.equal(codesFor("nobody@x.example").length, 0);
});

for (const [how, guess] of [
  ["one at a time", async (n, attempt) => {
    for (let i = 0; i < n; i++) assert.equal((await tryCode(attempt)).status, 401);
  }],
  ["in parallel", async (n, attempt) => {
    const all = await Promise.all(Array.from({ length: n }, () => tryCode(attempt)));
    assert.ok(all.every((r) => r.status === 401));
  }],
]) {
  test(`five wrong guesses ${how} kill the code`, async () => {
    const mine = await requestCode(base, founder.email);
    await guess(5, { ...mine, code: wrongFor(mine.code) });
    assert.equal((await tryCode(mine)).status, 401);
    assert.equal((await db.loginCode.findUniqueOrThrow({ where: { id: mine.challenge } })).attempts, 5);
    assert.equal((await tryCode(await requestCode(base, founder.email))).status, 200);
  });
}

test("four wrong guesses leave the code usable", async () => {
  const mine = await requestCode(base, founder.email);
  for (let i = 0; i < 4; i++) await tryCode({ ...mine, code: wrongFor(mine.code) });
  assert.equal((await tryCode(mine)).status, 200);
});

test("a code and its challenge belong to one person, and guesses elsewhere do not burn mine", async () => {
  await member("other@acme.example");
  const mine = await requestCode(base, founder.email);
  const theirs = await requestCode(base, "other@acme.example");
  for (const stolen of [
    { ...mine, challenge: theirs.challenge },
    { ...theirs, email: mine.email },
    { ...mine, email: theirs.email },
  ])
    assert.equal((await tryCode(stolen)).status, 401);
  for (let i = 0; i < 6; i++) await tryCode({ ...theirs, code: wrongFor(theirs.code) });
  assert.equal((await tryCode(theirs)).status, 401);
  assert.equal((await tryCode(mine)).status, 200);
});

test("an expired code is refused", async () => {
  const mine = await requestCode(base, founder.email);
  await db.loginCode.update({ where: { id: mine.challenge }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await tryCode(mine)).status, 401);
});

test("a code serves only the purpose and the address it was sent for", async () => {
  const gone = await member("gone@acme.example");
  const loginCode = await requestCode(base, gone.email);
  await db.user.delete({ where: { id: gone.id } });
  const fields = { bodyName: "Purpose Cert", name: "Gone", email: gone.email };
  assert.equal((await send(base, "/auth/signup", { ...fields, ...loginCode })).status, 401);

  const asked = await send(base, "/auth/signup/code", fields);
  assert.equal(asked.status, 200);
  const signupCode = { email: gone.email, challenge: (await asked.json()).challenge, code: codesFor(gone.email).at(-1) };
  assert.equal((await tryCode(signupCode)).status, 401);
  assert.equal((await send(base, "/auth/signup", { ...fields, ...signupCode, email: "else@acme.example" })).status, 401);
  assert.equal(await db.certificationBody.count({ where: { slug: "purpose-cert" } }), 0);
  assert.equal((await send(base, "/auth/signup", { ...fields, ...signupCode })).status, 201);
});

test("the eleventh code request in an hour is refused, for known and unknown addresses alike", async () => {
  await member("often@acme.example");
  const messages = [];
  let last;
  for (const email of ["often@acme.example", "stranger@x.example"]) {
    for (let i = 0; i < 10; i++) {
      if (email.startsWith("often")) last = await requestCode(base, email);
      else assert.equal((await send(base, "/auth/code", { email })).status, 200, `request ${i + 1}`);
    }
    const over = await send(base, "/auth/code", { email: ` ${email.toUpperCase()} ` });
    assert.equal(over.status, 429);
    messages.push((await over.json()).message);
  }
  assert.equal(messages[0], messages[1]);
  // Signing in clears the count.
  assert.equal((await tryCode(last)).status, 200);
  await requestCode(base, "often@acme.example");
});

test("exhausting the signup limit for an address does not block its sign-in codes", async () => {
  const fields = { bodyName: "Limit Cert", name: "Lim", email: "limit@acme.example" };
  for (let i = 0; i < 10; i++) assert.equal((await send(base, "/auth/signup/code", fields)).status, 200, `request ${i + 1}`);
  assert.equal((await send(base, "/auth/signup/code", fields)).status, 429);
  assert.equal((await send(base, "/auth/code", { email: fields.email })).status, 200);
});

test("refused signup forms never use up the limit", async () => {
  const fields = { bodyName: "Patient Cert", name: "Pat", email: "patient@acme.example" };
  for (let i = 0; i < 15; i++) assert.equal((await send(base, "/auth/signup/code", { ...fields, slug: "signup" })).status, 400);
  assert.equal((await send(base, "/auth/signup/code", fields)).status, 200);
});

test("the old sign-in routes are gone", async () => {
  assert.equal((await post("/auth/forgot", { email: founder.email })).status, 404);
  assert.equal((await post("/auth/set-password", { token: "x" })).status, 404);
});

test("a portal client cannot read staff routes, but can read itself", async () => {
  const { bodyId } = await db.user.findUniqueOrThrow({ where: { email: founder.email } });
  await db.user.create({
    data: { bodyId, name: "Cli", email: "cli@x.example", roles: "CLIENT" },
  });
  const cookie = cookieOf(await login(base, "cli@x.example"));
  assert.equal((await get("/clients", cookie)).status, 403);
  assert.equal((await get("/auth/me", cookie)).status, 200);
});

test("staff read the client register", async () => {
  const cookie = cookieOf(await login(base, founder.email));
  assert.equal((await get("/clients", cookie)).status, 200);
});

test("dev routes do not exist outside development", async () => {
  assert.equal((await get("/auth/dev/users")).status, 404);
  assert.equal((await post("/auth/dev/login", { userId: "x" })).status, 404);
});

test("client file: create, edit, sites, cycle, invite — and another body cannot see it", async () => {
  const cookie = cookieOf(await login(base, founder.email));
  const send = (method, path, body) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });

  assert.equal((await post("/clients", { name: "  " }, cookie)).status, 400);
  const { id } = await (await post("/clients", { name: "Beta Ltd", employees: 40, contactEmail: "b@beta.example" }, cookie)).json();
  assert.equal((await send("PATCH", `/clients/${id}`, { name: "Beta Limited" })).status, 204);
  assert.equal((await (await get(`/clients/${id}/header`, cookie)).json()).name, "Beta Limited");

  const site = await (await post(`/clients/${id}/sites`, { name: "Plant 2", employees: 10 }, cookie)).json();
  const { sites } = await (await get(`/clients/${id}/sites`, cookie)).json();
  assert.equal(sites.length, 2);
  assert.equal((await send("DELETE", `/clients/${id}/sites/${site.id}`)).status, 204);
  const last = (await (await get(`/clients/${id}/sites`, cookie)).json()).sites[0];
  assert.equal((await send("DELETE", `/clients/${id}/sites/${last.id}`)).status, 400);

  const cycle = await (await post(`/clients/${id}/cycles`, { standards: ["ISO9001"] }, cookie)).json();
  assert.match((await db.certificationCycle.findUniqueOrThrow({ where: { id: cycle.id } })).reference, /^ACME-CERT-\d{4}-0001$/);

  const invited = await (await post(`/clients/${id}/invite`, {}, cookie)).json();
  assert.ok(invited.userId);
  const overview = await (await get(`/clients/${id}`, cookie)).json();
  assert.equal(overview.users[0].active, false);
  assert.equal("passwordHash" in overview.users[0], false);

  const other = cookieOf(
    await signup(base, { bodyName: "Other Cert", name: "Oz", email: "oz@other.example" }),
  );
  assert.equal((await get(`/clients/${id}`, other)).status, 404);
  assert.equal((await get("/clients", other).then((r) => r.json())).length, 0);
});

test("cycle lifecycle through the workflow guards", async () => {
  const staff = cookieOf(await login(base, founder.email));
  const call = (method, path, body, cookie = staff) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });

  const { id } = await (await call("POST", "/cycles", { name: "Gamma Foods", employees: 120, standards: ["ISO9001"] })).json();
  assert.equal((await call("POST", `/cycles/${id}/transition`, { to: "NONSENSE" })).status, 400);
  const skip = await call("POST", `/cycles/${id}/transition`, { to: "CERTIFIED" });
  assert.equal(skip.status, 400);
  assert.equal((await call("POST", `/cycles/${id}/transition`, { to: "APPLICATION" })).status, 204);

  // The client fills in and submits their own application, and nothing else.
  const { organizationId, bodyId } = await db.certificationCycle.findUniqueOrThrow({ where: { id } });
  await db.user.create({
    data: { bodyId, organizationId, name: "Gil", email: "gil@gamma.example", roles: "CLIENT" },
  });
  const client = cookieOf(await login(base, "gil@gamma.example"));
  assert.equal((await call("PUT", `/cycles/${id}/forms/application`, { data: { name: "Gamma" } }, client)).status, 204);
  assert.equal((await call("PUT", `/cycles/${id}/forms/audit-report`, { data: {} }, client)).status, 403);
  assert.equal((await call("GET", `/cycles/${id}`, undefined, client)).status, 403);
  // Incomplete: the server refuses it, as the browser would. Then every required field is answered.
  assert.equal((await call("POST", `/cycles/${id}/forms/application/submit`, {}, client)).status, 400);
  const { schema } = await db.formTemplate.findFirstOrThrow({ where: { key: "application", bodyId } });
  const filled = { name: "Gamma" };
  for (const f of JSON.parse(schema).sections.flatMap((s) => s.fields))
    if (f.required) filled[f.id] = f.options?.length ? (f.type === "multiselect" ? [f.options[0]] : f.options[0]) : ({ number: 1, date: "2026-01-01", boolean: true, table: [{}] }[f.type] ?? "Stated");
  assert.equal((await call("PUT", `/cycles/${id}/forms/application`, { data: filled }, client)).status, 204);
  assert.equal((await call("POST", `/cycles/${id}/forms/application/submit`, {}, client)).status, 204);
  assert.equal((await call("PUT", `/cycles/${id}/forms/application`, { data: {} }, client)).status, 400);
  assert.equal((await (await call("GET", `/cycles/${id}/header`)).json()).state, "APPLICATION_REVIEW");

  assert.equal((await call("POST", `/cycles/${id}/transition`, { to: "APR" })).status, 400);
  assert.equal((await call("POST", `/cycles/${id}/reviews`, { type: "APPLICATION" })).status, 204);
  assert.equal((await call("POST", `/cycles/${id}/transition`, { to: "APR" })).status, 204);

  const input = { schemes: [{ scheme: "ISO9001" }], sites: [], shifts: { count: 1, identical: true }, adjustments: [], integrated: false };
  const feeInput = {
    currency: "USD", dayRate: 550, travelDaysPerVisit: 1, travelDayRate: 275, expensesPerVisit: 400,
    annualFee: 0, applicationFee: 0, certificateFee: 0, annualIncreasePercent: 0,
  };
  assert.equal((await call("PUT", `/cycles/${id}/apr`, { input, feeInput })).status, 204);
  const { cycle: withApr } = await (await call("GET", `/cycles/${id}/apr`)).json();
  assert.equal((await call("POST", `/aprs/${withApr.aprs[0].id}/approve`)).status, 201);
  assert.equal((await call("POST", `/aprs/${withApr.aprs[0].id}/approve`)).status, 400);

  assert.equal((await call("POST", `/cycles/${id}/proposals`)).status, 204);
  const { cycle: withProposal } = await (await call("GET", `/cycles/${id}/proposal`)).json();
  const proposalId = withProposal.proposals[0].id;
  // A quote is accepted only once it has been sent, and never sent twice.
  assert.equal((await call("POST", `/proposals/${proposalId}/status`, { status: "ACCEPTED" })).status, 400);
  assert.equal((await call("POST", `/proposals/${proposalId}/status`, { status: "SENT" })).status, 201);
  assert.equal((await call("POST", `/proposals/${proposalId}/status`, { status: "ACCEPTED" })).status, 201);
  assert.equal((await call("POST", `/proposals/${proposalId}/status`, { status: "DRAFT" })).status, 400);
  assert.ok((await db.invoice.count({ where: { cycleId: id } })) > 0);

  assert.equal((await call("POST", `/cycles/${id}/audits`, { type: "STAGE1" })).status, 204);
  const { cycle: withAudit, auditors } = await (await call("GET", `/cycles/${id}/audits`)).json();
  const visit = withAudit.auditEvents[0];
  assert.ok(visit.mandays > 0);
  const me = await (await call("GET", "/auth/me")).json();
  await db.user.update({ where: { id: me.id }, data: { competences: "ISO9001,ISO14001,ISO45001,ISO22000,ISO27001,ISO20000" } });
  assert.equal((await call("POST", `/audits/${visit.id}/team`, { userId: me.id })).status, 201);
  assert.equal((await call("POST", `/audits/${visit.id}/findings`, { type: "MAJOR", clause: "7.1" })).status, 201);
  const finding = await db.finding.findFirstOrThrow({ where: { auditEventId: visit.id } });
  assert.equal(finding.reference, "S1-01");

  // Another body sees none of it, and cannot touch it by id.
  const other = cookieOf(await login(base, "oz@other.example"));
  assert.equal((await call("GET", `/cycles/${id}`, undefined, other)).status, 404);
  assert.equal((await call("POST", `/findings/${finding.id}`, { status: "CLOSED" }, other)).status, 404);
  assert.equal((await call("POST", `/audits/${visit.id}/team`, { userId: me.id }, other)).status, 404);
  assert.ok(auditors.length > 0 && auditors.every((u) => !("passwordHash" in u)));
});

test("invoicing: issue, pay, credit, PDF, pay link, webhook replay", async () => {
  const staff = cookieOf(await login(base, founder.email));
  const call = (method, path, body, cookie = staff) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });

  const cycle = await db.certificationCycle.findFirstOrThrow({ where: { organization: { name: "Gamma Foods" } } });
  await db.organization.update({ where: { id: cycle.organizationId }, data: { billingEmail: "ap@gamma.example" } });
  const { id } = await (await call("POST", `/cycles/${cycle.id}/invoices`)).json();
  assert.equal((await call("POST", `/invoices/${id}/issue`)).status, 400); // zero amount
  assert.equal((await call("PUT", `/invoices/${id}`, { title: "Extra day", lines: [{ label: "Audit day", qty: 2, unit: 500, taxRate: 0 }] })).status, 200);
  assert.equal((await call("POST", `/invoices/${id}/issue`)).status, 201);
  const { invoice } = await (await call("GET", `/invoices/${id}`)).json();
  assert.match(invoice.number, /INV\/\d{4}\/0001$/);
  assert.equal((await call("PUT", `/invoices/${id}`, { lines: [] })).status, 400); // issued is frozen

  assert.equal((await call("POST", `/invoices/${id}/payments`, { amount: 5000 })).status, 400); // over balance
  assert.equal((await call("POST", `/invoices/${id}/payments`, { amount: 200 })).status, 201);

  const pdf = await call("GET", `/invoices/${id}/pdf`);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 4).toString(), "%PDF");

  // Pay link → public page → settle; the webhook replays harmlessly.
  const { url } = await (await call("POST", `/invoices/${id}/intent`)).json();
  const [, slug, , token] = new URL(url).pathname.split("/");
  const page = await (await fetch(`${base}/pay/${slug}/${token}`)).json();
  assert.equal(page.intent.amount, 800);
  assert.equal((await fetch(`${base}/pay/other-slug/${token}`)).status, 404);
  const hook = (body) => fetch(`${base}/webhooks/manual`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  assert.equal((await hook({ nonsense: true })).status, 400);
  const ext = page.intent.externalId;
  assert.equal((await hook({ externalId: ext, amount: 800 })).status, 200);
  assert.equal((await hook({ externalId: ext, amount: 800 })).status, 200);
  assert.equal(await db.payment.count({ where: { invoiceId: id } }), 2);
  assert.equal((await db.emailMessage.count({ where: { invoiceId: id, kind: "RECEIPT" } })), 1);

  // Fully paid: a credit note can still be drafted against the issued invoice.
  const note = await (await call("POST", `/invoices/${id}/credit-note`)).json();
  assert.ok(note.id);

  // A portal client of another org may not read it; an auditor-only user may not bill.
  const outsider = cookieOf(await login(base, "cli@x.example"));
  assert.equal((await call("GET", `/invoices/${id}/pdf`, undefined, outsider)).status, 403);
  const other = cookieOf(await login(base, "oz@other.example"));
  assert.equal((await call("GET", `/invoices/${id}`, undefined, other)).status, 404);
});

test("work lists, search, activity and the sales board", async () => {
  const staff = cookieOf(await login(base, founder.email));
  const call = (method, path, body, cookie = staff) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  const json = async (method, path, body, cookie) => (await call(method, path, body, cookie)).json();

  const board = await json("GET", "/work");
  assert.ok(Array.isArray(board.tasks) && Array.isArray(board.actionable));
  for (const p of ["/register", "/audits", "/findings", "/reviews", "/schedule"]) assert.equal((await call("GET", p)).status, 200, p);

  const hits = await json("GET", "/search?q=gamma");
  assert.ok(hits.some((h) => h.title === "Gamma Foods"));
  const client = cookieOf(await login(base, "gil@gamma.example"));
  assert.equal((await call("GET", "/search?q=gamma", undefined, client)).status, 403);

  // A client's feed is their own organisation only.
  const theirs = await json("GET", "/activity", undefined, client);
  assert.ok(theirs.length > 0 && theirs.every((e) => e.clientName === "Gamma Foods"));
  assert.ok((await json("GET", "/activity/unread", undefined, client)).count > 0);
  assert.equal((await call("POST", "/activity/seen", undefined, client)).status, 204);
  assert.equal((await json("GET", "/activity/unread", undefined, client)).count, 0);

  // A fresh lead cannot be dragged into a column that would certify it.
  const { id } = await json("POST", "/cycles", { name: "Delta Board Co" });
  const certified = await json("POST", "/pipeline/stages", { name: "Won", mapsToState: "CERTIFIED", kind: "WON" });
  const blocked = await call("POST", `/pipeline/leads/${id}/move`, { stageId: certified.id });
  assert.equal(blocked.status, 400);
  const { stages } = await json("GET", "/pipeline");
  const plain = await json("POST", "/pipeline/stages", { name: "Warm" });
  assert.equal((await call("POST", `/pipeline/leads/${id}/move`, { stageId: plain.id })).status, 204);
  assert.equal((await call("POST", `/pipeline/stages/${plain.id}/archive`)).status, 400); // still holds a lead
  assert.equal((await call("POST", `/pipeline/stages/${certified.id}/archive`)).status, 204);
  assert.ok(stages.length > 0);
});

test("appointments: diary, booking links, the public doors, client self-service", async () => {
  const staff = cookieOf(await login(base, founder.email));
  const call = (method, path, body, cookie = staff) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  const json = async (...a) => (await call(...a)).json();
  const { body: { slug: body } } = await db.user.findUniqueOrThrow({ where: { email: founder.email }, include: { body: true } });
  assert.ok((await json("GET", "/appointments")).appointments);

  // A link open every day, all day, from the founder's diary.
  const windows = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, from: "00:00", to: "23:59" }));
  const link = await json("POST", "/booking-links", { name: "Intro call", windows, noticeHours: 0, horizonDays: 14, createsLead: true, active: true });
  const { link: row } = await (await fetch(`${base}/public/${body}/book/intro-call`)).json();
  assert.equal(row.id, link.id);

  // The public page offers slots; a stranger books one and becomes a lead.
  const page = await (await fetch(`${base}/public/${body}/book/intro-call`)).json();
  assert.ok(page.slots.length > 1);
  const pub = (path, b) => fetch(`${base}/public/${body}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
  assert.equal((await pub("/book/intro-call", { start: "2001-01-01T00:00:00.000Z", contactName: "Sam", contactEmail: "sam@new.example" })).status, 400);
  const booked = await (await pub("/book/intro-call", { start: page.slots[0], contactName: "Sam", contactEmail: "sam@new.example", company: "New Co" })).json();
  assert.ok(booked.token && booked.cycleId);
  assert.equal((await pub("/book/intro-call", { start: page.slots[1], contactName: "Sam", contactEmail: "sam@new.example" })).status, 400); // one live booking each
  const again = await (await fetch(`${base}/public/${body}/book/intro-call`)).json();
  assert.ok(!again.slots.includes(page.slots[0])); // taken
  // A stranger cannot attach a booking to somebody's cycle.
  const cycle = await db.certificationCycle.findFirstOrThrow({ where: { organization: { name: "Gamma Foods" } } });
  const attached = await (await pub("/book/intro-call", { start: page.slots[2], contactName: "X", contactEmail: "x@y.example", cycleId: cycle.id })).json();
  assert.equal(attached.cycleId === cycle.id, false);

  // The booker's own page and cancel.
  const mine = await (await fetch(`${base}/public/${body}/appointment/${booked.token}`)).json();
  assert.equal(mine.appt.contactName, "Sam");
  assert.equal("availability" in (mine.appt.link ?? {}), false);
  assert.equal((await pub(`/appointment/${booked.token}/cancel`, { reason: "busy" })).status, 201);

  // The enquiry form: a new lead, then a repeat recorded rather than duplicated.
  assert.equal((await pub("/enquire", { name: "Fresh Ltd", contactEmail: "hi@fresh.example" })).status, 204);
  assert.equal((await pub("/enquire", { name: "Fresh Ltd", contactEmail: "HI@fresh.example" })).status, 204);
  assert.equal(await db.organization.count({ where: { name: "Fresh Ltd" } }), 1);
  assert.equal((await fetch(`${base}/public/nobody-here`)).status, 404);
  const pb = await (await fetch(`${base}/public/${body}`)).json();
  assert.ok(pb.issuer.name && !("dayRate" in pb));

  // Portal: the owning client books against their cycle, then moves and cancels it.
  const client = cookieOf(await login(base, "gil@gamma.example"));
  const own = await (await call("POST", `/portal/book/${body}/intro-call`, { start: page.slots[3], contactName: "Gil", contactEmail: "gil@gamma.example", cycleId: cycle.id }, client)).json();
  assert.equal(own.cycleId, cycle.id);
  const appt = await db.appointment.findFirstOrThrow({ where: { token: own.token } });
  assert.equal((await call("POST", `/appointments/${appt.id}/client-reschedule`, { start: page.slots[4] }, client)).status, 201);
  assert.equal((await call("POST", `/appointments/${appt.id}/client-cancel`, { reason: "" }, client)).status, 201);
  const outsider = cookieOf(await login(base, "cli@x.example"));
  assert.equal((await call("POST", `/appointments/${appt.id}/client-cancel`, {}, outsider)).status, 403);

  // Staff diary: a typed wall-clock time is read in the reader's zone; links with history are kept.
  const made = await json("POST", "/appointments", { date: "2030-03-04", time: "14:30", title: "Kick-off" });
  assert.ok(made.id);
  assert.equal((await call("DELETE", `/booking-links/${link.id}`)).status, 400);
});

test("settings: body, fees, tables, people, declarations, templates", async () => {
  const staff = cookieOf(await login(base, founder.email));
  const call = (method, path, body, cookie = staff) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  const json = async (...a) => (await call(...a)).json();

  assert.equal((await call("PUT", "/settings/identity", { tradingName: "Acme", timeZone: "Mars/Olympus" })).status, 400);
  assert.equal((await call("PUT", "/settings/identity", { tradingName: "Acme Certification", timeZone: "Asia/Dhaka" })).status, 204);
  assert.equal((await json("GET", "/settings/body")).tradingName, "Acme Certification");
  assert.equal((await call("PUT", "/settings/fees", { dayRate: 0 })).status, 400);
  assert.equal((await call("PUT", "/settings/fees", { dayRate: 600 })).status, 204);
  assert.ok((await json("GET", "/settings/fees")).derivation.initial > 0);
  assert.equal((await call("PUT", "/settings/billing", { paymentTermsDays: 0, offsets: [30, 10, 60] })).status, 204);
  const body = await json("GET", "/settings/body");
  assert.equal(body.paymentTermsDays, 1);
  assert.equal(body.dunningOffsets, ""); // out of order → defaults

  // Duration tables: a change withdraws the sign-off.
  assert.equal((await call("PUT", "/settings/schemes/ISO9001", { bandOverrides: "not json" })).status, 400);
  assert.equal((await call("POST", "/settings/schemes/ISO9001/sign-off", { controlledCopy: "ISO 9001:2015 copy 3" })).status, 204);
  assert.ok((await json("GET", "/settings/schemes/ISO9001")).verifiedAt);
  assert.equal((await call("PUT", "/settings/schemes/ISO9001", { bandOverrides: '[{"upTo":10,"days":1.5}]', notes: "" })).status, 204);
  assert.equal((await json("GET", "/settings/schemes/ISO9001")).verifiedAt, null);

  // People: invite, no link handed over, no hash ever sent.
  assert.equal((await call("POST", "/settings/people", { name: "No Role", email: "nr@acme.example", roles: [] })).status, 400);
  const { id } = await json("POST", "/settings/people", { name: "Aud", email: "aud@acme.example", roles: ["AUDITOR"] });
  const person = await json("GET", `/settings/people/${id}`);
  assert.equal(person.user.active, false);
  assert.equal("pendingLink" in person, false);
  assert.equal("passwordHash" in person.user, false);
  assert.ok((await json("GET", "/settings/people")).users.every((u) => !("passwordHash" in u)));

  // A declared relationship blocks assigning that person to the client's audit.
  const gamma = await db.organization.findFirstOrThrow({ where: { name: "Gamma Foods" } });
  assert.equal((await call("POST", `/settings/people/${id}/declarations`, { organizationId: gamma.id, reason: "Former employee" })).status, 204);
  const visit = await db.auditEvent.findFirstOrThrow({ where: { cycle: { organizationId: gamma.id } } });
  const blocked = await call("POST", `/audits/${visit.id}/team`, { userId: id });
  assert.equal(blocked.status, 400);
  assert.match((await blocked.json()).message, /Impartiality/);

  // Another body's org cannot be declared against.
  const foreignOrg = await db.organization.create({ data: { bodyId: (await db.certificationBody.findFirstOrThrow({ where: { slug: "other-cert" } })).id, name: "Foreign", country: "X" } });
  assert.equal((await call("POST", `/settings/people/${id}/declarations`, { organizationId: foreignOrg.id, reason: "x" })).status, 404);

  // Templates: create, publish with lint at the boundary, copy, archive guard.
  const { key } = await json("POST", "/settings/templates", { name: "Site Visit Notes" });
  const { template } = await json("GET", `/settings/templates/${key}`);
  const schema = JSON.parse(template.schema);
  assert.equal((await call("PUT", `/settings/templates/${key}`, { schema, name: "Site Visit Notes" })).status, 204);
  assert.equal((await json("POST", `/settings/templates/${key}/duplicate`)).key, `${key}-copy`);
  assert.equal((await call("POST", `/settings/templates/${key}/duplicate`)).status, 400);
  assert.equal((await call("POST", "/settings/templates/application/archive")).status, 400); // in use

  // A non-admin cannot change the rules.
  const auditor = cookieOf(await login(base, "aud@acme.example"));
  assert.equal((await call("PUT", "/settings/fees", { dayRate: 1 }, auditor)).status, 403);
});

test("logo: upload checks the bytes, prints in the issuer block, serves publicly, removes", async () => {
  const staff = cookieOf(await login(base, founder.email));
  const upload = (bytes, name, cookie = staff) => {
    const form = new FormData();
    form.append("logo", new Blob([bytes]), name);
    return fetch(`${base}/settings/logo`, { method: "POST", headers: { cookie }, body: form });
  };
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

  // A name is not a format: text called .png is refused, and so is a file over 1 MB.
  assert.equal((await upload(new TextEncoder().encode("not an image"), "logo.png")).status, 400);
  assert.equal((await upload(new Uint8Array(1024 * 1024 + 1), "big.png")).status, 400);
  assert.equal((await upload(png, "logo.png", "")).status, 401);

  const res = await upload(png, "logo.png");
  assert.equal(res.status, 201);
  const { logoUrl } = await res.json();
  assert.match(logoUrl, /^\/api\/public\/[^/]+\/logo\?v=/);

  // The body read never carries the bytes; the builder gets the issuer, logo included.
  const body = await (await get("/settings/body", staff)).json();
  assert.equal(body.logoUrl, logoUrl);
  assert.equal("logoData" in body, false);
  const { templates } = await (await get("/settings/templates", staff)).json();
  const tpl = await (await get(`/settings/templates/${templates[0].key}`, staff)).json();
  assert.equal(tpl.issuer.logo, logoUrl);

  // Served to anyone, no session: payment pages and certificate checks print it.
  const served = await fetch(`${base}${logoUrl.replace(/^\/api/, "")}`);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get("content-type"), "image/png");
  assert.match(served.headers.get("content-security-policy"), /sandbox/);
  assert.deepEqual(new Uint8Array(await served.arrayBuffer()), png);

  // SVG is accepted; removing it leaves nothing to serve.
  assert.equal((await upload(new TextEncoder().encode('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"/>'), "logo.svg")).status, 201);
  assert.equal((await fetch(`${base}/settings/logo`, { method: "DELETE", headers: { cookie: staff } })).status, 204);
  assert.equal((await (await get("/settings/body", staff)).json()).logoUrl, "");
  assert.equal((await fetch(`${base}/public/${body.slug}/logo`)).status, 404);
});

test("portal: own cycle only, findings, proposal, sites, files", async () => {
  const client = cookieOf(await login(base, "gil@gamma.example"));
  const call = (method, path, body, cookie = client) =>
    fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  const json = async (...a) => (await call(...a)).json();

  const cycles = await json("GET", "/portal/cycles");
  const gamma = cycles.find((c) => c.reference);
  const cycle = await json("GET", `/portal/cycles/${gamma.id}`);
  assert.ok(cycle.auditEvents[0].team.every((t) => Object.keys(t.user).sort().join() === "id,name"));
  for (const p of ["frame", "milestones", "certificate", "files", "invoices", "appointments", "templates/application"])
    assert.equal((await call("GET", `/portal/cycles/${gamma.id}/${p}`)).status, 200, p);

  // Someone else's cycle is not theirs to read.
  const foreign = await db.certificationCycle.findFirstOrThrow({ where: { organization: { name: "Beta Limited" } } });
  assert.equal((await call("GET", `/portal/cycles/${foreign.id}`)).status, 403);
  assert.equal((await call("GET", `/portal/cycles/${foreign.id}/files`)).status, 404);

  // Respond to the open finding.
  const finding = await db.finding.findFirstOrThrow({ where: { auditEvent: { cycleId: gamma.id } } });
  assert.equal((await call("POST", `/portal/findings/${finding.id}/respond`, { correction: "Fixed", rootCause: "Training", correctiveAction: "Retrained" })).status, 201);
  assert.equal((await db.finding.findUniqueOrThrow({ where: { id: finding.id } })).status, "RESPONDED");

  // Sites are frozen once an APR on them is approved.
  const locked = await call("POST", "/portal/sites", { name: "Annex", employees: 5 });
  assert.equal(locked.status, 400);
  assert.match((await locked.json()).message, /approved/);

  // Upload: wrong type refused, a PDF stored as evidence, bytes never in JSON, download as attachment.
  const form = (name, type, fields = {}) => {
    const fd = new FormData();
    fd.append("file", new Blob(["%PDF-1.4 test"], { type }), name);
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    return fd;
  };
  const upload = (fd) => fetch(`${base}/portal/cycles/${gamma.id}/files`, { method: "POST", headers: { cookie: client }, body: fd });
  assert.equal((await upload(form("evil.exe", "application/octet-stream"))).status, 400);
  assert.equal((await upload(form("ca.pdf", "application/pdf", { findingId: finding.id }))).status, 201);
  const files = await json("GET", `/portal/cycles/${gamma.id}/files`);
  const file = files.find((f) => f.name === "ca.pdf");
  assert.equal(file.category, "EVIDENCE");
  assert.equal("data" in file, false);
  const dl = await call("GET", `/files/${file.id}`);
  assert.equal(dl.headers.get("content-disposition"), "attachment; filename*=UTF-8''ca.pdf");
  assert.equal(dl.headers.get("x-content-type-options"), "nosniff");
  assert.equal(await dl.text(), "%PDF-1.4 test");
  const outsider = cookieOf(await login(base, "cli@x.example"));
  assert.equal((await call("GET", `/files/${file.id}`, undefined, outsider)).status, 403);
  assert.equal((await call("DELETE", `/portal/files/${file.id}`, undefined, outsider)).status, 404); // not theirs: not found
  assert.equal((await call("DELETE", `/portal/files/${file.id}`)).status, 200);

  // Staff portal routes still refuse a client.
  assert.equal((await call("GET", `/cycles/${gamma.id}`)).status, 403);
});

// Last, so that it covers everything sent above. Real delivery, so the storage path is the production one.
test("no code is ever written to the outbox", async () => {
  const before = await db.emailMessage.count();
  const sent = await throughResend(1, () => send(base, "/auth/code", { email: founder.email }));
  const delivered = sent[0].html.match(/letter-spacing:8px[^>]*>(\d{6})</)[1];
  assert.equal(await db.emailMessage.count(), before);

  const rows = await db.emailMessage.findMany();
  for (const code of [...allCodes(), delivered]) {
    const found = new RegExp(`(?<![#\\w])${code}(?!\\w)`);
    assert.ok(rows.every((m) => !found.test(JSON.stringify(m))), "a code is in the outbox");
  }
});
