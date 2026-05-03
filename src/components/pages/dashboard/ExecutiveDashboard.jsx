'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, Legend
} from 'recharts';
import {
  DollarSign, Users, Package, AlertTriangle, TrendingUp, Building2,
  ShoppingCart, RefreshCw, MessageSquare, UserCheck, Target,
  Activity
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
const BASE = `${API}/api/v1`;

const CHART_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088fe', '#a4de6c'];

function fmt(n, prefix = '') {
  if (n == null) return '–';
  if (n >= 1_000_000) return `${prefix}${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${prefix}${(n / 1_000).toFixed(1)}K`;
  return `${prefix}${Number(n).toLocaleString()}`;
}

// ── Shimmer ──────────────────────────────────────────────────────────────────
function Shimmer({ className = '', style = {} }) {
  return <div className={`shimmer-effect ${className}`} style={style} />;
}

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

function ChartSkeleton({ height = 300 }) {
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1" style={{ height }}>
        {[55, 80, 45, 90, 60, 75, 50, 85, 65, 40, 70, 95].map((h, i) => (
          <Shimmer key={i} className="flex-1 rounded-t" style={{ height: `${h}%` }} />
        ))}
      </div>
      <Shimmer className="h-3 w-full" />
    </div>
  );
}

function RowListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex items-start gap-3">
          <Shimmer className="h-5 w-14 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Shimmer className="h-3.5 w-full" />
            <Shimmer className="h-3 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}

function QuickActionsSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3">
          <Shimmer className="h-5 w-5 rounded" />
          <div className="space-y-1.5 flex-1">
            <Shimmer className="h-3.5 w-28" />
            <Shimmer className="h-3 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Quick Actions (static) ──────────────────────────────────────────────────
const quickActions = [
  { title: 'Ask AI Assistant', description: 'Get insights from your data', icon: MessageSquare, href: '/ai-assistant', color: 'text-blue-600' },
  { title: 'View Analytics', description: 'Detailed analytics', icon: TrendingUp, href: '/analytics', color: 'text-orange-600' },
  { title: 'Inventory', description: 'Manage stock', icon: Package, href: '/inventory', color: 'text-green-600' },
  { title: 'CRM Pipeline', description: 'Leads & deals', icon: Building2, href: '/crm', color: 'text-purple-600' },
  { title: 'Check Anomalies', description: 'Review alerts', icon: AlertTriangle, href: '/anomalies', color: 'text-red-600' },
];

