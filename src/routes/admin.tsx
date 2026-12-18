import { createFileRoute, Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CalendarArt } from "@/components/art/scenes";
import { Bars } from "@/components/dashboard/Bars";
import { Focus, Section } from "@/components/dashboard/DashboardShell";
import { parseView, type ViewOf } from "@/components/dashboard/views";
import { Sheet, Surface } from "@/components/dashboard/Surface";
import { DataEmpty } from "@/components/DataState";
import { Field, NativeSelect } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { AddAppointment, AppointmentList, NextPatient } from "@/components/staff/Appointments";
import { PatientFinder } from "@/components/staff/PatientFinder";
import { StaffPage, useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { egp } from "@/data/clinic";
import { requireRole } from "@/lib/auth";
import { cairoDateString, cairoWallTimeToUtcIso } from "@/lib/booking";
import {
  addHours,
  parsePrice,
  removeHours,
  setBillPaid,
  setPrice,
  useAction,
} from "@/lib/clinic-actions";
import { DAY_ORDER, type DoctorView, type ServiceView } from "@/lib/clinic-data";
import { formatDay, formatNumber, formatTime } from "@/lib/format";
import { isToday } from "@/lib/staff";
import { splitVisits } from "@/lib/visits";

type AdminSearch = { view?: ViewOf<"admin"> | undefined; patient?: string | undefined };

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): AdminSearch => ({
    view: parseView("admin", search["view"]),
    patient: typeof search["patient"] === "string" ? search["patient"] : undefined,
  }),
  // The role lookup is a network call: only on arrival, not on every section change.
  beforeLoad: async ({ cause }) => {
    if (cause !== "stay") await requireRole("admin");
  },
  head: () => ({
    meta: [
      { title: "لوحة الأدمن · زهراء" },
      { name: "description", content: "إدارة الأطباء والتمريض والمرضى والأسعار." },
      { property: "og:title", content: "لوحة الأدمن · زهراء" },
      { property: "og:description", content: "إدارة الأطباء والتمريض والمرضى والأسعار." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { view = "overview", patient } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <StaffPage
      role="admin"
      view={view}
      patientId={patient}
      onPatient={(id) =>
        void navigate({ search: (prev) => ({ ...prev, patient: id }), resetScroll: false })
      }
    >
      {view === "overview" && <Overview />}
      {view === "patients" && <PatientFinder />}
      {view === "appointments" && <Appointments />}
      {view === "billing" && <Billing />}
      {view === "team" && <TeamAndPrices />}
    </StaffPage>
  );
}

function useBills() {
  const { data } = useStaff();
  const bills = data.patients.flatMap((p) =>
    p.bills.map((b) => ({ ...b, patientId: p.id, patientName: p.name })),
  );
  const sum = (paid: boolean) =>
    bills.filter((b) => b.paid === paid).reduce((total, b) => total + b.price, 0);
  return { bills, unpaid: bills.filter((b) => !b.paid), due: sum(false), collected: sum(true) };
}

function Overview() {
  const { language, t } = usePreferences();
  const { data } = useStaff();
  const { due, unpaid } = useBills();
  const today = data.appointments.filter((a) => isToday(a.startsAt, new Date()));
  return (
    <>
      <Focus
        eyebrow={due > 0 ? t("مستحق غير مدفوع") : undefined}
        title={due > 0 ? egp(due, language) : t("كل الفواتير مدفوعة")}
        action={
          due > 0 && (
            <Button asChild size="lg">
              <Link to="/admin" search={{ view: "billing" }}>
                {t("عرض الفواتير غير المدفوعة")}
              </Link>
            </Button>
          )
        }
      >
        {due > 0 && (
          <p>
            {t("عدد الفواتير")}: {formatNumber(unpaid.length, language)}
          </p>
        )}
      </Focus>
      <Section title="مواعيد اليوم" action={<AddAppointment />}>
        {today.length > 0 ? (
          <AppointmentList items={today} showDoctor />
        ) : (
          <DataEmpty message="لا توجد مواعيد اليوم." />
        )}
      </Section>
      <Section title="المريضات حالياً لكل طبيب">
        <Sheet>
          <Bars
            items={data.doctors.map((d) => {
              const count = data.patients.filter((p) => p.doctorId === d.id).length;
              return {
                id: d.id,
                label: t(d.name),
                value: count,
                display: formatNumber(count, language),
              };
            })}
          />
        </Sheet>
      </Section>
    </>
  );
}

function Appointments() {
  const { language, t } = usePreferences();
  const { data } = useStaff();
  const [doctorId, setDoctorId] = useState("");
  const { upcoming } = splitVisits(
    data.appointments.filter((a) => !doctorId || a.doctorId === doctorId),
    new Date(),
  );
  const days = [...new Set(upcoming.map((a) => cairoDateString(new Date(a.startsAt))))];
  return (
    <>
      {upcoming[0] ? (
        <NextPatient appointment={upcoming[0]} showDoctor />
      ) : (
        <Focus title={t("لا توجد مواعيد قادمة")} art={<CalendarArt />} />
      )}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <NativeSelect
          aria-label={t("الطبيب")}
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          className="w-full sm:w-72"
        >
          <option value="">{t("كل الأطباء")}</option>
          {data.doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {t(d.name)}
            </option>
          ))}
        </NativeSelect>
        <AddAppointment doctorId={doctorId || undefined} />
      </div>
      {days.map((date) => (
        <section key={date} className="mt-8">
          <h2 className="type-section mb-3">{formatDay(date, language)}</h2>
          <AppointmentList
            items={upcoming.filter((a) => cairoDateString(new Date(a.startsAt)) === date)}
            showDoctor={!doctorId}
          />
        </section>
      ))}
    </>
  );
}

