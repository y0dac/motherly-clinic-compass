import type { AppRole } from "@/lib/auth";

/**
 * Where to go after signing in. `next` is a name from a fixed list, never a
 * URL, so a crafted link cannot send someone to another site.
 */
export const nextTargets = ["booking", "library-admin"] as const;
export type NextTarget = (typeof nextTargets)[number];

export function parseNext(value: unknown): NextTarget | undefined {
  return nextTargets.find((target) => target === value);
}

/** The requested page when this role may open it, otherwise the role's own page. */
export function destinationFor(role: AppRole, next?: NextTarget) {
  if (next === "booking" && role === "patient")
    return { to: "/patient", search: { view: "book" } } as const;
  if (next === "library-admin" && (role === "doctor" || role === "admin"))
    return { to: "/library-admin" } as const;
  return { to: `/${role}` } as const;
}
