"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MONTHS, MONTHS_FULL } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Panel({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"section">) {
  return (
    <section
      className={cn(
        "rounded-2xl border bg-card p-5 text-card-foreground shadow-soft sm:p-6",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

interface PageTitleProps {
  kicker?: string;
  title: string;
  children?: ReactNode;
  className?: string;
}

export function PageTitle({
  kicker,
  title,
  children,
  className,
}: PageTitleProps) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div>
        {kicker ? (
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            {kicker}
          </p>
        ) : null}
        <h1 className="font-display text-4xl italic tracking-tight text-foreground sm:text-5xl">
          {title}
        </h1>
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  );
}

interface YearPickerProps {
  year: number;
  onChange: (year: number) => void;
  minYear?: number;
  maxYear?: number;
}

export function YearPicker({
  year,
  onChange,
  minYear = 2020,
  maxYear = 2035,
}: YearPickerProps) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border bg-card px-1.5 py-1 shadow-soft"
      role="group"
      aria-label="Selecionar ano"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label="Ano anterior"
        disabled={year <= minYear}
        onClick={() => onChange(year - 1)}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </Button>
      <span className="min-w-14 text-center text-sm font-bold tabular-nums">
        {year}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label="Próximo ano"
        disabled={year >= maxYear}
        onClick={() => onChange(year + 1)}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

interface MonthChipsProps {
  month: number;
  onChange: (month: number) => void;
  className?: string;
}

export function MonthChips({ month, onChange, className }: MonthChipsProps) {
  return (
    <div
      role="group"
      aria-label="Selecionar mês"
      className={cn(
        "mb-6 flex gap-1.5 overflow-x-auto pb-1",
        className,
      )}
    >
      {MONTHS.map((label, index) => {
        const value = index + 1;
        const active = month === value;

        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            aria-label={MONTHS_FULL[index]}
            onClick={() => onChange(value)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-soft"
                : "border-transparent bg-card text-muted-foreground hover:border-border hover:bg-secondary hover:text-secondary-foreground",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

interface EmptyProps {
  children: ReactNode;
  className?: string;
}

export function Empty({ children, className }: EmptyProps) {
  return (
    <p
      className={cn(
        "rounded-xl border border-dashed border-border bg-muted/50 px-6 py-10 text-center text-sm text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}
