import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Pointed lotus petal, base at the origin, tip straight up. */
export const PETAL = "M0 0C-62 -52 -78 -150 -6 -244C70 -160 66 -56 0 0Z";
/** Crease of shade along one side of the petal. */
const FOLD = "M0 0C34 -66 36 -152 -6 -244C70 -160 66 -56 0 0Z";

type PetalSpec = { angle: number; scale: number; fill: string; fold?: string };

// Back to front, in mirrored pairs.
const petals: PetalSpec[] = [
  { angle: -58, scale: 0.92, fill: "fill-petal-pale" },
  { angle: 58, scale: 0.92, fill: "fill-petal-pale" },
  { angle: -30, scale: 1.04, fill: "fill-petal-soft" },
  { angle: 30, scale: 1.04, fill: "fill-petal-soft" },
  { angle: 0, scale: 1.18, fill: "fill-petal", fold: "fill-primary" },
  { angle: -84, scale: 0.8, fill: "fill-petal-soft" },
  { angle: 84, scale: 0.8, fill: "fill-petal-soft" },
  { angle: -46, scale: 0.66, fill: "fill-petal" },
  { angle: 46, scale: 0.66, fill: "fill-petal" },
];

/** Petals only, base at the origin. Opens with the inherited --bloom. */
export function Blossom() {
  return petals.map(({ angle, scale, fill, fold }) => (
    <g key={angle} className="petal" style={{ "--angle": `${angle}deg` } as CSSProperties}>
      <g transform={`scale(${angle > 0 ? -scale : scale} ${scale})`}>
        <path d={PETAL} className={fill} opacity="0.92" />
        {fold && <path d={FOLD} className={fold} opacity="0.55" />}
      </g>
    </g>
  ));
}

/**
 * Decorative lotus in the brand colors. It shares the logo's petal family but
 * is an illustration, not the logo.
 */
export function ZahraaFlower({
  bloom,
  animate = false,
  className,
}: {
  /** 0 is a bud, 1 is fully open. */
  bloom?: number;
  /** Open once on page load. */
  animate?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 520 440"
      className={cn("h-auto w-full", animate ? "flower-opening" : "flower-eased", className)}
      style={bloom === undefined ? undefined : ({ "--bloom": bloom } as CSSProperties)}
      aria-hidden
      focusable="false"
    >
      <g transform="translate(260 318)">
        <path
          d="M0 0C6 36 4 74 -10 112"
          className="fill-none stroke-petal-ink"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M-3 84C30 40 74 34 112 44C88 82 42 100 -3 84Z" className="fill-petal-ink" />
        <Blossom />
      </g>
    </svg>
  );
}
