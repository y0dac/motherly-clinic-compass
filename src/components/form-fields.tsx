import { forwardRef, useState, type ComponentProps, type ReactNode } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { usePreferences } from "@/components/Preferences";
import { Input, controlClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Label, control, then the error or the hint. `label` is already translated. */
export function Field({
  label,
  errorId,
  error,
  hint,
  hintId,
  className,
  children,
}: {
  label: string;
  errorId?: string;
  /** Dictionary key for the inline error, if any. */
  error?: string | undefined;
  hint?: string;
  hintId?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("grid content-start gap-1.5 text-sm font-semibold", className)}>
      {label}
      {children}
      {error && errorId ? (
        <FieldError id={errorId} message={error} />
      ) : hint ? (
        <span id={hintId} className="font-normal text-muted-foreground">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

/** Inline validation message; `id` is referenced by the input's aria-describedby. */
export function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  const { t } = usePreferences();
  if (!message) return null;
  return (
    <span id={id} role="alert" className="block text-sm font-normal text-destructive">
      {t(message)}
    </span>
  );
}

/** Native select: best on phones and safe in RTL. `className` sizes the wrapper. */
export const NativeSelect = forwardRef<HTMLSelectElement, ComponentProps<"select">>(
  ({ className, ...props }, ref) => (
    <span className={cn("relative block", className)}>
      <select ref={ref} className={cn(controlClass, "h-11 appearance-none pe-10")} {...props} />
      <ChevronDown
        className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-muted-foreground"
        aria-hidden
      />
    </span>
  ),
);
NativeSelect.displayName = "NativeSelect";

/** Native checkbox in the brand color. Wrap it in a label for a full-size target. */
export function Checkbox(props: Omit<ComponentProps<"input">, "type" | "className">) {
  return <input type="checkbox" className="size-5 shrink-0 accent-primary" {...props} />;
}

type PasswordFieldProps = Omit<ComponentProps<"input">, "type"> & {
  /** Dictionary key for the inline error, if any. */
  error?: string | undefined;
  errorId: string;
};

/** Password input with a show/hide toggle. */
export function PasswordField({ error, errorId, className, ...props }: PasswordFieldProps) {
  const { t } = usePreferences();
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        data-secret=""
        aria-invalid={!!error}
        aria-describedby={error ? errorId : props["aria-describedby"]}
        className={cn("pe-11", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t("إخفاء كلمة المرور") : t("إظهار كلمة المرور")}
        aria-pressed={visible}
        className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}

/** Move focus to the first field with an inline error after a failed submit. */
export function focusFirstInvalid(form: HTMLFormElement) {
  form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
