import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { roleHome, useAuth, type AppRole } from "@/lib/auth";
import { parseNext } from "@/lib/next-path";

/**
 * Client-side gate for direct URL entry / refresh: the session lives in browser
 * storage, so beforeLoad cannot check it during SSR. True once the signed-in
 * person may see this page; anyone else is sent on.
 */
export function useRoleGate(requiredRole?: AppRole): boolean {
  const { session, role, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const view = useLocation({ select: (location) => (location.search as { view?: string }).view });

  // The page asked for, kept while the redirect below changes the location.
  const [next] = useState(() =>
    parseNext(pathname === "/patient" && view === "book" ? "booking" : pathname.slice(1)),
  );

  const required =
    requiredRole ?? (Object.keys(roleHome) as AppRole[]).find((r) => roleHome[r] === pathname);

  useEffect(() => {
    if (loading) return;
    if (!session) {
      void navigate({ to: "/login", search: { notice: "sign-in-required", next } });
    } else if (!role) {
      void navigate({ to: "/login", search: { notice: "role-pending" } });
    } else if (required && role !== "admin" && role !== required) {
      void navigate({ to: roleHome[role] });
    }
  }, [loading, session, role, required, next, navigate]);

  return !loading && !!session && !!role && (role === "admin" || !required || role === required);
}
