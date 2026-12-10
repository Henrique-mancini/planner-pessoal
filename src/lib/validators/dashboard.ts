export interface DashboardHabitTodayDto {
  id: string;
  name: string;
  emoji: string;
  completedToday: boolean;
  currentStreak: number;
}

export interface DashboardPendingGoalDto {
  id: string;
  title: string;
  category: string;
}

export interface DashboardWishlistPreviewDto {
  id: string;
  title: string;
  category: string;
  priceCents: number | null;
}

export interface DashboardResponseDto {
  today: string;
  year: number;
  month: number;
  habitsToday: {
    completedCount: number;
    totalCount: number;
    items: DashboardHabitTodayDto[];
  };
  monthGoals: {
    doneCount: number;
    totalCount: number;
    completionRate: number;
    pendingPreview: DashboardPendingGoalDto[];
  };
  yearGoals: {
    doneCount: number;
    totalCount: number;
    completionRate: number;
  };
  finances: {
    incomeCents: number;
    spentCents: number;
    balanceCents: number;
    monthlyBudgetCents: number | null;
    budgetPercent: number | null;
  };
  wishlist: {
    pendingCount: number;
    pendingTotalCents: number;
    recentPending: DashboardWishlistPreviewDto[];
  };
}
