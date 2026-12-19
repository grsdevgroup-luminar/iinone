import { useId } from "react";

/**
 * The iinone identity, a sibling of iinteca's: a heavy geometric wordmark
 * whose two i's carry brass-foil dots. Letters are drawn as geometry
 * (10-unit strokes, x-height 20–64) so the mark never depends on a font.
 * Letters take `currentColor` (use `text-logo`: forest on light, cream on
 * dark); the dots are a fixed brass gradient. The same shapes are baked into
 * app/icon.svg and the PNG icons; keep them in step. Intro motion (a seal
 * that becomes the first dot) lives in globals.css under `.logo-live` and
 * stops for prefers-reduced-motion.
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
      {/* The certification seal: a soft eight-lobed brass rosette with a
          forest check, stamped over the first i, then eased down into that
          i's dot. Hidden unless the intro runs. */}
      <g className="logo-seal">
        <path d="M5.00 0.19L5.46 0.25L5.90 0.44L6.31 0.71L6.69 1.04L7.04 1.38L7.38 1.67L7.72 1.91L8.09 2.06L8.50 2.14L8.95 2.16L9.43 2.18L9.93 2.21L10.42 2.31L10.86 2.49L11.23 2.77L11.51 3.14L11.69 3.58L11.79 4.07L11.82 4.57L11.84 5.05L11.86 5.50L11.94 5.91L12.09 6.28L12.33 6.62L12.62 6.96L12.96 7.31L13.29 7.69L13.56 8.10L13.75 8.54L13.81 9.00L13.75 9.46L13.56 9.90L13.29 10.31L12.96 10.69L12.62 11.04L12.33 11.38L12.09 11.72L11.94 12.09L11.86 12.50L11.84 12.95L11.82 13.43L11.79 13.93L11.69 14.42L11.51 14.86L11.23 15.23L10.86 15.51L10.42 15.69L9.93 15.79L9.43 15.82L8.95 15.84L8.50 15.86L8.09 15.94L7.72 16.09L7.38 16.33L7.04 16.62L6.69 16.96L6.31 17.29L5.90 17.56L5.46 17.75L5.00 17.81L4.54 17.75L4.10 17.56L3.69 17.29L3.31 16.96L2.96 16.62L2.62 16.33L2.28 16.09L1.91 15.94L1.50 15.86L1.05 15.84L0.57 15.82L0.07 15.79L-0.42 15.69L-0.86 15.51L-1.23 15.23L-1.51 14.86L-1.69 14.42L-1.79 13.93L-1.82 13.43L-1.84 12.95L-1.86 12.50L-1.94 12.09L-2.09 11.72L-2.33 11.38L-2.62 11.04L-2.96 10.69L-3.29 10.31L-3.56 9.90L-3.75 9.46L-3.81 9.00L-3.75 8.54L-3.56 8.10L-3.29 7.69L-2.96 7.31L-2.62 6.96L-2.33 6.62L-2.09 6.28L-1.94 5.91L-1.86 5.50L-1.84 5.05L-1.82 4.57L-1.79 4.07L-1.69 3.58L-1.51 3.14L-1.23 2.77L-0.86 2.49L-0.42 2.31L0.07 2.21L0.57 2.18L1.05 2.16L1.50 2.14L1.91 2.06L2.28 1.91L2.62 1.67L2.96 1.38L3.31 1.04L3.69 0.71L4.10 0.44L4.54 0.25Z" fill={`url(#${foil})`} />
        <path
          className="logo-seal-check"
          pathLength={1}
          d="M1.5 9.3L4 11.8L8.7 6.6"
          fill="none"
          stroke="#0b3b2f"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  );
}

/** Full "iinone" wordmark; size it by height (e.g. h-7). Carries its own name. */
export function Wordmark({ className = "h-7 text-logo", animated = true }: Props) {
  const foil = useId();
  return (
    <svg
      viewBox="-1 2 220 63"
      overflow="visible"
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
      overflow="visible"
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
