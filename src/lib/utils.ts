import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Petal corners replace a component's own radius, like any rounded-* class would.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { rounded: ["petal-corner", "petal-corner-sm"] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
