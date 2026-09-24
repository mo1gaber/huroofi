import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DollarSign, TrendingUp, TrendingDown, Clock, CreditCard, Plus,
  FileText, Download, Printer, CheckCircle2, AlertCircle, ShieldAlert,
  Search, Filter, UserCheck, GraduationCap, Building, Receipt, Wallet
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Card, StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Spinner';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { formatDate, formatCurrency } from '../../utils';
import toast from 'react-hot-toast';
import type { Payment, PayrollRecord, Expense, PaymentStatus, PaymentMethod, UserRole, Profile, ExpenseCategory } from '../../types';
import { useTranslation } from 'react-i18next';

export default function FinancialsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  if (user?.role !== 'admin') {
    return (
      <AppShell title="Access Denied">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
          <div className="p-4 rounded-full bg-red-500/10 text-red-400">
            <ShieldAlert className="h-12 w-12" />
          </div>
          <h1 className="text-2xl font-bold text-gray-100">Access Restricted</h1>
          <p className="text-sm text-gray-400 max-w-md">
            The Financial Management Dashboard is strictly restricted to Administrators.
          </p>
        </div>
      </AppShell>
    );
  }

  const [activeTab, setActiveTab] = useState<'dashboard' | 'payments' | 'expenses' | 'payroll'>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);
  const [isSettlePaymentOpen, setIsSettlePaymentOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [settleForm, setSettleForm] = useState({ amount: '', paymentMethod: 'cash' as PaymentMethod });
  const [isProcessPayrollOpen, setIsProcessPayrollOpen] = useState(false);
  const [isRecordExpenseOpen, setIsRecordExpenseOpen] = useState(false);

  // Forms State
  const [paymentForm, setPaymentForm] = useState({
    studentId: '', title: '', amount: '', remainingAmount: '0', discountAmount: '0', isInstallment: false, dueDate: new Date().toISOString().split('T')[0], paymentMethod: 'card' as PaymentMethod, status: 'paid' as PaymentStatus, notes: ''
  });

  const [payrollForm, setPayrollForm] = useState({
    staffId: '', role: 'teacher' as UserRole, payrollType: 'fixed_salary' as 'fixed_salary'|'commission_based', baseSalary: '', commissionAmount: '0', bonus: '0', deductions: '0', period: 'July 2026', notes: ''
  });

  const [expenseForm, setExpenseForm] = useState({
    title: '', amount: '', category: 'supplies' as ExpenseCategory, date: new Date().toISOString().split('T')[0], notes: ''
  });

  // Queries
  const { data: payments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: ['financial-payments'],
    queryFn: async () => {
      const { data, error } = await supabase.from('payments').select('*, profiles(*), payment_transactions(*)').order('created_at', { ascending: false });
      if (error) throw error;
      return (data as Payment[]) || [];
    },
  });

  const { data: payroll = [], isLoading: payrollLoading } = useQuery({
    queryKey: ['financial-payroll'],
    queryFn: async () => {
      const { data, error } = await supabase.from('payroll').select('*, profiles(*)').order('created_at', { ascending: false });
      if (error) throw error;
      return (data as PayrollRecord[]) || [];
    },
  });

  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ['financial-expenses'],
    queryFn: async () => {
      const { data, error } = await supabase.from('expenses').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data as Expense[]) || [];
    },
  });

  const { data: studentsList = [] } = useQuery({
    queryKey: ['students-financial-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('role', 'student');
      if (error) throw error;
      return data as Profile[];
    },
  });

  const { data: staffList = [] } = useQuery({
    queryKey: ['staff-financial-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').in('role', ['teacher', 'admin']);
      if (error) throw error;
      return data as Profile[];
    },
  });

  // Calculate Metrics
  const safePayments = payments ?? [];
  const safePayroll = payroll ?? [];
  const safeExpenses = expenses ?? [];

  const totalRevenue = safePayments
    .filter((p) => p.status === 'paid' || p.payment_status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingPayments = safePayments
    .reduce((sum, p) => {
      if (p.status !== 'paid' && p.payment_status !== 'paid') return sum + p.amount;
      if (p.remaining_amount && p.remaining_amount > 0) return sum + p.remaining_amount;
      return sum;
    }, 0);

  const totalSalaries = safePayroll
    .filter((p) => p.status === 'processed')
    .reduce((sum, p) => sum + (p.net_salary || 0), 0);

  const totalExpenses = safeExpenses.reduce((sum, e) => sum + e.amount, 0);

  const netProfit = totalRevenue - (totalSalaries + totalExpenses);

  // Mutations
  const recordPaymentMutation = useMutation({
    mutationFn: async () => {
      const receiptNo = `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const { data: newPayment, error } = await supabase.from('payments').insert([
        {
          student_id: paymentForm.studentId,
          title: paymentForm.title || 'Tuition Fee',
          amount: parseFloat(paymentForm.amount) || 0,
          remaining_amount: parseFloat(paymentForm.remainingAmount) || 0,
          discount_amount: parseFloat(paymentForm.discountAmount) || 0,
          is_installment: paymentForm.isInstallment,
          due_date: paymentForm.dueDate,
          payment_date: paymentForm.status === 'paid' ? new Date().toISOString() : null,
          status: paymentForm.status === 'pending' ? 'unpaid' : paymentForm.status,
          payment_status: paymentForm.status,
          payment_method: paymentForm.paymentMethod,
          receipt_no: receiptNo,
          notes: paymentForm.notes,
        },
      ]).select().single();
      if (error) throw error;

      if (parseFloat(paymentForm.amount) > 0) {
        await supabase.from('payment_transactions').insert([{
          payment_id: newPayment.id,
          amount: parseFloat(paymentForm.amount),
          payment_method: paymentForm.paymentMethod,
          recorded_by: user?.id
        }]);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-payments'] });
      toast.success('Payment recorded successfully!');
      setIsRecordPaymentOpen(false);
    },
    onError: (err: any) => toast.error(err.message || 'Failed to record payment'),
  });

  const recordExpenseMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('expenses').insert([
        {
          title: expenseForm.title,
          amount: parseFloat(expenseForm.amount) || 0,
          category: expenseForm.category,
          date: expenseForm.date,
          recorded_by: user?.id,
          notes: expenseForm.notes,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-expenses'] });
      toast.success('Expense recorded successfully!');
      setIsRecordExpenseOpen(false);
    },
    onError: (err: any) => toast.error(err.message || 'Failed to record expense'),
  });

  const settlePaymentMutation = useMutation({
    mutationFn: async () => {
      if (!selectedPayment) return;
      const settleAmount = parseFloat(settleForm.amount) || 0;
      if (settleAmount <= 0) throw new Error("Amount must be greater than 0");
      if (settleAmount > (selectedPayment.remaining_amount || 0)) throw new Error("Cannot pay more than remaining amount");

      const newRemaining = (selectedPayment.remaining_amount || 0) - settleAmount;
      const newAmount = selectedPayment.amount + settleAmount;
      const isFullyPaid = newRemaining <= 0;
      
      const newStatus = isFullyPaid ? 'paid' : selectedPayment.payment_status;
      const oldStatus = isFullyPaid ? 'paid' : (selectedPayment.status === 'unpaid' ? 'unpaid' : 'paid');

      const { error: txError } = await supabase.from('payment_transactions').insert([{
        payment_id: selectedPayment.id,
        amount: settleAmount,
        payment_method: settleForm.paymentMethod,
        recorded_by: user?.id
      }]);
      if (txError) throw txError;

      const { error: pError } = await supabase.from('payments').update({
        remaining_amount: newRemaining,
        amount: newAmount,
        payment_status: newStatus,
        status: oldStatus,
        payment_date: isFullyPaid ? new Date().toISOString() : selectedPayment.payment_date
      }).eq('id', selectedPayment.id);
      
      if (pError) throw pError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-payments'] });
      toast.success('Payment settled successfully!');
      setIsSettlePaymentOpen(false);
      setSelectedPayment(null);
      setSettleForm({ amount: '', paymentMethod: 'cash' as PaymentMethod });
    },
    onError: (err: any) => toast.error(err.message || 'Failed to settle payment'),
  });

  const processPayrollMutation = useMutation({
    mutationFn: async () => {
      const base = parseFloat(payrollForm.baseSalary) || 0;
      const comm = parseFloat(payrollForm.commissionAmount) || 0;
      const bon = parseFloat(payrollForm.bonus) || 0;
      const ded = parseFloat(payrollForm.deductions) || 0;
      const net = (payrollForm.payrollType === 'fixed_salary' ? base : comm) + bon - ded;

      const { error } = await supabase.from('payroll').insert([
        {
          staff_id: payrollForm.staffId,
          role: payrollForm.role,
          payroll_type: payrollForm.payrollType,
          base_salary: base,
          commission_amount: comm,
          bonus: bon,
          deductions: ded,
          net_salary: net,
          status: 'processed',
          payment_date: new Date().toISOString(),
          period: payrollForm.period,
          notes: payrollForm.notes,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-payroll'] });
      toast.success('Payroll processed successfully!');
      setIsProcessPayrollOpen(false);
    },
    onError: (err: any) => toast.error(err.message || 'Failed to process payroll'),
  });

  const isLoading = paymentsLoading || payrollLoading || expensesLoading;

  return (
    <AppShell title="Finance & Operations Hub">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Finance & Operations Hub</h1>
            <p className="text-sm text-gray-500">Business operations management and financial oversight.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setIsRecordPaymentOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
              {t('finance.record_payment', 'Record Payment')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setIsRecordExpenseOpen(true)} leftIcon={<Receipt className="h-4 w-4" />}>
              {t('finance.log_expense', 'Log Expense')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setIsProcessPayrollOpen(true)} leftIcon={<Wallet className="h-4 w-4" />}>
              {t('finance.process_payroll', 'Process Payroll')}
            </Button>
          </div>
        </div>

        {/* Custom Tabs */}
        <div className="flex overflow-x-auto space-x-1 border-b border-gray-800 scrollbar-hide">
          {[
            { id: 'dashboard', label: t('finance.tab_dashboard', '财务总览'), icon: TrendingUp },
            { id: 'payments', label: t('finance.tab_revenue', '收入 (AR)'), icon: DollarSign },
            { id: 'expenses', label: t('finance.tab_expenses', '支出 (AP)'), icon: Receipt },
            { id: 'payroll', label: t('finance.tab_payroll', '薪资 & 佣金'), icon: UserCheck },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-700'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <>
            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    label={t('finance.net_profit', '净利润')}
                    value={formatCurrency(netProfit)}
                    icon={<TrendingUp className="h-6 w-6 text-emerald-400" />}
                    trend={{ value: 12, label: t('finance.this_month', 'this month') }}
                    color={netProfit >= 0 ? 'emerald' : 'rose'}
                  />
                  <StatCard
                    label={t('finance.total_revenue', '总收入')}
                    value={formatCurrency(totalRevenue)}
                    icon={<DollarSign className="h-6 w-6 text-indigo-400" />}
                    color="indigo"
                  />
                  <StatCard
                    label={t('finance.total_expenses', '总运营支出')}
                    value={formatCurrency(totalExpenses)}
                    icon={<Building className="h-6 w-6 text-amber-400" />}
                    color="orange"
                  />
                  <StatCard
                    label={t('finance.total_payroll', '总薪资 & 佣金')}
                    value={formatCurrency(totalSalaries)}
                    icon={<Wallet className="h-6 w-6 text-purple-400" />}
                    color="violet"
                  />
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card title="Outstanding Balances / Arrears">
                    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="h-5 w-5 text-red-400" />
                        <div>
                          <p className="font-semibold text-red-400">Total Pending Collection</p>
                          <p className="text-sm text-red-400/80">Follow up required</p>
                        </div>
                      </div>
                      <span className="text-xl font-bold text-red-400">{formatCurrency(pendingPayments)}</span>
                    </div>
                    <div className="space-y-3">
                      {safePayments.filter(p => (p.status !== 'paid' && p.payment_status !== 'paid') || (p.remaining_amount && p.remaining_amount > 0)).slice(0, 5).map(p => (
                        <div key={p.id} className="flex justify-between items-center p-3 rounded-lg border border-gray-800 bg-gray-900">
                          <div>
                            <p className="font-medium text-gray-200">{p.profiles?.full_name}</p>
                            <p className="text-xs text-gray-500">Due: {formatDate(p.due_date || p.created_at)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-gray-100">
                              {formatCurrency((p.status !== 'paid' && p.payment_status !== 'paid') ? p.amount : (p.remaining_amount || 0))}
                            </p>
                            <Badge variant="danger" size="sm">
                              {(p.remaining_amount && p.remaining_amount > 0 && p.payment_status === 'paid') ? 'Partial' : 'Overdue'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                      {safePayments.filter(p => (p.status !== 'paid' && p.payment_status !== 'paid') || (p.remaining_amount && p.remaining_amount > 0)).length === 0 && (
                        <p className="text-center text-gray-500 py-4">No outstanding balances.</p>
                      )}
                    </div>
                  </Card>
                  
                  <Card title="Recent Operations Activity">
                    <div className="space-y-4">
                      {safeExpenses.slice(0, 5).map(e => (
                        <div key={e.id} className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
                            <TrendingDown className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-200 truncate">{e.title}</p>
                            <p className="text-xs text-gray-500 capitalize">{e.category}</p>
                          </div>
                          <span className="text-sm font-bold text-gray-300">-{formatCurrency(e.amount)}</span>
                        </div>
                      ))}
                      {safeExpenses.length === 0 && (
                        <p className="text-center text-gray-500 py-4">No expenses recorded yet.</p>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* Payments Tab */}
            {activeTab === 'payments' && (
              <Card>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <Input
                    placeholder="Search students, receipts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    leftIcon={<Search className="h-4 w-4" />}
                    className="sm:max-w-xs"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-400 uppercase bg-gray-900 border-b border-gray-800">
                      <tr>
                        <th className="px-4 py-3">Receipt / Title</th>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Due / Paid Date</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {safePayments.filter(p => p.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())).map((p) => (
                        <tr key={p.id} className="hover:bg-gray-800/50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-200">{p.receipt_no}</p>
                            <p className="text-xs text-gray-500 truncate max-w-[200px]">{p.title}</p>
                          </td>
                          <td className="px-4 py-3 font-medium text-indigo-300">{p.profiles?.full_name}</td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-gray-100">{formatCurrency(p.amount)}</p>
                            {(p.remaining_amount ?? 0) > 0 && <span className="text-xs text-amber-400 block">Remaining: {formatCurrency(p.remaining_amount!)}</span>}
                            {(p.discount_amount ?? 0) > 0 && <span className="text-xs text-emerald-400 block">-{formatCurrency(p.discount_amount!)} discount</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-400">
                            {p.payment_status === 'paid' ? formatDate(p.payment_date || p.created_at) : `Due: ${formatDate(p.due_date || p.created_at)}`}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-2 items-start">
                              <Badge variant={(p.status === 'paid' || p.payment_status === 'paid') ? 'success' : 'danger'}>
                                {(p.payment_status || p.status).toUpperCase()}
                              </Badge>
                              {(p.remaining_amount ?? 0) > 0 && (
                                <Button size="sm" variant="secondary" onClick={() => {
                                  setSelectedPayment(p);
                                  setIsSettlePaymentOpen(true);
                                }}>Settle Balance</Button>
                              )}
                            </div>
                            {p.payment_transactions && p.payment_transactions.length > 0 && (
                              <div className="mt-2 text-xs text-gray-500 border-t border-gray-800 pt-1">
                                {p.payment_transactions.map(tx => (
                                  <div key={tx.id}>• {formatDate(tx.payment_date)}: {formatCurrency(tx.amount)}</div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Expenses Tab */}
            {activeTab === 'expenses' && (
              <Card>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-400 uppercase bg-gray-900 border-b border-gray-800">
                      <tr>
                        <th className="px-4 py-3">Expense Title</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {safeExpenses.map((e) => (
                        <tr key={e.id} className="hover:bg-gray-800/50">
                          <td className="px-4 py-3 font-medium text-gray-200">{e.title}</td>
                          <td className="px-4 py-3"><Badge variant="info" className="capitalize">{e.category}</Badge></td>
                          <td className="px-4 py-3 font-bold text-amber-400">{formatCurrency(e.amount)}</td>
                          <td className="px-4 py-3 text-gray-400">{formatDate(e.date)}</td>
                        </tr>
                      ))}
                      {safeExpenses.length === 0 && (
                        <tr><td colSpan={4} className="text-center py-8 text-gray-500">No operational expenses recorded.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Payroll Tab */}
            {activeTab === 'payroll' && (
              <Card>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-400 uppercase bg-gray-900 border-b border-gray-800">
                      <tr>
                        <th className="px-4 py-3">Staff Member</th>
                        <th className="px-4 py-3">Period</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Base / Comm.</th>
                        <th className="px-4 py-3">Adjustments</th>
                        <th className="px-4 py-3">Net Pay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {safePayroll.map((p) => (
                        <tr key={p.id} className="hover:bg-gray-800/50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-200">{p.profiles?.full_name}</p>
                            <p className="text-xs text-gray-500 capitalize">{p.role}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-400">{p.period}</td>
                          <td className="px-4 py-3">
                            <Badge variant={p.payroll_type === 'commission_based' ? 'purple' : 'info'} size="sm">
                              {p.payroll_type === 'commission_based' ? 'Commission' : 'Fixed'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-gray-400">
                            {p.payroll_type === 'commission_based' ? `Comm: ${formatCurrency(p.commission_amount || 0)}` : `Base: ${formatCurrency(p.base_salary || 0)}`}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span className="text-emerald-400">+{formatCurrency(p.bonus)}</span><br/>
                            <span className="text-red-400">-{formatCurrency(p.deductions)}</span>
                          </td>
                          <td className="px-4 py-3 font-bold text-gray-100">{formatCurrency(p.net_salary)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Settle Payment Modal */}
      <Modal open={isSettlePaymentOpen} onClose={() => { setIsSettlePaymentOpen(false); setSelectedPayment(null); }} title="Settle Remaining Balance">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-gray-800 border border-gray-700">
            <p className="text-sm text-gray-400">Student: <span className="font-medium text-gray-200">{selectedPayment?.profiles?.full_name}</span></p>
            <p className="text-sm text-gray-400">Total Paid So Far: <span className="font-medium text-gray-200">{formatCurrency(selectedPayment?.amount || 0)}</span></p>
            <p className="text-sm text-red-400 mt-1">Remaining Balance: <span className="font-bold text-red-400">{formatCurrency(selectedPayment?.remaining_amount || 0)}</span></p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Amount to Pay Now (EGP)" type="number" value={settleForm.amount} onChange={(e) => setSettleForm({...settleForm, amount: e.target.value})} />
            <Select 
              label="Payment Method" 
              value={settleForm.paymentMethod} 
              onChange={(e) => setSettleForm({...settleForm, paymentMethod: e.target.value as any})}
              options={[
                { label: 'Cash', value: 'cash' },
                { label: 'Credit Card', value: 'card' },
                { label: 'Online / Wallet', value: 'online' }
              ]}
            />
          </div>
          <Button className="w-full mt-4" onClick={() => settlePaymentMutation.mutate()} loading={settlePaymentMutation.isPending} disabled={!settleForm.amount}>
            Process Settlement
          </Button>
        </div>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={isRecordPaymentOpen} onClose={() => setIsRecordPaymentOpen(false)} title="Record New Payment">
        <div className="space-y-4">
          <Select 
            label="Select Student" 
            value={paymentForm.studentId} 
            onChange={(e) => setPaymentForm({...paymentForm, studentId: e.target.value})}
            options={[
              { label: '-- Choose Student --', value: '' },
              ...studentsList.map(s => ({ label: s.full_name, value: s.id }))
            ]}
          />
          <Input label="Payment Title / Description" placeholder="e.g. Sep Tuition Fee" value={paymentForm.title} onChange={(e) => setPaymentForm({...paymentForm, title: e.target.value})} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Paid Amount (EGP)" type="number" value={paymentForm.amount} onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})} />
            <Input label="Remaining (EGP)" type="number" value={paymentForm.remainingAmount} onChange={(e) => setPaymentForm({...paymentForm, remainingAmount: e.target.value})} />
            <Input label="Discount (Optional)" type="number" value={paymentForm.discountAmount} onChange={(e) => setPaymentForm({...paymentForm, discountAmount: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select 
              label="Status" 
              value={paymentForm.status} 
              onChange={(e) => setPaymentForm({...paymentForm, status: e.target.value as any})}
              options={[
                { label: 'Paid', value: 'paid' },
                { label: 'Pending', value: 'pending' },
                { label: 'Overdue', value: 'overdue' }
              ]}
            />
            <Input label="Due Date" type="date" value={paymentForm.dueDate} onChange={(e) => setPaymentForm({...paymentForm, dueDate: e.target.value})} />
          </div>
          <Select 
            label="Payment Method" 
            value={paymentForm.paymentMethod} 
            onChange={(e) => setPaymentForm({...paymentForm, paymentMethod: e.target.value as any})}
            options={[
              { label: 'Cash', value: 'cash' },
              { label: 'Credit Card', value: 'card' },
              { label: 'Online / Wallet', value: 'online' }
            ]}
          />
          <label className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={paymentForm.isInstallment} onChange={(e) => setPaymentForm({...paymentForm, isInstallment: e.target.checked})} className="rounded border-gray-600 bg-gray-800 text-indigo-500 focus:ring-indigo-500" />
            <span className="text-sm text-gray-300">This is an installment payment</span>
          </label>
          <Button className="w-full mt-4" onClick={() => recordPaymentMutation.mutate()} loading={recordPaymentMutation.isPending} disabled={!paymentForm.studentId || !paymentForm.amount}>
            Save Payment Record
          </Button>
        </div>
      </Modal>

      {/* Log Expense Modal */}
      <Modal open={isRecordExpenseOpen} onClose={() => setIsRecordExpenseOpen(false)} title="Log Operational Expense">
        <div className="space-y-4">
          <Input label="Expense Title / Item" placeholder="e.g. Printer Ink, Electricity Bill" value={expenseForm.title} onChange={(e) => setExpenseForm({...expenseForm, title: e.target.value})} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Amount (EGP)" type="number" value={expenseForm.amount} onChange={(e) => setExpenseForm({...expenseForm, amount: e.target.value})} />
            <Select 
              label="Category" 
              value={expenseForm.category} 
              onChange={(e) => setExpenseForm({...expenseForm, category: e.target.value as any})}
              options={[
                { label: 'Rent', value: 'rent' },
                { label: 'Utilities (Water, Electricity)', value: 'utilities' },
                { label: 'Supplies & Equipment', value: 'supplies' },
                { label: 'Marketing & Ads', value: 'marketing' },
                { label: 'Maintenance', value: 'maintenance' },
                { label: 'Other', value: 'other' }
              ]}
            />
          </div>
          <Input label="Date" type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({...expenseForm, date: e.target.value})} />
          <Textarea label="Internal Notes (Optional)" rows={2} value={expenseForm.notes} onChange={(e) => setExpenseForm({...expenseForm, notes: e.target.value})} />
          <Button className="w-full mt-4" onClick={() => recordExpenseMutation.mutate()} loading={recordExpenseMutation.isPending} disabled={!expenseForm.title || !expenseForm.amount}>
            Log Expense
          </Button>
        </div>
      </Modal>

      {/* Process Payroll Modal */}
      <Modal open={isProcessPayrollOpen} onClose={() => setIsProcessPayrollOpen(false)} title="Process Payroll / Commission">
        <div className="space-y-4">
          <Select 
            label="Select Staff Member" 
            value={payrollForm.staffId} 
            onChange={(e) => setPayrollForm({...payrollForm, staffId: e.target.value})}
            options={[
              { label: '-- Choose Staff --', value: '' },
              ...staffList.map(s => ({ label: `${s.full_name} (${s.role})`, value: s.id }))
            ]}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select 
              label="Payroll Type" 
              value={payrollForm.payrollType} 
              onChange={(e) => setPayrollForm({...payrollForm, payrollType: e.target.value as any})}
              options={[
                { label: 'Fixed Salary', value: 'fixed_salary' },
                { label: 'Commission / Percentage', value: 'commission_based' }
              ]}
            />
            <Input label="Period (e.g. Aug 2026)" value={payrollForm.period} onChange={(e) => setPayrollForm({...payrollForm, period: e.target.value})} />
          </div>
          
          {payrollForm.payrollType === 'fixed_salary' ? (
            <Input label="Base Salary (EGP)" type="number" value={payrollForm.baseSalary} onChange={(e) => setPayrollForm({...payrollForm, baseSalary: e.target.value})} />
          ) : (
            <Input label="Commission Amount (EGP)" type="number" value={payrollForm.commissionAmount} onChange={(e) => setPayrollForm({...payrollForm, commissionAmount: e.target.value})} />
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input label="Bonus (+ EGP)" type="number" value={payrollForm.bonus} onChange={(e) => setPayrollForm({...payrollForm, bonus: e.target.value})} />
            <Input label="Deductions (- EGP)" type="number" value={payrollForm.deductions} onChange={(e) => setPayrollForm({...payrollForm, deductions: e.target.value})} />
          </div>
          <Button className="w-full mt-4" onClick={() => processPayrollMutation.mutate()} loading={processPayrollMutation.isPending} disabled={!payrollForm.staffId}>
            Process Payout
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
