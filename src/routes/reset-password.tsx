import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/components/Preferences";
import { AuthFrame } from "@/components/AuthFrame";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, PasswordField, focusFirstInvalid } from "@/components/form-fields";
import { authErrorKey } from "@/lib/auth";
import {
  PASSWORD_MIN_LENGTH,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/validation";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "تعيين كلمة مرور جديدة · زهراء" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

type FieldErrors = { password?: string | undefined; confirmPassword?: string | undefined };

function ResetPasswordPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  // null = still checking for the recovery session from the email link.
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) setHasSession(!!data.session);
      })
      .catch(() => {
        if (!cancelled) setHasSession(false);
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setHasSession(true);
    });
    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    const errors: FieldErrors = {
      password: validatePassword(password, { minLength: PASSWORD_MIN_LENGTH }) ?? undefined,
      confirmPassword: validatePasswordConfirmation(password, confirmPassword) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.password || errors.confirmPassword) {
      requestAnimationFrame(() => focusFirstInvalid(form));
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(t(authErrorKey(updateError, "تعذر تغيير كلمة المرور.")));
        return;
      }
      setDone(true);
      await supabase.auth.signOut();
      setTimeout(() => void navigate({ to: "/login" }), 1500);
    } catch (updateError) {
      setError(t(authErrorKey(updateError as Error, "تعذر تغيير كلمة المرور.")));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame title={t("تعيين كلمة مرور جديدة")}>
      {done ? (
        <Notice tone="success">{t("تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول.")}</Notice>
      ) : hasSession === null ? (
        <p className="text-muted-foreground">{t("جاري التحقق من الجلسة...")}</p>
      ) : !hasSession ? (
        <div className="grid justify-items-start gap-5">
          <Notice tone="error" className="w-full">
            {t("رابط الاستعادة غير صالح أو منتهي. اطلب رابطاً جديداً من صفحة تسجيل الدخول.")}
          </Notice>
          <Button asChild>
            <Link to="/login">{t("تسجيل الدخول")}</Link>
          </Button>
        </div>
      ) : (
        <form className="grid gap-5" onSubmit={handleSubmit} noValidate>
          <Field
            label={t("كلمة المرور الجديدة")}
            error={fieldErrors.password}
            errorId="reset-password-error"
            hint={t("6 أحرف على الأقل.")}
            hintId="reset-password-hint"
          >
            <PasswordField
              name="password"
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
              error={fieldErrors.password}
              errorId="reset-password-error"
              aria-describedby={fieldErrors.password ? undefined : "reset-password-hint"}
              onChange={() => setFieldErrors((prev) => ({ ...prev, password: undefined }))}
            />
          </Field>
          <Field
            label={t("تأكيد كلمة المرور")}
            error={fieldErrors.confirmPassword}
            errorId="reset-confirm-error"
          >
            <PasswordField
              name="confirmPassword"
              autoComplete="new-password"
              required
              error={fieldErrors.confirmPassword}
              errorId="reset-confirm-error"
              onChange={() => setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }))}
            />
          </Field>

          {error && <Notice tone="error">{error}</Notice>}

          <Button type="submit" loading={submitting} className="justify-self-start">
            {submitting ? t("جاري الحفظ...") : t("حفظ كلمة المرور")}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}
