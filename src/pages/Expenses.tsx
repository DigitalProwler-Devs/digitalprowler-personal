import React, { useState, useMemo, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TableSkeleton } from '@/components/ui/table-skeleton';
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
import { Plus, RefreshCw, Pencil, Trash2, X, Download, Printer, AlertTriangle, Search, ShoppingCart } from 'lucide-react';
import { exportToCSV } from '@/utils/exportCSV';
import { usePersonalExpenses } from '@/hooks/usePersonalExpenses';
import { PersonalExpense } from '@/types/personal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useTableSort } from '@/hooks/useTableSort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { fetchPersonalSettings } from '@/hooks/usePersonalSettings';

const DEFAULT_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Healthcare',
  'Education',
  'Personal Care',
  'Home',
  'Groceries',
  'Other',
];

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Credit Card', 'Debit Card', 'JazzCash', 'EasyPaisa', 'Other'];

const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const formatPKR = (amount: number) => `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

const Expenses = () => {
  const {
    expenses,
    isLoading,
    error,
    refetch,
    addExpense,
    updateExpense,
    deleteExpense,
  } = usePersonalExpenses();

  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [monthlyBudgetFromCloud, setMonthlyBudgetFromCloud] = useState(50000);

  useEffect(() => {
    fetchPersonalSettings().then(s => {
      const custom = (s.customExpenseCategories || []).filter((c: string) => !DEFAULT_CATEGORIES.includes(c));
      setCategories([...DEFAULT_CATEGORIES, ...custom]);
      if (s.monthlyBudget > 0) setMonthlyBudgetFromCloud(s.monthlyBudget);
    });
  }, []);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<PersonalExpense | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');

  // Form state
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    description: '',
    expense_date: new Date().toISOString().split('T')[0],
    payment_method: 'Cash',
  });

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const matchesSearch =
        expense.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === 'all' || expense.category === selectedCategory;
      const matchesPayment =
        selectedPaymentMethod === 'all' || expense.payment_method === selectedPaymentMethod;
      const matchesMonth =
        selectedMonth === 'all' ||
        new Date(expense.expense_date).getMonth() + 1 === parseInt(selectedMonth);
      return matchesSearch && matchesCategory && matchesPayment && matchesMonth;
    });
  }, [expenses, searchTerm, selectedCategory, selectedPaymentMethod, selectedMonth]);

  const { sortedData: sortedExpenses, sortKey, sortDirection, handleSort } = useTableSort(filteredExpenses);

  const totalPages = Math.ceil(sortedExpenses.length / pageSize);
  const paginatedExpenses = sortedExpenses.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0),
    [filteredExpenses]
  );

  const monthlyBudget = monthlyBudgetFromCloud;
  const totalMonthExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    return expenses
      .filter((e) => {
        const d = new Date(e.expense_date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }, [expenses]);

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setFormData({
      category: '',
      amount: '',
      description: '',
      expense_date: new Date().toISOString().split('T')[0],
      payment_method: 'Cash',
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (expense: PersonalExpense) => {
    setEditingExpense(expense);
    setFormData({
      category: expense.category,
      amount: String(expense.amount),
      description: expense.description || '',
      expense_date: expense.expense_date,
      payment_method: expense.payment_method || 'Cash',
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      category: formData.category,
      amount: parseFloat(formData.amount),
      description: formData.description || undefined,
      expense_date: formData.expense_date,
      payment_method: formData.payment_method,
    };

    if (editingExpense) {
      updateExpense({ id: editingExpense.id, ...payload });
    } else {
      addExpense(payload);
    }
    setIsFormOpen(false);
    setEditingExpense(null);
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
  };

  const handleConfirmDelete = () => {
    if (!deleteId) return;
    deleteExpense(deleteId);
    setDeleteId(null);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedPaymentMethod('all');
    setSelectedMonth('all');
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="page-title">Expenses</h1>
            <p className="page-description">Track and manage your personal expenses</p>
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
            <h1 className="page-title">Expenses</h1>
            <p className="page-description">Track and manage your personal expenses</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button onClick={() => exportToCSV(filteredExpenses, 'expenses', [
              { key: 'description', label: 'Description' },
              { key: 'amount', label: 'Amount' },
              { key: 'category', label: 'Category' },
              { key: 'payment_method', label: 'Payment Method' },
              { key: 'expense_date', label: 'Expense Date' },
            ])} variant="outline" size="sm" className="hidden sm:flex">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="hidden sm:flex">
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button onClick={() => refetch()} variant="outline" size="icon" className="sm:hidden shrink-0">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={() => refetch()} variant="outline" size="sm" className="hidden sm:flex">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={handleOpenAdd} size="sm">
              <Plus className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Add Expense</span>
            </Button>
          </div>
        </div>

        {/* Spending Alert */}
        {totalMonthExpenses > monthlyBudget && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <span className="text-sm text-red-800">
              Monthly spending ({formatPKR(totalMonthExpenses)}) has exceeded your budget of {formatPKR(monthlyBudget)}
            </span>
          </div>
        )}

        {/* Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Expense Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <div className="text-center">
                <p className="text-xs sm:text-sm text-muted-foreground">Total Expenses</p>
                <p className="text-lg sm:text-2xl font-bold">{formatPKR(totalAmount)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs sm:text-sm text-muted-foreground">Transactions</p>
                <p className="text-lg sm:text-2xl font-bold">{filteredExpenses.length}</p>
              </div>
              <div className="text-center">
                <p className="text-xs sm:text-sm text-muted-foreground">Average</p>
                <p className="text-lg sm:text-2xl font-bold">
                  {filteredExpenses.length > 0
                    ? formatPKR(Math.round(totalAmount / filteredExpenses.length))
                    : formatPKR(0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search expenses..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="pl-10"
                />
              </div>
              <Select value={selectedCategory} onValueChange={(v) => { setSelectedCategory(v); setCurrentPage(1); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedPaymentMethod} onValueChange={(v) => { setSelectedPaymentMethod(v); setCurrentPage(1); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Payment Method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedMonth} onValueChange={(v) => { setSelectedMonth(v); setCurrentPage(1); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {MONTHS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={handleClearFilters}>
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Expense History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="table-container">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHeader label="Date" sortKey="expense_date" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Category" sortKey="category" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Description" sortKey="description" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Amount" sortKey="amount" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <TableHead>Payment Method</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedExpenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground font-medium">
                        {expenses.length === 0 ? 'No expenses recorded yet' : 'No matching expenses found'}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {expenses.length === 0
                          ? 'Click "Add Expense" to start tracking your spending.'
                          : 'Try adjusting your search or filters.'}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedExpenses.map((expense) => (
                    <TableRow key={expense.id} className="hover:bg-muted/50">
                      <TableCell>{new Date(expense.expense_date).toLocaleDateString()}</TableCell>
                      <TableCell>{expense.category}</TableCell>
                      <TableCell>{expense.description || '-'}</TableCell>
                      <TableCell className="font-medium">{formatPKR(Number(expense.amount))}</TableCell>
                      <TableCell>{expense.payment_method || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(expense)}
                            aria-label="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(expense.id)}
                            aria-label="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={filteredExpenses.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
            />
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {editingExpense ? 'Edit Expense' : 'Add Expense'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Category <span className="text-destructive">*</span></Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount (PKR) <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0"
                  required
                  min="1"
                  step="1"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Optional description"
                />
              </div>
              <div className="space-y-2">
                <Label>Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={formData.expense_date}
                  onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select
                  value={formData.payment_method}
                  onValueChange={(v) => setFormData({ ...formData, payment_method: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!formData.category || !formData.amount}>
                  {editingExpense ? 'Update' : 'Add'} Expense
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={(open) => { if (!open) setDeleteId(null); }}
          title="Delete Expense"
          description="Are you sure you want to delete this expense? This action cannot be undone."
          onConfirm={handleConfirmDelete}
        />
      </div>
    </DashboardLayout>
  );
};

export default Expenses;
