"use client";

import Link from "next/link";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  Empty,
  MonthChips,
  PageTitle,
  Panel,
  YearPicker,
} from "@/components/planner/bits";
import { GoalColumn } from "@/components/planner/goal-column";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useGoals } from "@/hooks/use-goals";
import { useSettings } from "@/hooks/use-settings";
import { MONTHS_FULL } from "@/lib/format";
import type { GoalScope } from "@/lib/validators/goals";

interface GoalsViewProps {
  scope: GoalScope;
}

export function GoalsView({ scope }: GoalsViewProps) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  const { data: settings } = useSettings();
  const {
    data: goals = [],
    isLoading,
    isError,
    refetch,
  } = useGoals(
    scope === "month"
      ? { scope: "month", year, month }
      : { scope: "year", year, month: null },
  );

  const configuredCategories = settings?.goalCategories ?? [];
  const extraCategories = Array.from(
    new Set(
      goals
        .map((goal) => goal.category)
        .filter((cat) => !configuredCategories.includes(cat)),
    ),
  );
  const categories = [...configuredCategories, ...extraCategories];

  const totalGoals = goals.length;
  const doneGoals = goals.filter((goal) => goal.done).length;
  const overallPercent =
    totalGoals > 0 ? Math.round((doneGoals / totalGoals) * 100) : 0;

  const isMonthly = scope === "month";
  const kicker = isMonthly ? "Foco do mês" : "Visão do ano";
  const title = isMonthly
    ? `${MONTHS_FULL[month - 1] ?? ""} de ${year}`
    : `Metas de ${year}`;

  return (
    <>
      <PageTitle kicker={kicker} title={title}>
        <YearPicker year={year} onChange={setYear} />
      </PageTitle>

      {isMonthly ? <MonthChips month={month} onChange={setMonth} /> : null}

      {!isLoading && !isError && totalGoals > 0 ? (
        <Panel className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Progresso geral
            </p>
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground tabular-nums">
                {doneGoals}
              </strong>{" "}
              de{" "}
              <strong className="text-foreground tabular-nums">
                {totalGoals}
              </strong>{" "}
              {totalGoals === 1 ? "meta concluída" : "metas concluídas"} (
              <span className="font-semibold text-primary tabular-nums">
                {overallPercent}%
              </span>
              )
            </p>
          </div>
          <div className="w-full sm:max-w-xs">
            <Progress
              value={overallPercent}
              aria-label={`Progresso geral: ${overallPercent}%`}
              className="[&_[data-slot=progress-track]]:h-2.5 [&_[data-slot=progress-track]]:bg-secondary"
            />
          </div>
        </Panel>
      ) : null}

      {isError ? (
        <Panel className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar suas metas agora.
          </p>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => refetch()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Tentar novamente
          </Button>
        </Panel>
      ) : isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: Math.max(categories.length, 3) }).map(
            (_, idx) => (
              <Skeleton key={idx} className="h-64 rounded-2xl" />
            ),
          )}
        </div>
      ) : categories.length === 0 ? (
        <Empty>
          Nenhuma área configurada.{" "}
          <Link
            href="/ajustes"
            className="font-semibold text-primary underline underline-offset-4"
          >
            Adicione áreas em Personalizar
          </Link>
          .
        </Empty>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <GoalColumn
              key={category}
              category={category}
              year={year}
              month={isMonthly ? month : null}
              goals={goals.filter((goal) => goal.category === category)}
            />
          ))}
        </div>
      )}
    </>
  );
}
