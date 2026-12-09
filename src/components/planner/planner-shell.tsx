"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PlannerHeader } from "@/components/planner/planner-header";
import { usePlannerTheme } from "@/components/planner/theme-provider";
import { signOut } from "@/lib/auth-client";
import type { ColorSchemePreference, PlannerThemeId } from "@/lib/themes";

interface PlannerShellProps {
  initialPlannerName: string;
  initialTheme: PlannerThemeId;
  initialColorMode: ColorSchemePreference;
  children: ReactNode;
}

export function PlannerShell({
  initialPlannerName,
  initialTheme,
  initialColorMode,
  children,
}: PlannerShellProps) {
  const router = useRouter();
  const { setPlannerTheme, setColorScheme } = usePlannerTheme();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setPlannerTheme(initialTheme);
    setColorScheme(initialColorMode);
  }, [initialTheme, initialColorMode, setPlannerTheme, setColorScheme]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);

    try {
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
        plannerName={initialPlannerName}
        onSignOut={handleSignOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
    </div>
  );
}
