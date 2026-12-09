"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Monitor, Moon, RotateCcw, Save, Sun } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Panel } from "@/components/planner/bits";
import { ChipEditor } from "@/components/planner/chip-editor";
import { usePlannerTheme } from "@/components/planner/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useSaveSettings, useSettings } from "@/hooks/use-settings";
import { parseBrlToCents } from "@/lib/format";
import {
  PLANNER_THEMES,
  type ColorSchemePreference,
  type PlannerThemeId,
} from "@/lib/themes";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SETTINGS,
  updateSettingsSchema,
  type SettingsDto,
} from "@/lib/validators/settings";

interface SettingsDraft {
  plannerName: string;
  theme: PlannerThemeId;
  colorMode: ColorSchemePreference;
  goalCategories: string[];
  expenseCategories: string[];
  budgetInput: string;
}

const APPEARANCE_OPTIONS: {
  id: ColorSchemePreference;
  label: string;
  icon: typeof Monitor;
}[] = [
  { id: "system", label: "Sistema", icon: Monitor },
  { id: "light", label: "Claro", icon: Sun },
  { id: "dark", label: "Escuro", icon: Moon },
];

function centsToInput(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

function toDraft(settings: SettingsDto): SettingsDraft {
  return {
    plannerName: settings.plannerName,
    theme: settings.theme,
    colorMode: settings.colorMode,
    goalCategories: [...settings.goalCategories],
    expenseCategories: [...settings.expenseCategories],
    budgetInput: centsToInput(settings.monthlyBudgetCents),
  };
}

function arraysEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, idx) => item === b[idx]);
}

function hasDraftChanges(draft: SettingsDraft, saved: SettingsDto): boolean {
  const parsedBudget = draft.budgetInput.trim()
    ? parseBrlToCents(draft.budgetInput)
    : null;

  return (
    draft.plannerName !== saved.plannerName ||
    draft.theme !== saved.theme ||
    draft.colorMode !== saved.colorMode ||
    parsedBudget !== saved.monthlyBudgetCents ||
    !arraysEqual(draft.goalCategories, saved.goalCategories) ||
    !arraysEqual(draft.expenseCategories, saved.expenseCategories)
  );
}

