"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { DashboardResponseDto } from "@/lib/validators/dashboard";
import type { ToggleHabitResponseDto } from "@/lib/validators/habits";

export function dashboardQueryKey(today: string) {
  return ["dashboard", today] as const;
}

async function fetchDashboard(today: string): Promise<DashboardResponseDto> {
  const params = new URLSearchParams({ today });
  const response = await fetch(`/api/dashboard?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Não foi possível carregar o resumo de hoje.");
  }

  return response.json() as Promise<DashboardResponseDto>;
}

export function useDashboard(today: string) {
  return useQuery<DashboardResponseDto>({
    queryKey: dashboardQueryKey(today),
    queryFn: () => fetchDashboard(today),
    staleTime: 30_000,
  });
}

interface ToggleTodayHabitVariables {
  habitId: string;
  completed: boolean;
}

export function useToggleTodayHabit(today: string) {
  const queryClient = useQueryClient();
  const key = dashboardQueryKey(today);

  return useMutation<
    ToggleHabitResponseDto,
    Error,
    ToggleTodayHabitVariables,
    { previous?: DashboardResponseDto }
  >({
    mutationFn: async ({ habitId, completed }) => {
      const response = await fetch("/api/habits/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ habitId, day: today, completed }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível atualizar o hábito.");
      }

      return response.json() as Promise<ToggleHabitResponseDto>;
    },
    onMutate: async ({ habitId, completed }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<DashboardResponseDto>(key);

      queryClient.setQueryData<DashboardResponseDto>(key, (current) => {
        if (!current) return current;

        const items = current.habitsToday.items.map((item) => {
          if (item.id !== habitId) return item;
          const nextStreak = completed
            ? item.currentStreak + (item.completedToday ? 0 : 1)
            : Math.max(0, item.currentStreak - (item.completedToday ? 1 : 0));

          return {
            ...item,
            completedToday: completed,
            currentStreak: nextStreak,
          };
        });

        return {
          ...current,
          habitsToday: {
            ...current.habitsToday,
            items,
            completedCount: items.filter((item) => item.completedToday).length,
          },
        };
      });

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível atualizar o hábito.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["habits"] });
    },
  });
}
