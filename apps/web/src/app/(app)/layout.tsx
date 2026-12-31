import Link from "next/link";
import { redirect } from "next/navigation";
import { currentActor } from "@/lib/session";
import { isClient } from "@iinone/core/portal";
import { ROLES } from "@iinone/core/domain";
import { logout } from "@/app/auth-actions";
import { MainNav } from "@/components/MainNav";
import { MobileDock } from "@/components/MobileDock";
import { PlanBanner } from "@/components/PlanBanner";
import { CommandPalette, CommandTrigger } from "@/components/CommandPalette";
import { NotificationBell } from "@/components/NotificationBell";
import { DevReset } from "@/components/DevReset";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Wordmark } from "@/components/Logo";
import { api } from "@/lib/api";
import type { Entry } from "@iinone/core/activity";

/** Product chrome. Everything behind the front door renders inside this. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const actor = await currentActor();
  // A client has no business in the register. The server actions refuse them
  // regardless; this is so a client who types the URL lands somewhere sensible.
  if (isClient(actor.roles)) redirect("/portal");
  // The operator belongs to no body, so has no workspace to show.
  if (actor.superAdmin) redirect("/platform");

  // The bell's own contents: a count for the glyph and the newest few for the
  // panel behind it, both cheap enough to sit in a layout that renders on
  // every page.
  const [unread, recent] = await Promise.all([
    api<{ count: number }>("/activity/unread").then((r) => r.count),
    api<Entry[]>("/activity?limit=8"),
  ]);
  const bell = { entries: recent, unread, seenAt: actor.activitySeenAt, actorId: actor.id, zone: actor.zone };

  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <CommandPalette />

      {/* The spine: fixed dark rail, the registrar's furniture. */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto bg-spine lg:flex">
        <Link
          href="/work"
          className="group mx-3 mt-4 flex items-center gap-2.5 rounded-md px-3 py-2.5 outline-offset-4"
        >
          <span className="leading-tight">
            <Wordmark className="block h-6 text-logo-cream" />
            <span className="mt-1.5 block text-[0.6875rem] text-spine-muted">
              Certification register
            </span>
          </span>
        </Link>

        <div className="mx-3 mt-5 flex items-center gap-2">
          <CommandTrigger />
          <NotificationBell id="notif-spine" {...bell} />
          <ThemeToggle />
        </div>

        <div className="mt-5 flex-1">
          <MainNav modules={actor.plan.modules} />
        </div>

        {/* The actor card. Who is acting is a first-class fact in this trade. */}
        <div className="mx-3 mb-4 mt-8 space-y-2.5 border-t border-spine-line pt-4">
          <ActorCard id="actor-roles" name={actor.name} roles={actor.roles.map((r) => ROLES[r])} />
          <form action={logout}>
            <button className="btn btn-sm btn-quiet w-full" type="submit">
              Sign out
            </button>
          </form>
          <DevReset className="" />
        </div>
      </aside>

      {/*
        Narrow screens: a slim bar for search and the bell, and a bottom dock
        for the nav. Theme, sign out and who is acting live in the dock's More
        sheet, so the bar stays one uncluttered row.
      */}
      <header className="no-print sticky top-0 z-20 border-b border-spine-line bg-spine lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <Link href="/work" className="flex min-h-11 shrink-0 items-center gap-2 outline-offset-4">
            <Wordmark className="h-6 text-logo-cream" />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <CommandTrigger />
            <NotificationBell id="notif-strip" {...bell} />
          </div>
        </div>
      </header>

      <MobileDock modules={actor.plan.modules}>
        <div className="mx-3 mt-6 space-y-2.5 border-t border-spine-line pt-4">
          <ActorCard id="actor-roles-sheet" name={actor.name} roles={actor.roles.map((r) => ROLES[r])} />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action={logout} className="flex-1">
              <button className="btn btn-sm btn-quiet w-full" type="submit">
                Sign out
              </button>
            </form>
          </div>
          <DevReset className="" />
        </div>
      </MobileDock>

      {/* Below lg the bottom padding clears the floating dock and the iPhone home bar. */}
      <main
        id="main"
        tabIndex={-1}
        className="min-h-dvh px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] outline-none sm:px-6 sm:pt-8 lg:pb-8 lg:pl-66 lg:pr-10 xl:pl-70"
      >
        <div className="mx-auto max-w-7xl">
          <PlanBanner plan={actor.plan} />
          {children}
        </div>
      </main>
    </div>
  );
}

/**
 * Name plus one role, not the whole list: an admin holding every role would
 * otherwise get a paragraph. The lead role is Administrator when held, else
 * the first; the rest sit behind "+N", which opens the full list on hover or
 * keyboard focus (and is read out in full to screen readers).
 */
function ActorCard({ id, name, roles }: { id: string; name: string; roles: string[] }) {
  const admin = ROLES.ADMIN as string;
  const lead = roles.includes(admin) ? admin : roles[0];
  const more = roles.length - 1;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div className="actor-card group relative flex items-center gap-3 rounded-xl p-2.5">
      {/* Brass foil ring, the same gold as the wordmark's dots. */}
      <span aria-hidden className="actor-avatar">
        <span>{initials || "?"}</span>
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-semibold tracking-tight text-spine-ink">{name}</div>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="truncate text-[0.6875rem] text-spine-muted">{lead ?? "No role"}</span>
          {more > 0 && (
            <button type="button" className="actor-more" aria-describedby={id}>
              +{more}
            </button>
          )}
        </div>
      </div>
      {more > 0 && (
        <div id={id} role="tooltip" className="actor-pop">
          <p className="actor-pop-title">{roles.length} roles</p>
          <ul>
            {roles.map((r) => (
              <li key={r} data-lead={r === lead || undefined}>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
