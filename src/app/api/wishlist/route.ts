import { asc, desc, eq } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { wishlistItems } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import {
  createWishlistSchema,
  toWishlistItemDto,
  wishlistFilterSchema,
  type WishlistListResponseDto,
} from "@/lib/validators/wishlist";

export async function GET(request: NextRequest) {
  await connection();

  const session = await requireApiSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const rawFilter = request.nextUrl.searchParams.get("filter") ?? "all";
  const parsedFilter = wishlistFilterSchema.safeParse(rawFilter);
  if (!parsedFilter.success) {
    return NextResponse.json(
      { error: "Filtro inválido. Use all, pending ou bought." },
      { status: 400 },
    );
  }

  const filter = parsedFilter.data;
  const db = getDb();

  const rows = await db
    .select()
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, session.user.id))
    .orderBy(asc(wishlistItems.bought), desc(wishlistItems.createdAt));

  let pendingCount = 0;
  let boughtCount = 0;
  let pendingTotalCents = 0;

  for (const row of rows) {
    if (row.bought) {
      boughtCount += 1;
    } else {
      pendingCount += 1;
      pendingTotalCents += row.priceCents ?? 0;
    }
  }

  const filteredRows =
    filter === "pending"
      ? rows.filter((row) => !row.bought)
      : filter === "bought"
        ? rows.filter((row) => row.bought)
        : rows;

  const payload: WishlistListResponseDto = {
    filter,
    items: filteredRows.map(toWishlistItemDto),
    summary: {
      totalCount: rows.length,
      pendingCount,
      boughtCount,
      pendingTotalCents,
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

  const parsed = createWishlistSchema.safeParse(body);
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

  const [created] = await db
    .insert(wishlistItems)
    .values({
      userId: session.user.id,
      title: data.title,
      category: data.category,
      priceCents: data.priceCents,
      link: data.link,
    })
    .returning();

  return NextResponse.json(toWishlistItemDto(created), {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}
