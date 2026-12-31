"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Buildings, Clock, CreditCard, Envelope, Gauge, ListMagnifyingGlass, Users } from "@/components/icons";
import { DockLink, DockShell, SheetLink } from "@/components/DockShell";

/** Watch the platform, then act on it: the two jobs an operator comes here for. */
const GROUPS = [
  {
    label: "Watch",
    links: [
      { href: "/platform", label: "Overview", icon: Gauge },
      { href: "/platform/audit", label: "Activity", icon: ListMagnifyingGlass },
      { href: "/platform/outbox", label: "Outbox", icon: Envelope },
    ],
  },
  {
    label: "Manage",
    links: [
      { href: "/platform/tenants", label: "Tenants", icon: Buildings },
      { href: "/platform/plans", label: "Plans", icon: CreditCard },
      { href: "/platform/users", label: "People", icon: Users },
      { href: "/platform/sessions", label: "Sessions", icon: Clock },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.links);

function useIsActive() {
  const path = usePathname();
  return (href: string) => (href === "/platform" ? path === href : path.startsWith(href));
}

/** The console nav: the desktop sidebar, and (as `sheet`) the tiles in the mobile More sheet. */
export function PlatformNav({ sheet = false }: { sheet?: boolean }) {
  const active = useIsActive();

  if (sheet)
    return (
      <nav aria-label="Platform" className="flex flex-col gap-5 px-4">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <p className="spine-group mb-2 px-1">{g.label}</p>
            <div className="grid grid-cols-2 gap-2">
              {g.links.map(({ href, label, icon }) => (
                <SheetLink key={href} href={href} label={label} icon={icon} active={active(href)} />
              ))}
            </div>
          </div>
        ))}
      </nav>
    );

  return (
    <nav aria-label="Platform" className="space-y-6 px-3">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <h2 className="pc-nav-group">{g.label}</h2>
          <div className="space-y-0.5">
            {g.links.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="pc-nav-link" aria-current={active(href) ? "page" : undefined}>
                <Icon size={18} aria-hidden />
                {label}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** The console on a phone: the pages an operator checks most, the rest under More. */
const DOCK = ["/platform", "/platform/tenants", "/platform/users", "/platform/audit"];

export function PlatformDock({ children }: { children?: ReactNode }) {
  const active = useIsActive();
  const dock = DOCK.map((href) => ALL.find((l) => l.href === href)!);

  return (
    <DockShell
      label="Platform"
      moreActive={ALL.some((l) => !DOCK.includes(l.href) && active(l.href))}
      dock={dock.map(({ href, label, icon }) => (
        <DockLink key={href} href={href} label={label} icon={icon} active={active(href)} />
      ))}
    >
      <PlatformNav sheet />
      {children}
    </DockShell>
  );
}