export function SettingsView() {
  const { data, isLoading } = useSettings();
  const saveMutation = useSaveSettings();
  const { setPlannerTheme, setColorScheme, resolvedColorScheme } =
    usePlannerTheme();

  const saved = data ?? DEFAULT_SETTINGS;
  const savedRef = useRef(saved);

  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  useEffect(() => {
    savedRef.current = saved;
  }, [saved]);

  // Se o usuário sair da página sem salvar o preview, restaura o tema salvo no banco
  useEffect(() => {
    return () => {
      setPlannerTheme(savedRef.current.theme);
      setColorScheme(savedRef.current.colorMode);
    };
  }, [setPlannerTheme, setColorScheme]);

  if (isLoading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <div className="space-y-6">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  const form = draft ?? toDraft(saved);
  const isDirty = draft !== null && hasDraftChanges(draft, saved);

  function updateForm(patch: Partial<SettingsDraft>) {
    setDraft((prev) => ({
      ...(prev ?? toDraft(saved)),
      ...patch,
    }));
  }

  function handleSelectTheme(theme: PlannerThemeId) {
    updateForm({ theme });
    setPlannerTheme(theme);
  }

  function handleSelectColorMode(colorMode: ColorSchemePreference) {
    updateForm({ colorMode });
    setColorScheme(colorMode);
  }

  function handleDiscard() {
    setDraft(null);
    setNameError(null);
    setBudgetError(null);
    setPlannerTheme(saved.theme);
    setColorScheme(saved.colorMode);
  }

  function handleSave() {
    setNameError(null);
    setBudgetError(null);

    const trimmedBudget = form.budgetInput.trim();
    let monthlyBudgetCents: number | null = null;

    if (trimmedBudget) {
      const parsedCents = parseBrlToCents(trimmedBudget);
      if (parsedCents === null) {
        setBudgetError("Informe um valor válido em reais (ex: 2500,00).");
        return;
      }
      monthlyBudgetCents = parsedCents;
    }

    const parsed = updateSettingsSchema.safeParse({
      plannerName: form.plannerName,
      theme: form.theme,
      colorMode: form.colorMode,
      goalCategories: form.goalCategories,
      expenseCategories: form.expenseCategories,
      monthlyBudgetCents,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      if (flat.plannerName?.[0]) setNameError(flat.plannerName[0]);
      if (flat.monthlyBudgetCents?.[0])
        setBudgetError(flat.monthlyBudgetCents[0]);
      toast.error(
        flat.plannerName?.[0] ||
          flat.monthlyBudgetCents?.[0] ||
          flat.goalCategories?.[0] ||
          flat.expenseCategories?.[0] ||
          "Confira os campos antes de salvar.",
      );
      return;
    }

    saveMutation.mutate(parsed.data, {
      onSuccess: (updated) => {
        savedRef.current = updated;
        setDraft(null);
        setPlannerTheme(updated.theme);
        setColorScheme(updated.colorMode);
        toast.success("Planner atualizado!");
      },
      onError: (err) => {
        toast.error(err.message || "Não foi possível salvar as alterações.");
      },
    });
  }

  return (
    <>
      <PageTitle kicker="Do seu jeito" title="Personalizar">
        {isDirty ? (
          <span className="inline-flex items-center rounded-full border border-primary/30 bg-secondary px-3.5 py-1 text-xs font-semibold text-secondary-foreground">
            Alterações não salvas
          </span>
        ) : null}
      </PageTitle>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel className="space-y-6">
          <div>
            <h2 className="text-2xl italic">Seu planner</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ajuste o nome, o orçamento mensal e visualize a paleta em tempo
              real antes de salvar.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-planner-name">
              Nome do planner <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="settings-planner-name"
              name="plannerName"
              type="text"
              maxLength={60}
              required
              value={form.plannerName}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "settings-name-error" : undefined}
              className="h-11 text-base sm:text-sm"
              onChange={(e) => {
                updateForm({ plannerName: e.target.value });
                if (nameError) setNameError(null);
              }}
            />
            {nameError ? (
              <p id="settings-name-error" className="text-xs text-destructive">
                {nameError}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-budget">Orçamento mensal (R$)</Label>
            <Input
              id="settings-budget"
              name="monthlyBudget"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 2500,00 (opcional)"
              value={form.budgetInput}
              aria-invalid={Boolean(budgetError)}
              aria-describedby={
                budgetError
                  ? "settings-budget-error settings-budget-hint"
                  : "settings-budget-hint"
              }
              className="h-11 text-base sm:text-sm"
              onChange={(e) => {
                updateForm({ budgetInput: e.target.value });
                if (budgetError) setBudgetError(null);
              }}
            />
            <p
              id="settings-budget-hint"
              className="text-xs text-muted-foreground"
            >
              Usado na barra de progresso e nos alertas de Controle de Gastos.
              Deixe em branco se não quiser limite fixo.
            </p>
            {budgetError ? (
              <p
                id="settings-budget-error"
                className="text-xs text-destructive"
              >
                {budgetError}
              </p>
            ) : null}
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium leading-none">
              Paleta de cores
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {PLANNER_THEMES.map((theme) => {
                const selected = form.theme === theme.id;

                return (
                  <button
                    key={theme.id}
                    type="button"
                    data-theme={theme.id}
                    aria-pressed={selected}
                    onClick={() => handleSelectTheme(theme.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border bg-background p-3.5 text-left text-foreground transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      selected
                        ? "border-primary ring-2 ring-primary"
                        : "hover:border-primary/50",
                    )}
                  >
                    <span className="flex shrink-0 -space-x-1.5">
                      <span className="size-6 rounded-full border border-background bg-primary" />
                      <span className="size-6 rounded-full border border-background bg-accent" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {theme.label}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {theme.description}
                      </span>
                    </span>
                    {selected ? (
                      <Check
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2.5 border-t pt-5">
            <div className="flex items-center justify-between gap-2">
              <legend className="text-sm font-medium leading-none">
                Aparência
              </legend>
              <span className="text-xs text-muted-foreground">
                {form.colorMode === "system"
                  ? `Sistema (atual: ${resolvedColorScheme === "dark" ? "escuro" : "claro"})`
                  : form.colorMode === "dark"
                    ? "Sempre escuro"
                    : "Sempre claro"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {APPEARANCE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = form.colorMode === opt.id;

                return (
                  <Button
                    key={opt.id}
                    type="button"
                    variant={active ? "default" : "outline"}
                    aria-pressed={active}
                    className="h-10 rounded-full"
                    onClick={() => handleSelectColorMode(opt.id)}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {opt.label}
                  </Button>
                );
              })}
            </div>
          </fieldset>
        </Panel>

        <div className="space-y-6">
          <ChipEditor
            title="Áreas das metas"
            description="Usadas para organizar suas metas anuais e mensais em colunas."
            placeholder="Ex: Saúde, Espiritualidade…"
            values={form.goalCategories}
            maxItems={20}
            onChange={(goalCategories) => updateForm({ goalCategories })}
          />
          <ChipEditor
            title="Categorias de gastos"
            description="Usadas nos lançamentos e nos gráficos do Controle de Gastos."
            placeholder="Ex: Transporte, Assinaturas…"
            values={form.expenseCategories}
            maxItems={30}
            onChange={(expenseCategories) => updateForm({ expenseCategories })}
          />
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
        {isDirty ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={saveMutation.isPending}
            className="h-11 rounded-full px-5"
            onClick={handleDiscard}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Descartar
          </Button>
        ) : null}

        <Button
          type="button"
          size="lg"
          disabled={saveMutation.isPending || !isDirty}
          className="h-11 rounded-full px-6 font-semibold"
          onClick={handleSave}
        >
          <Save className="size-4" aria-hidden="true" />
          {saveMutation.isPending ? "Salvando…" : "Salvar alterações"}
        </Button>
      </div>
    </>
  );
}
