'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import {
  TrendingUp, BarChart3, Target, Zap, Users, DollarSign, ShoppingCart,
  Activity, Package, RefreshCw, AlertTriangle, TrendingDown, Building2,
  UserCheck, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
const BASE = `${API}/api/v1`;

const CHART_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088fe', '#a4de6c', '#d0ed57'];

const TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: '6px',
    color: 'hsl(var(--card-foreground))',
    fontSize: '12px',
  },
};

function fmt(n, prefix = '') {
  if (n == null) return '–';
  if (n >= 1_000_000) return `${prefix}${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${prefix}${(n / 1_000).toFixed(1)}K`;
  return `${prefix}${Number(n).toLocaleString()}`;
}

function KPICard({ title, value, sub, icon: Icon, color = 'text-primary', trend }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {sub && (
          <p className={`text-xs mt-0.5 ${trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground'}`}>
            {sub}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Shimmer primitives ────────────────────────────────────────────────────────
function Shimmer({ className = '', style = {} }) {
  return <div className={`shimmer-effect ${className}`} style={style} />;
}

// KPI card skeleton — matches the real KPICard layout
function KPICardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Shimmer className="h-4 w-28" />
        <Shimmer className="h-4 w-4 rounded-full" />
      </CardHeader>
      <CardContent>
        <Shimmer className="h-7 w-24 mb-2" />
        <Shimmer className="h-3 w-36" />
      </CardContent>
    </Card>
  );
}

// Chart area skeleton
function ChartSkeleton({ height = 280 }) {
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1" style={{ height }}>
        {[55, 80, 45, 90, 60, 75, 50, 85, 65, 40, 70, 95].map((h, i) => (
          <Shimmer key={i} className="flex-1 rounded-t" style={{ height: `${h}%` }} />
        ))}
      </div>
      <Shimmer className="h-3 w-full mt-1" />
    </div>
  );
}

