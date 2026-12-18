import { useState } from "react";
import { Field } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PatientView } from "@/lib/clinic-data";
import { searchPatients } from "@/lib/staff";

/** Find one patient by typing. Shows who is chosen, with a way to change it. */
export function PatientPicker({
  patients,
  value,
  onChange,
}: {
  patients: PatientView[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const { t } = usePreferences();
  const [text, setText] = useState("");
  const chosen = patients.find((p) => p.id === value);
  if (chosen) {
    return (
      <div className="flex items-center justify-between gap-4 border-y py-3">
        <p className="type-section">{t(chosen.name)}</p>
        <Button variant="ghost" onClick={() => onChange(null)}>
          {t("تغيير")}
        </Button>
      </div>
    );
  }
  const found = searchPatients(patients, text, { translate: t }).slice(0, 5);
  return (
    <div>
      <Field label={t("المريضة")}>
        <Input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("الاسم أو الهاتف أو الغرفة")}
        />
      </Field>
      <ul className="mt-2">
        {found.map((p) => (
          <li key={p.id} className="border-b">
            <button
              type="button"
              onClick={() => onChange(p.id)}
              className="flex min-h-12 w-full items-center justify-between gap-4 text-start transition-colors hover:text-primary"
            >
              <span className="font-semibold">{t(p.name)}</span>
              <bdi className="text-sm text-muted-foreground">{p.phone}</bdi>
            </button>
          </li>
        ))}
      </ul>
      {found.length === 0 && (
        <p className="py-3 text-muted-foreground">{t("لا توجد مريضة بهذا البحث.")}</p>
      )}
    </div>
  );
}
