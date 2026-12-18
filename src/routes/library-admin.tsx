import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PetalMark } from "@/components/art/PetalMark";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Field, NativeSelect, focusFirstInvalid } from "@/components/form-fields";
import { TopicArt } from "@/components/library/ArticleParts";
import { usePreferences } from "@/components/Preferences";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  articleCategories,
  articles as seedArticles,
  categoryLabel,
  readingTimeLabel,
  type Article,
  type ArticleCategory,
} from "@/data/articles";
import { requireRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

/**
 * Article management for admin/doctor.
 *
 * LOCAL-ONLY for now: edits live in component state and are NOT saved.
 * Once the articles table (docs/ARTICLES_TABLE_PROPOSAL.sql) is applied via
 * Lovable, wire this form to Supabase insert/update and the list to a query.
 */
export const Route = createFileRoute("/library-admin")({
  beforeLoad: () => requireRole("doctor", "library-admin"),
  head: () => ({
    meta: [{ title: "إدارة مقالات المكتبة · زهراء" }, { name: "robots", content: "noindex" }],
  }),
  component: LibraryAdminPage,
});

type Language = "ar" | "en";
type Draft = {
  title: Record<Language, string>;
  summary: Record<Language, string>;
  body: Record<Language, string>;
  category: ArticleCategory;
  status: Article["status"];
  source: string;
  reviewer: string;
  imageUrl: string;
  publishedAt: string;
  conditionTags: string;
};

const toDraft = (article?: Article): Draft => ({
  title: article?.title ?? { ar: "", en: "" },
  summary: article?.summary ?? { ar: "", en: "" },
  body: {
    ar: article?.body.ar.join("\n\n") ?? "",
    en: article?.body.en.join("\n\n") ?? "",
  },
  category: article?.category ?? "pregnancy-birth",
  status: article?.status ?? "sample",
  source: article?.source.ar ?? "",
  reviewer: article?.reviewer ?? "",
  imageUrl: article?.imageUrl ?? "",
  publishedAt: article?.publishedAt ?? "",
  conditionTags: article?.conditionTags.join(", ") ?? "",
});

const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

function toArticle(draft: Draft, slug: string, previous?: Article): Article {
  const both = (value: Record<Language, string>) => ({
    ar: value.ar.trim(),
    en: value.en.trim() || value.ar.trim(),
  });
  const body = both(draft.body);
  const source = draft.source.trim();
  return {
    slug,
    category: draft.category,
    title: both(draft.title),
    summary: both(draft.summary),
    body: { ar: paragraphs(body.ar), en: paragraphs(body.en) },
    imageUrl: draft.imageUrl.trim() || null,
    source:
      previous && source === previous.source.ar
        ? previous.source
        : {
            ar: source || "قيد التحديد: أضف مصدراً من مجلة علمية أو جهة طبية معروفة",
            en: source || "TBD: add journal/medical body source",
          },
    reviewer: draft.reviewer.trim() || null,
    publishedAt: draft.publishedAt || null,
    status: draft.status,
    conditionTags: draft.conditionTags
      .split(/[,،]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
  };
}

/** A readable address from the title, numbered if it is already taken. */
function newSlug(draft: Draft, taken: string[]): string {
  const base =
    (draft.title.en || draft.title.ar)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "article";
  let slug = base;
  for (let n = 2; taken.includes(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}

function LibraryAdminPage() {
  const { language, t } = usePreferences();
  const { role } = useAuth();
  const [items, setItems] = useState<Article[]>(seedArticles);
  const [slug, setSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(toDraft());
  const [tab, setTab] = useState<Language>("ar");
  const [checked, setChecked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const editing = items.find((a) => a.slug === slug);

  function open(article?: Article) {
    setSlug(article?.slug ?? null);
    setDraft(toDraft(article));
    setChecked(false);
  }
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const missing = (key: "title" | "summary" | "body") => checked && !draft[key].ar.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.title.ar.trim() || !draft.summary.ar.trim() || !draft.body.ar.trim()) {
      setChecked(true);
      setTab("ar");
      requestAnimationFrame(() => form.current && focusFirstInvalid(form.current));
      return;
    }
    const article = toArticle(
      draft,
      editing?.slug ??
        newSlug(
          draft,
          items.map((a) => a.slug),
        ),
      editing,
    );
    setItems((list) =>
      editing ? list.map((a) => (a.slug === editing.slug ? article : a)) : [...list, article],
    );
    open(article);
    toast(t("ظهر التعديل هنا فقط، ولم يُحفظ في الموقع."));
  }

  function remove() {
    if (!editing) return;
    const before = items;
    setItems((list) => list.filter((a) => a.slug !== editing.slug));
    open();
    toast(t("حُذف المقال من هذه القائمة فقط."), {
      action: { label: t("تراجع"), onClick: () => setItems(before) },
    });
  }

  const textFields = (lang: Language) => {
    const props = (key: "title" | "summary" | "body") => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      value: draft[key][lang],
      onChange: (e: { target: { value: string } }) =>
        set(key, { ...draft[key], [lang]: e.target.value }),
      ...(lang === "ar"
        ? {
            "aria-invalid": missing(key),
            "aria-describedby": missing(key) ? `article-${key}-error` : undefined,
          }
        : {}),
    });
    const error = (key: "title" | "summary" | "body") =>
      lang === "ar" && missing(key)
        ? { error: "هذا الحقل مطلوب.", errorId: `article-${key}-error` }
        : {};
    return (
      <div className="grid gap-5">
        <Field label={t("العنوان")} {...error("title")}>
          <Input {...props("title")} />
        </Field>
        <Field label={t("الملخص")} {...error("summary")}>
          <Textarea rows={2} {...props("summary")} />
        </Field>
        <Field label={t("النص")} {...error("body")}>
          <Textarea rows={9} {...props("body")} />
        </Field>
        <p className="text-sm text-muted-foreground">
          {t(
            lang === "ar"
              ? "افصل بين الفقرات بسطر فارغ."
              : "إذا تُرك الإنجليزي فارغاً يظهر النص العربي مكانه.",
          )}
        </p>
      </div>
    );
  };

  return (
    <DashboardShell role={role === "admin" ? "admin" : "doctor"} gate="doctor">
      <h1 className="type-title">{t("مقالات المكتبة")}</h1>
      <Notice className="mt-5 max-w-3xl">
        {t("هذه الصفحة للتجربة حالياً: التعديلات لا تُحفظ وتختفي عند إعادة تحميل الصفحة.")}
      </Notice>

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-10 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label={t("المقالات الحالية")}>
          <Button
            variant={editing ? "outline" : "secondary"}
            className="mb-4 w-full"
            onClick={() => open()}
          >
            {t("مقال جديد")}
          </Button>
          <ul>
            {items.map((a) => (
              <li key={a.slug} className="border-t last:border-b">
                <button
                  type="button"
                  aria-current={a.slug === slug ? "true" : undefined}
                  onClick={() => open(a)}
                  className="petal-host flex w-full items-center gap-3 py-3 text-start transition-colors hover:text-primary"
                >
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-semibold">{a.title[language]}</span>
                    <span className="block text-sm text-muted-foreground">
                      {categoryLabel(a.category, language)} ·{" "}
                      {t(a.status === "sample" ? "تجريبي / مسودة" : "منشور")}
                    </span>
                  </span>
                  <PetalMark open={a.slug === slug} />
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <form ref={form} onSubmit={submit} noValidate>
            <h2 className="type-page mb-4">{t(editing ? "تعديل مقال" : "مقال جديد")}</h2>
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as Language)}
              dir={language === "ar" ? "rtl" : "ltr"}
            >
              <TabsList className="w-full justify-start">
                <TabsTrigger value="ar" lang="ar">
                  العربية
                </TabsTrigger>
                <TabsTrigger value="en" lang="en">
                  English
                </TabsTrigger>
              </TabsList>
              <TabsContent value="ar">{textFields("ar")}</TabsContent>
              <TabsContent value="en">{textFields("en")}</TabsContent>
            </Tabs>

            <h3 className="type-section mb-4 mt-10">{t("تفاصيل النشر")}</h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("التصنيف")}>
                <NativeSelect
                  value={draft.category}
                  onChange={(e) => set("category", e.target.value as ArticleCategory)}
                >
                  {articleCategories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label[language]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("الحالة")}>
                <NativeSelect
                  value={draft.status}
                  onChange={(e) => set("status", e.target.value as Article["status"])}
                >
                  <option value="sample">{t("تجريبي / مسودة")}</option>
                  <option value="published">{t("منشور")}</option>
                </NativeSelect>
              </Field>
              <Field label={t("المصدر (مجلة علمية أو جهة طبية)")}>
                <Input value={draft.source} onChange={(e) => set("source", e.target.value)} />
              </Field>
              <Field label={t("الطبيب المُراجِع")}>
                <Input value={draft.reviewer} onChange={(e) => set("reviewer", e.target.value)} />
              </Field>
              <Field label={t("رابط الصورة")}>
                <Input
                  type="url"
                  dir="ltr"
                  value={draft.imageUrl}
                  onChange={(e) => set("imageUrl", e.target.value)}
                />
              </Field>
              <Field label={t("تاريخ النشر")}>
                <Input
                  type="date"
                  value={draft.publishedAt}
                  onChange={(e) => set("publishedAt", e.target.value)}
                />
              </Field>
              <Field label={t("وسوم الحالة (مفصولة بفواصل)")} className="sm:col-span-2">
                <Input
                  value={draft.conditionTags}
                  onChange={(e) => set("conditionTags", e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button type="submit" size="lg">
                {t(editing ? "تطبيق التعديل" : "إضافة المقال")}
              </Button>
              {editing && (
                <Button variant="outline" size="lg" onClick={remove}>
                  {t("حذف")}
                </Button>
              )}
            </div>
          </form>

          <section className="mt-14">
            <h2 className="type-section mb-4">{t("كما يظهر في المكتبة")}</h2>
            <ArticlePreview article={toArticle(draft, "preview", editing)} language={tab} />
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}

/** The article page's band and reading column, in the language being written. */
function ArticlePreview({ article, language }: { article: Article; language: Language }) {
  const { t } = usePreferences();
  return (
    <article
      lang={language}
      dir={language === "ar" ? "rtl" : "ltr"}
      className="overflow-hidden rounded-xl border bg-background"
    >
      <header className="texture-petals grid items-center gap-x-8 gap-y-4 bg-panel p-6 sm:grid-cols-[1.6fr_1fr] sm:p-8">
        <div>
          <p className={cn("type-page", !article.title[language] && "opacity-60")}>
            {article.title[language] || t("عنوان المقال")}
          </p>
          <p className="mt-3 text-sm">
            {categoryLabel(article.category, language)} · {readingTimeLabel(article, language)}
          </p>
        </div>
        {article.imageUrl ? (
          <img src={article.imageUrl} alt="" className="h-40 w-full rounded-md object-cover" />
        ) : (
          <TopicArt topic={article.category} className="mx-auto max-w-40" />
        )}
      </header>
      <div className="mx-auto max-w-2xl space-y-5 p-6 text-lg leading-loose sm:p-8">
        {article.summary[language] && (
          <p className="text-xl font-semibold leading-relaxed">{article.summary[language]}</p>
        )}
        {article.body[language].map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
}
