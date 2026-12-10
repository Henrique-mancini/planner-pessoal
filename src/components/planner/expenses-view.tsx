"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Empty,
  MonthChips,
  PageTitle,
  Panel,
  YearPicker,
} from "@/components/planner/bits";
import { ExpenseCategoryChart } from "@/components/planner/expense-category-chart";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateExpense,
  useDeleteExpense,
  useExpenses,
  useUpdateExpense,
} from "@/hooks/use-expenses";
import { useSettings } from "@/hooks/use-settings";
import {
  brlFromCents,
  isoDate,
  MONTHS_FULL,
  parseBrlToCents,
} from "@/lib/format";
import { daysInMonth } from "@/lib/habits";
import { cn } from "@/lib/utils";
import type { ExpenseDto, ExpenseKind } from "@/lib/validators/expenses";

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function ExpensesView() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  const [description, setDescription] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [kind, setKind] = useState<ExpenseKind>("gasto");
  const [category, setCategory] = useState("");
  const [dayInput, setDayInput] = useState(() => String(new Date().getDate()));

  const [filterKind, setFilterKind] = useState<"all" | ExpenseKind>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const [editing, setEditing] = useState<ExpenseDto | null>(null);
  const [editDescription, setEditDescription] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editKind, setEditKind] = useState<ExpenseKind>("gasto");
  const [editCategory, setEditCategory] = useState("");
  const [editDate, setEditDate] = useState("");

  const { data: settings } = useSettings();
  const { data, isLoading, isError, refetch } = useExpenses(year, month);
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense(year, month);

  const expenseCategories = settings?.expenseCategories ?? [];
  const selectedCategory =
    category && expenseCategories.includes(category)
      ? category
      : (expenseCategories[0] ?? "Outros");

  const items = data?.items ?? [];
  const incomeCents = data?.summary.incomeCents ?? 0;
  const spentCents = data?.summary.spentCents ?? 0;
  const balanceCents = data?.summary.balanceCents ?? 0;
  const byCategory = data?.summary.byCategory ?? [];

  const budgetCents = settings?.monthlyBudgetCents ?? null;
  const budgetPercent =
    budgetCents && budgetCents > 0
      ? Math.round((spentCents / budgetCents) * 100)
      : 0;
  const isOverBudget = budgetCents !== null && budgetCents > 0 && spentCents > budgetCents;
  const isNearBudget =
    budgetCents !== null &&
    budgetCents > 0 &&
    !isOverBudget &&
    budgetPercent >= 80;

  const filterCategoryOptions = Array.from(
    new Set([
      ...expenseCategories,
      ...items.map((item) => item.category),
    ]),
  );

  const filteredItems = items.filter((item) => {
    if (filterKind !== "all" && item.kind !== filterKind) return false;
    if (filterCategory !== "all" && item.category !== filterCategory) {
      return false;
    }
    return true;
  });

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedDesc = description.trim();
    const amountCents = parseBrlToCents(amountInput);

    if (!trimmedDesc) {
      toast.error("Informe uma descrição para o lançamento.");
      return;
    }

    if (amountCents === null || amountCents <= 0) {
      toast.error("Informe um valor maior que zero (ex: 45,90).");
      return;
    }

    const maxDay = daysInMonth(year, month);
    const parsedDay = Math.min(Math.max(Number(dayInput) || 1, 1), maxDay);

    createExpense.mutate(
      {
        description: trimmedDesc,
        amountCents,
        kind,
        category: kind === "receita" ? "Entrada" : selectedCategory,
        spentOn: isoDate(year, month, parsedDay),
      },
      {
        onSuccess: () => {
          setDescription("");
          setAmountInput("");
          toast.success(
            kind === "receita" ? "Entrada registrada!" : "Gasto registrado!",
          );
        },
      },
    );
  }

  function openEditDialog(item: ExpenseDto) {
    setEditing(item);
    setEditDescription(item.description);
    setEditAmount(centsToInput(item.amountCents));
    setEditKind(item.kind);
    setEditCategory(item.category);
    setEditDate(item.spentOn);
  }

  function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;

    const trimmedDesc = editDescription.trim();
    const amountCents = parseBrlToCents(editAmount);

    if (!trimmedDesc) {
      toast.error("Informe uma descrição.");
      return;
    }

    if (amountCents === null || amountCents <= 0) {
      toast.error("Informe um valor maior que zero.");
      return;
    }

    updateExpense.mutate(
      {
        id: editing.id,
        patch: {
          description: trimmedDesc,
          amountCents,
          kind: editKind,
          category:
            editKind === "receita"
              ? "Entrada"
              : editCategory || expenseCategories[0] || "Outros",
          spentOn: editDate,
        },
      },
      {
        onSuccess: () => {
          setEditing(null);
          toast.success("Lançamento atualizado!");
        },
      },
    );
  }

  return (
    <>
      <PageTitle
        kicker="Finanças"
        title={`Gastos de ${MONTHS_FULL[month - 1] ?? ""} de ${year}`}
      >
        <YearPicker year={year} onChange={setYear} />
      </PageTitle>

      <MonthChips month={month} onChange={setMonth} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Panel>
          <p className="text-sm text-muted-foreground">Entradas</p>
          {isLoading ? (
            <Skeleton className="mt-2 h-9 w-32" />
          ) : (
            <p className="mt-1 font-display text-3xl text-chart-4 tabular-nums">
              {brlFromCents(incomeCents)}
            </p>
          )}
        </Panel>

        <Panel>
          <p className="text-sm text-muted-foreground">Gastos</p>
          {isLoading ? (
            <Skeleton className="mt-2 h-9 w-32" />
          ) : (
            <p className="mt-1 font-display text-3xl text-primary tabular-nums">
              {brlFromCents(spentCents)}
            </p>
          )}
        </Panel>

        <Panel>
          <p className="text-sm text-muted-foreground">Saldo</p>
          {isLoading ? (
            <Skeleton className="mt-2 h-9 w-32" />
          ) : (
            <p
              className={cn(
                "mt-1 font-display text-3xl tabular-nums",
                balanceCents < 0 && "text-destructive",
              )}
            >
              {brlFromCents(balanceCents)}
            </p>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel className="space-y-5">
          <form
            onSubmit={handleCreate}
            className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_4.5rem_auto]"
          >
            <div>
              <Label htmlFor="expense-desc" className="sr-only">
                Descrição
              </Label>
              <Input
                id="expense-desc"
                placeholder="Descrição"
                maxLength={140}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-10 text-base sm:text-sm"
              />
            </div>

            <div>
              <Label htmlFor="expense-amount" className="sr-only">
                Valor em reais
              </Label>
              <Input
                id="expense-amount"
                placeholder="Valor"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="h-10 text-base sm:text-sm"
              />
            </div>

            <Select
              value={kind}
              onValueChange={(value) => {
                if (value === "gasto" || value === "receita") setKind(value);
              }}
            >
              <SelectTrigger aria-label="Tipo" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gasto">Gasto</SelectItem>
                <SelectItem value="receita">Entrada</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={selectedCategory}
              onValueChange={(value) => {
                if (value) setCategory(value);
              }}
              disabled={kind === "receita"}
            >
              <SelectTrigger aria-label="Categoria" className="h-10 w-full">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                {expenseCategories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div>
              <Label htmlFor="expense-day" className="sr-only">
                Dia
              </Label>
              <Input
                id="expense-day"
                placeholder="Dia"
                inputMode="numeric"
                value={dayInput}
                onChange={(e) => setDayInput(e.target.value)}
                className="h-10 text-center text-base tabular-nums sm:text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={createExpense.isPending}
              className="h-10 rounded-full px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Lançar
            </Button>
          </form>

          {items.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Filtrar por tipo"
              >
                {(
                  [
                    { id: "all", label: "Todos" },
                    { id: "gasto", label: "Gastos" },
                    { id: "receita", label: "Entradas" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={filterKind === tab.id}
                    onClick={() => setFilterKind(tab.id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                      filterKind === tab.id
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Select
                value={filterCategory}
                onValueChange={(value) => setFilterCategory(value ?? "all")}
              >
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por categoria"
                  className="min-w-36"
                >
                  <SelectValue placeholder="Todas categorias" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas categorias</SelectItem>
                  {filterCategoryOptions.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {isError ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                Não foi possível carregar os lançamentos deste mês.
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
            </div>
          ) : isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : filteredItems.length === 0 ? (
            <Empty>
              {items.length === 0
                ? "Nenhum lançamento neste mês."
                : "Nenhum lançamento encontrado com esse filtro."}
            </Empty>
          ) : (
            <ul className="divide-y divide-border/70">
              {filteredItems.map((item) => (
                <li
                  key={item.id}
                  className="group grid grid-cols-[3.25rem_minmax(0,1fr)_auto_auto] items-center gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                    {item.spentOn.slice(8, 10)}/{item.spentOn.slice(5, 7)}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {item.description}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.category}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      item.kind === "receita" ? "text-chart-4" : "text-primary",
                    )}
                  >
                    {item.kind === "receita" ? "+" : "−"}{" "}
                    {brlFromCents(item.amountCents)}
                  </span>

                  <div className="flex items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Editar "${item.description}"`}
                      onClick={() => openEditDialog(item)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Excluir "${item.description}"`}
                      onClick={() => deleteExpense.mutate(item.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-2xl italic">Teto de gastos</h2>
                <p className="text-xs text-muted-foreground">
                  Limite mensal fixo (não muda com novas entradas)
                </p>
              </div>
              {budgetCents !== null && budgetCents > 0 ? (
                <Link
                  href="/ajustes"
                  className="shrink-0 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Alterar
                </Link>
              ) : null}
            </div>

            {budgetCents !== null && budgetCents > 0 ? (
              <>
                <Progress
                  value={Math.min(budgetPercent, 100)}
                  aria-label={`Uso do orçamento mensal: ${budgetPercent}%`}
                  className={cn(
                    "[&_[data-slot=progress-track]]:h-3 [&_[data-slot=progress-track]]:bg-secondary",
                    isOverBudget &&
                      "[&_[data-slot=progress-indicator]]:bg-destructive",
                  )}
                />
                <p className="text-sm text-muted-foreground tabular-nums">
                  {brlFromCents(spentCents)} de {brlFromCents(budgetCents)} ·{" "}
                  {isOverBudget
                    ? `excedeu ${brlFromCents(spentCents - budgetCents)}`
                    : `restam ${brlFromCents(budgetCents - spentCents)}`}
                </p>

                {isOverBudget ? (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    Você ultrapassou 100% do seu orçamento mensal ({budgetPercent}
                    %).
                  </p>
                ) : isNearBudget ? (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-chart-3/40 bg-accent px-3 py-2 text-xs font-medium text-accent-foreground"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    Atenção: você já utilizou {budgetPercent}% do orçamento do
                    mês.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Defina um orçamento mensal em{" "}
                <Link
                  href="/ajustes"
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Personalizar
                </Link>
                .
              </p>
            )}
          </Panel>

          <Panel className="space-y-3">
            <h2 className="text-2xl italic">Por categoria</h2>
            {isLoading ? (
              <Skeleton className="h-52 w-full rounded-xl" />
            ) : byCategory.length === 0 ? (
              <Empty>Sem gastos registrados neste mês.</Empty>
            ) : (
              <ExpenseCategoryChart data={byCategory} />
            )}
          </Panel>
        </div>
      </div>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar lançamento</DialogTitle>
            <DialogDescription>
              Atualize os detalhes deste registro financeiro.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-expense-desc">Descrição</Label>
              <Input
                id="edit-expense-desc"
                maxLength={140}
                required
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="h-10 text-base sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-expense-amount">Valor (R$)</Label>
                <Input
                  id="edit-expense-amount"
                  inputMode="decimal"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="h-10 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-expense-date">Data</Label>
                <Input
                  id="edit-expense-date"
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="h-10 text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tipo</Label>
                <Select
                  value={editKind}
                  onValueChange={(value) => {
                    if (value === "gasto" || value === "receita") {
                      setEditKind(value);
                    }
                  }}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gasto">Gasto</SelectItem>
                    <SelectItem value="receita">Entrada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Categoria</Label>
                <Select
                  value={
                    editKind === "receita"
                      ? "Entrada"
                      : editCategory || expenseCategories[0] || "Outros"
                  }
                  onValueChange={(value) => {
                    if (value) setEditCategory(value);
                  }}
                  disabled={editKind === "receita"}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from(
                      new Set([...expenseCategories, editCategory].filter(Boolean)),
                    ).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={updateExpense.isPending}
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
