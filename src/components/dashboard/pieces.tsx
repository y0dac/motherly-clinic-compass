import type { ReactNode } from "react";
import { usePreferences } from "@/components/Preferences";
import type { PatientView } from "@/lib/clinic-data";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Label above value, one under the other, for a sheet. Values are already translated. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  const { t } = usePreferences();
  return (
    <dl className="divide-y">
      {items.map(({ label, value }) => (
        <div key={label} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4">
          <dt className="w-28 shrink-0 text-muted-foreground">{t(label)}</dt>
          <dd className="min-w-0 flex-1 text-lg font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The four readings as large figures on petal tiles. */
export function VitalsStrip({ vitals }: { vitals: PatientView["vitals"] }) {
  const { language, t } = usePreferences();
  const { bp, pulse, temp, weight } = vitals;
  const n = (value: number | null) => (value == null ? null : formatNumber(value, language));
  const readings = [
    { label: "الضغط", value: bp, unit: "" },
    { label: "النبض", value: n(pulse), unit: t("نبضة في الدقيقة") },
    { label: "الحرارة", value: temp == null ? null : `${n(temp)}°`, unit: t("مئوية") },
    { label: "الوزن", value: n(weight), unit: t("كجم") },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {readings.map(({ label, value, unit }) => (
        <div key={label} className="petal-corner border bg-card p-5 sm:p-6">
          <dt className="text-muted-foreground">{t(label)}</dt>
          <dd className="mt-2">
            {value == null ? (
              <span className="font-semibold">{t("غير مسجل")}</span>
            ) : (
              <>
                <bdi className="block text-3xl font-bold tabular-nums sm:text-4xl">{value}</bdi>
                <span className="mt-1 block min-h-5 text-sm text-muted-foreground">{unit}</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Paper slip with a torn, scalloped lower edge. Only for money owed or paid. */
export function Receipt({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("receipt bg-card p-6 pb-10 sm:p-8 sm:pb-12", className)}>{children}</div>
  );
}
