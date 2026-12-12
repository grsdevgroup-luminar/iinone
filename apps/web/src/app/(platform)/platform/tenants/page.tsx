import Link from "next/link";
import { api, type Data } from "@/lib/api";
import type { PlatformService } from "api/platform/platform.service";
import { Sparkline } from "@/components/platform/Charts";
import { Empty, PageHeader, Tag, fmtDateIn } from "@/components/ui";
import { MagnifyingGlass, Plus } from "@/components/icons";
import { currentActor } from "@/lib/session";
import { SUB_LABEL, type SubStatus } from "@iinone/core/subscription";
import { SUB_PEN } from "@/components/platform/SubscriptionPanel";

export const metadata = { title: "Tenants" };

const FILTERS = [
  { key: "", label: "All" },
  { key: "active", label: "Active" },
  { key: "suspended", label: "Suspended" },
  { key: "quiet", label: "Quiet 30+ days" },
] as const;

const QUIET = 30 * 86_400_000;

export default async function TenantsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const { zone } = await currentActor();
  const all = await api<Data<PlatformService["bodies"]>>(`/platform/bodies?q=${encodeURIComponent(q)}`);
  const suspended = all.filter((r) => r.suspendedAt).length;
  // eslint-disable-next-line react-hooks/purity -- a server render; "now" is the request time
  const now = Date.now();
  const match = (b: (typeof all)[number], key: string) =>
    key === "active"
      ? !b.suspendedAt
      : key === "suspended"
        ? !!b.suspendedAt
        : key === "quiet"
          ? !b.lastActive || now - new Date(b.lastActive).getTime() > QUIET
          : true;
  const rows = all.filter((b) => match(b, status));
  const href = (key: string) => `/platform/tenants?${new URLSearchParams({ ...(q && { q }), ...(key && { status: key }) })}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform console"
        title="Tenants"
        lead={`${all.length} certification bod${all.length === 1 ? "y" : "ies"}${q ? ` matching “${q}”` : ""}${suspended ? `, ${suspended} suspended` : ""}.`}
        actions={
          <Link href="/platform/tenants/new" className="btn">
            <Plus size={16} aria-hidden />
            Create tenant
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
      <nav aria-label="Filter tenants" className="pc-filters">
        {FILTERS.map((f) => (
          <Link key={f.key} href={href(f.key)} aria-current={status === f.key ? "page" : undefined}>
            {f.label}
            <span className="num">{all.filter((b) => match(b, f.key)).length}</span>
          </Link>
        ))}
      </nav>
      <form className="flex w-full max-w-md items-center gap-2" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">
          Search tenants
        </label>
        <div className="relative flex-1">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input id="q" name="q" defaultValue={q} className="input pl-9" placeholder="Name, web address, email or country" />
        </div>
        <button className="btn" type="submit">
          Search
        </button>
      </form>
      </div>

      <section className="reveal panel overflow-hidden">
        {rows.length === 0 ? (
          <Empty>No tenant matches that search and filter.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Tenant</th>
                  <th scope="col">Status</th>
                  <th scope="col">Plan</th>
                  <th scope="col" className="text-right">Staff</th>
                  <th scope="col" className="text-right">Clients</th>
                  <th scope="col" className="text-right">Cycles</th>
                  <th scope="col" className="text-right">Certificates</th>
                  <th scope="col">Last 14 days</th>
                  <th scope="col">Last active</th>
                  <th scope="col">Joined</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Link href={`/platform/tenants/${b.id}`} className="font-semibold text-ink hover:underline">
                        {b.tradingName || b.slug}
                      </Link>
                      <div className="stamp">
                        /{b.slug}
                        {b.country && ` · ${b.country}`} · {b.baseCurrency}
                      </div>
                    </td>
                    <td>{b.suspendedAt ? <Tag pen="red">Suspended</Tag> : <Tag pen="green">Active</Tag>}</td>
                    <td>
                      {b.plan ? (
                        <>
                          <div className="text-sm text-ink">{b.plan.name}</div>
                          <Tag pen={SUB_PEN[b.subStatus] ?? "muted"}>{SUB_LABEL[b.subStatus as SubStatus] ?? b.subStatus}</Tag>
                        </>
                      ) : (
                        <span className="text-sm text-muted">No plan</span>
                      )}
                    </td>
                    <td className="num text-right">{b._count.users}</td>
                    <td className="num text-right">{b._count.organizations}</td>
                    <td className="num text-right">{b._count.cycles}</td>
                    <td className="num text-right">{b._count.certificates}</td>
                    <td>
                      <Sparkline values={b.spark} />
                    </td>
                    <td className="num whitespace-nowrap text-muted">{fmtDateIn(b.lastActive, zone)}</td>
                    <td className="num whitespace-nowrap text-muted">{fmtDateIn(b.createdAt, zone)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
