import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/planner/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Nova senha",
  description: "Redefina a senha do seu planner.",
};

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token)
    ? (params.token[0] ?? null)
    : (params.token ?? null);
  const tokenError = Array.isArray(params.error)
    ? (params.error[0] ?? null)
    : (params.error ?? null);

  return <ResetPasswordForm token={token} tokenError={tokenError} />;
}

export default function NovaSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
          <div className="w-full max-w-sm space-y-6">
            <Skeleton className="mx-auto h-10 w-40" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </main>
      }
    >
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
