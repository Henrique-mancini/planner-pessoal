import { describe, expect, it } from "vitest";
import {
  computeBestStreak,
  computeCurrentStreak,
  computeMonthlyCompletion,
  daysInMonth,
  isValidIsoDay,
  monthDateRange,
  previousIsoDay,
} from "@/lib/habits";

describe("habit date and streak helpers", () => {
  it("validates real calendar ISO dates", () => {
    expect(isValidIsoDay("2026-12-10")).toBe(true);
    expect(isValidIsoDay("2024-02-29")).toBe(true); // bissexto
    expect(isValidIsoDay("2026-02-29")).toBe(false); // não bissexto
    expect(isValidIsoDay("2026-02-30")).toBe(false);
    expect(isValidIsoDay("2026-13-01")).toBe(false);
    expect(isValidIsoDay("10/12/2026")).toBe(false);
  });

  it("computes month boundaries and previous day across year rollover", () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(monthDateRange(2026, 12)).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(previousIsoDay("2026-01-01")).toBe("2025-12-31");
  });

  it("computes current streak including active streak ending yesterday", () => {
    expect(
      computeCurrentStreak(
        ["2026-12-08", "2026-12-09", "2026-12-10"],
        "2026-12-10",
      ),
    ).toBe(3);

    // Ainda não marcou hoje, mas marcou ontem e anteontem -> streak segue ativa
    expect(
      computeCurrentStreak(["2026-12-08", "2026-12-09"], "2026-12-10"),
    ).toBe(2);

    // Pulou ontem e hoje -> streak zerada
    expect(computeCurrentStreak(["2026-12-08"], "2026-12-10")).toBe(0);
    expect(computeCurrentStreak([], "2026-12-10")).toBe(0);
  });

  it("computes best streak deduplicating dates", () => {
    expect(
      computeBestStreak([
        "2026-11-30",
        "2026-12-01",
        "2026-12-01",
        "2026-12-02",
        "2026-12-05",
        "2026-12-06",
      ]),
    ).toBe(3);
    expect(computeBestStreak([])).toBe(0);
  });

  it("computes bounded monthly completion percentages", () => {
    expect(computeMonthlyCompletion(0, 31)).toBe(0);
    expect(computeMonthlyCompletion(15, 30)).toBe(50);
    expect(computeMonthlyCompletion(31, 31)).toBe(100);
    expect(computeMonthlyCompletion(40, 30)).toBe(100);
  });
});
