import React, { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  Heart,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  Target,
  Info,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';

const getNextMonthStart = (year: number, month: number) => {
  if (month === 12) return `${year + 1}-01-01`;
  return `${year}-${(month + 1).toString().padStart(2, '0')}-01`;
};

const COLORS = ['#0D9488', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#6366F1'];

const formatPKR = (amount: number) => `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

interface AuditData {
  businessRevenue: number;
  businessSalaries: number;
  businessSubscriptions: number;
  businessContractors: number;
  businessProfit: number;
  personalExpenses: number;
  carInstallments: number;
  personalIncome: number;
  remainingSavings: number;
  expensesByCategory: { category: string; amount: number; percentage: number }[];
  monthlyTrend: { month: string; income: number; expenses: number }[];
  budgets: { category: string; budget: number; actual: number; percentage: number }[];
  healthScore: number;
  recommendations: string[];
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const Audit = () => {
  const { user } = useAuth();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [data, setData] = useState<AuditData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return [currentYear - 2, currentYear - 1, currentYear];
  }, []);

  useEffect(() => {
    fetchAuditData();
  }, [selectedMonth, selectedYear]);

  const fetchAuditData = async () => {
    try {
      setLoading(true);
      setError(null);
      const currentMonth = selectedMonth;
      const currentYear = selectedYear;

      // Fetch all data in parallel
      const [
        { data: financialRecord },
        { data: paidSubscriptions },
        { data: contractorPayments },
        { data: carInstallmentPayments },
        { data: currentMonthExpenses },
        { data: personalIncomeData },
        { data: budgets },
      ] = await Promise.all([
        supabase.from('financial_records').select('*').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear).maybeSingle(),
        supabase.from('subscription_payments').select('amount_usd, conversion_cost').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear).eq('status', 'paid'),
        supabase.from('contractor_payments').select('amount_pkr').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear).eq('status', 'paid'),
        supabase.from('car_installment_payments').select('amount').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear),
        supabase.from('personal_expenses').select('category, amount').eq('user_id', user?.id).gte('expense_date', `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`).lt('expense_date', getNextMonthStart(currentYear, currentMonth)),
        supabase.from('personal_income').select('amount').eq('user_id', user?.id).gte('income_date', `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`).lt('income_date', getNextMonthStart(currentYear, currentMonth)),
        supabase.from('personal_budgets').select('*').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear),
      ]);

      const businessRevenue = Number(financialRecord?.total_revenue_pkr || 0);
      const businessSalaries = Number(financialRecord?.total_salary_expenses || 0);
      const businessSubscriptions = paidSubscriptions?.reduce((s, p) => s + Number(p.amount_usd) * Number(p.conversion_cost), 0) || 0;
      const businessContractors = contractorPayments?.reduce((s, p) => s + Number(p.amount_pkr), 0) || 0;
      const businessNetProfit = businessRevenue - businessSalaries - businessSubscriptions - businessContractors;
      // Stakeholder gets 10% commission on positive profit
      const stakeholderCommission = businessNetProfit > 0 ? businessNetProfit * 0.10 : 0;
      const businessProfit = businessNetProfit - stakeholderCommission;

      const personalExpenses = currentMonthExpenses?.reduce((s, e) => s + Number(e.amount), 0) || 0;
      const carInstallments = carInstallmentPayments?.reduce((s, p) => s + Number(p.amount), 0) || 0;
      const personalIncome = personalIncomeData?.reduce((s, i) => s + Number(i.amount), 0) || 0;

      const remainingSavings = businessProfit + personalIncome - personalExpenses - carInstallments;

      // Expense category breakdown
      const categoryTotals = currentMonthExpenses?.reduce((acc, e) => {
        acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
        return acc;
      }, {} as Record<string, number>) || {};

      const expensesByCategory = Object.entries(categoryTotals).map(([category, amount]) => ({
        category,
        amount,
        percentage: personalExpenses > 0 ? (amount / personalExpenses) * 100 : 0,
      }));

      // Fetch 6-month trend
      const sixMonthsAgo = new Date(currentYear, currentMonth - 1, 1);
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const { data: historicalIncome } = await supabase
        .from('personal_income')
        .select('amount, income_date')
        .eq('user_id', user?.id)
        .gte('income_date', sixMonthsAgo.toISOString().split('T')[0]);

      const { data: historicalExpenses } = await supabase
        .from('personal_expenses')
        .select('amount, expense_date')
        .eq('user_id', user?.id)
        .gte('expense_date', sixMonthsAgo.toISOString().split('T')[0]);

      const { data: historicalBusiness } = await supabase
        .from('financial_records')
        .select('*')
        .eq('user_id', user?.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(6);

      // Build monthly trend
      const trendMap: Record<string, { income: number; expenses: number }> = {};
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - 1, 1);
        d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
        trendMap[key] = { income: 0, expenses: 0 };
      }

      historicalIncome?.forEach((inc) => {
        const d = new Date(inc.income_date);
        const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
        if (trendMap[key]) trendMap[key].income += Number(inc.amount);
      });

      historicalExpenses?.forEach((exp) => {
        const d = new Date(exp.expense_date);
        const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
        if (trendMap[key]) trendMap[key].expenses += Number(exp.amount);
      });

      // Add business income to trend
      historicalBusiness?.forEach((br) => {
        const key = `${br.year}-${br.month.toString().padStart(2, '0')}`;
        if (trendMap[key]) trendMap[key].income += Number(br.net_profit || 0);
      });

      const monthlyTrend = Object.entries(trendMap).map(([month, vals]) => ({
        month,
        ...vals,
      }));

      // Budget adherence
      const budgetData = (budgets || []).map((b: any) => {
        const actual = categoryTotals[b.category] || 0;
        return {
          category: b.category,
          budget: Number(b.monthly_limit),
          actual,
          percentage: Number(b.monthly_limit) > 0 ? (actual / Number(b.monthly_limit)) * 100 : 0,
        };
      });

      // Health score calculation
      let score = 50;
      if (remainingSavings > 0) score += 20;
      if (businessProfit > 0) score += 10;
      if (personalExpenses < businessProfit * 0.5) score += 10;
      const overBudget = budgetData.filter((b) => b.percentage > 100).length;
      score -= overBudget * 5;
      score = Math.max(0, Math.min(100, score));

      // Recommendations
      const recommendations: string[] = [];
      if (remainingSavings < 0) {
        recommendations.push('Your expenses exceed your income this month. Consider cutting non-essential spending.');
      }
      if (personalExpenses > businessProfit * 0.7) {
        recommendations.push('Personal expenses are over 70% of business profit. Try to keep expenses below 50%.');
      }
      if (overBudget > 0) {
        recommendations.push(`You have exceeded budget in ${overBudget} categor${overBudget > 1 ? 'ies' : 'y'}. Review your spending.`);
      }
      if (carInstallments > businessProfit * 0.3) {
        recommendations.push('Car installments are more than 30% of your business profit. Monitor this closely.');
      }
      if (remainingSavings > 0) {
        recommendations.push(`You are saving ${formatPKR(remainingSavings)} this month. Great job!`);
      }
      if (recommendations.length === 0) {
        recommendations.push('Your finances look healthy. Keep up the good work!');
      }

      setData({
        businessRevenue,
        businessSalaries,
        businessSubscriptions,
        businessContractors,
        businessProfit,
        personalExpenses,
        carInstallments,
        personalIncome,
        remainingSavings,
        expensesByCategory,
        monthlyTrend,
        budgets: budgetData,
        healthScore: score,
        recommendations,
      });
    } catch (err) {
      console.error('Error fetching audit data:', err);
      setError('Failed to load audit data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <p className="text-destructive">{error}</p>
          <Button onClick={fetchAuditData} variant="outline">Retry</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Calculator className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="page-title">Financial Audit</h1>
              <p className="page-description">Monthly financial overview and analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={String(selectedMonth)} onValueChange={(v) => setSelectedMonth(Number(v))}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_NAMES.map((name, i) => (
                  <SelectItem key={i + 1} value={String(i + 1)}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Monthly Audit - Step by Step */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Audit Breakdown</CardTitle>
            <CardDescription>Step-by-step flow from business revenue to remaining savings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Business Revenue */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                  <span className="font-medium">Business Revenue</span>
                </div>
                <span className="text-sm sm:text-lg font-bold text-emerald-600">{formatPKR(data.businessRevenue)}</span>
              </div>

              <div className="flex justify-center">
                <ArrowRight className="h-5 w-5 text-muted-foreground rotate-90" />
              </div>

              {/* Business Expenses */}
              <div className="grid gap-2 grid-cols-1 sm:grid-cols-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200">
                  <span className="text-sm">Salaries</span>
                  <span className="font-semibold text-red-600">-{formatPKR(data.businessSalaries)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200">
                  <span className="text-sm">Subscriptions</span>
                  <span className="font-semibold text-red-600">-{formatPKR(data.businessSubscriptions)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200">
                  <span className="text-sm">Contractors</span>
                  <span className="font-semibold text-red-600">-{formatPKR(data.businessContractors)}</span>
                </div>
              </div>

              <div className="flex justify-center">
                <ArrowRight className="h-5 w-5 text-muted-foreground rotate-90" />
              </div>

              {/* Business Profit */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-blue-50 border border-blue-200">
                <span className="font-medium">Business Profit</span>
                <span className={`text-sm sm:text-lg font-bold ${data.businessProfit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                  {formatPKR(data.businessProfit)}
                </span>
              </div>

              <div className="flex justify-center">
                <ArrowRight className="h-5 w-5 text-muted-foreground rotate-90" />
              </div>

              {/* Personal additions and deductions */}
              <div className="grid gap-2 grid-cols-1 sm:grid-cols-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <span className="text-sm">Personal Income</span>
                  <span className="font-semibold text-emerald-600">+{formatPKR(data.personalIncome)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200">
                  <span className="text-sm">Personal Expenses</span>
                  <span className="font-semibold text-red-600">-{formatPKR(data.personalExpenses)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200">
                  <span className="text-sm">Car Installments</span>
                  <span className="font-semibold text-red-600">-{formatPKR(data.carInstallments)}</span>
                </div>
              </div>

              <div className="flex justify-center">
                <ArrowRight className="h-5 w-5 text-muted-foreground rotate-90" />
              </div>

              {/* Remaining Savings */}
              <div
                className={`flex items-center justify-between p-4 rounded-lg border-2 ${
                  data.remainingSavings >= 0
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-red-50 border-red-300'
                }`}
              >
                <span className="font-bold text-sm sm:text-lg">Remaining Savings</span>
                <span
                  className={`text-lg sm:text-2xl font-bold ${
                    data.remainingSavings >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {formatPKR(data.remainingSavings)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Spending Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Spending Analysis</CardTitle>
              <CardDescription>Current month expense breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {data.expensesByCategory.length > 0 ? (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.expensesByCategory}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ category, percentage }) => `${category} (${percentage.toFixed(0)}%)`}
                        outerRadius={80}
                        dataKey="amount"
                        nameKey="category"
                      >
                        {data.expensesByCategory.map((_, i) => (
                          <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatPKR(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground">
                  <PieChartIcon className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No expense data</p>
                  <p className="text-sm">Add expenses to see your spending analysis</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Income vs Expense Trends */}
          <Card>
            <CardHeader>
              <CardTitle>Income vs Expense Trends</CardTitle>
              <CardDescription>6-month overview</CardDescription>
            </CardHeader>
            <CardContent>
              {data.monthlyTrend.length > 0 ? (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} width={45} />
                      <Tooltip formatter={(value: number) => formatPKR(value)} />
                      <Legend />
                      <Line type="monotone" dataKey="income" name="Income" stroke="#10B981" strokeWidth={2} />
                      <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#EF4444" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground">
                  <LineChartIcon className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No trend data</p>
                  <p className="text-sm">Income and expense trends will appear over time</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Budget Adherence and Recommendations */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Budget Adherence */}
          <Card>
            <CardHeader>
              <CardTitle>Budget Adherence</CardTitle>
              <CardDescription>Budget vs actual spending by category</CardDescription>
            </CardHeader>
            <CardContent>
              {data.budgets.length > 0 ? (
                <div className="space-y-4">
                  {data.budgets.map((budget) => (
                    <div key={budget.category} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{budget.category}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            {formatPKR(budget.actual)} / {formatPKR(budget.budget)}
                          </span>
                          {budget.percentage > 100 ? (
                            <Badge variant="destructive" className="text-xs">Over</Badge>
                          ) : budget.percentage > 80 ? (
                            <Badge className="bg-amber-100 text-amber-700 text-xs">Warning</Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-700 text-xs">On Track</Badge>
                          )}
                        </div>
                      </div>
                      <Progress
                        value={Math.min(100, budget.percentage)}
                        className={`h-2 ${budget.percentage > 100 ? '[&>div]:bg-red-500' : budget.percentage > 80 ? '[&>div]:bg-amber-500' : ''}`}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No budgets set</p>
                  <p className="text-sm">Set monthly budgets in Settings to track your spending adherence</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Financial Recommendations + Health Score */}
          <div className="space-y-6">
            {/* Health Score */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary" />
                  Financial Health Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="relative h-24 w-24">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        className="text-muted/30"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        strokeDasharray={`${(data.healthScore / 100) * 264} 264`}
                        className={
                          data.healthScore >= 70
                            ? 'text-emerald-500'
                            : data.healthScore >= 40
                            ? 'text-amber-500'
                            : 'text-red-500'
                        }
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-bold">{data.healthScore}</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-lg">
                      {data.healthScore >= 70 ? 'Healthy' : data.healthScore >= 40 ? 'Needs Attention' : 'Critical'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Based on savings rate, budget adherence, and spending patterns
                    </p>
                  </div>
                </div>
                <div className="mt-4 p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground space-y-1">
                  <p className="font-medium flex items-center gap-1"><Info className="h-3 w-3" /> How is this calculated?</p>
                  <p>+50 base score, +20 if positive savings, +10 if business profitable, +10 if expenses &lt; 50% of profit, -5 per over-budget category</p>
                </div>
              </CardContent>
            </Card>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle>Financial Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      {rec.includes('Great') || rec.includes('saving') || rec.includes('healthy') ? (
                        <CheckCircle className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                      )}
                      <p className="text-sm">{rec}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Audit;
