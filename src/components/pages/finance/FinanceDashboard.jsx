'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  DollarSign, TrendingUp, CreditCard, Receipt, FileText,
  Search, Plus, Edit2, X, Loader2, RefreshCw, Eye,
  ChevronLeft, ChevronRight, Filter, Calendar, Building2,
  Landmark, ArrowDownToLine, ArrowUpFromLine, BookOpen,
  Scale, PiggyBank, Coins, Clock, AlertTriangle,
  Send, CheckCircle, XCircle, RotateCcw, Settings,
  BarChart3, PieChart as PieChartIcon, Users, Banknote,
  ChevronsUpDown, ChevronDown, Save, Percent, Globe
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// ─── Helpers ────────────────────────────────────────────────────────────────

const currency = (v) => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 });
};

const fmtDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const m2oName = (v) => (Array.isArray(v) ? v[1] : (v || '—'));
const m2oId   = (v) => (Array.isArray(v) ? v[0] : v);

// ─── Shared Components ──────────────────────────────────────────────────────

function StatCard({ title, value, icon: Icon, color = 'blue', subtitle }) {
  const colors = {
    blue:   'from-blue-500 to-blue-600',
    green:  'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    amber:  'from-amber-500 to-amber-600',
    red:    'from-red-500 to-red-600',
    cyan:   'from-cyan-500 to-cyan-600',
    rose:   'from-rose-500 to-rose-600',
    orange: 'from-orange-500 to-orange-600',
  };
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${colors[color]} flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-16 gap-3">
      <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
      <span className="text-gray-400 text-sm">{text}</span>
    </div>
  );
}

function InvoiceStateBadge({ state }) {
  const map = {
    draft:  { label: 'Draft',     bg: 'bg-gray-100',   text: 'text-gray-700' },
    posted: { label: 'Posted',    bg: 'bg-green-100',  text: 'text-green-700' },
    cancel: { label: 'Cancelled', bg: 'bg-red-100',    text: 'text-red-700' },
  };
  const s = map[state] || { label: state, bg: 'bg-gray-100', text: 'text-gray-600' };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>{s.label}</span>;
}

function PaymentStateBadge({ state }) {
  const map = {
    not_paid:   { label: 'Not Paid',    bg: 'bg-red-100',    text: 'text-red-700' },
    in_payment: { label: 'In Payment',  bg: 'bg-yellow-100', text: 'text-yellow-700' },
    paid:       { label: 'Paid',        bg: 'bg-green-100',  text: 'text-green-700' },
    partial:    { label: 'Partial',     bg: 'bg-orange-100', text: 'text-orange-700' },
    reversed:   { label: 'Reversed',    bg: 'bg-purple-100', text: 'text-purple-700' },
  };
  const s = map[state] || { label: state || '—', bg: 'bg-gray-100', text: 'text-gray-600' };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>{s.label}</span>;
}

