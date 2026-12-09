import Link from "next/link";
import { api, type Data } from "@/lib/api";
import type { PlatformService } from "api/platform/platform.service";
import { revokeSession } from "@/app/platform-actions";
import { ActionForm, Submit } from "@/components/ActionForm";
import { Empty, PageHeader, fmtDateTime } from "@/components/ui";
import { currentActor } from "@/lib/session";

export const metadata = { title: "Sessions" };

export default async function SessionsPage() {
  const { zone } = await currentActor();
  const rows = await api<Data<PlatformService["sessions"]>>("/platform/sessions");
  const people = new Set(rows.map((r) => r.user.id)).size;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sessions"
        lead={`${rows.length} live session${rows.length === 1 ? "" : "s"} for ${people} ${people === 1 ? "person" : "people"}. Ending one signs that device out; the tenant sees it in their audit trail.`}
      />
      <section className="reveal panel overflow-hidden">
        {rows.length === 0 ? (
          <Empty>Nobody is signed in right now.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Tenant</th>
                  <th scope="col">Signed in</th>
                  <th scope="col">Expires</th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="font-semibold text-ink">{s.user.name}</div>
                      <div className="stamp">{s.user.email}</div>
                    </td>
                    <td>
                      <Link href={`/platform/tenants/${s.user.body.id}`} className="font-medium text-ink hover:underline">
                        {s.user.body.tradingName || s.user.body.slug}
                      </Link>
                    </td>
                    <td className="num whitespace-nowrap text-muted">{fmtDateTime(s.createdAt, zone)}</td>
                    <td className="num whitespace-nowrap text-muted">{fmtDateTime(s.expiresAt, zone)}</td>
                    <td className="text-right">
                      <ActionForm action={revokeSession} success="Session ended">
                        <input type="hidden" name="id" value={s.id} />
                        <Submit className="btn btn-sm btn-quiet">End session</Submit>
                      </ActionForm>
                    </td>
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
