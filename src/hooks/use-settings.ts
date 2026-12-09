"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_SETTINGS,
  type SettingsDto,
  type UpdateSettingsInput,
} from "@/lib/validators/settings";

export const SETTINGS_QUERY_KEY = ["settings"] as const;

export async function fetchSettings(): Promise<SettingsDto> {
  const response = await fetch("/api/settings", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Não foi possível carregar as preferências.");
  }
  return response.json() as Promise<SettingsDto>;
}

export function useSettings(initialData?: SettingsDto) {
  return useQuery<SettingsDto>({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: fetchSettings,
    initialData,
    placeholderData: DEFAULT_SETTINGS,
    staleTime: 60_000,
  });
}

export function useSaveSettings() {
  const queryClient = useQueryClient();

  return useMutation<SettingsDto, Error, UpdateSettingsInput>({
    mutationFn: async (input) => {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          body?.error || "Não foi possível salvar as alterações.",
        );
      }

      return response.json() as Promise<SettingsDto>;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(SETTINGS_QUERY_KEY, saved);
    },
  });
}
