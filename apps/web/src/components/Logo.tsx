import { useId } from "react";

/**
 * The iinone mark: two i's under one dot, inside a certificate's brass ring,
 * with a check badge for "verified". The gaps around the badge and the check
 * are cut out (masks), so the mark sits on any background.
 * Stems take `currentColor`; the ring, dot and badge take `accent`, finished
 * as brushed brass. Motion (intro + a glint round the ring) lives in
 * globals.css under `.logo-mark`, and stops for prefers-reduced-motion.
 */
export function LogoMark({
  className = "h-8 w-8",
  accent = "var(--color-brass-500)",
  animated = true,
}: {
  className?: string;
  accent?: string;
  animated?: boolean;
}) {
  // Unique per instance: a mask referenced from a display:none twin breaks.
  const id = useId();
  const cut = `${id}-cut`;
  const tick = `${id}-tick`;
  const foil = `${id}-foil`;
  const glow = `${id}-glow`;
  const bead = `${id}-bead`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`logo-mark shrink-0 ${animated ? "logo-live" : ""} ${className}`}
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={foil} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          {/* Polished brass: shadow, body, a hard bright band, body, shadow. */}
          <stop offset="0" stopColor="#7a5c10" />
          <stop offset="0.28" stopColor={accent} />
          <stop offset="0.47" stopColor="#fff6d6" />
          <stop offset="0.56" stopColor={accent} />
          <stop offset="0.82" stopColor="#8a6a14" />
          <stop offset="1" stopColor={accent} />
        </linearGradient>
        {/* The dot sits where the foil's bright band falls; it gets its own
            body-to-shadow fill so it stays solid gold on white too. */}
        <linearGradient id={bead} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent} />
          <stop offset="1" stopColor="#7a5c10" />
        </linearGradient>
        <filter id={glow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <circle className="logo-badge" cx="52" cy="52" r="14" fill="#000" />
        </mask>
        <mask id={tick} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <circle cx="52" cy="52" r="11" fill="#fff" />
          <path
            className="logo-tick"
            pathLength={1}
            d="M47 52 L50.5 55.5 L57 48.5"
            fill="none"
            stroke="#000"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <g mask={`url(#${cut})`}>
        <circle
          className="logo-ring"
          pathLength={1}
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke={`url(#${foil})`}
          strokeWidth="3"
          transform="rotate(-90 32 32)"
        />
        {/* The glint: a soft warm halo under a crisp white-hot core. */}
        <circle
          className="logo-glint"
          pathLength={1}
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke="#ffe7a3"
          strokeWidth="7"
          strokeLinecap="round"
          filter={`url(#${glow})`}
        />
        <circle
          className="logo-glint logo-glint-core"
          pathLength={1}
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke="#fffdf5"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect className="logo-stem" x="22" y="28" width="7" height="20" rx="3.5" fill="currentColor" />
        <rect className="logo-stem logo-stem-2" x="35" y="28" width="7" height="20" rx="3.5" fill="currentColor" />
        <circle className="logo-dot" cx="32" cy="19" r="4.5" fill={`url(#${bead})`} />
      </g>
      <circle className="logo-badge" cx="52" cy="52" r="11" fill={`url(#${foil})`} mask={`url(#${tick})`} />
    </svg>
  );
}
