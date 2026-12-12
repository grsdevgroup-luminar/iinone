"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { FlagComponent as Flag } from "country-flag-icons/react/3x2";
// Named imports, not a namespace lookup, so only these 50 flags are bundled.
import {
  AE, AR, AU, BD, BH, BR, CA, CH, CL, CN, CO, CZ, DK, EG, EU, GB, GH, HK, HU, ID, IL, IN, JP, KE, KR, KW, LK, MX, MY, NG, NO, NP, NZ, OM, PE, PH, PK, PL, QA, RO, SA, SE, SG, TH, TR, TW, UA, US, VN, ZA,
} from "country-flag-icons/react/3x2";

/**
 * The world's main trading currencies, not all ~300 ISO codes. Anything else
 * can be set later in Settings → Billing. Names are literal, not
 * Intl.DisplayNames: browser and Node ICU differ and would break hydration.
 */
const CURRENCIES: [code: string, name: string, Flag: Flag][] = [
  ["AED", "UAE dirham", AE],
  ["ARS", "Argentine peso", AR],
  ["AUD", "Australian dollar", AU],
  ["BDT", "Bangladeshi taka", BD],
  ["BHD", "Bahraini dinar", BH],
  ["BRL", "Brazilian real", BR],
  ["CAD", "Canadian dollar", CA],
  ["CHF", "Swiss franc", CH],
  ["CLP", "Chilean peso", CL],
  ["CNY", "Chinese yuan", CN],
  ["COP", "Colombian peso", CO],
  ["CZK", "Czech koruna", CZ],
  ["DKK", "Danish krone", DK],
  ["EGP", "Egyptian pound", EG],
  ["EUR", "Euro", EU],
  ["GBP", "British pound", GB],
  ["GHS", "Ghanaian cedi", GH],
  ["HKD", "Hong Kong dollar", HK],
  ["HUF", "Hungarian forint", HU],
  ["IDR", "Indonesian rupiah", ID],
  ["ILS", "Israeli shekel", IL],
  ["INR", "Indian rupee", IN],
  ["JPY", "Japanese yen", JP],
  ["KES", "Kenyan shilling", KE],
  ["KRW", "South Korean won", KR],
  ["KWD", "Kuwaiti dinar", KW],
  ["LKR", "Sri Lankan rupee", LK],
  ["MXN", "Mexican peso", MX],
  ["MYR", "Malaysian ringgit", MY],
  ["NGN", "Nigerian naira", NG],
  ["NOK", "Norwegian krone", NO],
  ["NPR", "Nepalese rupee", NP],
  ["NZD", "New Zealand dollar", NZ],
  ["OMR", "Omani rial", OM],
  ["PEN", "Peruvian sol", PE],
  ["PHP", "Philippine peso", PH],
  ["PKR", "Pakistani rupee", PK],
  ["PLN", "Polish złoty", PL],
  ["QAR", "Qatari riyal", QA],
  ["RON", "Romanian leu", RO],
  ["SAR", "Saudi riyal", SA],
  ["SEK", "Swedish krona", SE],
  ["SGD", "Singapore dollar", SG],
  ["THB", "Thai baht", TH],
  ["TRY", "Turkish lira", TR],
  ["TWD", "New Taiwan dollar", TW],
  ["UAH", "Ukrainian hryvnia", UA],
  ["USD", "US dollar", US],
  ["VND", "Vietnamese dong", VN],
  ["ZAR", "South African rand", ZA],
];

function FlagChip({ Flag: F }: { Flag: Flag }) {
  return (
    <span className="flex h-3.5 w-5 shrink-0 overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0_/_0.12),0_1px_2px_rgb(0_0_0_/_0.15)]">
      <F aria-hidden className="h-full w-full object-cover" />
    </span>
  );
}

/**
 * A button that opens a searchable listbox. While open, focus sits in the
 * search field (a WAI-ARIA combobox) and arrows move through the matches.
 */
export function CurrencyPicker({ id = "currency", name = id, defaultValue = "AUD" }: { id?: string; name?: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  const q = query.trim().toLowerCase();
  const matches = q ? CURRENCIES.filter(([c, n]) => c.toLowerCase().includes(q) || n.toLowerCase().includes(q)) : CURRENCIES;
  const current = CURRENCIES.find(([c]) => c === value) ?? CURRENCIES[2];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active, query]);

  const show = () => {
    setQuery("");
    setActive(Math.max(0, CURRENCIES.findIndex(([c]) => c === value)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const pick = (code: string) => {
    setValue(code);
    close();
  };

  const onSearchKey = (e: KeyboardEvent) => {
    const last = matches.length - 1;
    if (e.key === "Tab") return setOpen(false);
    if (!["ArrowDown", "ArrowUp", "Enter", "Escape"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "ArrowDown") setActive(Math.min(active + 1, last));
    if (e.key === "ArrowUp") setActive(Math.max(active - 1, 0));
    if (e.key === "Enter" && matches[active]) pick(matches[active][0]);
    if (e.key === "Escape") close();
  };

  return (
    <div ref={root} className="relative">
      <input type="hidden" name={name} value={value} />
      <button
        ref={button}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => (e.key === "ArrowDown" || e.key === "ArrowUp") && (e.preventDefault(), show())}
        className="input flex items-center gap-2.5 pr-10 text-left"
      >
        <FlagChip Flag={current[2]} />
        <span className="font-semibold tabular-nums">{current[0]}</span>
        <span className="truncate text-muted">{current[1]}</span>
      </button>
      <svg aria-hidden viewBox="0 0 20 20" className={`pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-muted transition-transform ${open ? "rotate-180" : ""}`}>
        <path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full min-w-72 overflow-hidden rounded-lg border border-outline-variant bg-surface-container shadow-lg">
          <div className="border-b border-outline-variant p-1.5">
            <input
              autoFocus
              type="text"
              role="combobox"
              aria-label="Search currencies"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={matches[active] ? `${listId}-${matches[active][0]}` : undefined}
              aria-autocomplete="list"
              placeholder="Search by name or code"
              value={query}
              onChange={(e) => (setQuery(e.target.value), setActive(0))}
              onKeyDown={onSearchKey}
              className="h-8 w-full rounded-md bg-transparent px-2.5 text-sm outline-none placeholder:text-muted"
            />
          </div>
          <ul ref={list} id={listId} role="listbox" aria-label="Currency" className="max-h-60 overflow-y-auto p-1">
            {matches.map(([c, n, F], i) => (
              <li
                key={c}
                id={`${listId}-${c}`}
                role="option"
                aria-selected={c === value}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(c)}
                className={`flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm ${i === active ? "bg-primary-wash" : ""}`}
              >
                <FlagChip Flag={F} />
                <span className="w-9 font-semibold tabular-nums">{c}</span>
                <span className="truncate text-muted">{n}</span>
                {c === value && (
                  <svg aria-hidden viewBox="0 0 20 20" className="ml-auto h-4 w-4 shrink-0 text-primary">
                    <path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </li>
            ))}
            {matches.length === 0 && <li className="px-2.5 py-2 text-sm text-muted">No match. You can set any other currency later in Settings.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
