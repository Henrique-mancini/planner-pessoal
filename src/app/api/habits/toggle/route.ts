import { and, eq } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { habitLogs, habits } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import {
  toggleHabitLogSchema,
  type ToggleHabitResponseDto,
} from "@/lib/validators/habits";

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

  const parsed = toggleHabitLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { habitId, day, completed } = parsed.data;
  const db = getDb();

  // Confirma que o hábito pertence ao usuário autenticado antes de gravar o log
  const [ownedHabit] = await db
    .select({ id: habits.id })
    .from(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, session.user.id)))
    .limit(1);

  if (!ownedHabit) {
    return NextResponse.json(
      { error: "Hábito não encontrado." },
      { status: 404 },
    );
  }

  let finalCompleted: boolean;

  if (completed === true) {
    await db
      .insert(habitLogs)
      .values({
        userId: session.user.id,
        habitId,
        day,
      })
      .onConflictDoNothing({
        target: [habitLogs.habitId, habitLogs.day],
      });
    finalCompleted = true;
  } else if (completed === false) {
    await db
      .delete(habitLogs)
      .where(
        and(
          eq(habitLogs.habitId, habitId),
          eq(habitLogs.day, day),
          eq(habitLogs.userId, session.user.id),
        ),
      );
    finalCompleted = false;
  } else {
    const deleted = await db
      .delete(habitLogs)
      .where(
        and(
          eq(habitLogs.habitId, habitId),
          eq(habitLogs.day, day),
          eq(habitLogs.userId, session.user.id),
        ),
      )
      .returning({ id: habitLogs.id });

    if (deleted.length > 0) {
      finalCompleted = false;
    } else {
      await db
        .insert(habitLogs)
        .values({
          userId: session.user.id,
          habitId,
          day,
        })
        .onConflictDoNothing({
          target: [habitLogs.habitId, habitLogs.day],
        });
      finalCompleted = true;
    }
  }

  const response: ToggleHabitResponseDto = {
    habitId,
    day,
    completed: finalCompleted,
  };

  return NextResponse.json(response, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
