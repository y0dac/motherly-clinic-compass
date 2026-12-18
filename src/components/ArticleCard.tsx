import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { usePreferences } from "@/components/Preferences";
import { Notice } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { categoryLabel, type Article } from "@/data/articles";

export function ArticleCard({ article }: { article: Article }) {
  const { language, t } = usePreferences();
  return (
    <Card asChild interactive padded={false} className="flex flex-col overflow-hidden">
      <Link to="/library/$slug" params={{ slug: article.slug }}>
        {article.imageUrl && (
          <img src={article.imageUrl} alt="" className="h-40 w-full object-cover" />
        )}
        <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
          <p className="text-sm text-muted-foreground">
            {categoryLabel(article.category, language)}
            {article.status === "sample" && ` · ${t("مقال تجريبي")}`}
          </p>
          <h3 className="type-section">{article.title[language]}</h3>
          <p className="text-sm text-muted-foreground">{article.summary[language]}</p>
          <span className="mt-auto flex items-center gap-2 pt-3 text-sm font-semibold text-primary">
            {t("اقرئي المقال")}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </span>
        </div>
      </Link>
    </Card>
  );
}

export function LibraryDisclaimer() {
  const { t } = usePreferences();
  return <Notice>{t("محتوى توعوي فقط، وليس تشخيصاً أو بديلاً عن الكشف الطبي.")}</Notice>;
}
