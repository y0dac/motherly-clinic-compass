import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { LibraryDisclaimer } from "@/components/ArticleCard";
import { PetalMark } from "@/components/art/PetalMark";
import { BrandFooter } from "@/components/Brand";
import { ArticleFeature, ArticleRow, TopicArt } from "@/components/library/ArticleParts";
import { usePreferences } from "@/components/Preferences";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { articleCategories, articles, searchArticles, type ArticleCategory } from "@/data/articles";
import { cn } from "@/lib/utils";

type LibrarySearch = { q?: string | undefined; topic?: ArticleCategory | undefined };

export const Route = createFileRoute("/library/")({
  validateSearch: (search: Record<string, unknown>): LibrarySearch => ({
    // The router parses ?q=12 as a number.
    q:
      typeof search["q"] === "string" || typeof search["q"] === "number"
        ? String(search["q"]) || undefined
        : undefined,
    topic: articleCategories.find((c) => c.value === search["topic"])?.value,
  }),
  head: () => ({
    meta: [
      { title: "المكتبة التوعوية · زهراء" },
      {
        name: "description",
        content: "مقالات توعوية قصيرة في الحمل والولادة وصحة المرأة والفحوصات.",
      },
      { property: "og:title", content: "المكتبة التوعوية · زهراء" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

// One wide tile, then a medium one, then two small.
const tileLayout = ["col-span-2 lg:row-span-2", "col-span-2", "col-span-1", "col-span-1"] as const;

function LibraryPage() {
  const { language, t } = usePreferences();
  const { q = "", topic } = Route.useSearch();
  const navigate = Route.useNavigate();

  // The field keeps its own text so typing never waits for the router. The URL
  // follows it, and the field follows the URL on back and forward.
  const [text, setText] = useState(q);
  const sent = useRef(q);
  useEffect(() => {
    if (q !== sent.current) {
      sent.current = q;
      setText(q);
    }
  }, [q]);
  function search(next: string) {
    setText(next);
    sent.current = next;
    void navigate({
      search: (prev) => ({ ...prev, q: next || undefined }),
      replace: true,
      resetScroll: false,
    });
  }

  const browsing = !topic && !text.trim();
  const found = useMemo(() => searchArticles(articles, text, topic), [text, topic]);
  const [lead, ...rest] = found;
  const topicLabel = articleCategories.find((c) => c.value === topic)?.label[language];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-10 sm:pt-14">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-2">
          <div>
            <h1 className="type-title">{t("المكتبة التوعوية")}</h1>
            <p className="mt-3 max-w-prose text-lg text-muted-foreground">
              {t("مقالات قصيرة في الحمل والولادة وصحة المرأة والفحوصات والمتابعة")}
            </p>
          </div>
          <div className="relative">
            <Search
              className="pointer-events-none absolute inset-y-0 start-5 my-auto size-5 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label={t("ابحثي في المقالات")}
              placeholder={t("ابحثي في المقالات")}
              value={text}
              onChange={(event) => search(event.target.value)}
              className="petal-corner h-16 bg-card ps-14 text-lg sm:text-lg"
            />
          </div>
        </div>

        <nav
          aria-label={t("المواضيع")}
          className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          {articleCategories.map((c, i) => {
            const selected = topic === c.value;
            return (
              <Link
                key={c.value}
                to="/library"
                search={(prev) => ({ ...prev, topic: selected ? undefined : c.value })}
                resetScroll={false}
                aria-current={selected ? "true" : undefined}
                className={cn(
                  "petal-host petal-corner flex min-h-48 justify-between gap-3 border-2 bg-panel p-5 transition-colors sm:p-6",
                  selected ? "border-primary" : "border-transparent hover:border-petal-soft",
                  i === 0 && "flex-col sm:flex-row lg:flex-col",
                  i === 1 && "items-stretch",
                  i > 1 && "flex-col",
                  tileLayout[i],
                )}
              >
                <span className="flex flex-col items-start gap-2">
                  <span className={i === 0 ? "type-page" : "type-section"}>
                    {c.label[language]}
                  </span>
                  <PetalMark open={selected} className="h-5 w-8" />
                </span>
                <TopicArt
                  topic={c.value}
                  className={cn(
                    "self-end",
                    i === 0 ? "max-w-56 lg:max-w-sm" : i === 1 ? "max-w-44" : "max-w-32",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <section className="mt-16" aria-live="polite">
          {!browsing && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <h2 className="type-page">{topicLabel ?? t("نتائج البحث")}</h2>
              <Button asChild variant="outline" size="sm">
                <Link to="/library" resetScroll={false}>
                  {t("كل المقالات")}
                </Link>
              </Button>
            </div>
          )}
          {!lead ? (
            <p className="text-lg text-muted-foreground">
              {t("لا توجد مقالات مطابقة لبحثك.")} {t("جرّبي كلمة أخرى أو اختاري موضوعاً من الأعلى.")}
            </p>
          ) : browsing ? (
            <>
              <ArticleFeature article={lead} label={t("ابدئي من هنا")} />
              <ul className="mt-12">
                {rest.map((a) => (
                  <ArticleRow key={a.slug} article={a} />
                ))}
              </ul>
            </>
          ) : (
            <ul>
              {found.map((a) => (
                <ArticleRow key={a.slug} article={a} />
              ))}
            </ul>
          )}
        </section>

        <div className="mt-10 max-w-2xl">
          <LibraryDisclaimer />
        </div>
      </main>
      <BrandFooter />
    </div>
  );
}
