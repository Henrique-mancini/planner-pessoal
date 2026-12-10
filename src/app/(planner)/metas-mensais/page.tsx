import type { Metadata } from "next";
import { GoalsView } from "@/components/planner/goals-view";

export const metadata: Metadata = {
  title: "Metas do mês",
  description: "Metas mensais organizadas por área.",
};

export default function MetasMensaisPage() {
  return <GoalsView scope="month" />;
}
