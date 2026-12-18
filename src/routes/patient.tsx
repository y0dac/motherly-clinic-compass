import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { parseView, type ViewOf } from "@/components/dashboard/views";
import { DataError, DataLoading } from "@/components/DataState";
import { NativeSelect } from "@/components/form-fields";
import { BookingFlow } from "@/components/patient/BookingFlow";
import { BillsView, FileView, HomeView, VisitsView } from "@/components/patient/PatientViews";
import { usePreferences } from "@/components/Preferences";
import { requireRole, useAuth } from "@/lib/auth";
import { fetchPatientData } from "@/lib/clinic-data";
import { bookingSteps, splitVisits, type BookingStep } from "@/lib/visits";

type PatientSearch = { view?: ViewOf<"patient"> | undefined; step?: BookingStep | undefined };

export const Route = createFileRoute("/patient")({
  validateSearch: (search: Record<string, unknown>): PatientSearch => ({
    view: parseView("patient", search["view"]),
    step: bookingSteps.find((s) => s === search["step"]),
  }),
  // The role lookup is a network call: only on arrival, not on every section change.
  beforeLoad: async ({ cause }) => {
    if (cause !== "stay") await requireRole("patient");
  },
  head: () => ({
    meta: [
      { title: "واجهة المريضة · زهراء" },
      { name: "description", content: "ملف المريضة ومواعيدها والفواتير وقائمة الأسعار." },
      { property: "og:title", content: "واجهة المريضة · زهراء" },
      { property: "og:description", content: "ملف المريضة ومواعيدها والفواتير وقائمة الأسعار." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PatientPage,
});

function PatientPage() {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  const { view: asked = "home", step } = Route.useSearch();
  const isAdmin = role === "admin";
  // Booking is tied to the patient's own account, so admins do not see it here.
  const view = isAdmin && asked === "book" ? "home" : asked;

  const [pid, setPid] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["clinic", "patient", session?.user.id, isAdmin],
    queryFn: () => fetchPatientData(session!.user.id, isAdmin),
    enabled: !!session && (role === "patient" || isAdmin),
  });
  const data = query.data;
  // Patients only ever receive their own row; the chooser is admin-only.
  const patient = data?.patients.find((x) => x.id === pid) ?? data?.patients[0] ?? null;
  const { upcoming, past } = splitVisits(
    data?.appointments.filter((a) => a.patientId === patient?.id) ?? [],
    new Date(),
  );
  const accountName =
    (session?.user.user_metadata?.["full_name"] as string | undefined) ?? patient?.name ?? "";
  const account = {
    userId: session?.user.id ?? "",
    accountName,
    patient,
    onChanged: () => void query.refetch(),
  };

  return (
    <DashboardShell role="patient" view={view} hide={isAdmin ? "book" : undefined}>
      {query.isPending ? (
        <DataLoading />
      ) : query.isError || !data ? (
        <DataError onRetry={() => void query.refetch()} />
      ) : (
        <>
          {isAdmin && patient && (
            <NativeSelect
              aria-label={t("اختر المريضة")}
              value={patient.id}
              onChange={(e) => setPid(e.target.value)}
              className="mb-6 max-w-xs"
            >
              {data.patients.map((x) => (
                <option key={x.id} value={x.id}>
                  {t(x.name)}
                </option>
              ))}
            </NativeSelect>
          )}
          {view === "home" && (
            <HomeView
              name={patient?.name ?? accountName}
              patient={patient}
              upcoming={upcoming}
              canBook={!isAdmin}
            />
          )}
          {view === "book" && (
            <BookingFlow
              {...account}
              step={step}
              doctors={data.doctors}
              services={data.services}
              upcoming={upcoming}
            />
          )}
          {view === "visits" && <VisitsView upcoming={upcoming} past={past} canBook={!isAdmin} />}
          {view === "file" && <FileView key={patient?.id} {...account} canEdit={!isAdmin} />}
          {view === "bills" && <BillsView bills={patient?.bills ?? []} services={data.services} />}
        </>
      )}
    </DashboardShell>
  );
}
