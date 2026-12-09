import Link from "next/link";
import { api, type Data } from "@/lib/api";
import type { PlatformService } from "api/platform/platform.service";

type Lamp = "ok" | "warn" | "fail" | "idle";

/**
 * The console's first line on every page: the few numbers that say whether
 * anything needs the operator right now. Each lamp is a link to the screen
 * where it can be dealt with, so the rail is a to-do list, not a scoreboard.
 */
export async function StatusRail() {
  const p = await api<Data<PlatformService["pulse"]>>("/platform/pulse");
  const signals: { label: string; value: number; lamp: Lamp; href: string; note: string }[] = [
    {
      label: "Tenants",
      value: p.bodies,
      lamp: p.suspended ? "warn" : "ok",
      href: "/platform/tenants",
      note: p.suspended ? `${p.suspended} suspended` : "All active",
    },
    { label: "Signed in", value: p.liveSessions, lamp: p.liveSessions ? "ok" : "idle", href: "/platform/sessions", note: "Live sessions" },
    {
      label: "Failed email",
      value: p.failedEmails,
      lamp: p.failedEmails ? "fail" : "ok",
      href: "/platform/outbox?status=FAILED",
      note: "Last 7 days",
    },
    {
      label: "Queued email",
      value: p.pendingEmails,
      lamp: p.pendingEmails > 20 ? "warn" : "ok",
      href: "/platform/outbox?status=PENDING",
      note: "Waiting to send",
    },
    { label: "Open invites", value: p.pendingInvites, lamp: p.pendingInvites ? "warn" : "ok", href: "/platform/users?status=invited", note: "No password set yet" },
  ];

  return (
    <nav aria-label="Platform status" className="pc-rail">
      <ul>
        {signals.map((s, i) => (
          <li key={s.label} style={{ "--i": i } as React.CSSProperties}>
            <Link href={s.href} className="pc-signal" data-lamp={s.lamp}>
              <span className="pc-lamp" aria-hidden />
              <span className="pc-signal-value num">{s.value.toLocaleString("en-US")}</span>
              <span className="pc-signal-label">
                {s.label}
                <span className="pc-signal-note">{s.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
