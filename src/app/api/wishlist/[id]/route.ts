import { and, eq } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { expenses, wishlistItems } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import { toExpenseDto } from "@/lib/validators/expenses";
import {
  toWishlistItemDto,
  updateWishlistSchema,
  wishlistIdSchema,
} from "@/lib/validators/wishlist";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/wishlist/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = wishlistIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador do item inválido." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 },
    );
  }

  const parsed = updateWishlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { recordExpense, ...itemFields } = parsed.data;
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(wishlistItems)
      .where(
        and(
          eq(wishlistItems.id, parsedId.data),
          eq(wishlistItems.userId, session.user.id),
        ),
      )
      .limit(1);

    if (!existing) {
      return { status: "not_found" as const };
    }

    const plannedExpenseAmountCents = recordExpense
      ? (recordExpense.amountCents ??
        itemFields.priceCents ??
        existing.priceCents ??
        0)
      : null;

    if (plannedExpenseAmountCents !== null && plannedExpenseAmountCents <= 0) {
      return { status: "invalid_expense_amount" as const };
    }

    const updatePayload: Partial<typeof wishlistItems.$inferInsert> = {
      ...itemFields,
    };

    if (itemFields.bought !== undefined) {
      updatePayload.boughtAt = itemFields.bought ? new Date() : null;
    }

    const [updated] = await tx
      .update(wishlistItems)
      .set(updatePayload)
      .where(
        and(
          eq(wishlistItems.id, parsedId.data),
          eq(wishlistItems.userId, session.user.id),
        ),
      )
      .returning();

    let createdExpense = null;

    if (recordExpense && plannedExpenseAmountCents !== null) {
      const [expenseRow] = await tx
        .insert(expenses)
        .values({
          userId: session.user.id,
          description: updated.title,
          amountCents: plannedExpenseAmountCents,
          kind: "gasto",
          category: recordExpense.category,
          spentOn: recordExpense.spentOn,
          wishlistItemId: updated.id,
        })
        .returning();

      createdExpense = toExpenseDto(expenseRow);
    }

    return {
      status: "ok" as const,
      item: toWishlistItemDto(updated),
      createdExpense,
    };
  });

  if (result.status === "not_found") {
    return NextResponse.json(
      { error: "Item da wishlist não encontrado." },
      { status: 404 },
    );
  }

  if (result.status === "invalid_expense_amount") {
    return NextResponse.json(
      { error: "Informe um valor maior que zero para registrar nos gastos." },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      item: result.item,
      createdExpense: result.createdExpense,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/wishlist/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = wishlistIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador do item inválido." },
      { status: 400 },
    );
  }

  const db = getDb();
  const [deleted] = await db
    .delete(wishlistItems)
    .where(
      and(
        eq(wishlistItems.id, parsedId.data),
        eq(wishlistItems.userId, session.user.id),
      ),
    )
    .returning({ id: wishlistItems.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Item da wishlist não encontrado." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { deleted: true, id: deleted.id },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
