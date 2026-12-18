import { ChoiceCard } from "@/components/ChoiceCard";
import { usePreferences } from "@/components/Preferences";
import type { BookingSlot } from "@/lib/booking";
import { formatDayNumber, formatMonth, formatTime, formatWeekday } from "@/lib/format";
import type { OpenDay } from "@/lib/visits";

const dayParts = [
  { label: "صباحاً", from: 0, to: 12 },
  { label: "بعد الظهر", from: 12, to: 17 },
  { label: "مساءً", from: 17, to: 24 },
];

/** Days across, then that day's open times. Opens on the first day with room. */
export function SlotPicker({
  days,
  date,
  onDate,
  startsAt,
  onSlot,
}: {
  days: OpenDay[];
  date: string | null;
  onDate: (date: string) => void;
  startsAt: string | null | undefined;
  onSlot: (slot: BookingSlot) => void;
}) {
  const { language, t } = usePreferences();
  const open = days.filter((day) => day.slots.length > 0);
  const activeDay = open.find((day) => day.date === date) ?? open[0];
  if (!activeDay) return null;
  return (
    <>
      <div
        role="group"
        aria-label={t("اختر اليوم")}
        // The negative margin keeps focus rings from being clipped.
        className="-m-1 flex gap-2 overflow-x-auto p-1 pb-3 sm:flex-wrap"
      >
        {days.map((day) => (
          <ChoiceCard
            key={day.date}
            disabled={day.slots.length === 0}
            selected={activeDay.date === day.date}
            onClick={() => onDate(day.date)}
            className="min-w-24 shrink-0 px-4 py-3 text-center"
          >
            <span className="block">{formatWeekday(day.date, language)}</span>
            <span className="block text-3xl font-bold leading-tight">
              {formatDayNumber(day.date, language)}
            </span>
            <span className="block">
              {day.slots.length === 0 ? t("مكتمل") : formatMonth(day.date, language)}
            </span>
          </ChoiceCard>
        ))}
      </div>
      {dayParts.map((part) => {
        const slots = activeDay.slots.filter((slot) => {
          const hour = Number(slot.time.slice(0, 2));
          return hour >= part.from && hour < part.to;
        });
        return (
          slots.length > 0 && (
            <section key={part.label} className="mt-6">
              <h3 className="mb-3 font-bold">{t(part.label)}</h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
                {slots.map((slot) => (
                  <ChoiceCard
                    key={slot.startsAt}
                    selected={startsAt === slot.startsAt}
                    onClick={() => onSlot(slot)}
                    className="min-h-12 px-2 py-0 text-center text-base font-semibold tabular-nums"
                  >
                    {formatTime(slot.startsAt, language)}
                  </ChoiceCard>
                ))}
              </div>
            </section>
          )
        );
      })}
    </>
  );
}
