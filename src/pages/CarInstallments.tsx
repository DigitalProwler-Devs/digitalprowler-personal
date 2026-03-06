import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Plus, Car, DollarSign, Calendar, TrendingDown, Pencil, CreditCard, History, Trash2, Download, LayoutGrid, List, Printer } from 'lucide-react';
import { exportToCSV } from '@/utils/exportCSV';
import { useCarInstallments, CarInstallment, CarInstallmentPayment } from '@/hooks/useCarInstallments';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { useToast } from '@/hooks/use-toast';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { useTableSort } from '@/hooks/useTableSort';
import { SortableHeader } from '@/components/ui/sortable-header';

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'JazzCash', 'EasyPaisa', 'Other'];

const formatPKR = (amount: number) => `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const generateSchedule = (car: CarInstallment) => {
  const months = [];
  const startDate = new Date(car.installment_date);
  for (let i = 0; i < car.total_installments; i++) {
    const date = new Date(startDate);
    date.setMonth(date.getMonth() + i);
    months.push({
      month: date.getMonth() + 1,
      year: date.getFullYear(),
      isPaid: i < car.installments_paid,
      isCurrent: date.getMonth() === new Date().getMonth() && date.getFullYear() === new Date().getFullYear(),
    });
  }
  return months;
};

const CarInstallments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { installments, payments, loading, refetch } = useCarInstallments();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editingInstallment, setEditingInstallment] = useState<CarInstallment | null>(null);
  const [selectedInstallment, setSelectedInstallment] = useState<CarInstallment | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteCarName, setDeleteCarName] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  const [carForm, setCarForm] = useState({
    car_name: '',
    total_car_price: '',
    down_payment: '0',
    monthly_installment: '',
    installment_date: new Date().toISOString().split('T')[0],
    total_installments: '',
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'Bank Transfer',
    notes: '',
  });

  const { sortedData: sortedInstallments, sortKey, sortDirection, handleSort } = useTableSort(installments);

  const totalPages = Math.ceil(sortedInstallments.length / pageSize);
  const paginatedInstallments = sortedInstallments.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Stats
  const totalCarValue = installments.reduce((s, c) => s + Number(c.total_car_price), 0);
  const totalPaid = payments.reduce((s, p) => s + Number(p.amount), 0);
  const remainingAmount = installments.reduce((sum, car) => {
    const carPayments = payments.filter((p) => p.car_installment_id === car.id);
    const paidForCar = carPayments.reduce((t, p) => t + Number(p.amount), 0);
    const toPayInInstallments = Number(car.total_car_price) - Number(car.down_payment);
    return sum + Math.max(0, toPayInInstallments - paidForCar);
  }, 0);
  const monthlyTotal = installments.reduce((s, c) => s + Number(c.monthly_installment), 0);

  const handleOpenAdd = () => {
    setEditingInstallment(null);
    setCarForm({
      car_name: '',
      total_car_price: '',
      down_payment: '0',
      monthly_installment: '',
      installment_date: new Date().toISOString().split('T')[0],
      total_installments: '',
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (inst: CarInstallment) => {
    setEditingInstallment(inst);
    setCarForm({
      car_name: inst.car_name,
      total_car_price: String(inst.total_car_price),
      down_payment: String(inst.down_payment),
      monthly_installment: String(inst.monthly_installment),
      installment_date: inst.installment_date,
      total_installments: String(inst.total_installments),
    });
    setIsFormOpen(true);
  };

  const handleSubmitCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const totalPrice = parseFloat(carForm.total_car_price);
    const downPayment = parseFloat(carForm.down_payment) || 0;
    const remaining = totalPrice - downPayment;

    try {
      if (editingInstallment) {
        const { error } = await supabase
          .from('car_installments')
          .update({
            car_name: carForm.car_name,
            total_car_price: totalPrice,
            down_payment: downPayment,
            remaining_amount: remaining,
            monthly_installment: parseFloat(carForm.monthly_installment),
            installment_date: carForm.installment_date,
            total_installments: parseInt(carForm.total_installments),
          })
          .eq('id', editingInstallment.id);

        if (error) throw error;
        toast({ title: 'Success', description: 'Car installment updated' });
      } else {
        const { error } = await supabase.from('car_installments').insert([
          {
            user_id: user.id,
            car_name: carForm.car_name,
            total_car_price: totalPrice,
            down_payment: downPayment,
            remaining_amount: remaining,
            monthly_installment: parseFloat(carForm.monthly_installment),
            installment_date: carForm.installment_date,
            total_installments: parseInt(carForm.total_installments),
            installments_paid: 0,
            status: 'active',
          },
        ]);

        if (error) throw error;
        toast({ title: 'Success', description: 'Car installment added' });
      }
      setIsFormOpen(false);
      refetch();
    } catch (err) {
      console.error('Error saving car installment:', err);
      toast({ title: 'Error', description: 'Failed to save car installment', variant: 'destructive' });
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedInstallment) return;

    const now = new Date(paymentForm.payment_date);

    try {
      const { error } = await supabase.from('car_installment_payments').insert([
        {
          user_id: user.id,
          car_installment_id: selectedInstallment.id,
          amount: parseFloat(paymentForm.amount),
          payment_date: paymentForm.payment_date,
          month: now.getMonth() + 1,
          year: now.getFullYear(),
          payment_method: paymentForm.payment_method,
          notes: paymentForm.notes || null,
        },
      ]);

      if (error) throw error;

      // Increment installments_paid counter
      const newPaidCount = (selectedInstallment.installments_paid || 0) + 1;
      const newStatus = newPaidCount >= selectedInstallment.total_installments ? 'completed' : selectedInstallment.status;
      await supabase
        .from('car_installments')
        .update({ installments_paid: newPaidCount, status: newStatus })
        .eq('id', selectedInstallment.id);

      toast({ title: 'Success', description: 'Payment recorded successfully' });
      setIsPaymentOpen(false);
      setSelectedInstallment(null);
      setPaymentForm({
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'Bank Transfer',
        notes: '',
      });
      refetch();
    } catch (err) {
      console.error('Error recording payment:', err);
      toast({ title: 'Error', description: 'Failed to record payment', variant: 'destructive' });
    }
  };

  const openPayment = (inst: CarInstallment) => {
    setSelectedInstallment(inst);
    setPaymentForm({
      amount: String(inst.monthly_installment),
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'Bank Transfer',
      notes: '',
    });
    setIsPaymentOpen(true);
  };

  const handleDeleteCar = (inst: CarInstallment) => {
    setDeleteId(inst.id);
    setDeleteCarName(inst.car_name);
  };

  const handleConfirmDeleteCar = async () => {
    if (!deleteId) return;
    try {
      // Delete payments first (foreign key)
      await supabase.from('car_installment_payments').delete().eq('car_installment_id', deleteId);
      const { error } = await supabase.from('car_installments').delete().eq('id', deleteId);
      if (error) throw error;
      toast({ title: 'Success', description: 'Car installment deleted' });
      refetch();
    } catch (err) {
      console.error('Error deleting car:', err);
      toast({ title: 'Error', description: 'Failed to delete car installment', variant: 'destructive' });
    }
    setDeleteId(null);
    setDeleteCarName('');
  };

  const openHistory = (inst: CarInstallment) => {
    setSelectedInstallment(inst);
    setIsHistoryOpen(true);
  };

  const getInstPayments = () => {
    if (!selectedInstallment) return [];
    return payments.filter((p) => p.car_installment_id === selectedInstallment.id);
  };

  const getProgress = (inst: CarInstallment) => {
    const carPayments = payments.filter((p) => p.car_installment_id === inst.id);
    const paidForCar = carPayments.reduce((t, p) => t + Number(p.amount), 0);
    const toPayInInstallments = Number(inst.total_car_price) - Number(inst.down_payment);
    return toPayInInstallments > 0 ? Math.min(100, (paidForCar / toPayInInstallments) * 100) : 100;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="page-title">Car Installments</h1>
            <p className="page-description">Track your car installments and payments</p>
          </div>
          <TableSkeleton columns={6} />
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
            <h1 className="page-title">Car Installments</h1>
            <p className="page-description">Track your car installments and payments</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <div className="flex border rounded-md">
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-r-none"
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'calendar' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('calendar')}
                className="rounded-l-none"
                aria-label="Calendar view"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={() => exportToCSV(installments, 'car_installments', [
              { key: 'car_name', label: 'Car Name' },
              { key: 'total_car_price', label: 'Total Car Price' },
              { key: 'monthly_installment', label: 'Monthly Installment' },
              { key: 'installments_paid', label: 'Installments Paid' },
              { key: 'total_installments', label: 'Total Installments' },
              { key: 'status', label: 'Status' },
            ])} className="hidden sm:flex">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="hidden sm:flex">
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button onClick={handleOpenAdd} size="sm">
              <Plus className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Add Car</span>
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Car Value</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Car className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold">{formatPKR(totalCarValue)}</p>
              <p className="text-xs text-muted-foreground mt-1">{installments.length} car{installments.length !== 1 ? 's' : ''}</p>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Paid</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600">{formatPKR(totalPaid)}</p>
              <p className="text-xs text-muted-foreground mt-1">{payments.length} payment{payments.length !== 1 ? 's' : ''}</p>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Remaining</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                  <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-amber-600">{formatPKR(remainingAmount)}</p>
              <p className="text-xs text-muted-foreground mt-1">Still to pay</p>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Monthly</p>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-purple-600">{formatPKR(monthlyTotal)}</p>
              <p className="text-xs text-muted-foreground mt-1">Per month</p>
            </CardContent>
          </Card>
        </div>

        {/* Calendar View */}
        {viewMode === 'calendar' && (
          <div className="space-y-6">
            {installments.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Car className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
                <p className="text-muted-foreground font-medium">No car installments yet</p>
                <p className="text-sm text-muted-foreground mt-1">Click "Add Car" to start tracking your installments.</p>
                </CardContent>
              </Card>
            ) : (
              installments.map((inst) => {
                const schedule = generateSchedule(inst);
                return (
                  <Card key={inst.id}>
                    <CardHeader>
                      <CardTitle>{inst.car_name}</CardTitle>
                      <CardDescription>
                        {formatPKR(Number(inst.monthly_installment))} / month — {inst.installments_paid} of {inst.total_installments} paid
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
                        {schedule.map((s, idx) => (
                          <div
                            key={idx}
                            className={`rounded-lg p-2 text-center text-xs border ${
                              s.isPaid
                                ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                                : s.isCurrent
                                ? 'bg-amber-100 border-amber-300 text-amber-800'
                                : 'bg-gray-100 border-gray-200 text-gray-600'
                            }`}
                          >
                            <div className="font-semibold">{MONTH_NAMES[s.month - 1]}</div>
                            <div>{s.year}</div>
                            <div className="mt-1 truncate text-[10px]">
                              {s.isPaid ? 'Paid' : formatPKR(Number(inst.monthly_installment))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-4 mt-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <div className="h-3 w-3 rounded bg-emerald-100 border border-emerald-300" />
                          Paid
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="h-3 w-3 rounded bg-amber-100 border border-amber-300" />
                          Current Month
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="h-3 w-3 rounded bg-gray-100 border border-gray-200" />
                          Upcoming
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* Table */}
        {viewMode === 'list' && <Card>
          <CardHeader>
            <CardTitle>Car Installments</CardTitle>
            <CardDescription>Manage your car installments and track payments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="table-container">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHeader label="Car Name" sortKey="car_name" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Total Price" sortKey="total_car_price" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <TableHead>Down Payment</TableHead>
                  <SortableHeader label="Monthly" sortKey="monthly_installment" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <TableHead>Progress</TableHead>
                  <SortableHeader label="Status" sortKey="status" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {installments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <Car className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
                      <p className="text-muted-foreground font-medium">No car installments yet</p>
                      <p className="text-sm text-muted-foreground mt-1">Click "Add Car" to start tracking.</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedInstallments.map((inst) => {
                    const progress = getProgress(inst);
                    return (
                      <TableRow key={inst.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium">{inst.car_name}</TableCell>
                        <TableCell>{formatPKR(Number(inst.total_car_price))}</TableCell>
                        <TableCell>{formatPKR(Number(inst.down_payment))}</TableCell>
                        <TableCell>{formatPKR(Number(inst.monthly_installment))}</TableCell>
                        <TableCell>
                          <div className="w-24">
                            <Progress value={progress} className="h-2" />
                            <span className="text-xs text-muted-foreground">{progress.toFixed(0)}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={
                              inst.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-blue-100 text-blue-700'
                            }
                          >
                            {inst.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(inst)} title="Edit" aria-label="Edit">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {inst.status !== 'completed' && (
                              <Button variant="ghost" size="icon" onClick={() => openPayment(inst)} title="Record Payment" aria-label="Record payment">
                                <CreditCard className="h-4 w-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" onClick={() => openHistory(inst)} title="Payment History" aria-label="View payments">
                              <History className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteCar(inst)} title="Delete" aria-label="Delete" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
            </div>
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={installments.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
            />
          </CardContent>
        </Card>}

        {/* Add/Edit Car Dialog */}
        <Dialog open={isFormOpen} onOpenChange={(o) => { setIsFormOpen(o); if (!o) setEditingInstallment(null); }}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingInstallment ? 'Edit Car Installment' : 'Add Car Installment'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitCar} className="space-y-4">
              <div className="space-y-2">
                <Label>Car Name <span className="text-destructive">*</span></Label>
                <Input
                  value={carForm.car_name}
                  onChange={(e) => setCarForm({ ...carForm, car_name: e.target.value })}
                  placeholder="e.g., Honda City 2024"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total Car Price (PKR) <span className="text-destructive">*</span></Label>
                  <Input
                    type="number"
                    value={carForm.total_car_price}
                    onChange={(e) => setCarForm({ ...carForm, total_car_price: e.target.value })}
                    required
                    min="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Down Payment (PKR)</Label>
                  <Input
                    type="number"
                    value={carForm.down_payment}
                    onChange={(e) => setCarForm({ ...carForm, down_payment: e.target.value })}
                    min="0"
                    max={carForm.total_car_price || undefined}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Monthly Installment (PKR) <span className="text-destructive">*</span></Label>
                  <Input
                    type="number"
                    value={carForm.monthly_installment}
                    onChange={(e) => setCarForm({ ...carForm, monthly_installment: e.target.value })}
                    required
                    min="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Total Installments <span className="text-destructive">*</span></Label>
                  <Input
                    type="number"
                    value={carForm.total_installments}
                    onChange={(e) => setCarForm({ ...carForm, total_installments: e.target.value })}
                    required
                    min="1"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Start Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={carForm.installment_date}
                  onChange={(e) => setCarForm({ ...carForm, installment_date: e.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                <Button type="submit">{editingInstallment ? 'Update' : 'Add'} Car</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Record Payment Dialog */}
        <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle>Record Payment - {selectedInstallment?.car_name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="space-y-2">
                <Label>Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  required
                  min="1"
                />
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
                  <SelectTrigger><SelectValue /></SelectTrigger>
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
                <Button type="submit">Record Payment</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Payment History Dialog */}
        <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Payment History - {selectedInstallment?.car_name}</DialogTitle>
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
                {getInstPayments().length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No payments recorded
                    </TableCell>
                  </TableRow>
                ) : (
                  getInstPayments().map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{new Date(p.payment_date).toLocaleDateString()}</TableCell>
                      <TableCell className="font-medium">{formatPKR(Number(p.amount))}</TableCell>
                      <TableCell>{p.payment_method || '-'}</TableCell>
                      <TableCell>{p.notes || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={(open) => { if (!open) { setDeleteId(null); setDeleteCarName(''); } }}
          title="Delete Car Installment"
          description={`Delete "${deleteCarName}" and all its payments? This action cannot be undone.`}
          onConfirm={handleConfirmDeleteCar}
        />
      </div>
    </DashboardLayout>
  );
};

export default CarInstallments;
