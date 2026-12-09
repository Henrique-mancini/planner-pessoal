import { eq } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { getDb } from "@/db";
import { userSettings } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import {
  DEFAULT_SETTINGS,
  updateSettingsSchema,
  type SettingsDto,
} from "@/lib/validators/settings";

function toDto(row: typeof userSettings.$inferSelect | undefined): SettingsDto {
  if (!row) {
    return {
      ...DEFAULT_SETTINGS,
      goalCategories: [...DEFAULT_SETTINGS.goalCategories],
      expenseCategories: [...DEFAULT_SETTINGS.expenseCategories],
    };
  }

  return {
    plannerName: row.plannerName,
    theme: row.theme,
    colorMode: row.colorMode,
    goalCategories: row.goalCategories,
    expenseCategories: row.expenseCategories,
    monthlyBudgetCents: row.monthlyBudgetCents,
  };
}

export async function GET() {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const db = getDb();
  const [row] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  return NextResponse.json(toDto(row), {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PUT(request: Request) {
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

  const parsed = updateSettingsSchema.safeParse(body);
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
  const data = parsed.data;

  const [saved] = await db
    .insert(userSettings)
    .values({
      userId: session.user.id,
      plannerName: data.plannerName,
      theme: data.theme,
      colorMode: data.colorMode,
      goalCategories: data.goalCategories,
      expenseCategories: data.expenseCategories,
      monthlyBudgetCents: data.monthlyBudgetCents,
    })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: {
        plannerName: data.plannerName,
        theme: data.theme,
        colorMode: data.colorMode,
        goalCategories: data.goalCategories,
        expenseCategories: data.expenseCategories,
        monthlyBudgetCents: data.monthlyBudgetCents,
      },
    })
    .returning();

  return NextResponse.json(toDto(saved), {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
