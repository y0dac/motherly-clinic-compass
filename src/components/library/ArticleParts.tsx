import { Link } from "@tanstack/react-router";
import { AwarenessArt, BirthArt, CheckupArt, WomenArt } from "@/components/art/scenes";
import { usePreferences } from "@/components/Preferences";
import {
  categoryLabel,
  readingTimeLabel,
  type Article,
  type ArticleCategory,
} from "@/data/articles";

const topicArt = {
  "pregnancy-birth": BirthArt,
  "womens-health": WomenArt,
  checkups: CheckupArt,
  awareness: AwarenessArt,
} as const;

export function TopicArt({ topic, className }: { topic: ArticleCategory; className?: string }) {
  const Art = topicArt[topic];
  return <Art {...(className ? { className } : {})} />;
}

/** "Topic · 3 min read · Sample article", in one quiet line. */
export function ArticleMeta({ article }: { article: Article }) {
  const { language, t } = usePreferences();
  return (
    <p className="text-sm text-muted-foreground">
      {[
        categoryLabel(article.category, language),
        readingTimeLabel(article, language),
        ...(article.status === "sample" ? [t("مقال تجريبي")] : []),
      ].join(" · ")}
    </p>
  );
}

/** One article shown large, its topic art beside the title. */
export function ArticleFeature({ article, label }: { article: Article; label: string }) {
  const { language } = usePreferences();
  return (
    <Link
      to="/library/$slug"
      params={{ slug: article.slug }}
      className="petal-host petal-corner group grid items-center gap-x-12 gap-y-6 border bg-card p-6 transition-colors hover:border-primary sm:grid-cols-[1.3fr_1fr] sm:p-10"
    >
      <div className="order-last sm:order-none">
        <p className="font-semibold text-muted-foreground">{label}</p>
        <h2 className="type-page mt-2 sm:text-4xl">{article.title[language]}</h2>
        <p className="mb-5 mt-4 max-w-prose text-lg text-muted-foreground">
          {article.summary[language]}
        </p>
        <ArticleMeta article={article} />
      </div>
      {article.imageUrl ? (
        <img src={article.imageUrl} alt="" className="petal-corner h-64 w-full object-cover" />
      ) : (
        <TopicArt topic={article.category} className="mx-auto max-w-xs" />
      )}
    </Link>
  );
}

/** Editorial row: no box, just type and a line. */
export function ArticleRow({ article }: { article: Article }) {
  const { language } = usePreferences();
  return (
    <li className="border-t">
      <Link
        to="/library/$slug"
        params={{ slug: article.slug }}
        className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-5 rounded-md py-6 sm:grid-cols-[7rem_1fr] sm:gap-x-8"
      >
        <TopicArt topic={article.category} />
        <div>
          <h3 className="type-section transition-colors group-hover:text-primary sm:text-2xl">
            {article.title[language]}
          </h3>
          <p className="mb-2 mt-1.5 line-clamp-2 max-w-prose text-muted-foreground">
            {article.summary[language]}
          </p>
          <ArticleMeta article={article} />
        </div>
      </Link>
    </li>
  );
}
