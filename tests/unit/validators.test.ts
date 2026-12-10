import { describe, expect, it } from "vitest";
import { sanitizeRedirectPath } from "@/lib/validators/auth";
import { createExpenseSchema } from "@/lib/validators/expenses";
import { createGoalSchema, goalsQuerySchema } from "@/lib/validators/goals";
import {
  DEFAULT_SETTINGS,
  updateSettingsSchema,
} from "@/lib/validators/settings";
import {
  createWishlistSchema,
  isSafeHttpUrl,
  updateWishlistSchema,
} from "@/lib/validators/wishlist";

describe("planner Zod validators and security helpers", () => {
  it("starts with personal, professional and academic goal areas", () => {
    expect(DEFAULT_SETTINGS.goalCategories).toEqual([
      "Pessoal",
      "Profissional",
      "Acadêmica",
    ]);
  });

  it("normalizes duplicate categories and rejects negative budgets in settings", () => {
    const ok = updateSettingsSchema.safeParse({
      plannerName: "  Planner da Ana  ",
      theme: "lavanda",
      colorMode: "dark",
      goalCategories: ["Pessoal", "pessoal", "  ", "Saúde"],
      expenseCategories: ["Casa", "CASA", "Lazer"],
      monthlyBudgetCents: 250000,
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.plannerName).toBe("Planner da Ana");
      expect(ok.data.goalCategories).toEqual(["Pessoal", "Saúde"]);
      expect(ok.data.expenseCategories).toEqual(["Casa", "Lazer"]);
    }

    const negativeBudget = updateSettingsSchema.safeParse({
      ...DEFAULT_SETTINGS,
      monthlyBudgetCents: -100,
    });
    expect(negativeBudget.success).toBe(false);
  });

  it("enforces scope and month consistency for goals", () => {
    expect(
      goalsQuerySchema.safeParse({ scope: "year", year: 2026, month: null })
        .success,
    ).toBe(true);
    expect(
      goalsQuerySchema.safeParse({ scope: "year", year: 2026, month: 5 })
        .success,
    ).toBe(false);
    expect(
      createGoalSchema.safeParse({
        scope: "month",
        year: 2026,
        month: null,
        category: "Pessoal",
        title: "Correr 5km",
      }).success,
    ).toBe(false);
    expect(
      createGoalSchema.safeParse({
        scope: "month",
        year: 2026,
        month: 12,
        category: "Pessoal",
        title: "Correr 5km",
      }).success,
    ).toBe(true);
  });

  it("validates positive expense amounts and normalizes receita category", () => {
    const income = createExpenseSchema.safeParse({
      description: "Salário",
      amountCents: 500000,
      kind: "receita",
      spentOn: "2026-12-05",
    });
    expect(income.success).toBe(true);
    if (income.success) {
      expect(income.data.category).toBe("Entrada");
    }

    const zeroAmount = createExpenseSchema.safeParse({
      description: "Café",
      amountCents: 0,
      kind: "gasto",
      category: "Comida",
      spentOn: "2026-12-05",
    });
    expect(zeroAmount.success).toBe(false);
  });

  it("blocks unsafe URLs (XSS) in wishlist and guards recordExpense", () => {
    expect(isSafeHttpUrl("https://loja.exemplo.com/item")).toBe(true);
    expect(isSafeHttpUrl("http://exemplo.com")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(
      false,
    );
    expect(isSafeHttpUrl("vbscript:msgbox(1)")).toBe(false);

    expect(
      createWishlistSchema.safeParse({
        title: "Livro",
        link: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    expect(
      updateWishlistSchema.safeParse({
        bought: false,
        recordExpense: {
          amountCents: 5000,
          category: "Lazer",
          spentOn: "2026-12-10",
        },
      }).success,
    ).toBe(false);
  });

  it("prevents open redirects via sanitizeRedirectPath", () => {
    expect(sanitizeRedirectPath("/gastos")).toBe("/gastos");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/hoje");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/hoje");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/hoje");
    expect(sanitizeRedirectPath("/auth")).toBe("/hoje");
  });
});
