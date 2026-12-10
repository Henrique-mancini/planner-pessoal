import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import {
  expenses,
  goals,
  habitLogs,
  habits,
  userSettings,
  wishlistItems,
} from "@/db/schema";
import {
  addDaysToIsoDay,
  computeCurrentStreak,
  monthDateRange,
  todayIsoDate,
} from "@/lib/habits";
import { requireApiSession } from "@/lib/session";
import type { DashboardResponseDto } from "@/lib/validators/dashboard";
import { isoDaySchema } from "@/lib/validators/habits";

export async function GET(request: NextRequest) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const rawToday = request.nextUrl.searchParams.get("today");
  let today = todayIsoDate();

  if (rawToday) {
    const parsed = isoDaySchema.safeParse(rawToday);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data de referência inválida." },
        { status: 400 },
      );
    }
    today = parsed.data;
  }

  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const { start: monthStart, end: monthEnd } = monthDateRange(year, month);
  const streakWindowStart = addDaysToIsoDay(today, -365);

  const db = getDb();
  const userId = session.user.id;

  const [
    settingsRows,
    habitRows,
    logRows,
    yearAllGoalRows,
    expenseRows,
    pendingWishRows,
  ] = await Promise.all([
    db
      .select({ monthlyBudgetCents: userSettings.monthlyBudgetCents })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
    db
      .select({
        id: habits.id,
        name: habits.name,
        emoji: habits.emoji,
      })
      .from(habits)
      .where(and(eq(habits.userId, userId), eq(habits.archived, false)))
      .orderBy(asc(habits.position), asc(habits.createdAt)),
    db
      .select({
        habitId: habitLogs.habitId,
        day: habitLogs.day,
      })
      .from(habitLogs)
      .where(
        and(
          eq(habitLogs.userId, userId),
          gte(habitLogs.day, streakWindowStart),
          lte(habitLogs.day, today),
        ),
      ),
    db
      .select({
        id: goals.id,
        scope: goals.scope,
        month: goals.month,
        title: goals.title,
        category: goals.category,
        done: goals.done,
      })
      .from(goals)
      .where(and(eq(goals.userId, userId), eq(goals.year, year)))
      .orderBy(asc(goals.position), asc(goals.createdAt)),
    db
      .select({
        kind: expenses.kind,
        amountCents: expenses.amountCents,
      })
      .from(expenses)
      .where(
        and(
          eq(expenses.userId, userId),
          gte(expenses.spentOn, monthStart),
          lte(expenses.spentOn, monthEnd),
        ),
      ),
    db
      .select({
        id: wishlistItems.id,
        title: wishlistItems.title,
        category: wishlistItems.category,
        priceCents: wishlistItems.priceCents,
      })
      .from(wishlistItems)
      .where(
        and(eq(wishlistItems.userId, userId), eq(wishlistItems.bought, false)),
      )
      .orderBy(desc(wishlistItems.createdAt)),
  ]);

  const monthGoalRows = yearAllGoalRows.filter(
    (g) => g.scope === "month" && g.month === month,
  );
  const yearGoalRows = yearAllGoalRows.filter((g) => g.scope === "year");

  const logsByHabit = new Map<string, string[]>();
  for (const row of logRows) {
    const existing = logsByHabit.get(row.habitId);
    if (existing) existing.push(row.day);
    else logsByHabit.set(row.habitId, [row.day]);
  }

  const habitItems = habitRows.map((habit) => {
    const days = logsByHabit.get(habit.id) ?? [];
    return {
      id: habit.id,
      name: habit.name,
      emoji: habit.emoji,
      completedToday: days.includes(today),
      currentStreak: computeCurrentStreak(days, today),
    };
  });

  const habitsCompletedToday = habitItems.filter((h) => h.completedToday).length;

  const monthGoalsDone = monthGoalRows.filter((g) => g.done).length;
  const monthGoalsTotal = monthGoalRows.length;
  const yearGoalsDone = yearGoalRows.filter((g) => g.done).length;
  const yearGoalsTotal = yearGoalRows.length;

  let incomeCents = 0;
  let spentCents = 0;
  for (const row of expenseRows) {
    if (row.kind === "receita") incomeCents += row.amountCents;
    else spentCents += row.amountCents;
  }

  const monthlyBudgetCents = settingsRows[0]?.monthlyBudgetCents ?? null;
  const budgetPercent =
    monthlyBudgetCents !== null && monthlyBudgetCents > 0
      ? Math.round((spentCents / monthlyBudgetCents) * 100)
      : null;

  const pendingTotalCents = pendingWishRows.reduce(
    (sum, item) => sum + (item.priceCents ?? 0),
    0,
  );

  const payload: DashboardResponseDto = {
    today,
    year,
    month,
    habitsToday: {
      completedCount: habitsCompletedToday,
      totalCount: habitItems.length,
      items: habitItems,
    },
    monthGoals: {
      doneCount: monthGoalsDone,
      totalCount: monthGoalsTotal,
      completionRate:
        monthGoalsTotal > 0
          ? Math.round((monthGoalsDone / monthGoalsTotal) * 100)
          : 0,
      pendingPreview: monthGoalRows
        .filter((g) => !g.done)
        .slice(0, 5)
        .map(({ id, title, category }) => ({ id, title, category })),
    },
    yearGoals: {
      doneCount: yearGoalsDone,
      totalCount: yearGoalsTotal,
      completionRate:
        yearGoalsTotal > 0
          ? Math.round((yearGoalsDone / yearGoalsTotal) * 100)
          : 0,
    },
    finances: {
      incomeCents,
      spentCents,
      balanceCents: incomeCents - spentCents,
      monthlyBudgetCents,
      budgetPercent,
    },
    wishlist: {
      pendingCount: pendingWishRows.length,
      pendingTotalCents,
      recentPending: pendingWishRows.slice(0, 4),
    },
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
