import Link from "next/link";
import { notFound } from "next/navigation";
import { currentActor } from "@/lib/session";
import { logout } from "@/app/auth-actions";
import { PlatformDock, PlatformNav } from "@/components/platform/PlatformNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Wordmark } from "@/components/Logo";
import { StatusRail } from "@/components/platform/StatusRail";
import { ConsolePalette } from "@/components/platform/ConsolePalette";

export const metadata = { title: { template: "%s · Platform console", default: "Platform console" } };

/**
 * The operator's chrome. Same spine as the app, so it feels like one product,
 * but its own nav: nothing in here belongs to a single certification body.
 * A non-operator gets a 404 rather than a 403 — the console is not advertised.
 */
export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const actor = await currentActor();
  if (!actor.superAdmin) notFound();

  return (
    <div className="pc-console min-h-dvh bg-surface text-on-surface">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-spine-line bg-spine lg:flex">
        <Link href="/platform" className="mx-3 mt-4 flex items-center gap-2.5 rounded-md px-3 py-2.5 outline-offset-4">
          <span className="leading-tight">
            <Wordmark className="block h-6 text-logo" />
            <span className="mt-1.5 block text-[0.6875rem] text-spine-muted">Platform console</span>
          </span>
        </Link>

        <div className="mx-3 mt-5">
          <ConsolePalette hotkey />
        </div>

        <div className="mt-6 flex-1">
          <PlatformNav />
        </div>

        <div className="mx-3 mb-4 mt-8 space-y-2.5 border-t border-spine-line pt-4">
          <div className="flex items-center justify-between px-1">
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-spine-ink">{actor.name}</div>
              <div className="mt-0.5 text-[0.6875rem] text-spine-muted">Platform operator</div>
            </div>
            <ThemeToggle />
          </div>
          <form action={logout}>
            <button className="btn btn-sm btn-quiet w-full" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Narrow screens: a slim bar with search on top, the nav in a bottom dock. */}
      <header className="sticky top-0 z-20 border-b border-spine-line bg-spine pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <span className="shrink-0 text-[0.9375rem] font-semibold text-spine-ink">Platform console</span>
          <div className="ml-auto min-w-0 w-40 sm:w-64">
            <ConsolePalette />
          </div>
        </div>
      </header>

      <PlatformDock>
        <div className="mx-4 mt-6 space-y-3 border-t border-spine-line pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-spine-line bg-spine-raised p-3">
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-spine-ink">{actor.name}</div>
              <div className="mt-0.5 text-[0.6875rem] text-spine-muted">Platform operator</div>
            </div>
            <ThemeToggle />
          </div>
          <form action={logout}>
            <button className="btn btn-sm btn-quiet w-full" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </PlatformDock>

      <main id="main" tabIndex={-1} className="min-h-dvh px-4 pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] outline-none sm:px-6 lg:pb-8 lg:pl-66 lg:pr-10 xl:pl-70">
        <div className="mx-auto max-w-7xl space-y-8">
          <StatusRail />
          <div className="pc-page">{children}</div>
        </div>
      </main>
    </div>
  );
}
