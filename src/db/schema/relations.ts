import { relations } from "drizzle-orm";
import { account, session, user } from "./auth";
import {
  expenses,
  goals,
  habitLogs,
  habits,
  userSettings,
  wishlistItems,
} from "./planner";

export const userRelations = relations(user, ({ one, many }) => ({
  settings: one(userSettings, {
    fields: [user.id],
    references: [userSettings.userId],
  }),
  sessions: many(session),
  accounts: many(account),
  goals: many(goals),
  habits: many(habits),
  habitLogs: many(habitLogs),
  wishlistItems: many(wishlistItems),
  expenses: many(expenses),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(user, {
    fields: [userSettings.userId],
    references: [user.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one }) => ({
  user: one(user, {
    fields: [goals.userId],
    references: [user.id],
  }),
}));

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(user, {
    fields: [habits.userId],
    references: [user.id],
  }),
  logs: many(habitLogs),
}));

export const habitLogsRelations = relations(habitLogs, ({ one }) => ({
  user: one(user, {
    fields: [habitLogs.userId],
    references: [user.id],
  }),
  habit: one(habits, {
    fields: [habitLogs.habitId],
    references: [habits.id],
  }),
}));

export const wishlistItemsRelations = relations(
  wishlistItems,
  ({ one, many }) => ({
    user: one(user, {
      fields: [wishlistItems.userId],
      references: [user.id],
    }),
    expenses: many(expenses),
  }),
);

export const expensesRelations = relations(expenses, ({ one }) => ({
  user: one(user, {
    fields: [expenses.userId],
    references: [user.id],
  }),
  wishlistItem: one(wishlistItems, {
    fields: [expenses.wishlistItemId],
    references: [wishlistItems.id],
  }),
}));
