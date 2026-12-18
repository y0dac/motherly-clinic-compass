import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PetalMark } from "@/components/art/PetalMark";
import { ConfirmArt, ConsultArt } from "@/components/art/scenes";
import { ZahraaFlower } from "@/components/art/ZahraaFlower";
import { Focus } from "@/components/dashboard/DashboardShell";
import { Initial, Surface } from "@/components/dashboard/Surface";
import { DataEmpty, DataError, DataLoading } from "@/components/DataState";
import { ProfileForm } from "@/components/patient/ProfileForm";
import { usePreferences } from "@/components/Preferences";
import { SlotPicker } from "@/components/SlotPicker";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { egp } from "@/data/clinic";
import { supabase } from "@/integrations/supabase/client";
import {
  DEPARTMENT_VISIT_PURPOSE,
  appointmentTypeForPurpose,
  bookingWindow,
  isProfileComplete,
  type BookingSlot,
} from "@/lib/booking";
import type { AppointmentView, DoctorView, PatientView, ServiceView } from "@/lib/clinic-data";
import { formatDay, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { nextVisitDate, openDays, resolveStep, type BookingStep } from "@/lib/visits";

/**
 * Patient self-booking, one question per screen: reason -> doctor -> time ->
 * review. An incomplete file is finished first.
 *
 * Depends on the RLS policies + get_doctor_busy_slots RPC in
 * docs/BOOKING_DB.sql. Until those are applied through Lovable, saves and
 * availability fail with a bilingual error instead of pretending to work.
 */

type BusySlotsRpc = (
  fn: "get_doctor_busy_slots",
  args: { _doctor_id: string; _from: string; _to: string },
) => Promise<{ data: { starts_at: string }[] | null; error: { message: string } | null }>;

async function fetchBusySlots(doctorId: string): Promise<string[]> {
  const { from, to } = bookingWindow(new Date());
  // The RPC is not in the generated types yet; cast to its known shape.
  const rpc = supabase.rpc.bind(supabase) as unknown as BusySlotsRpc;
  const { data, error } = await rpc("get_doctor_busy_slots", {
    _doctor_id: doctorId,
    _from: from,
    _to: to,
  });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.starts_at);
}

const SLOT_TAKEN = "هذا الوقت لم يعد متاحاً. اختاري وقتاً آخر.";

// "department" is a general visit; anything else is a service id.
const DEPARTMENT = "department";

