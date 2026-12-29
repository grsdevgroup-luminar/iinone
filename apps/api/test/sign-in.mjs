import assert from "node:assert/strict";
import { AuthService } from "../dist/auth/auth.service.js";

/** Codes are never stored in plain text, so the tests take them at the point of delivery. */
const inbox = new Map();
const key = (email) => email.trim().toLowerCase();
export const codesFor = (email) => inbox.get(key(email)) ?? [];
export const allCodes = () => [...inbox.values()].flat();

let auth;
export function captureCodes(app) {
  auth = app.get(AuthService);
  auth.deliverCode = async (email, code) => {
    inbox.set(key(email), [...codesFor(email), code]);
    return true;
  };
}

export const send = (base, path, body) =>
  fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export async function until(ready, what) {
  for (const end = Date.now() + 5000; !ready(); await new Promise((r) => setTimeout(r, 10)))
    assert.ok(Date.now() < end, `timed out waiting for ${what}`);
}

/** For an address that has an account: the code is sent after the response. */
export async function requestCode(base, email) {
  const before = codesFor(email).length;
  const res = await send(base, "/auth/code", { email });
  assert.equal(res.status, 200, `code request for ${email}`);
  const { challenge } = await res.json();
  await until(() => codesFor(email).length > before, `the code for ${email}`);
  return { email, challenge, code: codesFor(email).at(-1) };
}

export const login = async (base, email) => send(base, "/auth/login", await requestCode(base, email));

/** Both steps of signup; a form refused at the first step is returned as that response. */
export async function signup(base, fields) {
  const res = await send(base, "/auth/signup/code", fields);
  if (res.status !== 200) return res;
  const { challenge } = await res.json();
  return send(base, "/auth/signup", { ...fields, challenge, code: codesFor(fields.email).at(-1) });
}

/** An invited person follows the link to the sign-in page and signs in with a code. */
export async function claim(base, db, email) {
  const mail = await db.emailMessage.findFirstOrThrow({ where: { to: email, kind: "AUTH" }, orderBy: { createdAt: "desc" } });
  assert.match(mail.bodyHtml, /\/login"/);
  const res = await login(base, email);
  assert.equal(res.status, 200, `${email} signed in`);
  return res;
}

/** Runs the real delivery against a stubbed Resend and returns what would have been sent. */
export async function throughResend(expected, run) {
  const stub = auth.deliverCode;
  const realFetch = globalThis.fetch;
  const env = { RESEND_API_KEY: process.env.RESEND_API_KEY, EMAIL_FROM: process.env.EMAIL_FROM };
  const sent = [];
  delete auth.deliverCode;
  globalThis.fetch = async (url, init) => {
    if (!String(url).includes("api.resend.com")) return realFetch(url, init);
    sent.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ id: "re_test" }), { status: 200, headers: { "content-type": "application/json" } });
  };
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.EMAIL_FROM = "mail@iinone.example";
  try {
    await run();
    await until(() => sent.length >= expected, `${expected} emails`);
  } finally {
    auth.deliverCode = stub;
    globalThis.fetch = realFetch;
    for (const [k, v] of Object.entries(env)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
  return sent;
}
