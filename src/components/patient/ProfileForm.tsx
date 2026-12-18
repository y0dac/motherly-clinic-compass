import { useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Field, NativeSelect, focusFirstInvalid } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  BLOOD_TYPES,
  PATIENT_STATUSES,
  statusNeedsPregnancyWeek,
  validateProfileInput,
  type ProfileFormErrors,
  type ProfileFormInput,
} from "@/lib/booking";
import type { DoctorView, PatientView } from "@/lib/clinic-data";

/** A patient's file. With `staff`, room and doctor are editable and only the name is required. */
export function ProfileForm({
  userId,
  accountName,
  patient,
  submitLabel,
  staff,
  onSaved,
  onCancel,
}: {
  userId: string;
  accountName: string;
  patient: PatientView | null;
  submitLabel: string;
  staff?: { doctors: DoctorView[] };
  onSaved: (patientId: string) => void;
  onCancel?: () => void;
}) {
  const { t } = usePreferences();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<ProfileFormInput>({
    name: patient?.name ?? accountName,
    phone: patient?.phone ?? "",
    age: patient?.age != null ? String(patient.age) : "",
    bloodType: patient?.bloodType ?? "",
    status: patient?.status ?? "متابعة حمل",
    pregnancyWeek: patient?.pregnancyWeek != null ? String(patient.pregnancyWeek) : "",
    allergies: patient?.allergies ?? "لا يوجد",
    history: patient?.history ?? "",
  });
  const [room, setRoom] = useState(patient?.room ?? "");
  const [doctorId, setDoctorId] = useState(patient?.doctorId ?? "");
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateProfileInput(form);
    if (staff) {
      // Staff can save a file that is still being completed.
      for (const key of ["phone", "age", "bloodType", "pregnancyWeek"] as const)
        if (!form[key].trim()) delete found[key];
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Let the inline errors render, then focus the first invalid field.
      requestAnimationFrame(() => formRef.current && focusFirstInvalid(formRef.current));
      return;
    }
    setSaving(true);
    setFailed(false);
    const row = {
      name: form.name.trim(),
      phone: form.phone.trim() || null,
      age: form.age ? Number(form.age) : null,
      blood_type: form.bloodType || null,
      status: form.status,
      pregnancy_week:
        statusNeedsPregnancyWeek(form.status) && form.pregnancyWeek
          ? Number(form.pregnancyWeek)
          : null,
      allergies: form.allergies.trim() || "لا يوجد",
      history: form.history.trim(),
      ...(staff ? { room: room.trim() || null, doctor_id: doctorId || null } : {}),
    };
    try {
      // Ask for the row back: an update the database silently refuses returns none.
      const { data, error } = patient
        ? await supabase.from("patients").update(row).eq("id", patient.id).select("id").single()
        : await supabase
            .from("patients")
            .insert({ ...row, user_id: userId })
            .select("id")
            .single();
      if (error) throw error;
      onSaved(data.id);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof ProfileFormInput, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const invalid = (key: keyof ProfileFormInput) => ({
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `profile-${key}-error` : undefined,
  });
  const field = (
    key: keyof ProfileFormInput,
    label: string,
    input: ReactNode,
    className?: string,
  ) => (
    <Field
      label={t(label)}
      error={errors[key]}
      errorId={`profile-${key}-error`}
      {...(className ? { className } : {})}
    >
      {input}
    </Field>
  );
  const text = (key: keyof ProfileFormInput, props: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Input
      {...props}
      {...invalid(key)}
      value={form[key]}
      onChange={(e) => set(key, e.target.value)}
    />
  );

  return (
    <form ref={formRef} onSubmit={save} noValidate className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
      {field("name", "الاسم الكامل", text("name", { autoComplete: "name" }))}
      {field(
        "phone",
        "رقم الهاتف",
        text("phone", { type: "tel", inputMode: "tel", dir: "ltr", autoComplete: "tel" }),
      )}
      {field(
        "age",
        "السن",
        text("age", { type: "number", inputMode: "numeric", min: 10, max: 80 }),
      )}
      {field(
        "bloodType",
        "فصيلة الدم",
        <NativeSelect
          value={form.bloodType}
          onChange={(e) => set("bloodType", e.target.value)}
          {...invalid("bloodType")}
        >
          <option value="">{t("اختر")}</option>
          {BLOOD_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </NativeSelect>,
      )}
      {field(
        "status",
        "الحالة",
        <NativeSelect value={form.status} onChange={(e) => set("status", e.target.value)}>
          {PATIENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(status)}
            </option>
          ))}
        </NativeSelect>,
      )}
      {statusNeedsPregnancyWeek(form.status) &&
        field(
          "pregnancyWeek",
          "أسبوع الحمل",
          text("pregnancyWeek", { type: "number", inputMode: "numeric", min: 1, max: 42 }),
        )}
      {staff && (
        <>
          <Field label={t("الطبيب المعالج")}>
            <NativeSelect value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">{t("لا يوجد طبيب معيّن بعد")}</option>
              {staff.doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(d.name)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("الغرفة")}>
            <Input value={room} onChange={(e) => setRoom(e.target.value)} />
          </Field>
        </>
      )}
      {field("allergies", "الحساسية", text("allergies"))}
      {field(
        "history",
        "التاريخ المرضي",
        <Textarea value={form.history} onChange={(e) => set("history", e.target.value)} rows={3} />,
        "sm:col-span-2",
      )}
      {failed && (
        <Notice tone="error" className="sm:col-span-2">
          {t("تعذر حفظ الملف. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع إدارة القسم.")}
        </Notice>
      )}
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" size="lg" loading={saving}>
          {t(saving ? "جاري الحفظ..." : submitLabel)}
        </Button>
        {onCancel && (
          <Button variant="outline" size="lg" onClick={onCancel}>
            {t("إلغاء")}
          </Button>
        )}
      </div>
    </form>
  );
}