export function BookingFlow({
  step: asked,
  userId,
  accountName,
  patient,
  doctors,
  services,
  upcoming,
  onChanged,
}: {
  step: BookingStep | undefined;
  userId: string;
  accountName: string;
  patient: PatientView | null;
  doctors: DoctorView[];
  services: ServiceView[];
  upcoming: AppointmentView[];
  onChanged: () => void;
}) {
  const { language, t } = usePreferences();
  const navigate = useNavigate();

  const [savedPatientId, setSavedPatientId] = useState<string | null>(null);
  const patientId = patient?.id ?? savedPatientId;
  const needsProfile = !savedPatientId && !(patient && isProfileComplete(patient));

  const [reason, setReason] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<BookingSlot | null>(null);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<{ startsAt: string; type: string; doctor: string } | null>(
    null,
  );

  const service = services.find((s) => s.id === reason) ?? null;
  const doctor = doctors.find((d) => d.id === doctorId) ?? null;
  const answered = {
    reason: reason === DEPARTMENT || !!service,
    doctor: !!doctor,
    time: !!slot,
  };
  const step = resolveStep(asked, answered);

  const go = (next: BookingStep) => {
    setError(null);
    void navigate({ to: "/patient", search: { view: "book", step: next } });
  };

  const busyQuery = useQuery({
    queryKey: ["clinic", "busy-slots", doctorId],
    queryFn: () => fetchBusySlots(doctorId!),
    enabled: !!doctorId,
  });

  // Days with clinic hours. Her own visits block those times too.
  const days = useMemo(() => {
    if (!doctor || !busyQuery.data) return [];
    return openDays(
      doctor.schedule,
      [...busyQuery.data, ...upcoming.map((a) => a.startsAt)],
      new Date(),
    );
  }, [doctor, busyQuery.data, upcoming]);
  const hasRoom = days.some((day) => day.slots.length > 0);

  // Her own doctor first; doctors with no clinic hours last.
  const sortedDoctors = useMemo(() => {
    const rank = (d: DoctorView) =>
      d.schedule.length === 0 ? 2 : d.id === patient?.doctorId ? 0 : 1;
    return [...doctors].sort((a, b) => rank(a) - rank(b));
  }, [doctors, patient?.doctorId]);

  // Each screen replaces the last, so move focus to its question.
  const heading = useRef<HTMLHeadingElement>(null);
  const screen = booked ? "done" : needsProfile ? "profile" : step;
  const lastScreen = useRef(screen);
  useEffect(() => {
    if (lastScreen.current === screen) return;
    lastScreen.current = screen;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [screen]);

  function chooseReason(id: string) {
    setReason(id);
    go(!doctor ? "doctor" : !slot ? "time" : "review");
  }
  function chooseDoctor(id: string) {
    if (id !== doctorId) {
      setDoctorId(id);
      setDate(null);
      setSlot(null);
    }
    go(id === doctorId && slot ? "review" : "time");
  }
  function slotTaken() {
    setSlot(null);
    void busyQuery.refetch();
    go("time");
    setError(SLOT_TAKEN);
  }

  async function confirm() {
    if (!patientId || !doctor || !slot || !answered.reason) return;
    if (new Date(slot.startsAt).getTime() <= Date.now()) return slotTaken();
    setBooking(true);
    setError(null);
    const type = appointmentTypeForPurpose(service?.name ?? null);
    const { error: failure } = await supabase.from("appointments").insert({
      patient_id: patientId,
      doctor_id: doctor.id,
      starts_at: slot.startsAt,
      type,
    });
    if (failure) {
      setBooking(false);
      if (failure.code === "23505") return slotTaken();
      setError("تعذر إتمام الحجز. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع إدارة القسم.");
      return;
    }
    // Best effort: point the file at the booked doctor and the next visit.
    await supabase
      .from("patients")
      .update({ doctor_id: doctor.id, next_visit: nextVisitDate(upcoming, slot.startsAt) })
      .eq("id", patientId)
      .then(
        () => undefined,
        () => undefined,
      );
    setBooking(false);
    setBooked({ startsAt: slot.startsAt, type, doctor: doctor.name });
    setReason(null);
    setDoctorId(null);
    setDate(null);
    setSlot(null);
    onChanged();
  }

  if (booked) {
    return (
      <Focus
        eyebrow={t("تم تأكيد حجزك.")}
        title={
          <span ref={heading} tabIndex={-1} className="outline-none">
            {formatDay(booked.startsAt, language)}
          </span>
        }
        art={<ConfirmArt />}
        action={
          <>
            <Button asChild size="lg">
              <Link to="/patient" search={{ view: "visits" }}>
                {t("زياراتي")}
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setBooked(null);
                go("reason");
              }}
            >
              {t("حجز موعد آخر")}
            </Button>
          </>
        }
      >
        <p>
          {formatTime(booked.startsAt, language)} {t("مع")} {t(booked.doctor)}
        </p>
        <p>{t(booked.type)}</p>
      </Focus>
    );
  }

  if (needsProfile) {
    return (
      <div className="max-w-3xl">
        <Question ref={heading} title="ملفك أولاً">
          {t("أكملي بياناتك مرة واحدة حتى يعرف الطبيب حالتك بدقة قبل الزيارة.")}
        </Question>
        <ProfileForm
          userId={userId}
          accountName={accountName}
          patient={patient}
          submitLabel="حفظ الملف والمتابعة للحجز"
          onSaved={(id) => {
            setSavedPatientId(id);
            onChanged();
          }}
        />
      </div>
    );
  }

  const reasonLabel =
    reason === DEPARTMENT ? t(DEPARTMENT_VISIT_PURPOSE) : service ? t(service.name) : null;
  const timeLabel = slot
    ? `${formatDay(slot.startsAt, language)}، ${formatTime(slot.startsAt, language)}`.replace(
        "،",
        language === "ar" ? "،" : ",",
      )
    : null;
  const summary: { step: BookingStep; label: string; value: string | null }[] = [
    { step: "reason", label: "سبب الزيارة", value: reasonLabel },
    { step: "doctor", label: "الطبيب", value: doctor ? t(doctor.name) : null },
    { step: "time", label: "الوقت", value: timeLabel },
  ];
  const back = { reason: null, doctor: "reason", time: "doctor", review: "time" } as const;
  const previous = back[step];

  return (
    <div className={cn("grid gap-x-14", step !== "review" && "xl:grid-cols-[minmax(0,1fr)_17rem]")}>
      <div className="min-w-0">
        {previous && (
          <Button variant="ghost" className="-ms-3 mb-3 px-3" onClick={() => go(previous)}>
            <ArrowLeft className="rtl:rotate-180" aria-hidden />
            {t("رجوع")}
          </Button>
        )}
        {error && (
          <Notice tone="error" className="mb-6">
            {t(error)}
          </Notice>
        )}

        {step === "reason" && (
          <>
            <Question ref={heading} title="ما سبب زيارتك؟" />
            <button
              type="button"
              aria-pressed={reason === DEPARTMENT}
              onClick={() => chooseReason(DEPARTMENT)}
              className={cn(
                "petal-host petal-corner grid w-full items-center gap-6 border-2 bg-panel p-6 text-start transition-colors sm:grid-cols-[1.6fr_1fr] sm:p-8",
                reason === DEPARTMENT
                  ? "border-primary"
                  : "border-transparent hover:border-petal-soft",
              )}
            >
              <span>
                <span className="type-page block">{t(DEPARTMENT_VISIT_PURPOSE)}</span>
                <span className="mt-2 block text-lg">
                  {t("الاختيار المناسب لأول زيارة، أو إذا لم تكوني متأكدة مما تحتاجين.")}
                </span>
                <PetalMark open={reason === DEPARTMENT} className="mt-4 h-5 w-8" />
              </span>
              <ConsultArt className="mx-auto hidden max-w-48 sm:block" />
            </button>
            {services.length > 0 && (
              <>
                <h2 className="type-section mb-2 mt-10">{t("أو خدمة محددة")}</h2>
                <Surface>
                  <ul>
                    {services.map((s) => (
                      <OptionRow
                        key={s.id}
                        selected={reason === s.id}
                        onClick={() => chooseReason(s.id)}
                        title={t(s.name)}
                        end={egp(s.price, language)}
                      />
                    ))}
                  </ul>
                </Surface>
              </>
            )}
          </>
        )}

        {step === "doctor" && (
          <>
            <Question ref={heading} title="مع أي طبيب؟" />
            {doctors.length === 0 ? (
              <DataEmpty message="لا يوجد أطباء متاحون للحجز حالياً." />
            ) : (
              <Surface>
                <ul>
                  {sortedDoctors.map((d) => (
                    <OptionRow
                      key={d.id}
                      selected={doctorId === d.id}
                      disabled={d.schedule.length === 0}
                      onClick={() => chooseDoctor(d.id)}
                      title={t(d.name)}
                      start={<Initial name={t(d.name)} />}
                    >
                      <span className="block">
                        {t(d.specialty)}
                        {d.id === patient?.doctorId && ` · ${t("الطبيب المعالج")}`}
                      </span>
                      <span className="block">
                        {d.schedule.length === 0
                          ? t("لا توجد مواعيد عيادة مسجلة.")
                          : [...new Set(d.schedule.map((s) => t(s.day)))].join(
                              language === "ar" ? "، " : ", ",
                            )}
                      </span>
                    </OptionRow>
                  ))}
                </ul>
              </Surface>
            )}
          </>
        )}

        {step === "time" && (
          <>
            <Question ref={heading} title="متى يناسبك؟" />
            {busyQuery.isPending ? (
              <DataLoading bare />
            ) : busyQuery.isError ? (
              <DataError onRetry={() => void busyQuery.refetch()} />
            ) : !hasRoom ? (
              <DataEmpty
                message="لا توجد مواعيد متاحة لهذا الطبيب خلال الأيام الأربعة عشر القادمة."
                action={
                  <Button variant="outline" onClick={() => go("doctor")}>
                    {t("اختاري طبيباً آخر")}
                  </Button>
                }
              />
            ) : (
              <SlotPicker
                days={days}
                date={date}
                onDate={setDate}
                startsAt={slot?.startsAt}
                onSlot={(picked) => {
                  setSlot(picked);
                  go("review");
                }}
              />
            )}
          </>
        )}

        {step === "review" && slot && doctor && (
          <div className="max-w-3xl">
            <Question ref={heading} title="راجعي موعدك" />
            <ul className="border-b">
              {summary.map((item) => (
                <li
                  key={item.step}
                  className="flex items-center justify-between gap-4 border-t py-5"
                >
                  <div className="min-w-0">
                    <p className="text-muted-foreground">{t(item.label)}</p>
                    <p className="type-section mt-1 sm:text-2xl">{item.value}</p>
                    {item.step === "reason" && service && (
                      <p className="mt-1 text-muted-foreground">{egp(service.price, language)}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => go(item.step)}
                    aria-label={`${t("تغيير")}: ${t(item.label)}`}
                  >
                    {t("تغيير")}
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              size="lg"
              className="mt-8 w-full sm:w-auto"
              loading={booking}
              onClick={() => void confirm()}
            >
              {t(booking ? "جاري تأكيد الحجز..." : "تأكيد الحجز")}
            </Button>
          </div>
        )}
      </div>

      {step !== "review" && (
        <aside className="hidden xl:block">
          <div className="sticky top-10">
            {/* Opens a little with every answer. */}
            <ZahraaFlower bloom={0.12 + Object.values(answered).filter(Boolean).length * 0.3} />
            <dl className="mt-4">
              {summary
                .filter((item) => item.value)
                .map((item) => (
                  <div key={item.step} className="border-t py-3">
                    <dt className="text-sm text-muted-foreground">{t(item.label)}</dt>
                    <dd className="font-semibold">{item.value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </aside>
      )}
    </div>
  );
}

function Question({
  ref,
  title,
  children,
}: {
  ref: React.Ref<HTMLHeadingElement>;
  title: string;
  children?: ReactNode;
}) {
  const { t } = usePreferences();
  return (
    <div className="mb-8">
      <h1 ref={ref} tabIndex={-1} className="type-title outline-none">
        {t(title)}
      </h1>
      {children && <p className="mt-3 max-w-prose text-lg text-muted-foreground">{children}</p>}
    </div>
  );
}

/** One large tappable answer in a divided list. */
function OptionRow({
  selected,
  title,
  start,
  end,
  children,
  ...props
}: {
  selected: boolean;
  title: string;
  start?: ReactNode;
  end?: ReactNode;
  children?: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <li className="border-t last:border-b">
      <button
        type="button"
        aria-pressed={selected}
        className="petal-host group flex min-h-16 w-full items-center gap-4 py-4 text-start disabled:cursor-not-allowed disabled:opacity-60"
        {...props}
      >
        {start}
        <span className="min-w-0 flex-1">
          <span className="type-section block transition-colors group-enabled:group-hover:text-primary">
            {title}
          </span>
          {children && <span className="mt-1 block text-muted-foreground">{children}</span>}
        </span>
        {selected && <PetalMark open className="h-5 w-8" />}
        {end && <span className="shrink-0 font-semibold tabular-nums">{end}</span>}
        <ArrowRight className="size-5 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden />
      </button>
    </li>
  );
}
