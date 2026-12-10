import type { Metadata } from "next";
import { GoalsView } from "@/components/planner/goals-view";

export const metadata: Metadata = {
  title: "Metas do ano",
  description: "Suas metas do ano divididas por área da vida.",
};

export default function PlannerPage() {
  return <GoalsView scope="year" />;
}
