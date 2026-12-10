import { z } from "zod";
import { isoDaySchema } from "@/lib/validators/habits";

export const wishlistFilterSchema = z.enum(["all", "pending", "bought"]);
export type WishlistFilter = z.infer<typeof wishlistFilterSchema>;

export const wishlistIdSchema = z
  .string()
  .uuid("Identificador do item da wishlist inválido.");

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const safeExternalUrlSchema = z
  .string()
  .trim()
  .max(2048, "O link é muito longo.")
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional()
  .transform((value) => (value === undefined ? null : value))
  .refine(
    (value) => value === null || isSafeHttpUrl(value),
    "Informe um link válido começando com http:// ou https://.",
  );

const optionalPriceCentsSchema = z
  .number()
  .int("O preço deve ser informado em centavos.")
  .min(0, "O preço não pode ser negativo.")
  .max(1_000_000_000, "Valor muito alto.")
  .nullable()
  .optional()
  .transform((value) => (value === undefined ? null : value));

export const createWishlistSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Informe o que você deseja.")
    .max(140, "O título pode ter no máximo 140 caracteres."),
  category: z
    .string()
    .trim()
    .max(40, "A categoria pode ter no máximo 40 caracteres.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : "Geral")),
  priceCents: optionalPriceCentsSchema,
  link: safeExternalUrlSchema,
});

export const recordWishlistExpenseSchema = z.object({
  amountCents: z
    .number()
    .int("O valor deve ser informado em centavos.")
    .positive("Informe um valor maior que zero para lançar nos gastos.")
    .max(1_000_000_000, "Valor muito alto.")
    .optional(),
  category: z
    .string()
    .trim()
    .min(1, "Escolha uma categoria para o gasto.")
    .max(40, "A categoria pode ter no máximo 40 caracteres."),
  spentOn: isoDaySchema,
});

export const updateWishlistSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Informe o que você deseja.")
      .max(140, "O título pode ter no máximo 140 caracteres.")
      .optional(),
    category: z
      .string()
      .trim()
      .min(1, "Informe a categoria.")
      .max(40, "A categoria pode ter no máximo 40 caracteres.")
      .optional(),
    priceCents: z
      .number()
      .int("O preço deve ser informado em centavos.")
      .min(0, "O preço não pode ser negativo.")
      .max(1_000_000_000, "Valor muito alto.")
      .nullable()
      .optional(),
    link: z
      .string()
      .trim()
      .max(2048, "O link é muito longo.")
      .transform((value) => (value === "" ? null : value))
      .nullable()
      .optional()
      .refine(
        (value) => value === undefined || value === null || isSafeHttpUrl(value),
        "Informe um link válido começando com http:// ou https://.",
      ),
    bought: z.boolean().optional(),
    recordExpense: recordWishlistExpenseSchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.category !== undefined ||
      data.priceCents !== undefined ||
      data.link !== undefined ||
      data.bought !== undefined,
    { message: "Informe ao menos um campo para atualizar." },
  )
  .refine(
    (data) => data.recordExpense === undefined || data.bought === true,
    {
      message:
        "Só é possível lançar o item nos gastos ao marcá-lo como comprado.",
      path: ["recordExpense"],
    },
  );

export type CreateWishlistInput = z.input<typeof createWishlistSchema>;
export type UpdateWishlistInput = z.input<typeof updateWishlistSchema>;

export interface WishlistItemDto {
  id: string;
  title: string;
  category: string;
  priceCents: number | null;
  link: string | null;
  bought: boolean;
  boughtAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WishlistListResponseDto {
  filter: WishlistFilter;
  items: WishlistItemDto[];
  summary: {
    totalCount: number;
    pendingCount: number;
    boughtCount: number;
    pendingTotalCents: number;
  };
}

export function toWishlistItemDto(row: {
  id: string;
  title: string;
  category: string;
  priceCents: number | null;
  link: string | null;
  bought: boolean;
  boughtAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): WishlistItemDto {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    priceCents: row.priceCents,
    link: row.link,
    bought: row.bought,
    boughtAt: row.boughtAt ? row.boughtAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
