import { z } from "zod";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_GOAL_CATEGORIES,
} from "@/db/schema/planner";
import type { ColorSchemePreference, PlannerThemeId } from "@/lib/themes";

function normalizeCategories(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of items) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase("pt-BR");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

const categoryListSchema = (min: number, max: number, label: string) =>
  z
    .array(z.string().max(40, `Cada item em ${label} pode ter até 40 caracteres.`))
    .transform(normalizeCategories)
    .refine((arr) => arr.length >= min, {
      message: `Mantenha pelo menos ${min} item em ${label}.`,
    })
    .refine((arr) => arr.length <= max, {
      message: `Use no máximo ${max} itens em ${label}.`,
    });

export const updateSettingsSchema = z.object({
  plannerName: z
    .string()
    .trim()
    .min(1, "Informe um nome para o seu planner.")
    .max(60, "O nome do planner pode ter no máximo 60 caracteres."),
  theme: z.enum(["rose", "lavanda", "pessego", "menta"]),
  colorMode: z.enum(["system", "light", "dark"]),
  goalCategories: categoryListSchema(1, 20, "áreas das metas"),
  expenseCategories: categoryListSchema(1, 30, "categorias de gastos"),
  monthlyBudgetCents: z
    .number()
    .int("O orçamento deve ser um valor inteiro em centavos.")
    .min(0, "O orçamento não pode ser negativo.")
    .max(1_000_000_000, "Valor de orçamento muito alto.")
    .nullable(),
});

export type UpdateSettingsInput = z.input<typeof updateSettingsSchema>;
export type SettingsDto = {
  plannerName: string;
  theme: PlannerThemeId;
  colorMode: ColorSchemePreference;
  goalCategories: string[];
  expenseCategories: string[];
  monthlyBudgetCents: number | null;
};

export const DEFAULT_SETTINGS: SettingsDto = {
  plannerName: "Meu planner",
  theme: "rose",
  colorMode: "system",
  goalCategories: [...DEFAULT_GOAL_CATEGORIES],
  expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
  monthlyBudgetCents: null,
};
