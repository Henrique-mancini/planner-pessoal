import { and, eq } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { expenses } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import {
  expenseIdSchema,
  toExpenseDto,
  updateExpenseSchema,
} from "@/lib/validators/expenses";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/expenses/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = expenseIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador de lançamento inválido." },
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

  const parsed = updateExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(expenses)
    .set(parsed.data)
    .where(
      and(
        eq(expenses.id, parsedId.data),
        eq(expenses.userId, session.user.id),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Lançamento não encontrado." },
      { status: 404 },
    );
  }

  return NextResponse.json(toExpenseDto(updated), {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/expenses/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = expenseIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador de lançamento inválido." },
      { status: 400 },
    );
  }

  const db = getDb();
  const [deleted] = await db
    .delete(expenses)
    .where(
      and(
        eq(expenses.id, parsedId.data),
        eq(expenses.userId, session.user.id),
      ),
    )
    .returning({ id: expenses.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Lançamento não encontrado." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { deleted: true, id: deleted.id },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
