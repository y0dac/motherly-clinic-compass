import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { DetailList } from "@/components/dashboard/DashboardShell";
import { VitalsStrip } from "@/components/dashboard/pieces";
import { DataEmpty } from "@/components/DataState";
import { ProfileForm } from "@/components/patient/ProfileForm";
import { usePreferences } from "@/components/Preferences";
import { VitalsForm } from "@/components/staff/forms";
import { useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { egp } from "@/data/clinic";
import { statusNeedsPregnancyWeek } from "@/lib/booking";
import { billDue, type PatientView } from "@/lib/clinic-data";
import { formatDay, formatNumber, formatTime } from "@/lib/format";
import { splitVisits } from "@/lib/visits";

/** One patient's file in the side panel, with the actions this page allows. */
export function PatientFile({ patient: p }: { patient: PatientView }) {
  const { language, t } = usePreferences();
  const { role, data, openPanel } = useStaff();
  const client = useQueryClient();
  const [mode, setMode] = useState<"file" | "details" | "vitals">("file");
  const missing = t("غير مسجل");

  if (mode === "vitals") return <VitalsForm patient={p} onDone={() => setMode("file")} />;
  if (mode === "details")
    return (
      <ProfileForm
        userId=""
        accountName=""
        patient={p}
        staff={{ doctors: data.doctors }}
        submitLabel="حفظ الملف"
        onCancel={() => setMode("file")}
        onSaved={() => {
          toast.success(t("تم حفظ الملف."));
          void client.invalidateQueries({ queryKey: ["clinic"] });
          setMode("file");
        }}
      />
    );

  const { upcoming, past } = splitVisits(
    data.appointments.filter((a) => a.patientId === p.id),
    new Date(),
  );
  const visits = [...upcoming, ...past].slice(0, 6);
  const due = billDue(p.bills);

  return (
    <div>
      <p className="text-lg">
        {t(p.status)}
        {p.pregnancyWeek != null &&
          statusNeedsPregnancyWeek(p.status) &&
          ` · ${t("الأسبوع")} ${formatNumber(p.pregnancyWeek, language)}`}
        {p.room && ` · ${t(p.room)}`}
      </p>
      {p.phone && (
        <a
          href={`tel:${p.phone}`}
          className="inline-block py-1 font-semibold underline underline-offset-4 hover:text-primary"
        >
          <bdi>{p.phone}</bdi>
        </a>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {role === "nurse" ? (
          <>
            <Button onClick={() => setMode("vitals")}>{t("تسجيل العلامات الحيوية")}</Button>
            <Button variant="outline" onClick={() => openPanel({ kind: "task", patientId: p.id })}>
              {t("إضافة مهمة")}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => openPanel({ kind: "appointment", patientId: p.id })}>
              {t("إضافة موعد")}
            </Button>
            <Button variant="outline" onClick={() => setMode("details")}>
              {t("تعديل البيانات")}
            </Button>
            <Button variant="outline" onClick={() => setMode("vitals")}>
              {t("تسجيل العلامات الحيوية")}
            </Button>
            {role === "admin" && (
              <Button
                variant="outline"
                onClick={() => openPanel({ kind: "bill", patientId: p.id })}
              >
                {t("إضافة فاتورة")}
              </Button>
            )}
          </>
        )}
      </div>

      <Group title="التاريخ المرضي">
        <p>
          <b>{t("الحساسية")}:</b> {t(p.allergies || "لا يوجد")}
        </p>
        <p className="mt-1 whitespace-pre-line">{p.history ? t(p.history) : missing}</p>
      </Group>
      <Group title="آخر قراءة للعلامات الحيوية">
        <VitalsStrip vitals={p.vitals} />
      </Group>
      <Group title="بيانات شخصية">
        <DetailList
          items={[
            {
              label: "السن",
              value: p.age != null ? `${formatNumber(p.age, language)} ${t("سنة")}` : missing,
            },
            { label: "فصيلة الدم", value: <bdi>{p.bloodType ?? missing}</bdi> },
            {
              label: "الطبيب المعالج",
              value: p.doctorName ? t(p.doctorName) : t("لا يوجد طبيب معيّن بعد"),
            },
          ]}
        />
      </Group>
      <Group title="الزيارات">
        {visits.length === 0 ? (
          <DataEmpty message="لا توجد مواعيد بعد." />
        ) : (
          <ul>
            {visits.map((v) => (
              <li key={v.id} className="border-t py-3 last:border-b">
                <p className="font-semibold">
                  {formatDay(v.startsAt, language)} {formatTime(v.startsAt, language)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t(v.type)}
                  {v.doctorName && ` · ${t(v.doctorName)}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Group>
      {role !== "nurse" && (
        <Group title="الفواتير">
          {p.bills.length === 0 ? (
            <DataEmpty message="لا توجد فواتير بعد." />
          ) : (
            <>
              <ul>
                {p.bills.map((b) => (
                  <li key={b.id} className="flex justify-between gap-4 border-t py-3 last:border-b">
                    <span>
                      {t(b.service)}
                      <span className="block text-sm text-muted-foreground">
                        {t(b.paid ? "مدفوع" : "غير مدفوع")}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{egp(b.price, language)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 font-bold">
                {t("المتبقي")}: {egp(due, language)}
              </p>
            </>
          )}
        </Group>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { t } = usePreferences();
  return (
    <section className="mt-9">
      <h3 className="type-section mb-2">{t(title)}</h3>
      {children}
    </section>
  );
}
