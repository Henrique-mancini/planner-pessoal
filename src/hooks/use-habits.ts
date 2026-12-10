"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  computeBestStreak,
  computeCurrentStreak,
  computeMonthlyCompletion,
  todayIsoDate,
} from "@/lib/habits";
import type {
  CreateHabitInput,
  HabitItemDto,
  HabitsMonthResponseDto,
  ToggleHabitResponseDto,
  UpdateHabitInput,
} from "@/lib/validators/habits";

export function habitsQueryKey(year: number, month: number) {
  return ["habits", year, month] as const;
}

async function fetchHabits(
  year: number,
  month: number,
): Promise<HabitsMonthResponseDto> {
  const params = new URLSearchParams({
    year: String(year),
    month: String(month),
    today: todayIsoDate(),
  });

  const response = await fetch(`/api/habits?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Não foi possível carregar os hábitos.");
  }

  return response.json() as Promise<HabitsMonthResponseDto>;
}

export function useHabits(year: number, month: number) {
  return useQuery<HabitsMonthResponseDto>({
    queryKey: habitsQueryKey(year, month),
    queryFn: () => fetchHabits(year, month),
    staleTime: 30_000,
  });
}

export function useCreateHabit(year: number, month: number) {
  const queryClient = useQueryClient();
  const key = habitsQueryKey(year, month);

  return useMutation<HabitItemDto, Error, CreateHabitInput>({
    mutationFn: async (input) => {
      const response = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível criar o hábito.");
      }

      return response.json() as Promise<HabitItemDto>;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<HabitsMonthResponseDto>(key, (prev) =>
        prev ? { ...prev, habits: [...prev.habits, created] } : prev,
      );
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível criar o hábito.");
    },
  });
}

interface UpdateHabitVariables {
  id: string;
  patch: UpdateHabitInput;
}

export function useUpdateHabit(year: number, month: number) {
  const queryClient = useQueryClient();
  const key = habitsQueryKey(year, month);

  return useMutation<
    HabitItemDto,
    Error,
    UpdateHabitVariables,
    { previous?: HabitsMonthResponseDto }
  >({
    mutationFn: async ({ id, patch }) => {
      const response = await fetch(`/api/habits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível atualizar o hábito.");
      }

      return response.json() as Promise<HabitItemDto>;
    },
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<HabitsMonthResponseDto>(key);

      queryClient.setQueryData<HabitsMonthResponseDto>(key, (current) => {
        if (!current) return current;
        if (patch.archived) {
          return {
            ...current,
            habits: current.habits.filter((habit) => habit.id !== id),
          };
        }
        return {
          ...current,
          habits: current.habits.map((habit) =>
            habit.id === id ? { ...habit, ...patch } : habit,
          ),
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
    },
  });
}

export function useDeleteHabit(year: number, month: number) {
  const queryClient = useQueryClient();
  const key = habitsQueryKey(year, month);

  return useMutation<
    { deleted: true; id: string },
    Error,
    string,
    { previous?: HabitsMonthResponseDto }
  >({
    mutationFn: async (id) => {
      const response = await fetch(`/api/habits/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível excluir o hábito.");
      }

      return response.json() as Promise<{ deleted: true; id: string }>;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<HabitsMonthResponseDto>(key);

      queryClient.setQueryData<HabitsMonthResponseDto>(key, (current) =>
        current
          ? {
              ...current,
              habits: current.habits.filter((habit) => habit.id !== id),
            }
          : current,
      );

      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível excluir o hábito.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

interface ToggleHabitVariables {
  habitId: string;
  day: string;
  completed: boolean;
}

export function useToggleHabit(year: number, month: number) {
  const queryClient = useQueryClient();
  const key = habitsQueryKey(year, month);

  return useMutation<
    ToggleHabitResponseDto,
    Error,
    ToggleHabitVariables,
    { previous?: HabitsMonthResponseDto }
  >({
    mutationFn: async (input) => {
      const response = await fetch("/api/habits/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível registrar o hábito.");
      }

      return response.json() as Promise<ToggleHabitResponseDto>;
    },
    onMutate: async ({ habitId, day, completed }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<HabitsMonthResponseDto>(key);

      queryClient.setQueryData<HabitsMonthResponseDto>(key, (current) => {
        if (!current) return current;

        return {
          ...current,
          habits: current.habits.map((habit) => {
            if (habit.id !== habitId) return habit;

            const daySet = new Set(habit.completedDays);
            if (completed) {
              daySet.add(day);
            } else {
              daySet.delete(day);
            }

            const completedDays = Array.from(daySet).sort();
            const completedCount = completedDays.length;

            return {
              ...habit,
              completedDays,
              completedCount,
              completionRate: computeMonthlyCompletion(
                completedCount,
                current.daysInMonth,
              ),
              currentStreak: computeCurrentStreak(
                completedDays,
                current.referenceDay,
              ),
              bestStreak: Math.max(
                habit.bestStreak,
                computeBestStreak(completedDays),
              ),
            };
          }),
        };
      });

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível salvar. Tente novamente.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
