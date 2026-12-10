import { and, desc, eq, gte, lte } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { expenses, wishlistItems } from "@/db/schema";
import { monthDateRange } from "@/lib/habits";
import { requireApiSession } from "@/lib/session";
import {
  createExpenseSchema,
  expensesQuerySchema,
  toExpenseDto,
  type ExpenseCategorySummaryDto,
  type ExpensesMonthResponseDto,
} from "@/lib/validators/expenses";

export async function GET(request: NextRequest) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const parsed = expensesQuerySchema.safeParse({
    year: params.get("year"),
    month: params.get("month"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Parâmetros de consulta inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { year, month } = parsed.data;
  const { start, end } = monthDateRange(year, month);
  const db = getDb();

  const rows = await db
    .select()
    .from(expenses)
    .where(
      and(
        eq(expenses.userId, session.user.id),
        gte(expenses.spentOn, start),
        lte(expenses.spentOn, end),
      ),
    )
    .orderBy(desc(expenses.spentOn), desc(expenses.createdAt));

  let incomeCents = 0;
  let spentCents = 0;
  const categoryTotals = new Map<string, number>();

  for (const row of rows) {
    if (row.kind === "receita") {
      incomeCents += row.amountCents;
    } else {
      spentCents += row.amountCents;
      categoryTotals.set(
        row.category,
        (categoryTotals.get(row.category) ?? 0) + row.amountCents,
      );
    }
  }

  const byCategory: ExpenseCategorySummaryDto[] = Array.from(
    categoryTotals.entries(),
  )
    .map(([category, totalCents]) => ({
      category,
      totalCents,
      percentage:
        spentCents > 0 ? Math.round((totalCents / spentCents) * 100) : 0,
    }))
    .sort((a, b) => b.totalCents - a.totalCents);

  const payload: ExpensesMonthResponseDto = {
    year,
    month,
    items: rows.map(toExpenseDto),
    summary: {
      incomeCents,
      spentCents,
      balanceCents: incomeCents - spentCents,
      byCategory,
    },
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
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

  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  if (data.wishlistItemId) {
    const [ownedWish] = await db
      .select({ id: wishlistItems.id })
      .from(wishlistItems)
      .where(
        and(
          eq(wishlistItems.id, data.wishlistItemId),
          eq(wishlistItems.userId, session.user.id),
        ),
      )
      .limit(1);

    if (!ownedWish) {
      return NextResponse.json(
        { error: "Item da wishlist não encontrado." },
        { status: 404 },
      );
    }
  }

  const [created] = await db
    .insert(expenses)
    .values({
      userId: session.user.id,
      description: data.description,
      amountCents: data.amountCents,
      kind: data.kind,
      category: data.category,
      spentOn: data.spentOn,
      wishlistItemId: data.wishlistItemId,
    })
    .returning();

  return NextResponse.json(toExpenseDto(created), {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}
