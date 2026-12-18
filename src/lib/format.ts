import { CLINIC_TIME_ZONE } from "@/lib/booking";

type Language = "ar" | "en";
const locale = (language: Language) => (language === "ar" ? "ar-EG" : "en-GB");

/** A plain YYYY-MM-DD is read as noon UTC, so it stays the same day in Cairo. */
const toDate = (value: string) =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value);

function format(value: string, language: Language, options: Intl.DateTimeFormatOptions): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale(language), {
    timeZone: CLINIC_TIME_ZONE,
    ...options,
  }).format(date);
}

/** "Monday 21 December", always the clinic's own day. */
export const formatDay = (value: string, language: Language) =>
  format(value, language, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");

/** "21 December 2026". */
export const formatDate = (value: string, language: Language) =>
  format(value, language, { day: "numeric", month: "long", year: "numeric" });

export const formatDayNumber = (value: string, language: Language) =>
  format(value, language, { day: "numeric" });

export const formatMonth = (value: string, language: Language) =>
  format(value, language, { month: "long" });

export const formatWeekday = (value: string, language: Language) =>
  format(value, language, { weekday: "long" });

/** "11:00 am" at the clinic, whatever the device's time zone. */
export const formatTime = (value: string, language: Language) =>
  format(value, language, { hour: "numeric", minute: "2-digit", hour12: true });

export const formatNumber = (value: number, language: Language) =>
  value.toLocaleString(locale(language));
