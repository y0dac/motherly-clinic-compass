import { useMemo, useState } from "react";
import { DataEmpty } from "@/components/DataState";
import { Field, NativeSelect } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { SlotPicker } from "@/components/SlotPicker";
import { PatientPicker } from "@/components/staff/PatientPicker";
import { useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { DEPARTMENT_VISIT_PURPOSE } from "@/lib/booking";
import { cancelAppointment, saveAppointment, useAction } from "@/lib/clinic-actions";
import type { AppointmentView } from "@/lib/clinic-data";
import { formatDay, formatTime } from "@/lib/format";
import { openDays } from "@/lib/visits";

/** Add an appointment, or move, change or cancel the one given. */
export function AppointmentForm({
  appointment,
  patientId: startPatient,
  doctorId: startDoctor,
}: {
  appointment?: AppointmentView;
  patientId?: string | undefined;
  doctorId?: string | undefined;
}) {
  const { language, t } = usePreferences();
  const { data, close } = useStaff();
  const [patientId, setPatientId] = useState(appointment?.patientId ?? startPatient ?? null);
  const [doctorId, setDoctorId] = useState(
    appointment?.doctorId ??
      startDoctor ??
      data.patients.find((p) => p.id === startPatient)?.doctorId ??
      data.doctors[0]?.id ??
      "",
  );
  const [type, setType] = useState(appointment?.type ?? DEPARTMENT_VISIT_PURPOSE);
  const [date, setDate] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(appointment?.startsAt ?? null);
  const [confirming, setConfirming] = useState(false);

  const save = useAction(saveAppointment, {
    success: appointment ? "تم تعديل الموعد." : "تمت إضافة الموعد.",
    onDone: close,
  });
  const cancel = useAction(cancelAppointment, { success: "تم إلغاء الموعد.", onDone: close });

  const doctor = data.doctors.find((d) => d.id === doctorId);
  const days = useMemo(
    () =>
      openDays(
        doctor?.schedule ?? [],
        data.appointments
          .filter(
            (a) =>
              a.id !== appointment?.id && (a.doctorId === doctorId || a.patientId === patientId),
          )
          .map((a) => a.startsAt),
        new Date(),
      ),
    [doctor, data.appointments, appointment?.id, doctorId, patientId],
  );
  // A time someone else has just taken must not stay chosen.
  const stillOpen =
    (startsAt === appointment?.startsAt && doctorId === appointment?.doctorId) ||
    days.some((day) => day.slots.some((slot) => slot.startsAt === startsAt));
  const types = [...new Set([DEPARTMENT_VISIT_PURPOSE, ...data.services.map((s) => s.name), type])];

  return (
    <div className="grid gap-6">
      {appointment ? (
        <p className="text-lg">
          <b>{t(appointment.patientName)}</b>
          <br />
          {formatDay(appointment.startsAt, language)} {formatTime(appointment.startsAt, language)}
        </p>
      ) : (
        <PatientPicker patients={data.patients} value={patientId} onChange={setPatientId} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("الطبيب")}>
          <NativeSelect
            value={doctorId}
            onChange={(e) => {
              setDoctorId(e.target.value);
              setStartsAt(null);
              setDate(null);
            }}
          >
            {data.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {t(d.name)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("سبب الزيارة")}>
          <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
            {types.map((name) => (
              <option key={name} value={name}>
                {t(name)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <div>
        {days.some((day) => day.slots.length > 0) ? (
          <SlotPicker
            days={days}
            date={date}
            onDate={setDate}
            startsAt={startsAt}
            onSlot={(slot) => setStartsAt(slot.startsAt)}
          />
        ) : (
          <DataEmpty message="لا توجد مواعيد متاحة لهذا الطبيب خلال الأيام الأربعة عشر القادمة." />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        <Button
          size="lg"
          loading={save.isPending}
          disabled={!patientId || !doctorId || !startsAt || !stillOpen || cancel.isPending}
          onClick={() =>
            save.mutate({
              id: appointment?.id,
              patientId: patientId!,
              doctorId,
              startsAt: startsAt!,
              type,
            })
          }
        >
          {t("حفظ الموعد")}
        </Button>
        {appointment && !confirming && (
          <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
            {t("إلغاء الموعد")}
          </Button>
        )}
      </div>
      {appointment && confirming && (
        <div role="alert" className="grid gap-4 rounded-md bg-muted p-5">
          <p className="font-semibold">{t("سيُحذف هذا الموعد من جدول الطبيب ومن صفحة المريضة.")}</p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="destructive"
              loading={cancel.isPending}
              onClick={() => cancel.mutate(appointment.id)}
            >
              {t("نعم، إلغاء الموعد")}
            </Button>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t("الاحتفاظ بالموعد")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
