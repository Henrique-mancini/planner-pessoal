import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/planner/auth-form";
import { Skeleton } from "@/components/ui/skeleton";
import { isGoogleAuthEnabled } from "@/lib/env";
import { getServerSession } from "@/lib/session";
import { sanitizeRedirectPath } from "@/lib/validators/auth";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre no seu planner pessoal e cuide dos seus planos.",
};

async function AuthPageContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [session, resolvedParams] = await Promise.all([
    getServerSession(),
    searchParams,
  ]);

  const nextPath = sanitizeRedirectPath(resolvedParams.next);

  if (session) {
    redirect(nextPath);
  }

  return (
    <AuthForm
      nextPath={nextPath}
      googleAuthEnabled={isGoogleAuthEnabled()}
    />
  );
}

export default function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
          <div className="w-full max-w-sm space-y-6">
            <Skeleton className="mx-auto h-12 w-48" />
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        </main>
      }
    >
      <AuthPageContent searchParams={searchParams} />
    </Suspense>
  );
}
