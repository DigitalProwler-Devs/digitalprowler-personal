export interface DashboardStats {
  totalClients: number;
  totalEmployees: number;
  totalContractors: number;
  totalInvoices: number;
  totalSubscriptions: number;
  monthlyRevenue: number;
  pendingInvoices: number;
  monthlyRevenuePKR: number;
  monthlySalaryExpensesPKR: number;
  monthlyContractorExpensesPKR: number;
  monthlySubscriptionCostsUSD: number;
  monthlyNetProfitPKR: number;
  exchangeRate: number;
}

export interface QuickAction {
  label: string;
  action: () => void;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export interface StatCard {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export interface MonthOption {
  value: number;
  label: string;
}