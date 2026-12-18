import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { usePreferences } from "@/components/Preferences";
import { SignInForm } from "@/components/SignInForm";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { destinationFor, parseNext, type NextTarget } from "@/lib/next-path";

type LoginNotice = "sign-in-required" | "role-pending";
type LoginSearch = { notice?: LoginNotice | undefined; next?: NextTarget | undefined };

export const Route = createFileRoute("/login")({
  // notice is set by requireRole/Shell when a role page turns someone away.
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    notice:
      search["notice"] === "sign-in-required" || search["notice"] === "role-pending"
        ? search["notice"]
        : undefined,
    next: parseNext(search["next"]),
  }),
  head: () => ({
    meta: [{ title: "تسجيل الدخول · زهراء" }, { name: "robots", content: "noindex" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { t } = usePreferences();
  const { session, role, loading, signOut } = useAuth();
  const { notice, next } = Route.useSearch();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session && role) {
      void navigate({ ...destinationFor(role, next), replace: true });
    }
  }, [loading, session, role, next, navigate]);

  if (!loading && session && !role) {
    return (
      <AuthFrame title={t("حسابك قيد التفعيل")} subtitle={session.user.email ?? ""}>
        <Notice>{t("حسابك لا يملك صلاحية الوصول بعد. تواصل مع الأدمن لتفعيل دورك.")}</Notice>
        <Button variant="outline" onClick={() => void signOut()}>
          {t("تسجيل الخروج")}
        </Button>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={t("أهلاً بعودتك")}
      subtitle={t("أدخل بريدك وكلمة المرور للوصول إلى صفحتك.")}
      footer={
        <>
          {t("ليس لديك حساب؟")}{" "}
          <Button asChild variant="link" className="h-auto text-base">
            <Link to="/signup" search={{ next }}>
              {t("إنشاء حساب")}
            </Link>
          </Button>
        </>
      }
    >
      {notice === "sign-in-required" && (
        <Notice>{t("يرجى تسجيل الدخول أولاً للوصول إلى هذه الصفحة.")}</Notice>
      )}
      <SignInForm />
    </AuthFrame>
  );
}
