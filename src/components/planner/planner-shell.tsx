"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PlannerHeader } from "@/components/planner/planner-header";
import { usePlannerTheme } from "@/components/planner/theme-provider";
import { signOut } from "@/lib/auth-client";
import type { SettingsDto } from "@/lib/validators/settings";

interface PlannerShellProps {
  initialSettings: SettingsDto;
  children: ReactNode;
}

export function PlannerShell({ initialSettings, children }: PlannerShellProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setPlannerTheme, setColorScheme } = usePlannerTheme();
  const [signingOut, setSigningOut] = useState(false);

  const { data: settings } = useQuery<SettingsDto>({
    queryKey: ["settings"],
    queryFn: async () => {
      const response = await fetch("/api/settings", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Não foi possível carregar as preferências.");
      }
      return response.json() as Promise<SettingsDto>;
    },
    initialData: initialSettings,
    staleTime: 60_000,
  });

  useEffect(() => {
    setPlannerTheme(settings.theme);
    setColorScheme(settings.colorMode);
  }, [settings.theme, settings.colorMode, setPlannerTheme, setColorScheme]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);

    try {
      await queryClient.cancelQueries();
      queryClient.clear();

      const { error } = await signOut();
      if (error) {
        toast.error("Não foi possível sair. Tente novamente.");
        return;
      }

      router.replace("/auth");
      router.refresh();
    } catch {
      toast.error("Não foi possível sair. Tente novamente.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PlannerHeader
        plannerName={settings.plannerName}
        onSignOut={handleSignOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
    </div>
  );
}
