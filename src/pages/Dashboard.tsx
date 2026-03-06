import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { usePersonalDashboardData } from '@/hooks/usePersonalDashboardData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardSkeleton } from '@/components/ui/table-skeleton';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  RefreshCw,
  AlertCircle,
  TrendingDown,
  PiggyBank,
  Briefcase,
  Wallet,
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  Receipt,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const COLORS = ['#0D9488', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#6366F1'];

const months = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - 2 + i);

const formatPKR = (amount: number) => {
  return `PKR ${Math.round(Math.abs(amount)).toLocaleString('en-PK')}`;
};

const Dashboard = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const { data, loading, error, refetch } = usePersonalDashboardData(selectedMonth, selectedYear);

  const getSelectedMonthName = () => {
    return months.find((m) => m.value === selectedMonth)?.label || '';
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="page-title">Personal Dashboard</h1>
            <p className="page-description">Track your personal finances and savings goals</p>
          </div>
          <CardSkeleton count={4} />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="page-title">Personal Dashboard</h1>
              <p className="page-description">Track your personal finances and savings goals</p>
            </div>
            <Button onClick={refetch} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Error Loading Dashboard</h3>
                  <p className="text-muted-foreground mb-4">{error}</p>
                  <Button onClick={refetch}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Try Again
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const periodLabel = `${getSelectedMonthName()} ${selectedYear}`;

  const statsCards = [
    {
      title: 'Total Expenses',
      value: formatPKR(data.totalExpenses),
      icon: TrendingDown,
      iconBg: 'bg-red-100 text-red-600',
      subtitle: periodLabel,
    },
    {
      title: 'Total Savings',
      value: formatPKR(data.totalSavings),
      icon: PiggyBank,
      iconBg: 'bg-emerald-100 text-emerald-600',
      subtitle: periodLabel,
    },
    {
      title: 'Business Profit',
      value: formatPKR(data.businessProfit),
      icon: Briefcase,
      iconBg: 'bg-blue-100 text-blue-600',
      subtitle: periodLabel,
    },
    {
      title: 'Net Worth',
      value: formatPKR(data.netWorth),
      icon: Wallet,
      iconBg: 'bg-amber-100 text-amber-600',
      subtitle: 'Current',
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="page-title">Personal Dashboard</h1>
            <p className="page-description">
              Track your personal finances for {getSelectedMonthName()} {selectedYear}
            </p>
          </div>
          <Button onClick={refetch} variant="outline" size="sm" className="shrink-0">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Period Selector */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Label htmlFor="month-select">Month</Label>
            <Select
              value={selectedMonth.toString()}
              onValueChange={(value) => setSelectedMonth(parseInt(value))}
            >
              <SelectTrigger id="month-select" className="w-32 sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((month) => (
                  <SelectItem key={month.value} value={month.value.toString()}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="year-select">Year</Label>
            <Select
              value={selectedYear.toString()}
              onValueChange={(value) => setSelectedYear(parseInt(value))}
            >
              <SelectTrigger id="year-select" className="w-24 sm:w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statsCards.map((stat) => (
            <Card key={stat.title} className="stat-card">
              <CardContent className="p-3 sm:p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <div className={`h-8 w-8 sm:h-10 sm:w-10 rounded-lg flex items-center justify-center ${stat.iconBg}`}>
                    <stat.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          {/* Expense Breakdown Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Expense Breakdown</CardTitle>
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
                        label={({ category, percentage }) =>
                          `${category} (${percentage.toFixed(0)}%)`
                        }
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="amount"
                        nameKey="category"
                      >
                        {data.expensesByCategory.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatPKR(value)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground">
                  <PieChartIcon className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No expense data</p>
                  <p className="text-sm">Add expenses to see your breakdown for {periodLabel}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 6-Month Trend Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>6-Month Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {data.monthlyTrend.length > 0 ? (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} width={45} />
                      <Tooltip formatter={(value: number) => formatPKR(value)} />
                      <Legend />
                      <Bar dataKey="income" name="Income" fill="#10B981" />
                      <Bar dataKey="expenses" name="Expenses" fill="#EF4444" />
                      <Bar dataKey="businessProfit" name="Business Profit" fill="#3B82F6" />
                      <Bar dataKey="savings" name="Savings" fill="#F59E0B" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No trend data</p>
                  <p className="text-sm">Financial data will appear here over time</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          {/* Active Savings Goals */}
          <Card>
            <CardHeader>
              <CardTitle>Active Savings Goals</CardTitle>
            </CardHeader>
            <CardContent>
              {data.savingsGoals.length > 0 ? (
                <div className="space-y-4">
                  {data.savingsGoals.map((goal) => {
                    const progress = goal.target_amount > 0
                      ? Math.min(100, (Number(goal.current_amount) / Number(goal.target_amount)) * 100)
                      : 0;
                    return (
                      <div key={goal.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{goal.goal_name}</span>
                          <span className="text-sm text-muted-foreground">
                            {formatPKR(Number(goal.current_amount))} / {formatPKR(Number(goal.target_amount))}
                          </span>
                        </div>
                        <Progress value={progress} className="h-2" />
                        <p className="text-xs text-muted-foreground text-right">
                          {progress.toFixed(1)}% complete
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No active savings goals</p>
                  <p className="text-sm">Create a savings goal to track your progress here</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Expenses */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              {data.recentExpenses.length > 0 ? (
                <div className="space-y-3">
                  {data.recentExpenses.slice(0, 5).map((expense) => (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {expense.description || expense.category}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(expense.expense_date).toLocaleDateString()} - {expense.category}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-red-600">
                        -{formatPKR(Number(expense.amount))}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Receipt className="h-12 w-12 mb-3 opacity-40" />
                  <p className="font-medium">No recent expenses</p>
                  <p className="text-sm">Expenses added this month will show up here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
