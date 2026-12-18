import * as Dialog from "@radix-ui/react-dialog";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { AccountMenu, rolePages } from "@/components/AccountMenu";
import { PetalMark } from "@/components/art/PetalMark";
import { BookingButton } from "@/components/BookingButton";
import { Brand } from "@/components/Brand";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { Button } from "@/components/ui/button";
import { roleHome, useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", label: "الرئيسية" },
  { to: "/library", label: "المكتبة التوعوية" },
] as const;

/** True while the reader is moving down the page, past the first screenful of header. */
function useHiddenOnScroll() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      // Ignore jitter and the rubber band at the top.
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

/**
 * Floating petal bar for the public pages. It is sticky and in the flow, so
 * nothing starts underneath it; pages whose color should reach the top edge
 * use the `under-header` utility.
 */
export function SiteHeader() {
  const { t } = usePreferences();
  const { session, loading } = useAuth();
  const pathname = useLocation({ select: (location) => location.pathname });
  const hidden = useHiddenOnScroll();
  const [menuOpen, setMenuOpen] = useState(false);
  const isCurrent = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <header
      className={cn(
        "pointer-events-none sticky top-0 z-40 h-(--header-height) px-3 pt-3 transition-transform duration-300 ease-out focus-within:translate-y-0 sm:px-4",
        hidden && !menuOpen && "-translate-y-full",
      )}
    >
      <div className="petal-corner pointer-events-auto mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 border bg-card pe-2 ps-3 sm:gap-3 sm:pe-2.5 sm:ps-5">
        <Brand />
        <nav className="hidden h-full md:flex" aria-label={t("التنقل الرئيسي")}>
          {links.map((link) => {
            const current = isCurrent(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "petal-host relative flex items-center whitespace-nowrap rounded-md px-5 pb-1 text-sm font-semibold transition-colors",
                  current ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(link.label)}
                <PetalMark open={current} className="absolute inset-x-0 bottom-2 mx-auto" />
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {!loading && !session && (
            <div className="hidden items-center md:flex">
              <PreferencesBar />
              <Button asChild variant="ghost" className="px-3">
                <Link to="/login">{t("تسجيل الدخول")}</Link>
              </Button>
            </div>
          )}
          <BookingButton short size="default" className="petal-corner-sm px-5" />
          <div className="hidden md:block">
            <AccountMenu />
          </div>
          <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} isCurrent={isCurrent} />
        </div>
      </div>
    </header>
  );
}

/** Phone menu: the bar grows into one large petal-cornered panel. */
function MobileMenu({
  open,
  onOpenChange,
  isCurrent,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isCurrent: (to: string) => boolean;
}) {
  const { t } = usePreferences();
  const { session, role, signOut } = useAuth();
  const navigate = useNavigate();
  const close = () => onOpenChange(false);
  const items: { to: string; label: string }[] = [
    ...links,
    ...(session && role
      ? role === "admin"
        ? rolePages.map((page) => ({ to: roleHome[page.role], label: page.label }))
        : [{ to: roleHome[role], label: "صفحتي" }]
      : [
          { to: "/login", label: "تسجيل الدخول" },
          { to: "/signup", label: "إنشاء حساب" },
        ]),
  ];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label={t("القائمة")}>
          <Menu />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-band/50 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          className="petal-corner fixed inset-x-3 top-3 z-50 max-h-[calc(100dvh-1.5rem)] overflow-y-auto border bg-card duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-4 motion-reduce:animate-none md:hidden"
        >
          <div className="flex h-16 items-center justify-between pe-2.5 ps-5">
            <Dialog.Title className="type-section">{t("القائمة")}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label={t("إغلاق")}>
                <X />
              </Button>
            </Dialog.Close>
          </div>
          <nav className="px-5" aria-label={t("التنقل الرئيسي")}>
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                aria-current={isCurrent(item.to) ? "page" : undefined}
                className="petal-host type-page flex items-center justify-between gap-4 border-t py-3.5"
              >
                {t(item.label)}
                <PetalMark open={isCurrent(item.to)} className="h-5 w-8" />
              </Link>
            ))}
          </nav>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t px-3 py-3">
            <PreferencesBar />
            {session && (
              <Button
                variant="ghost"
                onClick={() => {
                  close();
                  void signOut().then(() => navigate({ to: "/" }));
                }}
              >
                {t("تسجيل الخروج")}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
