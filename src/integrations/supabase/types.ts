export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      car_installment_payments: {
        Row: {
          amount: number
          car_installment_id: string
          created_at: string
          id: string
          month: number
          notes: string | null
          payment_date: string
          payment_method: string | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          amount: number
          car_installment_id: string
          created_at?: string
          id?: string
          month: number
          notes?: string | null
          payment_date: string
          payment_method?: string | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          amount?: number
          car_installment_id?: string
          created_at?: string
          id?: string
          month?: number
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      car_installments: {
        Row: {
          car_name: string
          created_at: string
          down_payment: number
          id: string
          installment_date: string
          installments_paid: number
          monthly_installment: number
          remaining_amount: number
          status: string
          total_car_price: number
          total_installments: number
          updated_at: string
          user_id: string
        }
        Insert: {
          car_name: string
          created_at?: string
          down_payment?: number
          id?: string
          installment_date: string
          installments_paid?: number
          monthly_installment: number
          remaining_amount: number
          status?: string
          total_car_price: number
          total_installments: number
          updated_at?: string
          user_id: string
        }
        Update: {
          car_name?: string
          created_at?: string
          down_payment?: number
          id?: string
          installment_date?: string
          installments_paid?: number
          monthly_installment?: number
          remaining_amount?: number
          status?: string
          total_car_price?: number
          total_installments?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          company_name: string
          contact_person: string
          country: string | null
          created_at: string
          email: string
          id: string
          industry: string | null
          payment_terms: number | null
          phone: string | null
          service: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_name: string
          contact_person: string
          country?: string | null
          created_at?: string
          email: string
          id?: string
          industry?: string | null
          payment_terms?: number | null
          phone?: string | null
          service?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_name?: string
          contact_person?: string
          country?: string | null
          created_at?: string
          email?: string
          id?: string
          industry?: string | null
          payment_terms?: number | null
          phone?: string | null
          service?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contractor_payments: {
        Row: {
          amount_pkr: number
          contractor_id: string
          created_at: string
          id: string
          month: number
          payment_date: string
          payment_description: string | null
          status: string | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          amount_pkr: number
          contractor_id: string
          created_at?: string
          id?: string
          month: number
          payment_date: string
          payment_description?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          amount_pkr?: number
          contractor_id?: string
          created_at?: string
          id?: string
          month?: number
          payment_date?: string
          payment_description?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      contractors: {
        Row: {
          contract_rate_pkr: number | null
          contractor_id: string
          created_at: string
          email: string
          expected_total_payment_pkr: number | null
          full_name: string
          id: string
          phone: string | null
          specialization: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          contract_rate_pkr?: number | null
          contractor_id: string
          created_at?: string
          email: string
          expected_total_payment_pkr?: number | null
          full_name: string
          id?: string
          phone?: string | null
          specialization?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          contract_rate_pkr?: number | null
          contractor_id?: string
          created_at?: string
          email?: string
          expected_total_payment_pkr?: number | null
          full_name?: string
          id?: string
          phone?: string | null
          specialization?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debt_payments: {
        Row: {
          amount: number
          created_at: string
          debt_payable_id: string | null
          debt_receivable_id: string | null
          id: string
          notes: string | null
          payment_date: string
          payment_method: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          debt_payable_id?: string | null
          debt_receivable_id?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          debt_payable_id?: string | null
          debt_receivable_id?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debts_payable: {
        Row: {
          created_at: string
          created_date: string
          creditor_email: string | null
          creditor_name: string
          creditor_phone: string | null
          description: string | null
          due_date: string | null
          id: string
          original_amount: number
          remaining_amount: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_date?: string
          creditor_email?: string | null
          creditor_name: string
          creditor_phone?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          original_amount: number
          remaining_amount: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_date?: string
          creditor_email?: string | null
          creditor_name?: string
          creditor_phone?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          original_amount?: number
          remaining_amount?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debts_receivable: {
        Row: {
          created_at: string
          created_date: string
          debtor_email: string | null
          debtor_name: string
          debtor_phone: string | null
          description: string | null
          due_date: string | null
          id: string
          original_amount: number
          remaining_amount: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_date?: string
          debtor_email?: string | null
          debtor_name: string
          debtor_phone?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          original_amount: number
          remaining_amount: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_date?: string
          debtor_email?: string | null
          debtor_name?: string
          debtor_phone?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          original_amount?: number
          remaining_amount?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      employees: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          employee_id: string
          full_name: string
          id: string
          job_role: string
          joining_date: string
          phone: string | null
          salary_amount: number
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          employee_id: string
          full_name: string
          id?: string
          job_role: string
          joining_date: string
          phone?: string | null
          salary_amount: number
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          employee_id?: string
          full_name?: string
          id?: string
          job_role?: string
          joining_date?: string
          phone?: string | null
          salary_amount?: number
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      financial_records: {
        Row: {
          created_at: string
          exchange_rate: number | null
          id: string
          month: number
          net_profit: number | null
          total_contractor_expenses: number | null
          total_revenue_pkr: number | null
          total_revenue_usd: number | null
          total_salary_expenses: number | null
          total_subscription_costs: number | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          exchange_rate?: number | null
          id?: string
          month: number
          net_profit?: number | null
          total_contractor_expenses?: number | null
          total_revenue_pkr?: number | null
          total_revenue_usd?: number | null
          total_salary_expenses?: number | null
          total_subscription_costs?: number | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          exchange_rate?: number | null
          id?: string
          month?: number
          net_profit?: number | null
          total_contractor_expenses?: number | null
          total_revenue_pkr?: number | null
          total_revenue_usd?: number | null
          total_salary_expenses?: number | null
          total_subscription_costs?: number | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      invoice_items: {
        Row: {
          created_at: string
          id: string
          invoice_id: string
          quantity: number
          rate: number
          service_description: string
          subtotal: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          invoice_id: string
          quantity?: number
          rate: number
          service_description: string
          subtotal: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          invoice_id?: string
          quantity?: number
          rate?: number
          service_description?: string
          subtotal?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          client_id: string
          created_at: string
          currency: string | null
          due_date: string
          id: string
          invoice_number: string
          status: string | null
          subtotal: number
          tax_amount: number
          tax_percentage: number | null
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          currency?: string | null
          due_date: string
          id?: string
          invoice_number: string
          status?: string | null
          subtotal: number
          tax_amount?: number
          tax_percentage?: number | null
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          currency?: string | null
          due_date?: string
          id?: string
          invoice_number?: string
          status?: string | null
          subtotal?: number
          tax_amount?: number
          tax_percentage?: number | null
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_budgets: {
        Row: {
          category: string
          created_at: string
          id: string
          month: number
          monthly_limit: number
          spent_amount: number | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          month: number
          monthly_limit: number
          spent_amount?: number | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          month?: number
          monthly_limit?: number
          spent_amount?: number | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      personal_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string | null
          expense_date: string
          id: string
          payment_method: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          category: string
          created_at?: string
          description?: string | null
          expense_date: string
          id?: string
          payment_method?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal_financial_records: {
        Row: {
          business_net_profit: number | null
          created_at: string
          id: string
          month: number
          personal_net_worth: number | null
          total_personal_expenses: number | null
          total_personal_income: number | null
          total_savings: number | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          business_net_profit?: number | null
          created_at?: string
          id?: string
          month: number
          personal_net_worth?: number | null
          total_personal_expenses?: number | null
          total_personal_income?: number | null
          total_savings?: number | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          business_net_profit?: number | null
          created_at?: string
          id?: string
          month?: number
          personal_net_worth?: number | null
          total_personal_expenses?: number | null
          total_personal_income?: number | null
          total_savings?: number | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      personal_income: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          description: string | null
          id: string
          income_date: string
          source: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          income_date: string
          source: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          income_date?: string
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal_savings_goals: {
        Row: {
          created_at: string
          current_amount: number | null
          goal_name: string
          id: string
          status: string | null
          target_amount: number
          target_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_amount?: number | null
          goal_name: string
          id?: string
          status?: string | null
          target_amount: number
          target_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_amount?: number | null
          goal_name?: string
          id?: string
          status?: string | null
          target_amount?: number
          target_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          company_role: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          company_role?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          company_role?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      salary_payments: {
        Row: {
          amount: number
          created_at: string
          employee_id: string
          id: string
          month: number
          payment_date: string | null
          status: string | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          amount: number
          created_at?: string
          employee_id: string
          id?: string
          month: number
          payment_date?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          amount?: number
          created_at?: string
          employee_id?: string
          id?: string
          month?: number
          payment_date?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "salary_payments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          amount_usd: number
          conversion_cost: number
          created_at: string
          id: string
          month: number
          payment_date: string | null
          status: string
          subscription_id: string
          total_cost_usd: number
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          amount_usd: number
          conversion_cost?: number
          created_at?: string
          id?: string
          month: number
          payment_date?: string | null
          status?: string
          subscription_id: string
          total_cost_usd: number
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          amount_usd?: number
          conversion_cost?: number
          created_at?: string
          id?: string
          month?: number
          payment_date?: string | null
          status?: string
          subscription_id?: string
          total_cost_usd?: number
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_cycle: string | null
          cost_amount: number
          created_at: string
          id: string
          next_billing_date: string
          service_name: string
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          billing_cycle?: string | null
          cost_amount: number
          created_at?: string
          id?: string
          next_billing_date: string
          service_name: string
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_cycle?: string | null
          cost_amount?: number
          created_at?: string
          id?: string
          next_billing_date?: string
          service_name?: string
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_contractor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_employee_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_invoice_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
