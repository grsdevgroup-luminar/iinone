import Link from "next/link";
import { api, type Data } from "@/lib/api";
import type { PlatformService } from "api/platform/platform.service";
import { Empty, PageHeader, fmtDateTime } from "@/components/ui";
import { MagnifyingGlass } from "@/components/icons";
import { currentActor } from "@/lib/session";

export const metadata = { title: "Activity" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; body?: string; platform?: string }> }) {
  const { q = "", body = "", platform = "" } = await searchParams;
  const { zone } = await currentActor();
  const qs = new URLSearchParams({ ...(q && { q }), ...(body && { body }), ...(platform && { platform }) });
  const rows = await api<Data<PlatformService["audit"]>>(`/platform/audit?${qs}`);
  const scoped = body && rows[0]?.body ? rows[0].body.tradingName || rows[0].body.slug : "";
  const tab = (p: string) => `/platform/audit?${new URLSearchParams({ ...(q && { q }), ...(body && { body }), ...(p && { platform: p }) })}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={scoped ? `Activity at ${scoped}` : "Activity"}
        lead={`Every recorded action across tenants, newest first. Showing the latest ${rows.length}.`}
        actions={
          body ? (
            <Link href="/platform/audit" className="btn btn-quiet">
              Show every tenant
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Whose actions" className="pc-filters">
          <Link href={tab("")} aria-current={!platform ? "page" : undefined}>
            Everyone
          </Link>
          <Link href={tab("1")} aria-current={platform ? "page" : undefined}>
            Operators only
          </Link>
        </nav>
        <form className="flex w-full max-w-md items-center gap-2" role="search">
          {body && <input type="hidden" name="body" value={body} />}
          {platform && <input type="hidden" name="platform" value={platform} />}
          <label htmlFor="q" className="sr-only">
            Search activity
          </label>
          <div className="relative flex-1">
            <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input id="q" name="q" defaultValue={q} className="input pl-9" placeholder="Action, detail or tenant" />
          </div>
          <button className="btn" type="submit">
            Search
          </button>
        </form>
      </div>

      <section className="reveal panel">
        {rows.length === 0 ? (
          <Empty>Nothing recorded matches that.</Empty>
        ) : (
          <ol className="pc-timeline">
            {rows.map((l) => (
              <li key={l.id} data-op={l.action.startsWith("Platform:") || undefined}>
                <time className="num" dateTime={new Date(l.at).toISOString()}>
                  {fmtDateTime(l.at, zone)}
                </time>
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-semibold text-ink">{l.action}</span>
                    {!body && (
                      <>
                        {" at "}
                        <Link href={`/platform/tenants/${l.body.id}`} className="font-medium text-ink underline-offset-2 hover:underline">
                          {l.body.tradingName || l.body.slug}
                        </Link>
                      </>
                    )}
                  </p>
                  {(l.detail || l.actor) && (
                    <p className="mt-0.5 break-words text-xs text-muted">{[l.detail, l.actor?.name].filter(Boolean).join(" — ")}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
