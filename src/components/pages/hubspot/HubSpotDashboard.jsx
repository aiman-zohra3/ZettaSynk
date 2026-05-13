'use client';

import { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Users, Building2, Target, Package, Ticket, BarChart3,
  Search, Plus, Edit2, Trash2, X, Check, Loader2,
  RefreshCw, Eye, ChevronLeft, ChevronRight,
  DollarSign, Mail, Phone, Globe, MapPin,
  Save, MoreHorizontal, Filter, ExternalLink,
  AlertTriangle, Star, Clock, Briefcase, TrendingUp
} from 'lucide-react';
import {
  useHubspotStats, useHubspotContacts, useHubspotCompanies,
  useHubspotDeals, useHubspotOrders, useHubspotTickets,
  useHubspotDealPipelines, useHubspotOrderPipelines, useHubspotOwners,
  useHubspotContactMutations, useHubspotCompanyMutations,
  useHubspotDealMutations, useHubspotOrderMutations, useHubspotTicketMutations
} from '@/lib/hooks';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
const BASE = `${API}/api/v1/hubspot`;

function fmt(n) {
  if (n == null) return '–';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${Number(n).toLocaleString()}`;
}

function fmtDate(d) {
  if (!d) return '–';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function StatCard({ title, value, icon: Icon, color = 'blue', subtitle }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    red: 'from-red-500 to-red-600',
    cyan: 'from-cyan-500 to-cyan-600',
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

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="p-4 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">{title}</h3>
      <p className="text-sm text-gray-500">{description}</p>
    </div>
  );
}

function Pagination({ offset, limit, total, onPrev, onNext, loading }) {
  const canPrev = offset > 0;
  const canNext = offset + limit < total;
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-gray-500">
        Showing {offset + 1}–{Math.min(offset + limit, total)} of {total}
      </p>
      <div className="flex gap-2">
        <button onClick={onPrev} disabled={!canPrev || loading}
          className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800">
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        <button onClick={onNext} disabled={!canNext || loading}
          className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800">
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ConfirmDialog({ open, title, message, onConfirm, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-full bg-red-100 text-red-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onCancel} disabled={loading}
            className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm disabled:opacity-50 hover:bg-red-700">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({ open, title, fields, values, onChange, onSave, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-lg w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onCancel} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-3">
          {fields.map(f => (
            <div key={f.key}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {f.label}{f.required && ' *'}
              </label>
              {f.type === 'textarea' ? (
                <textarea value={values[f.key] || ''} onChange={e => onChange(f.key, e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm" rows={3} />
              ) : f.type === 'select' ? (
                <select value={values[f.key] || ''} onChange={e => onChange(f.key, e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm">
                  {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input type={f.type || 'text'} value={values[f.key] || ''} onChange={e => onChange(f.key, e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm" placeholder={f.placeholder} />
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button onClick={onCancel} disabled={loading}
            className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
            Cancel
          </button>
          <button onClick={onSave} disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50 hover:bg-blue-700">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONTACTS TAB
// ═══════════════════════════════════════════════════════════════════════════════
function ContactsTab({ showToast }) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useHubspotContacts({ search, offset, limit: LIMIT });
  const { create, update, remove } = useHubspotContactMutations();

  const contacts = data?.data || [];
  const total = data?.total || 0;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['hubspot'] });

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ email: '', firstname: '', lastname: '', company: '', phone: '' });
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreate = async () => {
    if (!createForm.email) return showToast('Email is required', 'error');
    setSaving(true);
    try {
      await create.mutateAsync(createForm);
      showToast('Contact created', 'success');
      setCreating(false);
      setCreateForm({ email: '', firstname: '', lastname: '', company: '', phone: '' });
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const openEdit = (c) => {
    setEditing(c.id);
    setEditForm({ firstname: c.firstname || '', lastname: c.lastname || '', email: c.email || '', company: c.company || '', phone: c.phone || '' });
  };

  const handleEdit = async () => {
    if (!editForm.email) return showToast('Email is required', 'error');
    setSaving(true);
    try {
      await update.mutateAsync({ id: editing, ...editForm });
      showToast('Contact updated', 'success');
      setEditing(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await remove.mutateAsync(deleteTarget);
      showToast('Contact deleted', 'success');
      setDeleteTarget(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search contacts by email..." value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> Add Contact
        </button>
        <button onClick={() => refetch()} className="p-2.5 border rounded-lg hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {creating && (
        <div className="bg-white border rounded-xl p-4 space-y-3">
          <h3 className="font-medium">New Contact</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Email *" value={createForm.email} onChange={e => setCreateForm(p => ({ ...p, email: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="First Name" value={createForm.firstname} onChange={e => setCreateForm(p => ({ ...p, firstname: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Last Name" value={createForm.lastname} onChange={e => setCreateForm(p => ({ ...p, lastname: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Company" value={createForm.company} onChange={e => setCreateForm(p => ({ ...p, company: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Phone" value={createForm.phone} onChange={e => setCreateForm(p => ({ ...p, phone: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
            </button>
            <button onClick={() => setCreating(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <LoadingSpinner text="Loading contacts..." /> : contacts.length === 0 ? (
        <EmptyState icon={Users} title="No contacts found" description="Add your first contact or adjust your search." />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Company</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Phone</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Stage</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map(c => (
                <tr key={c.id} className="border-t hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium">{c.firstname || ''} {c.lastname || ''}</td>
                  <td className="px-4 py-3 text-blue-600">{c.email}</td>
                  <td className="px-4 py-3">{c.company || '–'}</td>
                  <td className="px-4 py-3">{c.phone || '–'}</td>
                  <td className="px-4 py-3">
                    {c.hs_lead_status && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">{c.hs_lead_status}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(c.hs_createdate || c.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(c)} className="p-1.5 hover:bg-blue-50 rounded text-blue-600" title="Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(c.id)} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3">
            <Pagination offset={offset} limit={LIMIT} total={total}
              onPrev={() => setOffset(Math.max(0, offset - LIMIT))}
              onNext={() => setOffset(offset + LIMIT)} loading={isLoading} />
          </div>
        </div>
      )}

      <EditModal open={!!editing} title="Edit Contact"
        fields={[
          { key: 'email', label: 'Email', required: true },
          { key: 'firstname', label: 'First Name' },
          { key: 'lastname', label: 'Last Name' },
          { key: 'company', label: 'Company' },
          { key: 'phone', label: 'Phone' },
        ]}
        values={editForm}
        onChange={(k, v) => setEditForm(p => ({ ...p, [k]: v }))}
        onSave={handleEdit}
        onCancel={() => setEditing(null)}
        loading={saving}
      />

      <ConfirmDialog open={!!deleteTarget} title="Delete Contact"
        message="Are you sure you want to delete this contact? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPANIES TAB
// ═══════════════════════════════════════════════════════════════════════════════
function CompaniesTab({ showToast }) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useHubspotCompanies({ search, offset, limit: LIMIT });
  const { create, update, remove } = useHubspotCompanyMutations();

  const companies = data?.data || [];
  const total = data?.total || 0;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['hubspot'] });

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', domain: '', industry: '', phone: '' });
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreate = async () => {
    if (!createForm.name) return showToast('Company name is required', 'error');
    setSaving(true);
    try {
      await create.mutateAsync(createForm);
      showToast('Company created', 'success');
      setCreating(false);
      setCreateForm({ name: '', domain: '', industry: '', phone: '' });
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const openEdit = (c) => {
    setEditing(c.id);
    setEditForm({ name: c.name || '', domain: c.domain || '', industry: c.industry || '', phone: c.phone || '', numberofemployees: c.numberofemployees || '', annualrevenue: c.annualrevenue || '' });
  };

  const handleEdit = async () => {
    if (!editForm.name) return showToast('Company name is required', 'error');
    setSaving(true);
    try {
      await update.mutateAsync({ id: editing, ...editForm });
      showToast('Company updated', 'success');
      setEditing(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await remove.mutateAsync(deleteTarget);
      showToast('Company deleted', 'success');
      setDeleteTarget(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search companies by name..." value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> Add Company
        </button>
        <button onClick={() => refetch()} className="p-2.5 border rounded-lg hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {creating && (
        <div className="bg-white border rounded-xl p-4 space-y-3">
          <h3 className="font-medium">New Company</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Company Name *" value={createForm.name} onChange={e => setCreateForm(p => ({ ...p, name: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Domain" value={createForm.domain} onChange={e => setCreateForm(p => ({ ...p, domain: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Industry" value={createForm.industry} onChange={e => setCreateForm(p => ({ ...p, industry: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Phone" value={createForm.phone} onChange={e => setCreateForm(p => ({ ...p, phone: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
            </button>
            <button onClick={() => setCreating(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <LoadingSpinner text="Loading companies..." /> : companies.length === 0 ? (
        <EmptyState icon={Building2} title="No companies found" description="Add your first company or adjust your search." />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Domain</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Industry</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Employees</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Revenue</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map(c => (
                <tr key={c.id} className="border-t hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-blue-600">{c.domain || '–'}</td>
                  <td className="px-4 py-3">{c.industry || '–'}</td>
                  <td className="px-4 py-3">{c.numberofemployees ? Number(c.numberofemployees).toLocaleString() : '–'}</td>
                  <td className="px-4 py-3">{c.annualrevenue ? fmt(Number(c.annualrevenue)) : '–'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(c)} className="p-1.5 hover:bg-blue-50 rounded text-blue-600" title="Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(c.id)} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3">
            <Pagination offset={offset} limit={LIMIT} total={total}
              onPrev={() => setOffset(Math.max(0, offset - LIMIT))}
              onNext={() => setOffset(offset + LIMIT)} loading={isLoading} />
          </div>
        </div>
      )}

      <EditModal open={!!editing} title="Edit Company"
        fields={[
          { key: 'name', label: 'Company Name', required: true },
          { key: 'domain', label: 'Domain' },
          { key: 'industry', label: 'Industry' },
          { key: 'phone', label: 'Phone' },
          { key: 'numberofemployees', label: 'Employees', type: 'number' },
          { key: 'annualrevenue', label: 'Annual Revenue', type: 'number' },
        ]}
        values={editForm}
        onChange={(k, v) => setEditForm(p => ({ ...p, [k]: v }))}
        onSave={handleEdit}
        onCancel={() => setEditing(null)}
        loading={saving}
      />

      <ConfirmDialog open={!!deleteTarget} title="Delete Company"
        message="Are you sure you want to delete this company? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DEALS TAB
// ══════════════════════════════════════════════════════════════════════════════
function DealsTab({ showToast }) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useHubspotDeals({ search, offset, limit: LIMIT });
  const { create, update, remove } = useHubspotDealMutations();
  const deals = data?.data || [];
  const total = data?.total || 0;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['hubspot'] });

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ dealname: '', amount: '', closedate: '' });
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreate = async () => {
    if (!createForm.dealname) return showToast('Deal name is required', 'error');
    setSaving(true);
    try {
      const props = { ...createForm };
      if (props.amount) props.amount = parseFloat(props.amount);
      await create.mutateAsync(props);
      showToast('Deal created', 'success');
      setCreating(false);
      setCreateForm({ dealname: '', amount: '', closedate: '' });
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const openEdit = (d) => {
    setEditing(d.id);
    setEditForm({ dealname: d.dealname || '', amount: d.amount || '', closedate: d.closedate || '', dealstage: d.dealstage || '', description: d.description || '' });
  };

  const handleEdit = async () => {
    if (!editForm.dealname) return showToast('Deal name is required', 'error');
    setSaving(true);
    try {
      const props = { ...editForm };
      if (props.amount) props.amount = parseFloat(props.amount);
      await update.mutateAsync({ id: editing, ...props });
      showToast('Deal updated', 'success');
      setEditing(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await remove.mutateAsync(deleteTarget);
      showToast('Deal deleted', 'success');
      setDeleteTarget(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search deals by name..." value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> Add Deal
        </button>
        <button onClick={() => refetch()} className="p-2.5 border rounded-lg hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {creating && (
        <div className="bg-white border rounded-xl p-4 space-y-3">
          <h3 className="font-medium">New Deal</h3>
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="Deal Name *" value={createForm.dealname} onChange={e => setCreateForm(p => ({ ...p, dealname: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Amount" type="number" value={createForm.amount} onChange={e => setCreateForm(p => ({ ...p, amount: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Close Date (YYYY-MM-DD)" value={createForm.closedate} onChange={e => setCreateForm(p => ({ ...p, closedate: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
            </button>
            <button onClick={() => setCreating(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <LoadingSpinner text="Loading deals..." /> : deals.length === 0 ? (
        <EmptyState icon={Target} title="No deals found" description="Create your first deal to get started." />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Deal Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Amount</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Stage</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Close Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {deals.map(d => (
                <tr key={d.id} className="border-t hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium">{d.dealname}</td>
                  <td className="px-4 py-3 font-semibold text-green-600">{d.amount ? fmt(Number(d.amount)) : '–'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs">{d.dealstage || '–'}</span>
                  </td>
                  <td className="px-4 py-3">{fmtDate(d.closedate)}</td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(d.createdate)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(d)} className="p-1.5 hover:bg-blue-50 rounded text-blue-600" title="Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(d.id)} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3">
            <Pagination offset={offset} limit={LIMIT} total={total}
              onPrev={() => setOffset(Math.max(0, offset - LIMIT))}
              onNext={() => setOffset(offset + LIMIT)} loading={isLoading} />
          </div>
        </div>
      )}

      <EditModal open={!!editing} title="Edit Deal"
        fields={[
          { key: 'dealname', label: 'Deal Name', required: true },
          { key: 'amount', label: 'Amount', type: 'number' },
          { key: 'closedate', label: 'Close Date' },
          { key: 'dealstage', label: 'Stage' },
          { key: 'description', label: 'Description', type: 'textarea' },
        ]}
        values={editForm}
        onChange={(k, v) => setEditForm(p => ({ ...p, [k]: v }))}
        onSave={handleEdit}
        onCancel={() => setEditing(null)}
        loading={saving}
      />

      <ConfirmDialog open={!!deleteTarget} title="Delete Deal"
        message="Are you sure you want to delete this deal? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ORDERS TAB
// ═══════════════════════════════════════════════════════════════════════════════
function OrdersTab({ showToast }) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useHubspotOrders({ search, offset, limit: LIMIT });
  const { create, update, remove } = useHubspotOrderMutations();

  const orders = data?.data || [];
  const total = data?.total || 0;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['hubspot'] });

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    hs_order_name: '',
    hs_order_stage: '',
    hs_order_source_store: '',
    hs_order_description: ''
  });
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreate = async () => {
    if (!createForm.hs_order_name) return showToast('Order name is required', 'error');
    setSaving(true);
    try {
      await create.mutateAsync(createForm);
      showToast('Order created', 'success');
      setCreating(false);
      setCreateForm({ hs_order_name: '', hs_order_stage: '', hs_order_source_store: '', hs_order_description: '' });
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const openEdit = (o) => {
    setEditing(o.id);
    setEditForm({
      hs_order_name: o.hs_order_name || '',
      hs_order_stage: o.hs_order_stage || '',
      hs_order_source_store: o.hs_order_source_store || '',
      hs_order_description: o.hs_order_description || '',
    });
  };

  const handleEdit = async () => {
    if (!editForm.hs_order_name) return showToast('Order name is required', 'error');
    setSaving(true);
    try {
      await update.mutateAsync({ id: editing, ...editForm });
      showToast('Order updated', 'success');
      setEditing(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await remove.mutateAsync(deleteTarget);
      showToast('Order deleted', 'success');
      setDeleteTarget(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search orders..." value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> Add Order
        </button>
        <button onClick={() => refetch()} className="p-2.5 border rounded-lg hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {creating && (
        <div className="bg-white border rounded-xl p-4 space-y-3">
          <h3 className="font-medium">New Order</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Order Name *" value={createForm.hs_order_name} onChange={e => setCreateForm(p => ({ ...p, hs_order_name: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Stage" value={createForm.hs_order_stage} onChange={e => setCreateForm(p => ({ ...p, hs_order_stage: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Source Store" value={createForm.hs_order_source_store} onChange={e => setCreateForm(p => ({ ...p, hs_order_source_store: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <textarea placeholder="Description" value={createForm.hs_order_description} onChange={e => setCreateForm(p => ({ ...p, hs_order_description: e.target.value }))}
              className="col-span-2 px-3 py-2 border rounded-lg text-sm h-20" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
            </button>
            <button onClick={() => setCreating(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <LoadingSpinner text="Loading orders..." /> : orders.length === 0 ? (
        <EmptyState icon={Package} title="No orders found" description="No orders in your HubSpot account." />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Stage</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Source Store</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Created Date</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id} className="border-t hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium">{o.hs_order_name || '–'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs">{o.hs_order_stage || '–'}</span>
                  </td>
                  <td className="px-4 py-3">{o.hs_order_source_store || '–'}</td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(o.createdate || o.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(o)} className="p-1.5 hover:bg-blue-50 rounded text-blue-600" title="Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(o.id)} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3">
            <Pagination offset={offset} limit={LIMIT} total={total}
              onPrev={() => setOffset(Math.max(0, offset - LIMIT))}
              onNext={() => setOffset(offset + LIMIT)} loading={isLoading} />
          </div>
        </div>
      )}

      <EditModal open={!!editing} title="Edit Order"
        fields={[
          { key: 'hs_order_name', label: 'Order Name', required: true },
          { key: 'hs_order_stage', label: 'Stage' },
          { key: 'hs_order_source_store', label: 'Source Store' },
          { key: 'hs_order_description', label: 'Description', type: 'textarea' },
        ]}
        values={editForm}
        onChange={(k, v) => setEditForm(p => ({ ...p, [k]: v }))}
        onSave={handleEdit}
        onCancel={() => setEditing(null)}
        loading={saving}
      />

      <ConfirmDialog open={!!deleteTarget} title="Delete Order"
        message="Are you sure you want to delete this order? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// TICKETS TAB
// ═══════════════════════════════════════════════════════════════════════════════
function TicketsTab({ showToast }) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useHubspotTickets({ search, offset, limit: LIMIT });
  const { create, update, remove } = useHubspotTicketMutations();
  const tickets = data?.data || [];
  const total = data?.total || 0;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['hubspot'] });

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ subject: '', content: '', hs_ticket_priority: 'MEDIUM' });
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreate = async () => {
    if (!createForm.subject) return showToast('Subject is required', 'error');
    setSaving(true);
    try {
      await create.mutateAsync(createForm);
      showToast('Ticket created', 'success');
      setCreating(false);
      setCreateForm({ subject: '', content: '', hs_ticket_priority: 'MEDIUM' });
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const openEdit = (t) => {
    setEditing(t.id);
    setEditForm({ subject: t.subject || '', content: t.content || '', hs_ticket_priority: t.hs_ticket_priority || 'MEDIUM', hs_ticket_status: t.hs_ticket_status || '' });
  };

  const handleEdit = async () => {
    if (!editForm.subject) return showToast('Subject is required', 'error');
    setSaving(true);
    try {
      await update.mutateAsync({ id: editing, ...editForm });
      showToast('Ticket updated', 'success');
      setEditing(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await remove.mutateAsync(deleteTarget);
      showToast('Ticket deleted', 'success');
      setDeleteTarget(null);
      invalidate();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const statusColors = {
    OPEN: 'bg-red-100 text-red-700',
    CLOSED: 'bg-green-100 text-green-700',
    IN_PROGRESS: 'bg-blue-100 text-blue-700',
    WAITING_ON_CUSTOMER: 'bg-yellow-100 text-yellow-700',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search tickets..." value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> New Ticket
        </button>
        <button onClick={() => refetch()} className="p-2.5 border rounded-lg hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {creating && (
        <div className="bg-white border rounded-xl p-4 space-y-3">
          <h3 className="font-medium">New Ticket</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Subject *" value={createForm.subject} onChange={e => setCreateForm(p => ({ ...p, subject: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm" />
            <select value={createForm.hs_ticket_priority} onChange={e => setCreateForm(p => ({ ...p, hs_ticket_priority: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
            <textarea placeholder="Description" value={createForm.content} onChange={e => setCreateForm(p => ({ ...p, content: e.target.value }))}
              className="col-span-2 px-3 py-2 border rounded-lg text-sm h-20" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
            </button>
            <button onClick={() => setCreating(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <LoadingSpinner text="Loading tickets..." /> : tickets.length === 0 ? (
        <EmptyState icon={Ticket} title="No tickets found" description="All caught up! No open tickets." />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Subject</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Priority</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(t => (
                <tr key={t.id} className="border-t hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium">{t.subject}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${statusColors[t.hs_ticket_status] || 'bg-gray-100 text-gray-700'}`}>
                      {t.hs_ticket_status || '–'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      t.hs_ticket_priority === 'URGENT' ? 'bg-red-100 text-red-700' :
                      t.hs_ticket_priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>{t.hs_ticket_priority || '–'}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(t.createdate)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(t)} className="p-1.5 hover:bg-blue-50 rounded text-blue-600" title="Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(t.id)} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3">
            <Pagination offset={offset} limit={LIMIT} total={total}
              onPrev={() => setOffset(Math.max(0, offset - LIMIT))}
              onNext={() => setOffset(offset + LIMIT)} loading={isLoading} />
          </div>
        </div>
      )}

      <EditModal open={!!editing} title="Edit Ticket"
        fields={[
          { key: 'subject', label: 'Subject', required: true },
          { key: 'hs_ticket_priority', label: 'Priority', type: 'select', options: [
            { value: 'LOW', label: 'Low' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HIGH', label: 'High' },
            { value: 'URGENT', label: 'Urgent' },
          ]},
          { key: 'hs_ticket_status', label: 'Status', type: 'select', options: [
            { value: '', label: '–' },
            { value: 'OPEN', label: 'Open' },
            { value: 'CLOSED', label: 'Closed' },
            { value: 'IN_PROGRESS', label: 'In Progress' },
            { value: 'WAITING_ON_CUSTOMER', label: 'Waiting on Customer' },
          ]},
          { key: 'content', label: 'Description', type: 'textarea' },
        ]}
        values={editForm}
        onChange={(k, v) => setEditForm(p => ({ ...p, [k]: v }))}
        onSave={handleEdit}
        onCancel={() => setEditing(null)}
        loading={saving}
      />

      <ConfirmDialog open={!!deleteTarget} title="Delete Ticket"
        message="Are you sure you want to delete this ticket? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ANALYTICS TAB
// ═══════════════════════════════════════════════════════════════════════════════
function AnalyticsTab() {
  const { data: stats, isLoading } = useHubspotStats();
  const { data: pipelines } = useHubspotDealPipelines();
  const { data: owners } = useHubspotOwners();

  const s = stats?.data || {};

  if (isLoading) return <LoadingSpinner text="Loading analytics..." />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Contacts" value={s.total_contacts?.toLocaleString() || 0} icon={Users} color="blue" />
        <StatCard title="Total Companies" value={s.total_companies?.toLocaleString() || 0} icon={Building2} color="green" />
        <StatCard title="Total Deals" value={s.total_deals?.toLocaleString() || 0} icon={Target} color="purple" />
        <StatCard title="Deal Pipeline Value" value={fmt(s.total_deal_value || 0)} icon={DollarSign} color="orange" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="bg-white border rounded-xl p-5">
          <h3 className="font-medium mb-4">Deal Pipelines</h3>
          {pipelines?.data?.map(p => (
            <div key={p.id} className="mb-3">
              <p className="font-medium text-sm">{p.label}</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {p.stages?.map(s => (
                  <span key={s.id} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-xs">{s.label}</span>
                ))}
              </div>
            </div>
          )) || <p className="text-gray-400 text-sm">No pipelines found</p>}
        </div>

        <div className="bg-white border rounded-xl p-5">
          <h3 className="font-medium mb-4">Team Members</h3>
          {owners?.data?.map(o => (
            <div key={o.id} className="flex items-center gap-3 py-2 border-b last:border-0">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-medium">
                {o.first_name?.[0]}{o.last_name?.[0]}
              </div>
              <div>
                <p className="text-sm font-medium">{o.first_name} {o.last_name}</p>
                <p className="text-xs text-gray-400">{o.email}</p>
              </div>
            </div>
          )) || <p className="text-gray-400 text-sm">No owners found</p>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Orders" value={s.total_orders?.toLocaleString() || 0} icon={Package} color="cyan" />
        <StatCard title="Tickets" value={s.total_tickets?.toLocaleString() || 0} icon={Ticket} color="red" />
        <StatCard title="Team Size" value={owners?.data?.length || 0} icon={Users} color="green" subtitle="Active owners" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
export default function HubSpotDashboard() {
  const [activeTab, setActiveTab] = useState('contacts');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const tabs = [
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'deals', label: 'Deals', icon: Target },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'tickets', label: 'Tickets', icon: Ticket },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="p-6 space-y-6">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white text-sm ${
          toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
        }`}>
          {toast.msg}
        </div>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">HubSpot CRM</h1>
          <p className="text-sm text-gray-500">Manage your contacts, deals, and pipeline</p>
        </div>
      </div>

      <div className="border-b">
        <nav className="flex gap-1 -mb-px">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}>
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === 'contacts' && <ContactsTab showToast={showToast} />}
      {activeTab === 'companies' && <CompaniesTab showToast={showToast} />}
      {activeTab === 'deals' && <DealsTab showToast={showToast} />}
      {activeTab === 'orders' && <OrdersTab showToast={showToast} />}
      {activeTab === 'tickets' && <TicketsTab showToast={showToast} />}
      {activeTab === 'analytics' && <AnalyticsTab />}
    </div>
  );
}
