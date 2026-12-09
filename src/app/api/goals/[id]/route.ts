import { and, eq } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { goals } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import {
  goalIdSchema,
  toGoalDto,
  updateGoalSchema,
} from "@/lib/validators/goals";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/goals/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = goalIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador de meta inválido." },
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

  const parsed = updateGoalSchema.safeParse(body);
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
    .update(goals)
    .set(parsed.data)
    .where(and(eq(goals.id, parsedId.data), eq(goals.userId, session.user.id)))
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Meta não encontrada." },
      { status: 404 },
    );
  }

  return NextResponse.json(toGoalDto(updated), {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/goals/[id]">,
) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = goalIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Identificador de meta inválido." },
      { status: 400 },
    );
  }

  const db = getDb();
  const [deleted] = await db
    .delete(goals)
    .where(and(eq(goals.id, parsedId.data), eq(goals.userId, session.user.id)))
    .returning({ id: goals.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Meta não encontrada." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { deleted: true, id: deleted.id },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