function Billing() {
  const { language, t } = usePreferences();
  const { openPanel, openPatient } = useStaff();
  const { bills, unpaid, due, collected } = useBills();
  const pay = useAction(setBillPaid, {
    success: "تم تسجيل الدفع.",
    undo: ({ id, paid }) => setBillPaid({ id, paid: !paid }),
  });
  const services = [...new Set(bills.map((b) => b.service))]
    .map((name) => ({
      name,
      total: bills.filter((b) => b.service === name).reduce((s, b) => s + b.price, 0),
    }))
    .sort((a, b) => b.total - a.total);
  return (
    <>
      <Focus
        eyebrow={due > 0 ? t("مستحق غير مدفوع") : undefined}
        title={due > 0 ? egp(due, language) : t("كل الفواتير مدفوعة")}
        action={
          <Button size="lg" onClick={() => openPanel({ kind: "bill" })}>
            {t("إضافة فاتورة")}
          </Button>
        }
      />
      {unpaid.length > 0 && (
        <Section title="غير مدفوع">
          <Surface>
            <ul>
              {unpaid.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t py-2 last:border-b"
                >
                  <button
                    type="button"
                    onClick={() => openPatient(b.patientId)}
                    className="min-h-14 min-w-0 flex-1 text-start transition-colors hover:text-primary"
                  >
                    <span className="block font-bold">{t(b.patientName)}</span>
                    <span className="block text-sm text-muted-foreground">{t(b.service)}</span>
                  </button>
                  <span className="font-semibold tabular-nums">{egp(b.price, language)}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pay.isPending}
                    loading={pay.isPending && pay.variables.id === b.id}
                    aria-label={`${t("تسجيل الدفع")}: ${t(b.patientName)}، ${t(b.service)}`}
                    onClick={() => pay.mutate({ id: b.id, paid: true })}
                  >
                    {t("تسجيل الدفع")}
                  </Button>
                </li>
              ))}
            </ul>
          </Surface>
        </Section>
      )}
      {bills.length > 0 && (
        <div className="grid gap-x-6 lg:grid-cols-2">
          <Section title="المدفوع والمستحق">
            <Sheet>
              <Bars
                items={[
                  {
                    id: "paid",
                    label: t("مدفوع"),
                    value: collected,
                    display: egp(collected, language),
                  },
                  { id: "due", label: t("غير مدفوع"), value: due, display: egp(due, language) },
                ]}
              />
            </Sheet>
          </Section>
          <Section title="إجمالي الفواتير حسب الخدمة">
            <Sheet>
              <Bars
                items={services.map((s) => ({
                  id: s.name,
                  label: t(s.name),
                  value: s.total,
                  display: egp(s.total, language),
                }))}
              />
            </Sheet>
          </Section>
        </div>
      )}
    </>
  );
}

