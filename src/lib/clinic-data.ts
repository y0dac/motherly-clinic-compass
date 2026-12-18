import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

/**
 * Live clinic data layer.
 *
 * The role pages used to render the static demo arrays in src/data/clinic.ts,
 * so real sign-ups (created in public.patients by the handle_new_user
 * trigger) never appeared anywhere. Everything here reads from Supabase
 * under the caller's RLS policies:
 * - doctors / doctor_schedules / services: any authenticated user
 * - patients / bills / appointments: staff, or the patient themselves
 * - nurses / nurse_tasks: staff only (never query these as a patient)
 */

export type DoctorRow = Tables<"doctors">;
export type ScheduleRow = Tables<"doctor_schedules">;
export type NurseRow = Tables<"nurses">;
export type PatientRow = Tables<"patients">;
export type BillRow = Tables<"bills">;
export type AppointmentRow = Tables<"appointments">;
export type NurseTaskRow = Tables<"nurse_tasks">;
export type ServiceRow = Tables<"services">;

export type ScheduleSlot = { id?: string; day: string; from: string; to: string };

export type DoctorView = {
  id: string;
  /** The account this doctor signs in with, if linked. */
  userId: string | null;
  name: string;
  specialty: string;
  phone: string | null;
  years: number;
  cases: number;
  deliveries: number;
  surgeries: number;
  schedule: ScheduleSlot[];
};

export type BillView = { id: string; service: string; price: number; paid: boolean };

export type PatientView = {
  id: string;
  userId: string | null;
  name: string;
  age: number | null;
  phone: string | null;
  bloodType: string | null;
  status: string;
  pregnancyWeek: number | null;
  doctorId: string | null;
  doctorName: string | null;
  room: string | null;
  allergies: string;
  history: string;
  lastVisit: string | null;
  nextVisit: string | null;
  vitals: {
    bp: string | null;
    pulse: number | null;
    temp: number | null;
    weight: number | null;
  };
  bills: BillView[];
};

export type NurseView = { id: string; name: string; shift: string; ward: string };
export type ServiceView = { id: string; name: string; price: number };

export type AppointmentView = {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string | null;
  doctorName: string | null;
  startsAt: string;
  type: string;
};

export type NurseTaskView = {
  id: string;
  patientId: string;
  patientName: string;
  dueAt: string;
  task: string;
  done: boolean;
};

export const DAY_ORDER = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

/** "10:00:00" (Postgres time) -> "10:00"; already-short values pass through. */
export function shortTime(value: string | null | undefined): string {
  if (!value) return "-";
  return value.slice(0, 5);
}

export function mapDoctor(row: DoctorRow, schedules: ScheduleRow[]): DoctorView {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    specialty: row.specialty,
    phone: row.phone,
    years: row.years,
    cases: row.cases,
    deliveries: row.deliveries,
    surgeries: row.surgeries,
    schedule: schedules
      .filter((s) => s.doctor_id === row.id)
      .sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day))
      .map((s) => ({
        id: s.id,
        day: s.day,
        from: shortTime(s.start_time),
        to: shortTime(s.end_time),
      })),
  };
}

export function mapPatient(
  row: PatientRow,
  bills: BillRow[],
  doctors: Pick<DoctorRow, "id" | "name">[],
): PatientView {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    age: row.age,
    phone: row.phone,
    bloodType: row.blood_type,
    status: row.status,
    pregnancyWeek: row.pregnancy_week,
    doctorId: row.doctor_id,
    doctorName: doctors.find((d) => d.id === row.doctor_id)?.name ?? null,
    room: row.room,
    allergies: row.allergies,
    history: row.history,
    lastVisit: row.last_visit,
    nextVisit: row.next_visit,
    vitals: { bp: row.bp, pulse: row.pulse, temp: row.temp, weight: row.weight },
    bills: bills
      .filter((b) => b.patient_id === row.id)
      .map((b) => ({ id: b.id, service: b.service, price: Number(b.price) || 0, paid: b.paid })),
  };
}

export const billTotal = (bills: BillView[]) => bills.reduce((s, b) => s + b.price, 0);
export const billDue = (bills: BillView[]) =>
  bills.filter((b) => !b.paid).reduce((s, b) => s + b.price, 0);

export function mapAppointment(
  row: AppointmentRow,
  patients: Pick<PatientRow, "id" | "name">[],
  doctors: Pick<DoctorRow, "id" | "name">[],
): AppointmentView {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: patients.find((p) => p.id === row.patient_id)?.name ?? "-",
    doctorId: row.doctor_id,
    doctorName: doctors.find((d) => d.id === row.doctor_id)?.name ?? null,
    startsAt: row.starts_at,
    type: row.type,
  };
}

