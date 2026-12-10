import { describe, expect, it } from "vitest";
import { brlFromCents, isoDate, parseBrlToCents } from "@/lib/format";

describe("format helpers", () => {
  it("formats habit dates without shifting their month", () => {
    expect(isoDate(2026, 12, 1)).toBe("2026-12-01");
    expect(isoDate(2026, 1, 9)).toBe("2026-01-09");
  });

  it("formats integer cents as BRL currency", () => {
    const formatted = brlFromCents(142590).replace(/\u00a0/g, " ");
    expect(formatted).toBe("R$ 1.425,90");
    expect(brlFromCents(0).replace(/\u00a0/g, " ")).toBe("R$ 0,00");
  });

  it("parses Brazilian and dot-decimal currency inputs into integer cents", () => {
    expect(parseBrlToCents("120,50")).toBe(12050);
    expect(parseBrlToCents("1.234,56")).toBe(123456);
    expect(parseBrlToCents("R$ 45,90")).toBe(4590);
    expect(parseBrlToCents("120.50")).toBe(12050);
    expect(parseBrlToCents("0")).toBe(0);
  });

  it("rejects empty, negative, or non-numeric currency strings", () => {
    expect(parseBrlToCents("")).toBeNull();
    expect(parseBrlToCents("   ")).toBeNull();
    expect(parseBrlToCents("-10,00")).toBeNull();
    expect(parseBrlToCents("abc")).toBeNull();
  });
});
