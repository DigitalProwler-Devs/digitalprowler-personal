import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DebtReceivable, DebtPayable, DebtPayment } from '@/types/debt';
import { useToast } from '@/hooks/use-toast';

export const useDebts = () => {
  const [receivableDebts, setReceivableDebts] = useState<DebtReceivable[]>([]);
  const [payableDebts, setPayableDebts] = useState<DebtPayable[]>([]);
  const [debtPayments, setDebtPayments] = useState<DebtPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchDebts = async () => {
    try {
      setLoading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Fetch receivable debts
      const { data: receivableData, error: receivableError } = await supabase
        .from('debts_receivable')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (receivableError) throw receivableError;

      // Fetch payable debts
      const { data: payableData, error: payableError } = await supabase
        .from('debts_payable')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (payableError) throw payableError;

      // Fetch debt payments
      const { data: paymentsData, error: paymentsError } = await supabase
        .from('debt_payments')
        .select('*')
        .eq('user_id', user.id)
        .order('payment_date', { ascending: false });

      if (paymentsError) throw paymentsError;

      // Auto-update overdue status for active debts with past due dates
      const now = new Date();
      const markOverdue = (debts: any[]) =>
        debts.map(d => {
          if (d.status === 'active' && d.remaining_amount > 0 && d.due_date && new Date(d.due_date) < now) {
            return { ...d, status: 'overdue' };
          }
          return d;
        });

      const updatedReceivable = markOverdue(receivableData || []);
      const updatedPayable = markOverdue(payableData || []);

      // Persist overdue status to DB for any debts that changed
      const overdueReceivableIds = updatedReceivable.filter((d, i) => d.status === 'overdue' && receivableData?.[i]?.status === 'active').map(d => d.id);
      const overduePayableIds = updatedPayable.filter((d, i) => d.status === 'overdue' && payableData?.[i]?.status === 'active').map(d => d.id);

      if (overdueReceivableIds.length > 0) {
        await supabase.from('debts_receivable').update({ status: 'overdue' }).in('id', overdueReceivableIds);
      }
      if (overduePayableIds.length > 0) {
        await supabase.from('debts_payable').update({ status: 'overdue' }).in('id', overduePayableIds);
      }

      setReceivableDebts(updatedReceivable as DebtReceivable[]);
      setPayableDebts(updatedPayable as DebtPayable[]);
      setDebtPayments(paymentsData || []);
    } catch (error) {
      console.error('Error fetching debts:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch debt data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addReceivableDebt = async (debtData: Omit<DebtReceivable, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No authenticated user');

      const { data, error } = await supabase
        .from('debts_receivable')
        .insert([
          {
            ...debtData,
            user_id: user.id,
          }
        ])
        .select()
        .single();

      if (error) throw error;

      setReceivableDebts(prev => [data as DebtReceivable, ...prev]);
      
      toast({
        title: 'Success',
        description: 'Receivable debt added successfully',
      });

      return data;
    } catch (error) {
      console.error('Error adding receivable debt:', error);
      toast({
        title: 'Error',
        description: 'Failed to add receivable debt',
        variant: 'destructive',
      });
    }
  };

  const addPayableDebt = async (debtData: Omit<DebtPayable, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No authenticated user');

      const { data, error } = await supabase
        .from('debts_payable')
        .insert([
          {
            ...debtData,
            user_id: user.id,
          }
        ])
        .select()
        .single();

      if (error) throw error;

      setPayableDebts(prev => [data as DebtPayable, ...prev]);
      
      toast({
        title: 'Success',
        description: 'Payable debt added successfully',
      });

      return data;
    } catch (error) {
      console.error('Error adding payable debt:', error);
      toast({
        title: 'Error',
        description: 'Failed to add payable debt',
        variant: 'destructive',
      });
    }
  };

  const addDebtPayment = async (paymentData: Omit<DebtPayment, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No authenticated user');

      const { data, error } = await supabase
        .from('debt_payments')
        .insert([
          {
            ...paymentData,
            user_id: user.id,
          }
        ])
        .select()
        .single();

      if (error) throw error;

      setDebtPayments(prev => [data, ...prev]);

      // Update remaining amount for the corresponding debt
      if (paymentData.debt_receivable_id) {
        const debt = receivableDebts.find(d => d.id === paymentData.debt_receivable_id);
        if (debt) {
          const newRemainingAmount = Math.max(0, debt.remaining_amount - paymentData.amount);
          const newStatus = newRemainingAmount === 0 ? 'paid' : debt.status;

          await supabase
            .from('debts_receivable')
            .update({ 
              remaining_amount: newRemainingAmount,
              status: newStatus 
            })
            .eq('id', paymentData.debt_receivable_id);

          setReceivableDebts(prev =>
            prev.map(d =>
              d.id === paymentData.debt_receivable_id
                ? { ...d, remaining_amount: newRemainingAmount, status: newStatus }
                : d
            )
          );
        }
      } else if (paymentData.debt_payable_id) {
        const debt = payableDebts.find(d => d.id === paymentData.debt_payable_id);
        if (debt) {
          const newRemainingAmount = Math.max(0, debt.remaining_amount - paymentData.amount);
          const newStatus = newRemainingAmount === 0 ? 'paid' : debt.status;

          await supabase
            .from('debts_payable')
            .update({ 
              remaining_amount: newRemainingAmount,
              status: newStatus 
            })
            .eq('id', paymentData.debt_payable_id);

          setPayableDebts(prev =>
            prev.map(d =>
              d.id === paymentData.debt_payable_id
                ? { ...d, remaining_amount: newRemainingAmount, status: newStatus }
                : d
            )
          );
        }
      }

      toast({
        title: 'Success',
        description: 'Payment recorded successfully',
      });

      return data;
    } catch (error) {
      console.error('Error adding debt payment:', error);
      toast({
        title: 'Error',
        description: 'Failed to record payment',
        variant: 'destructive',
      });
    }
  };

  // Increase an existing receivable debt by adding more amount
  const addMoreToReceivableDebt = async (debtId: string, additionalAmount: number) => {
    try {
      if (additionalAmount <= 0) throw new Error('Amount must be greater than zero');

      const existing = receivableDebts.find(d => d.id === debtId);
      if (!existing) throw new Error('Debt not found');

      const newOriginal = Number(existing.original_amount) + Number(additionalAmount);
      const newRemaining = Number(existing.remaining_amount) + Number(additionalAmount);

      // Determine new status (overdue if due_date passed and remaining > 0)
      let newStatus = existing.status;
      if (newRemaining > 0) {
        const isOverdue = existing.due_date ? new Date(existing.due_date) < new Date() : false;
        newStatus = isOverdue ? 'overdue' : 'active';
      }

      const { error } = await supabase
        .from('debts_receivable')
        .update({ original_amount: newOriginal, remaining_amount: newRemaining, status: newStatus })
        .eq('id', debtId);

      if (error) throw error;

      setReceivableDebts(prev => prev.map(d => d.id === debtId ? { ...d, original_amount: newOriginal, remaining_amount: newRemaining, status: newStatus } : d));

      toast({
        title: 'Success',
        description: 'Debt increased successfully',
      });
    } catch (error) {
      console.error('Error increasing receivable debt:', error);
      toast({
        title: 'Error',
        description: 'Failed to increase debt',
        variant: 'destructive',
      });
    }
  };

  const updateReceivableDebt = async (id: string, updates: Partial<DebtReceivable>) => {
    try {
      const { error } = await supabase
        .from('debts_receivable')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setReceivableDebts(prev => prev.map(d => d.id === id ? { ...d, ...updates } as DebtReceivable : d));

      toast({
        title: 'Success',
        description: 'Receivable debt updated successfully',
      });
    } catch (error) {
      console.error('Error updating receivable debt:', error);
      toast({
        title: 'Error',
        description: 'Failed to update receivable debt',
        variant: 'destructive',
      });
    }
  };

  const updatePayableDebt = async (id: string, updates: Partial<DebtPayable>) => {
    try {
      const { error } = await supabase
        .from('debts_payable')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setPayableDebts(prev => prev.map(d => d.id === id ? { ...d, ...updates } as DebtPayable : d));

      toast({
        title: 'Success',
        description: 'Payable debt updated successfully',
      });
    } catch (error) {
      console.error('Error updating payable debt:', error);
      toast({
        title: 'Error',
        description: 'Failed to update payable debt',
        variant: 'destructive',
      });
    }
  };

  // Increase an existing payable debt by adding more amount
  const addMoreToPayableDebt = async (debtId: string, additionalAmount: number) => {
    try {
      if (additionalAmount <= 0) throw new Error('Amount must be greater than zero');

      const existing = payableDebts.find(d => d.id === debtId);
      if (!existing) throw new Error('Debt not found');

      const newOriginal = Number(existing.original_amount) + Number(additionalAmount);
      const newRemaining = Number(existing.remaining_amount) + Number(additionalAmount);

      // Determine new status (overdue if due_date passed and remaining > 0)
      let newStatus = existing.status;
      if (newRemaining > 0) {
        const isOverdue = existing.due_date ? new Date(existing.due_date) < new Date() : false;
        newStatus = isOverdue ? 'overdue' : 'active';
      }

      const { error } = await supabase
        .from('debts_payable')
        .update({ original_amount: newOriginal, remaining_amount: newRemaining, status: newStatus })
        .eq('id', debtId);

      if (error) throw error;

      setPayableDebts(prev => prev.map(d => d.id === debtId ? { ...d, original_amount: newOriginal, remaining_amount: newRemaining, status: newStatus } : d));

      toast({
        title: 'Success',
        description: 'Debt increased successfully',
      });
    } catch (error) {
      console.error('Error increasing payable debt:', error);
      toast({
        title: 'Error',
        description: 'Failed to increase debt',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    fetchDebts();
  }, []);

  return {
    receivableDebts,
    payableDebts,
    debtPayments,
    loading,
    refetch: fetchDebts,
    addReceivableDebt,
    addPayableDebt,
    addDebtPayment,
    addMoreToReceivableDebt,
    updateReceivableDebt,
    updatePayableDebt,
    addMoreToPayableDebt,
  };
};