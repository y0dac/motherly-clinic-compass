import { describe, expect, it } from "vitest";
import { destinationFor, parseNext } from "@/lib/next-path";

describe("parseNext", () => {
  it("accepts only names from the fixed list", () => {
    expect(parseNext("booking")).toBe("booking");
    for (const bad of ["https://evil.example", "//evil.example", "/admin", "", undefined, 1])
      expect(parseNext(bad)).toBeUndefined();
  });
});

describe("destinationFor", () => {
  it("honours next only for roles that may open it", () => {
    expect(destinationFor("patient", "booking")).toEqual({
      to: "/patient",
      search: { view: "book" },
    });
    expect(destinationFor("nurse", "booking")).toEqual({ to: "/nurse" });
    expect(destinationFor("patient", "library-admin")).toEqual({ to: "/patient" });
    expect(destinationFor("doctor", "library-admin")).toEqual({ to: "/library-admin" });
  });
});
