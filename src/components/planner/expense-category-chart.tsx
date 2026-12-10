"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Progress } from "@/components/ui/progress";
import { brlFromCents } from "@/lib/format";
import type { ExpenseCategorySummaryDto } from "@/lib/validators/expenses";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

interface ExpenseCategoryChartProps {
  data: ExpenseCategorySummaryDto[];
}

export function ExpenseCategoryChart({ data }: ExpenseCategoryChartProps) {
  return (
    <div className="space-y-5">
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={data}
              dataKey="totalCents"
              nameKey="category"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={3}
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.category}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => brlFromCents(Number(value ?? 0))}
              contentStyle={{
                backgroundColor: "var(--popover)",
                borderColor: "var(--border)",
                borderRadius: "0.75rem",
                color: "var(--popover-foreground)",
                fontSize: "0.875rem",
              }}
              itemStyle={{ color: "var(--popover-foreground)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-3">
        {data.map((item, index) => (
          <li key={item.category}>
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                  }}
                  aria-hidden="true"
                />
                <span className="truncate">{item.category}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {brlFromCents(item.totalCents)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  ({item.percentage}%)
                </span>
              </span>
            </div>
            <Progress
              value={item.percentage}
              aria-label={`${item.category}: ${item.percentage}%`}
              className="[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-secondary"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
