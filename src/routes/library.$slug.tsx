import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { LibraryDisclaimer } from "@/components/ArticleCard";
import { BookingButton } from "@/components/BookingButton";
import { BrandFooter } from "@/components/Brand";
import { ChoiceCard } from "@/components/ChoiceCard";
import { ArticleFeature, ArticleMeta, TopicArt } from "@/components/library/ArticleParts";
import { usePreferences } from "@/components/Preferences";
import { SiteHeader } from "@/components/SiteHeader";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { articleBySlug, nextArticle } from "@/data/articles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/library/$slug")({
  loader: ({ params }) => {
    const article = articleBySlug(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.article.title.ar} · المكتبة التوعوية`
          : "المكتبة التوعوية",
      },
      {
        name: "description",
        content: loaderData?.article.summary.ar ?? "مقالات توعوية في صحة المرأة.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArticlePage,
});

const sizes = [
  { value: "small", label: "نص أصغر", sample: "text-sm", body: "text-base" },
  { value: "medium", label: "نص متوسط", sample: "text-base", body: "text-lg" },
  { value: "large", label: "نص أكبر", sample: "text-xl", body: "text-2xl" },
] as const;
type Size = (typeof sizes)[number]["value"];
const SIZE_KEY = "clinic-reading-size";

/** Reading size, remembered on this device. */
function useReadingSize() {
  const [size, setSize] = useState<Size>("medium");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIZE_KEY);
      const known = sizes.find((s) => s.value === saved);
      if (known) setSize(known.value);
    } catch {
      // Storage unavailable: keep the default size.
    }
  }, []);
  function choose(next: Size) {
    setSize(next);
    try {
      localStorage.setItem(SIZE_KEY, next);
    } catch {
      // Storage unavailable: the choice lasts for this visit.
    }
  }
  return [size, choose] as const;
}

function ArticlePage() {
  const { article } = Route.useLoaderData();
  const { language, t } = usePreferences();
  const [size, setSize] = useReadingSize();
  const next = nextArticle(article);
  const bodySize = sizes.find((s) => s.value === size)?.body;
  const published = article.publishedAt
    ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
        dateStyle: "medium",
      }).format(new Date(article.publishedAt))
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <article>
          <header className="texture-petals under-header bg-panel">
            <div className="mx-auto grid max-w-6xl items-end gap-x-12 gap-y-4 px-4 pt-8 sm:grid-cols-[1.6fr_1fr] sm:pt-12">
              <div className="pb-8 sm:pb-14">
                <Button asChild variant="ghost" className="-ms-3 px-3">
                  <Link to="/library">
                    <ArrowLeft className="rtl:rotate-180" aria-hidden />
                    {t("عودة إلى المكتبة")}
                  </Link>
                </Button>
                <h1 className="type-title mb-4 mt-4">{article.title[language]}</h1>
                <ArticleMeta article={article} />
              </div>
              <TopicArt
                topic={article.category}
                className="mx-auto max-w-44 sm:order-none sm:max-w-xs sm:pb-10 max-sm:order-first"
              />
            </div>
          </header>

          <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
            <p className="text-xl font-semibold leading-relaxed">{article.summary[language]}</p>
            <div
              role="group"
              aria-label={t("حجم النص")}
              className="mt-8 flex items-center gap-2 border-y py-3"
            >
              <span className="me-auto text-sm text-muted-foreground">{t("حجم النص")}</span>
              {sizes.map((s) => (
                <ChoiceCard
                  key={s.value}
                  compact
                  selected={size === s.value}
                  onClick={() => setSize(s.value)}
                  aria-label={t(s.label)}
                  className={cn(
                    "grid w-12 place-items-center px-0 font-bold sm:min-h-11",
                    s.sample,
                  )}
                >
                  {language === "ar" ? "ع" : "A"}
                </ChoiceCard>
              ))}
            </div>

            {article.status === "sample" && (
              <Notice className="mt-8">
                {t("هذا مقال تجريبي لعرض الشكل فقط، ويُستبدل بمقال مُراجَع قبل الإطلاق.")}
              </Notice>
            )}

            <div className={cn("mt-8 space-y-[1em] leading-loose", bodySize)}>
              {article.body[language].map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-12 space-y-1 border-t pt-6 text-sm text-muted-foreground">
              <p>
                {t("المصدر")}: {article.source[language]}
              </p>
              <p>
                {t("مراجعة الطبيب")}: {article.reviewer ?? t("قيد التحديد")}
              </p>
              {published && (
                <p>
                  {t("تاريخ النشر")}: {published}
                </p>
              )}
            </div>
            <div className="mt-6">
              <LibraryDisclaimer />
            </div>
          </div>
        </article>

        <section className="border-y bg-card">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-12">
            <div>
              <h2 className="type-page">{t("هل تحتاجين إلى كشف أو متابعة؟")}</h2>
              <p className="mt-1 text-muted-foreground">
                {t("احجزي موعداً مع أحد أطباء القسم لمناقشة حالتك.")}
              </p>
            </div>
            <BookingButton />
          </div>
        </section>

        {next && (
          <div className="mx-auto max-w-6xl px-4 py-16">
            <ArticleFeature article={next} label={t("المقال التالي")} />
          </div>
        )}
      </main>
      <BrandFooter />
    </div>
  );
}
