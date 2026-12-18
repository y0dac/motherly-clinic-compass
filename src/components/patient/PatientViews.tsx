import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ZahraaFlower } from "@/components/art/ZahraaFlower";
import { CalendarArt, FileArt } from "@/components/art/scenes";
import { Focus, Section } from "@/components/dashboard/DashboardShell";
import { Facts, Receipt, VitalsStrip } from "@/components/dashboard/pieces";
import { Stem, Surface } from "@/components/dashboard/Surface";
import { DataEmpty } from "@/components/DataState";
import { TopicArt } from "@/components/library/ArticleParts";
import { ProfileForm } from "@/components/patient/ProfileForm";
import { usePreferences } from "@/components/Preferences";
import { Notice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { articleForCondition, readingTimeLabel } from "@/data/articles";
import { egp } from "@/data/clinic";
import { statusNeedsPregnancyWeek } from "@/lib/booking";
import {
  billDue,
  billTotal,
  type AppointmentView,
  type BillView,
  type PatientView,
  type ServiceView,
} from "@/lib/clinic-data";
import {
  formatDate,
  formatDay,
  formatDayNumber,
  formatMonth,
  formatNumber,
  formatTime,
  formatWeekday,
} from "@/lib/format";

function BookLink({ label = "احجزي موعداً", quiet = false }: { label?: string; quiet?: boolean }) {
  const { t } = usePreferences();
  return (
    <Button asChild size={quiet ? "default" : "lg"} variant={quiet ? "outline" : "default"}>
      <Link to="/patient" search={{ view: "book" }}>
        {t(label)}
      </Link>
    </Button>
  );
}

/** Home: the next visit, with the pregnancy as a flower that opens by week. */
export function HomeView({
  name,
  patient,
  upcoming,
  canBook,
}: {
  name: string;
  patient: PatientView | null;
  upcoming: AppointmentView[];
  canBook: boolean;
}) {
  const { language, t } = usePreferences();
  const next = upcoming[0];
  const hello = `${t("أهلاً")}${language === "ar" ? "،" : ","} ${t(name)}`;
  const week = patient && statusNeedsPregnancyWeek(patient.status) ? patient.pregnancyWeek : null;
  const due = patient ? billDue(patient.bills) : 0;
  const article = patient ? articleForCondition(patient.status) : undefined;

  const art = (
    <figure>
      <ZahraaFlower bloom={week ? 0.1 + 0.9 * Math.min(week / 40, 1) : 0.7} />
      {week && (
        <figcaption className="type-section text-center">
          {t("الأسبوع")} {formatNumber(week, language)} {t("من الحمل")}
        </figcaption>
      )}
    </figure>
  );

  return (
    <>
      {next ? (
        <Focus
          eyebrow={
            <>
              {hello}
              <br />
              {t("موعدك القادم")}
            </>
          }
          title={formatDay(next.startsAt, language)}
          art={art}
          action={
            <Button asChild size="lg">
              <Link to="/patient" search={{ view: "visits" }}>
                {t("عرض زياراتي")}
              </Link>
            </Button>
          }
        >
          <VisitLine visit={next} />
        </Focus>
      ) : (
        <Focus
          eyebrow={hello}
          title={t(patient ? "متى نراكِ؟" : "ابدئي بأول زيارة")}
          art={art}
          action={canBook && <BookLink />}
        >
          <p>
            {t(
              patient
                ? "لا يوجد موعد قادم. اختاري الطبيب والوقت المناسبين لكِ."
                : "ننشئ ملفك في دقائق، ثم تختارين الطبيب والوقت.",
            )}
          </p>
        </Focus>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {due > 0 && (
          <Receipt className="flex flex-col">
            <p className="font-semibold text-muted-foreground">{t("المبلغ المستحق")}</p>
            <p className="type-title mt-1">{egp(due, language)}</p>
            <Button asChild variant="outline" className="mt-6 self-start">
              <Link to="/patient" search={{ view: "bills" }}>
                {t("عرض الفواتير")}
              </Link>
            </Button>
          </Receipt>
        )}
        {article && (
          <Card asChild interactive>
            <Link
              to="/library/$slug"
              params={{ slug: article.slug }}
              className="grid grid-cols-[1fr_6rem] items-center gap-5 sm:grid-cols-[1fr_9rem]"
            >
              <span>
                <span className="block font-semibold text-muted-foreground">
                  {t("مقال مقترح لحالتك")}
                </span>
                <span className="type-section mt-2 block">{article.title[language]}</span>
                <span className="mt-3 block text-sm text-muted-foreground">
                  {readingTimeLabel(article, language)}
                </span>
              </span>
              <TopicArt topic={article.category} />
            </Link>
          </Card>
        )}
      </div>
    </>
  );
}

function VisitLine({ visit }: { visit: AppointmentView }) {
  const { language, t } = usePreferences();
  return (
    <>
      <p>
        {formatTime(visit.startsAt, language)}
        {visit.doctorName && ` ${t("مع")} ${t(visit.doctorName)}`}
      </p>
      <p>{t(visit.type)}</p>
    </>
  );
}

export function VisitsView({
  upcoming,
  past,
  canBook,
}: {
  upcoming: AppointmentView[];
  past: AppointmentView[];
  canBook: boolean;
}) {
  const { language, t } = usePreferences();
  const [next, ...later] = upcoming;
  return (
    <>
      {next ? (
        <Focus
          eyebrow={t("موعدك القادم")}
          title={formatDay(next.startsAt, language)}
          art={<CalendarArt />}
        >
          <VisitLine visit={next} />
          <p className="mt-4 text-base">{t("لتغيير الموعد أو إلغائه، تواصلي مع إدارة القسم.")}</p>
        </Focus>
      ) : (
        <Focus
          title={t("لا يوجد موعد قادم")}
          art={<CalendarArt />}
          action={canBook && <BookLink />}
        />
      )}
      {next && (
        <Section title="مواعيد لاحقة" action={canBook && <BookLink quiet label="حجز موعد آخر" />}>
          {later.length > 0 ? (
            <VisitList visits={later} />
          ) : (
            <DataEmpty message="لا توجد مواعيد أخرى." />
          )}
        </Section>
      )}
      <Section title="زيارات سابقة">
        {past.length > 0 ? (
          <VisitList over visits={past} />
        ) : (
          <DataEmpty message="لا توجد زيارات سابقة." />
        )}
      </Section>
    </>
  );
}

function VisitList({ visits, over = false }: { visits: AppointmentView[]; over?: boolean }) {
  const { language, t } = usePreferences();
  return (
    <Surface>
      <ul>
        {visits.map((v, i) => (
          <li key={v.id} className="flex min-h-24 items-center gap-3 sm:gap-6">
            <p className="w-16 shrink-0 text-center text-sm">
              <span className="block text-3xl font-bold leading-tight">
                {formatDayNumber(v.startsAt, language)}
              </span>
              {formatMonth(v.startsAt, language)}
            </p>
            <Stem state={over ? "past" : "later"} first={i === 0} last={i === visits.length - 1} />
            <div className="min-w-0">
              <p className="text-lg font-bold">{t(v.type)}</p>
              <p className="text-muted-foreground">
                {formatWeekday(v.startsAt, language)} {formatTime(v.startsAt, language)}
                {v.doctorName && ` · ${t(v.doctorName)}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

export function FileView({
  userId,
  accountName,
  patient,
  canEdit,
  onChanged,
}: {
  userId: string;
  accountName: string;
  patient: PatientView | null;
  canEdit: boolean;
  onChanged: () => void;
}) {
  const { language, t } = usePreferences();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  if (canEdit && (editing || !patient)) {
    return (
      <div className="max-w-3xl">
        <h1 className="type-title mb-8">{t(patient ? "تعديل ملفي" : "إنشاء ملفك")}</h1>
        <ProfileForm
          userId={userId}
          accountName={accountName}
          patient={patient}
          submitLabel="حفظ الملف"
          onSaved={() => {
            setEditing(false);
            setSaved(true);
            onChanged();
          }}
          {...(patient ? { onCancel: () => setEditing(false) } : {})}
        />
      </div>
    );
  }
  if (!patient) return <DataEmpty message="لا يوجد ملف مريضة." />;

  const missing = t("غير مسجل");
  const p = patient;
  const hasVitals = Object.values(p.vitals).some((v) => v != null);

  return (
    <>
      {saved && (
        <Notice tone="success" className="mb-6">
          {t("تم حفظ ملفك.")}
        </Notice>
      )}
      <Focus
        eyebrow={t("ملفي")}
        title={t(p.name)}
        art={<FileArt />}
        action={
          canEdit && (
            <Button
              size="lg"
              onClick={() => {
                setSaved(false);
                setEditing(true);
              }}
            >
              {t("تعديل ملفي")}
            </Button>
          )
        }
      >
        <p>
          {t(p.status)}
          {p.pregnancyWeek != null &&
            statusNeedsPregnancyWeek(p.status) &&
            ` · ${t("الأسبوع")} ${formatNumber(p.pregnancyWeek, language)}`}
        </p>
        {p.doctorName && (
          <p>
            {t("الطبيب المعالج")}: {t(p.doctorName)}
          </p>
        )}
      </Focus>
      <Section title="آخر قراءة للعلامات الحيوية">
        {hasVitals ? (
          <VitalsStrip vitals={p.vitals} />
        ) : (
          <DataEmpty message="يسجلها التمريض في زيارتك القادمة." />
        )}
      </Section>
      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="بيانات شخصية" className="flex flex-col">
          <Surface className="flex-1">
            <Facts
              items={[
                {
                  label: "السن",
                  value: p.age != null ? `${formatNumber(p.age, language)} ${t("سنة")}` : missing,
                },
                { label: "فصيلة الدم", value: <bdi>{p.bloodType ?? missing}</bdi> },
                { label: "الهاتف", value: <bdi>{p.phone ?? missing}</bdi> },
                ...(p.room ? [{ label: "الغرفة", value: t(p.room) }] : []),
              ]}
            />
          </Surface>
        </Section>
        <Section title="التاريخ المرضي" className="flex flex-col">
          <Surface className="flex-1">
            <Facts
              items={[
                { label: "الحساسية", value: t(p.allergies || "لا يوجد") },
                { label: "التاريخ المرضي", value: p.history ? t(p.history) : missing },
                {
                  label: "آخر زيارة",
                  value: p.lastVisit ? formatDate(p.lastVisit, language) : missing,
                },
              ]}
            />
          </Surface>
        </Section>
      </div>
    </>
  );
}

export function BillsView({ bills, services }: { bills: BillView[]; services: ServiceView[] }) {
  const { language, t } = usePreferences();
  const due = billDue(bills);
  const unpaid = bills.filter((b) => !b.paid);
  const paid = bills.filter((b) => b.paid);
  return (
    <>
      <Focus
        eyebrow={due > 0 ? t("المبلغ المستحق") : undefined}
        title={due > 0 ? egp(due, language) : t("لا يوجد مبلغ مستحق")}
      >
        {due > 0 && <p>{t("الدفع من الموقع غير متاح حالياً. تواصلي مع إدارة القسم للدفع.")}</p>}
      </Focus>
      {bills.length > 0 && (
        <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
          {[
            { title: "غير مدفوع", items: unpaid },
            { title: "مدفوع", items: paid },
          ]
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <Receipt key={group.title}>
                <h2 className="type-section">{t(group.title)}</h2>
                <ul className="mt-3">
                  {group.items.map((b) => (
                    <li key={b.id} className="flex items-baseline gap-3 py-2">
                      <span>{t(b.service)}</span>
                      <span aria-hidden className="flex-1 border-b-2 border-dotted border-input" />
                      <span className="shrink-0 tabular-nums">{egp(b.price, language)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex items-baseline justify-between gap-4 border-t pt-4 text-xl font-bold">
                  <span>{t("الإجمالي")}</span>
                  <span className="tabular-nums">{egp(billTotal(group.items), language)}</span>
                </p>
              </Receipt>
            ))}
        </div>
      )}
      {services.length > 0 && (
        <Section title="قائمة أسعار الخدمات">
          <Surface>
            <PriceList items={services} />
          </Surface>
        </Section>
      )}
    </>
  );
}

function PriceList({ items }: { items: { id: string; name: string; price: number }[] }) {
  const { language, t } = usePreferences();
  return (
    <ul>
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-baseline justify-between gap-6 border-t py-4 last:border-b"
        >
          <span>{t(item.name)}</span>
          <span className="shrink-0 font-semibold tabular-nums">{egp(item.price, language)}</span>
        </li>
      ))}
    </ul>
  );
}
