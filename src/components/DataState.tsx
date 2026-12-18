import type { ReactNode } from "react";
import { usePreferences } from "@/components/Preferences";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Bilingual loading placeholder for DB-backed pages. `bare` when already inside a Panel. */
export function DataLoading({ bare = false }: { bare?: boolean }) {
  const { t } = usePreferences();
  const lines = (
    <div role="status">
      <span className="sr-only">{t("جاري تحميل البيانات...")}</span>
      <div className="grid gap-4" aria-hidden>
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
  return bare ? lines : <Card>{lines}</Card>;
}

/** Bilingual error state with retry; raw DB errors stay in the console. */
export function DataError({ onRetry }: { onRetry: () => void }) {
  const { t } = usePreferences();
  return (
    <Notice
      tone="error"
      action={
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("حاول مرة أخرى")}
        </Button>
      }
    >
      {t("تعذر تحميل البيانات. حاول مرة أخرى.")}
    </Notice>
  );
}

/** Bilingual empty state (Arabic key in, English from the dictionary). */
export function DataEmpty({ message, action }: { message: string; action?: ReactNode }) {
  const { t } = usePreferences();
  return (
    <div className="grid justify-items-start gap-4">
      <p className="text-muted-foreground">{t(message)}</p>
      {action}
    </div>
  );
}
