"use client";

import { useState } from "react";
import { Check, Monitor, Moon, Plus, Sparkles, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  Empty,
  MonthChips,
  PageTitle,
  Panel,
  YearPicker,
} from "@/components/planner/bits";
import { PlannerHeader, PLANNER_NAV } from "@/components/planner/planner-header";
import { usePlannerTheme } from "@/components/planner/theme-provider";
import { brlFromCents, isoDate, MONTHS_FULL } from "@/lib/format";
import {
  PLANNER_THEMES,
  type ColorSchemePreference,
} from "@/lib/themes";
import { cn } from "@/lib/utils";

const APPEARANCE_OPTIONS: {
  id: ColorSchemePreference;
  label: string;
  icon: typeof Monitor;
}[] = [
  { id: "system", label: "Sistema", icon: Monitor },
  { id: "light", label: "Claro", icon: Sun },
  { id: "dark", label: "Escuro", icon: Moon },
];

export function DesignSystemPreview() {
  const {
    plannerTheme,
    setPlannerTheme,
    colorScheme,
    resolvedColorScheme,
    setColorScheme,
  } = usePlannerTheme();

  const [activeTab, setActiveTab] = useState<string>("/hoje");
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(12);
  const [category, setCategory] = useState("Pessoal");
  const [sampleTitle, setSampleTitle] = useState("");

  const activeNavItem = PLANNER_NAV.find((item) => item.href === activeTab);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PlannerHeader
        plannerName="Meu planner"
        previewActiveHref={activeTab}
        onPreviewNavigate={setActiveTab}
        onSignOut={() => toast.info("Logout será conectado na Etapa 4 (Autenticação).")}
      />

      <main className="mx-auto max-w-6xl px-4 py-10">
        <PageTitle
          kicker="Etapa 2 · Design System"
          title={`Preview — ${activeNavItem?.label ?? "Visão geral"}`}
        >
          <YearPicker year={year} onChange={setYear} />
        </PageTitle>

        <MonthChips month={month} onChange={setMonth} />

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="space-y-6">
            <div>
              <h2 className="text-2xl italic">Paletas de cores</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Teste em tempo real as 4 paletas em <code>oklch</code> herdadas do
                planner original.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {PLANNER_THEMES.map((theme) => {
                const selected = plannerTheme === theme.id;

                return (
                  <button
                    key={theme.id}
                    type="button"
                    data-theme={theme.id}
                    aria-pressed={selected}
                    onClick={() => {
                      setPlannerTheme(theme.id);
                      toast.success(`Paleta ${theme.label} aplicada`);
                    }}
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

            <div className="space-y-2.5 border-t pt-5">
              <div className="flex items-center justify-between gap-2">
                <Label>Aparência</Label>
                <span className="text-xs text-muted-foreground">
                  {colorScheme === "system"
                    ? `Sistema (atual: ${resolvedColorScheme === "dark" ? "escuro" : "claro"})`
                    : colorScheme === "dark"
                      ? "Fixado no escuro"
                      : "Fixado no claro"}
                </span>
              </div>
              <div
                className="grid grid-cols-3 gap-2"
                role="group"
                aria-label="Escolher aparência"
              >
                {APPEARANCE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = colorScheme === opt.id;

                  return (
                    <Button
                      key={opt.id}
                      type="button"
                      variant={active ? "default" : "outline"}
                      className="rounded-full"
                      aria-pressed={active}
                      onClick={() => setColorScheme(opt.id)}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {opt.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          </Panel>

          <Panel className="space-y-5">
            <div>
              <h2 className="text-2xl italic">Componentes base &amp; formatadores</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Mês selecionado: <strong>{MONTHS_FULL[month - 1]}</strong> ·{" "}
                <code>{isoDate(year, month, 1)}</code>
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="preview-goal">Meta de exemplo</Label>
                <Input
                  id="preview-goal"
                  placeholder="Ex: Ler 12 livros no ano"
                  value={sampleTitle}
                  onChange={(e) => setSampleTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preview-category">Área</Label>
                <Select
                  value={category}
                  onValueChange={(val) => {
                    if (val) setCategory(val);
                  }}
                >
                  <SelectTrigger id="preview-category" className="w-full">
                    <SelectValue placeholder="Escolha uma área" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pessoal">Pessoal</SelectItem>
                    <SelectItem value="Profissional">Profissional</SelectItem>
                    <SelectItem value="Acadêmica">Acadêmica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2 rounded-xl bg-muted/60 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Orçamento mensal (exemplo)</span>
                <span className="tabular-nums text-muted-foreground">
                  {brlFromCents(142500)} de {brlFromCents(200000)}
                </span>
              </div>
              <Progress
                value={71.25}
                className="[&_[data-slot=progress-track]]:h-2.5 [&_[data-slot=progress-track]]:bg-secondary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                className="rounded-full"
                onClick={() =>
                  toast.success(
                    sampleTitle.trim()
                      ? `Preview salvo: "${sampleTitle.trim()}" (${category})`
                      : "Design System pronto para a Etapa 3!",
                  )
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Testar Toast
              </Button>

              <Button type="button" variant="secondary" className="rounded-full">
                Secundário
              </Button>

              <Dialog>
                <DialogTrigger
                  render={
                    <Button type="button" variant="outline" className="rounded-full" />
                  }
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  Abrir Dialog
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Dialog do Design System</DialogTitle>
                    <DialogDescription>
                      Este componente será usado em confirmações, edição de
                      lançamentos e no atalho Wishlist → Gastos.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter showCloseButton />
                </DialogContent>
              </Dialog>
            </div>
          </Panel>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Panel className="space-y-3">
            <h3 className="text-xl italic">Estado de carregamento (Skeleton)</h3>
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </Panel>

          <Panel className="space-y-3">
            <h3 className="text-xl italic">Estado vazio (Empty)</h3>
            <Empty>
              Pronto para conectar ao PostgreSQL do Supabase na Etapa 3.
            </Empty>
          </Panel>
        </div>
      </main>
    </div>
  );
}
