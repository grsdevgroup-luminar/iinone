"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Rows, X } from "@/components/icons";

type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;

/** A pill with what is waiting, read out as such. */
function Badge({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span className="dock-badge">
      {count}
      <span className="sr-only"> waiting on you</span>
    </span>
  );
}

/** One destination in the dock. */
export function DockLink({
  href,
  label,
  icon: Icon,
  active,
  badge,
}: {
  href: string;
  label: string;
  icon: Icon;
  active: boolean;
  badge?: number;
}) {
  return (
    <Link href={href} className="dock-item" aria-current={active ? "page" : undefined}>
      <span className="relative">
        <Icon size={22} aria-hidden />
        <Badge count={badge} />
      </span>
      <span>{label}</span>
    </Link>
  );
}

/** One destination in the More sheet: a tile, two to a row. */
export function SheetLink({
  href,
  label,
  icon: Icon,
  active,
  badge,
}: {
  href: string;
  label: string;
  icon: Icon;
  active: boolean;
  badge?: number;
}) {
  return (
    <Link href={href} className="sheet-link" aria-current={active ? "page" : undefined}>
      <Icon size={20} aria-hidden />
      <span className="min-w-0 leading-tight">{label}</span>
      {badge ? (
        <span className="ml-auto rounded-full bg-pen-amber px-1.5 py-px text-[0.6875rem] font-bold text-spine">
          {badge}
          <span className="sr-only"> waiting on you</span>
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Narrow screens only (below lg, where each area's sidebar is hidden): a
 * floating bottom dock of up to four links plus More, and a More sheet holding
 * the area's full nav and whatever else the sidebar carried (profile, theme,
 * sign out). Used by the register, the client portal and the platform console.
 *
 * The sheet is a native <dialog> opened with showModal(), so focus is trapped
 * inside it, Escape closes it and the page behind is inert.
 */
export function DockShell({
  label,
  dock,
  moreActive,
  moreBadge,
  children,
}: {
  label: string;
  dock: ReactNode;
  /** The current page is one only the sheet links to. */
  moreActive: boolean;
  /** Waiting items behind links that are not in the dock. */
  moreBadge?: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  // A navigation from inside the sheet lands on a new page: put the sheet away.
  useEffect(() => {
    sheet.current?.close();
  }, [pathname]);

  return (
    <>
      <nav aria-label={label} className="mobile-dock no-print lg:hidden">
        {dock}
        <button
          type="button"
          className="dock-item"
          data-active={moreActive || undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            sheet.current?.showModal();
            setOpen(true);
          }}
        >
          <span className="relative">
            <Rows size={22} aria-hidden />
            <Badge count={moreBadge} />
          </span>
          <span>More</span>
        </button>
      </nav>

      <dialog
        ref={sheet}
        className="more-sheet no-print lg:hidden"
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // The backdrop is the dialog itself; a tapped link also closes it,
          // including one to the page already open.
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) e.currentTarget.close();
        }}
      >
        <div className="more-sheet-head">
          <span aria-hidden className="more-sheet-grip" />
          <p className="font-display text-base font-semibold text-spine-ink">Menu</p>
          <button type="button" className="more-sheet-close" aria-label="Close menu" onClick={() => sheet.current?.close()}>
            <X size={20} aria-hidden />
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
