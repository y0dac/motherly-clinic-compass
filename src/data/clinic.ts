/**
 * Shared formatting helper plus the public home-page service and doctor names.
 *
 * Role pages read live rows from Supabase (src/lib/clinic-data.ts). The
 * static arrays below feed the public home page, because RLS allows
 * doctors/services reads to authenticated users only. Keep the names in sync
 * with the DB seed. Prices are not shown there, so they cannot go stale.
 */
export const services = [
  { name: "كشف عادي", price: 400 },
  { name: "كشف استشاري", price: 700 },
  { name: "سونار 2D", price: 350 },
  { name: "سونار 4D", price: 900 },
  { name: "ولادة طبيعية", price: 8000 },
  { name: "ولادة قيصرية", price: 15000 },
  { name: "منظار رحمي", price: 12000 },
  { name: "تحاليل متابعة حمل", price: 600 },
  { name: "إقامة يوم بالقسم", price: 1500 },
  { name: "حضانة يوم", price: 2500 },
];

export const doctors = [
  { id: "d1", name: "د. منى عبد الرحمن", specialty: "استشاري نساء وتوليد" },
  { id: "d2", name: "د. أحمد السيد", specialty: "أخصائي حقن مجهري وعقم" },
  { id: "d3", name: "د. سارة فؤاد", specialty: "أخصائي حمل حرج" },
];

export const egp = (n: number, language: "ar" | "en" = "ar") =>
  `${n.toLocaleString(language === "en" ? "en-US" : "ar-EG")} ${language === "en" ? "EGP" : "ج.م"}`;
