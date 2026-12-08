"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  COLOR_SCHEME_STORAGE_KEY,
  DEFAULT_PLANNER_THEME,
  THEME_STORAGE_KEY,
  isPlannerThemeId,
  isStoredColorScheme,
  type ColorSchemePreference,
  type PlannerThemeId,
} from "@/lib/themes";

type ResolvedColorScheme = "light" | "dark";

interface PlannerThemeContextValue {
  plannerTheme: PlannerThemeId;
  setPlannerTheme: (theme: PlannerThemeId) => void;
  colorScheme: ColorSchemePreference;
  resolvedColorScheme: ResolvedColorScheme;
  setColorScheme: (scheme: ColorSchemePreference) => void;
  toggleColorScheme: () => void;
}

const PlannerThemeContext = createContext<PlannerThemeContextValue | null>(null);

// In-memory fallback in case localStorage is unavailable (e.g. blocked storage)
let memoryTheme: PlannerThemeId | null = null;
let memoryColorScheme: ColorSchemePreference | null = null;
const storeListeners = new Set<() => void>();

function notifyStoreListeners() {
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeThemeStore(callback: () => void): () => void {
  storeListeners.add(callback);

  function handleStorage(event: StorageEvent) {
    if (
      event.key === null ||
      event.key === THEME_STORAGE_KEY ||
      event.key === COLOR_SCHEME_STORAGE_KEY
    ) {
      memoryTheme = null;
      memoryColorScheme = null;
      callback();
    }
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    storeListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getPlannerThemeSnapshot(): PlannerThemeId {
  if (memoryTheme) return memoryTheme;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isPlannerThemeId(stored) ? stored : DEFAULT_PLANNER_THEME;
  } catch {
    return DEFAULT_PLANNER_THEME;
  }
}

function getPlannerThemeServerSnapshot(): PlannerThemeId {
  return DEFAULT_PLANNER_THEME;
}

function getColorSchemeSnapshot(): ColorSchemePreference {
  if (memoryColorScheme) return memoryColorScheme;
  try {
    const stored = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return isStoredColorScheme(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function getColorSchemeServerSnapshot(): ColorSchemePreference {
  return "system";
}

function getSystemDarkSnapshot(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getSystemDarkServerSnapshot(): boolean {
  return false;
}

function subscribeSystemDark(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function applyDocumentTheme(
  theme: PlannerThemeId,
  scheme: ColorSchemePreference,
  systemDark: boolean,
) {
  const root = document.documentElement;
  root.dataset.theme = theme;

  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (meta) {
    meta.content = scheme === "system" ? "light dark" : scheme;
  }

  const isDark = scheme === "dark" || (scheme === "system" && systemDark);
  root.classList.toggle("dark", isDark);
}

export function PlannerThemeProvider({ children }: { children: ReactNode }) {
  const plannerTheme = useSyncExternalStore(
    subscribeThemeStore,
    getPlannerThemeSnapshot,
    getPlannerThemeServerSnapshot,
  );

  const colorScheme = useSyncExternalStore(
    subscribeThemeStore,
    getColorSchemeSnapshot,
    getColorSchemeServerSnapshot,
  );

  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    getSystemDarkServerSnapshot,
  );

  const resolvedColorScheme: ResolvedColorScheme =
    colorScheme === "system" ? (systemDark ? "dark" : "light") : colorScheme;

  useEffect(() => {
    applyDocumentTheme(plannerTheme, colorScheme, systemDark);
  }, [plannerTheme, colorScheme, systemDark]);

  const setPlannerTheme = useCallback((nextTheme: PlannerThemeId) => {
    memoryTheme = nextTheme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Theme still applies via memoryTheme
    }
    notifyStoreListeners();
  }, []);

  const setColorScheme = useCallback((nextScheme: ColorSchemePreference) => {
    memoryColorScheme = nextScheme;
    try {
      if (nextScheme === "system") {
        window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, nextScheme);
      }
    } catch {
      // Scheme still applies via memoryColorScheme
    }
    notifyStoreListeners();
  }, []);

  const toggleColorScheme = useCallback(() => {
    const target: ResolvedColorScheme =
      resolvedColorScheme === "dark" ? "light" : "dark";
    const systemScheme: ResolvedColorScheme = systemDark ? "dark" : "light";
    // Two-state toggle: if toggling back to the OS preference, revert to system default
    setColorScheme(target === systemScheme ? "system" : target);
  }, [resolvedColorScheme, systemDark, setColorScheme]);

  return (
    <PlannerThemeContext.Provider
      value={{
        plannerTheme,
        setPlannerTheme,
        colorScheme,
        resolvedColorScheme,
        setColorScheme,
        toggleColorScheme,
      }}
    >
      {children}
    </PlannerThemeContext.Provider>
  );
}

export function usePlannerTheme(): PlannerThemeContextValue {
  const ctx = useContext(PlannerThemeContext);
  if (!ctx) {
    throw new Error("usePlannerTheme must be used inside PlannerThemeProvider");
  }
  return ctx;
}
