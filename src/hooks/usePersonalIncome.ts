import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PersonalIncome } from '@/types/personal';
import { useToast } from '@/hooks/use-toast';

export const usePersonalIncome = () => {
  const [incomes, setIncomes] = useState<PersonalIncome[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchIncomes = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('personal_income')
        .select('*')
        .eq('user_id', user.id)
        .order('income_date', { ascending: false });

      if (error) throw error;
      setIncomes(data || []);
    } catch (error) {
      console.error('Error fetching personal income:', error);
      toast({
        title: "Error",
        description: "Failed to fetch personal income records",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addIncome = async (income: Omit<PersonalIncome, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('personal_income')
        .insert([{ ...income, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;

      setIncomes(prev => [data, ...prev]);
      toast({
        title: "Success",
        description: "Personal income added successfully",
      });
      return data;
    } catch (error) {
      console.error('Error adding personal income:', error);
      toast({
        title: "Error",
        description: "Failed to add personal income",
        variant: "destructive",
      });
      throw error;
    }
  };

  const updateIncome = async (id: string, updates: Partial<PersonalIncome>) => {
    try {
      const { data, error } = await supabase
        .from('personal_income')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setIncomes(prev => prev.map(income => 
        income.id === id ? { ...income, ...data } : income
      ));
      
      toast({
        title: "Success",
        description: "Personal income updated successfully",
      });
      return data;
    } catch (error) {
      console.error('Error updating personal income:', error);
      toast({
        title: "Error",
        description: "Failed to update personal income",
        variant: "destructive",
      });
      throw error;
    }
  };

  const deleteIncome = async (id: string) => {
    try {
      const { error } = await supabase
        .from('personal_income')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setIncomes(prev => prev.filter(income => income.id !== id));
      toast({
        title: "Success",
        description: "Personal income deleted successfully",
      });
    } catch (error) {
      console.error('Error deleting personal income:', error);
      toast({
        title: "Error",
        description: "Failed to delete personal income",
        variant: "destructive",
      });
      throw error;
    }
  };

  useEffect(() => {
    fetchIncomes();
  }, []);

  return {
    incomes,
    loading,
    addIncome,
    updateIncome,
    deleteIncome,
    refetch: fetchIncomes,
  };
};