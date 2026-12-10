import { and, eq } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { habits } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import { habitIdSchema, updateHabitSchema } from "@/lib/validators/habits";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/habits/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador de hábito inválido." },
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

  const parsed = updateHabitSchema.safeParse(body);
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
    .update(habits)
    .set(parsed.data)
    .where(
      and(eq(habits.id, parsedId.data), eq(habits.userId, session.user.id)),
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Hábito não encontrado." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    {
      id: updated.id,
      name: updated.name,
      emoji: updated.emoji,
      archived: updated.archived,
      position: updated.position,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/habits/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador de hábito inválido." },
      { status: 400 },
    );
  }

  const db = getDb();
  const [deleted] = await db
    .delete(habits)
    .where(
      and(eq(habits.id, parsedId.data), eq(habits.userId, session.user.id)),
    )
    .returning({ id: habits.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Hábito não encontrado." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { deleted: true, id: deleted.id },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
