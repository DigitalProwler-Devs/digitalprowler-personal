import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';

export interface PersonalSettings {
  emailNotifications: boolean;
  expenseReminders: boolean;
  savingsAlerts: boolean;
  defaultCurrency: string;
  monthlyBudget: number;
  customExpenseCategories: string[];
  customIncomeCategories: string[];
}

const DEFAULT_SETTINGS: PersonalSettings = {
  emailNotifications: true,
  expenseReminders: true,
  savingsAlerts: false,
  defaultCurrency: 'PKR',
  monthlyBudget: 50000,
  customExpenseCategories: [],
  customIncomeCategories: [],
};

export function usePersonalSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<PersonalSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await (supabase as any)
        .from('user_settings')
        .select('settings')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data?.settings?.personal) {
        setSettings({ ...DEFAULT_SETTINGS, ...data.settings.personal });
      }
    } catch (err) {
      console.error('Failed to load personal settings:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const saveSettings = useCallback(async (newSettings: PersonalSettings) => {
    if (!user?.id) return;
    setSettings(newSettings);
    try {
      // Fetch existing row to preserve all columns
      const { data: existing } = await (supabase as any)
        .from('user_settings')
        .select('settings, gmail_settings')
        .eq('user_id', user.id)
        .maybeSingle();

      const existingSettings = existing?.settings || {};
      const merged = { ...existingSettings, personal: newSettings };

      const { error } = await (supabase as any)
        .from('user_settings')
        .upsert(
          {
            user_id: user.id,
            settings: merged,
            gmail_settings: existing?.gmail_settings || {},
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      if (error) throw error;
    } catch (err) {
      console.error('Failed to save personal settings:', err);
      throw err;
    }
  }, [user?.id]);

  return { settings, loading, setSettings, saveSettings, refetch: fetchSettings };
}

// Standalone function to fetch personal settings (for use in Income/Expenses pages)
export async function fetchPersonalSettings(): Promise<PersonalSettings> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) return DEFAULT_SETTINGS;

    const { data, error } = await (supabase as any)
      .from('user_settings')
      .select('settings')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) throw error;
    if (data?.settings?.personal) {
      return { ...DEFAULT_SETTINGS, ...data.settings.personal };
    }
  } catch (err) {
    console.error('Failed to fetch personal settings:', err);
  }
  return DEFAULT_SETTINGS;
}
