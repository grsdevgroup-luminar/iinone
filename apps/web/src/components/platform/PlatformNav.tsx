"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Buildings, Clock, CreditCard, Envelope, Gauge, ListMagnifyingGlass, Users } from "@/components/icons";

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

export function PlatformNav({ horizontal = false }: { horizontal?: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/platform" ? path === href : path.startsWith(href));
  const link = ({ href, label, icon: Icon }: (typeof GROUPS)[number]["links"][number]) => (
    <Link key={href} href={href} className="pc-nav-link" aria-current={active(href) ? "page" : undefined}>
      <Icon size={18} aria-hidden />
      {label}
    </Link>
  );

  if (horizontal)
    return (
      <nav aria-label="Platform" className="flex gap-1 overflow-x-auto">
        {GROUPS.flatMap((g) => g.links.map(link))}
      </nav>
    );

  return (
    <nav aria-label="Platform" className="space-y-6 px-3">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <h2 className="pc-nav-group">{g.label}</h2>
          <div className="space-y-0.5">{g.links.map(link)}</div>
        </div>
      ))}
    </nav>
  );
}
