import type { Metadata } from "next";
import { ExpensesView } from "@/components/planner/expenses-view";

export const metadata: Metadata = {
  title: "Controle de gastos",
  description: "Entradas, gastos, orçamento e gráficos do mês.",
};

export default function GastosPage() {
  return <ExpensesView />;
}
