import { z } from "zod";
import { isoDaySchema } from "@/lib/validators/habits";

export const expenseKindSchema = z.enum(["gasto", "receita"]);
export type ExpenseKind = z.infer<typeof expenseKindSchema>;

export const expenseIdSchema = z
  .string()
  .uuid("Identificador de lançamento inválido.");

export const expensesQuerySchema = z.object({
  year: z.coerce
    .number()
    .int("Ano inválido.")
    .min(2000, "Ano fora do intervalo permitido.")
    .max(2100, "Ano fora do intervalo permitido."),
  month: z.coerce
    .number()
    .int("Mês inválido.")
    .min(1, "O mês deve estar entre 1 e 12.")
    .max(12, "O mês deve estar entre 1 e 12."),
});

const amountCentsSchema = z
  .number()
  .int("O valor deve ser informado em centavos.")
  .positive("O valor deve ser maior que zero.")
  .max(1_000_000_000, "Valor muito alto.");

export const createExpenseSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(1, "Informe uma descrição para o lançamento.")
      .max(140, "A descrição pode ter no máximo 140 caracteres."),
    amountCents: amountCentsSchema,
    kind: expenseKindSchema.default("gasto"),
    category: z
      .string()
      .trim()
      .max(40, "A categoria pode ter no máximo 40 caracteres.")
      .optional()
      .default(""),
    spentOn: isoDaySchema,
    wishlistItemId: z.string().uuid().nullable().optional().default(null),
  })
  .transform((data) => ({
    ...data,
    category:
      data.kind === "receita"
        ? data.category || "Entrada"
        : data.category || "Outros",
  }));

export const updateExpenseSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(1, "Informe uma descrição para o lançamento.")
      .max(140, "A descrição pode ter no máximo 140 caracteres.")
      .optional(),
    amountCents: amountCentsSchema.optional(),
    kind: expenseKindSchema.optional(),
    category: z
      .string()
      .trim()
      .min(1, "Informe a categoria.")
      .max(40, "A categoria pode ter no máximo 40 caracteres.")
      .optional(),
    spentOn: isoDaySchema.optional(),
  })
  .refine(
    (data) =>
      data.description !== undefined ||
      data.amountCents !== undefined ||
      data.kind !== undefined ||
      data.category !== undefined ||
      data.spentOn !== undefined,
    { message: "Informe ao menos um campo para atualizar." },
  );

export type ExpensesQueryInput = z.infer<typeof expensesQuerySchema>;
export type CreateExpenseInput = z.input<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.input<typeof updateExpenseSchema>;

export interface ExpenseDto {
  id: string;
  description: string;
  amountCents: number;
  kind: ExpenseKind;
  category: string;
  spentOn: string;
  wishlistItemId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategorySummaryDto {
  category: string;
  totalCents: number;
  percentage: number;
}

export interface ExpensesMonthResponseDto {
  year: number;
  month: number;
  items: ExpenseDto[];
  summary: {
    incomeCents: number;
    spentCents: number;
    balanceCents: number;
    byCategory: ExpenseCategorySummaryDto[];
  };
}

export function toExpenseDto(row: {
  id: string;
  description: string;
  amountCents: number;
  kind: ExpenseKind;
  category: string;
  spentOn: string;
  wishlistItemId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ExpenseDto {
  return {
    id: row.id,
    description: row.description,
    amountCents: row.amountCents,
    kind: row.kind,
    category: row.category,
    spentOn: row.spentOn,
    wishlistItemId: row.wishlistItemId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
