import {
  SLOT_MINUTES,
  cairoDateString,
  generateAvailability,
  type BookingSlot,
} from "@/lib/booking";
import type { ScheduleSlot } from "@/lib/clinic-data";

/** Upcoming visits soonest first, past visits latest first. A visit under way still counts as upcoming. */
export function splitVisits<T extends { startsAt: string }>(
  visits: T[],
  now: Date,
): { upcoming: T[]; past: T[] } {
  const started = now.getTime() - SLOT_MINUTES * 60_000;
  const at = (visit: T) => new Date(visit.startsAt).getTime();
  return {
    upcoming: visits.filter((v) => at(v) > started).sort((a, b) => at(a) - at(b)),
    past: visits.filter((v) => at(v) <= started).sort((a, b) => at(b) - at(a)),
  };
}

/** The date to keep on the file after booking: the earliest visit still ahead. */
export function nextVisitDate(upcoming: { startsAt: string }[], bookedStartsAt: string): string {
  const earliest = Math.min(
    ...[bookedStartsAt, ...upcoming.map((v) => v.startsAt)].map((iso) => new Date(iso).getTime()),
  );
  return cairoDateString(new Date(earliest));
}

export type BookingStep = "reason" | "doctor" | "time" | "review";
export const bookingSteps: BookingStep[] = ["reason", "doctor", "time", "review"];

/** The step to show: the one asked for, unless an earlier answer is missing. */
export function resolveStep(
  asked: BookingStep | undefined,
  answered: { reason: boolean; doctor: boolean; time: boolean },
): BookingStep {
  const missing = !answered.reason
    ? "reason"
    : !answered.doctor
      ? "doctor"
      : !answered.time
        ? "time"
        : "review";
  const step = asked ?? "reason";
  return bookingSteps.indexOf(step) <= bookingSteps.indexOf(missing) ? step : missing;
}

export type OpenDay = { date: string; slots: BookingSlot[] };

/** The doctor's clinic days with the times still open; a full day keeps its place, empty. */
export function openDays(schedule: ScheduleSlot[], busyStartsAt: string[], now: Date): OpenDay[] {
  return generateAvailability({ schedule, busyStartsAt, now })
    .filter((day) => day.slots.length > 0)
    .map((day) => ({ date: day.date, slots: day.slots.filter((slot) => slot.available) }));
}
