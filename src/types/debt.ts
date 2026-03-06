export interface DebtReceivable {
  id: string;
  user_id: string;
  debtor_name: string;
  debtor_email?: string;
  debtor_phone?: string;
  original_amount: number;
  remaining_amount: number;
  description?: string;
  due_date?: string;
  created_date: string;
  status: 'active' | 'paid' | 'overdue' | 'written_off';
  created_at: string;
  updated_at: string;
}

export interface DebtPayable {
  id: string;
  user_id: string;
  creditor_name: string;
  creditor_email?: string;
  creditor_phone?: string;
  original_amount: number;
  remaining_amount: number;
  description?: string;
  due_date?: string;
  created_date: string;
  status: 'active' | 'paid' | 'overdue' | 'settled';
  created_at: string;
  updated_at: string;
}

export interface DebtPayment {
  id: string;
  user_id: string;
  debt_receivable_id?: string;
  debt_payable_id?: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type DebtType = 'receivable' | 'payable';

export interface DebtFormData {
  name: string;
  email?: string;
  phone?: string;
  original_amount: number;
  description?: string;
  due_date?: string;
}