export function ExecutiveDashboard() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});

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

    const [crm, sales, inv, finance, hr] = await Promise.all([
      safe('crm', `${BASE}/crm/stats`),
      safe('sales', `${BASE}/sales/stats`),
      safe('inv', `${BASE}/inventory/stats`),
      safe('finance', `${BASE}/accounting/dashboard`),
      safe('hr', `${BASE}/hr/stats`),
    ]);

    setData({ crm, sales, inv, finance: finance?.data, hr });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const crmD = data?.crm?.data || data?.crm;
  const salesD = data?.sales;
  const invD = data?.inv;
  const finD = data?.finance;
  const hrD = data?.hr;

  // ── Derived chart data ──────────────────────────────────────────────────────
  const pipelineChart = crmD?.pipeline?.map(s => ({
    name: s.name?.length > 12 ? s.name.slice(0, 12) + '…' : s.name,
    leads: s.count,
    revenue: Math.round(s.revenue),
  })) || [];

  const topProducts = salesD?.top_products?.slice(0, 6).map(p => ({
    category: p.name?.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
    value: Math.round(p.revenue || p.total || 0),
  })) || [];

  const recentActivities = crmD?.recent_leads?.slice(0, 6).map((lead, i) => ({
    id: i,
    type: 'lead',
    description: `New lead: ${lead.name} — ${lead.stage || 'New'}`,
    user: lead.salesperson || 'Unassigned',
    timestamp: lead.create_date || lead.date || new Date().toISOString(),
  })) || [];

  const anyError = Object.keys(errors).length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Executive Dashboard</h1>
          <p className="text-muted-foreground">Live overview of your business performance</p>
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
            Some modules could not be reached ({Object.keys(errors).join(', ')}).{' '}
            <button onClick={load} className="underline font-medium">Retry</button>
          </span>
        </div>
      )}

      {/* ── KPI Cards ── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          [...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{fmt(finD?.total_revenue, '$')}</div>
                <p className="text-xs text-muted-foreground">{finD?.total_posted_invoices?.toLocaleString() ?? '–'} posted invoices</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Sales Orders</CardTitle>
                <ShoppingCart className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{salesD?.total_orders?.toLocaleString() ?? '–'}</div>
                <p className="text-xs text-muted-foreground">{salesD?.total_quotations ?? '–'} quotations pending</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CRM Pipeline</CardTitle>
                <Target className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{fmt(crmD?.total_pipeline_value, '$')}</div>
                <p className="text-xs text-muted-foreground">{crmD?.total_leads?.toLocaleString() ?? '–'} active leads</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Employees</CardTitle>
                <UserCheck className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{hrD?.total_employees?.toLocaleString() ?? '–'}</div>
                <p className="text-xs text-muted-foreground">{hrD?.total_departments ?? '–'} departments</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* ── Charts row ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pipeline Chart - 2 col */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>CRM Pipeline Overview</CardTitle>
            <CardDescription>Leads and revenue by stage</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton height={300} /> : pipelineChart.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No pipeline data</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={pipelineChart}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" orientation="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                      color: 'hsl(var(--card-foreground))',
                    }}
                    formatter={(v, n) => [n === 'revenue' ? fmt(v, '$') : v, n]}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="leads" fill="hsl(var(--primary))" name="Leads" radius={[3, 3, 0, 0]} />
                  <Bar yAxisId="right" dataKey="revenue" fill="#82ca9d" name="Revenue ($)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Frequently used features</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {loading ? <QuickActionsSkeleton /> : (
              quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.title}
                    variant="ghost"
                    className="w-full justify-start h-auto p-3"
                    onClick={() => router.push(action.href)}
                  >
                    <Icon className={`mr-3 h-5 w-5 ${action.color}`} />
                    <div className="text-left">
                      <div className="font-medium text-sm">{action.title}</div>
                      <div className="text-xs text-muted-foreground">{action.description}</div>
                    </div>
                  </Button>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Second row: Sales + Recent Activities ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Products by Revenue</CardTitle>
            <CardDescription>Highest revenue products from Sales module</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <ChartSkeleton height={280} /> : topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No product data</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={topProducts}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => fmt(v, '$')} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                      color: 'hsl(var(--card-foreground))',
                    }}
                    formatter={(v) => [fmt(v, '$'), 'Revenue']}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                    {topProducts.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent CRM Activity</CardTitle>
            <CardDescription>Latest leads and pipeline changes</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <RowListSkeleton rows={5} /> : recentActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No recent activities</p>
            ) : (
              <div className="space-y-4">
                {recentActivities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <Badge variant="secondary" className="shrink-0 text-xs">lead</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{act.description}</p>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-xs text-muted-foreground">by {act.user}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(act.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Bottom stats row ── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          [...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Receivables</CardTitle>
                <DollarSign className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{fmt(finD?.total_outstanding_receivables, '$')}</div>
                <p className="text-xs text-red-500">{finD?.overdue_invoices_count ?? '–'} overdue invoices</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Stock Value</CardTitle>
                <Package className="h-4 w-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{fmt(invD?.stock_value, '$')}</div>
                <p className="text-xs text-muted-foreground">{invD?.total_products?.toLocaleString() ?? '–'} products</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                <Activity className="h-4 w-4 text-indigo-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{crmD?.conversion_rate ?? '–'}%</div>
                <p className="text-xs text-muted-foreground">{crmD?.won_count ?? '–'} deals won</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Customers</CardTitle>
                <Users className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{salesD?.total_customers?.toLocaleString() ?? '–'}</div>
                <p className="text-xs text-muted-foreground">{salesD?.to_invoice ?? '–'} to invoice</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
