import { test } from "node:test";
import assert from "node:assert/strict";

import { appointmentUrl, bookingUrl, enquiryUrl, portalPaths, registerPaths, payUrl } from "./routes.ts";

/**
 * The bug these guard against: each surface revalidating only its own routes,
 * so a client answers a finding and the register still shows it open.
 */
test("a cycle write reaches both surfaces", () => {
  const paths = [...registerPaths("c1"), ...portalPaths("c1")];
  assert.ok(paths.some((p) => p.startsWith("/cycles/")), "register cycle route missing");
  assert.ok(paths.some((p) => p.startsWith("/portal/")), "portal cycle route missing");
});

test("both surfaces' index routes are covered", () => {
  assert.ok(registerPaths("c1").includes("/findings"));
  assert.ok(registerPaths("c1").includes("/invoices"));
  assert.ok(portalPaths("c1").includes("/portal"));
});

test("cycle-scoped paths carry the cycle id", () => {
  assert.ok(registerPaths("abc").includes("/cycles/abc"));
  assert.ok(portalPaths("abc").includes("/portal/abc"));
});

/*
  Public links live in other people's inboxes and on other people's websites.
  Getting one wrong is not a 404 the team will see — it is an enquiry that never
  arrives, so the shapes are pinned here.
*/
test("public links are absolute, carry the body's slug and their token", () => {
  assert.match(bookingUrl("grs", "discovery-call"), /^https?:\/\/.+\/grs\/book\/discovery-call$/);
  assert.match(appointmentUrl("grs", "abc123"), /^https?:\/\/.+\/grs\/appointment\/abc123$/);
  assert.match(payUrl("grs", "tok"), /^https?:\/\/.+\/grs\/pay\/tok$/);
});

test("the enquiry link tags its source and escapes it", () => {
  assert.ok(enquiryUrl("grs").endsWith("/grs/enquire"));
  assert.ok(enquiryUrl("grs", "email signature").endsWith("/grs/enquire?src=email%20signature"));
});

test("localPath keeps same-site paths and drops anything a browser could send off-site", async () => {
  const { localPath } = await import("./routes.ts");
  assert.equal(localPath("/portal/c1?x=1"), "/portal/c1?x=1");
  for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "javascript:alert(1)", ""]) assert.equal(localPath(bad), "");
});

test("authPath carries next and plan between the auth screens, and nothing unsafe or empty", async () => {
  const { authPath } = await import("./routes.ts");
  assert.equal(authPath("/login"), "/login");
  assert.equal(authPath("/signup", { next: "", plan: "" }), "/signup");
  assert.equal(authPath("/signup", { next: "/cycles/c1?tab=a&b=1", plan: "p1" }), "/signup?next=%2Fcycles%2Fc1%3Ftab%3Da%26b%3D1&plan=p1");
  assert.equal(authPath("/login", { next: "//evil.com" }), "/login");
});

test("authPath never sends someone back to an auth screen after signing in", async () => {
  const { authPath } = await import("./routes.ts");
  for (const next of ["/login", "/login?next=%2Fwork", "/signup"]) assert.equal(authPath("/login", { next }), "/login");
  assert.equal(authPath("/login", { next: "/login-history" }), "/login?next=%2Flogin-history");
});

test("landing returns people to next, but only an operator to the platform console", async () => {
  const { landing } = await import("./routes.ts");
  assert.equal(landing("/cycles/c1?tab=a", "/work"), "/cycles/c1?tab=a");
  assert.equal(landing("", "/work"), "/work");
  assert.equal(landing("//evil.com", "/portal"), "/portal");
  assert.equal(landing("/platform/tenants/t1", "/platform"), "/platform/tenants/t1");
  for (const next of ["/platform", "/platform/users", "/platform?x=1"]) {
    assert.equal(landing(next, "/work"), "/work");
    assert.equal(landing(next, "/portal"), "/portal");
  }
  assert.equal(landing("/platforms", "/work"), "/platforms");
});
