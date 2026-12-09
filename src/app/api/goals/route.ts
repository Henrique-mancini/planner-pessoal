import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { goals } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import {
  createGoalSchema,
  goalsQuerySchema,
  toGoalDto,
} from "@/lib/validators/goals";

export async function GET(request: NextRequest) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const rawMonth = params.get("month");

  const parsed = goalsQuerySchema.safeParse({
    scope: params.get("scope"),
    year: params.get("year"),
    month: rawMonth === null || rawMonth === "" ? null : rawMonth,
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

  const { scope, year, month } = parsed.data;
  const db = getDb();

  const rows = await db
    .select()
    .from(goals)
    .where(
      and(
        eq(goals.userId, session.user.id),
        eq(goals.scope, scope),
        eq(goals.year, year),
        month === null ? isNull(goals.month) : eq(goals.month, month),
      ),
    )
    .orderBy(asc(goals.position), asc(goals.createdAt));

  return NextResponse.json(rows.map(toGoalDto), {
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

  const parsed = createGoalSchema.safeParse(body);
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

  const [maxRow] = await db
    .select({
      maxPos: sql<number>`coalesce(max(${goals.position}), -1)`,
    })
    .from(goals)
    .where(
      and(
        eq(goals.userId, session.user.id),
        eq(goals.scope, data.scope),
        eq(goals.year, data.year),
        data.month === null
          ? isNull(goals.month)
          : eq(goals.month, data.month),
        eq(goals.category, data.category),
      ),
    );

  const nextPosition = Number(maxRow?.maxPos ?? -1) + 1;

  const [created] = await db
    .insert(goals)
    .values({
      userId: session.user.id,
      scope: data.scope,
      year: data.year,
      month: data.month,
      category: data.category,
      title: data.title,
      position: nextPosition,
    })
    .returning();

  return NextResponse.json(toGoalDto(created), {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}
