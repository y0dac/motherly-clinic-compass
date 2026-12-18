import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({
  log: [] as unknown[][],
  result: {
    data: [{ id: "x" }] as { id: string }[] | null,
    error: null as null | { code: string; message: string },
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from(table: string) {
      const chain = new Proxy(
        {},
        {
          get: (_, method: string) =>
            method === "then"
              ? (resolve: (value: unknown) => void) => resolve(calls.result)
              : (...args: unknown[]) => {
                  calls.log.push([table, method, ...args]);
                  return chain;
                },
        },
      );
      return chain;
    },
  },
}));

import {
  actionErrorMessage,
  addBill,
  addTask,
  cancelAppointment,
  parsePrice,
  parseVitals,
  saveAppointment,
  setBillPaid,
} from "@/lib/clinic-actions";
import type { NurseTaskView, PatientView } from "@/lib/clinic-data";
import { groupTasks, nursesOnShift, searchPatients, shiftHours } from "@/lib/staff";
import { openDays } from "@/lib/visits";

const patient = (over: Partial<PatientView>) =>
  ({
    id: "p",
    name: "ياسمين حسن",
    phone: "01098765432",
    room: null,
    status: "متابعة حمل",
    doctorId: "d1",
    ...over,
  }) as PatientView;
const patients = [
  patient({ id: "p1" }),
  patient({
    id: "p2",
    name: "رحاب علي",
    phone: "01187654321",
    room: "غرفة 3",
    status: "ولادة",
    doctorId: "d3",
  }),
];
const ids = (q: string, filters?: Parameters<typeof searchPatients>[2]) =>
  searchPatients(patients, q, filters).map((p) => p.id);

describe("searchPatients", () => {
  it("finds by name, phone or room, in either kind of digits", () => {
    expect(ids("رحاب")).toEqual(["p2"]);
    expect(ids("٠١٠٩٨")).toEqual(["p1"]);
    expect(ids("0118 765")).toEqual(["p2"]);
    expect(ids("غرفه ٣")).toEqual(["p2"]);
  });
  it("finds the English form of a name", () => {
    expect(ids("yasmin", { translate: (n) => (n === "ياسمين حسن" ? "Yasmin Hassan" : n) })).toEqual(
      ["p1"],
    );
  });
  it("combines search with filters", () => {
    expect(ids("", { status: "ولادة" })).toEqual(["p2"]);
    expect(ids("رحاب", { doctorId: "d1" })).toEqual([]);
  });
});

describe("groupTasks", () => {
  const task = (id: string, dueAt: string, done = false) => ({ id, dueAt, done }) as NurseTaskView;
  it("puts the most overdue first and keeps only today's finished tasks, by the Cairo day", () => {
    const now = new Date("2026-12-18T22:30:00Z"); // 00:30 on the 19th in Cairo
    const groups = groupTasks(
      [
        task("later", "2026-12-19T08:00:00Z"),
        task("late", "2026-12-18T21:00:00Z"),
        task("latest", "2026-12-18T09:00:00Z"),
        task("done-yesterday", "2026-12-18T20:00:00Z", true),
        task("done-today", "2026-12-18T22:10:00Z", true),
      ],
      now,
    );
    expect(groups.next?.id).toBe("latest");
    expect(groups.overdue.map((t) => t.id)).toEqual(["late"]);
    expect(groups.later.map((t) => t.id)).toEqual(["later"]);
    expect(groups.done.map((t) => t.id)).toEqual(["done-today"]);
  });
});

describe("shifts", () => {
  it("reads hours from the shift text", () => {
    expect(shiftHours("صباحي 8ص - 4م")).toEqual({ from: 8, to: 16 });
    expect(shiftHours("مسائي ٤م - ١٢ص")).toEqual({ from: 16, to: 0 });
    expect(shiftHours("حسب الجدول")).toBeNull();
  });
  it("handles a shift that runs past midnight", () => {
    const nurse = (id: string, shift: string) => ({ id, name: id, shift, ward: "" });
    const team = [
      nurse("evening", "4م - 12ص"),
      nurse("night", "12ص - 8ص"),
      nurse("late", "10م - 6ص"),
    ];
    const on = (iso: string) => nursesOnShift(team, new Date(iso)).map((n) => n.id);
    expect(on("2026-12-18T21:00:00Z")).toEqual(["evening", "late"]); // 23:00 Cairo
    expect(on("2026-12-18T23:00:00Z")).toEqual(["night", "late"]); // 01:00 Cairo
  });
});

