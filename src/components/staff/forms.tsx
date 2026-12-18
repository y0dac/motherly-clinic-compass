import { useState, type FormEvent } from "react";
import { Field, NativeSelect, focusFirstInvalid } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { PatientPicker } from "@/components/staff/PatientPicker";
import { useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, cairoDateString, cairoWallTimeToUtcIso } from "@/lib/booking";
import {
  addBill,
  addTask,
  parsePrice,
  parseVitals,
  saveVitals,
  useAction,
  type VitalsForm as VitalsInput,
} from "@/lib/clinic-actions";
import type { PatientView } from "@/lib/clinic-data";

export function TaskForm({ patientId: start }: { patientId?: string | undefined }) {
  const { t } = usePreferences();
  const { data, close } = useStaff();
  const [patientId, setPatientId] = useState(start ?? null);
  const [task, setTask] = useState("");
  const [day, setDay] = useState(0);
  const [time, setTime] = useState("");
  const add = useAction(addTask, { success: "تمت إضافة المهمة.", onDone: close });

  function submit(event: FormEvent) {
    event.preventDefault();
    const date = addDays(cairoDateString(new Date()), day);
    add.mutate({ patientId: patientId!, task, dueAt: cairoWallTimeToUtcIso(date, time) });
  }
  return (
    <form className="grid gap-6" onSubmit={submit}>
      <PatientPicker patients={data.patients} value={patientId} onChange={setPatientId} />
      <Field label={t("المهمة")}>
        <Input required value={task} onChange={(e) => setTask(e.target.value)} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("اليوم المطلوب")}>
          <NativeSelect value={day} onChange={(e) => setDay(Number(e.target.value))}>
            <option value={0}>{t("لليوم")}</option>
            <option value={1}>{t("للغد")}</option>
          </NativeSelect>
        </Field>
        <Field label={t("الوقت")}>
          <Input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <Button
        type="submit"
        size="lg"
        className="justify-self-start"
        loading={add.isPending}
        disabled={!patientId || !task.trim() || !time}
      >
        {t("إضافة المهمة")}
      </Button>
    </form>
  );
}

export function BillForm({ patientId: start }: { patientId?: string | undefined }) {
  const { t } = usePreferences();
  const { data, close } = useStaff();
  const [patientId, setPatientId] = useState(start ?? null);
  const [serviceId, setServiceId] = useState("");
  const [price, setPriceText] = useState("");
  const add = useAction(addBill, { success: "تمت إضافة الفاتورة.", onDone: close });
  const service = data.services.find((s) => s.id === serviceId);
  const amount = parsePrice(price);

  function submit(event: FormEvent) {
    event.preventDefault();
    add.mutate({ patientId: patientId!, service: service!.name, price: amount! });
  }
  return (
    <form className="grid gap-6" onSubmit={submit}>
      <PatientPicker patients={data.patients} value={patientId} onChange={setPatientId} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("الخدمة")}>
          <NativeSelect
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value);
              const chosen = data.services.find((s) => s.id === e.target.value);
              setPriceText(chosen ? String(chosen.price) : "");
            }}
          >
            <option value="">{t("اختر")}</option>
            {data.services.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("السعر بالجنيه")}>
          <Input
            inputMode="decimal"
            dir="ltr"
            value={price}
            onChange={(e) => setPriceText(e.target.value)}
          />
        </Field>
      </div>
      <Button
        type="submit"
        size="lg"
        className="justify-self-start"
        loading={add.isPending}
        disabled={!patientId || !service || !amount}
      >
        {t("إضافة الفاتورة")}
      </Button>
    </form>
  );
}

const vitalFields: { key: keyof VitalsInput; label: string }[] = [
  { key: "bp", label: "الضغط" },
  { key: "pulse", label: "النبض" },
  { key: "temp", label: "الحرارة" },
  { key: "weight", label: "الوزن بالكيلوجرام" },
];

export function VitalsForm({ patient, onDone }: { patient: PatientView; onDone: () => void }) {
  const { t } = usePreferences();
  const { bp, pulse, temp, weight } = patient.vitals;
  const [form, setForm] = useState<VitalsInput>({
    bp: bp ?? "",
    pulse: pulse?.toString() ?? "",
    temp: temp?.toString() ?? "",
    weight: weight?.toString() ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof VitalsInput, string>>>({});
  const save = useAction(saveVitals, { success: "تم حفظ العلامات الحيوية.", onDone });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const { values, errors: found } = parseVitals(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => focusFirstInvalid(element));
      return;
    }
    save.mutate({ patientId: patient.id, vitals: values });
  }
  return (
    <form className="grid gap-5 sm:grid-cols-2" onSubmit={submit} noValidate>
      {vitalFields.map(({ key, label }) => (
        <Field
          key={key}
          label={t(label)}
          error={errors[key]}
          errorId={`vitals-${key}-error`}
          {...(key === "bp" ? { hint: t("مثال: 120/80") } : {})}
        >
          <Input
            inputMode={key === "bp" ? "text" : "decimal"}
            dir="ltr"
            value={form[key]}
            onChange={(e) => {
              setForm((f) => ({ ...f, [key]: e.target.value }));
              setErrors(({ [key]: _, ...rest }) => rest);
            }}
            aria-invalid={!!errors[key]}
            aria-describedby={errors[key] ? `vitals-${key}-error` : undefined}
            className="h-14 text-xl sm:text-xl"
          />
        </Field>
      ))}
      <p className="text-sm text-muted-foreground sm:col-span-2">
        {t("تُحفظ آخر قراءة فقط، وتحل محل القراءة السابقة.")}
      </p>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" size="lg" loading={save.isPending}>
          {t("حفظ القراءة")}
        </Button>
        <Button variant="outline" size="lg" onClick={onDone}>
          {t("رجوع")}
        </Button>
      </div>
    </form>
  );
}
