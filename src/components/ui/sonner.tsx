import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";
import { usePreferences } from "@/components/Preferences";

/** Flat toasts in the site's own colors. At the top, clear of the phone's bottom bar. */
export function Toaster() {
  const { language, theme } = usePreferences();
  return (
    <Sonner
      position="top-center"
      theme={theme}
      dir={language === "ar" ? "rtl" : "ltr"}
      duration={6000}
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-border": "var(--input)",
          "--normal-text": "var(--foreground)",
          "--border-radius": "0.75rem",
          fontFamily: "inherit",
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "shadow-none! text-base! gap-3!",
          actionButton:
            "h-9! rounded-md! bg-primary! px-4! text-sm! font-semibold! text-primary-foreground!",
        },
      }}
    />
  );
}
