import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle, Panel } from "@/components/planner/bits";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Hoje",
  description: "Resumo do seu dia no planner pessoal.",
};

async function TodayGreeting() {
  const session = await requireSession();

  return (
    <>
      <PageTitle
        kicker="Seu espaço"
        title={`Olá, ${session.user.name || "bem-vinda"}`}
      />
      <Panel className="space-y-2">
        <h2 className="text-2xl italic">Sessão autenticada com sucesso</h2>
        <p className="text-sm text-muted-foreground">
          Conectado como <strong>{session.user.email}</strong>. Nas próximas
          etapas vamos habilitar cada aba do planner (Personalizar, Metas,
          Hábitos, Gastos, Wishlist e o Dashboard completo de Hoje).
        </p>
      </Panel>
    </>
  );
}

export default function HojePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      }
    >
      <TodayGreeting />
    </Suspense>
  );
}
