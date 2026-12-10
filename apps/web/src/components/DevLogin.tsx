import { api } from "@/lib/api";
import { DevLoginButton } from "@/components/AuthForms";
import { DevReset } from "@/components/DevReset";
import { ROLES, parseRoles } from "@iinone/core/domain";

/** One-click sign-in for every person in the database. Renders under `next dev`, or where ENABLE_DEV_LOGIN=true (a deployed dev instance). */
export async function DevLogin() {
  if (process.env.NODE_ENV !== "development" && process.env.ENABLE_DEV_LOGIN !== "true") return null;
  const users = await api<{ id: string; name: string; roles: string; body: { slug: string } }[]>("/auth/dev/users");
  if (users.length === 0) return <DevReset />;

  return (
    <details className="mt-6 border-t border-outline-variant pt-5">
      <summary className="cursor-pointer text-sm font-semibold text-muted">
        Development — sign in as…
      </summary>
      <ul className="mt-3 divide-y divide-outline-variant">
        {users.map((u) => (
          <li key={u.id}>
            <DevLoginButton userId={u.id}>
              <span className="min-w-0 flex-1">
                <span className="font-medium">{u.name}</span>
                <span className="help mt-0.5 block truncate">
                  {parseRoles(u.roles).map((r) => ROLES[r]).join(" · ") || "No role"}
                </span>
              </span>
              <span className="stamp shrink-0">{u.body.slug}</span>
            </DevLoginButton>
          </li>
        ))}
      </ul>
      <DevReset />
    </details>
  );
}
