"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  CreateExpenseInput,
  ExpenseDto,
  ExpensesMonthResponseDto,
  UpdateExpenseInput,
} from "@/lib/validators/expenses";

export function expensesQueryKey(year: number, month: number) {
  return ["expenses", year, month] as const;
}

async function fetchExpenses(
  year: number,
  month: number,
): Promise<ExpensesMonthResponseDto> {
  const params = new URLSearchParams({
    year: String(year),
    month: String(month),
  });

  const response = await fetch(`/api/expenses?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Não foi possível carregar os lançamentos.");
  }

  return response.json() as Promise<ExpensesMonthResponseDto>;
}

export function useExpenses(year: number, month: number) {
  return useQuery<ExpensesMonthResponseDto>({
    queryKey: expensesQueryKey(year, month),
    queryFn: () => fetchExpenses(year, month),
    staleTime: 30_000,
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();

  return useMutation<ExpenseDto, Error, CreateExpenseInput>({
    mutationFn: async (input) => {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível salvar o lançamento.");
      }

      return response.json() as Promise<ExpenseDto>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível salvar o lançamento.");
    },
  });
}

interface UpdateExpenseVariables {
  id: string;
  patch: UpdateExpenseInput;
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();

  return useMutation<ExpenseDto, Error, UpdateExpenseVariables>({
    mutationFn: async ({ id, patch }) => {
      const response = await fetch(`/api/expenses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          body?.error || "Não foi possível atualizar o lançamento.",
        );
      }

      return response.json() as Promise<ExpenseDto>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível atualizar o lançamento.");
    },
  });
}

export function useDeleteExpense(year: number, month: number) {
  const queryClient = useQueryClient();
  const key = expensesQueryKey(year, month);

  return useMutation<
    { deleted: true; id: string },
    Error,
    string,
    { previous?: ExpensesMonthResponseDto }
  >({
    mutationFn: async (id) => {
      const response = await fetch(`/api/expenses/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          body?.error || "Não foi possível excluir o lançamento.",
        );
      }

      return response.json() as Promise<{ deleted: true; id: string }>;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ExpensesMonthResponseDto>(key);

      queryClient.setQueryData<ExpensesMonthResponseDto>(key, (current) => {
        if (!current) return current;
        return {
          ...current,
          items: current.items.filter((item) => item.id !== id),
        };
      });

      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível excluir o lançamento.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
