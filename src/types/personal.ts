export interface PersonalExpense {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  description?: string;
  expense_date: string;
  payment_method: string;
  created_at: string;
  updated_at: string;
}

export interface PersonalIncome {
  id: string;
  user_id: string;
  source: string;
  amount: number;
  description?: string;
  income_date: string;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface PersonalSavingsGoal {
  id: string;
  user_id: string;
  goal_name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PersonalBudget {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  month: number;
  year: number;
  spent_amount: number;
  created_at: string;
  updated_at: string;
}

export interface PersonalFinancialRecord {
  id: string;
  user_id: string;
  month: number;
  year: number;
  total_personal_income: number;
  total_personal_expenses: number;
  total_savings: number;
  business_net_profit: number;
  personal_net_worth: number;
  created_at: string;
  updated_at: string;
}

export interface PersonalDashboardData {
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  netWorth: number;
  businessProfit: number;
  savingsGoals: PersonalSavingsGoal[];
  recentExpenses: PersonalExpense[];
  expensesByCategory: { category: string; amount: number; percentage: number }[];
  monthlyTrend: { month: string; income: number; expenses: number; savings: number; businessProfit: number }[];
}