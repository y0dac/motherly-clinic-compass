import { useRef, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/components/Preferences";
import { Field, PasswordField, focusFirstInvalid } from "@/components/form-fields";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorKey } from "@/lib/auth";
import { validateEmail, validatePassword } from "@/lib/validation";

type FieldErrors = { email?: string | undefined; password?: string | undefined };

/** Form only; the surrounding card and heading belong to the page. */
export function SignInForm() {
  const { t } = usePreferences();
  const emailRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const errors: FieldErrors = {
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      requestAnimationFrame(() => focusFirstInvalid(form));
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    let signedIn = false;

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError(t(authErrorKey(signInError, "تعذر تسجيل الدخول.")));
        return;
      }
      // The page redirects once the session and role arrive; stay busy until then.
      signedIn = true;
    } catch (signInError) {
      setError(t(authErrorKey(signInError as Error, "تعذر تسجيل الدخول.")));
    } finally {
      if (!signedIn) setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    const email = emailRef.current?.value.trim() ?? "";
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldErrors((prev) => ({ ...prev, email: emailError }));
      emailRef.current?.focus();
      return;
    }
    setResetting(true);
    setError("");
    setNotice("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) {
        setError(t(authErrorKey(resetError, "تعذر إرسال رابط الاستعادة. حاول مرة أخرى لاحقاً.")));
        return;
      }
      // Same message whether or not the account exists.
      setNotice(t("إذا كان هذا البريد مسجلاً، ستصلك رسالة فيها رابط لاستعادة كلمة المرور."));
    } catch (resetError) {
      setError(
        t(authErrorKey(resetError as Error, "تعذر إرسال رابط الاستعادة. حاول مرة أخرى لاحقاً.")),
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-5">
        <Field
          label={t("البريد الإلكتروني")}
          error={fieldErrors.email}
          errorId="sign-in-email-error"
        >
          <Input
            ref={emailRef}
            id="sign-in-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? "sign-in-email-error" : undefined}
            onChange={() => clearFieldError("email")}
          />
        </Field>
        <Field
          label={t("كلمة المرور")}
          error={fieldErrors.password}
          errorId="sign-in-password-error"
        >
          <PasswordField
            name="password"
            autoComplete="current-password"
            required
            error={fieldErrors.password}
            errorId="sign-in-password-error"
            onChange={() => clearFieldError("password")}
          />
        </Field>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button type="submit" size="lg" loading={submitting}>
          {submitting ? t("جاري تسجيل الدخول...") : t("تسجيل الدخول")}
        </Button>
        <Button variant="link" onClick={() => void handleForgotPassword()} loading={resetting}>
          {resetting ? t("جاري إرسال رابط الاستعادة...") : t("نسيت كلمة المرور؟")}
        </Button>
      </div>
    </form>
  );
}
