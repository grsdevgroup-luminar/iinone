import { useId } from "react";

/**
 * The iinone identity, a sibling of iinteca's: a heavy geometric wordmark
 * whose two i's carry brass-foil dots. Letters are drawn as geometry
 * (10-unit strokes, x-height 20–64) so the mark never depends on a font.
 * Letters take `currentColor` (use `text-logo`: forest on light, cream on
 * dark); the dots are a fixed brass gradient. The same shapes are baked into
 * app/icon.svg and the PNG icons; keep them in step. Intro motion lives in
 * globals.css under `.logo-live` and stops for prefers-reduced-motion.
 */

type Props = { className?: string; animated?: boolean };

/** Brass foil, light catching the top-left of each dot. */
function Foil({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#f7e6a6" />
      <stop offset="0.5" stopColor="#d4ac4a" />
      <stop offset="1" stopColor="#8f6a17" />
    </linearGradient>
  );
}

function Stems({ foil }: { foil: string }) {
  return (
    <>
      {[0, 16].map((x, i) => (
        <g key={x}>
          <rect className={`logo-stem logo-stem-${i + 1}`} x={x} y="20" width="10" height="44" rx="2" fill="currentColor" />
          <circle className={`logo-dot logo-dot-${i + 1}`} cx={x + 5} cy="9" r="6.3" fill={`url(#${foil})`} />
        </g>
      ))}
    </>
  );
}

/** Full "iinone" wordmark; size it by height (e.g. h-7). Carries its own name. */
export function Wordmark({ className = "h-7 text-logo", animated = true }: Props) {
  const foil = useId();
  return (
    <svg
      viewBox="-1 2 220 63"
      className={`logo-mark w-auto shrink-0 ${animated ? "logo-live" : ""} ${className}`}
      role="img"
      aria-label="iinone"
    >
      <defs>
        <Foil id={foil} />
      </defs>
      <Stems foil={foil} />
      <g fill="none" stroke="currentColor" strokeWidth="10">
        <path className="logo-ln logo-ln-1" pathLength={1} d="M37 64V20M37 40a15 15 0 0 1 30 0V64" />
        <circle className="logo-ln logo-ln-2" pathLength={1} cx="100" cy="42" r="17.3" transform="rotate(-90 100 42)" />
        <path className="logo-ln logo-ln-3" pathLength={1} d="M133 64V20M133 40a15 15 0 0 1 30 0V64" />
        <path className="logo-ln logo-ln-4" pathLength={1} d="M179 42H213A17 17 0 1 0 209 52.9" />
      </g>
    </svg>
  );
}

/** Compact "ii" mark, for square spots (hero badge). Decorative. */
export function LogoMark({ className = "h-8 w-8 text-logo", animated = true }: Props) {
  const foil = useId();
  return (
    <svg
      viewBox="-12 -4 50 70"
      className={`logo-mark shrink-0 ${animated ? "logo-live" : ""} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <Foil id={foil} />
      </defs>
      <Stems foil={foil} />
    </svg>
  );
}
