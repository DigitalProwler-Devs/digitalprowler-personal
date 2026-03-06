import React, { useState, useMemo, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Plus, RefreshCw, Pencil, Trash2, Download, Printer, Search, DollarSign } from 'lucide-react';
import { exportToCSV } from '@/utils/exportCSV';
import { usePersonalIncome } from '@/hooks/usePersonalIncome';
import { PersonalIncome as PersonalIncomeType } from '@/types/personal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { useTableSort } from '@/hooks/useTableSort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { fetchPersonalSettings } from '@/hooks/usePersonalSettings';

const DEFAULT_incomeCategories = [
  'Salary',
  'Freelance',
  'Investment',
  'Rental',
  'Business',
  'Gift',
  'Refund',
  'Other',
];

const formatPKR = (amount: number) => `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

const Income = () => {
  const { incomes, loading, addIncome, updateIncome, deleteIncome, refetch } = usePersonalIncome();
  const [incomeCategories, setIncomeCategories] = useState<string[]>(DEFAULT_incomeCategories);

  useEffect(() => {
    fetchPersonalSettings().then(s => {
      const custom = (s.customIncomeCategories || []).filter((c: string) => !DEFAULT_incomeCategories.includes(c));
      setIncomeCategories([...DEFAULT_incomeCategories, ...custom]);
    });
  }, []);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<PersonalIncomeType | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  const [formData, setFormData] = useState({
    source: '',
    amount: '',
    description: '',
    income_date: new Date().toISOString().split('T')[0],
    category: '',
  });

  const totalIncome = useMemo(
    () => incomes.reduce((sum, i) => sum + Number(i.amount), 0),
    [incomes]
  );

  const filteredIncomes = useMemo(() => {
    return incomes.filter((income) => {
      const matchesSearch = !searchTerm ||
        income.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (income.description || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'all' || income.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [incomes, searchTerm, filterCategory]);

  const { sortedData: sortedIncomes, sortKey, sortDirection, handleSort } = useTableSort(filteredIncomes);

  const totalPages = Math.ceil(sortedIncomes.length / pageSize);
  const paginatedIncomes = sortedIncomes.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleOpenAdd = () => {
    setEditingIncome(null);
    setFormData({
      source: '',
      amount: '',
      description: '',
      income_date: new Date().toISOString().split('T')[0],
      category: '',
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (income: PersonalIncomeType) => {
    setEditingIncome(income);
    setFormData({
      source: income.source,
      amount: String(income.amount),
      description: income.description || '',
      income_date: income.income_date,
      category: income.category || '',
    });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      source: formData.source,
      amount: parseFloat(formData.amount),
      description: formData.description || undefined,
      income_date: formData.income_date,
      category: formData.category,
    };

    try {
      if (editingIncome) {
        await updateIncome(editingIncome.id, payload);
      } else {
        await addIncome(payload);
      }
      setIsFormOpen(false);
      setEditingIncome(null);
    } catch {
      // Error handled in hook
    }
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteIncome(deleteId);
    } catch {
      // Error handled in hook
    }
    setDeleteId(null);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="page-title">Income</h1>
            <p className="page-description">Track your personal income from various sources</p>
          </div>
          <TableSkeleton columns={5} />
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
            <h1 className="page-title">Income</h1>
            <p className="page-description">Track your personal income from various sources</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button onClick={() => exportToCSV(incomes, 'income', [
              { key: 'source', label: 'Source' },
              { key: 'amount', label: 'Amount' },
              { key: 'category', label: 'Category' },
              { key: 'income_date', label: 'Income Date' },
              { key: 'description', label: 'Description' },
            ])} variant="outline" size="sm" className="hidden sm:flex">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="hidden sm:flex">
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button onClick={refetch} variant="outline" size="icon" className="sm:hidden shrink-0">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={refetch} variant="outline" size="sm" className="hidden sm:flex">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={handleOpenAdd} size="sm">
              <Plus className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Add Income</span>
            </Button>
          </div>
        </div>

        {/* Summary */}
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Total Income</p>
              <p className="text-xl sm:text-3xl font-bold text-emerald-600">{formatPKR(totalIncome)}</p>
              <p className="text-xs text-muted-foreground mt-1">{incomes.length} records</p>
            </div>
          </CardContent>
        </Card>

        {/* Search & Filter */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by source or description..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="pl-10"
            />
          </div>
          <Select value={filterCategory} onValueChange={(v) => { setFilterCategory(v); setCurrentPage(1); }}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {incomeCategories.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Income History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="table-container">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHeader label="Date" sortKey="income_date" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Source" sortKey="source" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Category" sortKey="category" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <TableHead>Description</TableHead>
                  <SortableHeader label="Amount" sortKey="amount" currentSortKey={sortKey} sortDirection={sortDirection} onSort={handleSort} />
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedIncomes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <DollarSign className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground font-medium">
                        {incomes.length === 0 ? 'No income records yet' : 'No matching records found'}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {incomes.length === 0
                          ? 'Click "Add Income" to record your first income.'
                          : 'Try adjusting your search or filter.'}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedIncomes.map((income) => (
                    <TableRow key={income.id} className="hover:bg-muted/50">
                      <TableCell>{new Date(income.income_date).toLocaleDateString()}</TableCell>
                      <TableCell className="font-medium">{income.source}</TableCell>
                      <TableCell>{income.category || '-'}</TableCell>
                      <TableCell>{income.description || '-'}</TableCell>
                      <TableCell className="font-medium text-emerald-600">
                        {formatPKR(Number(income.amount))}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(income)} aria-label="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(income.id)} aria-label="Delete">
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
              totalItems={filteredIncomes.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
            />
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingIncome ? 'Edit Income' : 'Add Income'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Source <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.source}
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  placeholder="e.g., Company Name, Client"
                  required
                />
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
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {incomeCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                  value={formData.income_date}
                  onChange={(e) => setFormData({ ...formData, income_date: e.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!formData.source || !formData.amount}>
                  {editingIncome ? 'Update' : 'Add'} Income
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={(open) => { if (!open) setDeleteId(null); }}
          title="Delete Income"
          description="Are you sure you want to delete this income record? This action cannot be undone."
          onConfirm={handleConfirmDelete}
        />
      </div>
    </DashboardLayout>
  );
};

export default Income;