/** Local HH:MM for an ISO timestamp; "-" for missing/invalid values. */
export function appointmentTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Local YYYY-MM-DD for an ISO timestamp; "-" for missing/invalid values. */
export function appointmentDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-CA");
}

/** Supabase returns at most 1000 rows a request. */
const PAGE = 1000;

/** Every row of a table, read page by page. `since` keeps rows from that instant on. */
async function selectAll<
  T extends keyof import("@/integrations/supabase/types").Database["public"]["Tables"],
>(table: T, orderBy: string, since?: string): Promise<Tables<T>[]> {
  const rows: Tables<T>[] = [];
  for (;;) {
    let query = supabase.from(table).select("*").order(orderBy).order("id");
    if (since) query = query.gte(orderBy, since as never);
    const { data, error } = await query.range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...((data ?? []) as Tables<T>[]));
    if ((data ?? []).length < PAGE) return rows;
  }
}

export type StaffData = {
  doctors: DoctorView[];
  nurses: NurseView[];
  services: ServiceView[];
  /** Bills are empty for nurses, who have no use for them. */
  patients: PatientView[];
  appointments: AppointmentView[];
  tasks: NurseTaskView[];
};

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** Everything the doctor, nurse and admin pages show. */
export async function fetchStaffData(withBills: boolean): Promise<StaffData> {
  const [doctors, schedules, nurses, services, patients, bills, appointments, tasks] =
    await Promise.all([
      selectAll("doctors", "created_at"),
      selectAll("doctor_schedules", "start_time"),
      selectAll("nurses", "created_at"),
      selectAll("services", "price"),
      selectAll("patients", "created_at"),
      withBills ? selectAll("bills", "created_at") : Promise.resolve([]),
      selectAll("appointments", "starts_at", daysAgo(180)),
      selectAll("nurse_tasks", "due_at", daysAgo(30)),
    ]);
  return {
    doctors: doctors.map((d) => mapDoctor(d, schedules)),
    nurses: nurses.map((n) => ({ id: n.id, name: n.name, shift: n.shift, ward: n.ward })),
    services: services.map((s) => ({ id: s.id, name: s.name, price: Number(s.price) || 0 })),
    patients: patients.map((p) => mapPatient(p, bills, doctors)),
    appointments: appointments.map((a) => mapAppointment(a, patients, doctors)),
    tasks: tasks.map((task) => ({
      id: task.id,
      patientId: task.patient_id,
      patientName: patients.find((p) => p.id === task.patient_id)?.name ?? "-",
      dueAt: task.due_at,
      task: task.task,
      done: task.done,
    })),
  };
}

export type PatientData = {
  /** Own record for a patient; every patient for an admin chooser. */
  patients: PatientView[];
  doctors: DoctorView[];
  services: ServiceView[];
  appointments: AppointmentView[];
};

/**
 * Patient page data. A patient session only ever asks for its own row
 * (RLS would enforce that anyway); an admin gets the full list for the
 * chooser. Nurses/nurse_tasks are staff-only and are never queried here.
 */
export async function fetchPatientData(userId: string, isAdmin: boolean): Promise<PatientData> {
  const [doctors, schedules, services] = await Promise.all([
    selectAll("doctors", "created_at"),
    selectAll("doctor_schedules", "start_time"),
    selectAll("services", "price"),
  ]);

  let patientRows: PatientRow[];
  if (isAdmin) {
    patientRows = await selectAll("patients", "created_at");
  } else {
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .eq("user_id", userId)
      .order("created_at");
    if (error) throw new Error(`patients: ${error.message}`);
    patientRows = data ?? [];
  }

  const ids = patientRows.map((p) => p.id);
  let bills: BillRow[] = [];
  let appointments: AppointmentRow[] = [];
  if (ids.length > 0) {
    const [billsResult, appointmentsResult] = await Promise.all([
      supabase.from("bills").select("*").in("patient_id", ids).order("created_at"),
      supabase.from("appointments").select("*").in("patient_id", ids).order("starts_at"),
    ]);
    if (billsResult.error) throw new Error(`bills: ${billsResult.error.message}`);
    if (appointmentsResult.error)
      throw new Error(`appointments: ${appointmentsResult.error.message}`);
    bills = billsResult.data ?? [];
    appointments = appointmentsResult.data ?? [];
  }

  return {
    patients: patientRows.map((p) => mapPatient(p, bills, doctors)),
    doctors: doctors.map((d) => mapDoctor(d, schedules)),
    services: services.map((s) => ({ id: s.id, name: s.name, price: Number(s.price) || 0 })),
    appointments: appointments.map((a) => mapAppointment(a, patientRows, doctors)),
  };
}
