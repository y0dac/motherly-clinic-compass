import * as React from "react";

import { cn } from "@/lib/utils";

/** Shared look of every text control. 16px on phones stops iOS zooming in. */
export const controlClass =
  "w-full rounded-md border border-input bg-card px-3 text-base font-normal text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive sm:text-sm";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(controlClass, "h-11", className)} {...props} />
  ),
);
Input.displayName = "Input";

export { Input };
