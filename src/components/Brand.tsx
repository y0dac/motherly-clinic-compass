import { Link } from "@tanstack/react-router";
import { usePreferences } from "@/components/Preferences";
import { roleHome, useAuth } from "@/lib/auth";

/** Zahraa brand lockup: flower icon + wordmark + tagline. */
export function Brand() {
  const { t } = usePreferences();
  return (
    <Link
      to="/"
      className="flex min-w-0 items-center gap-2.5 rounded-md sm:gap-3"
      aria-label={`${t("زهراء")} · ${t("الرئيسية")}`}
    >
      <img
        src="/logo-icon.svg"
        alt=""
        width={44}
        height={44}
        decoding="async"
        className="size-11 shrink-0 rounded-md border object-contain"
      />
      <span className="whitespace-nowrap leading-tight">
        <span className="block text-lg font-extrabold">{t("زهراء")}</span>
        <span className="hidden text-xs text-muted-foreground sm:block">
          {t("رعاية متكاملة لصحة المرأة")}
        </span>
      </span>
    </Link>
  );
}

export function BrandFooter() {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  const linkClass = "rounded-md py-1.5 transition-colors hover:text-primary";
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-8 px-4 py-10 text-sm sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="text-lg font-extrabold">زهراء · ZAHRAA</p>
          <p className="mt-1 text-muted-foreground">{t("رعاية متكاملة لصحة المرأة")}</p>
        </div>
        <nav aria-labelledby="footer-site" className="flex flex-col items-start">
          <p id="footer-site" className="mb-1 font-bold">
            {t("الموقع")}
          </p>
          <Link to="/" className={linkClass}>
            {t("الرئيسية")}
          </Link>
          <Link to="/library" className={linkClass}>
            {t("المكتبة التوعوية")}
          </Link>
        </nav>
        <nav aria-labelledby="footer-account" className="flex flex-col items-start">
          <p id="footer-account" className="mb-1 font-bold">
            {t("حسابك")}
          </p>
          {session && role ? (
            <Link to={roleHome[role]} className={linkClass}>
              {t("صفحتي")}
            </Link>
          ) : (
            <>
              <Link to="/signup" className={linkClass}>
                {t("إنشاء حساب")}
              </Link>
              <Link to="/login" className={linkClass}>
                {t("تسجيل الدخول")}
              </Link>
              <Link to="/login" className={linkClass}>
                {t("دخول الكادر الطبي")}
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
