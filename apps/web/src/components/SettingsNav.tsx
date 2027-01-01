"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActiveIntoView } from "@/components/useActiveIntoView";
import { Buildings, CreditCard, FlowArrow, Package, Receipt, Ruler, Users } from "@/components/icons";

const LINKS = [
  { href: "/settings/body", label: "Certification body", icon: Buildings, hint: "Identity and accreditation" },
  { href: "/settings/workflow", label: "Workflow", icon: FlowArrow, hint: "Deadlines, monitoring, handoffs" },
  { href: "/settings/billing", label: "Billing", icon: CreditCard, hint: "Currency, terms, reminders" },
  { href: "/settings/fees", label: "Fee book", icon: Receipt, hint: "Rates that seed every APR" },
  { href: "/settings/schemes", label: "Duration tables", icon: Ruler, hint: "IAF tables and sign-off" },
  { href: "/settings/people", label: "People", icon: Users, hint: "Roles and impartiality" },
  { href: "/settings/subscription", label: "Subscription", icon: Package, hint: "Your iinone plan and payment" },
];

export function SettingsNav() {
  const pathname = usePathname();
  // On a phone the tabs scroll sideways; keep the current one in view.
  const activeRef = useActiveIntoView();

  return (
    <nav aria-label="Settings" className="-mx-4 shrink-0 sm:-mx-6 lg:sticky lg:mx-0 lg:top-6 lg:w-60 lg:self-start">
      <ul className="scroll-fade flex snap-x scroll-px-4 gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 lg:flex-col lg:px-0 lg:gap-1 lg:overflow-visible lg:pb-0">
        {LINKS.map(({ href, label, icon: Icon, hint }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <li key={href} className="shrink-0 snap-start">
              <Link
                href={href}
                ref={active ? activeRef : undefined}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-2 whitespace-nowrap pointer-coarse:min-h-11 transition-colors duration-150 lg:items-start lg:gap-2.5 lg:rounded-lg lg:border-transparent lg:px-3 lg:py-2.5 ${
                  active
                    ? "border-transparent bg-secondary-container text-on-secondary-container"
                    : "border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-ink"
                }`}
              >
                <Icon size={18} aria-hidden className="shrink-0 lg:mt-0.5" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-tight">{label}</span>
                  <span className="mt-0.5 hidden text-xs text-muted lg:block">{hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
