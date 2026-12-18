import { ArrowRight, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { ZahraaFlower } from "@/components/art/ZahraaFlower";
import { Initial, Surface } from "@/components/dashboard/Surface";
import { NativeSelect } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PATIENT_STATUSES, statusNeedsPregnancyWeek } from "@/lib/booking";
import { formatNumber } from "@/lib/format";
import { searchPatients } from "@/lib/staff";

const PAGE = 20;

/** Search every patient by name, phone or room. Rows open the file beside the list. */
export function PatientFinder({ doctorId: start = "" }: { doctorId?: string }) {
  const { language, t } = usePreferences();
  const { data, openPatient } = useStaff();
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [doctorId, setDoctorId] = useState(start);
  const [shown, setShown] = useState(PAGE);
  const query = useDeferredValue(text);
  const found = searchPatients(data.patients, query, { status, doctorId, translate: t });

  return (
    <>
      <h1 className="type-title">{t("ابحث عن مريضة")}</h1>
      <div className="relative mt-6">
        <Search
          className="pointer-events-none absolute inset-y-0 start-5 my-auto size-5 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          aria-label={t("ابحث عن مريضة")}
          placeholder={t("الاسم أو الهاتف أو الغرفة")}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setShown(PAGE);
          }}
          className="petal-corner h-16 bg-card ps-14 text-lg sm:text-lg"
        />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <NativeSelect
          aria-label={t("الطبيب")}
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
        >
          <option value="">{t("كل الأطباء")}</option>
          {data.doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {t(d.name)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t("الحالة")}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{t("كل الحالات")}</option>
          {PATIENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(s)}
            </option>
          ))}
        </NativeSelect>
      </div>

      {found.length > 0 && (
        <Surface className="mt-8">
          <ul aria-live="polite">
            {found.slice(0, shown).map((p) => (
              <li key={p.id} className="border-t last:border-b">
                <button
                  type="button"
                  onClick={() => openPatient(p.id)}
                  className="group flex min-h-18 w-full items-center gap-4 py-4 text-start"
                >
                  <Initial name={t(p.name)} />
                  <span className="min-w-0 flex-1">
                    <span className="type-section block transition-colors group-hover:text-primary">
                      {t(p.name)}
                    </span>
                    <span className="mt-0.5 block text-muted-foreground">
                      {[
                        t(p.status),
                        p.pregnancyWeek != null && statusNeedsPregnancyWeek(p.status)
                          ? `${t("الأسبوع")} ${formatNumber(p.pregnancyWeek, language)}`
                          : null,
                        p.room && t(p.room),
                        p.doctorName && t(p.doctorName),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  {p.pregnancyWeek != null && statusNeedsPregnancyWeek(p.status) && (
                    <ZahraaFlower
                      bloom={0.1 + 0.9 * Math.min(p.pregnancyWeek / 40, 1)}
                      className="hidden w-14 shrink-0 sm:block"
                    />
                  )}
                  <bdi className="hidden text-muted-foreground sm:block">{p.phone}</bdi>
                  <ArrowRight
                    className="size-5 shrink-0 text-muted-foreground rtl:rotate-180"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
        </Surface>
      )}
      {found.length === 0 && (
        <div className="mt-8 grid justify-items-start gap-4" role="status">
          <p className="text-lg text-muted-foreground">{t("لا توجد مريضة بهذا البحث.")}</p>
          {(status || doctorId) && (
            <Button
              variant="outline"
              onClick={() => {
                setStatus("");
                setDoctorId("");
              }}
            >
              {t("البحث في كل المريضات")}
            </Button>
          )}
        </div>
      )}
      {found.length > shown && (
        <Button variant="outline" className="mt-6" onClick={() => setShown((n) => n + PAGE)}>
          {t("عرض المزيد")}
        </Button>
      )}
    </>
  );
}