function Pagination({ offset, limit, total, setOffset }) {
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.ceil(total / limit);
  return (
    <div className="flex items-center justify-between text-sm text-gray-500 pt-4">
      <span>Showing {offset + 1}–{Math.min(offset + limit, total)} of {total}</span>
      <div className="flex gap-2">
        <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}
          className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-3 py-1.5">Page {page} / {pages || 1}</span>
        <button disabled={offset + limit >= total} onClick={() => setOffset(offset + limit)}
          className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// Quick-action button
function ActionBtn({ icon: Icon, label, onClick, color = 'blue' }) {
  const cls = {
    blue:   'bg-blue-500 hover:bg-blue-600',
    green:  'bg-green-500 hover:bg-green-600',
    purple: 'bg-purple-500 hover:bg-purple-600',
    amber:  'bg-amber-500 hover:bg-amber-600',
  };
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm transition-colors ${cls[color]}`}>
      <Icon className="w-4 h-4" /> {label}
    </button>
  );
}

const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1'];

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN DASHBOARD COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function FinanceDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const tabs = [
    { id: 'overview',       label: 'Dashboard',        icon: BarChart3 },
    { id: 'customers',      label: 'Customers',        icon: Users },
    { id: 'vendors',        label: 'Vendors',          icon: Building2 },
    { id: 'banking',        label: 'Banking',          icon: Landmark },
    { id: 'journal-entries',label: 'Journal Entries',   icon: BookOpen },
    { id: 'reporting',      label: 'Reporting',        icon: PieChartIcon },
    { id: 'configuration',  label: 'Configuration',    icon: Settings },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white ${toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Accounting</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Invoices, bills, payments, banking & financial reports — live from Odoo
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-0 -mb-px overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
              }`}>
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview'        && <OverviewTab showToast={showToast} />}
      {activeTab === 'customers'       && <InvoicesTab moveTypes={['out_invoice','out_refund']} label="Customer" showToast={showToast} />}
      {activeTab === 'vendors'         && <InvoicesTab moveTypes={['in_invoice','in_refund']} label="Vendor" showToast={showToast} />}
      {activeTab === 'banking'         && <BankingTab showToast={showToast} />}
      {activeTab === 'journal-entries' && <JournalEntriesTab showToast={showToast} />}
      {activeTab === 'reporting'       && <ReportingTab showToast={showToast} />}
      {activeTab === 'configuration'   && <ConfigurationTab showToast={showToast} />}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB: OVERVIEW  (Dashboard KPIs + Charts)
// ═══════════════════════════════════════════════════════════════════════════════

function OverviewTab({ showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, invRes, payRes] = await Promise.all([
        fetch(`${API}/accounting/dashboard`).then(r => r.json()),
        fetch(`${API}/accounting/invoices?limit=5&state=posted`).then(r => r.json()),
        fetch(`${API}/accounting/payments?limit=5&state=posted`).then(r => r.json()),
      ]);
      if (dashRes.success) setData(dashRes.data);
      if (invRes.success) setRecentInvoices(invRes.data || []);
      if (payRes.success) setRecentPayments(payRes.data || []);
    } catch (e) {
      showToast('Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) return <LoadingSpinner text="Loading accounting dashboard..." />;
  if (!data) return <p className="text-gray-500 text-center py-12">Unable to load dashboard data.</p>;

  // Mock monthly chart data (will be replaced with real aggregates once report endpoint supports monthly)
  const monthlyData = [
    { month: 'Jan', revenue: data.total_revenue * 0.12, expenses: data.total_outstanding_payables * 0.15 },
    { month: 'Feb', revenue: data.total_revenue * 0.14, expenses: data.total_outstanding_payables * 0.12 },
    { month: 'Mar', revenue: data.total_revenue * 0.11, expenses: data.total_outstanding_payables * 0.13 },
    { month: 'Apr', revenue: data.total_revenue * 0.16, expenses: data.total_outstanding_payables * 0.14 },
    { month: 'May', revenue: data.total_revenue * 0.18, expenses: data.total_outstanding_payables * 0.16 },
    { month: 'Jun', revenue: data.total_revenue * 0.15, expenses: data.total_outstanding_payables * 0.15 },
  ].map(r => ({ ...r, revenue: Math.round(r.revenue), expenses: Math.round(r.expenses) }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Receivable" value={currency(data.total_outstanding_receivables)} icon={ArrowDownToLine} color="blue" subtitle={`${data.total_posted_invoices} posted invoices`} />
        <StatCard title="Total Payable" value={currency(data.total_outstanding_payables)} icon={ArrowUpFromLine} color="red" subtitle={`${data.total_posted_bills} posted bills`} />
        <StatCard title="Overdue Invoices" value={data.overdue_invoices_count} icon={AlertTriangle} color="amber" subtitle={currency(data.overdue_invoices_amount)} />
        <StatCard title="Payments (Month)" value={currency(data.payments_this_month)} icon={Banknote} color="green" />
        <StatCard title="Draft Documents" value={data.draft_documents_count} icon={FileText} color="purple" subtitle="Awaiting confirmation" />
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <ActionBtn icon={Plus} label="New Invoice" color="blue" onClick={() => showToast('Switch to Customers tab to create invoices')} />
        <ActionBtn icon={Plus} label="New Bill" color="purple" onClick={() => showToast('Switch to Vendors tab to create bills')} />
        <ActionBtn icon={Banknote} label="Register Payment" color="green" onClick={() => showToast('Select an invoice and click Pay')} />
        <button onClick={() => window.location.reload()} className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue vs Expenses Bar Chart */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Revenue vs Expenses (Monthly)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => currency(v)} />
              <Bar dataKey="revenue" fill="#3B82F6" name="Revenue" radius={[4,4,0,0]} />
              <Bar dataKey="expenses" fill="#EF4444" name="Expenses" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Cash Flow Line Chart */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Cash Flow Trend</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthlyData.map(m => ({ ...m, cashflow: m.revenue - m.expenses }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => currency(v)} />
              <Line type="monotone" dataKey="cashflow" stroke="#10B981" strokeWidth={2} dot={{ r: 4 }} name="Cash Flow" />
              <Line type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={1.5} strokeDasharray="5 5" name="Revenue" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Recent Invoices</h3>
          <div className="space-y-3">
            {recentInvoices.length === 0 && <p className="text-gray-400 text-sm">No recent invoices</p>}
            {recentInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{inv.name || `INV-${inv.id}`}</p>
                  <p className="text-xs text-gray-400">{m2oName(inv.partner_id)} · {fmtDate(inv.invoice_date)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{currency(inv.amount_total)}</p>
                  <PaymentStateBadge state={inv.payment_state} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Recent Payments</h3>
          <div className="space-y-3">
            {recentPayments.length === 0 && <p className="text-gray-400 text-sm">No recent payments</p>}
            {recentPayments.map((pay) => (
              <div key={pay.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{pay.name || `PAY-${pay.id}`}</p>
                  <p className="text-xs text-gray-400">{m2oName(pay.partner_id)} · {fmtDate(pay.date)}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${pay.payment_type === 'inbound' ? 'text-green-600' : 'text-red-600'}`}>
                    {pay.payment_type === 'inbound' ? '+' : '-'}{currency(pay.amount)}
                  </p>
                  <span className="text-xs text-gray-400">{pay.payment_type}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bank Journals */}
      {data.bank_journals && data.bank_journals.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Bank & Cash Journals</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {data.bank_journals.map((j, idx) => (
              <div key={`${j.id}-${idx}`} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Landmark className="w-5 h-5 text-blue-500" />
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{j.name}</span>
                </div>
                <p className="text-xs text-gray-400">Code: {j.code} · Type: {j.type}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB: CUSTOMERS / VENDORS  (reusable for both)
// ═══════════════════════════════════════════════════════════════════════════════

function InvoicesTab({ moveTypes, label, showToast }) {
  const LIMIT = 20;
  const isCustomer = label === 'Customer';
  const baseEndpoint = isCustomer ? 'invoices' : 'bills';

  const [subTab, setSubTab] = useState('invoices');
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [offset, setOffset] = useState(0);

  // Detail view
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create form
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ partner_name: '', invoice_date: '', ref: '', lines: [{ name: '', quantity: 1, price_unit: 0 }] });
  const [saving, setSaving] = useState(false);

  // Payments sub-tab
  const [payments, setPayments] = useState([]);
  const [payTotal, setPayTotal] = useState(0);
  const [payLoading, setPayLoading] = useState(false);
  const [payOffset, setPayOffset] = useState(0);

  // Follow-up sub-tab (customer only)
  const [followups, setFollowups] = useState([]);
  const [followupLoading, setFollowupLoading] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.append('search', search);
      if (stateFilter) params.append('state', stateFilter);
      if (paymentFilter) params.append('payment_state', paymentFilter);
      const res = await fetch(`${API}/accounting/${baseEndpoint}?${params}`);
      const data = await res.json();
      if (data.success) { setRecords(data.data || []); setTotal(data.total || 0); }
    } catch { showToast('Failed to load records', 'error'); }
    finally { setLoading(false); }
  }, [search, stateFilter, paymentFilter, offset, baseEndpoint, showToast]);

  const fetchPayments = useCallback(async () => {
    setPayLoading(true);
    try {
      const ptype = isCustomer ? 'inbound' : 'outbound';
      const params = new URLSearchParams({ payment_type: ptype, offset: payOffset, limit: LIMIT });
      const res = await fetch(`${API}/accounting/payments?${params}`);
      const data = await res.json();
      if (data.success) { setPayments(data.data || []); setPayTotal(data.total || 0); }
    } catch { showToast('Failed to load payments', 'error'); }
    finally { setPayLoading(false); }
  }, [isCustomer, payOffset, showToast]);

  const fetchFollowups = useCallback(async () => {
    setFollowupLoading(true);
    try {
      const res = await fetch(`${API}/accounting/followup?limit=50`);
      const data = await res.json();
      if (data.success) setFollowups(data.data || []);
    } catch { showToast('Failed to load follow-ups', 'error'); }
    finally { setFollowupLoading(false); }
  }, [showToast]);

  useEffect(() => {
    if (subTab === 'invoices') fetchRecords();
    else if (subTab === 'payments') fetchPayments();
    else if (subTab === 'followup') fetchFollowups();
  }, [subTab, fetchRecords, fetchPayments, fetchFollowups]);

  useEffect(() => { setOffset(0); }, [search, stateFilter, paymentFilter]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`${API}/accounting/${baseEndpoint}/${id}`);
      const data = await res.json();
      if (data.success) setSelected(data.data);
    } catch { showToast('Failed to load detail', 'error'); }
    finally { setDetailLoading(false); }
  };

  const postInvoice = async (id) => {
    try {
      const res = await fetch(`${API}/accounting/${baseEndpoint}/${id}/post`, { method: 'POST' });
      const data = await res.json();
      if (data.success) { showToast(`${data.data?.name || 'Document'} posted ✓`); fetchRecords(); setSelected(null); }
      else showToast(data.detail || 'Failed to post', 'error');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const cancelInvoice = async (id) => {
    try {
      const res = await fetch(`${API}/accounting/${baseEndpoint}/${id}/cancel`, { method: 'POST' });
      const data = await res.json();
      if (data.success) { showToast('Cancelled ✓'); fetchRecords(); setSelected(null); }
      else showToast(data.detail || 'Failed', 'error');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const body = {
        move_type: isCustomer ? 'out_invoice' : 'in_invoice',
        partner_name: createForm.partner_name,
        invoice_date: createForm.invoice_date || undefined,
        ref: createForm.ref || undefined,
        lines: createForm.lines.filter(l => l.name),
      };
      const res = await fetch(`${API}/accounting/${baseEndpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) { showToast(`${label} invoice created ✓`); setCreating(false); fetchRecords(); }
      else showToast(data.detail || 'Creation failed', 'error');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const subTabs = [
    { id: 'invoices',  label: isCustomer ? 'Invoices' : 'Bills' },
    { id: 'credit',    label: 'Credit Notes' },
    { id: 'payments',  label: 'Payments' },
    ...(isCustomer ? [{ id: 'followup', label: 'Follow-up' }] : []),
  ];

  // ── Detail View ──
  if (selected) {
    return (
      <div className="space-y-6">
        <button onClick={() => setSelected(null)} className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
          <ChevronLeft className="w-4 h-4" /> Back to list
        </button>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{selected.name || `ID: ${selected.id}`}</h2>
              <p className="text-sm text-gray-500">{m2oName(selected.partner_id)} · {fmtDate(selected.invoice_date)}</p>
            </div>
            <div className="flex items-center gap-3">
              <InvoiceStateBadge state={selected.state} />
              <PaymentStateBadge state={selected.payment_state} />
              {selected.state === 'draft' && (
                <button onClick={() => postInvoice(selected.id)} className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600">
                  <CheckCircle className="w-4 h-4 inline mr-1" /> Post
                </button>
              )}
              {selected.state === 'draft' && (
                <button onClick={() => cancelInvoice(selected.id)} className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600">
                  <XCircle className="w-4 h-4 inline mr-1" /> Cancel
                </button>
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div><p className="text-xs text-gray-400">Untaxed Amount</p><p className="font-semibold">{currency(selected.amount_untaxed)}</p></div>
            <div><p className="text-xs text-gray-400">Tax</p><p className="font-semibold">{currency(selected.amount_tax)}</p></div>
            <div><p className="text-xs text-gray-400">Total</p><p className="font-semibold text-lg">{currency(selected.amount_total)}</p></div>
            <div><p className="text-xs text-gray-400">Amount Due</p><p className="font-semibold text-red-600">{currency(selected.amount_residual)}</p></div>
          </div>

          {/* Due Date / Ref */}
          <div className="grid grid-cols-3 gap-4 mb-6 text-sm">
            <div><p className="text-xs text-gray-400">Due Date</p><p>{fmtDate(selected.invoice_date_due)}</p></div>
            <div><p className="text-xs text-gray-400">Journal</p><p>{m2oName(selected.journal_id)}</p></div>
            <div><p className="text-xs text-gray-400">Reference</p><p>{selected.ref || '—'}</p></div>
          </div>

          {/* Lines */}
          {selected.lines && selected.lines.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Invoice Lines</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium text-gray-500">Description</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-500">Account</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Qty</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Unit Price</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {selected.lines.map((line, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-4 py-2">{line.name || '—'}</td>
                        <td className="px-4 py-2 text-gray-500">{m2oName(line.account_id)}</td>
                        <td className="px-4 py-2 text-right">{line.quantity}</td>
                        <td className="px-4 py-2 text-right">{currency(line.price_unit)}</td>
                        <td className="px-4 py-2 text-right font-medium">{currency(line.price_subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Create Modal ──
  if (creating) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">New {isCustomer ? 'Invoice' : 'Bill'}</h2>
          <button onClick={() => setCreating(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">{isCustomer ? 'Customer' : 'Vendor'} Name</label>
              <input value={createForm.partner_name} onChange={e => setCreateForm(f => ({ ...f, partner_name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" placeholder="e.g. Acme Corp" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Invoice Date</label>
              <input type="date" value={createForm.invoice_date} onChange={e => setCreateForm(f => ({ ...f, invoice_date: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Reference</label>
              <input value={createForm.ref} onChange={e => setCreateForm(f => ({ ...f, ref: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" placeholder="PO-2024-001" />
            </div>
          </div>

          {/* Lines */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">Lines</label>
              <button onClick={() => setCreateForm(f => ({ ...f, lines: [...f.lines, { name: '', quantity: 1, price_unit: 0 }] }))}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1"><Plus className="w-3 h-3" /> Add Line</button>
            </div>
            {createForm.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 mb-2">
                <input value={line.name} onChange={e => { const lines = [...createForm.lines]; lines[i].name = e.target.value; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-6 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" placeholder="Description" />
                <input type="number" value={line.quantity} onChange={e => { const lines = [...createForm.lines]; lines[i].quantity = parseFloat(e.target.value) || 0; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-right" placeholder="Qty" />
                <input type="number" value={line.price_unit} onChange={e => { const lines = [...createForm.lines]; lines[i].price_unit = parseFloat(e.target.value) || 0; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-3 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-right" placeholder="Unit Price" />
                <button onClick={() => { const lines = createForm.lines.filter((_, j) => j !== i); setCreateForm(f => ({ ...f, lines: lines.length ? lines : [{ name: '', quantity: 1, price_unit: 0 }] })); }}
                  className="col-span-1 flex items-center justify-center text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3">
            <button onClick={() => setCreating(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : <Save className="w-4 h-4 inline mr-1" />} Create
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── List View ──
  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex gap-4 border-b border-gray-100 dark:border-gray-800">
        {subTabs.map(st => (
          <button key={st.id} onClick={() => setSubTab(st.id)}
            className={`pb-2 text-sm font-medium border-b-2 transition-colors ${subTab === st.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
            {st.label}
          </button>
        ))}
      </div>

      {/* ── Invoices / Credit Notes Sub-Tab ── */}
      {(subTab === 'invoices' || subTab === 'credit') && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${label.toLowerCase()}s...`}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
            </div>
            <select value={stateFilter} onChange={e => setStateFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm">
              <option value="">All States</option>
              <option value="draft">Draft</option>
              <option value="posted">Posted</option>
              <option value="cancel">Cancelled</option>
            </select>
            <select value={paymentFilter} onChange={e => setPaymentFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm">
              <option value="">All Payment</option>
              <option value="not_paid">Not Paid</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="in_payment">In Payment</option>
            </select>
            <button onClick={() => setCreating(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
              <Plus className="w-4 h-4" /> New {isCustomer ? 'Invoice' : 'Bill'}
            </button>
          </div>

          {loading ? <LoadingSpinner /> : (
            <>
              <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Number</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">{isCustomer ? 'Customer' : 'Vendor'}</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Due Date</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">Total</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">Due</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">Status</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">Payment</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer" onClick={() => openDetail(rec.id)}>
                        <td className="px-4 py-3 font-medium text-blue-600">{rec.name || `#${rec.id}`}</td>
                        <td className="px-4 py-3">{m2oName(rec.partner_id)}</td>
                        <td className="px-4 py-3 text-gray-500">{fmtDate(rec.invoice_date)}</td>
                        <td className="px-4 py-3 text-gray-500">{fmtDate(rec.invoice_date_due)}</td>
                        <td className="px-4 py-3 text-right font-medium">{currency(rec.amount_total)}</td>
                        <td className="px-4 py-3 text-right text-red-600">{currency(rec.amount_residual)}</td>
                        <td className="px-4 py-3 text-center"><InvoiceStateBadge state={rec.state} /></td>
                        <td className="px-4 py-3 text-center"><PaymentStateBadge state={rec.payment_state} /></td>
                        <td className="px-4 py-3 text-center">
                          <Eye className="w-4 h-4 text-gray-400 hover:text-blue-500" />
                        </td>
                      </tr>
                    ))}
                    {records.length === 0 && (
                      <tr><td colSpan={9} className="text-center py-8 text-gray-400">No records found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {total > LIMIT && <Pagination offset={offset} limit={LIMIT} total={total} setOffset={setOffset} />}
            </>
          )}
        </>
      )}

      {/* ── Payments Sub-Tab ── */}
      {subTab === 'payments' && (
        <>
          {payLoading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Partner</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Journal</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-500">Amount</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-500">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {payments.map(pay => (
                    <tr key={pay.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3 font-medium">{pay.name || `#${pay.id}`}</td>
                      <td className="px-4 py-3">{m2oName(pay.partner_id)}</td>
                      <td className="px-4 py-3 text-gray-500">{fmtDate(pay.date)}</td>
                      <td className="px-4 py-3 text-gray-500">{m2oName(pay.journal_id)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{currency(pay.amount)}</td>
                      <td className="px-4 py-3 text-center"><InvoiceStateBadge state={pay.state} /></td>
                    </tr>
                  ))}
                  {payments.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-gray-400">No payments found</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          {payTotal > LIMIT && <Pagination offset={payOffset} limit={LIMIT} total={payTotal} setOffset={setPayOffset} />}
        </>
      )}

      {/* ── Follow-up Sub-Tab (Customer only) ── */}
      {subTab === 'followup' && (
        <>
          {followupLoading ? <LoadingSpinner /> : (
            <div className="space-y-4">
              {followups.length === 0 && <p className="text-center py-8 text-gray-400">No overdue partners</p>}
              {followups.map(fu => (
                <div key={fu.partner_id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold text-gray-800 dark:text-gray-200">{fu.partner_name}</p>
                      <p className="text-xs text-gray-400">{fu.invoice_count} overdue invoice{fu.invoice_count > 1 ? 's' : ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-red-600">{currency(fu.total_overdue)}</p>
                      <button onClick={async () => {
                        try {
                          const res = await fetch(`${API}/accounting/followup/send`, {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ partner_id: fu.partner_id }),
                          });
                          const data = await res.json();
                          showToast(data.message || 'Follow-up sent');
                        } catch (e) { showToast(e.message, 'error'); }
                      }} className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1">
                        <Send className="w-3 h-3" /> Send Reminder
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {fu.invoices?.map(inv => (
                      <div key={inv.id} className="flex items-center justify-between text-sm py-1 border-t border-gray-100 dark:border-gray-800">
                        <span className="text-blue-600 cursor-pointer hover:underline" onClick={() => openDetail(inv.id)}>{inv.name}</span>
                        <span className="text-gray-400">Due {fmtDate(inv.due_date)}</span>
                        <span className="font-medium text-red-600">{currency(inv.amount_residual)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB: BANKING
// ═══════════════════════════════════════════════════════════════════════════════

function BankingTab({ showToast }) {
  const [stmtLines, setStmtLines] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reconFilter, setReconFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const LIMIT = 30;

  const fetchLines = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (reconFilter !== '') params.append('reconciled', reconFilter);
      const res = await fetch(`${API}/accounting/bank/statements?${params}`);
      const data = await res.json();
      if (data.success) { setStmtLines(data.data || []); setTotal(data.total || 0); }
    } catch { showToast('Failed to load bank statements', 'error'); }
    finally { setLoading(false); }
  }, [offset, reconFilter, showToast]);

  useEffect(() => { fetchLines(); }, [fetchLines]);

  const reconcile = async (lineId) => {
    try {
      const res = await fetch(`${API}/accounting/bank/reconcile`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statement_line_id: lineId, move_line_ids: [] }),
      });
      const data = await res.json();
      if (data.success) { showToast('Reconciled ✓'); fetchLines(); }
      else showToast(data.detail || 'Reconciliation failed', 'error');
    } catch (e) { showToast(e.message, 'error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select value={reconFilter} onChange={e => setReconFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm">
          <option value="">All Lines</option>
          <option value="false">Unreconciled</option>
          <option value="true">Reconciled</option>
        </select>
        <button onClick={fetchLines} className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Reference</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Partner</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Journal</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Amount</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Reconciled</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {stmtLines.map(line => (
                <tr key={line.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 text-gray-500">{fmtDate(line.date)}</td>
                  <td className="px-4 py-3 font-medium">{line.payment_ref || '—'}</td>
                  <td className="px-4 py-3">{m2oName(line.partner_id)}</td>
                  <td className="px-4 py-3 text-gray-500">{m2oName(line.journal_id)}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${line.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {currency(line.amount)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {line.is_reconciled
                      ? <CheckCircle className="w-4 h-4 text-green-500 inline" />
                      : <XCircle className="w-4 h-4 text-gray-300 inline" />}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {!line.is_reconciled && (
                      <button onClick={() => reconcile(line.id)} className="text-xs text-blue-600 hover:underline">
                        Reconcile
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {stmtLines.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-gray-400">No bank statement lines</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {total > LIMIT && <Pagination offset={offset} limit={LIMIT} total={total} setOffset={setOffset} />}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB: JOURNAL ENTRIES
// ═══════════════════════════════════════════════════════════════════════════════

function JournalEntriesTab({ showToast }) {
  const LIMIT = 20;
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createForm, setCreateForm] = useState({
    journal_name: 'Miscellaneous',
    date: '',
    ref: '',
    lines: [
      { account_code: '', name: '', debit: 0, credit: 0 },
      { account_code: '', name: '', debit: 0, credit: 0 },
    ]
  });

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.append('search', search);
      if (stateFilter) params.append('state', stateFilter);
      const res = await fetch(`${API}/accounting/journal-entries?${params}`);
      const data = await res.json();
      if (data.success) { setEntries(data.data || []); setTotal(data.total || 0); }
    } catch { showToast('Failed to load journal entries', 'error'); }
    finally { setLoading(false); }
  }, [search, stateFilter, offset, showToast]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);
  useEffect(() => { setOffset(0); }, [search, stateFilter]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`${API}/accounting/journal-entries/${id}`);
      const data = await res.json();
      if (data.success) setSelected(data.data);
    } catch { showToast('Failed to load entry', 'error'); }
    finally { setDetailLoading(false); }
  };

  const postEntry = async (id) => {
    try {
      const res = await fetch(`${API}/accounting/journal-entries/${id}/post`, { method: 'POST' });
      const data = await res.json();
      if (data.success) { showToast('Entry posted ✓'); fetchEntries(); setSelected(null); }
      else showToast(data.detail || 'Failed', 'error');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/accounting/journal-entries`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          journal_name: createForm.journal_name,
          date: createForm.date || undefined,
          ref: createForm.ref || undefined,
          lines: createForm.lines.filter(l => l.account_code && (l.debit || l.credit)),
        }),
      });
      const data = await res.json();
      if (data.success) { showToast('Journal entry created ✓'); setCreating(false); fetchEntries(); }
      else showToast(data.detail || 'Creation failed', 'error');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  // Detail
  if (selected) {
    return (
      <div className="space-y-6">
        <button onClick={() => setSelected(null)} className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{selected.name || `Entry #${selected.id}`}</h2>
              <p className="text-sm text-gray-500">{m2oName(selected.journal_id)} · {fmtDate(selected.date)}</p>
            </div>
            <div className="flex items-center gap-3">
              <InvoiceStateBadge state={selected.state} />
              {selected.state === 'draft' && (
                <button onClick={() => postEntry(selected.id)} className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600">
                  <CheckCircle className="w-4 h-4 inline mr-1" /> Post
                </button>
              )}
            </div>
          </div>
          {selected.ref && <p className="text-sm text-gray-500 mb-4">Ref: {selected.ref}</p>}
          {selected.lines && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium text-gray-500">Account</th>
                    <th className="text-left px-4 py-2 font-medium text-gray-500">Label</th>
                    <th className="text-left px-4 py-2 font-medium text-gray-500">Partner</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500">Debit</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500">Credit</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {selected.lines.map((l, i) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-2">{m2oName(l.account_id)}</td>
                      <td className="px-4 py-2">{l.name || '—'}</td>
                      <td className="px-4 py-2 text-gray-500">{m2oName(l.partner_id)}</td>
                      <td className="px-4 py-2 text-right">{l.debit ? currency(l.debit) : '—'}</td>
                      <td className="px-4 py-2 text-right">{l.credit ? currency(l.credit) : '—'}</td>
                      <td className="px-4 py-2 text-right font-medium">{currency(l.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Create form
  if (creating) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">New Journal Entry</h2>
          <button onClick={() => setCreating(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Journal</label>
              <input value={createForm.journal_name} onChange={e => setCreateForm(f => ({ ...f, journal_name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" placeholder="Miscellaneous" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
              <input type="date" value={createForm.date} onChange={e => setCreateForm(f => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Reference</label>
              <input value={createForm.ref} onChange={e => setCreateForm(f => ({ ...f, ref: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">Debit / Credit Lines</label>
              <button onClick={() => setCreateForm(f => ({ ...f, lines: [...f.lines, { account_code: '', name: '', debit: 0, credit: 0 }] }))}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1"><Plus className="w-3 h-3" /> Add Line</button>
            </div>
            {createForm.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 mb-2">
                <input value={line.account_code} onChange={e => { const lines = [...createForm.lines]; lines[i].account_code = e.target.value; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-3 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" placeholder="Acct Code" />
                <input value={line.name} onChange={e => { const lines = [...createForm.lines]; lines[i].name = e.target.value; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-4 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" placeholder="Label" />
                <input type="number" value={line.debit || ''} onChange={e => { const lines = [...createForm.lines]; lines[i].debit = parseFloat(e.target.value) || 0; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-right" placeholder="Debit" />
                <input type="number" value={line.credit || ''} onChange={e => { const lines = [...createForm.lines]; lines[i].credit = parseFloat(e.target.value) || 0; setCreateForm(f => ({ ...f, lines })); }}
                  className="col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-right" placeholder="Credit" />
                <button onClick={() => { const lines = createForm.lines.filter((_, j) => j !== i); setCreateForm(f => ({ ...f, lines: lines.length >= 2 ? lines : [...lines, { account_code: '', name: '', debit: 0, credit: 0 }] })); }}
                  className="col-span-1 flex items-center justify-center text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
              </div>
            ))}
            <div className="text-xs text-gray-400 mt-1">
              Total Debit: {currency(createForm.lines.reduce((s, l) => s + (l.debit || 0), 0))} |
              Total Credit: {currency(createForm.lines.reduce((s, l) => s + (l.credit || 0), 0))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button onClick={() => setCreating(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : <Save className="w-4 h-4 inline mr-1" />} Create
            </button>
          </div>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search entries..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
        </div>
        <select value={stateFilter} onChange={e => setStateFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm">
          <option value="">All States</option>
          <option value="draft">Draft</option>
          <option value="posted">Posted</option>
        </select>
        <button onClick={() => setCreating(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
          <Plus className="w-4 h-4" /> New Entry
        </button>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Number</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Journal</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Reference</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Total</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {entries.map(e => (
                <tr key={e.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer" onClick={() => openDetail(e.id)}>
                  <td className="px-4 py-3 font-medium text-blue-600">{e.name || `#${e.id}`}</td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(e.date || e.invoice_date)}</td>
                  <td className="px-4 py-3">{m2oName(e.journal_id)}</td>
                  <td className="px-4 py-3 text-gray-500">{e.ref || '—'}</td>
                  <td className="px-4 py-3 text-right font-medium">{currency(e.amount_total)}</td>
                  <td className="px-4 py-3 text-center"><InvoiceStateBadge state={e.state} /></td>
                  <td className="px-4 py-3 text-center"><Eye className="w-4 h-4 text-gray-400" /></td>
                </tr>
              ))}
              {entries.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-gray-400">No journal entries</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {total > LIMIT && <Pagination offset={offset} limit={LIMIT} total={total} setOffset={setOffset} />}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB: REPORTING
// ═══════════════════════════════════════════════════════════════════════════════

function ReportingTab({ showToast }) {
  const [report, setReport] = useState('pl');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const reports = [
    { id: 'pl',              label: 'Profit & Loss' },
    { id: 'bs',              label: 'Balance Sheet' },
    { id: 'tb',              label: 'Trial Balance' },
    { id: 'gl',              label: 'General Ledger' },
    { id: 'partner-ledger',  label: 'Partner Ledger' },
    { id: 'aged-receivable', label: 'Aged Receivable' },
    { id: 'aged-payable',    label: 'Aged Payable' },
    { id: 'tax-report',      label: 'Tax Report' },
    { id: 'analytic',        label: 'Analytic Report' },
    { id: 'budget-analysis', label: 'Budget Analysis' },
  ];

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo)   params.append('date_to', dateTo);
      const res = await fetch(`${API}/accounting/reports/${report}?${params}`);
      const d = await res.json();
      if (d.success) setData(d);
      else showToast(d.detail || 'Report failed', 'error');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setLoading(false); }
  }, [report, dateFrom, dateTo, showToast]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  return (
    <div className="space-y-6">
      {/* Report Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <select value={report} onChange={e => setReport(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-medium">
          {reports.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-400">From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-400">To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
        </div>
        <button onClick={fetchReport} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
          <BarChart3 className="w-4 h-4" /> Generate
        </button>
      </div>

      {loading ? <LoadingSpinner text="Generating report..." /> : data && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">

          {/* ── Profit & Loss ── */}
          {report === 'pl' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Profit & Loss</h3>
              <p className="text-sm text-gray-400">{data.date_from} — {data.date_to}</p>
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-sm text-gray-500">Total Income</p>
                  <p className="text-2xl font-bold text-green-600">{currency(data.data.total_income)}</p>
                </div>
                <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <p className="text-sm text-gray-500">Total Expense</p>
                  <p className="text-2xl font-bold text-red-600">{currency(data.data.total_expense)}</p>
                </div>
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm text-gray-500">Net Profit</p>
                  <p className={`text-2xl font-bold ${data.data.net_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {currency(data.data.net_profit)}
                  </p>
                </div>
              </div>
              {/* Income breakdown */}
              {data.data.income_by_account && Object.keys(data.data.income_by_account).length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-gray-600 mb-2">Income by Account</h4>
                  {Object.entries(data.data.income_by_account).map(([acct, amt]) => (
                    <div key={acct} className="flex justify-between text-sm py-1 border-b border-gray-100 dark:border-gray-800">
                      <span className="text-gray-700 dark:text-gray-300">{acct}</span>
                      <span className="font-medium text-green-600">{currency(Math.abs(amt))}</span>
                    </div>
                  ))}
                </div>
              )}
              {data.data.expense_by_account && Object.keys(data.data.expense_by_account).length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-gray-600 mb-2">Expenses by Account</h4>
                  {Object.entries(data.data.expense_by_account).map(([acct, amt]) => (
                    <div key={acct} className="flex justify-between text-sm py-1 border-b border-gray-100 dark:border-gray-800">
                      <span className="text-gray-700 dark:text-gray-300">{acct}</span>
                      <span className="font-medium text-red-600">{currency(Math.abs(amt))}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Balance Sheet ── */}
          {report === 'bs' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Balance Sheet</h3>
              <p className="text-sm text-gray-400">As of {data.date_to}</p>
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm text-gray-500">Total Assets</p>
                  <p className="text-2xl font-bold text-blue-600">{currency(data.data.total_assets)}</p>
                </div>
                <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <p className="text-sm text-gray-500">Total Liabilities</p>
                  <p className="text-2xl font-bold text-red-600">{currency(data.data.total_liabilities)}</p>
                </div>
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-sm text-gray-500">Total Equity</p>
                  <p className="text-2xl font-bold text-green-600">{currency(data.data.total_equity)}</p>
                </div>
              </div>
              <div className="text-sm text-gray-400 text-center mt-2">
                Balance check (Assets - Liabilities - Equity): {currency(data.data.check)}
              </div>
            </div>
          )}

          {/* ── Trial Balance ── */}
          {report === 'tb' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Trial Balance</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium text-gray-500">Account</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Debit</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Credit</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {(Array.isArray(data.data) ? data.data : []).map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-4 py-2">{row.account_name}</td>
                        <td className="px-4 py-2 text-right">{currency(row.debit)}</td>
                        <td className="px-4 py-2 text-right">{currency(row.credit)}</td>
                        <td className="px-4 py-2 text-right font-medium">{currency(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-100 dark:bg-gray-800 font-semibold">
                    <tr>
                      <td className="px-4 py-2">Total</td>
                      <td className="px-4 py-2 text-right">{currency(data.total_debit)}</td>
                      <td className="px-4 py-2 text-right">{currency(data.total_credit)}</td>
                      <td className="px-4 py-2 text-right">{currency((data.total_debit || 0) - (data.total_credit || 0))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* ── General Ledger ── */}
          {report === 'gl' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">General Ledger</h3>
              <p className="text-sm text-gray-400">{data.total} entries · Debit: {currency(data.total_debit)} · Credit: {currency(data.total_credit)}</p>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Date</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Entry</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Account</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Label</th>
                      <th className="text-right px-3 py-2 font-medium text-gray-500">Debit</th>
                      <th className="text-right px-3 py-2 font-medium text-gray-500">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {(Array.isArray(data.data) ? data.data : []).slice(0, 200).map((l, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-3 py-1.5 text-gray-500">{fmtDate(l.date)}</td>
                        <td className="px-3 py-1.5 text-blue-600">{m2oName(l.move_id)}</td>
                        <td className="px-3 py-1.5">{m2oName(l.account_id)}</td>
                        <td className="px-3 py-1.5 text-gray-500">{l.name || '—'}</td>
                        <td className="px-3 py-1.5 text-right">{l.debit ? currency(l.debit) : ''}</td>
                        <td className="px-3 py-1.5 text-right">{l.credit ? currency(l.credit) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Partner Ledger ── */}
          {report === 'partner-ledger' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Partner Ledger</h3>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Date</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Partner</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Entry</th>
                      <th className="text-right px-3 py-2 font-medium text-gray-500">Debit</th>
                      <th className="text-right px-3 py-2 font-medium text-gray-500">Credit</th>
                      <th className="text-right px-3 py-2 font-medium text-gray-500">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {(Array.isArray(data.data) ? data.data : []).slice(0, 200).map((l, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-3 py-1.5 text-gray-500">{fmtDate(l.date)}</td>
                        <td className="px-3 py-1.5">{m2oName(l.partner_id)}</td>
                        <td className="px-3 py-1.5 text-blue-600">{m2oName(l.move_id)}</td>
                        <td className="px-3 py-1.5 text-right">{l.debit ? currency(l.debit) : ''}</td>
                        <td className="px-3 py-1.5 text-right">{l.credit ? currency(l.credit) : ''}</td>
                        <td className="px-3 py-1.5 text-right font-medium">{currency(l.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Aged Receivable / Payable ── */}
          {(report === 'aged-receivable' || report === 'aged-payable') && data.summary && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">{report === 'aged-receivable' ? 'Aged Receivable' : 'Aged Payable'}</h3>
              <p className="text-sm text-gray-400">Total Outstanding: {currency(data.total_outstanding)}</p>
              {/* Aging buckets bar */}
              <div className="grid grid-cols-5 gap-3 mt-4">
                {[
                  { key: 'current', label: 'Current', color: 'bg-green-100 text-green-700' },
                  { key: '0_30', label: '0-30 days', color: 'bg-yellow-100 text-yellow-700' },
                  { key: '31_60', label: '31-60 days', color: 'bg-orange-100 text-orange-700' },
                  { key: '61_90', label: '61-90 days', color: 'bg-red-100 text-red-700' },
                  { key: 'over_90', label: '90+ days', color: 'bg-red-200 text-red-800' },
                ].map(b => (
                  <div key={b.key} className={`text-center p-3 rounded-lg ${b.color}`}>
                    <p className="text-xs font-medium">{b.label}</p>
                    <p className="text-lg font-bold">{currency(data.summary[b.key])}</p>
                  </div>
                ))}
              </div>
              {/* Aging chart */}
              <div className="mt-4">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={[
                    { name: 'Current', value: data.summary.current },
                    { name: '0-30', value: data.summary['0_30'] },
                    { name: '31-60', value: data.summary['31_60'] },
                    { name: '61-90', value: data.summary['61_90'] },
                    { name: '90+', value: data.summary.over_90 },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={v => currency(v)} />
                    <Bar dataKey="value" radius={[4,4,0,0]}>
                      {[0,1,2,3,4].map(i => <Cell key={i} fill={CHART_COLORS[i]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── Tax Report ── */}
          {report === 'tax-report' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Tax Report</h3>
              <p className="text-sm text-gray-400">Total Tax: {currency(data.total_tax)}</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium text-gray-500">Tax</th>
                      <th className="text-right px-4 py-2 font-medium text-gray-500">Tax Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {(Array.isArray(data.data) ? data.data : []).map((t, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2">{t.tax_name}</td>
                        <td className="px-4 py-2 text-right font-medium">{currency(Math.abs(t.tax_amount))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Analytic Report ── */}
          {report === 'analytic' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Analytic Report</h3>
              <p className="text-sm text-gray-400">{data.count} lines · Total: {currency(data.total_amount)}</p>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Date</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Account</th>
                      <th className="text-left px-3 py-2 font-medium text-gray-500">Description</th>
                      <th className="text-right px-3 py-2 font-medium text-gray-500">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {(Array.isArray(data.data) ? data.data : []).slice(0, 200).map((l, i) => (
                      <tr key={i}>
                        <td className="px-3 py-1.5 text-gray-500">{fmtDate(l.date)}</td>
                        <td className="px-3 py-1.5">{m2oName(l.account_id)}</td>
                        <td className="px-3 py-1.5 text-gray-500">{l.name || '—'}</td>
                        <td className="px-3 py-1.5 text-right font-medium">{currency(l.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Budget Analysis ── */}
          {report === 'budget-analysis' && data.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">Budget Analysis</h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-xs text-gray-500">Planned</p>
                  <p className="text-lg font-bold text-blue-600">{currency(data.total_planned)}</p>
                </div>
                <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-xs text-gray-500">Actual</p>
                  <p className="text-lg font-bold text-green-600">{currency(data.total_practical)}</p>
                </div>
                <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <p className="text-xs text-gray-500">Theoretical</p>
                  <p className="text-lg font-bold text-purple-600">{currency(data.total_theoretical)}</p>
                </div>
                <div className={`text-center p-3 rounded-lg ${data.variance >= 0 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-green-50 dark:bg-green-900/20'}`}>
                  <p className="text-xs text-gray-500">Variance</p>
                  <p className={`text-lg font-bold ${data.variance >= 0 ? 'text-red-600' : 'text-green-600'}`}>{currency(data.variance)}</p>
                </div>
              </div>
              {(Array.isArray(data.data) ? data.data : []).length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="text-left px-4 py-2 font-medium text-gray-500">Analytic Account</th>
                        <th className="text-right px-4 py-2 font-medium text-gray-500">Planned</th>
                        <th className="text-right px-4 py-2 font-medium text-gray-500">Actual</th>
                        <th className="text-right px-4 py-2 font-medium text-gray-500">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {data.data.map((row, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2">{m2oName(row.analytic_account_id)}</td>
                          <td className="px-4 py-2 text-right">{currency(row.planned_amount)}</td>
                          <td className="px-4 py-2 text-right">{currency(row.practical_amount)}</td>
                          <td className="px-4 py-2 text-right">{(row.percentage || 0).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB: CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

function ConfigurationTab({ showToast }) {
  const [section, setSection] = useState('coa');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const LIMIT = 50;

  const sections = [
    { id: 'coa',              label: 'Chart of Accounts',  endpoint: 'coa' },
    { id: 'taxes',            label: 'Taxes',              endpoint: 'taxes' },
    { id: 'fiscal-positions', label: 'Fiscal Positions',   endpoint: 'fiscal-positions' },
    { id: 'payment-terms',    label: 'Payment Terms',      endpoint: 'payment-terms' },
    { id: 'currencies',       label: 'Currencies',         endpoint: 'currencies' },
    { id: 'analytic-plans',   label: 'Analytic Plans',     endpoint: 'analytic/plans' },
    { id: 'analytic-accts',   label: 'Analytic Accounts',  endpoint: 'analytic/accounts' },
    { id: 'assets',           label: 'Asset Models',       endpoint: 'assets' },
    { id: 'budgets',          label: 'Budgets',            endpoint: 'budgets' },
    { id: 'deferred',         label: 'Deferred Rev/Exp',   endpoint: 'deferred' },
  ];

  const active = sections.find(s => s.id === section) || sections[0];

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.append('search', search);
      const res = await fetch(`${API}/accounting/${active.endpoint}?${params}`);
      const data = await res.json();
      if (data.success) { setRecords(data.data || []); setTotal(data.total || 0); }
    } catch { showToast('Failed to load ' + active.label, 'error'); }
    finally { setLoading(false); }
  }, [active.endpoint, active.label, offset, search, showToast]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);
  useEffect(() => { setOffset(0); setRecords([]); }, [section, search]);

  // Build columns based on section
  const getColumns = () => {
    switch (section) {
      case 'coa': return [
        { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' },
        { key: 'account_type', label: 'Type' },
        { key: 'reconcile', label: 'Reconcile', render: v => v ? '✓' : '' },
      ];
      case 'taxes': return [
        { key: 'name', label: 'Name' }, { key: 'type_tax_use', label: 'Scope' },
        { key: 'amount_type', label: 'Type' },
        { key: 'amount', label: 'Amount', align: 'right', render: v => `${v}%` },
        { key: 'active', label: 'Active', render: v => v ? '✓' : '✗' },
      ];
      case 'fiscal-positions': return [
        { key: 'name', label: 'Name' },
        { key: 'auto_apply', label: 'Auto Apply', render: v => v ? '✓' : '' },
        { key: 'country_id', label: 'Country', render: m2oName },
      ];
      case 'payment-terms': return [
        { key: 'name', label: 'Name' }, { key: 'note', label: 'Description' },
      ];
      case 'currencies': return [
        { key: 'name', label: 'Code' }, { key: 'full_name', label: 'Name' },
        { key: 'symbol', label: 'Symbol' },
        { key: 'active', label: 'Active', render: v => v ? '✓' : '✗' },
      ];
      case 'analytic-plans': return [
        { key: 'name', label: 'Name' }, { key: 'code', label: 'Code' },
        { key: 'default_applicability', label: 'Applicability' },
      ];
      case 'analytic-accts': return [
        { key: 'name', label: 'Name' }, { key: 'code', label: 'Code' },
        { key: 'plan_id', label: 'Plan', render: m2oName },
        { key: 'balance', label: 'Balance', align: 'right', render: v => currency(v) },
      ];
      case 'assets': return [
        { key: 'name', label: 'Name' }, { key: 'state', label: 'State' },
        { key: 'original_value', label: 'Value', align: 'right', render: v => currency(v) },
        { key: 'book_value', label: 'Book Value', align: 'right', render: v => currency(v) },
        { key: 'method', label: 'Method' },
      ];
      case 'budgets': return [
        { key: 'name', label: 'Name' }, { key: 'state', label: 'State' },
        { key: 'date_from', label: 'From', render: fmtDate },
        { key: 'date_to', label: 'To', render: fmtDate },
      ];
      case 'deferred': return [
        { key: 'name', label: 'Name' }, { key: 'state', label: 'State' },
        { key: 'date_start', label: 'Start', render: fmtDate },
        { key: 'date_end', label: 'End', render: fmtDate },
        { key: 'amount_total', label: 'Amount', align: 'right', render: v => currency(v) },
      ];
      default: return [{ key: 'name', label: 'Name' }];
    }
  };

  const columns = getColumns();

  return (
    <div className="space-y-4">
      {/* Section pills */}
      <div className="flex flex-wrap gap-2">
        {sections.map(s => (
          <button key={s.id} onClick={() => setSection(s.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              section === s.id
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
            }`}>
            {s.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${active.label.toLowerCase()}...`}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" />
        </div>
        <button onClick={fetchRecords} className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner /> : (
        <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {columns.map(col => (
                  <th key={col.key} className={`${col.align === 'right' ? 'text-right' : 'text-left'} px-4 py-3 font-medium text-gray-500`}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {records.map((rec, i) => (
                <tr key={rec.id || i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  {columns.map(col => (
                    <td key={col.key} className={`${col.align === 'right' ? 'text-right' : 'text-left'} px-4 py-2.5`}>
                      {col.render ? col.render(rec[col.key]) : (rec[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
              {records.length === 0 && (
                <tr><td colSpan={columns.length} className="text-center py-8 text-gray-400">No {active.label.toLowerCase()} found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {total > LIMIT && <Pagination offset={offset} limit={LIMIT} total={total} setOffset={setOffset} />}
    </div>
  );
}
