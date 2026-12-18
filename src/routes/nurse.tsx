import { createFileRoute } from "@tanstack/react-router";
import { PetalMark } from "@/components/art/PetalMark";
import { CheckupArt, StayArt, WomenArt } from "@/components/art/scenes";
import { Focus, Section } from "@/components/dashboard/DashboardShell";
import { parseView, type ViewOf } from "@/components/dashboard/views";
import { Initial, Surface } from "@/components/dashboard/Surface";
import { DataEmpty } from "@/components/DataState";
import { Checkbox } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { StaffPage, useStaff } from "@/components/staff/StaffContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { setTaskDone, useAction } from "@/lib/clinic-actions";
import type { NurseTaskView } from "@/lib/clinic-data";
import { formatDay, formatNumber, formatTime } from "@/lib/format";
import { groupTasks, hasAllVitals, isToday, nursesOnShift } from "@/lib/staff";

type NurseSearch = { view?: ViewOf<"nurse"> | undefined; patient?: string | undefined };

export const Route = createFileRoute("/nurse")({
  validateSearch: (search: Record<string, unknown>): NurseSearch => ({
    view: parseView("nurse", search["view"]),
    patient: typeof search["patient"] === "string" ? search["patient"] : undefined,
  }),
  // The role lookup is a network call: only on arrival, not on every section change.
  beforeLoad: async ({ cause }) => {
    if (cause !== "stay") await requireRole("nurse");
  },
  head: () => ({
    meta: [
      { title: "واجهة التمريض · زهراء" },
      { name: "description", content: "مهام التمريض والعلامات الحيوية للمريضات." },
      { property: "og:title", content: "واجهة التمريض · زهراء" },
      { property: "og:description", content: "مهام التمريض والعلامات الحيوية للمريضات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NursePage,
});

function NursePage() {
  const { view = "tasks", patient } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <StaffPage
      role="nurse"
      view={view}
      patientId={patient}
      onPatient={(id) =>
        void navigate({ search: (prev) => ({ ...prev, patient: id }), resetScroll: false })
      }
    >
      {view === "tasks" && <Tasks />}
      {view === "ward" && <Ward />}
      {view === "team" && <Team />}
    </StaffPage>
  );
}

function useDueLabel() {
  const { language } = usePreferences();
  return (iso: string) =>
    isToday(iso, new Date())
      ? formatTime(iso, language)
      : `${formatDay(iso, language)} ${formatTime(iso, language)}`;
}

function Tasks() {
  const { t } = usePreferences();
  const { data, openPanel, openPatient } = useStaff();
  const dueLabel = useDueLabel();
  const now = new Date();
  const { next, overdue, later, done } = groupTasks(data.tasks, now);
  const finish = useAction(setTaskDone, {
    success: "تم إنهاء المهمة.",
    undo: ({ id, done: was }) => setTaskDone({ id, done: !was }),
  });
  const room = data.patients.find((p) => p.id === next?.patientId)?.room;
  const add = (
    <Button
      variant={next ? "outline" : "default"}
      size="lg"
      onClick={() => openPanel({ kind: "task" })}
    >
      {t("إضافة مهمة")}
    </Button>
  );

  return (
    <>
      {next ? (
        <Focus
          eyebrow={`${t(new Date(next.dueAt) < now ? "مهمة متأخرة" : "المهمة القادمة")} · ${dueLabel(next.dueAt)}`}
          title={t(next.task)}
          art={<CheckupArt />}
          action={
            <>
              <Button
                size="lg"
                loading={finish.isPending}
                onClick={() => finish.mutate({ id: next.id, done: true })}
              >
                {t("تم التنفيذ")}
              </Button>
              {add}
            </>
          }
        >
          <button
            type="button"
            onClick={() => openPatient(next.patientId)}
            className="min-h-11 font-semibold underline underline-offset-4 hover:text-primary"
          >
            {t(next.patientName)}
            {room && ` · ${t(room)}`}
          </button>
        </Focus>
      ) : (
        <Focus title={t("انتهت كل المهام")} art={<CheckupArt />} action={add} />
      )}
      {overdue.length > 0 && (
        <Section title="مهام متأخرة">
          <TaskList tasks={overdue} />
        </Section>
      )}
      {later.length > 0 && (
        <Section title="مهام لاحقة">
          <TaskList tasks={later} />
        </Section>
      )}
      {done.length > 0 && (
        <Section title="انتهت اليوم">
          <TaskList tasks={done} />
        </Section>
      )}
    </>
  );
}

function TaskList({ tasks }: { tasks: NurseTaskView[] }) {
  const { t } = usePreferences();
  const dueLabel = useDueLabel();
  const toggle = useAction(setTaskDone, {
    success: "تم تحديث المهمة.",
    undo: ({ id, done }) => setTaskDone({ id, done: !done }),
  });
  return (
    <Surface>
      <ul>
        {tasks.map((task) => {
          const pending = toggle.isPending && toggle.variables.id === task.id;
          return (
            <li key={task.id} className="border-t last:border-b">
              <label className="flex min-h-16 cursor-pointer items-center gap-4 py-3">
                <Checkbox
                  checked={pending ? toggle.variables.done : task.done}
                  disabled={toggle.isPending}
                  onChange={() => toggle.mutate({ id: task.id, done: !task.done })}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={
                      task.done ? "block text-muted-foreground line-through" : "block font-bold"
                    }
                  >
                    {t(task.task)}
                  </span>
                  <span className="block text-sm text-muted-foreground">{t(task.patientName)}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                  {dueLabel(task.dueAt)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}

function Ward() {
  const { language, t } = usePreferences();
  const { data, openPatient } = useStaff();
  const inpatients = data.patients
    .filter((p) => p.room)
    .sort((a, b) => a.room!.localeCompare(b.room!, "ar", { numeric: true }));
  const waiting = inpatients.filter((p) => !hasAllVitals(p));
  const first = waiting[0];
  const missing = t("غير مسجل");

  return (
    <>
      {first ? (
        <Focus
          eyebrow={t("تحتاج قراءة للعلامات الحيوية")}
          title={t(first.name)}
          art={<StayArt />}
          action={
            <Button size="lg" onClick={() => openPatient(first.id)}>
              {t("فتح الملف")}
            </Button>
          }
        >
          <p>{t(first.room!)}</p>
        </Focus>
      ) : (
        <Focus
          title={t(inpatients.length > 0 ? "كل القراءات مسجلة" : "لا توجد مريضات مقيمات حالياً.")}
          art={<StayArt />}
        />
      )}
      {inpatients.length > 0 && (
        <Section title="الغرف">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {inpatients.map((p) => (
              <li key={p.id}>
                <Card asChild interactive>
                  <button
                    type="button"
                    onClick={() => openPatient(p.id)}
                    className="h-full w-full text-start"
                  >
                    <span className="type-page block">{t(p.room!)}</span>
                    <span className="mt-1 block font-bold">{t(p.name)}</span>
                    <span className="block text-muted-foreground">{t(p.status)}</span>
                    <span className="mt-4 grid grid-cols-3 gap-2 border-t pt-4 text-sm">
                      {[
                        { label: "الضغط", value: p.vitals.bp },
                        {
                          label: "النبض",
                          value:
                            p.vitals.pulse != null ? formatNumber(p.vitals.pulse, language) : null,
                        },
                        {
                          label: "الحرارة",
                          value:
                            p.vitals.temp != null
                              ? `${formatNumber(p.vitals.temp, language)}°`
                              : null,
                        },
                      ].map((v) => (
                        <span key={v.label}>
                          <span className="block text-muted-foreground">{t(v.label)}</span>
                          <bdi className={v.value ? "font-bold" : undefined}>
                            {v.value ?? missing}
                          </bdi>
                        </span>
                      ))}
                    </span>
                    <span className="mt-3 block text-sm">
                      <b>{t("الحساسية")}:</b> {t(p.allergies || "لا يوجد")}
                    </span>
                  </button>
                </Card>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function Team() {
  const { language, t } = usePreferences();
  const { data } = useStaff();
  const now = nursesOnShift(data.nurses, new Date());
  const wards = [...new Set(data.nurses.map((n) => n.ward))];
  const join = language === "ar" ? "، " : ", ";
  return (
    <>
      <Focus
        eyebrow={now.length > 0 ? t("في الوردية الآن") : undefined}
        title={
          now.length > 0 ? now.map((n) => t(n.name)).join(join) : t("لا توجد وردية مسجلة الآن")
        }
        art={<WomenArt />}
      />
      <div className="grid gap-x-6 lg:grid-cols-2">
        {wards.map((ward) => (
          <Section key={ward} title={ward || "بدون قسم"}>
            <Surface>
              <ul>
                {data.nurses
                  .filter((n) => n.ward === ward)
                  .map((n) => (
                    <li key={n.id} className="flex items-center gap-4 border-t py-4">
                      <Initial name={t(n.name)} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-bold">{t(n.name)}</span>
                        <span className="block text-muted-foreground">{t(n.shift)}</span>
                      </span>
                      {now.includes(n) && <PetalMark open className="h-5 w-8" />}
                    </li>
                  ))}
              </ul>
            </Surface>
          </Section>
        ))}
      </div>
      {data.nurses.length === 0 && (
        <div className="mt-8">
          <DataEmpty message="لا يوجد تمريض مسجل بعد." />
        </div>
      )}
    </>
  );
}
