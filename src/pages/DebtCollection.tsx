import { useState, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, DollarSign, TrendingUp, TrendingDown, Users, CreditCard, History, ArrowUpCircle, Edit as EditIcon, AlertTriangle } from 'lucide-react';
import { useDebts } from '@/hooks/useDebts';
import { DebtReceivable, DebtPayable, DebtType } from '@/types/debt';

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'JazzCash', 'EasyPaisa', 'Other'];

const formatPKR = (amount: number) => `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

const statusColors: Record<string, string> = {
  active: 'bg-blue-100 text-blue-700',
  paid: 'bg-emerald-100 text-emerald-700',
  overdue: 'bg-red-100 text-red-700',
  written_off: 'bg-gray-100 text-gray-700',
  settled: 'bg-emerald-100 text-emerald-700',
};

const DebtCollection = () => {
  const {
    receivableDebts,
    payableDebts,
    debtPayments,
    loading,
    addReceivableDebt,
    addPayableDebt,
    addDebtPayment,
    addMoreToReceivableDebt,
    updateReceivableDebt,
    updatePayableDebt,
    addMoreToPayableDebt,
  } = useDebts();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isIncreaseOpen, setIsIncreaseOpen] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState<DebtReceivable | DebtPayable | null>(null);
  const [selectedDebtType, setSelectedDebtType] = useState<DebtType>('receivable');
  const [formLoading, setFormLoading] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtReceivable | DebtPayable | null>(null);
  const [editDebtType, setEditDebtType] = useState<'receivable' | 'payable'>('receivable');

  // Form states
  const [debtForm, setDebtForm] = useState({
    type: 'receivable' as DebtType,
    name: '',
    email: '',
    phone: '',
    original_amount: '',
    description: '',
    due_date: '',
  });
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'Cash',
    notes: '',
  });
  const [increaseAmount, setIncreaseAmount] = useState('');

  // Summary
  const totalReceivable = receivableDebts.reduce((s, d) => s + Number(d.remaining_amount), 0);
  const totalPayable = payableDebts.reduce((s, d) => s + Number(d.remaining_amount), 0);
  const netPosition = totalReceivable - totalPayable;
  const totalDebtors = receivableDebts.filter((d) => Number(d.remaining_amount) > 0).length;
  const totalCreditors = payableDebts.filter((d) => Number(d.remaining_amount) > 0).length;

  // Aging Report
  const agingData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const buckets = [
      { label: '0-30 days', min: 0, max: 30, color: 'bg-emerald-100 text-emerald-700', items: [] as { name: string; amount: number; daysOverdue: number; type: 'receivable' | 'payable' }[] },
      { label: '31-60 days', min: 31, max: 60, color: 'bg-yellow-100 text-yellow-700', items: [] as { name: string; amount: number; daysOverdue: number; type: 'receivable' | 'payable' }[] },
      { label: '61-90 days', min: 61, max: 90, color: 'bg-orange-100 text-orange-700', items: [] as { name: string; amount: number; daysOverdue: number; type: 'receivable' | 'payable' }[] },
      { label: '90+ days', min: 91, max: Infinity, color: 'bg-red-100 text-red-700', items: [] as { name: string; amount: number; daysOverdue: number; type: 'receivable' | 'payable' }[] },
    ];

    const processDebt = (dueDate: string | undefined | null, name: string, remaining: number, type: 'receivable' | 'payable') => {
      if (!dueDate) return;
      const due = new Date(dueDate);
      due.setHours(0, 0, 0, 0);
      const diffMs = today.getTime() - due.getTime();
      const daysOverdue = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (daysOverdue < 0) return; // not overdue
      const bucket = buckets.find((b) => daysOverdue >= b.min && daysOverdue <= b.max);
      if (bucket) {
        bucket.items.push({ name, amount: remaining, daysOverdue, type });
      }
    };

    receivableDebts
      .filter((d) => d.status !== 'paid' && Number(d.remaining_amount) > 0)
      .forEach((d) => processDebt(d.due_date, d.debtor_name, Number(d.remaining_amount), 'receivable'));

    payableDebts
      .filter((d) => d.status !== 'paid' && d.status !== 'settled' && Number(d.remaining_amount) > 0)
      .forEach((d) => processDebt(d.due_date, d.creditor_name, Number(d.remaining_amount), 'payable'));

    return buckets;
  }, [receivableDebts, payableDebts]);

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editingDebt) {
        // Edit mode - adjust remaining_amount by the difference if original_amount changed
        const newOriginal = parseFloat(debtForm.original_amount);
        const oldOriginal = Number(editingDebt.original_amount);
        const oldRemaining = Number(editingDebt.remaining_amount);
        const amountDiff = newOriginal - oldOriginal;
        const newRemaining = Math.max(0, oldRemaining + amountDiff);

        if (editDebtType === 'receivable') {
          await updateReceivableDebt(editingDebt.id, {
            debtor_name: debtForm.name,
            debtor_email: debtForm.email || undefined,
            debtor_phone: debtForm.phone || undefined,
            original_amount: newOriginal,
            remaining_amount: newRemaining,
            description: debtForm.description || undefined,
            due_date: debtForm.due_date || undefined,
          });
        } else {
          await updatePayableDebt(editingDebt.id, {
            creditor_name: debtForm.name,
            creditor_email: debtForm.email || undefined,
            creditor_phone: debtForm.phone || undefined,
            original_amount: newOriginal,
            remaining_amount: newRemaining,
            description: debtForm.description || undefined,
            due_date: debtForm.due_date || undefined,
          });
        }
      } else if (debtForm.type === 'receivable') {
        await addReceivableDebt({
          debtor_name: debtForm.name,
          debtor_email: debtForm.email || undefined,
          debtor_phone: debtForm.phone || undefined,
          original_amount: parseFloat(debtForm.original_amount),
          remaining_amount: parseFloat(debtForm.original_amount),
          description: debtForm.description || undefined,
          due_date: debtForm.due_date || undefined,
          status: 'active',
          created_date: new Date().toISOString().split('T')[0],
        });
      } else {
        await addPayableDebt({
          creditor_name: debtForm.name,
          creditor_email: debtForm.email || undefined,
          creditor_phone: debtForm.phone || undefined,
          original_amount: parseFloat(debtForm.original_amount),
          remaining_amount: parseFloat(debtForm.original_amount),
          description: debtForm.description || undefined,
          due_date: debtForm.due_date || undefined,
          status: 'active',
          created_date: new Date().toISOString().split('T')[0],
        });
      }
      setIsFormOpen(false);
      setEditingDebt(null);
      setDebtForm({ type: 'receivable', name: '', email: '', phone: '', original_amount: '', description: '', due_date: '' });
    } catch (err) {
      console.error('Error adding debt:', err);
    } finally {
      setFormLoading(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt) return;
    setFormLoading(true);

    const paymentData: any = {
      amount: parseFloat(paymentForm.amount),
      payment_date: paymentForm.payment_date,
      payment_method: paymentForm.payment_method,
      notes: paymentForm.notes || undefined,
    };

    if ('debtor_name' in selectedDebt) {
      paymentData.debt_receivable_id = selectedDebt.id;
    } else {
      paymentData.debt_payable_id = selectedDebt.id;
    }

    await addDebtPayment(paymentData);
    setFormLoading(false);
    setIsPaymentOpen(false);
    setSelectedDebt(null);
    setPaymentForm({ amount: '', payment_date: new Date().toISOString().split('T')[0], payment_method: 'Cash', notes: '' });
  };

  const handleIncrease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt) return;
    setFormLoading(true);
    if ('debtor_name' in selectedDebt) {
      await addMoreToReceivableDebt(selectedDebt.id, parseFloat(increaseAmount));
    } else {
      await addMoreToPayableDebt(selectedDebt.id, parseFloat(increaseAmount));
    }
    setFormLoading(false);
    setIsIncreaseOpen(false);
    setSelectedDebt(null);
    setIncreaseAmount('');
  };

  const openPayment = (debt: DebtReceivable | DebtPayable) => {
    setSelectedDebt(debt);
    setSelectedDebtType('debtor_name' in debt ? 'receivable' : 'payable');
    setPaymentForm({ amount: '', payment_date: new Date().toISOString().split('T')[0], payment_method: 'Cash', notes: '' });
    setIsPaymentOpen(true);
  };

  const openHistory = (debt: DebtReceivable | DebtPayable) => {
    setSelectedDebt(debt);
    setSelectedDebtType('debtor_name' in debt ? 'receivable' : 'payable');
    setIsHistoryOpen(true);
  };

  const openIncrease = (debt: DebtReceivable | DebtPayable) => {
    setSelectedDebt(debt);
    setIncreaseAmount('');
    setIsIncreaseOpen(true);
  };

  const openEdit = (debt: DebtReceivable | DebtPayable, type: 'receivable' | 'payable') => {
    setEditingDebt(debt);
    setEditDebtType(type);
    setDebtForm({
      type,
      name: type === 'receivable' ? (debt as DebtReceivable).debtor_name : (debt as DebtPayable).creditor_name,
      email: (type === 'receivable' ? (debt as DebtReceivable).debtor_email : (debt as DebtPayable).creditor_email) || '',
      phone: (type === 'receivable' ? (debt as DebtReceivable).debtor_phone : (debt as DebtPayable).creditor_phone) || '',
      original_amount: String(debt.original_amount),
      description: debt.description || '',
      due_date: debt.due_date || '',
    });
    setIsFormOpen(true);
  };

  const getDebtPayments = () => {
    if (!selectedDebt) return [];
    if ('debtor_name' in selectedDebt) {
      return debtPayments.filter((p) => p.debt_receivable_id === selectedDebt.id);
    }
    return debtPayments.filter((p) => p.debt_payable_id === selectedDebt.id);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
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
            <h1 className="page-title">Debt Collection</h1>
            <p className="page-description">Manage money you owe and money owed to you</p>
          </div>
          <Button onClick={() => setIsFormOpen(true)} size="sm" className="shrink-0">
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Add Debt</span>
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Owed to Me</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600">{formatPKR(totalReceivable)}</p>
              <p className="text-xs text-muted-foreground mt-1">{totalDebtors} debtor{totalDebtors !== 1 ? 's' : ''}</p>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">I Owe</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                  <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-red-600">{formatPKR(totalPayable)}</p>
              <p className="text-xs text-muted-foreground mt-1">{totalCreditors} creditor{totalCreditors !== 1 ? 's' : ''}</p>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Net Position</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className={`text-lg sm:text-2xl font-bold ${netPosition >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {formatPKR(Math.abs(netPosition))}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {netPosition >= 0 ? 'Net receivable' : 'Net payable'}
              </p>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Contacts</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{totalDebtors + totalCreditors}</p>
              <p className="text-xs text-muted-foreground mt-1">{totalDebtors}D, {totalCreditors}C</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="receivable" className="space-y-4">
          <TabsList>
            <TabsTrigger value="receivable">Money Owed to Me</TabsTrigger>
            <TabsTrigger value="payable">Money I Owe</TabsTrigger>
            <TabsTrigger value="aging">Aging Report</TabsTrigger>
          </TabsList>

          <TabsContent value="receivable">
            <Card>
              <CardHeader>
                <CardTitle>Receivable Debts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="table-container">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Debtor</TableHead>
                      <TableHead>Original Amount</TableHead>
                      <TableHead>Remaining</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {receivableDebts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12">
                          <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
                          <p className="text-muted-foreground font-medium">No receivable debts</p>
                          <p className="text-sm text-muted-foreground mt-1">Click "Add Debt" to track money owed to you.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      receivableDebts.map((debt) => (
                        <TableRow key={debt.id} className="hover:bg-muted/50">
                          <TableCell className="font-medium">{debt.debtor_name}</TableCell>
                          <TableCell>{formatPKR(Number(debt.original_amount))}</TableCell>
                          <TableCell className="font-medium">{formatPKR(Number(debt.remaining_amount))}</TableCell>
                          <TableCell>
                            <Badge className={statusColors[debt.status] || ''} variant="secondary">
                              {debt.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{debt.due_date ? new Date(debt.due_date).toLocaleDateString() : '-'}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {debt.status !== 'paid' && (
                                <>
                                  <Button variant="ghost" size="icon" onClick={() => openPayment(debt)} title="Record Payment" aria-label="Record payment">
                                    <CreditCard className="h-4 w-4" />
                                  </Button>
                                  <Button variant="ghost" size="icon" onClick={() => openIncrease(debt)} title="Increase Debt" aria-label="Increase debt">
                                    <ArrowUpCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                              <Button variant="ghost" size="icon" onClick={() => openEdit(debt, 'receivable')} title="Edit Debt" aria-label="Edit">
                                <EditIcon className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => openHistory(debt)} title="Payment History" aria-label="View payments">
                                <History className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payable">
            <Card>
              <CardHeader>
                <CardTitle>Payable Debts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="table-container">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Creditor</TableHead>
                      <TableHead>Original Amount</TableHead>
                      <TableHead>Remaining</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payableDebts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12">
                          <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
                          <p className="text-muted-foreground font-medium">No payable debts</p>
                          <p className="text-sm text-muted-foreground mt-1">Click "Add Debt" to track money you owe.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      payableDebts.map((debt) => (
                        <TableRow key={debt.id} className="hover:bg-muted/50">
                          <TableCell className="font-medium">{debt.creditor_name}</TableCell>
                          <TableCell>{formatPKR(Number(debt.original_amount))}</TableCell>
                          <TableCell className="font-medium">{formatPKR(Number(debt.remaining_amount))}</TableCell>
                          <TableCell>
                            <Badge className={statusColors[debt.status] || ''} variant="secondary">
                              {debt.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{debt.due_date ? new Date(debt.due_date).toLocaleDateString() : '-'}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {debt.status !== 'paid' && debt.status !== 'settled' && (
                                <>
                                  <Button variant="ghost" size="icon" onClick={() => openPayment(debt)} title="Record Payment" aria-label="Record payment">
                                    <CreditCard className="h-4 w-4" />
                                  </Button>
                                  <Button variant="ghost" size="icon" onClick={() => openIncrease(debt)} title="Increase Debt" aria-label="Increase debt">
                                    <ArrowUpCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                              <Button variant="ghost" size="icon" onClick={() => openEdit(debt, 'payable')} title="Edit Debt" aria-label="Edit">
                                <EditIcon className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => openHistory(debt)} title="Payment History" aria-label="View payments">
                                <History className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="aging">
            <div className="space-y-4">
              {agingData.every((bucket) => bucket.items.length === 0) ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <AlertTriangle className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
                    <p className="text-muted-foreground font-medium">No overdue debts</p>
                    <p className="text-sm text-muted-foreground mt-1">All debts are within their due dates.</p>
                  </CardContent>
                </Card>
              ) : (
                agingData.map((bucket) => (
                  <Card key={bucket.label}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <AlertTriangle className="h-4 w-4" />
                          {bucket.label}
                        </CardTitle>
                        <div className="flex items-center gap-2">
                          <Badge className={bucket.color} variant="secondary">
                            {bucket.items.length} debt{bucket.items.length !== 1 ? 's' : ''}
                          </Badge>
                          <span className="text-sm font-semibold">
                            {formatPKR(bucket.items.reduce((s, i) => s + i.amount, 0))}
                          </span>
                        </div>
                      </div>
                    </CardHeader>
                    {bucket.items.length > 0 && (
                      <CardContent>
                        <div className="table-container">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Days Overdue</TableHead>
                              <TableHead className="text-right">Amount</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {bucket.items.map((item, idx) => (
                              <TableRow key={`${item.name}-${idx}`}>
                                <TableCell className="font-medium">{item.name}</TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className={item.type === 'receivable' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                                    {item.type === 'receivable' ? 'Receivable' : 'Payable'}
                                  </Badge>
                                </TableCell>
                                <TableCell>{item.daysOverdue} days</TableCell>
                                <TableCell className="text-right font-medium">{formatPKR(item.amount)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        </div>
                      </CardContent>
                    )}
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Add Debt Dialog */}
        <Dialog open={isFormOpen} onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) {
            setEditingDebt(null);
            setDebtForm({ type: 'receivable', name: '', email: '', phone: '', original_amount: '', description: '', due_date: '' });
          }
        }}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingDebt ? 'Edit Debt' : 'Add New Debt'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddDebt} className="space-y-4">
              {!editingDebt && (
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={debtForm.type} onValueChange={(v: DebtType) => setDebtForm({ ...debtForm, type: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="receivable">Money Owed to Me</SelectItem>
                      <SelectItem value="payable">Money I Owe</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label>{debtForm.type === 'receivable' ? 'Debtor' : 'Creditor'} Name <span className="text-destructive">*</span></Label>
                <Input
                  value={debtForm.name}
                  onChange={(e) => setDebtForm({ ...debtForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email (Optional)</Label>
                  <Input
                    type="email"
                    value={debtForm.email}
                    onChange={(e) => setDebtForm({ ...debtForm, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone (Optional)</Label>
                  <Input
                    value={debtForm.phone}
                    onChange={(e) => setDebtForm({ ...debtForm, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={debtForm.original_amount}
                  onChange={(e) => setDebtForm({ ...debtForm, original_amount: e.target.value })}
                  required
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label>Description (Optional)</Label>
                <Input
                  value={debtForm.description}
                  onChange={(e) => setDebtForm({ ...debtForm, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Due Date (Optional)</Label>
                <Input
                  type="date"
                  value={debtForm.due_date}
                  onChange={(e) => setDebtForm({ ...debtForm, due_date: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={formLoading || !debtForm.name || !debtForm.original_amount}>
                  {formLoading ? (editingDebt ? 'Saving...' : 'Adding...') : (editingDebt ? 'Save Changes' : 'Add Debt')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Record Payment Dialog */}
        <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
            </DialogHeader>
            {selectedDebt && (
              <div className="text-sm text-muted-foreground mb-2">
                {'debtor_name' in selectedDebt ? selectedDebt.debtor_name : selectedDebt.creditor_name}
                {' - Remaining: '}
                {formatPKR(Number(selectedDebt.remaining_amount))}
              </div>
            )}
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="space-y-2">
                <Label>Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  required
                  min="1"
                  max={selectedDebt ? String(selectedDebt.remaining_amount) : undefined}
                />
                {selectedDebt && (
                  <p className="text-xs text-muted-foreground">Max: {formatPKR(Number(selectedDebt.remaining_amount))}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Payment Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={paymentForm.payment_date}
                  onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select value={paymentForm.payment_method} onValueChange={(v) => setPaymentForm({ ...paymentForm, payment_method: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Input
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsPaymentOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={formLoading || !paymentForm.amount}>
                  {formLoading ? 'Recording...' : 'Record Payment'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Payment History Dialog */}
        <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>
                Payment History -{' '}
                {selectedDebt && ('debtor_name' in selectedDebt ? selectedDebt.debtor_name : selectedDebt.creditor_name)}
              </DialogTitle>
            </DialogHeader>
            <div className="table-container">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {getDebtPayments().length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No payments recorded
                    </TableCell>
                  </TableRow>
                ) : (
                  getDebtPayments().map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>{new Date(payment.payment_date).toLocaleDateString()}</TableCell>
                      <TableCell className="font-medium">{formatPKR(Number(payment.amount))}</TableCell>
                      <TableCell>{payment.payment_method || '-'}</TableCell>
                      <TableCell>{payment.notes || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          </DialogContent>
        </Dialog>

        {/* Increase Debt Dialog */}
        <Dialog open={isIncreaseOpen} onOpenChange={setIsIncreaseOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Increase Debt</DialogTitle>
            </DialogHeader>
            {selectedDebt && (
              <div className="text-sm text-muted-foreground mb-2">
                {'debtor_name' in selectedDebt ? selectedDebt.debtor_name : selectedDebt.creditor_name}
                {' - Current: '}
                {formatPKR(Number(selectedDebt.original_amount))}
              </div>
            )}
            <form onSubmit={handleIncrease} className="space-y-4">
              <div className="space-y-2">
                <Label>Additional Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={increaseAmount}
                  onChange={(e) => setIncreaseAmount(e.target.value)}
                  required
                  min="1"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsIncreaseOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={formLoading || !increaseAmount}>
                  {formLoading ? 'Increasing...' : 'Increase Debt'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default DebtCollection;
