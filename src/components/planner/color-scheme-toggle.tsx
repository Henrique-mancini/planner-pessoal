"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerTheme } from "@/components/planner/theme-provider";

/**
 * Compact two-state color-scheme toggle for the header:
 * switches between system default and the opposite scheme.
 */
export function ColorSchemeToggle() {
  const { resolvedColorScheme, toggleColorScheme } = usePlannerTheme();
  const isDark = resolvedColorScheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="rounded-full"
      onClick={toggleColorScheme}
      title={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
      aria-label={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
    >
      <Sun
        className="hidden size-4 dark:block"
        aria-hidden="true"
      />
      <Moon
        className="block size-4 dark:hidden"
        aria-hidden="true"
      />
    </Button>
  );
}
