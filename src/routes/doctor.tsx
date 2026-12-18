import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarArt } from "@/components/art/scenes";
import { Focus, Section } from "@/components/dashboard/DashboardShell";
import { parseView, type ViewOf } from "@/components/dashboard/views";
import { ChoiceCard } from "@/components/ChoiceCard";
import { DataEmpty } from "@/components/DataState";
import { NativeSelect } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { AddAppointment, AppointmentList, NextPatient } from "@/components/staff/Appointments";
import { PatientFinder } from "@/components/staff/PatientFinder";
import { StaffPage, useStaff } from "@/components/staff/StaffContext";
import { requireRole, useAuth } from "@/lib/auth";
import {
  addDays,
  arabicWeekdayForDate,
  cairoDateString,
  cairoWallTimeToUtcIso,
} from "@/lib/booking";
import type { AppointmentView, DoctorView } from "@/lib/clinic-data";
import { formatDay, formatDayNumber, formatNumber, formatTime } from "@/lib/format";
import { isToday } from "@/lib/staff";
import { cn } from "@/lib/utils";
import { splitVisits } from "@/lib/visits";

type DoctorSearch = { view?: ViewOf<"doctor"> | undefined; patient?: string | undefined };

export const Route = createFileRoute("/doctor")({
  validateSearch: (search: Record<string, unknown>): DoctorSearch => ({
    view: parseView("doctor", search["view"]),
    patient: typeof search["patient"] === "string" ? search["patient"] : undefined,
  }),
  // The role lookup is a network call: only on arrival, not on every section change.
  beforeLoad: async ({ cause }) => {
    if (cause !== "stay") await requireRole("doctor");
  },
  head: () => ({
    meta: [
      { title: "واجهة الدكتور · زهراء" },
      { name: "description", content: "مواعيد الطبيب وحالاته وتفاصيل المريضات." },
      { property: "og:title", content: "واجهة الدكتور · زهراء" },
      { property: "og:description", content: "مواعيد الطبيب وحالاته وتفاصيل المريضات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DoctorPage,
});

function DoctorPage() {
  const { view = "today", patient } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <StaffPage
      role="doctor"
      view={view}
      patientId={patient}
      onPatient={(id) =>
        void navigate({ search: (prev) => ({ ...prev, patient: id }), resetScroll: false })
      }
    >
      <DoctorSections view={view} />
    </StaffPage>
  );
}

function DoctorSections({ view }: { view: ViewOf<"doctor"> }) {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  const { data } = useStaff();
  const [chosen, setChosen] = useState<string | null>(null);
  const isAdmin = role === "admin";
  const doctor = isAdmin
    ? (data.doctors.find((d) => d.id === chosen) ?? data.doctors[0])
    : data.doctors.find((d) => d.userId === session?.user.id);

  if (!doctor) {
    return (
      <Focus title={t("حسابك غير مرتبط بملف طبيب")}>
        <p>{t("اطلب من إدارة القسم ربط حسابك بملفك حتى تظهر مواعيدك هنا.")}</p>
      </Focus>
    );
  }
  const appointments = data.appointments.filter((a) => a.doctorId === doctor.id);

  return (
    <>
      {isAdmin && (
        <NativeSelect
          aria-label={t("اختر الطبيب")}
          value={doctor.id}
          onChange={(e) => setChosen(e.target.value)}
          className="mb-6 max-w-xs"
        >
          {data.doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {t(d.name)}
            </option>
          ))}
        </NativeSelect>
      )}
      {view === "today" && <Today doctor={doctor} appointments={appointments} />}
      {view === "patients" && <PatientFinder key={doctor.id} doctorId={doctor.id} />}
      {view === "week" && <Week doctor={doctor} appointments={appointments} />}
    </>
  );
}

type SectionProps = { doctor: DoctorView; appointments: AppointmentView[] };

function Today({ doctor, appointments }: SectionProps) {
  const { t } = usePreferences();
  const now = new Date();
  const next = splitVisits(appointments, now).upcoming[0];
  const today = appointments.filter((a) => isToday(a.startsAt, now));
  return (
    <>
      {next ? (
        <NextPatient appointment={next} />
      ) : (
        <Focus
          title={t("لا توجد مواعيد قادمة")}
          art={<CalendarArt />}
          action={<AddAppointment main doctorId={doctor.id} />}
        />
      )}
      <Section title="مواعيد اليوم" action={next && <AddAppointment doctorId={doctor.id} />}>
        {today.length > 0 ? (
          <AppointmentList items={today} />
        ) : (
          <DataEmpty message="لا توجد مواعيد اليوم." />
        )}
      </Section>
    </>
  );
}

function Week({ doctor, appointments }: SectionProps) {
  const { language, t } = usePreferences();
  const today = cairoDateString(new Date());
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i);
    const weekday = arabicWeekdayForDate(date);
    return {
      date,
      hours: doctor.schedule.filter((s) => s.day === weekday),
      items: appointments.filter((a) => cairoDateString(new Date(a.startsAt)) === date),
    };
  });
  const clock = (date: string, time: string) =>
    formatTime(cairoWallTimeToUtcIso(date, time), language);
  const hoursText = (day: (typeof days)[number]) =>
    day.hours
      .map((h) => `${clock(day.date, h.from)} ${t("حتى")} ${clock(day.date, h.to)}`)
      .join(language === "ar" ? "، " : ", ");
  // Today only counts while its clinic is still open.
  const next = days.find((day) =>
    day.hours.some((h) => new Date(cairoWallTimeToUtcIso(day.date, h.to)).getTime() > Date.now()),
  );
  const [chosen, setChosen] = useState<string | null>(null);
  const day = days.find((d) => d.date === chosen) ?? next ?? days[0]!;
  return (
    <>
      <Focus
        eyebrow={day === next ? t("يوم العيادة القادم") : undefined}
        title={formatDay(day.date, language)}
        art={<CalendarArt />}
        action={day.hours.length > 0 && <AddAppointment main doctorId={doctor.id} />}
      >
        <p>{hoursText(day) || t("لا توجد عيادة في هذا اليوم")}</p>
      </Focus>
      <div
        role="group"
        aria-label={t("أيام الأسبوع")}
        // The negative margin keeps focus rings from being clipped.
        className="-mx-1 mt-6 grid auto-cols-[minmax(6.5rem,1fr)] grid-flow-col gap-2 overflow-x-auto p-1 pb-3"
      >
        {days.map((d) => (
          <ChoiceCard
            key={d.date}
            selected={d === day}
            onClick={() => setChosen(d.date)}
            className={cn("px-2 py-4 text-center", d.hours.length === 0 && "bg-transparent")}
          >
            <span className="block">{t(arabicWeekdayForDate(d.date))}</span>
            <span className="block text-3xl font-bold leading-tight">
              {formatDayNumber(d.date, language)}
            </span>
            <BookedPetals count={d.items.length} />
            <span className="block text-muted-foreground">
              {d.items.length > 0
                ? `${formatNumber(d.items.length, language)} ${t("محجوز")}`
                : t(d.hours.length > 0 ? "متاح" : "لا عيادة")}
            </span>
          </ChoiceCard>
        ))}
      </div>
      <Section title="المواعيد">
        {day.items.length > 0 ? (
          <AppointmentList items={day.items} />
        ) : (
          <DataEmpty message="لا توجد مواعيد محجوزة بعد." />
        )}
      </Section>
    </>
  );
}

/** One petal for each booking, opening into a fan. The number is written below. */
function BookedPetals({ count }: { count: number }) {
  const shown = Math.min(count, 7);
  return (
    <svg viewBox="-20 -15 40 17" className="mx-auto my-2 h-7 w-16" aria-hidden focusable="false">
      {shown === 0 && (
        <path d="M-7 0H7" className="stroke-input" strokeWidth="2" strokeLinecap="round" />
      )}
      {Array.from({ length: shown }, (_, i) => (
        <path
          key={i}
          d="M0 0C-4 -4 -4 -9 0 -14C4 -9 4 -4 0 0Z"
          transform={`rotate(${(i - (shown - 1) / 2) * 25})`}
          className={i % 2 ? "fill-petal-soft" : "fill-petal"}
        />
      ))}
    </svg>
  );
}
