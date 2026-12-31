"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActiveIntoView } from "@/components/useActiveIntoView";

const TABS = [
  ["", "Overview"],
  ["/documents", "Documents"],
  ["/apr", "Audit programme"],
  ["/proposal", "Proposal"],
  ["/invoices", "Invoices"],
  ["/audits", "Audits & findings"],
  ["/certificate", "Certificate"],
] as const;

export function CycleTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const activeRef = useActiveIntoView();
  const base = `/cycles/${id}`;

  return (
    <nav aria-label="Certification sections" className="no-print doc-tabs doc-tabs-bleed scroll-fade">
      {TABS.map(([suffix, label]) => {
        const href = `${base}${suffix}`;
        const active = suffix === "" ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} ref={active ? activeRef : undefined} aria-current={active ? "page" : undefined} className="doc-tab">
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
