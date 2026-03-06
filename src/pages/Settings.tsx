import React, { useState, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { Settings as SettingsIcon, Bell, Lock, Database, Download, Upload, Loader2, Plus, X, Tag } from 'lucide-react';
import { usePersonalSettings } from '@/hooks/usePersonalSettings';

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { settings, loading: settingsLoading, setSettings, saveSettings: saveToCloud } = usePersonalSettings();

  const [newExpenseCategory, setNewExpenseCategory] = useState('');
  const [newIncomeCategory, setNewIncomeCategory] = useState('');

  // Password fields
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Export / Import loading
  const [exportLoading, setExportLoading] = useState(false);

  // Delete confirm dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleSaveNotifications = async () => {
    try {
      await saveToCloud(settings);
      toast({ title: 'Success', description: 'Notification preferences updated successfully' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save notification preferences', variant: 'destructive' });
    }
  };

  const handleSaveCurrency = async () => {
    try {
      await saveToCloud(settings);
      toast({ title: 'Success', description: 'Currency & budget settings updated successfully' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save currency settings', variant: 'destructive' });
    }
  };

  const handleAddExpenseCategory = async () => {
    const trimmed = newExpenseCategory.trim();
    if (!trimmed) return;
    if (settings.customExpenseCategories.includes(trimmed)) {
      toast({ title: 'Duplicate', description: 'This category already exists', variant: 'destructive' });
      return;
    }
    const updated = { ...settings, customExpenseCategories: [...settings.customExpenseCategories, trimmed] };
    setSettings(updated);
    setNewExpenseCategory('');
    try {
      await saveToCloud(updated);
      toast({ title: 'Success', description: `Expense category "${trimmed}" added` });
    } catch {
      toast({ title: 'Error', description: 'Failed to save category', variant: 'destructive' });
    }
  };

  const handleRemoveExpenseCategory = async (cat: string) => {
    const updated = { ...settings, customExpenseCategories: settings.customExpenseCategories.filter(c => c !== cat) };
    setSettings(updated);
    try {
      await saveToCloud(updated);
      toast({ title: 'Removed', description: `Expense category "${cat}" removed` });
    } catch {
      toast({ title: 'Error', description: 'Failed to remove category', variant: 'destructive' });
    }
  };

  const handleAddIncomeCategory = async () => {
    const trimmed = newIncomeCategory.trim();
    if (!trimmed) return;
    if (settings.customIncomeCategories.includes(trimmed)) {
      toast({ title: 'Duplicate', description: 'This category already exists', variant: 'destructive' });
      return;
    }
    const updated = { ...settings, customIncomeCategories: [...settings.customIncomeCategories, trimmed] };
    setSettings(updated);
    setNewIncomeCategory('');
    try {
      await saveToCloud(updated);
      toast({ title: 'Success', description: `Income category "${trimmed}" added` });
    } catch {
      toast({ title: 'Error', description: 'Failed to save category', variant: 'destructive' });
    }
  };

  const handleRemoveIncomeCategory = async (cat: string) => {
    const updated = { ...settings, customIncomeCategories: settings.customIncomeCategories.filter(c => c !== cat) };
    setSettings(updated);
    try {
      await saveToCloud(updated);
      toast({ title: 'Removed', description: `Income category "${cat}" removed` });
    } catch {
      toast({ title: 'Error', description: 'Failed to remove category', variant: 'destructive' });
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword) {
      toast({ title: 'Error', description: 'New password is required', variant: 'destructive' });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: 'Error', description: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    setPasswordLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast({ title: 'Success', description: 'Password updated successfully' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to update password', variant: 'destructive' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleExportData = async () => {
    setExportLoading(true);
    try {
      const tables = [
        'personal_expenses',
        'personal_income',
        'personal_savings_goals',
        'personal_financial_records',
        'debts_receivable',
        'debts_payable',
        'debt_payments',
        'car_installments',
        'car_installment_payments',
      ] as const;

      const exportData: Record<string, any[]> = {};

      for (const table of tables) {
        const { data, error } = await supabase.from(table).select('*').eq('user_id', user?.id);
        if (error) throw new Error(`Failed to fetch ${table}: ${error.message}`);
        exportData[table] = data ?? [];
      }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dp-personal-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: 'Export Complete', description: 'Your data has been downloaded as JSON' });
    } catch (err: any) {
      toast({ title: 'Export Failed', description: err.message || 'Failed to export data', variant: 'destructive' });
    } finally {
      setExportLoading(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          throw new Error('Invalid format: expected a JSON object');
        }

        const counts = Object.entries(parsed)
          .filter(([, v]) => Array.isArray(v))
          .map(([key, value]) => `${key}: ${(value as any[]).length} records`)
          .join('\n');

        toast({
          title: 'Import Preview',
          description: counts || 'No recognizable tables found in file',
        });
      } catch (err: any) {
        toast({
          title: 'Invalid File',
          description: err.message || 'Could not parse the JSON file',
          variant: 'destructive',
        });
      }
    };
    reader.readAsText(file);

    // Reset the input so the same file can be selected again
    e.target.value = '';
  };

  const handleDeleteAllData = () => {
    setDeleteDialogOpen(false);
    toast({
      title: 'Contact Support',
      description: 'Contact support to delete all data',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <SettingsIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="page-title">Settings</h1>
            <p className="page-description">Manage your application preferences and configurations</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>Configure how you want to receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notifications">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive general updates via email</p>
                </div>
                <Switch
                  id="email-notifications"
                  checked={settings.emailNotifications}
                  onCheckedChange={(v) => setSettings({ ...settings, emailNotifications: v })}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="expense-reminders">Expense Reminders</Label>
                  <p className="text-sm text-muted-foreground">Get reminded to log daily expenses</p>
                </div>
                <Switch
                  id="expense-reminders"
                  checked={settings.expenseReminders}
                  onCheckedChange={(v) => setSettings({ ...settings, expenseReminders: v })}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="savings-alerts">Savings Alerts</Label>
                  <p className="text-sm text-muted-foreground">Get alerts about savings goal progress</p>
                </div>
                <Switch
                  id="savings-alerts"
                  checked={settings.savingsAlerts}
                  onCheckedChange={(v) => setSettings({ ...settings, savingsAlerts: v })}
                />
              </div>
              <Button onClick={handleSaveNotifications} className="w-full">
                Save Notification Preferences
              </Button>
            </CardContent>
          </Card>

          {/* Currency Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Currency Settings</CardTitle>
              <CardDescription>Configure your default currency</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="default-currency">Default Currency</Label>
                <Input
                  id="default-currency"
                  value={settings.defaultCurrency}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">Currency is fixed to PKR</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="monthly-budget">Monthly Budget (PKR)</Label>
                <p className="text-sm text-muted-foreground">Get a warning on the Expenses page when spending exceeds this amount</p>
                <Input
                  id="monthly-budget"
                  type="number"
                  min="1000"
                  step="1000"
                  value={settings.monthlyBudget}
                  onChange={(e) => setSettings({ ...settings, monthlyBudget: Math.max(0, parseInt(e.target.value) || 0) })}
                />
              </div>
              <Button onClick={handleSaveCurrency} className="w-full">
                Save Currency & Budget Settings
              </Button>
            </CardContent>
          </Card>

          {/* Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Security
              </CardTitle>
              <CardDescription>Manage your account security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <Button
                onClick={handleChangePassword}
                className="w-full"
                disabled={passwordLoading}
              >
                {passwordLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Update Password
              </Button>
            </CardContent>
          </Card>

          {/* Data Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Data Management
              </CardTitle>
              <CardDescription>Import, export, and manage your data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Export Data</Label>
                <p className="text-sm text-muted-foreground">Download a backup of all your finance data</p>
                <Button
                  onClick={handleExportData}
                  variant="outline"
                  className="w-full"
                  disabled={exportLoading}
                >
                  {exportLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Export All Data
                </Button>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>Import Data</Label>
                <p className="text-sm text-muted-foreground">Preview a backup file to verify its contents</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImportFile}
                />
                <Button onClick={handleImportClick} variant="outline" className="w-full">
                  <Upload className="h-4 w-4 mr-2" />
                  Preview Import File
                </Button>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label className="text-destructive">Danger Zone</Label>
                <p className="text-sm text-muted-foreground">Permanently delete all your data</p>
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  Delete All Data
                </Button>
              </div>
            </CardContent>
          </Card>
          {/* Custom Categories */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Custom Categories
              </CardTitle>
              <CardDescription>Add custom categories for expenses and income tracking</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Expense Categories */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Expense Categories</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="New expense category"
                      value={newExpenseCategory}
                      onChange={(e) => setNewExpenseCategory(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddExpenseCategory(); } }}
                    />
                    <Button size="sm" onClick={handleAddExpenseCategory} disabled={!newExpenseCategory.trim()}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {settings.customExpenseCategories.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No custom expense categories added yet</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {settings.customExpenseCategories.map((cat) => (
                        <span key={cat} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm">
                          {cat}
                          <button onClick={() => handleRemoveExpenseCategory(cat)} className="ml-1 hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Income Categories */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Income Categories</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="New income category"
                      value={newIncomeCategory}
                      onChange={(e) => setNewIncomeCategory(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddIncomeCategory(); } }}
                    />
                    <Button size="sm" onClick={handleAddIncomeCategory} disabled={!newIncomeCategory.trim()}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {settings.customIncomeCategories.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No custom income categories added yet</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {settings.customIncomeCategories.map((cat) => (
                        <span key={cat} className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-sm">
                          {cat}
                          <button onClick={() => handleRemoveIncomeCategory(cat)} className="ml-1 hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete All Data"
        description="Are you sure you want to delete all your data? This action cannot be undone."
        onConfirm={handleDeleteAllData}
        confirmText="Delete All Data"
        variant="destructive"
      />
    </DashboardLayout>
  );
};

export default Settings;
