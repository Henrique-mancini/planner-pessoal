"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PlannerHeader } from "@/components/planner/planner-header";
import { usePlannerTheme } from "@/components/planner/theme-provider";
import { useSettings } from "@/hooks/use-settings";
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

  const { data: settings } = useSettings(initialSettings);

  useEffect(() => {
    if (!settings) return;
    setPlannerTheme(settings.theme);
    setColorScheme(settings.colorMode);
  }, [settings, setPlannerTheme, setColorScheme]);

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
        plannerName={settings?.plannerName ?? initialSettings.plannerName}
        onSignOut={handleSignOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
    </div>
  );
}
