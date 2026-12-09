import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const DEFAULT_GOAL_CATEGORIES: string[] = [
  "Pessoal",
  "Profissional",
  "Acadêmica",
];

export const DEFAULT_EXPENSE_CATEGORIES: string[] = [
  "Casa",
  "Comida",
  "Beleza",
  "Lazer",
  "Estudos",
  "Outros",
];

export const plannerThemeEnum = pgEnum("planner_theme", [
  "rose",
  "lavanda",
  "pessego",
  "menta",
]);

export const colorModeEnum = pgEnum("color_mode", ["system", "light", "dark"]);

export const goalScopeEnum = pgEnum("goal_scope", ["year", "month"]);

export const expenseKindEnum = pgEnum("expense_kind", ["gasto", "receita"]);

export const userSettings = pgTable(
  "user_settings",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    plannerName: text("planner_name").notNull().default("Meu planner"),
    theme: plannerThemeEnum("theme").notNull().default("rose"),
    colorMode: colorModeEnum("color_mode").notNull().default("system"),
    goalCategories: jsonb("goal_categories")
      .$type<string[]>()
      .notNull()
      .default(DEFAULT_GOAL_CATEGORIES),
    expenseCategories: jsonb("expense_categories")
      .$type<string[]>()
      .notNull()
      .default(DEFAULT_EXPENSE_CATEGORIES),
    monthlyBudgetCents: integer("monthly_budget_cents"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "user_settings_budget_non_negative",
      sql`${table.monthlyBudgetCents} IS NULL OR ${table.monthlyBudgetCents} >= 0`,
    ),
  ],
);

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scope: goalScopeEnum("scope").notNull(),
    year: smallint("year").notNull(),
    month: smallint("month"),
    category: text("category").notNull(),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("goals_user_period_idx").on(
      table.userId,
      table.scope,
      table.year,
      table.month,
    ),
    check("goals_year_range", sql`${table.year} BETWEEN 2000 AND 2100`),
    check(
      "goals_scope_month_consistency",
      sql`(${table.scope} = 'year' AND ${table.month} IS NULL) OR (${table.scope} = 'month' AND ${table.month} BETWEEN 1 AND 12)`,
    ),
  ],
);

export const habits = pgTable(
  "habits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    emoji: text("emoji").notNull().default("🌸"),
    archived: boolean("archived").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("habits_user_archived_idx").on(
      table.userId,
      table.archived,
      table.position,
    ),
  ],
);

export const habitLogs = pgTable(
  "habit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("habit_logs_habit_day_uq").on(table.habitId, table.day),
    index("habit_logs_user_day_idx").on(table.userId, table.day),
  ],
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("Geral"),
    priceCents: integer("price_cents"),
    link: text("link"),
    bought: boolean("bought").notNull().default(false),
    boughtAt: timestamp("bought_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("wishlist_user_bought_idx").on(
      table.userId,
      table.bought,
      table.createdAt,
    ),
    check(
      "wishlist_price_non_negative",
      sql`${table.priceCents} IS NULL OR ${table.priceCents} >= 0`,
    ),
  ],
);

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    amountCents: integer("amount_cents").notNull(),
    kind: expenseKindEnum("kind").notNull().default("gasto"),
    category: text("category").notNull(),
    spentOn: date("spent_on", { mode: "string" }).notNull(),
    wishlistItemId: uuid("wishlist_item_id").references(
      () => wishlistItems.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("expenses_user_spent_on_idx").on(table.userId, table.spentOn),
    check("expenses_amount_positive", sql`${table.amountCents} > 0`),
  ],
);

export type UserSettings = typeof userSettings.$inferSelect;
export type NewUserSettings = typeof userSettings.$inferInsert;
export type Goal = typeof goals.$inferSelect;
export type NewGoal = typeof goals.$inferInsert;
export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitLog = typeof habitLogs.$inferSelect;
export type NewHabitLog = typeof habitLogs.$inferInsert;
export type WishlistItem = typeof wishlistItems.$inferSelect;
export type NewWishlistItem = typeof wishlistItems.$inferInsert;
export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
