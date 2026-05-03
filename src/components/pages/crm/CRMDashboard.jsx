'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users, Target, DollarSign, TrendingUp, Search,
  ChevronLeft, ChevronRight, Building2, Mail, Phone,
  Globe, MapPin, RefreshCw, Filter, Loader2, Columns3,
  Star, Clock, Eye, MoreHorizontal, User,
  Edit2, Trash2, X, Check, Plus, AlertTriangle, Save
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import FollowUpsTab from './FollowUpsTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const STAGE_COLORS = {
  'New': { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200', chart: '#3B82F6' },
  'Qualified': { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200', chart: '#8B5CF6' },
  'Proposition': { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200', chart: '#F59E0B' },
  'Won': { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200', chart: '#10B981' },
};

const DEFAULT_STAGE_COLOR = { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200', chart: '#6B7280' };

function StageBadge({ name }) {
  const colors = STAGE_COLORS[name] || DEFAULT_STAGE_COLOR;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors.bg} ${colors.text} ${colors.border} border`}>
      {name}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, subtitle, color = 'blue' }) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    purple: 'from-purple-500 to-purple-600',
    green: 'from-green-500 to-green-600',
    amber: 'from-amber-500 to-amber-600',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center`}>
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
      <span className="text-gray-500">{text}</span>
    </div>
  );
}

export default function CRMDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  // State
  const [stats, setStats] = useState(null);
  const [stages, setStages] = useState([]);
  const [leads, setLeads] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState({ stats: true, stages: true, leads: true, contacts: true, pipeline: true });
  const [error, setError] = useState({});

  // Leads state
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStageFilter, setLeadStageFilter] = useState('');
  const [leadOffset, setLeadOffset] = useState(0);
  const [leadTotal, setLeadTotal] = useState(0);
  const LEAD_LIMIT = 20;

  // Contacts state
  const [contactSearch, setContactSearch] = useState('');
  const [contactOffset, setContactOffset] = useState(0);
  const [contactTotal, setContactTotal] = useState(0);
  const CONTACT_LIMIT = 20;

  // Pipeline state
  const [pipelineColumns, setPipelineColumns] = useState([]);

  // CRUD state
  const [editingLead, setEditingLead] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deletingLead, setDeletingLead] = useState(null);
  const [creatingLead, setCreatingLead] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '', contact_name: '', partner_name: '', email_from: '',
    phone: '', expected_revenue: '', probability: '', description: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Show toast notification
  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchData = useCallback(async (endpoint, params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = `${API_URL}/api/v1/crm/${endpoint}${query ? `?${query}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${endpoint}: ${res.status} ${res.statusText}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Unknown error');
    return data;
  }, [API_URL]);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    setLoading(prev => ({ ...prev, stats: true }));
    try {
      const data = await fetchData('stats');
      setStats(data.data);
      setError(prev => ({ ...prev, stats: null }));
    } catch (e) {
      setError(prev => ({ ...prev, stats: e.message }));
    } finally {
      setLoading(prev => ({ ...prev, stats: false }));
    }
  }, [fetchData]);

  // Fetch stages
  const fetchStages = useCallback(async () => {
    setLoading(prev => ({ ...prev, stages: true }));
    try {
      const data = await fetchData('stages');
      setStages(data.data);
      setError(prev => ({ ...prev, stages: null }));
    } catch (e) {
      setError(prev => ({ ...prev, stages: e.message }));
    } finally {
      setLoading(prev => ({ ...prev, stages: false }));
    }
  }, [fetchData]);

  // Fetch leads
  const fetchLeads = useCallback(async () => {
    setLoading(prev => ({ ...prev, leads: true }));
    try {
      const params = { offset: leadOffset, limit: LEAD_LIMIT };
      if (leadSearch) params.search = leadSearch;
      if (leadStageFilter) params.stage_id = leadStageFilter;
      const data = await fetchData('leads', params);
      setLeads(data.data);
      setLeadTotal(data.total);
      setError(prev => ({ ...prev, leads: null }));
    } catch (e) {
      setError(prev => ({ ...prev, leads: e.message }));
    } finally {
      setLoading(prev => ({ ...prev, leads: false }));
    }
  }, [fetchData, leadSearch, leadStageFilter, leadOffset]);

  // Fetch contacts
  const fetchContacts = useCallback(async () => {
    setLoading(prev => ({ ...prev, contacts: true }));
    try {
      const params = { offset: contactOffset, limit: CONTACT_LIMIT };
      if (contactSearch) params.search = contactSearch;
      const data = await fetchData('contacts', params);
      setContacts(data.data);
      setContactTotal(data.total);
      setError(prev => ({ ...prev, contacts: null }));
    } catch (e) {
      setError(prev => ({ ...prev, contacts: e.message }));
    } finally {
      setLoading(prev => ({ ...prev, contacts: false }));
    }
  }, [fetchData, contactSearch, contactOffset]);

  // Fetch pipeline
  const fetchPipeline = useCallback(async () => {
    setLoading(prev => ({ ...prev, pipeline: true }));
    try {
      const data = await fetchData('pipeline', { limit_per_stage: 30 });
      setPipelineColumns(data.data);
      setError(prev => ({ ...prev, pipeline: null }));
    } catch (e) {
      setError(prev => ({ ...prev, pipeline: e.message }));
    } finally {
      setLoading(prev => ({ ...prev, pipeline: false }));
    }
    }, [fetchData]);

  // CRUD Operations
  const handleUpdateLead = async () => {
    if (!editingLead) return;
    setSaving(true);
    try {
      const body = {};
      Object.entries(editForm).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          if (key === 'expected_revenue' || key === 'probability') {
            body[key] = parseFloat(val) || 0;
          } else if (key === 'stage_id') {
            body[key] = parseInt(val) || editingLead.stage_id?.[0] || 1;
          } else {
            body[key] = val;
          }
        }
      });
      const res = await fetch(`${API_URL}/api/v1/crm/leads/${editingLead.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', `Lead "${editingLead.name}" updated & synced with Odoo ✓`);
        setEditingLead(null);
        fetchLeads();
        fetchStats();
        if (activeTab === 'pipeline') fetchPipeline();
      } else {
        showToast('error', data.error || 'Failed to update lead');
      }
    } catch (err) {
      showToast('error', `Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!deletingLead) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/crm/leads/${deletingLead.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('success', `Lead "${deletingLead.name}" deleted from Odoo ✓`);
        setDeletingLead(null);
        fetchLeads();
        fetchStats();
        if (activeTab === 'pipeline') fetchPipeline();
      } else {
        showToast('error', data.error || 'Failed to delete lead');
      }
    } catch (err) {
      showToast('error', `Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLead = async () => {
    if (!createForm.name.trim()) {
      showToast('error', 'Lead name is required');
      return;
    }
    setSaving(true);
    try {
      const body = {};
      Object.entries(createForm).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          if (key === 'expected_revenue' || key === 'probability') {
            body[key] = parseFloat(val) || 0;
          } else {
            body[key] = val;
          }
        }
      });
      const res = await fetch(`${API_URL}/api/v1/crm/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', `Lead "${createForm.name}" created in Odoo ✓`);
        setCreatingLead(false);
        setCreateForm({ name: '', contact_name: '', partner_name: '', email_from: '', phone: '', expected_revenue: '', probability: '', description: '' });
        fetchLeads();
        fetchStats();
        if (activeTab === 'pipeline') fetchPipeline();
      } else {
        showToast('error', data.error || 'Failed to create lead');
      }
    } catch (err) {
      showToast('error', `Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveStage = async (leadId, leadName, stageId, leadObj = null) => {
    // Find stage name from loaded stages list
    const stageObj = stages.find(s => s.id === stageId || s.id === parseInt(stageId));
    const stageName = stageObj?.name || '';
    const stageSlug = stageName.toLowerCase().includes('qualified') ? 'qualified'
                    : stageName.toLowerCase().includes('proposition') ? 'proposition'
                    : stageName.toLowerCase() === 'new' ? 'new'
                    : stageName.toLowerCase();

    const emailFrom   = leadObj?.email_from   || '';
    const partnerName = leadObj?.partner_name || '';

    // 1. Try to update Odoo (may fail if Odoo is down — that's OK)
    try {
      const res = await fetch(`${API_URL}/api/v1/crm/leads/${leadId}/stage?stage_id=${stageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message || `Lead moved to ${stageName}`);
        fetchPipeline();
        fetchStats();
      } else {
        showToast('error', data.detail || data.error || 'Failed to move lead in Odoo');
      }
    } catch (err) {
      showToast('error', `Odoo unavailable — stage move skipped (${err.message})`);
    }

    // 2. Always fire workflow trigger directly (independent of Odoo)
    if (stageSlug) {
      try {
        const payload = {
          lead_id: leadId,
          lead_name: leadName,
          stage: stageSlug,
          new_stage: stageSlug,
        };
        if (emailFrom) { payload.email = emailFrom; payload.email_from = emailFrom; }
        if (partnerName) payload.company_name = partnerName;
        await fetch(`${API_URL}/api/v1/workflows/trigger`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event_name: 'lead_stage_changed', event_data: payload }),
          signal: AbortSignal.timeout(10000),
        });
      } catch (wfErr) {
        console.warn('Workflow trigger failed (non-critical):', wfErr.message);
      }
    }
  };

  const openEditModal = (lead) => {
    setEditingLead(lead);
    setEditForm({
      name: lead.name || '',
      contact_name: lead.contact_name || '',
      partner_name: lead.partner_name || '',
      email_from: lead.email_from || '',
      phone: lead.phone || '',
      expected_revenue: lead.expected_revenue || '',
      probability: lead.probability || '',
      stage_id: Array.isArray(lead.stage_id) ? lead.stage_id[0] : (lead.stage_id || 1),
      description: lead.description || '',
    });
  };

  // Initial load
  useEffect(() => {
    fetchStats();
    fetchStages();
  }, [fetchStats, fetchStages]);

  // Fetch leads when tab or filters change
  useEffect(() => {
    if (activeTab === 'leads' || activeTab === 'overview') {
      fetchLeads();
    }
  }, [activeTab, fetchLeads]);

  // Fetch contacts when tab changes
  useEffect(() => {
    if (activeTab === 'contacts') {
      fetchContacts();
    }
  }, [activeTab, fetchContacts]);

  // Fetch pipeline when tab changes
  useEffect(() => {
    if (activeTab === 'pipeline') {
      fetchPipeline();
    }
  }, [activeTab, fetchPipeline]);

  // Fetch followups when tab changes
  useEffect(() => {
    if (activeTab === 'followups') {
      // FollowUpsTab handles its own data fetching
    }
  }, [activeTab]);

  // Reset pagination on search/filter change
  useEffect(() => { setLeadOffset(0); }, [leadSearch, leadStageFilter]);
  useEffect(() => { setContactOffset(0); }, [contactSearch]);

  const formatCurrency = (val) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}K`;
    return `$${val?.toFixed(0) || 0}`;
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: TrendingUp },
    { id: 'pipeline', label: 'Pipeline', icon: Columns3 },
    { id: 'leads', label: 'Leads', icon: Target },
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'followups', label: 'Follow Ups', icon: Clock },
  ];

  const pipelineChartData = stats?.pipeline?.map(p => ({
    name: p.name,
    leads: p.count,
    revenue: p.revenue,
    fill: (STAGE_COLORS[p.name] || DEFAULT_STAGE_COLOR).chart
  })) || [];

  return (
    <div className="p-2 space-y-6 max-w-8xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CRM Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time data from Odoo CRM</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCreatingLead(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
          >
            <Plus className="w-4 h-4" />
            New Lead
          </button>
          <button
            onClick={() => { fetchStats(); fetchStages(); if (activeTab === 'leads') fetchLeads(); if (activeTab === 'contacts') fetchContacts(); if (activeTab === 'pipeline') fetchPipeline(); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          {loading.stats ? (
            <LoadingSpinner text="Loading statistics..." />
          ) : error.stats ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">{error.stats}</div>
          ) : stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Contacts" value={stats.total_contacts} icon={Users} color="blue" />
              <StatCard title="Total Leads" value={stats.total_leads} icon={Target} color="purple" />
              <StatCard title="Pipeline Value" value={formatCurrency(stats.total_pipeline_value)} icon={DollarSign} color="green" />
              <StatCard
                title="Conversion Rate"
                value={`${stats.conversion_rate}%`}
                icon={TrendingUp}
                color="amber"
                subtitle={`${stats.won_count} won deals`}
              />
            </div>
          )}

          {/* Pipeline Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Leads by Stage */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Leads by Stage</h3>
              {loading.stats ? <LoadingSpinner /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={pipelineChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                      formatter={(value) => [value, 'Leads']}
                    />
                    <Bar dataKey="leads" radius={[6, 6, 0, 0]}>
                      {pipelineChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Revenue by Stage */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Stage</h3>
              {loading.stats ? <LoadingSpinner /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={pipelineChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={v => formatCurrency(v)} />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                      formatter={(value) => [formatCurrency(value), 'Revenue']}
                    />
                    <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                      {pipelineChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Pipeline Summary Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Pipeline Summary</h3>
            </div>
            {loading.stages ? <LoadingSpinner /> : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stage</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Leads</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">% of Pipeline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {stages.map(stage => {
                      const totalLeads = stages.reduce((sum, s) => sum + (s.lead_count || 0), 0);
                      const pct = totalLeads > 0 ? ((stage.lead_count / totalLeads) * 100).toFixed(1) : 0;
                      return (
                        <tr key={stage.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4"><StageBadge name={stage.name} /></td>
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{stage.lead_count}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{formatCurrency(stage.total_revenue || 0)}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[120px]">
                                <div
                                  className="h-2 rounded-full"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: (STAGE_COLORS[stage.name] || DEFAULT_STAGE_COLOR).chart
                                  }}
                                />
                              </div>
                              <span className="text-xs text-gray-500">{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pipeline Kanban View */}
      {activeTab === 'pipeline' && (
        <div className="space-y-4">
          {loading.pipeline ? (
            <LoadingSpinner text="Loading pipeline..." />
          ) : error.pipeline ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">{error.pipeline}</div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 'calc(100vh - 260px)' }}>
              {pipelineColumns.map(column => {
                const stageColor = STAGE_COLORS[column.name] || DEFAULT_STAGE_COLOR;
                const formatRevenue = (val) => {
                  if (!val) return '0 Rs.';
                  if (val >= 1000) return `${(val / 1000).toFixed(0)}k Rs.`;
                  return `${val.toLocaleString()} Rs.`;
                };
                return (
                  <div key={column.id} className="flex-shrink-0 w-[300px] flex flex-col bg-gray-50 rounded-xl">
                    {/* Column Header */}
                    <div className="p-3 border-b border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-800 text-sm">{column.name}</h3>
                        <span className="text-xs text-gray-500 font-medium">{formatRevenue(column.total_revenue)}</span>
                      </div>
                      {/* Stage progress bar */}
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, (column.leads.length / Math.max(column.lead_count, 1)) * 100)}%`,
                            backgroundColor: stageColor.chart
                          }}
                        />
                      </div>
                    </div>

                    {/* Lead Cards */}
                    <div className="flex-1 overflow-y-auto p-2 space-y-2" style={{ maxHeight: 'calc(100vh - 340px)' }}>
                      {column.leads.length === 0 ? (
                        <div className="text-center text-gray-400 text-sm py-8">No leads</div>
                      ) : (
                        column.leads.map(lead => (
                          <div
                            key={lead.id}
                            className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md hover:border-gray-300 transition-all cursor-pointer group"
                          >
                            {/* Lead Title */}
                            <div className="flex items-start justify-between mb-1.5">
                              <h4 className="font-semibold text-gray-900 text-sm leading-tight flex-1">{lead.name}</h4>
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-1">
                                <button
                                  onClick={(e) => { e.stopPropagation(); openEditModal(lead); }}
                                  className="p-1 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"
                                  title="Edit"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={(e) => { e.stopPropagation(); setDeletingLead(lead); }}
                                  className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Revenue (if any) */}
                            {lead.expected_revenue > 0 && (
                              <p className="text-xs text-gray-500 mb-1.5">
                                {Number(lead.expected_revenue).toLocaleString()} Rs.
                              </p>
                            )}

                            {/* Contact Name */}
                            {lead.contact_name && (
                              <p className="text-xs text-gray-600 mb-2">{lead.contact_name}</p>
                            )}

                            {/* Bottom row: stars, icons, avatar */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {/* Priority stars */}
                                <div className="flex">
                                  {[1, 2, 3].map(i => (
                                    <Star key={i} className="w-3 h-3 text-gray-300" />
                                  ))}
                                </div>
                                {/* Move stage */}
                                <select
                                  className="ml-1 text-[10px] bg-transparent border border-gray-200 rounded px-1 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                  value={column.id}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => {
                                    e.stopPropagation();
                                    handleMoveStage(lead.id, lead.name, parseInt(e.target.value), lead);
                                  }}
                                >
                                  {pipelineColumns.map(col => (
                                    <option key={col.id} value={col.id}>{col.name}</option>
                                  ))}
                                </select>
                              </div>
                              {/* Assignee avatar */}
                              <div className="w-6 h-6 rounded-full bg-teal-600 flex items-center justify-center">
                                <span className="text-[10px] font-bold text-white">
                                  {lead.user_id && Array.isArray(lead.user_id) ? lead.user_id[1]?.charAt(0)?.toUpperCase() : 'A'}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}

                      {/* Show more indicator */}
                      {column.lead_count > column.leads.length && (
                        <div className="text-center py-2">
                          <span className="text-xs text-gray-400">
                            +{column.lead_count - column.leads.length} more leads
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'leads' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search leads by name, contact, or company..."
                value={leadSearch}
                onChange={e => setLeadSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={leadStageFilter}
                onChange={e => setLeadStageFilter(e.target.value)}
                className="pl-10 pr-8 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer"
              >
                <option value="">All Stages</option>
                {stages.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.lead_count})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Leads Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {loading.leads ? <LoadingSpinner text="Loading leads..." /> : error.leads ? (
              <div className="p-4 text-red-600 text-sm">{error.leads}</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lead</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Company</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stage</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Probability</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {leads.length === 0 ? (
                        <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500 text-sm">No leads found</td></tr>
                      ) : leads.map(lead => (
                        <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900 text-sm">{lead.name}</div>
                            <div className="text-xs text-gray-400">{lead.create_date ? new Date(lead.create_date).toLocaleDateString() : ''}</div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{lead.contact_name || '-'}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{lead.partner_name || '-'}</td>
                          <td className="px-4 py-3 text-sm">
                            {lead.email_from ? (
                              <a href={`mailto:${lead.email_from}`} className="text-blue-600 hover:underline flex items-center gap-1">
                                <Mail className="w-3 h-3" />{lead.email_from}
                              </a>
                            ) : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {lead.phone ? (
                              <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{lead.phone}</span>
                            ) : '-'}
                          </td>
                          <td className="px-4 py-3">
                            <StageBadge name={Array.isArray(lead.stage_id) ? lead.stage_id[1] : lead.stage_id || 'Unknown'} />
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            {lead.expected_revenue ? formatCurrency(lead.expected_revenue) : '-'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-1.5 max-w-[60px]">
                                <div
                                  className="h-1.5 rounded-full bg-blue-500"
                                  style={{ width: `${lead.probability || 0}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-500">{lead.probability || 0}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEditModal(lead)}
                                className="p-1.5 rounded-md hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                                title="Edit lead"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletingLead(lead)}
                                className="p-1.5 rounded-md hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                                title="Delete lead"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Pagination */}
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
                  <span className="text-sm text-gray-500">
                    Showing {leadOffset + 1}-{Math.min(leadOffset + LEAD_LIMIT, leadTotal)} of {leadTotal} leads
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={leadOffset === 0}
                      onClick={() => setLeadOffset(Math.max(0, leadOffset - LEAD_LIMIT))}
                      className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={leadOffset + LEAD_LIMIT >= leadTotal}
                      onClick={() => setLeadOffset(leadOffset + LEAD_LIMIT)}
                      className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

{/* Contacts Tab Content */}
      {activeTab === 'contacts' && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search contacts by name or email..."
              value={contactSearch}
              onChange={e => setContactSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Contacts Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {loading.contacts ? <LoadingSpinner text="Loading contacts..." /> : error.contacts ? (
              <div className="p-4 text-red-600 text-sm">{error.contacts}</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Job Position</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Website</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {contacts.length === 0 ? (
                        <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500 text-sm">No contacts found</td></tr>
                      ) : contacts.map(contact => {
                        const location = [contact.city, contact.state_id && Array.isArray(contact.state_id) ? contact.state_id[1] : null, contact.country_id && Array.isArray(contact.country_id) ? contact.country_id[1] : null].filter(Boolean).join(', ');
                        return (
                          <tr key={contact.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${contact.is_company ? 'bg-blue-500' : 'bg-purple-500'}`}>
                                  {contact.name?.charAt(0)?.toUpperCase() || '?'}
                                </div>
                                <span className="font-medium text-gray-900 text-sm">{contact.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {contact.email ? (
                                <a href={`mailto:${contact.email}`} className="text-blue-600 hover:underline flex items-center gap-1">
                                  <Mail className="w-3 h-3" />{contact.email}
                                </a>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{contact.function || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {contact.phone ? (
                                <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{contact.phone}</span>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {location ? (
                                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{location}</span>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {contact.website ? (
                                <a href={contact.website.startsWith('http') ? contact.website : `https://${contact.website}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                                  <Globe className="w-3 h-3" />{contact.website}
                                </a>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${contact.is_company ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                {contact.is_company ? (
                                  <><Building2 className="w-3 h-3 mr-1" />Company</>
                                ) : (
                                  <><Users className="w-3 h-3 mr-1" />Individual</>
                                )}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {/* Pagination */}
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
                  <span className="text-sm text-gray-500">
                    Showing {contactOffset + 1}-{Math.min(contactOffset + CONTACT_LIMIT, contactTotal)} of {contactTotal} contacts
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={contactOffset === 0}
                      onClick={() => setContactOffset(Math.max(0, contactOffset - CONTACT_LIMIT))}
                      className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={contactOffset + CONTACT_LIMIT >= contactTotal}
                      onClick={() => setContactOffset(contactOffset + CONTACT_LIMIT)}
                      className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
         </div>
       )}

       {/* Follow-ups Tab */}
       {activeTab === 'followups' && (
         <FollowUpsTab />
       )}

         {/* ========== EDIT LEAD MODAL ========== */}
      {editingLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setEditingLead(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Edit Lead</h2>
                <p className="text-xs text-gray-500 mt-0.5">Changes sync directly to Odoo</p>
              </div>
              <button onClick={() => setEditingLead(null)} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lead Name *</label>
                <input type="text" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
                  <input type="text" value={editForm.contact_name || ''} onChange={e => setEditForm(f => ({ ...f, contact_name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                  <input type="text" value={editForm.partner_name || ''} onChange={e => setEditForm(f => ({ ...f, partner_name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" value={editForm.email_from || ''} onChange={e => setEditForm(f => ({ ...f, email_from: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input type="text" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Revenue</label>
                  <input type="number" value={editForm.expected_revenue || ''} onChange={e => setEditForm(f => ({ ...f, expected_revenue: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Probability %</label>
                  <input type="number" min="0" max="100" value={editForm.probability || ''} onChange={e => setEditForm(f => ({ ...f, probability: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
                  <select value={editForm.stage_id || 1} onChange={e => setEditForm(f => ({ ...f, stage_id: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description / Notes</label>
                <textarea rows={3} value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none" placeholder="Notes about this lead..." />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setEditingLead(null)} className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={handleUpdateLead} disabled={saving} className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Save & Sync to Odoo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== DELETE CONFIRMATION MODAL ========== */}
      {deletingLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setDeletingLead(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="p-6 text-center">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7 text-red-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Delete Lead</h2>
              <p className="text-sm text-gray-500 mb-1">
                Are you sure you want to delete <span className="font-semibold text-gray-900">"{deletingLead.name}"</span>?
              </p>
              <p className="text-xs text-red-500">
                This will permanently remove it from Odoo. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-3 p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setDeletingLead(null)} className="flex-1 px-4 py-2.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={handleDeleteLead} disabled={saving} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {saving ? 'Deleting...' : 'Delete from Odoo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== CREATE LEAD MODAL ========== */}
      {creatingLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setCreatingLead(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Create New Lead</h2>
                <p className="text-xs text-gray-500 mt-0.5">Will be created in Odoo CRM</p>
              </div>
              <button onClick={() => setCreatingLead(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lead Name *</label>
                <input type="text" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="e.g., Enterprise Software Deal" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
                  <input type="text" value={createForm.contact_name} onChange={e => setCreateForm(f => ({ ...f, contact_name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                  <input type="text" value={createForm.partner_name} onChange={e => setCreateForm(f => ({ ...f, partner_name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="Acme Inc." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" value={createForm.email_from} onChange={e => setCreateForm(f => ({ ...f, email_from: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="john@example.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input type="text" value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="+92-XXX-XXXXXXX" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expected Revenue</label>
                  <input type="number" value={createForm.expected_revenue} onChange={e => setCreateForm(f => ({ ...f, expected_revenue: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Probability %</label>
                  <input type="number" min="0" max="100" value={createForm.probability} onChange={e => setCreateForm(f => ({ ...f, probability: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="10" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description / Notes</label>
                <textarea rows={3} value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none" placeholder="Notes about this lead..." />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setCreatingLead(false)} className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={handleCreateLead} disabled={saving || !createForm.name.trim()} className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-green-500 rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {saving ? 'Creating...' : 'Create Lead in Odoo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== TOAST NOTIFICATION ========== */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border transition-all animate-in slide-in-from-bottom-5 ${
          toast.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {toast.type === 'success' ? <Check className="w-5 h-5 text-green-500" /> : <AlertTriangle className="w-5 h-5 text-red-500" />}
          <span className="text-sm font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-0.5 hover:bg-white/50 rounded"><X className="w-4 h-4" /></button>
        </div>
      )}
    </div>
  );
}
