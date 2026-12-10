"use client";

import { useId, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Panel } from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  useCreateGoal,
  useDeleteGoal,
  useUpdateGoal,
  type GoalsPeriod,
} from "@/hooks/use-goals";
import { cn } from "@/lib/utils";
import type { GoalDto } from "@/lib/validators/goals";

interface GoalColumnProps {
  category: string;
  year: number;
  month?: number | null;
  goals: GoalDto[];
}

export function GoalColumn({ category, year, month, goals }: GoalColumnProps) {
  const addInputId = useId();
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const period: GoalsPeriod =
    month != null
      ? { scope: "month", year, month }
      : { scope: "year", year, month: null };

  const createGoal = useCreateGoal(period);
  const updateGoal = useUpdateGoal(period);
  const deleteGoal = useDeleteGoal(period);

  const total = goals.length;
  const completed = goals.filter((goal) => goal.done).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed || createGoal.isPending) return;

    createGoal.mutate(
      {
        scope: period.scope,
        year: period.year,
        month: period.scope === "month" ? (period.month ?? null) : null,
        category,
        title: trimmed,
      },
      {
        onSuccess: () => setNewTitle(""),
      },
    );
  }

  function startEditing(goal: GoalDto) {
    setEditingId(goal.id);
    setEditingTitle(goal.title);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingTitle("");
  }

  function saveEditing(goal: GoalDto) {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }

    if (trimmed === goal.title) {
      cancelEditing();
      return;
    }

    updateGoal.mutate({ id: goal.id, patch: { title: trimmed } });
    cancelEditing();
  }

  return (
    <Panel className="flex flex-col gap-4">
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="truncate text-2xl italic">{category}</h2>
          <span className="shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
            {completed}/{total}
            {total > 0 ? ` · ${percent}%` : ""}
          </span>
        </div>

        <Progress
          value={percent}
          aria-label={`Progresso de ${category}: ${percent}%`}
          className="[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-secondary"
        />
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <Label htmlFor={addInputId} className="sr-only">
          Adicionar meta em {category}
        </Label>
        <Input
          id={addInputId}
          name="title"
          type="text"
          maxLength={160}
          placeholder="Nova meta…"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          className="h-10 rounded-full px-3.5 text-base sm:text-sm"
        />
        <Button
          type="submit"
          size="icon"
          disabled={createGoal.isPending || !newTitle.trim()}
          aria-label={`Adicionar meta em ${category}`}
          className="size-10 shrink-0 rounded-full"
        >
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </form>

      {goals.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-6 text-center text-xs text-muted-foreground">
          Nenhuma meta em {category} ainda.
        </p>
      ) : (
        <ul className="divide-y divide-border/70">
          {goals.map((goal) => {
            const isEditing = editingId === goal.id;

            return (
              <li
                key={goal.id}
                className="group flex items-start gap-2.5 py-2.5 first:pt-1 last:pb-0"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={goal.done}
                  aria-label={
                    goal.done
                      ? `Desmarcar meta "${goal.title}"`
                      : `Concluir meta "${goal.title}"`
                  }
                  onClick={() =>
                    updateGoal.mutate({
                      id: goal.id,
                      patch: { done: !goal.done },
                    })
                  }
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    goal.done
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:border-primary",
                  )}
                >
                  {goal.done ? (
                    <Check className="size-3.5 stroke-[2.5]" aria-hidden="true" />
                  ) : null}
                </button>

                {isEditing ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveEditing(goal);
                    }}
                  >
                    <Input
                      type="text"
                      autoFocus
                      maxLength={160}
                      aria-label="Editar título da meta"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          cancelEditing();
                        }
                      }}
                      className="h-8 text-base sm:text-sm"
                    />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Salvar título"
                      className="text-primary"
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Cancelar edição"
                      onClick={cancelEditing}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  </form>
                ) : (
                  <>
                    <span
                      onDoubleClick={() => startEditing(goal)}
                      title="Clique duas vezes para editar"
                      className={cn(
                        "min-w-0 flex-1 break-words text-sm leading-relaxed transition-colors",
                        goal.done
                          ? "text-muted-foreground line-through"
                          : "text-foreground",
                      )}
                    >
                      {goal.title}
                    </span>

                    <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Editar meta "${goal.title}"`}
                        onClick={() => startEditing(goal)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Excluir meta "${goal.title}"`}
                        onClick={() => deleteGoal.mutate(goal.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
