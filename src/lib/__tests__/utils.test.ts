import { describe, it, expect } from "vitest";
import { cn, dateToPeriod } from "../utils";

describe("cn (class names merger)", () => {
  it("merges simple classes", () => {
    expect(cn("text-sm", "font-bold")).toBe("text-sm font-bold");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "hidden", "extra")).toBe("base extra");
  });

  it("deduplicates tailwind conflicts", () => {
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });

  it("handles empty input", () => {
    expect(cn()).toBe("");
  });
});

describe("dateToPeriod", () => {
  it("returns 1º Bimestre for Jan-Mar", () => {
    expect(dateToPeriod("2025-01-15")).toBe("1º Bimestre");
    expect(dateToPeriod("2025-02-28")).toBe("1º Bimestre");
    expect(dateToPeriod("2025-03-31")).toBe("1º Bimestre");
  });

  it("returns 2º Bimestre for Apr-Jun", () => {
    expect(dateToPeriod("2025-04-01")).toBe("2º Bimestre");
    expect(dateToPeriod("2025-06-30")).toBe("2º Bimestre");
  });

  it("returns 3º Bimestre for Jul-Sep", () => {
    expect(dateToPeriod("2025-07-15")).toBe("3º Bimestre");
    expect(dateToPeriod("2025-09-30")).toBe("3º Bimestre");
  });

  it("returns 4º Bimestre for Oct-Dec", () => {
    expect(dateToPeriod("2025-10-01")).toBe("4º Bimestre");
    expect(dateToPeriod("2025-12-25")).toBe("4º Bimestre");
  });
});
