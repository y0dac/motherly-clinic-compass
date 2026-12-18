import { CalendarArt } from "@/components/art/scenes";
import { ZahraaFlower } from "@/components/art/ZahraaFlower";
import { Focus } from "@/components/dashboard/DashboardShell";
import { Stem, Surface } from "@/components/dashboard/Surface";
import { usePreferences } from "@/components/Preferences";
import { useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { SLOT_MINUTES, statusNeedsPregnancyWeek } from "@/lib/booking";
import type { AppointmentView } from "@/lib/clinic-data";
import { formatDay, formatNumber, formatTime } from "@/lib/format";
import { isToday } from "@/lib/staff";
import { cn } from "@/lib/utils";

export function AddAppointment({
  doctorId,
  main = false,
}: {
  doctorId?: string | undefined;
  main?: boolean;
}) {
  const { t } = usePreferences();
  const { openPanel } = useStaff();
  return (
    <Button
      variant={main ? "default" : "outline"}
      size={main ? "lg" : "default"}
      onClick={() => openPanel({ kind: "appointment", doctorId })}
    >
      {t("إضافة موعد")}
    </Button>
  );
}

/** The next patient, with what to know before she comes in. */
export function NextPatient({
  appointment: a,
  showDoctor = false,
}: {
  appointment: AppointmentView;
  showDoctor?: boolean;
}) {
  const { language, t } = usePreferences();
  const { data, openPatient } = useStaff();
  const p = data.patients.find((x) => x.id === a.patientId);
  const week = p && statusNeedsPregnancyWeek(p.status) ? p.pregnancyWeek : null;
  const time = formatTime(a.startsAt, language);
  return (
    <Focus
      eyebrow={`${t("المريضة القادمة")} · ${
        isToday(a.startsAt, new Date()) ? time : `${formatDay(a.startsAt, language)} ${time}`
      }`}
      title={t(a.patientName)}
      art={
        week ? (
          <figure>
            <ZahraaFlower bloom={0.1 + 0.9 * Math.min(week / 40, 1)} />
            <figcaption className="type-section text-center">
              {t("الأسبوع")} {formatNumber(week, language)} {t("من الحمل")}
            </figcaption>
          </figure>
        ) : (
          <CalendarArt />
        )
      }
      action={
        p && (
          <Button size="lg" onClick={() => openPatient(p.id)}>
            {t("فتح الملف")}
          </Button>
        )
      }
    >
      <p>
        {t(a.type)}
        {showDoctor && a.doctorName && ` ${t("مع")} ${t(a.doctorName)}`}
      </p>
      {p && (
        <p>
          <b>{t("الحساسية")}:</b> {t(p.allergies || "لا يوجد")}
        </p>
      )}
    </Focus>
  );
}

/** Appointments along a stem. Past ones stay readable but cannot be moved. */
export function AppointmentList({
  items,
  showDoctor = false,
}: {
  items: AppointmentView[];
  showDoctor?: boolean;
}) {
  const { language, t } = usePreferences();
  const { openPatient, openPanel } = useStaff();
  const started = Date.now() - SLOT_MINUTES * 60_000;
  const sorted = [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const isOver = (a: AppointmentView) => new Date(a.startsAt).getTime() <= started;
  const nextId = sorted.find((a) => !isOver(a))?.id;
  return (
    <Surface>
      <ul>
        {sorted.map((a, i) => {
          const over = isOver(a);
          return (
            <li key={a.id} className="flex min-h-20 items-center gap-2 sm:gap-5">
              <p
                className={cn(
                  "w-17 shrink-0 whitespace-nowrap text-sm tabular-nums sm:w-20 sm:text-base",
                  over ? "text-muted-foreground" : "font-bold",
                )}
              >
                {formatTime(a.startsAt, language)}
              </p>
              <Stem
                state={over ? "past" : a.id === nextId ? "next" : "later"}
                first={i === 0}
                last={i === sorted.length - 1}
              />
              <button
                type="button"
                onClick={() => openPatient(a.patientId)}
                className="min-h-14 min-w-0 flex-1 rounded-md text-start transition-colors hover:text-primary"
              >
                <span className={cn("block text-lg", over ? "text-muted-foreground" : "font-bold")}>
                  {t(a.patientName)}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {t(a.type)}
                  {showDoctor && a.doctorName && ` · ${t(a.doctorName)}`}
                </span>
              </button>
              {!over && (
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`${t("تعديل الموعد")}: ${t(a.patientName)}`}
                  onClick={() => openPanel({ kind: "appointment", appointment: a })}
                >
                  {t("تعديل")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}
