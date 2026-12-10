import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { habitLogs, habits } from "@/db/schema";
import {
  addDaysToIsoDay,
  computeBestStreak,
  computeCurrentStreak,
  computeMonthlyCompletion,
  daysInMonth,
  monthDateRange,
  todayIsoDate,
} from "@/lib/habits";
import { requireApiSession } from "@/lib/session";
import {
  createHabitSchema,
  habitsQuerySchema,
  type HabitItemDto,
  type HabitsMonthResponseDto,
} from "@/lib/validators/habits";

export async function GET(request: NextRequest) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const rawToday = params.get("today");

  const parsed = habitsQuerySchema.safeParse({
    year: params.get("year"),
    month: params.get("month"),
    today: rawToday ? rawToday : undefined,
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
  const referenceDay = parsed.data.today ?? todayIsoDate();
  const totalDays = daysInMonth(year, month);
  const { start: monthStart, end: monthEnd } = monthDateRange(year, month);
  const streakWindowStart = addDaysToIsoDay(referenceDay, -365);

  const queryStart =
    monthStart < streakWindowStart ? monthStart : streakWindowStart;
  const queryEnd = monthEnd > referenceDay ? monthEnd : referenceDay;

  const db = getDb();

  const [habitRows, logRows] = await Promise.all([
    db
      .select()
      .from(habits)
      .where(and(eq(habits.userId, session.user.id), eq(habits.archived, false)))
      .orderBy(asc(habits.position), asc(habits.createdAt)),
    db
      .select({
        habitId: habitLogs.habitId,
        day: habitLogs.day,
      })
      .from(habitLogs)
      .where(
        and(
          eq(habitLogs.userId, session.user.id),
          gte(habitLogs.day, queryStart),
          lte(habitLogs.day, queryEnd),
        ),
      ),
  ]);

  const logsByHabit = new Map<string, string[]>();
  for (const row of logRows) {
    const existing = logsByHabit.get(row.habitId);
    if (existing) {
      existing.push(row.day);
    } else {
      logsByHabit.set(row.habitId, [row.day]);
    }
  }

  const items: HabitItemDto[] = habitRows.map((habit) => {
    const allDays = logsByHabit.get(habit.id) ?? [];
    const monthDays = allDays
      .filter((day) => day >= monthStart && day <= monthEnd)
      .sort();

    return {
      id: habit.id,
      name: habit.name,
      emoji: habit.emoji,
      archived: habit.archived,
      position: habit.position,
      createdAt: habit.createdAt.toISOString(),
      updatedAt: habit.updatedAt.toISOString(),
      completedDays: monthDays,
      completedCount: monthDays.length,
      completionRate: computeMonthlyCompletion(monthDays.length, totalDays),
      currentStreak: computeCurrentStreak(allDays, referenceDay),
      bestStreak: computeBestStreak(allDays),
    };
  });

  const payload: HabitsMonthResponseDto = {
    year,
    month,
    daysInMonth: totalDays,
    referenceDay,
    habits: items,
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

  const parsed = createHabitSchema.safeParse(body);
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
  const [maxRow] = await db
    .select({
      maxPos: sql<number>`coalesce(max(${habits.position}), -1)`,
    })
    .from(habits)
    .where(eq(habits.userId, session.user.id));

  const nextPosition = Number(maxRow?.maxPos ?? -1) + 1;

  const [created] = await db
    .insert(habits)
    .values({
      userId: session.user.id,
      name: parsed.data.name,
      emoji: parsed.data.emoji,
      position: nextPosition,
    })
    .returning();

  const dto: HabitItemDto = {
    id: created.id,
    name: created.name,
    emoji: created.emoji,
    archived: created.archived,
    position: created.position,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
    completedDays: [],
    completedCount: 0,
    completionRate: 0,
    currentStreak: 0,
    bestStreak: 0,
  };

  return NextResponse.json(dto, {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}