function TeamAndPrices() {
  const { t } = usePreferences();
  const { data } = useStaff();
  return (
    <>
      <Focus title={t("الأسعار ومواعيد العيادة")}>
        <p>{t("ما تغيّره هنا يظهر للمريضات في صفحة الحجز.")}</p>
      </Focus>
      <Section title="قائمة الأسعار">
        <Surface>
          <ul>
            {data.services.map((s) => (
              <PriceRow key={s.id} service={s} />
            ))}
          </ul>
        </Surface>
      </Section>
      <div className="grid gap-x-6 lg:grid-cols-2">
        {data.doctors.map((d) => (
          <ClinicHours key={d.id} doctor={d} />
        ))}
      </div>
      <Section title="التمريض">
        {data.nurses.length === 0 ? (
          <DataEmpty message="لا يوجد تمريض مسجل بعد." />
        ) : (
          <Surface>
            <ul>
              {data.nurses.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-wrap justify-between gap-x-6 border-t py-4 last:border-b"
                >
                  <span className="font-bold">{t(n.name)}</span>
                  <span className="text-muted-foreground">
                    {[t(n.ward), t(n.shift)].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </Surface>
        )}
      </Section>
    </>
  );
}

function PriceRow({ service }: { service: ServiceView }) {
  const { language, t } = usePreferences();
  const [text, setText] = useState<string | null>(null);
  const save = useAction(setPrice, { success: "تم تحديث السعر.", onDone: () => setText(null) });
  const price = parsePrice(text ?? "");
  return (
    <li className="flex min-h-18 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-3 last:border-b">
      <span className="font-bold">{t(service.name)}</span>
      {text === null ? (
        <span className="flex items-center gap-4">
          <span className="tabular-nums">{egp(service.price, language)}</span>
          <Button
            variant="outline"
            size="sm"
            aria-label={`${t("تعديل السعر")}: ${t(service.name)}`}
            onClick={() => setText(String(service.price))}
          >
            {t("تعديل")}
          </Button>
        </span>
      ) : (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (price) save.mutate({ id: service.id, price });
          }}
        >
          <Input
            autoFocus
            inputMode="decimal"
            dir="ltr"
            aria-label={`${t("السعر بالجنيه")}: ${t(service.name)}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-32"
          />
          <Button type="submit" loading={save.isPending} disabled={!price}>
            {t("حفظ")}
          </Button>
          <Button variant="ghost" onClick={() => setText(null)}>
            {t("إلغاء")}
          </Button>
        </form>
      )}
    </li>
  );
}

function ClinicHours({ doctor }: { doctor: DoctorView }) {
  const { language, t } = usePreferences();
  const [adding, setAdding] = useState(false);
  const [day, setDay] = useState(DAY_ORDER[0]!);
  const [from, setFrom] = useState("10:00");
  const [to, setTo] = useState("16:00");
  const add = useAction(addHours, { success: "تمت إضافة الموعد.", onDone: () => setAdding(false) });
  const remove = useAction(removeHours, { success: "تم حذف موعد العيادة." });
  const clock = (time: string) =>
    formatTime(cairoWallTimeToUtcIso(cairoDateString(new Date()), time), language);
  const clash = doctor.schedule.some((s) => s.day === day && from < s.to && to > s.from);
  const error =
    from >= to ? "وقت النهاية يجب أن يكون بعد البداية." : clash ? "يتداخل مع موعد موجود." : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!error) add.mutate({ doctorId: doctor.id, day, from, to });
  }
  return (
    <Section
      title={doctor.name}
      action={
        !adding && (
          <Button
            variant="outline"
            aria-label={`${t("إضافة يوم عيادة")}: ${t(doctor.name)}`}
            onClick={() => setAdding(true)}
          >
            {t("إضافة يوم عيادة")}
          </Button>
        )
      }
    >
      <p className="-mt-2 mb-3 text-muted-foreground">{t(doctor.specialty)}</p>
      {doctor.schedule.length === 0 ? (
        <DataEmpty message="لا توجد مواعيد عيادة مسجلة." />
      ) : (
        <Surface>
          <ul>
            {doctor.schedule.map((s) => (
              <li
                key={s.id}
                className="flex min-h-14 items-center justify-between gap-4 border-t last:border-b"
              >
                <span>
                  <b>{t(s.day)}</b> {clock(s.from)} {t("حتى")} {clock(s.to)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={remove.isPending}
                  aria-label={`${t("حذف")}: ${t(s.day)} ${clock(s.from)}`}
                  onClick={() => remove.mutate(s.id!)}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        </Surface>
      )}
      {adding && (
        <form className="mt-5 grid gap-4 sm:grid-cols-3" onSubmit={submit}>
          <Field label={t("اليوم المطلوب")}>
            <NativeSelect value={day} onChange={(e) => setDay(e.target.value)}>
              {DAY_ORDER.map((name) => (
                <option key={name} value={name}>
                  {t(name)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("من")}>
            <Input type="time" required value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label={t("إلى")}>
            <Input type="time" required value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-destructive sm:col-span-3">
              {t(error)}
            </p>
          )}
          <div className="flex gap-3 sm:col-span-3">
            <Button type="submit" loading={add.isPending} disabled={!!error}>
              {t("حفظ")}
            </Button>
            <Button variant="outline" onClick={() => setAdding(false)}>
              {t("إلغاء")}
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
