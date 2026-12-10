"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  CreateGoalInput,
  GoalDto,
  GoalScope,
  UpdateGoalInput,
} from "@/lib/validators/goals";

export interface GoalsPeriod {
  scope: GoalScope;
  year: number;
  month?: number | null;
}

export function goalsQueryKey(period: GoalsPeriod) {
  return [
    "goals",
    period.scope,
    period.year,
    period.scope === "month" ? (period.month ?? null) : null,
  ] as const;
}

async function fetchGoals(period: GoalsPeriod): Promise<GoalDto[]> {
  const params = new URLSearchParams({
    scope: period.scope,
    year: String(period.year),
  });
  if (period.scope === "month" && period.month != null) {
    params.set("month", String(period.month));
  }

  const response = await fetch(`/api/goals?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Não foi possível carregar as metas.");
  }

  return response.json() as Promise<GoalDto[]>;
}

export function useGoals(period: GoalsPeriod) {
  return useQuery<GoalDto[]>({
    queryKey: goalsQueryKey(period),
    queryFn: () => fetchGoals(period),
    staleTime: 30_000,
  });
}

export function useCreateGoal(period: GoalsPeriod) {
  const queryClient = useQueryClient();
  const key = goalsQueryKey(period);

  return useMutation<GoalDto, Error, CreateGoalInput>({
    mutationFn: async (input) => {
      const response = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível adicionar a meta.");
      }

      return response.json() as Promise<GoalDto>;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<GoalDto[]>(key, (prev) =>
        prev ? [...prev, created] : [created],
      );
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível adicionar a meta.");
    },
  });
}

interface UpdateGoalVariables {
  id: string;
  patch: UpdateGoalInput;
}

export function useUpdateGoal(period: GoalsPeriod) {
  const queryClient = useQueryClient();
  const key = goalsQueryKey(period);

  return useMutation<
    GoalDto,
    Error,
    UpdateGoalVariables,
    { previous?: GoalDto[] }
  >({
    mutationFn: async ({ id, patch }) => {
      const response = await fetch(`/api/goals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível atualizar a meta.");
      }

      return response.json() as Promise<GoalDto>;
    },
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<GoalDto[]>(key);

      queryClient.setQueryData<GoalDto[]>(key, (current) =>
        current?.map((goal) =>
          goal.id === id ? { ...goal, ...patch } : goal,
        ),
      );

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível atualizar a meta.");
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<GoalDto[]>(key, (current) =>
        current?.map((goal) => (goal.id === updated.id ? updated : goal)),
      );
    },
  });
}

export function useDeleteGoal(period: GoalsPeriod) {
  const queryClient = useQueryClient();
  const key = goalsQueryKey(period);

  return useMutation<
    { deleted: true; id: string },
    Error,
    string,
    { previous?: GoalDto[] }
  >({
    mutationFn: async (id) => {
      const response = await fetch(`/api/goals/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível excluir a meta.");
      }

      return response.json() as Promise<{ deleted: true; id: string }>;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<GoalDto[]>(key);

      queryClient.setQueryData<GoalDto[]>(key, (current) =>
        current?.filter((goal) => goal.id !== id),
      );

      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível excluir a meta.");
    },
  });
}
