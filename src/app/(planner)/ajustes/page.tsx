import type { Metadata } from "next";
import { SettingsView } from "@/components/planner/settings-view";

export const metadata: Metadata = {
  title: "Personalizar",
  description: "Deixe o planner com a sua cara.",
};

export default function AjustesPage() {
  return <SettingsView />;
}
