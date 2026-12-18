import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const choiceClass = (selected: boolean, compact: boolean) =>
  cn(
    "hover-grow rounded-md border text-start text-sm",
    compact ? "min-h-11 whitespace-nowrap px-4 sm:min-h-9" : "p-4",
    selected
      ? "border-primary bg-secondary text-secondary-foreground ring-1 ring-inset ring-primary"
      : "border-input bg-card text-foreground hover:bg-muted",
  );

/** One option in a set: a doctor, a service, a time, a filter. */
export function ChoiceCard({
  selected,
  compact = false,
  className,
  ...props
}: ComponentProps<"button"> & { selected: boolean; compact?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        choiceClass(selected, compact),
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/** Same look for a real radio input inside a form. */
export function ChoiceRadio({
  children,
  checked,
  ...props
}: Omit<ComponentProps<"input">, "type" | "className"> & {
  checked: boolean;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        choiceClass(checked, true),
        "flex cursor-pointer items-center gap-2 sm:min-h-11",
      )}
    >
      <input type="radio" checked={checked} className="accent-primary" {...props} />
      {children}
    </label>
  );
}
