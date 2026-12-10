"use client";

import { useState } from "react";
import { Flame, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  Empty,
  MonthChips,
  PageTitle,
  Panel,
  YearPicker,
} from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateHabit,
  useDeleteHabit,
  useHabits,
  useToggleHabit,
  useUpdateHabit,
} from "@/hooks/use-habits";
import { isoDate, MONTHS_FULL } from "@/lib/format";
import { daysInMonth, todayIsoDate } from "@/lib/habits";
import { cn } from "@/lib/utils";
import {
  HABIT_EMOJIS,
  type HabitItemDto,
} from "@/lib/validators/habits";

export function HabitsView() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  const [newName, setNewName] = useState("");
  const [newEmoji, setNewEmoji] = useState<string>(HABIT_EMOJIS[0]);

  const [editingHabit, setEditingHabit] = useState<HabitItemDto | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmoji, setEditEmoji] = useState<string>(HABIT_EMOJIS[0]);

  const { data, isLoading, isError, refetch } = useHabits(year, month);
  const createHabit = useCreateHabit(year, month);
  const updateHabit = useUpdateHabit(year, month);
  const deleteHabit = useDeleteHabit(year, month);
  const toggleHabit = useToggleHabit(year, month);

  const totalDays = data?.daysInMonth ?? daysInMonth(year, month);
  const habits = data?.habits ?? [];
  const today = data?.referenceDay ?? todayIsoDate();

  const totalHabits = habits.length;
  const doneTodayCount = habits.filter((h) =>
    h.completedDays.includes(today),
  ).length;
  const isCurrentMonth = today.startsWith(isoDate(year, month, 1).slice(0, 7));

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || createHabit.isPending) return;

    createHabit.mutate(
      { name: trimmed, emoji: newEmoji },
      {
        onSuccess: () => setNewName(""),
      },
    );
  }

  function openEditDialog(habit: HabitItemDto) {
    setEditingHabit(habit);
    setEditName(habit.name);
    setEditEmoji(habit.emoji);
  }

  function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingHabit) return;

    const trimmed = editName.trim();
    if (!trimmed) return;

    updateHabit.mutate(
      {
        id: editingHabit.id,
        patch: { name: trimmed, emoji: editEmoji },
      },
      {
        onSuccess: () => setEditingHabit(null),
      },
    );
  }

  return (
    <>
      <PageTitle
        kicker="Habit tracker"
        title={`${MONTHS_FULL[month - 1] ?? ""} de ${year}`}
      >
        <YearPicker year={year} onChange={setYear} />
      </PageTitle>

      <MonthChips month={month} onChange={setMonth} />

      <Panel className="mb-6">
        <form
          onSubmit={handleCreate}
          className="flex flex-col gap-3 lg:flex-row lg:items-center"
        >
          <fieldset className="flex flex-wrap items-center gap-1">
            <legend className="sr-only">Escolher emoji do hábito</legend>
            {HABIT_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                aria-pressed={newEmoji === em}
                aria-label={`Selecionar emoji ${em}`}
                onClick={() => setNewEmoji(em)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full text-lg transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  newEmoji === em
                    ? "bg-primary/20 ring-2 ring-primary"
                    : "hover:bg-muted",
                )}
              >
                <span aria-hidden="true">{em}</span>
              </button>
            ))}
          </fieldset>

          <div className="flex flex-1 gap-2">
            <Label htmlFor="new-habit-name" className="sr-only">
              Nome do novo hábito
            </Label>
            <Input
              id="new-habit-name"
              name="habitName"
              type="text"
              maxLength={80}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Novo hábito (ex: beber 2L de água)"
              className="h-10 rounded-full px-4 text-base sm:text-sm"
            />
            <Button
              type="submit"
              disabled={createHabit.isPending || !newName.trim()}
              className="h-10 shrink-0 rounded-full px-5"
            >
              <Plus className="size-4" aria-hidden="true" />
              Adicionar
            </Button>
          </div>
        </form>
      </Panel>

      {!isLoading && !isError && totalHabits > 0 && isCurrentMonth ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-muted-foreground">
          <p>
            Hoje:{" "}
            <strong className="text-foreground tabular-nums">
              {doneTodayCount}/{totalHabits}
            </strong>{" "}
            {totalHabits === 1 ? "hábito concluído" : "hábitos concluídos"}
          </p>
          <p className="text-xs">
            Dica: deslize a tabela horizontalmente para ver todos os dias.
          </p>
        </div>
      ) : null}

      {isError ? (
        <Panel className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar seus hábitos agora.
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
        <Panel className="space-y-3">
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </Panel>
      ) : habits.length === 0 ? (
        <Panel>
          <Empty>Adicione seu primeiro hábito acima 🌷</Empty>
        </Panel>
      ) : (
        <Panel className="p-0 sm:p-0">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="habits-table-caption"
            className="overflow-x-auto rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <table className="w-full border-separate border-spacing-x-1 border-spacing-y-1.5 text-sm">
              <caption id="habits-table-caption" className="sr-only">
                Grade mensal de hábitos de {MONTHS_FULL[month - 1]} de {year}
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-20 min-w-48 bg-card pr-3 text-left font-display text-base italic"
                  >
                    Hábito
                  </th>
                  {Array.from({ length: totalDays }, (_, i) => {
                    const dayNum = i + 1;
                    const dayIso = isoDate(year, month, dayNum);
                    const isToday = dayIso === today;

                    return (
                      <th
                        key={dayIso}
                        scope="col"
                        aria-current={isToday ? "date" : undefined}
                        className={cn(
                          "w-8 pb-1 text-center text-xs font-semibold tabular-nums",
                          isToday
                            ? "rounded-full bg-secondary text-primary"
                            : "text-muted-foreground",
                        )}
                      >
                        {dayNum}
                      </th>
                    );
                  })}
                  <th
                    scope="col"
                    className="px-2 text-center text-xs font-semibold text-muted-foreground"
                  >
                    Seq.
                  </th>
                  <th
                    scope="col"
                    className="px-2 text-center text-xs font-semibold text-muted-foreground"
                  >
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {habits.map((habit) => {
                  const completedSet = new Set(habit.completedDays);

                  return (
                    <tr key={habit.id} className="group">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-card pr-3 text-left font-normal"
                      >
                        <div className="flex items-center gap-2">
                          <span className="shrink-0 text-base" aria-hidden="true">
                            {habit.emoji}
                          </span>
                          <span className="max-w-36 truncate font-semibold text-foreground sm:max-w-48">
                            {habit.name}
                          </span>
                          <div className="ml-auto flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Editar hábito "${habit.name}"`}
                              onClick={() => openEditDialog(habit)}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Excluir hábito "${habit.name}"`}
                              onClick={() => deleteHabit.mutate(habit.id)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </th>

                      {Array.from({ length: totalDays }, (_, i) => {
                        const dayNum = i + 1;
                        const dayIso = isoDate(year, month, dayNum);
                        const checked = completedSet.has(dayIso);
                        const isToday = dayIso === today;

                        return (
                          <td key={dayIso} className="text-center">
                            <button
                              type="button"
                              aria-label={`${habit.name} dia ${dayNum} de ${MONTHS_FULL[month - 1]}`}
                              aria-pressed={checked}
                              onClick={() =>
                                toggleHabit.mutate({
                                  habitId: habit.id,
                                  day: dayIso,
                                  completed: !checked,
                                })
                              }
                              className={cn(
                                "mx-auto block size-7 rounded-full border transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                                checked
                                  ? "border-primary bg-primary shadow-soft"
                                  : isToday
                                    ? "border-primary/50 bg-secondary/70 hover:border-primary"
                                    : "border-border bg-muted hover:border-primary/60",
                              )}
                            />
                          </td>
                        );
                      })}

                      <td
                        className="px-2 text-center"
                        title={`Melhor sequência: ${habit.bestStreak} ${habit.bestStreak === 1 ? "dia" : "dias"}`}
                      >
                        <span
                          className={cn(
                            "inline-flex items-center justify-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                            habit.currentStreak > 0
                              ? "bg-secondary text-primary"
                              : "text-muted-foreground",
                          )}
                        >
                          <Flame className="size-3" aria-hidden="true" />
                          {habit.currentStreak}
                        </span>
                      </td>

                      <td className="px-2 text-center font-semibold text-primary tabular-nums">
                        {habit.completionRate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Dialog
        open={Boolean(editingHabit)}
        onOpenChange={(open) => {
          if (!open) setEditingHabit(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar hábito</DialogTitle>
            <DialogDescription>
              Atualize o emoji ou o nome do hábito sem perder seu histórico.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Emoji</legend>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    aria-pressed={editEmoji === em}
                    aria-label={`Selecionar emoji ${em}`}
                    onClick={() => setEditEmoji(em)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full text-lg transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      editEmoji === em
                        ? "bg-primary/20 ring-2 ring-primary"
                        : "hover:bg-muted",
                    )}
                  >
                    <span aria-hidden="true">{em}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="edit-habit-name">Nome</Label>
              <Input
                id="edit-habit-name"
                type="text"
                maxLength={80}
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-10 text-base sm:text-sm"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setEditingHabit(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={updateHabit.isPending || !editName.trim()}
                className="rounded-full"
              >
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
