import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePreferences } from "@/components/Preferences";
import { supabase } from "@/integrations/supabase/client";
import { toLatinDigits } from "@/lib/text";

/**
 * Staff writes. Each runs under the caller's RLS policies: staff may write
 * patient data, only admins may write prices and clinic hours.
 */

type Result = PromiseLike<{
  data: { id: string }[] | null;
  error: { code?: string; message: string } | null;
}>;

export class ActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** Every write asks for its row back: one that RLS filters out changes nothing and reports no error. */
async function run(query: Result): Promise<void> {
  const { data, error } = await query;
  if (error) throw new ActionError(error.code ?? "unknown");
  if (!data?.length) throw new ActionError("42501");
}

export function actionErrorMessage(error: unknown): string {
  const code = error instanceof ActionError ? error.code : "";
  if (code === "23505") return "هذا الموعد تم حجزه للتو. اختر وقتاً آخر.";
  if (code === "42501") return "لم يُحفظ التعديل: ليست لديك صلاحية، أو حُذف السجل.";
  return "تعذر الحفظ. حاول مرة أخرى.";
}

export type AppointmentInput = {
  id?: string | undefined;
  patientId: string;
  doctorId: string;
  startsAt: string;
  type: string;
};
export function saveAppointment({ id, patientId, doctorId, startsAt, type }: AppointmentInput) {
  const row = { patient_id: patientId, doctor_id: doctorId, starts_at: startsAt, type };
  const table = supabase.from("appointments");
  return run(id ? table.update(row).eq("id", id).select("id") : table.insert(row).select("id"));
}
export const cancelAppointment = (id: string) =>
  run(supabase.from("appointments").delete().eq("id", id).select("id"));

export const setTaskDone = ({ id, done }: { id: string; done: boolean }) =>
  run(supabase.from("nurse_tasks").update({ done }).eq("id", id).select("id"));
export const addTask = (input: { patientId: string; task: string; dueAt: string }) =>
  run(
    supabase
      .from("nurse_tasks")
      .insert({ patient_id: input.patientId, task: input.task.trim(), due_at: input.dueAt })
      .select("id"),
  );

export type VitalsValues = {
  bp: string | null;
  pulse: number | null;
  temp: number | null;
  weight: number | null;
};
export const saveVitals = ({ patientId, vitals }: { patientId: string; vitals: VitalsValues }) =>
  run(supabase.from("patients").update(vitals).eq("id", patientId).select("id"));

export const setBillPaid = ({ id, paid }: { id: string; paid: boolean }) =>
  run(supabase.from("bills").update({ paid }).eq("id", id).select("id"));
export const addBill = (input: { patientId: string; service: string; price: number }) =>
  run(
    supabase
      .from("bills")
      .insert({ patient_id: input.patientId, service: input.service, price: input.price })
      .select("id"),
  );

export const setPrice = ({ id, price }: { id: string; price: number }) =>
  run(supabase.from("services").update({ price }).eq("id", id).select("id"));
export const addHours = (input: { doctorId: string; day: string; from: string; to: string }) =>
  run(
    supabase
      .from("doctor_schedules")
      .insert({
        doctor_id: input.doctorId,
        day: input.day,
        start_time: input.from,
        end_time: input.to,
      })
      .select("id"),
  );
export const removeHours = (id: string) =>
  run(supabase.from("doctor_schedules").delete().eq("id", id).select("id"));

export type VitalsForm = Record<keyof VitalsValues, string>;

/** Ranges only catch typing mistakes; they are not medical limits. Empty means not measured. */
export function parseVitals(form: VitalsForm): {
  values: VitalsValues;
  errors: Partial<Record<keyof VitalsValues, string>>;
} {
  const errors: Partial<Record<keyof VitalsValues, string>> = {};
  const number = (key: "pulse" | "temp" | "weight", min: number, max: number) => {
    const text = toLatinDigits(form[key]).trim();
    if (!text) return null;
    const value = Number(text);
    if (!Number.isFinite(value) || value < min || value > max) {
      errors[key] = "راجع الرقم المكتوب.";
      return null;
    }
    return key === "pulse" ? Math.round(value) : value;
  };
  const bp = toLatinDigits(form.bp).replace(/\s/g, "");
  if (bp && !/^\d{2,3}\/\d{2,3}$/.test(bp)) errors.bp = "اكتب الضغط بهذا الشكل: 120/80";
  return {
    values: {
      bp: bp || null,
      pulse: number("pulse", 20, 250),
      temp: number("temp", 30, 45),
      weight: number("weight", 20, 300),
    },
    errors,
  };
}

/** A whole or decimal price above zero, or null. */
export function parsePrice(text: string): number | null {
  const value = Number(toLatinDigits(text).replace(/[,\u066c\s]/g, ""));
  return text.trim() && Number.isFinite(value) && value > 0 ? value : null;
}

/** Runs a write, refreshes every clinic query, and says how it went. */
export function useAction<Input>(
  action: (input: Input) => Promise<void>,
  {
    success,
    undo,
    onDone,
  }: { success: string; undo?: (input: Input) => Promise<void>; onDone?: () => void },
) {
  const { t } = usePreferences();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["clinic"] });
  const failed = (error: unknown) => {
    toast.error(t(actionErrorMessage(error)));
    // Show what is really saved, for example a time someone else just took.
    void refresh();
  };
  return useMutation({
    mutationFn: action,
    onSuccess: async (_, input) => {
      toast.success(
        t(success),
        undo && {
          action: {
            label: t("تراجع"),
            onClick: () => void undo(input).then(refresh, failed),
          },
        },
      );
      await refresh();
      onDone?.();
    },
    onError: failed,
  });
}
