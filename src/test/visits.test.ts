import { describe, expect, it } from "vitest";
import { formatDay, formatTime } from "@/lib/format";
import { nextVisitDate, resolveStep, splitVisits } from "@/lib/visits";

const at = (startsAt: string) => ({ startsAt });

describe("splitVisits", () => {
  it("orders both lists and keeps a visit under way as upcoming", () => {
    const now = new Date("2026-12-18T10:10:00Z");
    const visits = [
      "2026-12-20T08:00Z",
      "2026-12-18T10:00Z",
      "2026-12-01T08:00Z",
      "2026-12-10T08:00Z",
    ];
    const { upcoming, past } = splitVisits(visits.map(at), now);
    expect(upcoming.map((v) => v.startsAt)).toEqual(["2026-12-18T10:00Z", "2026-12-20T08:00Z"]);
    expect(past.map((v) => v.startsAt)).toEqual(["2026-12-10T08:00Z", "2026-12-01T08:00Z"]);
  });
});

describe("nextVisitDate", () => {
  it("keeps an earlier visit, and uses the Cairo day", () => {
    expect(nextVisitDate([at("2026-12-20T08:00Z")], "2026-12-25T08:00Z")).toBe("2026-12-20");
    expect(nextVisitDate([], "2026-12-20T22:30Z")).toBe("2026-12-21");
  });
});

describe("resolveStep", () => {
  const none = { reason: false, doctor: false, time: false };
  it("never skips an unanswered question", () => {
    expect(resolveStep(undefined, none)).toBe("reason");
    expect(resolveStep("review", none)).toBe("reason");
    expect(resolveStep("review", { ...none, reason: true, doctor: true })).toBe("time");
  });
  it("lets an earlier answer be changed", () => {
    expect(resolveStep("doctor", { reason: true, doctor: true, time: true })).toBe("doctor");
  });
});

describe("clinic dates", () => {
  it("shows Cairo time in both languages", () => {
    expect(formatDay("2026-12-20T22:30:00Z", "en")).toBe("Monday 21 December");
    expect(formatTime("2026-12-20T09:00:00Z", "en")).toMatch(/^11:00\sam$/i);
    expect(formatDay("2026-12-21", "ar")).toContain("ديسمبر");
  });
});
