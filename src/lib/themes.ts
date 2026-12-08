export const PLANNER_THEMES = [
  { id: "rose", label: "Rosé", description: "Suave e acolhedor" },
  { id: "lavanda", label: "Lavanda", description: "Calmo e sereno" },
  { id: "pessego", label: "Pêssego", description: "Quente e luminoso" },
  { id: "menta", label: "Menta", description: "Fresco e equilibrado" },
] as const;

export type PlannerThemeId = (typeof PLANNER_THEMES)[number]["id"];
export type ColorSchemePreference = "system" | "light" | "dark";

export const DEFAULT_PLANNER_THEME: PlannerThemeId = "rose";
export const THEME_STORAGE_KEY = "planner-theme";
export const COLOR_SCHEME_STORAGE_KEY = "color-scheme";

export function isPlannerThemeId(value: string | null | undefined): value is PlannerThemeId {
  return PLANNER_THEMES.some((theme) => theme.id === value);
}

export function isStoredColorScheme(value: string | null | undefined): value is "light" | "dark" {
  return value === "light" || value === "dark";
}
