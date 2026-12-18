import {
  BedIcon,
  BillIcon,
  BookIcon,
  ClockIcon,
  FileIcon,
  FindIcon,
  HomeIcon,
  PriceIcon,
  SunIcon,
  TaskIcon,
  TeamIcon,
  WeekIcon,
  type TabIcon,
} from "@/components/art/tab-icons";
import type { AppRole } from "@/lib/auth";

export type DashboardView = { id: string; label: string; icon: TabIcon };

/** The sections of each role's page, in rail order. The first is the default. */
export const roleViews = {
  patient: [
    { id: "home", label: "الرئيسية", icon: HomeIcon },
    { id: "book", label: "احجزي", icon: BookIcon },
    { id: "visits", label: "زياراتي", icon: ClockIcon },
    { id: "file", label: "ملفي", icon: FileIcon },
    { id: "bills", label: "فواتيري", icon: BillIcon },
  ],
  doctor: [
    { id: "today", label: "يومي", icon: SunIcon },
    { id: "patients", label: "المريضات", icon: FindIcon },
    { id: "week", label: "الأسبوع القادم", icon: WeekIcon },
  ],
  nurse: [
    { id: "tasks", label: "المهام", icon: TaskIcon },
    { id: "ward", label: "الغرف", icon: BedIcon },
    { id: "team", label: "الفريق", icon: TeamIcon },
  ],
  admin: [
    { id: "overview", label: "نظرة عامة", icon: HomeIcon },
    { id: "patients", label: "المريضات", icon: FindIcon },
    { id: "appointments", label: "المواعيد", icon: ClockIcon },
    { id: "billing", label: "الفواتير", icon: BillIcon },
    { id: "team", label: "الأسعار", icon: PriceIcon },
  ],
} as const satisfies Record<AppRole, readonly DashboardView[]>;

export type ViewOf<R extends AppRole> = (typeof roleViews)[R][number]["id"];

export function parseView<R extends AppRole>(role: R, value: unknown): ViewOf<R> | undefined {
  const views: readonly DashboardView[] = roleViews[role];
  return views.find((v) => v.id === value)?.id as ViewOf<R> | undefined;
}