// Row-list skeleton (inventory / sales summary)
function RowListSkeleton({ rows = 6 }) {
  return (
    <div className="space-y-0">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex justify-between items-center py-2 border-b border-border last:border-0">
          <Shimmer className="h-3.5 w-32" />
          <Shimmer className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

// Grid-card skeleton (finance / HR overview)
function GridCardSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="p-3 rounded-lg border border-border bg-muted/30 space-y-2">
          <Shimmer className="h-3 w-24" />
          <Shimmer className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}

// Pie chart skeleton
function PieSkeleton() {
  const labelWidths = ['4rem', '3rem', '2.5rem'];
  return (
    <div className="flex flex-col items-center justify-center gap-4" style={{ height: 280 }}>
      <Shimmer className="h-44 w-44 rounded-full" />
      <div className="flex gap-4">
        {labelWidths.map((w, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Shimmer className="h-3 w-3 rounded-full" />
            <Shimmer className="h-3" style={{ width: w }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors]   = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setErrors({});

    const safe = async (key, url) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status}`);
        return await res.json();
      } catch (e) {
        setErrors(prev => ({ ...prev, [key]: e.message }));
        return null;
      }
    };

    const [crm, sales, inv, finance, hr, forecast] = await Promise.all([
      safe('crm',      `${BASE}/crm/stats`),
      safe('sales',    `${BASE}/sales/stats`),
      safe('inv',      `${BASE}/inventory/stats`),
      safe('finance',  `${BASE}/accounting/dashboard`),
      safe('hr',       `${BASE}/hr/stats`),
      safe('forecast', `${BASE}/forecasting/dashboard?days=90`),
    ]);

    setData({ crm, sales, inv, finance: finance?.data, hr, forecast });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── derived values ──────────────────────────────────────────────────────────
  const crmD    = data?.crm?.data   || data?.crm;
  const salesD  = data?.sales;
  const invD    = data?.inv;
  const finD    = data?.finance;
  const hrD     = data?.hr;
  const foreD   = data?.forecast;

  // Pipeline chart data from CRM
  const pipelineChart = crmD?.pipeline?.map(s => ({
    name: s.name,
    leads: s.count,
    revenue: Math.round(s.revenue),
  })) || [];

  // HR department breakdown chart
  const deptChart = hrD?.department_breakdown?.slice(0, 8).map(d => ({
    name: d.name,
    employees: d.count,
  })) || [];

  // Gender breakdown pie
  const genderChart = hrD?.gender_breakdown
    ? Object.entries(hrD.gender_breakdown).map(([k, v], i) => ({
        name: k === 'male' ? 'Male' : k === 'female' ? 'Female' : 'Other',
        value: v,
        color: CHART_COLORS[i],
      }))
    : [];

  // Forecasting chart
  const forecastChart = foreD?.predictions?.slice(0, 30).map(p => ({
    date: p.date?.slice(5) ?? p.period,
    forecast: Math.round(p.predicted_sales ?? p.value ?? 0),
    actual: p.actual_sales != null ? Math.round(p.actual_sales) : null,
  })) || [];

  // Category performance chart
  const categoryChart = foreD?.categories?.slice(0, 8).map(c => ({
    name: c.name?.slice(0, 20),
    sales: Math.round(c.total_sales ?? c.value ?? 0),
  })) || [];

  const anyError = Object.keys(errors).length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Business Analytics</h1>
          <p className="text-muted-foreground">Live data aggregated across all modules</p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error banner */}
      {anyError && (
        <div className="flex items-start gap-2 text-sm text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 px-4 py-3 rounded-lg">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Some modules could not be reached ({Object.keys(errors).join(', ')}).
            Data shown may be partial.{' '}
            <button onClick={load} className="underline font-medium">Retry</button>
          </span>
        </div>
      )}

      {/* ── Top KPIs ── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          [...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)
        ) : (
          <>
            <KPICard
              title="Total Revenue"
              value={fmt(finD?.total_revenue, '$')}
              sub={finD ? `${finD.total_posted_invoices?.toLocaleString()} posted invoices` : undefined}
              icon={DollarSign}
              color="text-green-600"
            />
            <KPICard
              title="Sales Orders"
              value={salesD?.total_orders?.toLocaleString() ?? '–'}
              sub={salesD ? `${salesD.total_quotations} quotations pending` : undefined}
              icon={ShoppingCart}
              color="text-blue-600"
            />
            <KPICard
              title="CRM Leads"
              value={crmD?.total_leads?.toLocaleString() ?? '–'}
              sub={crmD ? `${crmD.conversion_rate}% conversion rate` : undefined}
              icon={Building2}
              color="text-purple-600"
            />
            <KPICard
              title="Employees"
              value={hrD?.total_employees?.toLocaleString() ?? '–'}
              sub={hrD ? `${hrD.total_departments} departments` : undefined}
              icon={UserCheck}
              color="text-orange-600"
            />
          </>
        )}
      </div>

      {/* ── Second row KPIs ── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          [...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)
        ) : (
          <>
            <KPICard
              title="Outstanding Receivables"
              value={fmt(finD?.total_outstanding_receivables, '$')}
              sub={finD ? `${finD.overdue_invoices_count} overdue` : undefined}
              icon={TrendingDown}
              color="text-red-500"
              trend={finD?.overdue_invoices_count > 0 ? 'down' : undefined}
            />
            <KPICard
              title="Outstanding Payables"
              value={fmt(finD?.total_outstanding_payables, '$')}
              sub={finD ? `Payments this month: ${fmt(finD.payments_this_month, '$')}` : undefined}
              icon={DollarSign}
              color="text-yellow-600"
            />
            <KPICard
              title="Stock Value"
              value={fmt(invD?.stock_value, '$')}
              sub={invD ? `${invD.total_products?.toLocaleString()} products` : undefined}
              icon={Package}
              color="text-teal-600"
            />
            <KPICard
              title="Pipeline Value"
              value={fmt(crmD?.total_pipeline_value, '$')}
              sub={crmD ? `${crmD.won_count} deals won` : undefined}
              icon={Target}
              color="text-indigo-600"
              trend="up"
            />
          </>
        )}
      </div>

      {/* ── CRM Pipeline Chart + HR Departments ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>CRM Pipeline</CardTitle>
            <CardDescription>Leads and revenue by pipeline stage</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton height={280} /> : pipelineChart.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No pipeline data available</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={pipelineChart} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" orientation="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Tooltip {...TOOLTIP_STYLE} formatter={(v, n) => [n === 'revenue' ? fmt(v, '$') : v, n]} />
                  <Legend />
                  <Bar yAxisId="left" dataKey="leads" fill="hsl(var(--primary))" name="Leads" radius={[3,3,0,0]} />
                  <Bar yAxisId="right" dataKey="revenue" fill="#82ca9d" name="Revenue ($)" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>HR — Employees by Department</CardTitle>
            <CardDescription>Headcount distribution across departments</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton height={280} /> : deptChart.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No department data available</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={deptChart} layout="vertical" margin={{ top: 5, right: 20, left: 60, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={60} />
                  <Tooltip {...TOOLTIP_STYLE} />
                  <Bar dataKey="employees" fill="hsl(var(--primary))" name="Employees" radius={[0,3,3,0]}>
                    {deptChart.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Forecasting + Gender Breakdown ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sales Forecast (90 days)</CardTitle>
            <CardDescription>Predicted vs actual sales from forecasting engine</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton height={280} /> : forecastChart.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No forecast data available</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={forecastChart} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [fmt(v, '$'), '']} />
                  <Legend />
                  <Line type="monotone" dataKey="forecast" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Forecast" />
                  <Line type="monotone" dataKey="actual" stroke="#82ca9d" strokeWidth={2} dot={false} name="Actual" connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workforce — Gender Split</CardTitle>
            <CardDescription>HR gender distribution across the organisation</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <PieSkeleton /> : genderChart.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No HR data available</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={genderChart}
                    cx="50%" cy="50%"
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {genderChart.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip {...TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Category Performance ── */}
      {(loading || categoryChart.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Top Product Categories by Sales</CardTitle>
            <CardDescription>Revenue breakdown from Forecasting module</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton height={260} /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={categoryChart} margin={{ top: 5, right: 20, left: 0, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [fmt(v, '$'), 'Sales']} />
                  <Bar dataKey="sales" name="Sales" radius={[3,3,0,0]}>
                    {categoryChart.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Finance Summary Cards ── */}
      <Card>
        <CardHeader>
          <CardTitle>Finance Overview</CardTitle>
          <CardDescription>Live figures from Accounting module</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <GridCardSkeleton count={8} /> : !finD ? (
            <p className="text-sm text-muted-foreground">Finance data unavailable</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Revenue',       value: fmt(finD.total_revenue, '$'),                  color: 'text-green-600' },
                { label: 'Receivables',         value: fmt(finD.total_outstanding_receivables, '$'),  color: 'text-blue-600' },
                { label: 'Payables',            value: fmt(finD.total_outstanding_payables, '$'),     color: 'text-orange-600' },
                { label: 'Overdue Amount',      value: fmt(finD.overdue_invoices_amount, '$'),        color: 'text-red-600' },
                { label: 'Payments This Month', value: fmt(finD.payments_this_month, '$'),            color: 'text-teal-600' },
                { label: 'Posted Invoices',     value: finD.total_posted_invoices?.toLocaleString() ?? '–', color: 'text-purple-600' },
                { label: 'Posted Bills',        value: finD.total_posted_bills?.toLocaleString() ?? '–',   color: 'text-indigo-600' },
                { label: 'Draft Documents',     value: finD.draft_documents_count?.toLocaleString() ?? '–', color: 'text-muted-foreground' },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-lg border border-border bg-muted/30">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className={`text-lg font-bold mt-0.5 ${item.color}`}>{item.value}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Inventory + Sales Summary ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Inventory Summary</CardTitle>
            <CardDescription>Live stock and logistics data from Odoo</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <RowListSkeleton rows={8} /> : !invD ? (
              <p className="text-sm text-muted-foreground">Inventory data unavailable</p>
            ) : (
              <div className="space-y-2">
                {[
                  { label: 'Total Products',     value: invD.total_products?.toLocaleString() },
                  { label: 'Stock Value',         value: fmt(invD.stock_value, '$') },
                  { label: 'Total Receipts',      value: invD.total_receipts?.toLocaleString() },
                  { label: 'Pending Receipts',    value: invD.pending_receipts?.toLocaleString() },
                  { label: 'Total Deliveries',    value: invD.total_deliveries?.toLocaleString() },
                  { label: 'Pending Deliveries',  value: invD.pending_deliveries?.toLocaleString() },
                  { label: 'Total Warehouses',    value: invD.total_warehouses?.toLocaleString() },
                  { label: 'Stock Moves',         value: invD.total_moves?.toLocaleString() },
                ].map(r => (
                  <div key={r.label} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">{r.label}</span>
                    <span className="text-sm font-semibold">{r.value ?? '–'}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales Summary</CardTitle>
            <CardDescription>Live sales and product data from Odoo</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <RowListSkeleton rows={6} /> : !salesD ? (
              <p className="text-sm text-muted-foreground">Sales data unavailable</p>
            ) : (
              <div className="space-y-2">
                {[
                  { label: 'Total Revenue',         value: fmt(salesD.total_revenue, '$') },
                  { label: 'Confirmed Orders',       value: salesD.total_orders?.toLocaleString() },
                  { label: 'Quotations',             value: salesD.total_quotations?.toLocaleString() },
                  { label: 'Products',               value: salesD.total_products?.toLocaleString() },
                  { label: 'Customers',              value: salesD.total_customers?.toLocaleString() },
                  { label: 'To Invoice',             value: salesD.to_invoice?.toLocaleString() },
                ].map(r => (
                  <div key={r.label} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">{r.label}</span>
                    <span className="text-sm font-semibold">{r.value ?? '–'}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── HR Detail ── */}
      {(loading || hrD) && (
        <Card>
          <CardHeader>
            <CardTitle>HR Summary</CardTitle>
            <CardDescription>Workforce statistics from Odoo HR module</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <GridCardSkeleton count={6} /> : !hrD ? (
              <p className="text-sm text-muted-foreground">HR data unavailable</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Active Employees',    value: hrD.total_employees?.toLocaleString() },
                  { label: 'Archived Employees',  value: hrD.archived_employees?.toLocaleString() },
                  { label: 'Departments',         value: hrD.total_departments?.toLocaleString() },
                  { label: 'Job Positions',       value: hrD.total_jobs?.toLocaleString() },
                  { label: 'Open Positions',      value: hrD.total_open_positions?.toLocaleString() },
                  { label: 'Skills Assigned',     value: hrD.total_skills_assigned?.toLocaleString() },
                ].map(item => (
                  <div key={item.label} className="p-3 rounded-lg border border-border bg-muted/30">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-lg font-bold mt-0.5">{item.value ?? '–'}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
