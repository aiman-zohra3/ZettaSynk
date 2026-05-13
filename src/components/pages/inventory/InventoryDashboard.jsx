'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Package, Truck, ArrowDownToLine, ArrowUpFromLine,
  Search, Plus, Edit2, Trash2, X, Check, Loader2,
  RefreshCw, Eye, ChevronLeft, ChevronRight,
  DollarSign, BarChart3, AlertTriangle, Save,
  FileText, Warehouse, MapPin, Calendar, Clock,
  CheckCircle, XCircle, Play, Ban, ImageIcon
} from 'lucide-react';
import { useInventoryStats } from '@/lib/hooks';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// ─── Helpers ────────────────────────────────────────────────────────────────

function PickingStatusBadge({ state }) {
  const map = {
    draft:     { label: 'Draft',     bg: 'bg-gray-100',   text: 'text-gray-700' },
    waiting:   { label: 'Waiting',   bg: 'bg-yellow-100', text: 'text-yellow-700' },
    confirmed: { label: 'Waiting',   bg: 'bg-orange-100', text: 'text-orange-700' },
    assigned:  { label: 'Ready',     bg: 'bg-blue-100',   text: 'text-blue-700' },
    done:      { label: 'Done',      bg: 'bg-green-100',  text: 'text-green-700' },
    cancel:    { label: 'Cancelled', bg: 'bg-red-100',    text: 'text-red-700' },
  };
  const s = map[state] || { label: state, bg: 'bg-gray-100', text: 'text-gray-600' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
}

function MoveStatusBadge({ state }) {
  const map = {
    draft:               { label: 'New',       bg: 'bg-gray-100',   text: 'text-gray-600' },
    waiting:             { label: 'Waiting',   bg: 'bg-yellow-100', text: 'text-yellow-700' },
    confirmed:           { label: 'Waiting',   bg: 'bg-orange-100', text: 'text-orange-700' },
    partially_available: { label: 'Partial',   bg: 'bg-purple-100', text: 'text-purple-700' },
    assigned:            { label: 'Available', bg: 'bg-blue-100',   text: 'text-blue-700' },
    done:                { label: 'Done',      bg: 'bg-green-100',  text: 'text-green-700' },
    cancel:              { label: 'Cancelled', bg: 'bg-red-100',    text: 'text-red-700' },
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
    blue:   'from-blue-500 to-blue-600',
    green:  'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    red:    'from-red-500 to-red-600',
    cyan:   'from-cyan-500 to-cyan-600',
  };
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex items-start gap-4">
      <div className={`p-2.5 rounded-lg bg-gradient-to-br ${colors[color]} text-white`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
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

function ProductImage({ b64, size = 10, className = '' }) {
  if (b64) {
    return (
      <img
        src={`data:image/png;base64,${b64}`}
        alt=""
        className={`w-${size} h-${size} rounded-lg object-cover border border-gray-200 dark:border-gray-700 ${className}`}
      />
    );
  }
  return (
    <div className={`w-${size} h-${size} rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center ${className}`}>
      <ImageIcon className="w-4 h-4 text-gray-400" />
    </div>
  );
}

const currency = (v) => {
  const n = Number(v) || 0;
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

const fmtDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const fmtDatetime = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const m2oName = (v) => (Array.isArray(v) ? v[1] : (v || '—'));
const m2oId = (v) => (Array.isArray(v) ? v[0] : v);


// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════

export default function InventoryDashboard() {
  const [activeTab, setActiveTab] = useState('receipts');
  const [workflowAlerts, setWorkflowAlerts] = useState([]);
  const [toast, setToast] = useState(null);
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useInventoryStats();

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchWorkflowAlerts = useCallback(async () => {
    try {
      const r = await fetch(`${API}/workflows/inventory-alerts?limit=30`);
      const d = await r.json();
      if (d.success) setWorkflowAlerts(d.alerts || []);
    } catch {
      /* non-fatal */
    }
  }, []);

  useEffect(() => {
    fetchWorkflowAlerts();
  }, [activeTab, fetchWorkflowAlerts]);

  useEffect(() => {
    if (activeTab !== 'products') return;
    const t = setInterval(fetchWorkflowAlerts, 20000);
    return () => clearInterval(t);
  }, [activeTab, fetchWorkflowAlerts]);

  const tabs = [
    { id: 'receipts',   label: 'Receipts',         icon: ArrowDownToLine },
    { id: 'deliveries', label: 'Delivery Orders',  icon: ArrowUpFromLine },
    { id: 'products',   label: 'Products',         icon: Package },
    { id: 'reporting',  label: 'Reporting',        icon: BarChart3 },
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Manage receipts, delivery orders, products & stock reporting
        </p>
      </div>

      {/* Workflow: low stock alerts */}
      {workflowAlerts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-4 py-3 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-100">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Low stock
          </div>
          <ul className="space-y-1 text-sm text-amber-900/90 dark:text-amber-100/90">
            {workflowAlerts.map((a) => (
              <li key={a.id}>
                <span className="font-medium">{a.product_name}</span>
                <span className="text-amber-800/80 dark:text-amber-200/80"> — {a.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Stat Cards */}
      <div className="flex items-center justify-between">
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 flex-1">
            <StatCard title="Products" value={stats.total_products} icon={Package} color="blue" />
            <StatCard title="Pending Receipts" value={stats.pending_receipts} icon={ArrowDownToLine} color="orange" subtitle={`of ${stats.total_receipts} total`} />
            <StatCard title="Pending Deliveries" value={stats.pending_deliveries} icon={ArrowUpFromLine} color="purple" subtitle={`of ${stats.total_deliveries} total`} />
            <StatCard title="Warehouses" value={stats.total_warehouses} icon={Warehouse} color="cyan" />
            <StatCard
              title="Open stock alerts"
              value={stats.open_inventory_alerts ?? 0}
              icon={AlertTriangle}
              color="red"
              subtitle="Automated low-stock check"
            />
          </div>
        )}
        <button onClick={() => refetchStats()} className="p-2 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 ml-4" title="Refresh stats">
          <RefreshCw className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-0 -mb-px overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'receipts'   && <PickingsTab type="receipts" showToast={showToast} />}
      {activeTab === 'deliveries' && <PickingsTab type="deliveries" showToast={showToast} />}
      {activeTab === 'products'   && <ProductsTab showToast={showToast} onProductsLoaded={fetchWorkflowAlerts} />}
      {activeTab === 'reporting'  && <ReportingTab showToast={showToast} />}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB 1 & 2 — RECEIPTS / DELIVERY ORDERS
// ═══════════════════════════════════════════════════════════════════════════════

function PickingsTab({ type, showToast }) {
  const LIMIT = 20;
  const isReceipt = type === 'receipts';
  const label = isReceipt ? 'Receipt' : 'Delivery Order';
  const endpoint = isReceipt ? 'receipts' : 'deliveries';

  const [picks, setPicks] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [offset, setOffset] = useState(0);

  // Expanded view
  const [expanded, setExpanded] = useState(null);
  const [moves, setMoves] = useState([]);
  const [movesLoading, setMovesLoading] = useState(false);

  // Create
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [products, setProducts] = useState([]);
  const [createForm, setCreateForm] = useState({
    partner_id: '',
    scheduled_date: '',
    origin: '',
    note: '',
  });
  const [createLines, setCreateLines] = useState([]);

  const fetchPicks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.append('search', search);
      if (stateFilter) params.append('state', stateFilter);
      const res = await fetch(`${API}/inventory/${endpoint}?${params}`);
      const data = await res.json();
      setPicks(data[endpoint] || []);
      setTotal(data.total || 0);
    } catch (err) {
      showToast('Failed to load ' + endpoint, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, stateFilter, offset, endpoint, showToast]);

  useEffect(() => { fetchPicks(); }, [fetchPicks]);

  // Load contacts & products for create form
  useEffect(() => {
    if (creating) {
      fetch(`${API}/inventory/contacts?limit=100`).then(r => r.json()).then(d => setContacts(d.contacts || [])).catch(() => {});
      fetch(`${API}/inventory/products?limit=200`).then(r => r.json()).then(d => setProducts(d.products || [])).catch(() => {});
    }
  }, [creating]);

  const expandPicking = async (pick) => {
    if (expanded === pick.id) { setExpanded(null); return; }
    setExpanded(pick.id);
    setMovesLoading(true);
    try {
      const res = await fetch(`${API}/inventory/pickings/${pick.id}/moves`);
      const data = await res.json();
      setMoves(data.moves || []);
    } catch {
      setMoves([]);
    } finally {
      setMovesLoading(false);
    }
  };

  const handleCreate = async () => {
    if (createLines.length === 0) { showToast('Add at least one product line', 'error'); return; }
    setSaving(true);
    try {
      const body = {
        picking_type_code: isReceipt ? 'incoming' : 'outgoing',
        move_lines: createLines.map(l => ({
          product_id: Number(l.product_id),
          product_uom_qty: Number(l.qty) || 1,
        })),
      };
      if (createForm.partner_id) body.partner_id = Number(createForm.partner_id);
      if (createForm.scheduled_date) body.scheduled_date = createForm.scheduled_date;
      if (createForm.origin) body.origin = createForm.origin;
      if (createForm.note) body.note = createForm.note;

      const res = await fetch(`${API}/inventory/pickings`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      showToast(`${label} created successfully`);
      setCreating(false);
      setCreateForm({ partner_id: '', scheduled_date: '', origin: '', note: '' });
      setCreateLines([]);
      fetchPicks();
    } catch (err) {
      showToast('Failed to create: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (pickId, action) => {
    try {
      const res = await fetch(`${API}/inventory/pickings/${pickId}/${action}`, { method: 'POST' });
      if (!res.ok) throw new Error(await res.text());
      showToast(`${label} ${action}ed successfully`);
      fetchPicks();
      if (expanded === pickId) {
        expandPicking({ id: pickId });
      }
    } catch (err) {
      showToast(`Failed to ${action}: ${err.message}`, 'error');
    }
  };

  const handleDelete = async (pickId, name) => {
    if (!confirm(`Delete ${name}?`)) return;
    try {
      const res = await fetch(`${API}/inventory/pickings/${pickId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      showToast(`${name} deleted`);
      fetchPicks();
    } catch (err) {
      showToast('Failed to delete: ' + err.message, 'error');
    }
  };

  const addCreateLine = () => {
    setCreateLines(l => [...l, { product_id: '', qty: 1 }]);
  };

  const updateCreateLine = (idx, field, val) => {
    setCreateLines(lines => lines.map((l, i) => i === idx ? { ...l, [field]: val } : l));
  };

  const removeCreateLine = (idx) => {
    setCreateLines(lines => lines.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setCreating(!creating)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
          <Plus className="w-4 h-4" /> New {label}
        </button>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setOffset(0); }} placeholder="Search..." className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
        </div>
        <select value={stateFilter} onChange={e => { setStateFilter(e.target.value); setOffset(0); }} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
          <option value="">All States</option>
          <option value="draft">Draft</option>
          <option value="waiting">Waiting</option>
          <option value="confirmed">Confirmed</option>
          <option value="assigned">Ready</option>
          <option value="done">Done</option>
          <option value="cancel">Cancelled</option>
        </select>
        <button onClick={fetchPicks} className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Create Form */}
      {creating && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            New {label}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                {isReceipt ? 'Receive From' : 'Delivery Address'}
              </label>
              <select value={createForm.partner_id} onChange={e => setCreateForm(f => ({ ...f, partner_id: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
                <option value="">— Select Contact —</option>
                {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Scheduled Date</label>
              <input type="datetime-local" value={createForm.scheduled_date} onChange={e => setCreateForm(f => ({ ...f, scheduled_date: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Source Document</label>
              <input value={createForm.origin} onChange={e => setCreateForm(f => ({ ...f, origin: e.target.value }))} placeholder="e.g. PO0032" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
            </div>
          </div>

          {/* Move Lines */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">Products</label>
              <button onClick={addCreateLine} className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1">
                <Plus className="w-3 h-3" /> Add a Product
              </button>
            </div>
            {createLines.length > 0 && (
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800">
                      <th className="text-left py-2 px-3 font-medium text-gray-500">Product</th>
                      <th className="text-right py-2 px-3 font-medium text-gray-500 w-32">Demand</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {createLines.map((l, idx) => (
                      <tr key={idx} className="border-t border-gray-100 dark:border-gray-800">
                        <td className="py-2 px-3">
                          <select value={l.product_id} onChange={e => updateCreateLine(idx, 'product_id', e.target.value)} className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-800 dark:text-white">
                            <option value="">— Select —</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name}{p.default_code ? ` [${p.default_code}]` : ''}</option>)}
                          </select>
                        </td>
                        <td className="py-2 px-3">
                          <input type="number" min="0.01" step="0.01" value={l.qty} onChange={e => updateCreateLine(idx, 'qty', e.target.value)} className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm text-right bg-white dark:bg-gray-800 dark:text-white" />
                        </td>
                        <td className="py-2 px-3">
                          <button onClick={() => removeCreateLine(idx)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex gap-3 justify-end">
            <button onClick={() => { setCreating(false); setCreateLines([]); }} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:text-white">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text={`Loading ${endpoint}...`} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Reference</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">{isReceipt ? 'Receive From' : 'Delivery Address'}</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Scheduled Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Source</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {picks.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-12 text-gray-400">No {endpoint} found</td></tr>
                ) : picks.map((p) => (
                  <PickingRow
                    key={p.id}
                    pick={p}
                    isReceipt={isReceipt}
                    expanded={expanded === p.id}
                    moves={expanded === p.id ? moves : []}
                    movesLoading={movesLoading && expanded === p.id}
                    onExpand={() => expandPicking(p)}
                    onAction={(action) => handleAction(p.id, action)}
                    onDelete={() => handleDelete(p.id, p.name)}
                  />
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

function PickingRow({ pick, isReceipt, expanded, moves, movesLoading, onExpand, onAction, onDelete }) {
  const canConfirm = pick.state === 'draft';
  const canValidate = ['confirmed', 'assigned', 'waiting'].includes(pick.state);
  const canCancel = !['done', 'cancel'].includes(pick.state);
  const canDelete = ['draft', 'cancel'].includes(pick.state);

  return (
    <>
      <tr className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer" onClick={onExpand}>
        <td className="py-3 px-4 font-medium text-blue-600 dark:text-blue-400">{pick.name}</td>
        <td className="py-3 px-4 text-gray-700 dark:text-gray-300">{m2oName(pick.partner_id) || <span className="text-gray-400 italic">Not set</span>}</td>
        <td className="py-3 px-4 text-gray-500">{fmtDatetime(pick.scheduled_date)}</td>
        <td className="py-3 px-4 text-gray-500 font-mono text-xs">{pick.origin || '—'}</td>
        <td className="py-3 px-4"><PickingStatusBadge state={pick.state} /></td>
        <td className="py-3 px-4 text-center" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-center gap-1">
            {canConfirm && (
              <button onClick={() => onAction('confirm')} title="Mark as To Do" className="p-1.5 rounded hover:bg-blue-100 text-blue-500">
                <Play className="w-4 h-4" />
              </button>
            )}
            {canValidate && (
              <button onClick={() => onAction('validate')} title="Validate" className="p-1.5 rounded hover:bg-green-100 text-green-600">
                <CheckCircle className="w-4 h-4" />
              </button>
            )}
            {canCancel && (
              <button onClick={() => onAction('cancel')} title="Cancel" className="p-1.5 rounded hover:bg-orange-100 text-orange-500">
                <Ban className="w-4 h-4" />
              </button>
            )}
            {canDelete && (
              <button onClick={onDelete} title="Delete" className="p-1.5 rounded hover:bg-red-100 text-red-400">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={6} className="bg-gray-50 dark:bg-gray-800/50 px-6 py-4">
            {movesLoading ? (
              <div className="flex items-center gap-2 text-gray-400 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading moves...</div>
            ) : moves.length === 0 ? (
              <p className="text-gray-400 text-sm italic">No product lines</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs">
                    <th className="text-left pb-2">Product</th>
                    <th className="text-right pb-2">Demand</th>
                    <th className="text-right pb-2">Done</th>
                    <th className="text-left pb-2 pl-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {moves.map(m => (
                    <tr key={m.id} className="border-t border-gray-200 dark:border-gray-700">
                      <td className="py-2 text-gray-800 dark:text-gray-200">{m2oName(m.product_id)}</td>
                      <td className="py-2 text-right text-gray-600 dark:text-gray-400">{m.product_uom_qty}</td>
                      <td className="py-2 text-right text-gray-600 dark:text-gray-400">{m.quantity}</td>
                      <td className="py-2 pl-4"><MoveStatusBadge state={m.state} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </td>
        </tr>
      )}
    </>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TAB 3 — PRODUCTS
// ═══════════════════════════════════════════════════════════════════════════════

function ProductsTab({ showToast, onProductsLoaded }) {
  const LIMIT = 20;
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);

  // CRUD
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [createForm, setCreateForm] = useState({
    name: '', type: 'consu', default_code: '', list_price: 0,
    standard_price: 0, barcode: '', sale_ok: true, purchase_ok: true,
    weight: '', volume: '',
  });

  // Image
  const [createImageB64, setCreateImageB64] = useState(null);
  const [editImageB64, setEditImageB64] = useState(null);
  const createFileRef = useRef(null);
  const editFileRef = useRef(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.append('search', search);
      const res = await fetch(`${API}/inventory/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch {
      showToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, offset, showToast]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    if (!loading && onProductsLoaded) onProductsLoaded();
  }, [loading, products, onProductsLoaded]);

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const b64 = reader.result.split(',')[1];
        resolve(b64);
      };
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

  const handleCreate = async () => {
    if (!createForm.name.trim()) { showToast('Name is required', 'error'); return; }
    setSaving(true);
    try {
      const body = { ...createForm, list_price: Number(createForm.list_price), standard_price: Number(createForm.standard_price) };
      if (body.weight) body.weight = Number(body.weight); else delete body.weight;
      if (body.volume) body.volume = Number(body.volume); else delete body.volume;
      if (createImageB64) body.image_1920 = createImageB64;
      const res = await fetch(`${API}/inventory/products`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      showToast('Product created');
      setCreating(false);
      setCreateForm({ name: '', type: 'consu', default_code: '', list_price: 0, standard_price: 0, barcode: '', sale_ok: true, purchase_ok: true, weight: '', volume: '' });
      setCreateImageB64(null);
      fetchProducts();
    } catch (err) {
      showToast('Failed: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p) => {
    setEditing(p.id);
    setEditForm({
      name: p.name || '',
      default_code: p.default_code || '',
      list_price: p.list_price ?? 0,
      standard_price: p.standard_price ?? 0,
      _currentImage: p.image_128 || null,
    });
    setEditImageB64(null);
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const body = { ...editForm };
      delete body._currentImage;
      body.list_price = Number(body.list_price);
      body.standard_price = Number(body.standard_price);
      if (editImageB64) body.image_1920 = editImageB64;
      const res = await fetch(`${API}/inventory/products/${editing}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      showToast('Product updated');
      setEditing(null);
      setEditImageB64(null);
      fetchProducts();
    } catch (err) {
      showToast('Failed: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (id, name) => {
    if (!confirm(`Archive ${name}?`)) return;
    try {
      const res = await fetch(`${API}/inventory/products/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      showToast(`${name} archived`);
      fetchProducts();
    } catch (err) {
      showToast('Failed: ' + err.message, 'error');
    }
  };

  const typeLabels = { consu: 'Goods', service: 'Service', combo: 'Combo' };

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
              <label className="block text-xs font-medium text-gray-500 mb-1">Product Type</label>
              <select value={createForm.type} onChange={e => setCreateForm(f => ({ ...f, type: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
                <option value="consu">Goods</option>
                <option value="service">Service</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Internal Ref</label>
              <input value={createForm.default_code} onChange={e => setCreateForm(f => ({ ...f, default_code: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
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
          {/* Image */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">Product Image</label>
            <div className="flex items-center gap-4">
              <ProductImage b64={createImageB64} size={16} />
              <div className="flex flex-col gap-1">
                <input ref={createFileRef} type="file" accept="image/*" onChange={handleCreateImageChange} className="hidden" />
                <button type="button" onClick={() => createFileRef.current?.click()} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-white flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" /> {createImageB64 ? 'Change' : 'Upload'}
                </button>
                {createImageB64 && <button type="button" onClick={() => setCreateImageB64(null)} className="text-xs text-red-400 hover:text-red-500">Remove</button>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={createForm.sale_ok} onChange={e => setCreateForm(f => ({ ...f, sale_ok: e.target.checked }))} className="rounded" /> Sales
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={createForm.purchase_ok} onChange={e => setCreateForm(f => ({ ...f, purchase_ok: e.target.checked }))} className="rounded" /> Purchase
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
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Ref</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">On Hand</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Forecasted</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Price</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Cost</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-12 text-gray-400">No products found</td></tr>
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
                        <td className="py-2 px-4 text-right text-gray-500">{p.qty_available}</td>
                        <td className="py-2 px-4 text-right text-gray-500">{p.virtual_available}</td>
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
                        <td className="py-3 px-4"><ProductImage b64={p.image_128} size={10} /></td>
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{p.name}</td>
                        <td className="py-3 px-4 text-gray-500 font-mono text-xs">{p.default_code || '—'}</td>
                        <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">{typeLabels[p.type] || p.type}</span></td>
                        <td className="py-3 px-4 text-right font-medium text-gray-900 dark:text-white">{p.qty_available ?? 0}</td>
                        <td className="py-3 px-4 text-right text-gray-500">{p.virtual_available ?? 0}</td>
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
//  TAB 4 — REPORTING
// ═══════════════════════════════════════════════════════════════════════════════

function ReportingTab({ showToast }) {
  const [subTab, setSubTab] = useState('stock');

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 -mb-px">
        {[
          { id: 'stock', label: 'Stock' },
          { id: 'moves', label: 'Moves History' },
          { id: 'analysis', label: 'Moves Analysis' },
        ].map(t => (
          <button key={t.id} onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${subTab === t.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >{t.label}</button>
        ))}
      </div>

      {subTab === 'stock' && <StockReport showToast={showToast} />}
      {subTab === 'moves' && <MovesHistoryReport showToast={showToast} />}
      {subTab === 'analysis' && <MovesAnalysis showToast={showToast} />}
    </div>
  );
}

function StockReport({ showToast }) {
  const [quants, setQuants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchStock = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (search) params.append('search', search);
      const res = await fetch(`${API}/inventory/stock?${params}`);
      const data = await res.json();
      setQuants(data.quants || []);
    } catch { showToast('Failed to load stock', 'error'); }
    finally { setLoading(false); }
  }, [search, showToast]);

  useEffect(() => { fetchStock(); }, [fetchStock]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by product..." className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
        </div>
        <button onClick={fetchStock} className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text="Loading stock..." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Product</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Location</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">On Hand</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Reserved</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Lot / Serial</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Incoming Date</th>
                </tr>
              </thead>
              <tbody>
                {quants.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-12 text-gray-400">No stock data found</td></tr>
                ) : quants.map(q => (
                  <tr key={q.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{m2oName(q.product_id)}</td>
                    <td className="py-3 px-4 text-gray-500">{m2oName(q.location_id)}</td>
                    <td className="py-3 px-4 text-right font-medium">{q.quantity}</td>
                    <td className="py-3 px-4 text-right text-gray-500">{q.reserved_quantity}</td>
                    <td className="py-3 px-4 text-gray-500">{m2oName(q.lot_id) || '—'}</td>
                    <td className="py-3 px-4 text-gray-500">{fmtDate(q.in_date)}</td>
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

function MovesHistoryReport({ showToast }) {
  const LIMIT = 50;
  const [moves, setMoves] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [offset, setOffset] = useState(0);

  const fetchMoves = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ offset, limit: LIMIT });
      if (search) params.append('search', search);
      if (stateFilter) params.append('state', stateFilter);
      const res = await fetch(`${API}/inventory/moves-history?${params}`);
      const data = await res.json();
      setMoves(data.moves || []);
      setTotal(data.total || 0);
    } catch { showToast('Failed to load moves', 'error'); }
    finally { setLoading(false); }
  }, [search, stateFilter, offset, showToast]);

  useEffect(() => { fetchMoves(); }, [fetchMoves]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setOffset(0); }} placeholder="Search by product..." className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white" />
        </div>
        <select value={stateFilter} onChange={e => { setStateFilter(e.target.value); setOffset(0); }} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 dark:text-white">
          <option value="">All States</option>
          <option value="draft">New</option>
          <option value="waiting">Waiting</option>
          <option value="confirmed">Confirmed</option>
          <option value="assigned">Available</option>
          <option value="done">Done</option>
          <option value="cancel">Cancelled</option>
        </select>
        <button onClick={fetchMoves} className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text="Loading moves..." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Reference</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Product</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">From</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">To</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Demand</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Done</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {moves.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-12 text-gray-400">No moves found</td></tr>
                ) : moves.map(m => (
                  <tr key={m.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-3 px-4 font-mono text-xs text-blue-600 dark:text-blue-400">{m.reference || '—'}</td>
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{m2oName(m.product_id)}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs">{m2oName(m.location_id)}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs">{m2oName(m.location_dest_id)}</td>
                    <td className="py-3 px-4 text-right">{m.product_uom_qty}</td>
                    <td className="py-3 px-4 text-right">{m.quantity}</td>
                    <td className="py-3 px-4 text-gray-500">{fmtDatetime(m.date)}</td>
                    <td className="py-3 px-4"><MoveStatusBadge state={m.state} /></td>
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

function MovesAnalysis({ showToast }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API}/inventory/products?limit=200`);
        const data = await res.json();
        setProducts(data.products || []);
      } catch { showToast('Failed to load analysis', 'error'); }
      finally { setLoading(false); }
    })();
  }, [showToast]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? <LoadingSpinner text="Loading analysis..." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Product</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">On Hand</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Incoming</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Outgoing</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Forecasted</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Free to Use</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Value</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">No products</td></tr>
                ) : products.map(p => (
                  <tr key={p.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{p.name}</td>
                    <td className="py-3 px-4 text-right font-medium">{p.qty_available ?? 0}</td>
                    <td className="py-3 px-4 text-right text-green-600">{p.incoming_qty ?? 0}</td>
                    <td className="py-3 px-4 text-right text-red-500">{p.outgoing_qty ?? 0}</td>
                    <td className="py-3 px-4 text-right">{p.virtual_available ?? 0}</td>
                    <td className="py-3 px-4 text-right">{p.free_qty ?? 0}</td>
                    <td className="py-3 px-4 text-right text-gray-500">{currency((p.qty_available ?? 0) * (p.standard_price ?? 0))}</td>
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
