import Link from "next/link";
import { api, type Data } from "@/lib/api";
import type { PlatformService } from "api/platform/platform.service";
import { Empty, PageHeader, Tag, fmtDateTime, type Pen } from "@/components/ui";
import { currentActor } from "@/lib/session";

export const metadata = { title: "Outbox" };

const STATUS: { key: string; label: string }[] = [
  { key: "", label: "All" },
  { key: "SENT", label: "Sent" },
  { key: "PENDING", label: "Queued" },
  { key: "FAILED", label: "Failed" },
];
const PEN: Record<string, Pen> = { SENT: "green", PENDING: "amber", FAILED: "red" };

export default async function OutboxPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "" } = await searchParams;
  const { zone } = await currentActor();
  const rows = await api<Data<PlatformService["emails"]>>(`/platform/emails?status=${encodeURIComponent(status)}`);

  return (
    <div className="space-y-6">
      <PageHeader title="Outbox" lead={`Email every tenant has sent or tried to send, newest first. Showing the latest ${rows.length}.`} />
      <nav aria-label="Filter by outcome" className="pc-filters">
        {STATUS.map((s) => (
          <Link key={s.key} href={s.key ? `/platform/outbox?status=${s.key}` : "/platform/outbox"} aria-current={status === s.key ? "page" : undefined}>
            {s.label}
          </Link>
        ))}
      </nav>
      <section className="reveal panel overflow-hidden">
        {rows.length === 0 ? (
          <Empty>{status === "FAILED" ? "No failed email. Delivery is healthy." : "No email here yet."}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Message</th>
                  <th scope="col">Tenant</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Outcome</th>
                  <th scope="col">Queued</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className="max-w-md">
                      <div className="truncate font-semibold text-ink">{m.subject}</div>
                      <div className="stamp truncate">To {m.to}</div>
                      {m.error && <div className="mt-1 text-xs text-pen-red">{m.error}</div>}
                    </td>
                    <td>
                      <Link href={`/platform/tenants/${m.body.id}`} className="font-medium text-ink hover:underline">
                        {m.body.tradingName || m.body.slug}
                      </Link>
                    </td>
                    <td className="text-xs text-muted">{m.kind.replaceAll("_", " ").toLowerCase()}</td>
                    <td>
                      <Tag pen={PEN[m.status] ?? "muted"}>{m.status === "PENDING" ? "Queued" : m.status[0] + m.status.slice(1).toLowerCase()}</Tag>
                      {m.provider && <div className="stamp mt-1">{m.provider}</div>}
                    </td>
                    <td className="num whitespace-nowrap text-muted">{fmtDateTime(m.createdAt, zone)}</td>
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
