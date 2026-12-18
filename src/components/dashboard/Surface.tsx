import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** White sheet for a divided list. The sheet's own edge replaces the outer lines. */
export function Surface({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Card
      padded={false}
      className={cn(
        "px-5 py-2 sm:px-7 [&>ul>li:first-child]:border-t-0 [&>ul>li:last-child]:border-b-0",
        className,
      )}
    >
      {children}
    </Card>
  );
}

/** White sheet for anything that is not a divided list. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return <Surface className={cn("py-6 sm:py-7", className)}>{children}</Surface>;
}

/** First letter on a petal, standing in for a portrait. */
export function Initial({ name }: { name: string }) {
  // Skip a title such as "د." or "Dr."
  const word = name.split(/\s+/).find((part) => !part.endsWith(".")) ?? name;
  return (
    <span
      aria-hidden
      className="petal-corner-sm grid size-12 shrink-0 place-items-center bg-panel text-lg font-bold"
    >
      {word.charAt(0).toUpperCase()}
    </span>
  );
}

const bud = "M0 2C-5 -3 -5 -9 0 -14C5 -9 5 -3 0 2Z";

/**
 * One piece of a stem that runs down a list of visits: closed petals for what
 * is still to come, an open flower for the next one, a pale petal for the past.
 */
export function Stem({
  state,
  first,
  last,
}: {
  state: "past" | "next" | "later";
  first: boolean;
  last: boolean;
}) {
  return (
    <span
      aria-hidden
      className="relative flex w-9 shrink-0 items-center justify-center self-stretch"
    >
      <span
        className={cn(
          "absolute start-[calc(50%-1.5px)] w-[3px] bg-petal-ink",
          first ? "top-1/2" : "top-0",
          last ? "bottom-1/2" : "bottom-0",
        )}
      />
      <svg viewBox="-18 -18 36 24" className="relative h-6 w-9" focusable="false">
        {state === "next" && (
          <>
            <path d={bud} transform="rotate(-62)" className="fill-petal-soft" />
            <path d={bud} transform="rotate(62)" className="fill-petal-soft" />
          </>
        )}
        <path
          d={bud}
          className={cn(
            "stroke-card",
            state === "next"
              ? "fill-primary"
              : state === "later"
                ? "fill-petal"
                : "fill-petal-soft",
          )}
          strokeWidth="2"
        />
      </svg>
    </span>
  );
}
