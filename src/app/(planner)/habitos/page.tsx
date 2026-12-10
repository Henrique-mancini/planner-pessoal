import type { Metadata } from "next";
import { HabitsView } from "@/components/planner/habits-view";

export const metadata: Metadata = {
  title: "Habit tracker",
  description: "Acompanhe seus hábitos dia a dia.",
};

export default function HabitosPage() {
  return <HabitsView />;
}
