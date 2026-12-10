import { useId } from "react";

/**
 * The iinone mark: two i's under one dot, inside a certificate's brass ring,
 * with a check badge for "verified". The gaps around the badge and the check
 * are cut out (masks), so the mark sits on any background.
 * Stems take `currentColor`; the ring, dot and badge take `accent`.
 */
export function LogoMark({
  className = "h-8 w-8",
  accent = "var(--color-brass-500)",
}: {
  className?: string;
  accent?: string;
}) {
  // Unique per instance: a mask referenced from a display:none twin breaks.
  const id = useId();
  const cut = `${id}-cut`;
  const tick = `${id}-tick`;
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <circle cx="52" cy="52" r="14" fill="#000" />
        </mask>
        <mask id={tick} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <circle cx="52" cy="52" r="11" fill="#fff" />
          <path d="M47 52 L50.5 55.5 L57 48.5" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </mask>
      </defs>
      <g mask={`url(#${cut})`}>
        <circle cx="32" cy="32" r="29" fill="none" stroke={accent} strokeWidth="3" />
        <rect x="22" y="28" width="7" height="20" rx="3.5" fill="currentColor" />
        <rect x="35" y="28" width="7" height="20" rx="3.5" fill="currentColor" />
        <circle cx="32" cy="19" r="4.5" fill={accent} />
      </g>
      <circle cx="52" cy="52" r="11" fill={accent} mask={`url(#${tick})`} />
    </svg>
  );
}
