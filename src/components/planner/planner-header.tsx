"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flower2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ColorSchemeToggle } from "@/components/planner/color-scheme-toggle";
import { cn } from "@/lib/utils";

export const PLANNER_NAV = [
  { href: "/hoje", label: "Hoje" },
  { href: "/planner", label: "Metas do ano" },
  { href: "/metas-mensais", label: "Metas do mês" },
  { href: "/habitos", label: "Hábitos" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/gastos", label: "Gastos" },
  { href: "/ajustes", label: "Personalizar" },
] as const;

interface PlannerHeaderProps {
  plannerName?: string;
  onSignOut?: () => void;
  /** Optional preview hook used before feature routes are implemented. */
  previewActiveHref?: string;
  onPreviewNavigate?: (href: string) => void;
}

export function PlannerHeader({
  plannerName = "Meu planner",
  onSignOut,
  previewActiveHref,
  onPreviewNavigate,
}: PlannerHeaderProps) {
  const pathname = usePathname();
  const currentHref = previewActiveHref ?? pathname;

  return (
    <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
        {onPreviewNavigate ? (
          <button
            type="button"
            onClick={() => onPreviewNavigate("/hoje")}
            className="flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Flower2 className="size-6 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-display text-2xl italic text-foreground">
              {plannerName}
            </span>
          </button>
        ) : (
          <Link
            href="/hoje"
            className="flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Flower2 className="size-6 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-display text-2xl italic text-foreground">
              {plannerName}
            </span>
          </Link>
        )}

        <div className="flex items-center gap-1.5">
          <ColorSchemeToggle />
          {onSignOut ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={onSignOut}
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sair
            </Button>
          ) : null}
        </div>
      </div>

      <nav
        aria-label="Navegação principal"
        className="mx-auto max-w-6xl overflow-x-auto px-4 pb-3"
      >
        <ul className="flex items-center gap-1.5">
          {PLANNER_NAV.map((item) => {
            const isCurrent = currentHref === item.href;
            const linkClass = cn(
              "inline-flex shrink-0 items-center rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              isCurrent
                ? "border-primary/30 bg-secondary text-secondary-foreground"
                : "border-transparent text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
            );

            return (
              <li key={item.href} className="shrink-0">
                {onPreviewNavigate ? (
                  <button
                    type="button"
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => onPreviewNavigate(item.href)}
                    className={linkClass}
                  >
                    {item.label}
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={linkClass}
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
