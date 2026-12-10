"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ExpenseDto } from "@/lib/validators/expenses";
import type {
  CreateWishlistInput,
  UpdateWishlistInput,
  WishlistFilter,
  WishlistItemDto,
  WishlistListResponseDto,
} from "@/lib/validators/wishlist";

export function wishlistQueryKey(filter: WishlistFilter) {
  return ["wishlist", filter] as const;
}

async function fetchWishlist(
  filter: WishlistFilter,
): Promise<WishlistListResponseDto> {
  const params = new URLSearchParams({ filter });
  const response = await fetch(`/api/wishlist?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Não foi possível carregar a wishlist.");
  }

  return response.json() as Promise<WishlistListResponseDto>;
}

export function useWishlist(filter: WishlistFilter = "all") {
  return useQuery<WishlistListResponseDto>({
    queryKey: wishlistQueryKey(filter),
    queryFn: () => fetchWishlist(filter),
    staleTime: 30_000,
  });
}

export function useCreateWishlistItem() {
  const queryClient = useQueryClient();

  return useMutation<WishlistItemDto, Error, CreateWishlistInput>({
    mutationFn: async (input) => {
      const response = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível adicionar o desejo.");
      }

      return response.json() as Promise<WishlistItemDto>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível adicionar o desejo.");
    },
  });
}

interface UpdateWishlistVariables {
  id: string;
  patch: UpdateWishlistInput;
}

interface UpdateWishlistResponse {
  item: WishlistItemDto;
  createdExpense: ExpenseDto | null;
}

export function useUpdateWishlistItem() {
  const queryClient = useQueryClient();

  return useMutation<UpdateWishlistResponse, Error, UpdateWishlistVariables>({
    mutationFn: async ({ id, patch }) => {
      const response = await fetch(`/api/wishlist/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível atualizar o item.");
      }

      return response.json() as Promise<UpdateWishlistResponse>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      if (data.createdExpense) {
        queryClient.invalidateQueries({ queryKey: ["expenses"] });
      }
    },
    onError: (error) => {
      toast.error(error.message || "Não foi possível atualizar o item.");
    },
  });
}

export function useDeleteWishlistItem(activeFilter: WishlistFilter) {
  const queryClient = useQueryClient();
  const key = wishlistQueryKey(activeFilter);

  return useMutation<
    { deleted: true; id: string },
    Error,
    string,
    { previous?: WishlistListResponseDto }
  >({
    mutationFn: async (id) => {
      const response = await fetch(`/api/wishlist/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || "Não foi possível excluir o item.");
      }

      return response.json() as Promise<{ deleted: true; id: string }>;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WishlistListResponseDto>(key);

      queryClient.setQueryData<WishlistListResponseDto>(key, (current) =>
        current
          ? {
              ...current,
              items: current.items.filter((item) => item.id !== id),
            }
          : current,
      );

      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(error.message || "Não foi possível excluir o item.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
