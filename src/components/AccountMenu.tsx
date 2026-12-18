import { Link, useNavigate } from "@tanstack/react-router";
import { Languages, LogOut, Moon, Sun } from "lucide-react";
import { usePreferences } from "@/components/Preferences";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { roleHome, useAuth, type AppRole } from "@/lib/auth";

export const rolePages: { role: AppRole; label: string }[] = [
  { role: "admin", label: "الأدمن" },
  { role: "doctor", label: "الدكتور" },
  { role: "nurse", label: "التمريض" },
  { role: "patient", label: "المريضة" },
];

/** Signed-in menu: who you are, your pages, language, theme and sign out. */
export function AccountMenu({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const { language, theme, setLanguage, setTheme, t } = usePreferences();
  const { session, role, signOut } = useAuth();
  const navigate = useNavigate();
  if (!session) return null;

  const name =
    (session.user.user_metadata?.["full_name"] as string | undefined) ?? session.user.email ?? "";
  const pages = role === "admin" ? rolePages : rolePages.filter((page) => page.role === role);
  const nextTheme = theme === "light" ? "dark" : "light";
  const nextLanguage = language === "ar" ? "en" : "ar";

  return (
    <DropdownMenu
      dir={language === "ar" ? "rtl" : "ltr"}
      modal={false}
      {...(onOpenChange ? { onOpenChange } : {})}
    >
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon" className="petal-corner-sm" aria-label={t("حسابك")}>
          <span aria-hidden className="text-base font-bold">
            {t(name).trim().charAt(0).toUpperCase()}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={12} className="petal-corner w-64 p-2 pt-3">
        <div className="px-3 pb-2 pt-2">
          <p className="truncate font-bold">{t(name)}</p>
          <p className="truncate text-sm text-muted-foreground">
            <bdi>{session.user.email}</bdi>
          </p>
        </div>
        <DropdownMenuSeparator />
        {pages.map((page) => (
          <DropdownMenuItem key={page.role} asChild>
            <Link to={roleHome[page.role]}>{t(role === "admin" ? page.label : "صفحتي")}</Link>
          </DropdownMenuItem>
        ))}
        {(role === "admin" || role === "doctor") && (
          <DropdownMenuItem asChild>
            <Link to="/library-admin">{t("إدارة المقالات")}</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link to="/library">{t("المكتبة التوعوية")}</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem lang={nextLanguage} onSelect={() => setLanguage(nextLanguage)}>
          <Languages />
          {nextLanguage === "ar" ? "العربية" : "English"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme(nextTheme)}>
          {nextTheme === "dark" ? <Moon /> : <Sun />}
          {t(nextTheme === "dark" ? "الوضع الداكن" : "الوضع الفاتح")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut().then(() => navigate({ to: "/" }))}>
          <LogOut className="rtl:-scale-x-100" />
          {t("تسجيل الخروج")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
