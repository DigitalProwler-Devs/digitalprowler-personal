import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { PersonalDashboardData } from '@/types/personal';

const getNextMonthStart = (year: number, month: number) => {
  if (month === 12) return `${year + 1}-01-01`;
  return `${year}-${(month + 1).toString().padStart(2, '0')}-01`;
};

export const usePersonalDashboardData = (targetMonth?: number, targetYear?: number) => {
  const { user } = useAuth();
  const [data, setData] = useState<PersonalDashboardData>({
    totalIncome: 0,
    totalExpenses: 0,
    totalSavings: 0,
    netWorth: 0,
    businessProfit: 0,
    savingsGoals: [],
    recentExpenses: [],
    expensesByCategory: [],
    monthlyTrend: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPersonalDashboardData();
  }, [targetMonth, targetYear]);

  const fetchPersonalDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const currentDate = new Date();
      const currentMonth = targetMonth ?? (currentDate.getMonth() + 1);
      const currentYear = targetYear ?? currentDate.getFullYear();

      // Fetch current month's personal financial data
      const { data: financialRecord } = await supabase
        .from('personal_financial_records')
        .select('*')
        .eq('user_id', user?.id)
        .eq('month', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();

      // Fetch savings goals
      const { data: savingsGoals } = await supabase
        .from('personal_savings_goals')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      // Fetch recent expenses (last 10)
      const { data: recentExpenses } = await supabase
        .from('personal_expenses')
        .select('*')
        .eq('user_id', user?.id)
        .order('expense_date', { ascending: false })
        .limit(10);

      // Fetch personal income for current month
      const { data: personalIncome } = await supabase
        .from('personal_income')
        .select('amount')
        .eq('user_id', user?.id)
        .gte('income_date', `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`)
        .lt('income_date', getNextMonthStart(currentYear, currentMonth));

      // Calculate total personal income for current month
      const currentMonthPersonalIncome = personalIncome?.reduce((sum, income) => sum + Number(income.amount), 0) || 0;

      // Fetch all personal expenses for current month to calculate real-time totals
      const { data: currentMonthExpenses } = await supabase
        .from('personal_expenses')
        .select('category, amount')
        .eq('user_id', user?.id)
        .gte('expense_date', `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`)
        .lt('expense_date', getNextMonthStart(currentYear, currentMonth));

      // Calculate current month's total expenses from actual expense records
      const currentMonthExpenseTotal = currentMonthExpenses?.reduce((sum, expense) => sum + Number(expense.amount), 0) || 0;

      // Calculate category breakdown
      const categoryTotals = currentMonthExpenses?.reduce((acc, expense) => {
        acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
        return acc;
      }, {} as Record<string, number>) || {};

      const expensesByCategory = Object.entries(categoryTotals).map(([category, amount]) => ({
        category,
        amount,
        percentage: currentMonthExpenseTotal > 0 ? (amount / currentMonthExpenseTotal) * 100 : 0
      }));

      // Fetch last 6 months trend with business profit data
      const { data: monthlyRecords } = await supabase
        .from('personal_financial_records')
        .select('*')
        .eq('user_id', user?.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(6);

      // Fetch business financial records for the same period
      const { data: businessRecords } = await supabase
        .from('financial_records')
        .select('*')
        .eq('user_id', user?.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(6);

      // Get personal income data for the last 6 months
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      
      const { data: monthlyPersonalIncome } = await supabase
        .from('personal_income')
        .select('amount, income_date')
        .eq('user_id', user?.id)
        .gte('income_date', sixMonthsAgo.toISOString().split('T')[0])
        .order('income_date', { ascending: true });

      // Create a combined trend with business profit
      const monthlyTrend = monthlyRecords?.reverse().map(record => {
        const businessRecord = businessRecords?.find(br => 
          br.month === record.month && br.year === record.year
        );
        
        // Calculate personal income for this specific month/year
        const monthPersonalIncome = monthlyPersonalIncome?.filter(income => {
          const incomeDate = new Date(income.income_date);
          return incomeDate.getMonth() + 1 === record.month && incomeDate.getFullYear() === record.year;
        }).reduce((sum, income) => sum + Number(income.amount), 0) || 0;

        return {
          month: `${record.year}-${record.month.toString().padStart(2, '0')}`,
          income: Number(record.total_personal_income) + monthPersonalIncome, // Business + Personal Income
          expenses: Number(record.total_personal_expenses),
          savings: Number(record.total_savings),
          businessProfit: businessRecord ? Number(businessRecord.net_profit) : 0
        };
      }) || [];

      // Calculate business profit in real-time (same logic as Business CRM)
      const businessResults = await Promise.allSettled([
        supabase.from('invoices').select('total_amount, status, created_at').eq('user_id', user?.id),
        supabase.from('financial_records').select('*').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear).maybeSingle(),
        supabase.from('subscription_payments').select('amount_usd, conversion_cost').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear).eq('status', 'paid'),
        supabase.from('contractor_payments').select('amount_pkr').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear).eq('status', 'paid'),
        supabase.from('car_installment_payments').select('amount').eq('user_id', user?.id).eq('month', currentMonth).eq('year', currentYear),
      ]);

      const invoices = businessResults[0].status === 'fulfilled' ? businessResults[0].value.data : null;
      const financialRecords = businessResults[1].status === 'fulfilled' ? businessResults[1].value.data : null;
      const paidSubscriptionPayments = businessResults[2].status === 'fulfilled' ? businessResults[2].value.data : null;
      const contractorPayments = businessResults[3].status === 'fulfilled' ? businessResults[3].value.data : null;
      const carInstallmentPayments = businessResults[4].status === 'fulfilled' ? businessResults[4].value.data : null;

      // Calculate revenue from paid invoices for current month
      const monthlyRevenuePKR = financialRecords?.total_revenue_pkr || 0;
      const monthlySalaryExpensesPKR = financialRecords?.total_salary_expenses || 0;
      
      // Calculate subscription costs from actual paid subscription payments
      const subscriptionCostsPKR = paidSubscriptionPayments?.reduce((sum, payment) => 
        sum + (Number(payment.amount_usd) * Number(payment.conversion_cost)), 0) || 0;
      
      // Calculate contractor expenses from contractor payments
      const monthlyContractorExpensesPKR = contractorPayments?.reduce((sum, payment) => sum + Number(payment.amount_pkr), 0) || 0;
      
      // Calculate car installment payments for current month
      const monthlyCarInstallments = carInstallmentPayments?.reduce((sum, payment) => sum + Number(payment.amount), 0) || 0;
      
      // Calculate net profit in real-time: Revenue (PKR) - Salary Expenses (PKR) - Subscription Costs (PKR) - Contractor Expenses (PKR)
      const businessNetProfit = monthlyRevenuePKR - monthlySalaryExpensesPKR - subscriptionCostsPKR - monthlyContractorExpensesPKR;
      // Stakeholder gets 10% commission on positive profit; you keep the rest
      const stakeholderCommission = businessNetProfit > 0 ? businessNetProfit * 0.10 : 0;
      const businessProfit = businessNetProfit - stakeholderCommission;
      
      // Calculate personal savings: Business Profit + Personal Income - Personal Expenses - Car Installments
      const totalPersonalIncome = currentMonthPersonalIncome;
      const personalSavings = businessProfit + totalPersonalIncome - currentMonthExpenseTotal - monthlyCarInstallments;

      // Net worth = personalSavings (which already includes businessProfit)
      const calculatedNetWorth = Math.max(0, personalSavings);

      setData({
        totalIncome: totalPersonalIncome, // Personal income (non-business)
        totalExpenses: currentMonthExpenseTotal, // Use real-time calculation from personal_expenses
        totalSavings: personalSavings, // Business Profit + Personal Income - Personal Expenses
        netWorth: calculatedNetWorth, // Calculated from savings + business assets
        businessProfit: businessProfit,
        savingsGoals: savingsGoals || [],
        recentExpenses: recentExpenses || [],
        expensesByCategory,
        monthlyTrend
      });
    } catch (err) {
      console.error('Error fetching personal dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, refetch: fetchPersonalDashboardData };
};