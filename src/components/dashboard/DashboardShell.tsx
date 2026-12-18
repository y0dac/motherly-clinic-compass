import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AccountMenu } from "@/components/AccountMenu";
import { Brand } from "@/components/Brand";
import { roleViews, type DashboardView } from "@/components/dashboard/views";
import { usePreferences } from "@/components/Preferences";
import { roleHome, type AppRole } from "@/lib/auth";
import { useRoleGate } from "@/lib/use-role-gate";
import { cn } from "@/lib/utils";

/**
 * Frame for the signed-in pages: a slim petal rail beside the content, and a
 * bar at the bottom of the screen on phones. Sections live in `?view=`; the
 * first one is the default and stays out of the URL.
 */
export function DashboardShell({
  role,
  view,
  hide,
  gate = role,
  children,
}: {
  /** Whose sections the rail shows. */
  role: AppRole;
  /** The open section; none on a page that is not one of them. */
  view?: string;
  /** A section this person cannot use. */
  hide?: string | undefined;
  /** Who may open the page, when that differs from `role`. */
  gate?: AppRole;
  children: ReactNode;
}) {
  const { t } = usePreferences();
  const allowed = useRoleGate(gate);

  const views = (roleViews[role] as readonly DashboardView[]).filter((v) => v.id !== hide);

  const links = (place: "rail" | "bar") =>
    views.map(({ id, label, icon: TabPicture }, i) => {
      const current = id === view;
      return (
        <Link
          key={id}
          to={roleHome[role]}
          // Each role page validates its own `view`.
          search={(i === 0 ? {} : { view: id }) as never}
          aria-current={current ? "page" : undefined}
          className={cn(
            "flex flex-col items-center justify-center text-center font-semibold transition-colors",
            place === "rail"
              ? "petal-corner min-h-24 gap-2 px-1 py-3 text-sm"
              : "min-h-18 gap-1 rounded-md pb-2 pt-1.5 text-xs",
            current ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            place === "rail" && (current ? "bg-panel" : "hover:bg-muted"),
          )}
        >
          <span
            className={cn(
              "grid place-items-center",
              place === "bar" && "petal-corner-sm h-9 w-14",
              place === "bar" && current && "bg-panel",
            )}
          >
            <TabPicture className={place === "rail" ? "size-9" : "size-7"} />
          </span>
          {t(label)}
        </Link>
      );
    });

  return (
    <div className="mx-auto min-h-screen max-w-7xl lg:grid lg:grid-cols-[8.5rem_minmax(0,1fr)] lg:gap-10 lg:px-4">
      <header className="sticky top-4 hidden h-[calc(100svh-2rem)] flex-col items-center overflow-y-auto border bg-card py-4 petal-corner lg:flex">
        <Link to="/" aria-label={`${t("زهراء")} · ${t("الرئيسية")}`} className="rounded-md">
          <img
            src="/logo-icon.svg"
            alt=""
            width={48}
            height={48}
            className="size-12 rounded-md border object-contain"
          />
        </Link>
        <nav aria-label={t("أقسام الصفحة")} className="my-auto grid w-full gap-1.5 px-2.5 py-4">
          {links("rail")}
        </nav>
        <AccountMenu />
      </header>

      <div className="flex items-center justify-between px-4 pt-3 lg:hidden">
        <Brand />
        <AccountMenu />
      </div>

      <main className="w-full min-w-0 px-4 pb-36 pt-6 lg:px-0 lg:pb-20 lg:pt-10">
        {allowed ? (
          children
        ) : (
          <p className="text-muted-foreground">{t("جاري التحقق من الجلسة...")}</p>
        )}
      </main>

      <nav
        aria-label={t("أقسام الصفحة")}
        className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {links("bar")}
      </nav>
    </div>
  );
}

/** The one thing that matters in a section: a large statement and its action. */
export function Focus({
  eyebrow,
  title,
  children,
  action,
  art,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  art?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "texture-petals petal-corner grid items-center gap-x-10 gap-y-6 bg-panel p-6 sm:p-10",
        art && "sm:grid-cols-[1.5fr_1fr]",
      )}
    >
      <div>
        {eyebrow && <p className="mb-2 text-lg font-semibold">{eyebrow}</p>}
        <h1 className="type-title">{title}</h1>
        {children && <div className="mt-3 max-w-prose text-lg">{children}</div>}
        {action && <div className="mt-7 flex flex-wrap gap-3">{action}</div>}
      </div>
      {art && (
        <div className="order-first mx-auto w-full max-w-52 sm:order-none sm:max-w-72">{art}</div>
      )}
    </section>
  );
}

/** A quiet titled block below the focus. */
export function Section({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const { t } = usePreferences();
  return (
    <section className={cn("mt-12", className)}>
      <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h2 className="type-section">{t(title)}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Label and value rows split by hairlines. Values are already translated. */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  const { t } = usePreferences();
  return (
    <dl className="grid gap-x-10 text-sm sm:grid-cols-2">
      {items.map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-6 border-b py-3">
          <dt className="shrink-0 text-muted-foreground">{t(label)}</dt>
          <dd className="min-w-0 text-end font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
