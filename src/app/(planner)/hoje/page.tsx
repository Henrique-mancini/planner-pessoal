import type { Metadata } from "next";
import { Suspense } from "react";
import { TodayDashboardView } from "@/components/planner/today-dashboard-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Hoje",
  description: "Resumo do seu dia: hábitos, metas, finanças e desejos.",
};

async function HojePageContent() {
  const session = await requireSession();
  return <TodayDashboardView userName={session.user.name || ""} />;
}

export default function HojePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
          </div>
        </div>
      }
    >
      <HojePageContent />
    </Suspense>
  );
}
