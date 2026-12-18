import { createFileRoute, Link, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { doctors } from "@/data/clinic";
import { articleCategories, articles } from "@/data/articles";
import { ArticleCard } from "@/components/ArticleCard";
import {
  BirthArt,
  CalendarArt,
  ConfirmArt,
  ConsultArt,
  FileArt,
  ScanArt,
  StayArt,
} from "@/components/art/scenes";
import { ZahraaLettering } from "@/components/art/ZahraaLettering";
import { ZahraaFlower } from "@/components/art/ZahraaFlower";
import { BookingButton } from "@/components/BookingButton";
import { BrandFooter } from "@/components/Brand";
import { Journey } from "@/components/landing/Journey";
import { useLandingMotion } from "@/components/landing/useLandingMotion";
import { usePreferences } from "@/components/Preferences";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

type LegacyNotice = "sign-in-required" | "role-pending";

export const Route = createFileRoute("/")({
  // Sign-in used to live here: keep old /?notice= links working.
  validateSearch: (search: Record<string, unknown>): { notice?: LegacyNotice | undefined } => ({
    notice:
      search["notice"] === "sign-in-required" || search["notice"] === "role-pending"
        ? search["notice"]
        : undefined,
  }),
  beforeLoad: ({ search }) => {
    if (search.notice) throw redirect({ to: "/login", search: { notice: search.notice } });
  },
  head: () => ({
    meta: [
      { title: "زهراء · رعاية متكاملة لصحة المرأة" },
      {
        name: "description",
        content:
          "ZAHRAA · Women's Health & Gynecology. Appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:title", content: "ZAHRAA · Women's Health & Gynecology" },
      {
        property: "og:description",
        content:
          "Women's health and gynecology care: appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:image", content: "https://motherly-clinic-compass.vercel.app/logo.svg" },
      { property: "og:url", content: "https://motherly-clinic-compass.vercel.app" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://motherly-clinic-compass.vercel.app/logo.svg" },
      { name: "twitter:title", content: "ZAHRAA · Women's Health & Gynecology" },
      {
        name: "twitter:description",
        content:
          "Women's health and gynecology care: appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:site_name", content: "ZAHRAA" },
      { property: "og:locale", content: "en_US" },
    ],
  }),
  component: Index,
});

// Labels are Arabic dictionary keys for t(); English comes from Preferences.tsx.
const serviceGroups = [
  { title: "الكشف والاستشارة", art: ConsultArt, services: ["كشف عادي", "كشف استشاري"] },
  {
    title: "السونار والتحاليل",
    art: ScanArt,
    services: ["سونار 2D", "سونار 4D", "تحاليل متابعة حمل"],
  },
  {
    title: "الولادة والعمليات",
    art: BirthArt,
    services: ["ولادة طبيعية", "ولادة قيصرية", "منظار رحمي"],
  },
  { title: "الإقامة والمولود", art: StayArt, services: ["إقامة يوم بالقسم", "حضانة يوم"] },
] as const;

const bookingSteps = [
  {
    title: "أنشئي ملفك",
    art: FileArt,
    text: "بياناتك الأساسية مرة واحدة، ليعرف الطبيب حالتك قبل الزيارة.",
  },
  {
    title: "اختاري الطبيب والوقت",
    art: CalendarArt,
    text: "ترين المواعيد المتاحة فعلاً خلال الأيام الأربعة عشر القادمة.",
  },
  {
    title: "أكّدي الحجز",
    art: ConfirmArt,
    text: "يظهر موعدك في صفحتك فوراً مع اسم الطبيب.",
  },
] as const;

function Index() {
  const { language, t } = usePreferences();
  const { session } = useAuth();
  const navigate = useNavigate();
  const hash = useLocation({ select: (location) => location.hash });
  const root = useRef<HTMLElement>(null);
  useLandingMotion(root);

  // Old /#sign-in and /#sign-up links.
  useEffect(() => {
    if (hash === "sign-in") void navigate({ to: "/login", replace: true });
    if (hash === "sign-up") void navigate({ to: "/signup", replace: true });
  }, [hash, navigate]);

  const featured = articles[0];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main ref={root} className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-x-8 gap-y-10 px-4 py-12 lg:min-h-[calc(100svh-var(--header-height))] lg:grid-cols-[1fr_1.15fr] lg:py-8">
          <div className="relative z-10">
            {language === "ar" ? (
              <h1>
                <span className="sr-only">زهراء</span>
                <ZahraaLettering className="max-w-72 sm:max-w-md lg:max-w-lg" />
              </h1>
            ) : (
              <h1 className="type-display">Zahraa</h1>
            )}
            <p className="mt-8 max-w-md text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">
              {t("رعاية تكبر معك، من أول سؤال إلى ما بعد الولادة.")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <BookingButton />
              <Button asChild size="lg" variant="outline">
                <Link to="/library">{t("تصفحي المكتبة")}</Link>
              </Button>
            </div>
          </div>
          <ZahraaFlower animate className="mx-auto max-w-md lg:max-w-none lg:scale-110" />
        </section>

        <Journey />

        <section className="mx-auto max-w-6xl px-4 py-20 lg:py-28">
          <h2 className="type-title max-w-2xl">{t("خدماتنا حسب ما تحتاجين")}</h2>
          <div className="mt-12">
            {serviceGroups.map(({ title, art: Art, services }) => (
              <div
                key={title}
                data-scene
                className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-5 border-t min-[360px]:grid-cols-[6.5rem_minmax(0,1fr)] min-[360px]:gap-x-6 py-8 sm:grid-cols-[13rem_1fr] sm:gap-x-12 sm:py-10 lg:grid-cols-[16rem_1fr_1fr]"
              >
                <Art className="row-span-2 lg:row-span-1" />
                <h3 className="type-heading self-end lg:self-center">{t(title)}</h3>
                <ul className="mt-2 space-y-1 self-start text-lg sm:space-y-2 lg:mt-0 lg:self-center">
                  {services.map((s) => (
                    <li key={s}>{t(s)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t bg-card">
          <div className="mx-auto max-w-6xl px-4 py-20 lg:py-28">
            <h2 className="type-title">{t("تعرّفي على أطبائك")}</h2>
            <ul className="mt-8">
              {doctors.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t py-7"
                >
                  <span className="type-heading">{t(d.name)}</span>
                  <span className="text-lg text-muted-foreground">{t(d.specialty)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t">
          <div className="mx-auto max-w-6xl px-4 py-20 lg:py-28">
            <h2 className="type-title">{t("احجزي في ثلاث خطوات")}</h2>
            <div className="relative mt-14">
              {/* One stem runs behind the three pictures. */}
              <svg
                viewBox="0 0 1000 120"
                preserveAspectRatio="none"
                className="absolute inset-x-0 top-12 hidden h-28 w-full rtl:-scale-x-100 lg:block"
                aria-hidden
              >
                <path
                  data-draw
                  d="M60 70C180 -20 280 140 500 60C700 -10 780 130 860 80"
                  pathLength="1"
                  strokeDasharray="1"
                  vectorEffect="non-scaling-stroke"
                  className="fill-none stroke-petal-ink"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
              <ol className="relative grid gap-12 lg:grid-cols-3 lg:gap-16">
                {bookingSteps.map(({ title, art: Art, text }) => (
                  <li key={title} className="grid grid-cols-[7rem_1fr] gap-x-6 lg:block">
                    <Art className="lg:max-w-52" />
                    <div className="lg:mt-6">
                      <h3 className="type-heading">{t(title)}</h3>
                      <p className="mt-2 text-muted-foreground">{t(text)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <BookingButton className="mt-12" />
          </div>
        </section>

        {featured && (
          <section className="border-t bg-card">
            <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-4 py-20 lg:grid-cols-2 lg:py-28">
              <div>
                <h2 className="type-title">{t("اقرئي قبل زيارتك")}</h2>
                <ul className="mt-8">
                  {articleCategories.map((c) => (
                    <li key={c.value} className="border-t">
                      <Link
                        to="/library"
                        search={{ topic: c.value }}
                        className="type-section flex items-center justify-between gap-4 rounded-md py-5 transition-colors hover:text-primary"
                      >
                        {c.label[language]}
                        <ArrowRight className="size-5 shrink-0 rtl:rotate-180" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="lg:self-end">
                <ArticleCard article={featured} />
              </div>
            </div>
          </section>
        )}

        <section className="overflow-hidden bg-band text-band-foreground">
          <div className="mx-auto grid max-w-6xl items-end gap-x-8 gap-y-12 px-4 pt-20 lg:grid-cols-[1.2fr_1fr]">
            <div className="lg:pb-24">
              <h2 className="type-title">{t("موعدك القادم يبدأ من هنا.")}</h2>
              <div className="mt-8 flex flex-wrap gap-3">
                <BookingButton />
                {!session && (
                  <Button asChild size="lg" variant="outline">
                    <Link to="/login" search={{ next: "booking" }}>
                      {t("لديّ حساب")}
                    </Link>
                  </Button>
                )}
              </div>
            </div>
            {/* Cropped by the band edge on purpose, so it seems to grow from it. */}
            <div data-closing-flower className="-mb-[22%] lg:-mb-[26%]">
              <ZahraaFlower className="mx-auto max-w-md" />
            </div>
          </div>
        </section>
      </main>
      <BrandFooter />
    </div>
  );
}
