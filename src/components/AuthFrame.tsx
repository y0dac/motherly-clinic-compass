import type { ReactNode } from "react";
import { ZahraaFlower } from "@/components/art/ZahraaFlower";
import { SiteHeader } from "@/components/SiteHeader";

/** Sign-in, sign-up and reset: the form beside the flower. Text is already translated. */
export function AuthFrame({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="auth-frame flex min-h-screen flex-col">
      <SiteHeader />
      <main className="grid flex-1 lg:under-header lg:pt-0 lg:grid-cols-2">
        <div className="flex flex-col px-4 py-8 sm:px-8 lg:py-16">
          <div className="m-auto w-full max-w-lg">
            <ZahraaFlower className="mx-auto mb-6 max-w-36 lg:hidden" />
            <h1 className="type-title">{title}</h1>
            {subtitle && <p className="mt-3 text-lg text-muted-foreground">{subtitle}</p>}
            <div className="mt-8 space-y-5">{children}</div>
            {footer && <p className="mt-8 border-t pt-6 text-muted-foreground">{footer}</p>}
          </div>
        </div>
        <div className="hidden items-center justify-center texture-petals bg-panel p-12 lg:flex">
          <ZahraaFlower className="max-w-xl" />
        </div>
      </main>
    </div>
  );
}
