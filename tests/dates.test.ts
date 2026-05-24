import { describe, expect, it } from "vitest";
import {
  formatDateLabel,
  formatMonthDay,
  getFiveYearWindow,
  getLocalDateParts,
  getMonthRange,
  parseDateInput,
  toDateInputValue
} from "../lib/dates";

describe("date helpers", () => {
  it("formats local date parts using YYYY-MM-DD", () => {
    expect(getLocalDateParts(new Date(2026, 4, 3))).toEqual({
      date: "2026-05-03",
      year: 2026,
      month: 5,
      day: 3
    });
  });

  it("builds the five-year window from the base year", () => {
    expect(getFiveYearWindow(2026)).toEqual([2026, 2025, 2024, 2023, 2022]);
  });

  it("handles month ranges including leap years", () => {
    expect(getMonthRange(2024, 2)).toEqual({
      start: "2024-02-01",
      end: "2024-02-29",
      lastDay: 29
    });
  });

  it("round-trips date input values", () => {
    expect(toDateInputValue(2026, 5, 9)).toBe("2026-05-09");
    expect(parseDateInput("2026-05-09")).toEqual({
      year: 2026,
      month: 5,
      day: 9
    });
  });

  it("formats Chinese date labels", () => {
    expect(formatMonthDay(5, 24)).toBe("5月24日");
    expect(formatDateLabel("2026-05-24")).toBe("2026年5月24日");
  });
});
