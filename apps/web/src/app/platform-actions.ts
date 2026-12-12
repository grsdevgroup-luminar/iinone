"use server";

import { revalidatePath } from "next/cache";
import { api, send, type Data } from "@/lib/api";
import type { PlatformService } from "api/platform/platform.service";

/**
 * The platform console's writes. The API refuses anyone who is not an
 * operator, so these hold no authorisation of their own.
 */

export type Result = { error?: string; url?: string; done?: string; id?: string } | null;

const refresh = () => revalidatePath("/platform", "layout");

export async function suspendBody(_: Result, fd: FormData): Promise<Result> {
  const r = await send("POST", `/platform/bodies/${fd.get("id")}/suspend`, { reason: String(fd.get("reason") ?? "") });
  if ("error" in r) return { error: r.error };
  refresh();
  return { done: "Suspended. Everyone in this body has been signed out." };
}

export async function reactivateBody(fd: FormData) {
  const r = await send("POST", `/platform/bodies/${fd.get("id")}/reactivate`);
  if ("error" in r) return { error: r.error };
  refresh();
}

export async function resetUser(_: Result, fd: FormData): Promise<Result> {
  const r = await send<{ url: string }>("POST", `/platform/users/${fd.get("id")}/reset`);
  if ("error" in r) return { error: r.error };
  refresh();
  return { url: r.data.url };
}

export async function signOutUser(_: Result, fd: FormData): Promise<Result> {
  const r = await send<{ count: number }>("POST", `/platform/users/${fd.get("id")}/sign-out`);
  if ("error" in r) return { error: r.error };
  refresh();
  const n = r.data.count;
  return { done: n ? `Ended ${n} session${n === 1 ? "" : "s"}.` : "No live sessions." };
}

export async function createBody(_: Result, fd: FormData): Promise<Result> {
  const field = (k: string) => String(fd.get(k) ?? "");
  const r = await send<{ id: string; url: string }>("POST", "/platform/bodies", {
    bodyName: field("bodyName"),
    name: field("name"),
    email: field("email"),
    slug: field("slug"),
    country: field("country"),
    currency: field("currency"),
  });
  if ("error" in r) return { error: r.error };
  refresh();
  return { id: r.data.id, url: r.data.url };
}

export async function updateBody(fd: FormData) {
  const { id, ...patch } = Object.fromEntries([...fd].map(([k, v]) => [k, String(v)]));
  const r = await send("PATCH", `/platform/bodies/${id}`, patch);
  if ("error" in r) return { error: r.error };
  refresh();
}

export async function setRoles(fd: FormData) {
  const r = await send("PATCH", `/platform/users/${fd.get("id")}/roles`, { roles: fd.getAll("roles").map(String) });
  if ("error" in r) return { error: r.error };
  refresh();
}

export async function revokeSession(fd: FormData) {
  const r = await send("DELETE", `/platform/sessions/${fd.get("id")}`);
  if ("error" in r) return { error: r.error };
  refresh();
}

/** ⌘K in the console: tenants and people, side by side. */
export async function consoleSearch(q: string) {
  const term = encodeURIComponent(q.trim());
  const [bodies, users] = await Promise.all([
    api<Data<PlatformService["bodies"]>>(`/platform/bodies?q=${term}`),
    api<Data<PlatformService["users"]>>(`/platform/users?q=${term}`),
  ]);
  return [
    ...bodies.slice(0, 6).map((b) => ({ kind: "Tenant" as const, href: `/platform/tenants/${b.id}`, title: b.tradingName || b.slug, sub: `/${b.slug}` })),
    ...users.slice(0, 6).map((u) => ({ kind: "Person" as const, href: `/platform/tenants/${u.body.id}`, title: u.name, sub: `${u.email} · ${u.body.tradingName || u.body.slug}` })),
  ];
}

/* ---- Subscription plans and each tenant's subscription ---- */

const planBody = (fd: FormData) => {
  const n = (k: string) => Number(fd.get(k) || 0);
  return {
    name: String(fd.get("name") ?? ""),
    description: String(fd.get("description") ?? ""),
    monthlyPrice: n("monthlyPrice"),
    yearlyPrice: n("yearlyPrice"),
    currency: String(fd.get("currency") ?? "AUD"),
    trialDays: n("trialDays"),
    modules: fd.getAll("modules").map(String),
    maxStaff: n("maxStaff"),
    maxClients: n("maxClients"),
    sortOrder: n("sortOrder"),
    public: fd.get("public") === "on",
    featured: fd.get("featured") === "on",
    archived: fd.get("archived") === "on",
  };
};

export async function savePlan(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  const r = id ? await send("PATCH", `/platform/plans/${id}`, planBody(fd)) : await send("POST", "/platform/plans", planBody(fd));
  if ("error" in r) return { error: r.error };
  refresh();
  revalidatePath("/pricing");
}

export async function setSubscription(fd: FormData) {
  const id = String(fd.get("id"));
  const plan = String(fd.get("planId") ?? "");
  const r = await send("PATCH", `/platform/bodies/${id}/subscription`, {
    planId: plan === "none" ? null : plan || undefined,
    subStatus: String(fd.get("subStatus") ?? "") || undefined,
    trialEndsAt: String(fd.get("trialEndsAt") ?? "") || null,
  });
  if ("error" in r) return { error: r.error };
  refresh();
}
