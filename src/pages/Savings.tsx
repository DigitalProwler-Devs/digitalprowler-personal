import React, { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Plus, Target, CheckCircle, Clock, TrendingUp, PiggyBank, DollarSign, Pencil, Trash2, PartyPopper } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { useToast } from '@/hooks/use-toast';
import { PersonalSavingsGoal } from '@/types/personal';

const formatPKR = (amount: number) => `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

const Savings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [goals, setGoals] = useState<PersonalSavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isEditGoalOpen, setIsEditGoalOpen] = useState(false);
  const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<PersonalSavingsGoal | null>(null);
  const [addMoneyAmount, setAddMoneyAmount] = useState('');

  const [formData, setFormData] = useState({
    goal_name: '',
    target_amount: '',
    current_amount: '0',
    target_date: '',
  });

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('personal_savings_goals')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGoals((data || []) as PersonalSavingsGoal[]);
    } catch (err) {
      console.error('Error fetching savings goals:', err);
      toast({ title: 'Error', description: 'Failed to fetch savings goals', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const stats = useMemo(() => {
    const active = goals.filter((g) => g.status === 'active');
    const completed = goals.filter((g) => g.status === 'completed');
    const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
    const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount || 0), 0);
    const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
    const completionRate = goals.length > 0 ? (completed.length / goals.length) * 100 : 0;

    return {
      total: goals.length,
      active: active.length,
      completed: completed.length,
      overallProgress,
      totalTarget,
      totalSaved,
      completionRate,
    };
  }, [goals]);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase.from('personal_savings_goals').insert([
        {
          user_id: user.id,
          goal_name: formData.goal_name,
          target_amount: parseFloat(formData.target_amount),
          current_amount: parseFloat(formData.current_amount) || 0,
          target_date: formData.target_date || null,
          status: 'active',
        },
      ]);

      if (error) throw error;

      toast({ title: 'Success', description: 'Savings goal added successfully' });
      setIsAddGoalOpen(false);
      setFormData({ goal_name: '', target_amount: '', current_amount: '0', target_date: '' });
      fetchGoals();
    } catch (err) {
      console.error('Error adding savings goal:', err);
      toast({ title: 'Error', description: 'Failed to add savings goal', variant: 'destructive' });
    }
  };

  const handleAddMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;

    const amount = parseFloat(addMoneyAmount);
    if (amount <= 0) return;

    const newAmount = Number(selectedGoal.current_amount || 0) + amount;
    const isCompleted = newAmount >= Number(selectedGoal.target_amount);

    try {
      const { error } = await supabase
        .from('personal_savings_goals')
        .update({
          current_amount: newAmount,
          status: isCompleted ? 'completed' : 'active',
        })
        .eq('id', selectedGoal.id);

      if (error) throw error;

      if (isCompleted && Number(selectedGoal.current_amount || 0) < Number(selectedGoal.target_amount)) {
        toast({
          title: 'Goal Reached!',
          description: `Congratulations! You've reached your "${selectedGoal.goal_name}" savings goal!`,
        });
      } else {
        toast({
          title: 'Success',
          description: `Added ${formatPKR(amount)} to ${selectedGoal.goal_name}`,
        });
      }
      setIsAddMoneyOpen(false);
      setAddMoneyAmount('');
      setSelectedGoal(null);
      fetchGoals();
    } catch (err) {
      console.error('Error adding money:', err);
      toast({ title: 'Error', description: 'Failed to add money', variant: 'destructive' });
    }
  };

  const handleEditGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;

    try {
      const { error } = await supabase
        .from('personal_savings_goals')
        .update({
          goal_name: formData.goal_name,
          target_amount: parseFloat(formData.target_amount),
          current_amount: parseFloat(formData.current_amount) || 0,
          target_date: formData.target_date || null,
        })
        .eq('id', selectedGoal.id);

      if (error) throw error;

      toast({ title: 'Success', description: 'Savings goal updated successfully' });
      setIsEditGoalOpen(false);
      setSelectedGoal(null);
      setFormData({ goal_name: '', target_amount: '', current_amount: '0', target_date: '' });
      fetchGoals();
    } catch (err) {
      console.error('Error updating savings goal:', err);
      toast({ title: 'Error', description: 'Failed to update savings goal', variant: 'destructive' });
    }
  };

  const handleDeleteGoal = async () => {
    if (!deleteGoalId) return;

    try {
      const { error } = await supabase
        .from('personal_savings_goals')
        .delete()
        .eq('id', deleteGoalId);

      if (error) throw error;

      toast({ title: 'Success', description: 'Savings goal deleted' });
      setDeleteGoalId(null);
      fetchGoals();
    } catch (err) {
      console.error('Error deleting savings goal:', err);
      toast({ title: 'Error', description: 'Failed to delete savings goal', variant: 'destructive' });
    }
  };

  const openEditGoal = (goal: PersonalSavingsGoal) => {
    setSelectedGoal(goal);
    setFormData({
      goal_name: goal.goal_name,
      target_amount: String(goal.target_amount),
      current_amount: String(goal.current_amount || 0),
      target_date: goal.target_date || '',
    });
    setIsEditGoalOpen(true);
  };

  const openAddMoney = (goal: PersonalSavingsGoal) => {
    setSelectedGoal(goal);
    setAddMoneyAmount('');
    setIsAddMoneyOpen(true);
  };

  const getDaysRemaining = (targetDate?: string) => {
    if (!targetDate) return null;
    const diff = new Date(targetDate).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="page-title">Savings Tracker</h1>
            <p className="page-description">
              Track your savings goals and monitor progress
            </p>
          </div>
          <Button onClick={() => setIsAddGoalOpen(true)} size="sm" className="shrink-0">
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Add Goal</span>
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Goals</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Target className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{stats.total}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.active} active, {stats.completed} completed
              </p>
            </CardContent>
          </Card>

          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Target</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{formatPKR(stats.totalTarget)}</p>
            </CardContent>
          </Card>

          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Saved</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <PiggyBank className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{formatPKR(stats.totalSaved)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.overallProgress.toFixed(1)}% overall
              </p>
            </CardContent>
          </Card>

          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Completion</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{stats.completionRate.toFixed(0)}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Goals List */}
        {goals.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <PiggyBank className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-muted-foreground font-medium">No savings goals yet</p>
              <p className="text-sm text-muted-foreground mt-1">Click "Add Goal" to start tracking your savings.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {goals.map((goal) => {
              const progress =
                Number(goal.target_amount) > 0
                  ? Math.min(100, (Number(goal.current_amount || 0) / Number(goal.target_amount)) * 100)
                  : 0;
              const daysRemaining = getDaysRemaining(goal.target_date);

              return (
                <Card key={goal.id} className="stat-card">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">{goal.goal_name}</CardTitle>
                        {Number(goal.current_amount || 0) >= Number(goal.target_amount) && (
                          <PartyPopper className="h-5 w-5 text-amber-500" />
                        )}
                      </div>
                      {Number(goal.current_amount || 0) >= Number(goal.target_amount) ? (
                        <Badge className="bg-emerald-500 text-white hover:bg-emerald-500">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Completed!
                        </Badge>
                      ) : (
                        <Badge
                          variant={goal.status === 'completed' ? 'default' : 'secondary'}
                          className={
                            goal.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'
                              : ''
                          }
                        >
                          {goal.status === 'completed' ? (
                            <>
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Completed
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3 mr-1" />
                              Active
                            </>
                          )}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {formatPKR(Number(goal.current_amount || 0))}
                      </span>
                      <span className="font-medium">{formatPKR(Number(goal.target_amount))}</span>
                    </div>
                    <Progress value={progress} className="h-3" />
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{progress.toFixed(1)}%</span>
                      {daysRemaining !== null && (
                        <span
                          className={`text-sm ${
                            daysRemaining < 0 ? 'text-destructive' : 'text-muted-foreground'
                          }`}
                        >
                          {daysRemaining < 0
                            ? `${Math.abs(daysRemaining)} days overdue`
                            : `${daysRemaining} days remaining`}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {goal.status === 'active' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openAddMoney(goal)}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add Money
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditGoal(goal)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteGoalId(goal.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Add Goal Dialog */}
        <Dialog open={isAddGoalOpen} onOpenChange={setIsAddGoalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add Savings Goal</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddGoal} className="space-y-4">
              <div className="space-y-2">
                <Label>Goal Name <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.goal_name}
                  onChange={(e) => setFormData({ ...formData, goal_name: e.target.value })}
                  placeholder="e.g., Emergency Fund"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Target Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={formData.target_amount}
                  onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                  placeholder="0"
                  required
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label>Starting Amount (PKR)</Label>
                <Input
                  type="number"
                  value={formData.current_amount}
                  onChange={(e) => setFormData({ ...formData, current_amount: e.target.value })}
                  placeholder="0"
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Target Date (Optional)</Label>
                <Input
                  type="date"
                  value={formData.target_date}
                  onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAddGoalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!formData.goal_name || !formData.target_amount}>
                  Add Goal
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Goal Dialog */}
        <Dialog open={isEditGoalOpen} onOpenChange={setIsEditGoalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Edit Savings Goal</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditGoal} className="space-y-4">
              <div className="space-y-2">
                <Label>Goal Name <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.goal_name}
                  onChange={(e) => setFormData({ ...formData, goal_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Target Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={formData.target_amount}
                  onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                  required
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label>Current Amount (PKR)</Label>
                <Input
                  type="number"
                  value={formData.current_amount}
                  onChange={(e) => setFormData({ ...formData, current_amount: e.target.value })}
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Target Date (Optional)</Label>
                <Input
                  type="date"
                  value={formData.target_date}
                  onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditGoalOpen(false)}>Cancel</Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteGoalId} onOpenChange={() => setDeleteGoalId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Savings Goal</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this savings goal? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteGoal} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Add Money Dialog */}
        <Dialog open={isAddMoneyOpen} onOpenChange={setIsAddMoneyOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Add Money to {selectedGoal?.goal_name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddMoney} className="space-y-4">
              {selectedGoal && (
                <div className="text-sm text-muted-foreground">
                  Current: {formatPKR(Number(selectedGoal.current_amount || 0))} /{' '}
                  {formatPKR(Number(selectedGoal.target_amount))}
                </div>
              )}
              <div className="space-y-2">
                <Label>Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={addMoneyAmount}
                  onChange={(e) => setAddMoneyAmount(e.target.value)}
                  placeholder="0"
                  required
                  min="1"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAddMoneyOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!addMoneyAmount || parseFloat(addMoneyAmount) <= 0}>
                  Add Money
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Savings;
