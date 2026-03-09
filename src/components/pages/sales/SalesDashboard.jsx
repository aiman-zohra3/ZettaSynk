'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShoppingCart, Package, Tag, FileText, Search,
  Plus, Edit2, Trash2, X, Check, Loader2,
  RefreshCw, Eye, ChevronLeft, ChevronRight,
  DollarSign, BarChart3, Users, AlertTriangle,
  Save, MoreHorizontal, Filter, ExternalLink, ImageIcon
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// ─── Helpers ────────────────────────────────────────────────────────────────
function StatusBadge({ state }) {
  const map = {
    draft: { label: 'Quotation', bg: 'bg-sky-100', text: 'text-sky-700' },
    sent: { label: 'Sent', bg: 'bg-indigo-100', text: 'text-indigo-700' },
    sale: { label: 'Sales Order', bg: 'bg-green-100', text: 'text-green-700' },
    done: { label: 'Locked', bg: 'bg-gray-200', text: 'text-gray-700' },
    cancel: { label: 'Cancelled', bg: 'bg-red-100', text: 'text-red-700' },
  };
  const s = map[state] || { label: state, bg: 'bg-gray-100', text: 'text-gray-600' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, color = 'blue', subtitle }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    amber: 'from-amber-500 to-amber-600',
    rose: 'from-rose-500 to-rose-600',
    cyan: 'from-cyan-500 to-cyan-600',
  };
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow">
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
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
      <span className="text-gray-500 dark:text-gray-400">{text}</span>
    </div>
  );
}

function currency(val) {
  if (val == null) return '—';
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', minimumFractionDigits: 2 }).format(val);
}

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function displayName(field) {
  if (!field) return '—';
  if (Array.isArray(field)) return field[1] || '—';
  return String(field);
}

// Renders a product image from base64 or shows a placeholder
function ProductImage({ b64, size = 10, className = '' }) {
  if (b64) {
    return (
      <img
        src={`data:image/png;base64,${b64}`}
        alt="product"
        className={`w-${size} h-${size} object-cover rounded-lg border border-gray-200 dark:border-gray-700 ${className}`}
      />
    );
  }
  return (
    <div className={`w-${size} h-${size} rounded-lg border border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center bg-gray-50 dark:bg-gray-800 ${className}`}>
      <ImageIcon className="w-5 h-5 text-gray-300 dark:text-gray-600" />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function SalesDashboard() {
  const [activeTab, setActiveTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Fetch stats
  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    setStatsLoading(true);
    try {
      const res = await fetch(`${API}/sales/stats`);
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error('Stats error:', e);
    } finally {
      setStatsLoading(false);
    }
  }

  const tabs = [
    { id: 'orders', label: 'Orders & Quotations', icon: ShoppingCart },
    { id: 'products', label: 'Product Master', icon: Package },
    { id: 'pricelists', label: 'Pricelists & Logic', icon: Tag },
    { id: 'billing', label: 'Billing & Upsell', icon: FileText },
  ];

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium
          ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sales</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage orders, products, pricelists, and invoicing — synced live with Odoo
          </p>
        </div>
        <button
          onClick={() => { fetchStats(); }}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Stats Row */}
      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 mb-3" />
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16" />
            </div>
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="Quotations" value={stats.total_quotations} icon={FileText} color="blue" />
          <StatCard title="Sales Orders" value={stats.total_orders} icon={ShoppingCart} color="green" />
          <StatCard title="Revenue" value={currency(stats.total_revenue)} icon={DollarSign} color="purple" />
          <StatCard title="Products" value={stats.total_products} icon={Package} color="amber" />
          <StatCard title="Customers" value={stats.total_customers} icon={Users} color="cyan" />
          <StatCard title="To Invoice" value={stats.to_invoice} icon={AlertTriangle} color="rose" />
        </div>
      ) : null}

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'orders' && <OrdersTab showToast={showToast} onMutate={fetchStats} />}
      {activeTab === 'products' && <ProductsTab showToast={showToast} onMutate={fetchStats} />}
      {activeTab === 'pricelists' && <PricelistsTab showToast={showToast} />}
      {activeTab === 'billing' && <BillingTab showToast={showToast} />}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB 1 — ORDERS & QUOTATIONS
