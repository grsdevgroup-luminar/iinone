"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Buildings,
  CalendarDots,
  ClipboardText,
  FileText,
  Flag,
  Path,
  Receipt,
  Scales,
  ShieldCheck,
} from "@/components/icons";
import { DockLink, DockShell, SheetLink } from "@/components/DockShell";

/**
 * The portal's nav, scoped to one certification: a client navigates within
 * their cycle, never across the register. Same spine vocabulary as MainNav.
 */
const SECTIONS = [
  { slug: "", label: "Overview", icon: Path },
  { slug: "application", label: "Application", icon: ClipboardText },
  { slug: "audits", label: "Audits", icon: ShieldCheck },
  { slug: "findings", label: "Findings", icon: Flag },
  { slug: "appointments", label: "Appointments", icon: CalendarDots },
  { slug: "documents", label: "Documents", icon: FileText },
  { slug: "invoices", label: "Invoices", icon: Receipt },
  { slug: "cases", label: "Appeals & complaints", icon: Scales },
  { slug: "organisation", label: "Your organisation", icon: Buildings },
] as const;

/** Counts shown as pills, so a client sees what is waiting without navigating. */
export type NavBadges = Partial<Record<(typeof SECTIONS)[number]["slug"], number>>;

/** Which section a path belongs to, and each section's href, for one cycle. */
function usePortalSections(cycleId: string) {
  const pathname = usePathname();
  const base = `/portal/${cycleId}`;
  const hrefOf = (slug: string) => (slug ? `${base}/${slug}` : base);
  const isActive = (slug: string) =>
    slug ? pathname.startsWith(`${base}/${slug}`) : pathname === base;
  return { hrefOf, isActive };
}

/**
 * The portal nav: the desktop sidebar, and (as `sheet`) the tiles in the
 * mobile More sheet.
 */
export function PortalNav({
  cycleId,
  badges = {},
  sheet = false,
}: {
  cycleId: string;
  badges?: NavBadges;
  sheet?: boolean;
}) {
  const { hrefOf, isActive } = usePortalSections(cycleId);

  if (sheet)
    return (
      <nav aria-label="Your certification" className="grid grid-cols-2 gap-2 px-4">
        {SECTIONS.map(({ slug, label, icon }) => (
          <SheetLink key={slug} href={hrefOf(slug)} label={label} icon={icon} active={isActive(slug)} badge={badges[slug]} />
        ))}
      </nav>
    );

  return (
    <nav aria-label="Your certification" className="flex flex-col gap-0.5 px-3">
      {SECTIONS.map(({ slug, label, icon: Icon }) => {
        const count = badges[slug];
        return (
          <Link
            key={slug}
            href={hrefOf(slug)}
            aria-current={isActive(slug) ? "page" : undefined}
            className="spine-link"
          >
            <Icon size={22} aria-hidden />
            {label}
            {count ? (
              <span className="ml-auto rounded-full bg-pen-amber px-1.5 py-px text-[0.6875rem] font-bold text-spine">
                {count}
                <span className="sr-only"> waiting on you</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * The portal on a phone. The dock holds home plus the three sections that can
 * be waiting on the client (so their badges are always in view); the rest of
 * the sections, the certification switcher and sign out sit under More.
 */
const DOCK: { slug: (typeof SECTIONS)[number]["slug"]; label: string }[] = [
  { slug: "", label: "Overview" },
  { slug: "application", label: "Application" },
  { slug: "findings", label: "Findings" },
  { slug: "invoices", label: "Invoices" },
];

export function PortalDock({
  cycleId,
  badges = {},
  children,
}: {
  cycleId: string;
  badges?: NavBadges;
  children?: ReactNode;
}) {
  const { hrefOf, isActive } = usePortalSections(cycleId);
  const inDock = new Set<string>(DOCK.map((d) => d.slug));
  const rest = SECTIONS.filter((s) => !inDock.has(s.slug));
  const moreBadge = rest.reduce((n, s) => n + (badges[s.slug] ?? 0), 0);

  return (
    <DockShell
      label="Your certification"
      moreActive={rest.some((s) => isActive(s.slug))}
      moreBadge={moreBadge || undefined}
      dock={DOCK.map(({ slug, label }) => (
        <DockLink
          key={slug}
          href={hrefOf(slug)}
          label={label}
          icon={SECTIONS.find((s) => s.slug === slug)!.icon}
          active={isActive(slug)}
          badge={badges[slug]}
        />
      ))}
    >
      <PortalNav cycleId={cycleId} badges={badges} sheet />
      {children}
    </DockShell>
  );
}

/** A client with more than one certification switches between them here. */
export function CycleSwitcher({
  cycles,
  current,
  className,
  id = "cycleId",
}: {
  cycles: { id: string; label: string }[];
  current: string;
  className: string;
  id?: string;
}) {
  const router = useRouter();
  return (
    <>
      <label className="sr-only" htmlFor={id}>
        Certification
      </label>
      <select
        id={id}
        defaultValue={current}
        onChange={(e) => router.push(`/portal/${e.currentTarget.value}`)}
        className={className}
      >
        {cycles.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
    </>
  );
}
