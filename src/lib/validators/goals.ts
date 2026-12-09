import { z } from "zod";

export const goalScopeSchema = z.enum(["year", "month"]);
export type GoalScope = z.infer<typeof goalScopeSchema>;

const yearSchema = z.coerce
  .number()
  .int("Ano inválido.")
  .min(2000, "Ano fora do intervalo permitido.")
  .max(2100, "Ano fora do intervalo permitido.");

const monthSchema = z.coerce
  .number()
  .int("Mês inválido.")
  .min(1, "O mês deve estar entre 1 e 12.")
  .max(12, "O mês deve estar entre 1 e 12.");

export const goalsQuerySchema = z
  .object({
    scope: goalScopeSchema,
    year: yearSchema,
    month: z
      .union([monthSchema, z.null(), z.undefined()])
      .transform((val) => (val === undefined ? null : val)),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "year" && data.month !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["month"],
        message: "Metas anuais não devem informar mês.",
      });
    }
    if (data.scope === "month" && data.month === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["month"],
        message: "Informe o mês (1 a 12) para metas mensais.",
      });
    }
  });

export const createGoalSchema = z
  .object({
    scope: goalScopeSchema,
    year: yearSchema,
    month: monthSchema.nullable().optional().default(null),
    category: z
      .string()
      .trim()
      .min(1, "Informe a área da meta.")
      .max(40, "A área pode ter no máximo 40 caracteres."),
    title: z
      .string()
      .trim()
      .min(1, "Digite o título da meta.")
      .max(160, "A meta pode ter no máximo 160 caracteres."),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "year" && data.month !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["month"],
        message: "Metas anuais não devem informar mês.",
      });
    }
    if (data.scope === "month" && data.month === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["month"],
        message: "Informe o mês (1 a 12) para metas mensais.",
      });
    }
  });

export const updateGoalSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Digite o título da meta.")
      .max(160, "A meta pode ter no máximo 160 caracteres.")
      .optional(),
    category: z
      .string()
      .trim()
      .min(1, "Informe a área da meta.")
      .max(40, "A área pode ter no máximo 40 caracteres.")
      .optional(),
    done: z.boolean().optional(),
    position: z.number().int().min(0).max(100_000).optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.category !== undefined ||
      data.done !== undefined ||
      data.position !== undefined,
    { message: "Informe ao menos um campo para atualizar." },
  );

export const goalIdSchema = z.string().uuid("Identificador de meta inválido.");

export type GoalsQueryInput = z.infer<typeof goalsQuerySchema>;
export type CreateGoalInput = z.input<typeof createGoalSchema>;
export type UpdateGoalInput = z.input<typeof updateGoalSchema>;

export interface GoalDto {
  id: string;
  scope: GoalScope;
  year: number;
  month: number | null;
  category: string;
  title: string;
  done: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export function toGoalDto(row: {
  id: string;
  scope: GoalScope;
  year: number;
  month: number | null;
  category: string;
  title: string;
  done: boolean;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}): GoalDto {
  return {
    id: row.id,
    scope: row.scope,
    year: row.year,
    month: row.month,
    category: row.category,
    title: row.title,
    done: row.done,
    position: row.position,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
