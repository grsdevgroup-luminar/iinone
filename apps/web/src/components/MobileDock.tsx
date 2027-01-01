"use client";

import type { ReactNode } from "react";

import { DockLink, DockShell } from "@/components/DockShell";
import { MainNav, navLinks, useActiveHref } from "@/components/MainNav";

/**
 * The four destinations a thumb reaches without opening anything: what is
 * waiting on you, what needs signing, and the two registers every role opens.
 * Everything else sits one tap away under More, grouped as the sidebar is.
 */
const DOCK: { href: string; label: string }[] = [
  { href: "/work", label: "My work" },
  { href: "/reviews", label: "Reviews" },
  { href: "/register", label: "Certs" },
  { href: "/clients", label: "Clients" },
];

/** The register's dock and More sheet; `children` go under the nav in the sheet. */
export function MobileDock({ modules, children }: { modules: string[]; children?: ReactNode }) {
  const active = useActiveHref();

  const links = navLinks(modules);
  const dock = DOCK.flatMap((d) => {
    const link = links.find((l) => l.href === d.href);
    return link ? [{ ...link, label: d.label }] : [];
  });

  return (
    <DockShell
      label="Main"
      moreActive={!!active && !dock.some((d) => d.href === active)}
      dock={dock.map(({ href, label, icon }) => (
        <DockLink key={href} href={href} label={label} icon={icon} active={active === href} />
      ))}
    >
      <MainNav modules={modules} sheet />
      {children}
    </DockShell>
  );
}
