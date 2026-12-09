import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, type AuthSession } from "@/lib/auth";

export async function getServerSession(): Promise<AuthSession | null> {
  const requestHeaders = await headers();
  return getAuth().api.getSession({
    headers: requestHeaders,
  });
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getServerSession();

  if (!session) {
    redirect("/auth");
  }

  return session;
}

export async function requireApiSession(): Promise<AuthSession | null> {
  return getServerSession();
}