describe("openDays", () => {
  it("drops taken times but keeps a full day in place", () => {
    const now = new Date("2026-12-18T08:00:00Z"); // Friday
    const schedule = [{ day: "السبت", from: "10:00", to: "11:00" }];
    const days = openDays(schedule, ["2026-12-19T08:00:00Z", "2026-12-19T08:30:00Z"], now);
    expect(days.map((d) => [d.date, d.slots.length])).toEqual([
      ["2026-12-19", 0],
      ["2026-12-26", 2],
    ]);
  });
});

describe("staff writes", () => {
  beforeEach(() => {
    calls.log.length = 0;
    calls.result = { data: [{ id: "x" }], error: null };
  });
  const input = {
    patientId: "p1",
    doctorId: "d1",
    startsAt: "2026-12-19T08:00:00.000Z",
    type: "كشف",
  };
  const row = { patient_id: "p1", doctor_id: "d1", starts_at: input.startsAt, type: "كشف" };

  it("inserts a new appointment, and updates only the one being moved", async () => {
    await saveAppointment(input);
    expect(calls.log).toEqual([
      ["appointments", "insert", row],
      ["appointments", "select", "id"],
    ]);
    calls.log.length = 0;
    await saveAppointment({ ...input, id: "a1" });
    expect(calls.log).toContainEqual(["appointments", "update", row]);
    expect(calls.log).toContainEqual(["appointments", "eq", "id", "a1"]);
  });
  it("limits cancel and payment to one row", async () => {
    await cancelAppointment("a1");
    await setBillPaid({ id: "b1", paid: true });
    expect(calls.log).toContainEqual(["appointments", "eq", "id", "a1"]);
    expect(calls.log).toContainEqual(["bills", "update", { paid: true }]);
    expect(calls.log).toContainEqual(["bills", "eq", "id", "b1"]);
  });
  it("sends tasks and bills with database column names", async () => {
    await addTask({ patientId: "p1", task: " قياس ", dueAt: "2026-12-19T08:00:00Z" });
    await addBill({ patientId: "p1", service: "كشف", price: 400 });
    expect(calls.log).toContainEqual([
      "nurse_tasks",
      "insert",
      { patient_id: "p1", task: "قياس", due_at: "2026-12-19T08:00:00Z" },
    ]);
    expect(calls.log).toContainEqual([
      "bills",
      "insert",
      { patient_id: "p1", service: "كشف", price: 400 },
    ]);
  });
  it("treats a write that changed nothing as a failure", async () => {
    calls.result = { data: [], error: null };
    const error = await cancelAppointment("a1").catch((e: unknown) => e);
    expect(actionErrorMessage(error)).toContain("صلاحية");
  });
  it("explains a time that was just taken", async () => {
    calls.result = { data: null, error: { code: "23505", message: "" } };
    const error = await saveAppointment(input).catch((e: unknown) => e);
    expect(actionErrorMessage(error)).toContain("حجزه للتو");
  });
});

describe("form values", () => {
  it("reads vitals in Arabic digits and allows gaps", () => {
    const { values, errors } = parseVitals({ bp: "١٢٠/٨٠", pulse: "٧٨", temp: "٣٧٫٥", weight: "" });
    expect(errors).toEqual({});
    expect(values).toEqual({ bp: "120/80", pulse: 78, temp: 37.5, weight: null });
  });
  it("flags mistyped vitals", () => {
    const { errors } = parseVitals({ bp: "120", pulse: "780", temp: "abc", weight: "68" });
    expect(Object.keys(errors).sort()).toEqual(["bp", "pulse", "temp"]);
  });
  it("accepts only prices above zero", () => {
    expect(parsePrice("٤٠٠")).toBe(400);
    expect(parsePrice("1,250")).toBe(1250);
    expect([parsePrice(""), parsePrice("0"), parsePrice("-5"), parsePrice("abc")]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});
