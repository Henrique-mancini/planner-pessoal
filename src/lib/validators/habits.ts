import { z } from "zod";
import { isValidIsoDay } from "@/lib/habits";

export const HABIT_EMOJIS = [
  "🌸",
  "💧",
  "📚",
  "🧘‍♀️",
  "🏃‍♀️",
  "🥗",
  "😴",
  "✍️",
  "💅",
  "🙏",
] as const;

export const isoDaySchema = z
  .string()
  .trim()
  .refine(isValidIsoDay, "Data inválida. Use o formato AAAA-MM-DD.");

export const habitIdSchema = z
  .string()
  .uuid("Identificador de hábito inválido.");

export const habitsQuerySchema = z.object({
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
  today: isoDaySchema.optional(),
});

export const createHabitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Digite o nome do hábito.")
    .max(80, "O nome do hábito pode ter no máximo 80 caracteres."),
  emoji: z
    .string()
    .trim()
    .min(1, "Escolha um emoji.")
    .max(16, "Emoji inválido.")
    .default("🌸"),
});

export const updateHabitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Digite o nome do hábito.")
      .max(80, "O nome do hábito pode ter no máximo 80 caracteres.")
      .optional(),
    emoji: z
      .string()
      .trim()
      .min(1, "Escolha um emoji.")
      .max(16, "Emoji inválido.")
      .optional(),
    archived: z.boolean().optional(),
    position: z.number().int().min(0).max(100_000).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.emoji !== undefined ||
      data.archived !== undefined ||
      data.position !== undefined,
    { message: "Informe ao menos um campo para atualizar." },
  );

export const toggleHabitLogSchema = z.object({
  habitId: habitIdSchema,
  day: isoDaySchema,
  /**
   * Optional explicit target state for idempotent optimistic updates.
   * When omitted, the endpoint flips the current state.
   */
  completed: z.boolean().optional(),
});

export type HabitsQueryInput = z.infer<typeof habitsQuerySchema>;
export type CreateHabitInput = z.input<typeof createHabitSchema>;
export type UpdateHabitInput = z.input<typeof updateHabitSchema>;
export type ToggleHabitLogInput = z.input<typeof toggleHabitLogSchema>;

export interface HabitItemDto {
  id: string;
  name: string;
  emoji: string;
  archived: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
  completedDays: string[];
  completedCount: number;
  completionRate: number;
  currentStreak: number;
  bestStreak: number;
}

export interface HabitsMonthResponseDto {
  year: number;
  month: number;
  daysInMonth: number;
  referenceDay: string;
  habits: HabitItemDto[];
}

export interface ToggleHabitResponseDto {
  habitId: string;
  day: string;
  completed: boolean;
}
