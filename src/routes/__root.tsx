import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { PreferencesProvider } from "../components/Preferences";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../lib/auth";
import { ZahraaFlower } from "../components/art/ZahraaFlower";
import { Button } from "../components/ui/button";

/**
 * 404/error screens render outside PreferencesProvider, so read the saved
 * language directly. Arabic is the default, matching PreferencesProvider.
 */
function useSavedLanguage(): "ar" | "en" {
  const [language, setLanguage] = useState<"ar" | "en">("ar");
  useEffect(() => {
    try {
      if (localStorage.getItem("clinic-language") === "en") setLanguage("en");
    } catch {
      // Storage unavailable: keep the Arabic default.
    }
  }, []);
  return language;
}

function NotFoundComponent() {
  const language = useSavedLanguage();
  const ar = language === "ar";
  return (
    <StatusScreen
      rtl={ar}
      title={ar ? "الصفحة غير موجودة" : "Page not found"}
      text={
        ar
          ? "الصفحة التي تبحث عنها غير موجودة أو تم نقلها."
          : "The page you're looking for doesn't exist or has been moved."
      }
    >
      <Button asChild>
        <Link to="/">{ar ? "العودة للرئيسية" : "Go home"}</Link>
      </Button>
    </StatusScreen>
  );
}

/** Shared layout of the 404 and error screens, with the flower at rest. */
function StatusScreen({
  rtl,
  title,
  text,
  children,
}: {
  rtl: boolean;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <main
      dir={rtl ? "rtl" : "ltr"}
      className="flex min-h-screen flex-col items-center justify-center px-4 py-10 text-center"
    >
      <ZahraaFlower className="max-w-56" />
      <h1 className="type-page mt-6">{title}</h1>
      <p className="mt-2 max-w-md text-muted-foreground">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const language = useSavedLanguage();
  const ar = language === "ar";
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <StatusScreen
      rtl={ar}
      title={ar ? "تعذر تحميل هذه الصفحة" : "This page didn't load"}
      text={
        ar
          ? "حدث خطأ من جهتنا. جرّب التحديث أو عد إلى الصفحة الرئيسية."
          : "Something went wrong on our end. You can try refreshing or head back home."
      }
    >
      <Button
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        {ar ? "حاول مرة أخرى" : "Try again"}
      </Button>
      <Button asChild variant="outline">
        <a href="/">{ar ? "العودة للرئيسية" : "Go home"}</a>
      </Button>
    </StatusScreen>
  );
}

/** Subtle top progress bar while a route transition is pending. */
function RouteProgress() {
  const pending = useRouterState({
    select: (state) => state.isLoading || state.status === "pending",
  });
  if (!pending) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading"
      className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-primary/20"
    >
      <div className="h-full w-1/3 animate-route-progress bg-primary" />
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route, / included, can still set its own head() as needed.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "زهراء · رعاية متكاملة لصحة المرأة" },
      {
        name: "description",
        content:
          "ZAHRAA · Women's Health & Gynecology. Appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { name: "author", content: "ZAHRAA" },
      { property: "og:title", content: "ZAHRAA · Women's Health & Gynecology" },
      {
        property: "og:description",
        content:
          "Women's health and gynecology care: appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=Manrope:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "shortcut icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <AuthProvider>
          <RouteProgress />
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <Toaster />
        </AuthProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}
