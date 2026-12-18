import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { usePreferences } from "@/components/Preferences";
import { SignUpForm, type CreatedAccount } from "@/components/SignUpForm";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { destinationFor, parseNext, type NextTarget } from "@/lib/next-path";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { next?: NextTarget | undefined } => ({
    next: parseNext(search["next"]),
  }),
  head: () => ({
    meta: [
      { title: "إنشاء حساب · زهراء" },
      { name: "description", content: "أنشئي حسابك لحجز موعد ومتابعة ملفك." },
    ],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const { t } = usePreferences();
  const { session, role, loading } = useAuth();
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const [created, setCreated] = useState<CreatedAccount | null>(null);
  const staffRequest = !!created && created.role !== "patient";

  // Patients go straight on. A staff request stays here so its message is read.
  useEffect(() => {
    if (!loading && session && role && !staffRequest) {
      void navigate({ ...destinationFor(role, next), replace: true });
    }
  }, [loading, session, role, next, staffRequest, navigate]);

  if (created) {
    return (
      <AuthFrame title={t("تم إنشاء الحساب")}>
        <Notice tone="success">
          {staffRequest
            ? t(
                "تم إنشاء الحساب وحفظ الدور المطلوب. لا تُفعّل صلاحيات الكادر إلا بعد إعداد وموافقة الأدمن.",
              )
            : created.signedIn
              ? t("تم إنشاء الحساب وتسجيل الدخول.")
              : t("تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده.")}
        </Notice>
        <Button asChild>
          {session && role ? (
            <Link {...destinationFor(role)}>{t("صفحتي")}</Link>
          ) : (
            <Link to="/login" search={{ next }}>
              {t("تسجيل الدخول")}
            </Link>
          )}
        </Button>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={t("إنشاء حساب")}
      subtitle={t("حساب واحد لحجز مواعيدك ومتابعة ملفك.")}
      footer={
        <>
          {t("لديك حساب بالفعل؟")}{" "}
          <Button asChild variant="link" className="h-auto text-base">
            <Link to="/login" search={{ next }}>
              {t("تسجيل الدخول")}
            </Link>
          </Button>
        </>
      }
    >
      <SignUpForm onCreated={setCreated} />
    </AuthFrame>
  );
}
