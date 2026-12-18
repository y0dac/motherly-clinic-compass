import { Link } from "@tanstack/react-router";
import { usePreferences } from "@/components/Preferences";
import { Button, type ButtonProps } from "@/components/ui/button";
import { roleHome, useAuth } from "@/lib/auth";

/** The site's main action: booking for patients and visitors, "my page" for staff. */
export function BookingButton({
  className,
  size = "lg",
  short = false,
  onClick,
}: Pick<ButtonProps, "className" | "size"> & {
  onClick?: () => void;
  /** One-word label on phones, for the navbar. */
  short?: boolean;
}) {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  const book = short ? (
    <>
      <span className="sm:hidden">{t("احجزي")}</span>
      <span className="hidden sm:inline">{t("احجزي موعداً")}</span>
    </>
  ) : (
    t("احجزي موعداً")
  );
  return (
    <Button asChild size={size} className={className}>
      {session && role && role !== "patient" ? (
        <Link to={roleHome[role]} onClick={onClick}>
          {t("صفحتي")}
        </Link>
      ) : session ? (
        <Link to="/patient" search={{ view: "book" }} onClick={onClick}>
          {book}
        </Link>
      ) : (
        <Link to="/signup" search={{ next: "booking" }} onClick={onClick}>
          {book}
        </Link>
      )}
    </Button>
  );
}
