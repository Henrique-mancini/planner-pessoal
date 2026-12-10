"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Flame,
  Heart,
  RefreshCw,
  Target,
  Wallet,
} from "lucide-react";
import { Empty, PageTitle, Panel } from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboard, useToggleTodayHabit } from "@/hooks/use-dashboard";
import { brlFromCents, MONTHS_FULL } from "@/lib/format";
import { todayIsoDate } from "@/lib/habits";
import { cn } from "@/lib/utils";

interface TodayDashboardViewProps {
  userName: string;
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function formatTodayLabel(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const weekday = date.toLocaleDateString("pt-BR", { weekday: "long" });
  const monthName = MONTHS_FULL[m - 1] ?? "";
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${d} de ${monthName.toLowerCase()}`;
}

export function TodayDashboardView({ userName }: TodayDashboardViewProps) {
  const [today] = useState(() => todayIsoDate());
  const [greeting] = useState(() => getGreeting(new Date().getHours()));

  const { data, isLoading, isError, refetch } = useDashboard(today);
  const toggleTodayHabit = useToggleTodayHabit(today);

  const firstName = userName.trim().split(/\s+/)[0] || "por aqui";
  const monthName = MONTHS_FULL[(data?.month ?? Number(today.slice(5, 7))) - 1] ?? "";

  const habitsCompleted = data?.habitsToday.completedCount ?? 0;
  const habitsTotal = data?.habitsToday.totalCount ?? 0;
  const habitsPercent =
    habitsTotal > 0 ? Math.round((habitsCompleted / habitsTotal) * 100) : 0;

  const budgetCents = data?.finances.monthlyBudgetCents ?? null;
  const budgetPercent = data?.finances.budgetPercent ?? null;
  const isOverBudget = budgetPercent !== null && budgetPercent > 100;
  const isNearBudget =
    budgetPercent !== null && !isOverBudget && budgetPercent >= 80;

  return (
    <>
      <PageTitle
        kicker={formatTodayLabel(today)}
        title={`${greeting}, ${firstName}`}
      />

      {isError ? (
        <Panel className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar o resumo de hoje agora.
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
      ) : (
        <div className="space-y-6">
          {/* Cards de resumo */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Panel className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Hábitos hoje</span>
                <Flame className="size-4 text-primary" aria-hidden="true" />
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <>
                  <p className="font-display text-3xl tabular-nums">
                    {habitsCompleted}/{habitsTotal}
                  </p>
                  <Progress
                    value={habitsPercent}
                    aria-label={`Hábitos de hoje: ${habitsPercent}%`}
                    className="[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-secondary"
                  />
                </>
              )}
              <Link
                href="/habitos"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Ver grade mensal
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Panel>

            <Panel className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Metas de {monthName}</span>
                <Target className="size-4 text-primary" aria-hidden="true" />
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <>
                  <p className="font-display text-3xl tabular-nums">
                    {data?.monthGoals.doneCount ?? 0}/
                    {data?.monthGoals.totalCount ?? 0}
                    <span className="ml-2 text-sm font-sans font-semibold text-primary">
                      {data?.monthGoals.completionRate ?? 0}%
                    </span>
                  </p>
                  <Progress
                    value={data?.monthGoals.completionRate ?? 0}
                    aria-label={`Metas do mês: ${data?.monthGoals.completionRate ?? 0}%`}
                    className="[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-secondary"
                  />
                </>
              )}
              <Link
                href="/metas-mensais"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Abrir metas do mês
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Panel>

            <Panel className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Gastos de {monthName}</span>
                <Wallet className="size-4 text-primary" aria-hidden="true" />
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-32" />
              ) : (
                <>
                  <div>
                    <p className="font-display text-3xl text-primary tabular-nums">
                      {brlFromCents(data?.finances.spentCents ?? 0)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      Saldo:{" "}
                      <strong
                        className={cn(
                          (data?.finances.balanceCents ?? 0) < 0
                            ? "text-destructive"
                            : "text-foreground",
                        )}
                      >
                        {brlFromCents(data?.finances.balanceCents ?? 0)}
                      </strong>
                    </p>
                  </div>

                  {budgetCents !== null && budgetPercent !== null ? (
                    <div className="space-y-1">
                      <Progress
                        value={Math.min(budgetPercent, 100)}
                        aria-label={`Teto de gastos: ${budgetPercent}%`}
                        className={cn(
                          "[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-secondary",
                          isOverBudget &&
                            "[&_[data-slot=progress-indicator]]:bg-destructive",
                        )}
                      />
                      <p
                        className={cn(
                          "flex items-center gap-1 text-xs tabular-nums",
                          isOverBudget
                            ? "font-semibold text-destructive"
                            : isNearBudget
                              ? "font-semibold text-accent-foreground"
                              : "text-muted-foreground",
                        )}
                      >
                        {isOverBudget || isNearBudget ? (
                          <AlertTriangle
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        ) : null}
                        {budgetPercent}% do teto ({brlFromCents(budgetCents)})
                      </p>
                    </div>
                  ) : null}
                </>
              )}
              <Link
                href="/gastos"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Abrir finanças
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Panel>

            <Panel className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Wishlist</span>
                <Heart className="size-4 text-primary" aria-hidden="true" />
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-32" />
              ) : (
                <div>
                  <p className="font-display text-3xl tabular-nums">
                    {brlFromCents(data?.wishlist.pendingTotalCents ?? 0)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {data?.wishlist.pendingCount ?? 0}{" "}
                    {(data?.wishlist.pendingCount ?? 0) === 1
                      ? "desejo pendente"
                      : "desejos pendentes"}
                  </p>
                </div>
              )}
              <Link
                href="/wishlist"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Ver wishlist
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Panel>
          </div>

          {/* Área principal: Hábitos de hoje + Foco do mês e Wishlist */}
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <Panel className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-2xl italic">Hábitos de hoje</h2>
                  <p className="text-xs text-muted-foreground">
                    Clique em um hábito para marcar ou desmarcar hoje.
                  </p>
                </div>
                <Link
                  href="/habitos"
                  className="shrink-0 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Gerenciar
                </Link>
              </div>

              {isLoading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </div>
              ) : (data?.habitsToday.items.length ?? 0) === 0 ? (
                <Empty>
                  Você ainda não cadastrou hábitos.{" "}
                  <Link
                    href="/habitos"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Criar primeiro hábito
                  </Link>
                </Empty>
              ) : (
                <ul className="space-y-2">
                  {data?.habitsToday.items.map((habit) => (
                    <li key={habit.id}>
                      <button
                        type="button"
                        aria-pressed={habit.completedToday}
                        onClick={() =>
                          toggleTodayHabit.mutate({
                            habitId: habit.id,
                            completed: !habit.completedToday,
                          })
                        }
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          habit.completedToday
                            ? "border-primary/35 bg-secondary/70"
                            : "border-border bg-background hover:border-primary/40 hover:bg-muted/40",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                            habit.completedToday
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card",
                          )}
                          aria-hidden="true"
                        >
                          {habit.completedToday ? (
                            <Check className="size-3.5 stroke-[2.5]" />
                          ) : null}
                        </span>

                        <span className="text-base" aria-hidden="true">
                          {habit.emoji}
                        </span>

                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate font-semibold",
                            habit.completedToday
                              ? "text-muted-foreground line-through"
                              : "text-foreground",
                          )}
                        >
                          {habit.name}
                        </span>

                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                            habit.currentStreak > 0
                              ? "bg-card text-primary"
                              : "text-muted-foreground",
                          )}
                        >
                          <Flame className="size-3" aria-hidden="true" />
                          {habit.currentStreak}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <div className="space-y-6">
              <Panel className="space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-2xl italic">Foco de {monthName}</h2>
                  <Link
                    href="/planner"
                    className="shrink-0 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Ano ({data?.yearGoals.completionRate ?? 0}%)
                  </Link>
                </div>

                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                ) : (data?.monthGoals.pendingPreview.length ?? 0) === 0 ? (
                  <Empty>
                    {(data?.monthGoals.totalCount ?? 0) > 0
                      ? "Todas as metas deste mês foram concluídas!"
                      : "Nenhuma meta mensal cadastrada ainda."}
                  </Empty>
                ) : (
                  <ul className="divide-y divide-border/70">
                    {data?.monthGoals.pendingPreview.map((goal) => (
                      <li
                        key={goal.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <span className="min-w-0 truncate text-sm font-medium">
                          {goal.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                          {goal.category}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <Panel className="space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-2xl italic">Próximos desejos</h2>
                  <Link
                    href="/wishlist"
                    className="shrink-0 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Ver todos
                  </Link>
                </div>

                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                ) : (data?.wishlist.recentPending.length ?? 0) === 0 ? (
                  <Empty>Nenhum desejo pendente na wishlist.</Empty>
                ) : (
                  <ul className="divide-y divide-border/70">
                    {data?.wishlist.recentPending.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.category}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-primary tabular-nums">
                          {item.priceCents !== null
                            ? brlFromCents(item.priceCents)
                            : "—"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
