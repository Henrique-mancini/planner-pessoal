import { eq } from "drizzle-orm";
import { Suspense, type ReactNode } from "react";
import { PlannerShell } from "@/components/planner/planner-shell";
import { QueryProvider } from "@/components/planner/query-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/db";
import { userSettings } from "@/db/schema";
import { requireSession } from "@/lib/session";
import { DEFAULT_SETTINGS, type SettingsDto } from "@/lib/validators/settings";

function PlannerLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="border-b bg-card/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Skeleton className="h-7 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-full" />
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3">
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

async function AuthenticatedPlannerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireSession();
  const db = getDb();

  const [row] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  const initialSettings: SettingsDto = row
    ? {
        plannerName: row.plannerName,
        theme: row.theme,
        colorMode: row.colorMode,
        goalCategories: row.goalCategories,
        expenseCategories: row.expenseCategories,
        monthlyBudgetCents: row.monthlyBudgetCents,
      }
    : {
        ...DEFAULT_SETTINGS,
        goalCategories: [...DEFAULT_SETTINGS.goalCategories],
        expenseCategories: [...DEFAULT_SETTINGS.expenseCategories],
      };

  return (
    <QueryProvider>
      <PlannerShell initialSettings={initialSettings}>{children}</PlannerShell>
    </QueryProvider>
  );
}

export default function PlannerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PlannerLayoutSkeleton />}>
      <AuthenticatedPlannerLayout>{children}</AuthenticatedPlannerLayout>
    </Suspense>
  );
}
