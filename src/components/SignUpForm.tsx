import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/components/Preferences";
import { ChoiceRadio } from "@/components/ChoiceCard";
import { Field, PasswordField, focusFirstInvalid } from "@/components/form-fields";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorKey } from "@/lib/auth";
import {
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
  validatePhone,
  validateRequired,
} from "@/lib/validation";

type RequestedRole = "patient" | "doctor" | "nurse";

export type CreatedAccount = { role: RequestedRole; signedIn: boolean };

const roles: { value: RequestedRole; label: string }[] = [
  { value: "patient", label: "مريضة" },
  { value: "doctor", label: "طبيب" },
  { value: "nurse", label: "ممرض/ة" },
];

type FieldErrors = {
  fullName?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  password?: string | undefined;
  confirmPassword?: string | undefined;
};

/** Form only; the surrounding card and heading belong to the page. */
export function SignUpForm({ onCreated }: { onCreated: (account: CreatedAccount) => void }) {
  const { t } = usePreferences();
  const [role, setRole] = useState<RequestedRole>("patient");
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    const errors: FieldErrors = {
      fullName: validateRequired(fullName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      phone: validatePhone(phone) ?? undefined,
      password: validatePassword(password, { minLength: PASSWORD_MIN_LENGTH }) ?? undefined,
      confirmPassword: validatePasswordConfirmation(password, confirmPassword) ?? undefined,
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      requestAnimationFrame(() => focusFirstInvalid(form));
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName,
            phone: phone || null,
            requested_role: role,
          },
        },
      });

      if (signUpError) {
        console.error("[SignUp]", signUpError);
        setError(t(authErrorKey(signUpError, "تعذر إنشاء الحساب.")));
        return;
      }

      // data.session is set when email confirmation is disabled: the user
      // is already signed in, so don't tell them to check their email.
      onCreated({ role, signedIn: !!data.session });
    } catch (signupError) {
      setError(t(authErrorKey(signupError as Error, "تعذر إنشاء الحساب.")));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("الاسم الكامل")} error={fieldErrors.fullName} errorId="sign-up-name-error">
          <Input
            name="fullName"
            autoComplete="name"
            required
            aria-invalid={!!fieldErrors.fullName}
            aria-describedby={fieldErrors.fullName ? "sign-up-name-error" : undefined}
            onChange={() => clearFieldError("fullName")}
          />
        </Field>
        <Field
          label={t("البريد الإلكتروني")}
          error={fieldErrors.email}
          errorId="sign-up-email-error"
        >
          <Input
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? "sign-up-email-error" : undefined}
            onChange={() => clearFieldError("email")}
          />
        </Field>
        <Field
          label={t("كلمة المرور")}
          error={fieldErrors.password}
          errorId="sign-up-password-error"
          hint={t("6 أحرف على الأقل.")}
          hintId="sign-up-password-hint"
        >
          <PasswordField
            name="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN_LENGTH}
            required
            error={fieldErrors.password}
            errorId="sign-up-password-error"
            aria-describedby={fieldErrors.password ? undefined : "sign-up-password-hint"}
            onChange={() => clearFieldError("password")}
          />
        </Field>
        <Field
          label={t("تأكيد كلمة المرور")}
          error={fieldErrors.confirmPassword}
          errorId="sign-up-confirm-error"
        >
          <PasswordField
            name="confirmPassword"
            autoComplete="new-password"
            required
            error={fieldErrors.confirmPassword}
            errorId="sign-up-confirm-error"
            onChange={() => clearFieldError("confirmPassword")}
          />
        </Field>
        <Field
          label={t("رقم الهاتف (اختياري)")}
          error={fieldErrors.phone}
          errorId="sign-up-phone-error"
        >
          <Input
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            aria-invalid={!!fieldErrors.phone}
            aria-describedby={fieldErrors.phone ? "sign-up-phone-error" : undefined}
            onChange={() => clearFieldError("phone")}
          />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("نوع الحساب")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {roles.map((option) => (
            <ChoiceRadio
              key={option.value}
              name="role"
              value={option.value}
              checked={role === option.value}
              onChange={() => setRole(option.value)}
            >
              {t(option.label)}
            </ChoiceRadio>
          ))}
        </div>
      </fieldset>

      {role !== "patient" && (
        <Notice>
          {t(
            "اختيار الطبيب أو التمريض يحفظ طلبك مع بيانات التسجيل فقط؛ لا تُمنح صلاحيات الكادر قبل إعداد وموافقة الأدمن.",
          )}
        </Notice>
      )}

      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" size="lg" loading={submitting} className="justify-self-start">
        {submitting ? t("جاري إنشاء الحساب...") : t("إنشاء حساب")}
      </Button>
    </form>
  );
}
