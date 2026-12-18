import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DataError, DataLoading } from "@/components/DataState";
import { usePreferences } from "@/components/Preferences";
import { AppointmentForm } from "@/components/staff/AppointmentForm";
import { BillForm, TaskForm } from "@/components/staff/forms";
import { PatientFile } from "@/components/staff/PatientFile";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAuth, type AppRole } from "@/lib/auth";
import { fetchStaffData, type AppointmentView, type StaffData } from "@/lib/clinic-data";

type StaffRole = Exclude<AppRole, "patient">;

type Panel =
  | {
      kind: "appointment";
      appointment?: AppointmentView;
      patientId?: string | undefined;
      doctorId?: string | undefined;
    }
  | { kind: "task"; patientId?: string | undefined }
  | { kind: "bill"; patientId?: string | undefined };

type StaffContextValue = {
  /** The page being used. An admin on the doctor page works as that doctor would. */
  role: StaffRole;
  data: StaffData;
  openPatient: (id: string) => void;
  openPanel: (panel: Panel) => void;
  close: () => void;
};

const StaffContext = createContext<StaffContextValue | null>(null);

export function useStaff(): StaffContextValue {
  const value = useContext(StaffContext);
  if (!value) throw new Error("useStaff must be used inside StaffPage");
  return value;
}

const titles = { appointment: "موعد جديد", task: "مهمة جديدة", bill: "فاتورة جديدة" } as const;

/** Frame, data and side panels shared by the doctor, nurse and admin pages. */
export function StaffPage({
  role,
  view,
  patientId,
  onPatient,
  children,
}: {
  role: StaffRole;
  view: string;
  /** The open patient file, kept in the URL by the page. */
  patientId: string | undefined;
  onPatient: (id: string | undefined) => void;
  children: ReactNode;
}) {
  const { language, t } = usePreferences();
  const { session, role: accountRole } = useAuth();
  const [panel, setPanel] = useState<Panel | null>(null);
  const withBills = role !== "nurse";
  const query = useQuery({
    queryKey: ["clinic", "staff", withBills],
    queryFn: () => fetchStaffData(withBills),
    enabled: !!session && !!accountRole && accountRole !== "patient",
  });
  const data = query.data;
  const patient = data?.patients.find((p) => p.id === patientId);

  const close = () => {
    setPanel(null);
    if (patientId) onPatient(undefined);
  };

  return (
    <DashboardShell role={role} view={view}>
      {query.isPending ? (
        <DataLoading />
      ) : !data ? (
        <DataError onRetry={() => void query.refetch()} />
      ) : (
        <StaffContext.Provider
          value={{
            role,
            data,
            openPatient: onPatient,
            openPanel: (next) => {
              if (patientId) onPatient(undefined);
              setPanel(next);
            },
            close,
          }}
        >
          {query.isError && (
            <div className="mb-6">
              <DataError onRetry={() => void query.refetch()} />
            </div>
          )}
          {children}
          <Sheet open={!!panel || !!patient} onOpenChange={(open) => !open && close()}>
            <SheetContent
              side={language === "ar" ? "left" : "right"}
              closeLabel={t("إغلاق")}
              aria-describedby={undefined}
              className="w-full overflow-y-auto p-5 pb-10 sm:max-w-xl sm:p-8"
            >
              <SheetTitle className="pe-12">
                {panel
                  ? t(
                      panel.kind === "appointment" && panel.appointment
                        ? "تعديل الموعد"
                        : titles[panel.kind],
                    )
                  : patient && t(patient.name)}
              </SheetTitle>
              <div className="mt-6">
                {panel?.kind === "appointment" ? (
                  <AppointmentForm {...panel} />
                ) : panel?.kind === "task" ? (
                  <TaskForm {...panel} />
                ) : panel?.kind === "bill" ? (
                  <BillForm {...panel} />
                ) : (
                  patient && <PatientFile key={patient.id} patient={patient} />
                )}
              </div>
            </SheetContent>
          </Sheet>
        </StaffContext.Provider>
      )}
    </DashboardShell>
  );
}
