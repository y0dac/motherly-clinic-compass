import { cairoDateString } from "@/lib/booking";
import type { NurseTaskView, NurseView, PatientView } from "@/lib/clinic-data";
import { foldText, toLatinDigits } from "@/lib/text";

/** Patients whose name, phone or room contains every word typed. */
export function searchPatients(
  patients: PatientView[],
  query: string,
  {
    status = "",
    doctorId = "",
    translate = (name: string) => name,
  }: { status?: string; doctorId?: string; translate?: (name: string) => string } = {},
): PatientView[] {
  const words = foldText(toLatinDigits(query)).split(/\s+/).filter(Boolean);
  return patients.filter((p) => {
    if (status && p.status !== status) return false;
    if (doctorId && p.doctorId !== doctorId) return false;
    const phone = toLatinDigits(p.phone ?? "").replace(/\D/g, "");
    const haystack = foldText(
      toLatinDigits(`${p.name} ${translate(p.name)} ${p.room ?? ""} ${translate(p.room ?? "")}`),
    );
    // A spaced-out phone number is still one number.
    const digits = words.join("");
    if (digits.length > 2 && /^\d+$/.test(digits) && phone.includes(digits)) return true;
    return words.every(
      (word) => haystack.includes(word) || (/^\d{3,}$/.test(word) && phone.includes(word)),
    );
  });
}

export const isToday = (iso: string, now: Date) =>
  cairoDateString(new Date(iso)) === cairoDateString(now);

/** The next task, then the rest by urgency. Finished ones are kept for today only. */
export function groupTasks(tasks: NurseTaskView[], now: Date) {
  const at = (task: NurseTaskView) => new Date(task.dueAt).getTime();
  const open = tasks.filter((task) => !task.done).sort((a, b) => at(a) - at(b));
  const [next, ...rest] = open;
  return {
    next,
    overdue: rest.filter((task) => at(task) < now.getTime()),
    later: rest.filter((task) => at(task) >= now.getTime()),
    done: tasks.filter((task) => task.done && isToday(task.dueAt, now)),
  };
}

export const hasAllVitals = ({ vitals }: PatientView) =>
  [vitals.bp, vitals.pulse, vitals.temp].every((v) => v != null && v !== "");

/** Hours from free text such as "مسائي 4م - 12ص"; null when it does not say. */
export function shiftHours(shift: string): { from: number; to: number } | null {
  const match = /(\d{1,2})\s*(ص|م)\s*[-–]\s*(\d{1,2})\s*(ص|م)/.exec(toLatinDigits(shift));
  if (!match) return null;
  const hour = (n: string, half: string) => (Number(n) % 12) + (half === "م" ? 12 : 0);
  return { from: hour(match[1]!, match[2]!), to: hour(match[3]!, match[4]!) };
}

export function nursesOnShift(nurses: NurseView[], now: Date): NurseView[] {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
  return nurses.filter((nurse) => {
    const shift = shiftHours(nurse.shift);
    if (!shift) return false;
    return shift.from < shift.to
      ? hour >= shift.from && hour < shift.to
      : hour >= shift.from || hour < shift.to; // runs past midnight
  });
}
