"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { consoleSearch } from "@/app/platform-actions";
import { Buildings, MagnifyingGlass, Plus, User } from "@/components/icons";

type Hit = Awaited<ReturnType<typeof consoleSearch>>[number] | { kind: "Go to"; href: string; title: string; sub: string };

const RESTING: Hit[] = [
  { kind: "Go to", href: "/platform/tenants/new", title: "Create a tenant", sub: "Set up a body and invite its founder" },
  { kind: "Go to", href: "/platform/tenants?status=suspended", title: "Suspended tenants", sub: "Locked out until reactivated" },
  { kind: "Go to", href: "/platform/outbox?status=FAILED", title: "Failed email", sub: "Messages that did not go out" },
  { kind: "Go to", href: "/platform/audit?platform=1", title: "What operators did", sub: "Every console action, every tenant" },
  { kind: "Go to", href: "/platform/sessions", title: "Who is signed in", sub: "Live sessions across tenants" },
];

const ICON = { Tenant: Buildings, Person: User, "Go to": Plus };

/**
 * ⌘K for the console: tenants and people by name, plus the jumps an operator
 * makes most. Native <dialog> brings the backdrop, focus trap and Escape.
 */
/** `hotkey`: only one mounted copy may own ⌘K, or both dialogs open at once. */
export function ConsolePalette({ hotkey = false }: { hotkey?: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ q: string; hits: Hit[] }>({ q: "", hits: [] });
  const [cursor, setCursor] = useState(0);

  const q = query.trim();
  const hits = q.length < 2 ? RESTING : result.hits;
  const busy = q.length >= 2 && result.q !== q;

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey]);

  useEffect(() => {
    if (q.length < 2) return;
    const t = setTimeout(() => consoleSearch(q).then((hits) => setResult({ q, hits })), 160);
    return () => clearTimeout(t);
  }, [q]);

  const go = (h: Hit) => {
    dialog.current?.close();
    setQuery("");
    router.push(h.href);
  };

  return (
    <>
      <button type="button" className="pc-palette-trigger" onClick={() => dialog.current?.showModal()}>
        <MagnifyingGlass size={16} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-left">Search</span>
        {hotkey && <kbd>⌘K</kbd>}
      </button>

      <dialog ref={dialog} className="pc-palette" aria-label="Find in the console" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="flex items-center gap-3 border-b border-outline-variant px-5">
          <MagnifyingGlass size={18} className="text-muted" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
              if (step) {
                e.preventDefault();
                setCursor((c) => Math.max(0, Math.min(c + step, hits.length - 1)));
              }
              if (e.key === "Enter" && hits[cursor]) go(hits[cursor]);
            }}
            role="combobox"
            aria-expanded
            aria-controls="pc-hits"
            aria-activedescendant={hits[cursor] ? `pc-hit-${cursor}` : undefined}
            placeholder="Tenant name, web address, person or email"
            className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
          />
          {busy && <span className="spinner text-muted" aria-label="Searching" />}
        </div>
        <ul id="pc-hits" role="listbox" className="max-h-96 overflow-y-auto p-2">
          {hits.length === 0 && !busy && <li className="px-4 py-6 text-center text-sm text-muted">Nothing matches “{q}”.</li>}
          {hits.map((h, i) => {
            const Icon = ICON[h.kind];
            return (
              <li
                key={h.kind + h.href + h.title}
                id={`pc-hit-${i}`}
                role="option"
                aria-selected={i === cursor}
                className="pc-palette-hit"
                onMouseEnter={() => setCursor(i)}
                onClick={() => go(h)}
              >
                <Icon size={16} aria-hidden className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{h.title}</span>
                  <span className="block truncate text-xs text-muted">{h.sub}</span>
                </span>
                <span className="text-xs text-muted">{h.kind}</span>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
