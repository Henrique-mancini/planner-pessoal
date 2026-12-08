export const MONTHS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

export const MONTHS_FULL = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function brl(valueInReais: number): string {
  return valueInReais.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function brlFromCents(cents: number): string {
  return brl(cents / 100);
}

/**
 * Parses Brazilian/standard decimal input strings (e.g. "120,50", "1.200,50", "120.50")
 * into non-negative integer cents. Returns null for empty or invalid values.
 */
export function parseBrlToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/[R$\s]/g, "");
  if (!cleaned) return null;

  let normalized = cleaned;
  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");

  if (hasComma && hasDot) {
    // e.g. "1.234,56" -> "1234.56"
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    // e.g. "120,50" -> "120.50"
    normalized = cleaned.replace(",", ".");
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;

  return Math.round(parsed * 100);
}
