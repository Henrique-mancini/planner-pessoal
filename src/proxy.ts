import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/hoje",
  "/planner",
  "/metas-mensais",
  "/habitos",
  "/wishlist",
  "/gastos",
  "/ajustes",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = getSessionCookie(request);

  if (pathname === "/") {
    const destination = sessionCookie ? "/hoje" : "/auth";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  // Checagem otimista no Proxy: se não houver cookie, redireciona imediatamente.
  // A validação definitiva no banco acontece em src/app/(planner)/layout.tsx,
  // evitando loops caso um cookie antigo/expirado ainda esteja no navegador.
  if (isProtectedPath(pathname) && !sessionCookie) {
    const loginUrl = new URL("/auth", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/hoje/:path*",
    "/planner/:path*",
    "/metas-mensais/:path*",
    "/habitos/:path*",
    "/wishlist/:path*",
    "/gastos/:path*",
    "/ajustes/:path*",
  ],
};