// ═══════════════════════════════════════════════════════════════════════════════
function OrdersTab({ showToast, onMutate }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const LIMIT = 20;

  // Detail view
  const [viewOrder, setViewOrder] = useState(null);
  const [viewLines, setViewLines] = useState([]);
  const [viewLoading, setViewLoading] = useState(false);

  // Create
  const [creating, setCreating] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [createForm, setCreateForm] = useState({ partner_id: null, lines: [], note: '' });
  const [newLine, setNewLine] = useState({ product_id: '', qty: 1, price: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchOrders(); }, [search, stateFilter, offset]);

  async function fetchOrders() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.set('search', search);
      if (stateFilter) params.set('state', stateFilter);
      const res = await fetch(`${API}/sales/orders?${params}`);
      const data = await res.json();
      setOrders(data.orders || []);
      setTotal(data.total || 0);
    } catch (e) {
      showToast('error', 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }

  async function handleViewOrder(orderId) {
    setViewLoading(true);
    try {
      const res = await fetch(`${API}/sales/orders/${orderId}`);
      const data = await res.json();
      setViewOrder(data);
      setViewLines(data.lines || []);
    } catch (e) {
      showToast('error', 'Failed to load order details');
    } finally {
      setViewLoading(false);
    }
  }

  async function handleDeleteOrder(orderId, name) {
    if (!confirm(`Delete order ${name}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API}/sales/orders/${orderId}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Delete failed');
      }
      showToast('success', `Order ${name} deleted`);
      fetchOrders();
      onMutate?.();
    } catch (e) {
      showToast('error', e.message);
    }
  }

  // Fetch customers + products for create form
  async function openCreateForm() {
    setCreating(true);
    setCreateForm({ partner_id: null, lines: [], note: '' });
    try {
      const [custRes, prodRes] = await Promise.all([
        fetch(`${API}/sales/customers?limit=100`),
        fetch(`${API}/sales/products?sale_ok=true&limit=200`),
      ]);
      const custData = await custRes.json();
      const prodData = await prodRes.json();
      setCustomers(custData.customers || []);
      setProducts(prodData.products || []);
    } catch (e) {
      showToast('error', 'Failed to load form data');
    }
  }

  function addLineToForm() {
    if (!newLine.product_id) return;
    const prod = products.find(p => p.id === parseInt(newLine.product_id));
    setCreateForm(prev => ({
      ...prev,
      lines: [...prev.lines, {
        product_id: parseInt(newLine.product_id),
        product_name: prod?.name || `Product #${newLine.product_id}`,
        product_uom_qty: parseFloat(newLine.qty) || 1,
        price_unit: newLine.price ? parseFloat(newLine.price) : prod?.list_price || 0,
      }],
    }));
    setNewLine({ product_id: '', qty: 1, price: '' });
  }

  function removeLineFromForm(idx) {
    setCreateForm(prev => ({ ...prev, lines: prev.lines.filter((_, i) => i !== idx) }));
  }

  async function handleCreateOrder() {
    if (!createForm.partner_id) return showToast('error', 'Select a customer');
    if (createForm.lines.length === 0) return showToast('error', 'Add at least one product line');
    setSaving(true);
    try {
      const body = {
        partner_id: createForm.partner_id,
        order_lines: createForm.lines.map(l => ({
          product_id: l.product_id,
          product_uom_qty: l.product_uom_qty,
          price_unit: l.price_unit,
        })),
        note: createForm.note || undefined,
      };
      const res = await fetch(`${API}/sales/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Create failed'); }
      const data = await res.json();
      showToast('success', `Quotation ${data.order?.name || data.order_id} created!`);
      setCreating(false);
      fetchOrders();
      onMutate?.();
    } catch (e) {
      showToast('error', e.message);
    } finally {
      setSaving(false);
    }
  }

  // ── Order Detail Modal ─────────────────────────────────────────────────────
  if (viewOrder) {
    return (
      <div className="space-y-4">
        <button onClick={() => setViewOrder(null)} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700">
          <ChevronLeft className="w-4 h-4" /> Back to Orders
        </button>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{viewOrder.name}</h2>
              <p className="text-sm text-gray-500 mt-1">
                Customer: {displayName(viewOrder.partner_id)} · Created: {fmtDate(viewOrder.create_date)}
              </p>
            </div>
            <StatusBadge state={viewOrder.state} />
          </div>

          {/* Header fields */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div><p className="text-xs text-gray-500">Pricelist</p><p className="text-sm font-medium dark:text-white">{displayName(viewOrder.pricelist_id)}</p></div>
            <div><p className="text-xs text-gray-500">Payment Terms</p><p className="text-sm font-medium dark:text-white">{displayName(viewOrder.payment_term_id)}</p></div>
            <div><p className="text-xs text-gray-500">Expiration</p><p className="text-sm font-medium dark:text-white">{fmtDate(viewOrder.validity_date)}</p></div>
            <div><p className="text-xs text-gray-500">Salesperson</p><p className="text-sm font-medium dark:text-white">{displayName(viewOrder.user_id)}</p></div>
          </div>

          {/* Order Lines */}
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Order Lines</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Product</th>
                  <th className="text-right py-2 px-3 text-gray-500 font-medium">Qty</th>
                  <th className="text-right py-2 px-3 text-gray-500 font-medium">Unit Price</th>
                  <th className="text-right py-2 px-3 text-gray-500 font-medium">Taxes</th>
                  <th className="text-right py-2 px-3 text-gray-500 font-medium">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {viewLines.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-gray-400">No order lines</td></tr>
                ) : viewLines.map((line) => (
                  <tr key={line.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="py-2 px-3 text-gray-900 dark:text-white">{displayName(line.product_id)}</td>
                    <td className="py-2 px-3 text-right text-gray-700 dark:text-gray-300">{line.product_uom_qty}</td>
                    <td className="py-2 px-3 text-right text-gray-700 dark:text-gray-300">{currency(line.price_unit)}</td>
                    <td className="py-2 px-3 text-right text-gray-500">{Array.isArray(line.tax_id) ? line.tax_id.map(t => Array.isArray(t) ? t[1] : t).join(', ') : '—'}</td>
                    <td className="py-2 px-3 text-right font-medium text-gray-900 dark:text-white">{currency(line.price_subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-4 flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm"><span className="text-gray-500">Untaxed</span><span className="font-medium dark:text-white">{currency(viewOrder.amount_untaxed)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">Taxes</span><span className="font-medium dark:text-white">{currency(viewOrder.amount_tax)}</span></div>
              <div className="flex justify-between text-base border-t border-gray-200 dark:border-gray-700 pt-2"><span className="font-semibold text-gray-900 dark:text-white">Total</span><span className="font-bold text-blue-600">{currency(viewOrder.amount_total)}</span></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Create Form ────────────────────────────────────────────────────────────
  if (creating) {
    return (
      <div className="space-y-4">
        <button onClick={() => setCreating(false)} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700">
          <ChevronLeft className="w-4 h-4" /> Back to Orders
        </button>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">New Quotation</h2>

          {/* Customer + Header */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer *</label>
              <select
                value={createForm.partner_id || ''}
                onChange={e => setCreateForm(f => ({ ...f, partner_id: parseInt(e.target.value) || null }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
              >
                <option value="">Select customer...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Internal Note</label>
              <input
                value={createForm.note}
                onChange={e => setCreateForm(f => ({ ...f, note: e.target.value }))}
                placeholder="Optional note"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          {/* Add line */}
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Order Lines</h3>
          <div className="flex flex-wrap gap-3 mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <select
              value={newLine.product_id}
              onChange={e => setNewLine(l => ({ ...l, product_id: e.target.value }))}
              className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
            >
              <option value="">Select product...</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} — {currency(p.list_price)}</option>)}
            </select>
            <input
              type="number" min="1" step="1" value={newLine.qty}
              onChange={e => setNewLine(l => ({ ...l, qty: e.target.value }))}
              placeholder="Qty"
              className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
            />
            <input
              type="number" step="0.01" value={newLine.price}
              onChange={e => setNewLine(l => ({ ...l, price: e.target.value }))}
              placeholder="Price (auto)"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
            />
            <button
              onClick={addLineToForm}
              disabled={!newLine.product_id}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Lines table */}
          <table className="w-full text-sm mb-6">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-2 px-3 text-gray-500 font-medium">Product</th>
                <th className="text-right py-2 px-3 text-gray-500 font-medium">Qty</th>
                <th className="text-right py-2 px-3 text-gray-500 font-medium">Unit Price</th>
                <th className="text-right py-2 px-3 text-gray-500 font-medium">Subtotal</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {createForm.lines.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-6 text-gray-400">Add products above</td></tr>
              ) : createForm.lines.map((l, i) => (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 px-3 text-gray-900 dark:text-white">{l.product_name}</td>
                  <td className="py-2 px-3 text-right">{l.product_uom_qty}</td>
                  <td className="py-2 px-3 text-right">{currency(l.price_unit)}</td>
                  <td className="py-2 px-3 text-right font-medium">{currency(l.price_unit * l.product_uom_qty)}</td>
                  <td className="py-2 px-1">
                    <button onClick={() => removeLineFromForm(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals + Submit */}
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-500">
              {createForm.lines.length} line(s) · Total: <span className="font-semibold text-gray-900 dark:text-white">
                {currency(createForm.lines.reduce((sum, l) => sum + l.price_unit * l.product_uom_qty, 0))}
              </span>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setCreating(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-white">Cancel</button>
              <button
                onClick={handleCreateOrder}
                disabled={saving}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Create Quotation
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Orders List ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={openCreateForm} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
          <Plus className="w-4 h-4" /> New Quotation
        </button>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            placeholder="Search orders..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
          />
        </div>
        <select
          value={stateFilter}
          onChange={e => { setStateFilter(e.target.value); setOffset(0); }}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
        >
          <option value="">All Status</option>
          <option value="draft">Quotation</option>
          <option value="sent">Sent</option>
          <option value="sale">Sales Order</option>
          <option value="done">Locked</option>
          <option value="cancel">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text="Loading orders..." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Number</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Creation Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Customer</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Salesperson</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Total</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">No orders found</td></tr>
                ) : orders.map((order) => (
                  <tr key={order.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-blue-600 dark:text-blue-400 cursor-pointer hover:underline" onClick={() => handleViewOrder(order.id)}>
                      {order.name}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{fmtDate(order.date_order || order.create_date)}</td>
                    <td className="py-3 px-4 text-gray-900 dark:text-white">{displayName(order.partner_id)}</td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{displayName(order.user_id)}</td>
                    <td className="py-3 px-4 text-right font-medium text-gray-900 dark:text-white">{currency(order.amount_total)}</td>
                    <td className="py-3 px-4 text-center"><StatusBadge state={order.state} /></td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleViewOrder(order.id)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-600" title="View"><Eye className="w-4 h-4" /></button>
                        {order.state === 'draft' && (
                          <button onClick={() => handleDeleteOrder(order.id, order.name)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-red-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > LIMIT && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <span className="text-sm text-gray-500">{offset + 1}–{Math.min(offset + LIMIT, total)} of {total}</span>
            <div className="flex gap-2">
              <button disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - LIMIT))} className="p-1.5 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled={offset + LIMIT >= total} onClick={() => setOffset(o => o + LIMIT)} className="p-1.5 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB 2 — PRODUCT MASTER
// ═══════════════════════════════════════════════════════════════════════════════
function ProductsTab({ showToast, onMutate }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const LIMIT = 20;

  // Create
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '', list_price: '', standard_price: '', type: 'consu',
    default_code: '', barcode: '', description_sale: '',
    sale_ok: true, purchase_ok: true,
  });
  const [createImageB64, setCreateImageB64] = useState(null);
  const [saving, setSaving] = useState(false);

  // Edit
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editImageB64, setEditImageB64] = useState(null);

  // File input refs
  const createFileRef = useRef(null);
  const editFileRef = useRef(null);

  // Read a File object into base64 string (strip data:...;base64, prefix)
  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleCreateImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await readFileAsBase64(file);
    setCreateImageB64(b64);
  }

  async function handleEditImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await readFileAsBase64(file);
    setEditImageB64(b64);
  }

  useEffect(() => { fetchProducts(); }, [search, offset]);

  async function fetchProducts() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.set('search', search);
      const res = await fetch(`${API}/sales/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch (e) {
      showToast('error', 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!createForm.name) return showToast('error', 'Product name is required');
    setSaving(true);
    try {
      const body = {
        ...createForm,
        list_price: parseFloat(createForm.list_price) || 0,
        standard_price: parseFloat(createForm.standard_price) || 0,
      };
      if (createImageB64) body.image_1920 = createImageB64;
      const res = await fetch(`${API}/sales/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed');
      showToast('success', `Product "${createForm.name}" created!`);
      setCreating(false);
      setCreateImageB64(null);
      setCreateForm({ name: '', list_price: '', standard_price: '', type: 'consu', default_code: '', barcode: '', description_sale: '', sale_ok: true, purchase_ok: true });
      fetchProducts();
      onMutate?.();
    } catch (e) {
      showToast('error', e.message);
    } finally { setSaving(false); }
  }

  function startEdit(product) {
    setEditing(product.id);
    setEditImageB64(null);
    setEditForm({
      name: product.name || '',
      list_price: product.list_price || 0,
      standard_price: product.standard_price || 0,
      default_code: product.default_code || '',
      _currentImage: product.image_128 || null,
    });
  }

  async function handleUpdate() {
    setSaving(true);
    try {
      const { _currentImage, ...fields } = editForm;
      const body = { ...fields, list_price: parseFloat(editForm.list_price) || 0, standard_price: parseFloat(editForm.standard_price) || 0 };
      if (editImageB64) body.image_1920 = editImageB64;
      const res = await fetch(`${API}/sales/products/${editing}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed');
      showToast('success', 'Product updated');
      setEditing(null);
      fetchProducts();
    } catch (e) {
      showToast('error', e.message);
    } finally { setSaving(false); }
  }

  async function handleArchive(id, name) {
    if (!confirm(`Archive product "${name}"?`)) return;
    try {
      const res = await fetch(`${API}/sales/products/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Archive failed');
      showToast('success', `Product "${name}" archived`);
      fetchProducts();
      onMutate?.();
    } catch (e) {
      showToast('error', e.message);
    }
  }

  const typeLabels = { consu: 'Consumable', service: 'Service', product: 'Storable', combo: 'Combo' };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setCreating(!creating)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
          <Plus className="w-4 h-4" /> New Product
        </button>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setOffset(0); }} placeholder="Search products..." className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
        </div>
      </div>

      {/* Create Form */}
      {creating && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Create Product</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Name *</label>
              <input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
              <select value={createForm.type} onChange={e => setCreateForm(f => ({ ...f, type: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
                <option value="consu">Consumable</option>
                <option value="service">Service</option>
                <option value="product">Storable</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Internal Ref</label>
              <input value={createForm.default_code} onChange={e => setCreateForm(f => ({ ...f, default_code: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" placeholder="e.g. SKU-001" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Sales Price</label>
              <input type="number" step="0.01" value={createForm.list_price} onChange={e => setCreateForm(f => ({ ...f, list_price: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Cost</label>
              <input type="number" step="0.01" value={createForm.standard_price} onChange={e => setCreateForm(f => ({ ...f, standard_price: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Barcode</label>
              <input value={createForm.barcode} onChange={e => setCreateForm(f => ({ ...f, barcode: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Sales Description</label>
            <textarea value={createForm.description_sale} onChange={e => setCreateForm(f => ({ ...f, description_sale: e.target.value }))} rows={2} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
          </div>
          {/* Image Upload */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">Product Image</label>
            <div className="flex items-center gap-4">
              <ProductImage b64={createImageB64} size={16} />
              <div className="flex flex-col gap-1">
                <input ref={createFileRef} type="file" accept="image/*" onChange={handleCreateImageChange} className="hidden" />
                <button type="button" onClick={() => createFileRef.current?.click()} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-white flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" /> {createImageB64 ? 'Change Image' : 'Upload Image'}
                </button>
                {createImageB64 && (
                  <button type="button" onClick={() => setCreateImageB64(null)} className="text-xs text-red-400 hover:text-red-500 text-left">Remove</button>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={createForm.sale_ok} onChange={e => setCreateForm(f => ({ ...f, sale_ok: e.target.checked }))} className="rounded" /> Can be Sold
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={createForm.purchase_ok} onChange={e => setCreateForm(f => ({ ...f, purchase_ok: e.target.checked }))} className="rounded" /> Can be Purchased
            </label>
          </div>
          <div className="flex gap-3 justify-end">
            <button onClick={() => setCreating(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:text-white">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create
            </button>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text="Loading products..." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="py-3 px-4 w-14"></th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Product</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Internal Ref</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Sales Price</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Cost</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">No products found</td></tr>
                ) : products.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    {editing === p.id ? (
                      <>
                        <td className="py-2 px-4">
                          <div className="flex flex-col items-center gap-1">
                            <ProductImage b64={editImageB64 ?? editForm._currentImage} size={10} />
                            <input ref={editFileRef} type="file" accept="image/*" onChange={handleEditImageChange} className="hidden" />
                            <button type="button" onClick={() => editFileRef.current?.click()} className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1">
                              <ImageIcon className="w-3 h-3" /> Change
                            </button>
                          </div>
                        </td>
                        <td className="py-2 px-4"><input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className="w-full px-2 py-1 border border-blue-300 rounded text-sm bg-white dark:bg-gray-800 dark:text-white" /></td>
                        <td className="py-2 px-4"><input value={editForm.default_code} onChange={e => setEditForm(f => ({ ...f, default_code: e.target.value }))} className="w-full px-2 py-1 border border-blue-300 rounded text-sm bg-white dark:bg-gray-800 dark:text-white" /></td>
                        <td className="py-2 px-4 text-gray-500">{typeLabels[p.type] || p.type}</td>
                        <td className="py-2 px-4"><input type="number" step="0.01" value={editForm.list_price} onChange={e => setEditForm(f => ({ ...f, list_price: e.target.value }))} className="w-full px-2 py-1 border border-blue-300 rounded text-sm text-right bg-white dark:bg-gray-800 dark:text-white" /></td>
                        <td className="py-2 px-4"><input type="number" step="0.01" value={editForm.standard_price} onChange={e => setEditForm(f => ({ ...f, standard_price: e.target.value }))} className="w-full px-2 py-1 border border-blue-300 rounded text-sm text-right bg-white dark:bg-gray-800 dark:text-white" /></td>
                        <td className="py-2 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={handleUpdate} disabled={saving} className="p-1.5 rounded hover:bg-green-100 text-green-600"><Check className="w-4 h-4" /></button>
                            <button onClick={() => setEditing(null)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-4">
                          <ProductImage b64={p.image_128} size={10} />
                        </td>
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{p.name}</td>
                        <td className="py-3 px-4 text-gray-500 font-mono text-xs">{p.default_code || '—'}</td>
                        <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">{typeLabels[p.type] || p.type}</span></td>
                        <td className="py-3 px-4 text-right font-medium text-gray-900 dark:text-white">{currency(p.list_price)}</td>
                        <td className="py-3 px-4 text-right text-gray-500">{currency(p.standard_price)}</td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => startEdit(p)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-600"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => handleArchive(p.id, p.name)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > LIMIT && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <span className="text-sm text-gray-500">{offset + 1}–{Math.min(offset + LIMIT, total)} of {total}</span>
            <div className="flex gap-2">
              <button disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - LIMIT))} className="p-1.5 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled={offset + LIMIT >= total} onClick={() => setOffset(o => o + LIMIT)} className="p-1.5 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB 3 — PRICELISTS & LOGIC
// ═══════════════════════════════════════════════════════════════════════════════
function PricelistsTab({ showToast }) {
  const [pricelists, setPricelists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);

  // Create pricelist
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [saving, setSaving] = useState(false);

  // Add rule
  const [addingRule, setAddingRule] = useState(null); // pricelist id
  const [products, setProducts] = useState([]);
  const [ruleForm, setRuleForm] = useState({
    applied_on: '3_global',
    product_tmpl_id: '',
    min_quantity: 0,
    compute_price: 'fixed',
    fixed_price: 0,
    percent_price: 0,
  });

  useEffect(() => { fetchPricelists(); }, []);

  async function fetchPricelists() {
    setLoading(true);
    try {
      const res = await fetch(`${API}/sales/pricelists`);
      const data = await res.json();
      setPricelists(data.pricelists || []);
    } catch (e) {
      showToast('error', 'Failed to load pricelists');
    } finally { setLoading(false); }
  }

  async function toggleExpand(plId) {
    if (expanded === plId) { setExpanded(null); return; }
    setExpanded(plId);
    setItemsLoading(true);
    try {
      const res = await fetch(`${API}/sales/pricelists/${plId}/items`);
      const data = await res.json();
      setItems(data.items || []);
    } catch (e) {
      showToast('error', 'Failed to load pricelist rules');
    } finally { setItemsLoading(false); }
  }

  async function handleCreatePricelist() {
    if (!createName.trim()) return showToast('error', 'Name is required');
    setSaving(true);
    try {
      const res = await fetch(`${API}/sales/pricelists`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: createName.trim() }),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Create failed');
      const data = await res.json();
      showToast('success', `Pricelist "${createName}" created!`);
      setCreateName('');
      setShowCreate(false);
      fetchPricelists();
    } catch (e) {
      showToast('error', e.message);
    } finally { setSaving(false); }
  }

  async function handleDeletePricelist(plId, plName) {
    if (!confirm(`Delete pricelist "${plName}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API}/sales/pricelists/${plId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json()).detail || 'Delete failed');
      showToast('success', `Pricelist "${plName}" deleted`);
      if (expanded === plId) setExpanded(null);
      fetchPricelists();
    } catch (e) {
      showToast('error', e.message);
    }
  }

  async function openAddRule(plId) {
    setAddingRule(plId);
    setRuleForm({ applied_on: '3_global', product_tmpl_id: '', min_quantity: 0, compute_price: 'fixed', fixed_price: 0, percent_price: 0 });
    // Fetch products for dropdown
    try {
      const res = await fetch(`${API}/sales/products?sale_ok=true&limit=200`);
      const data = await res.json();
      setProducts(data.products || []);
    } catch (e) { /* ignore, dropdown will be empty */ }
  }

  async function handleAddRule() {
    setSaving(true);
    try {
      const body = {
        pricelist_id: addingRule,
        applied_on: ruleForm.applied_on,
        min_quantity: parseFloat(ruleForm.min_quantity) || 0,
        compute_price: ruleForm.compute_price,
        fixed_price: ruleForm.compute_price === 'fixed' ? parseFloat(ruleForm.fixed_price) || 0 : 0,
        percent_price: ruleForm.compute_price === 'percentage' ? parseFloat(ruleForm.percent_price) || 0 : 0,
      };
      if (ruleForm.applied_on === '1_product' && ruleForm.product_tmpl_id) {
        body.product_tmpl_id = parseInt(ruleForm.product_tmpl_id);
      }
      const res = await fetch(`${API}/sales/pricelists/${addingRule}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed');
      showToast('success', 'Pricing rule added!');
      setAddingRule(null);
      // Refresh items for this pricelist
      toggleExpand(null); // collapse first
      setTimeout(() => toggleExpand(expanded || body.pricelist_id), 100);
      fetchPricelists();
    } catch (e) {
      showToast('error', e.message);
    } finally { setSaving(false); }
  }

  async function handleDeleteRule(plId, itemId) {
    if (!confirm('Delete this pricing rule?')) return;
    try {
      const res = await fetch(`${API}/sales/pricelists/${plId}/items/${itemId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      showToast('success', 'Rule deleted');
      // refresh items
      const res2 = await fetch(`${API}/sales/pricelists/${plId}/items`);
      const data = await res2.json();
      setItems(data.items || []);
      fetchPricelists();
    } catch (e) {
      showToast('error', e.message);
    }
  }

  const computeLabels = { fixed: 'Fixed Price', percentage: 'Percentage Discount', formula: 'Formula' };
  const appliedLabels = { '3_global': 'All Products', '2_product_category': 'Product Category', '1_product': 'Product', '0_product_variant': 'Variant' };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
          <Plus className="w-4 h-4" /> New Pricelist
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Create Pricelist</h3>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Pricelist Name *</label>
              <input
                value={createName}
                onChange={e => setCreateName(e.target.value)}
                placeholder="e.g. Wholesale, VIP Customers, USD Retailers"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white"
                onKeyDown={e => e.key === 'Enter' && handleCreatePricelist()}
              />
            </div>
            <button onClick={handleCreatePricelist} disabled={saving} className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:text-white">Cancel</button>
          </div>
        </div>
      )}

      {/* Add Rule Modal */}
      {addingRule && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border-2 border-blue-200 dark:border-blue-700 p-6">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Add Pricing Rule</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Apply on</label>
              <select value={ruleForm.applied_on} onChange={e => setRuleForm(f => ({ ...f, applied_on: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
                <option value="3_global">All Products</option>
                <option value="1_product">Specific Product</option>
              </select>
            </div>
            {ruleForm.applied_on === '1_product' && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Product</label>
                <select value={ruleForm.product_tmpl_id} onChange={e => setRuleForm(f => ({ ...f, product_tmpl_id: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
                  <option value="">Select product...</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Min. Quantity</label>
              <input type="number" min="0" step="1" value={ruleForm.min_quantity} onChange={e => setRuleForm(f => ({ ...f, min_quantity: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Computation</label>
              <select value={ruleForm.compute_price} onChange={e => setRuleForm(f => ({ ...f, compute_price: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
                <option value="fixed">Fixed Price</option>
                <option value="percentage">% Discount</option>
              </select>
            </div>
            {ruleForm.compute_price === 'fixed' ? (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Fixed Price</label>
                <input type="number" step="0.01" value={ruleForm.fixed_price} onChange={e => setRuleForm(f => ({ ...f, fixed_price: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Discount %</label>
                <input type="number" step="0.1" value={ruleForm.percent_price} onChange={e => setRuleForm(f => ({ ...f, percent_price: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
              </div>
            )}
          </div>
          <div className="flex gap-3 justify-end">
            <button onClick={() => setAddingRule(null)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:text-white">Cancel</button>
            <button onClick={handleAddRule} disabled={saving} className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Rule
            </button>
          </div>
        </div>
      )}

      {/* Pricelists Accordion */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text="Loading pricelists..." /> : pricelists.length === 0 ? (
          <div className="text-center py-12 text-gray-400">No pricelists found. Create one above!</div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {pricelists.map((pl) => (
              <div key={pl.id}>
                <div className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <button
                    onClick={() => toggleExpand(pl.id)}
                    className="flex items-center gap-3 flex-1 text-left"
                  >
                    <Tag className="w-5 h-5 text-purple-500" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{pl.name}</p>
                      <p className="text-xs text-gray-500">{displayName(pl.currency_id)} · {pl.item_count} rule(s)</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${expanded === pl.id ? 'rotate-90' : ''}`} />
                  </button>
                  <div className="flex items-center gap-1 ml-3">
                    <button onClick={() => openAddRule(pl.id)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-600" title="Add rule"><Plus className="w-4 h-4" /></button>
                    <button onClick={() => handleDeletePricelist(pl.id, pl.name)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-red-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>

                {expanded === pl.id && (
                  <div className="px-6 pb-4">
                    {itemsLoading ? <LoadingSpinner text="Loading rules..." /> : items.length === 0 ? (
                      <div className="text-center py-6">
                        <p className="text-sm text-gray-400 mb-3">No pricing rules configured</p>
                        <button onClick={() => openAddRule(pl.id)} className="text-sm text-blue-500 hover:text-blue-600 flex items-center gap-1 mx-auto">
                          <Plus className="w-3 h-3" /> Add a rule
                        </button>
                      </div>
                    ) : (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-gray-700">
                            <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Applied On</th>
                            <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Product</th>
                            <th className="text-right py-2 px-3 text-gray-500 font-medium text-xs">Min Qty</th>
                            <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Compute</th>
                            <th className="text-right py-2 px-3 text-gray-500 font-medium text-xs">Price/Discount</th>
                            <th className="w-10" />
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item) => (
                            <tr key={item.id} className="border-b border-gray-100 dark:border-gray-800">
                              <td className="py-2 px-3 text-gray-600 dark:text-gray-400">{appliedLabels[item.applied_on] || item.applied_on}</td>
                              <td className="py-2 px-3 text-gray-900 dark:text-white">{displayName(item.product_tmpl_id) || displayName(item.product_id) || 'All'}</td>
                              <td className="py-2 px-3 text-right">{item.min_quantity || 0}</td>
                              <td className="py-2 px-3 text-gray-600 dark:text-gray-400">{computeLabels[item.compute_price] || item.compute_price}</td>
                              <td className="py-2 px-3 text-right font-medium text-gray-900 dark:text-white">
                                {item.compute_price === 'fixed' ? currency(item.fixed_price) : `${item.percent_price || 0}%`}
                              </td>
                              <td className="py-2 px-1">
                                <button onClick={() => handleDeleteRule(pl.id, item.id)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Delete rule"><Trash2 className="w-3.5 h-3.5" /></button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB 4 — BILLING & UPSELL QUEUE
// ═══════════════════════════════════════════════════════════════════════════════
function BillingTab({ showToast }) {
  const [toInvoice, setToInvoice] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchToInvoice(); }, []);

  async function fetchToInvoice() {
    setLoading(true);
    try {
      // Orders with invoice_status = 'to invoice' means work done but not billed
      const params = new URLSearchParams({ limit: '50' });
      const res = await fetch(`${API}/sales/orders?${params}`);
      const data = await res.json();
      // Filter client-side for orders that have state=sale (confirmed) and might need invoicing
      const candidates = (data.orders || []).filter(o => o.state === 'sale' || o.state === 'done');
      setToInvoice(candidates);
    } catch (e) {
      showToast('error', 'Failed to load billing data');
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      {/* Orders to Invoice */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-500" />
            Orders to Invoice
            <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700">{toInvoice.length}</span>
          </h3>
          <p className="text-xs text-gray-500 mt-1">Confirmed sales orders that may need invoicing</p>
        </div>

        {loading ? <LoadingSpinner text="Loading..." /> : toInvoice.length === 0 ? (
          <div className="text-center py-12">
            <Check className="w-10 h-10 text-green-400 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 text-sm">All caught up! No orders pending invoicing.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Order</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Customer</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Total</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {toInvoice.map((order) => (
                  <tr key={order.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="py-3 px-4 font-medium text-blue-600">{order.name}</td>
                    <td className="py-3 px-4 text-gray-900 dark:text-white">{displayName(order.partner_id)}</td>
                    <td className="py-3 px-4 text-gray-500">{fmtDate(order.date_order || order.create_date)}</td>
                    <td className="py-3 px-4 text-right font-medium text-gray-900 dark:text-white">{currency(order.amount_total)}</td>
                    <td className="py-3 px-4 text-center"><StatusBadge state={order.state} /></td>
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
