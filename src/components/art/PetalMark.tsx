import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const petals = [
  { angle: -62, className: "fill-petal-soft" },
  { angle: 62, className: "fill-petal-soft" },
  { angle: 0, className: "fill-primary" },
];

/**
 * The small "you are here" lotus. Shut and invisible by default; it unfolds on
 * hover or focus of the nearest `.petal-host`, and stays open when `open`.
 */
export function PetalMark({ open = false, className }: { open?: boolean; className?: string }) {
  return (
    <svg
      viewBox="-12 -13 24 14"
      className={cn("petal-mark h-3 w-5", className)}
      data-open={open || undefined}
      aria-hidden
      focusable="false"
    >
      {petals.map(({ angle, className: fill }) => (
        <path
          key={angle}
          d="M0 0C-4 -4 -4 -8 0 -12C4 -8 4 -4 0 0Z"
          className={cn("petal", fill)}
          style={{ "--angle": `${angle}deg` } as CSSProperties}
        />
      ))}
    </svg>
  );
}
