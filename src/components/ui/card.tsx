import * as React from "react";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  /** Render the single child (a Link, a section) as the card. */
  asChild?: boolean;
  /** The whole card is clickable. */
  interactive?: boolean;
  /** Set false when the content runs edge to edge. */
  padded?: boolean;
}

/** The one surface: white, 1px border, card radius, no shadow. */
const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, asChild = false, interactive = false, padded = true, ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return (
      <Comp
        ref={ref}
        className={cn(
          "rounded-xl border bg-card text-card-foreground",
          padded && "p-5 sm:p-6",
          interactive && "hover-grow group hover:border-primary",
          className,
        )}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";

export { Card };
