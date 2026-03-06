import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';

export interface CarInstallment {
  id: string;
  user_id: string;
  car_name: string;
  total_car_price: number;
  down_payment: number;
  remaining_amount: number;
  monthly_installment: number;
  installment_date: string;
  installments_paid: number;
  total_installments: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CarInstallmentPayment {
  id: string;
  user_id: string;
  car_installment_id: string;
  amount: number;
  payment_date: string;
  month: number;
  year: number;
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export const useCarInstallments = () => {
  const { user } = useAuth();
  const [installments, setInstallments] = useState<CarInstallment[]>([]);
  const [payments, setPayments] = useState<CarInstallmentPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch car installments
      const { data: installmentsData, error: installmentsError } = await supabase
        .from('car_installments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (installmentsError) throw installmentsError;

      // Fetch car installment payments
      const { data: paymentsData, error: paymentsError } = await supabase
        .from('car_installment_payments')
        .select('*')
        .eq('user_id', user.id)
        .order('payment_date', { ascending: false });

      if (paymentsError) throw paymentsError;

      setInstallments(installmentsData || []);
      setPayments(paymentsData || []);
    } catch (err) {
      console.error('Error fetching car installments:', err);
      setError('Failed to load car installments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  return {
    installments,
    payments,
    loading,
    error,
    refetch: fetchData,
  };
};