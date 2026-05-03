'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Search, Download, RefreshCw, AlertCircle, Info, CheckCircle,
  XCircle, Shield, ChevronLeft, ChevronRight, Activity, Loader2
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

const PAGE_SIZE = 25;

const LEVEL_STYLES = {
  ERROR:   { badge: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',    icon: XCircle,     iconClass: 'text-red-500' },
  WARNING: { badge: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300', icon: AlertCircle, iconClass: 'text-yellow-500' },
  INFO:    { badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',   icon: Info,        iconClass: 'text-blue-500' },
  DEBUG:   { badge: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',      icon: Activity,    iconClass: 'text-gray-400' },
};

const CATEGORY_STYLES = {
  auth:      'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  admin:     'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  crm:       'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  sales:     'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  inventory: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300',
  finance:   'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  hr:        'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
  ai:        'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
  workflow:  'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300',
  system:    'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
};

function LevelBadge({ level }) {
  const s = LEVEL_STYLES[level] || LEVEL_STYLES.INFO;
  const Icon = s.icon;
  return (
    <div className="flex items-center gap-1.5">
      <Icon className={`h-3.5 w-3.5 shrink-0 ${s.iconClass}`} />
      <Badge className={`${s.badge} border-0 text-xs`}>{level}</Badge>
    </div>
  );
}

function CategoryBadge({ category }) {
  const cls = CATEGORY_STYLES[category] || CATEGORY_STYLES.system;
  return <Badge className={`${cls} border-0 text-xs capitalize`}>{category}</Badge>;
}

export default function LogsPage() {
  const { can } = useAuth();

  const [logs, setLogs]           = useState([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(0);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Filters
  const [search, setSearch]         = useState('');
  const [levelFilter, setLevelFilter]       = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom]     = useState('');
  const [dateTo, setDateTo]         = useState('');

  // Stats (separate lightweight query)
  const [stats, setStats] = useState({ total: 0, errors: 0, warnings: 0, info: 0 });

  const timerRef = useRef(null);

  const loadStats = useCallback(async () => {
    const { data } = await supabase
      .from('activity_logs')
      .select('level');
    if (data) {
      setStats({
        total:    data.length,
        errors:   data.filter(r => r.level === 'ERROR').length,
        warnings: data.filter(r => r.level === 'WARNING').length,
        info:     data.filter(r => r.level === 'INFO').length,
      });
    }
  }, []);

  const loadLogs = useCallback(async (currentPage = 0) => {
    setLoading(true);
    setError('');
    try {
      let query = supabase
        .from('activity_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE - 1);

      if (levelFilter !== 'all')    query = query.eq('level', levelFilter);
      if (categoryFilter !== 'all') query = query.eq('category', categoryFilter);
      if (search)                   query = query.ilike('description', `%${search}%`);
      if (dateFrom)                 query = query.gte('created_at', dateFrom);
      if (dateTo)                   query = query.lte('created_at', dateTo + 'T23:59:59Z');

      const { data, count, error: err } = await query;
      if (err) throw err;
      setLogs(data || []);
      setTotal(count || 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [levelFilter, categoryFilter, search, dateFrom, dateTo]);

  // Initial load + filter changes reset to page 0
  useEffect(() => {
    setPage(0);
    loadLogs(0);
    loadStats();
  }, [loadLogs, loadStats]);

  // Auto-refresh every 15 s
  useEffect(() => {
    if (autoRefresh) {
      timerRef.current = setInterval(() => { loadLogs(page); loadStats(); }, 15000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [autoRefresh, page, loadLogs, loadStats]);

  const handlePageChange = (newPage) => {
    setPage(newPage);
    loadLogs(newPage);
  };

  // CSV export
  const exportCSV = () => {
    const headers = ['Timestamp', 'Level', 'Category', 'Action', 'Description', 'User', 'Email'];
    const rows = logs.map(l => [
      new Date(l.created_at).toISOString(),
      l.level, l.category, l.action,
      `"${(l.description || '').replace(/"/g, '""')}"`,
      l.user_name || '', l.user_email || '',
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `activity_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Permission guard
  if (!can('logs')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <Shield className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-bold">Access Denied</h2>
        <p className="text-muted-foreground">You don&apos;t have permission to view logs.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Activity Logs</h1>
          <p className="text-muted-foreground">Real-time audit trail — logins, user actions, system events</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={autoRefresh ? 'default' : 'outline'}
            onClick={() => setAutoRefresh(p => !p)}
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
            {autoRefresh ? 'Auto ✓' : 'Auto-refresh'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => { loadLogs(page); loadStats(); }} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={exportCSV} disabled={logs.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 rounded-lg">
          <XCircle className="h-4 w-4 shrink-0" />
          {error}
          <button onClick={() => loadLogs(page)} className="ml-auto underline font-medium">Retry</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Events',  value: stats.total,    icon: Activity,    color: 'text-blue-500' },
          { label: 'Errors',        value: stats.errors,   icon: XCircle,     color: 'text-red-500' },
          { label: 'Warnings',      value: stats.warnings, icon: AlertCircle, color: 'text-yellow-500' },
          { label: 'Info Events',   value: stats.info,     icon: Info,        color: 'text-blue-400' },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{s.label}</CardTitle>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? '…' : s.value.toLocaleString()}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Event Log</CardTitle>
          <CardDescription>
            {loading ? 'Loading…' : `${total.toLocaleString()} total events`}
            {total > 0 && ` · page ${page + 1} of ${totalPages}`}
          </CardDescription>

          {/* Filters */}
          <div className="flex gap-3 mt-4 flex-wrap">
            <div className="relative flex-1 min-w-52">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search description…"
                value={search}
                onChange={e => { setSearch(e.target.value); }}
                className="pl-9"
              />
            </div>
            <select
              value={levelFilter}
              onChange={e => setLevelFilter(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm"
            >
              <option value="all">All Levels</option>
              {['INFO','WARNING','ERROR','DEBUG'].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm"
            >
              <option value="all">All Categories</option>
              {['auth','admin','crm','sales','inventory','finance','hr','ai','workflow','system'].map(c => (
                <option key={c} value={c} className="capitalize">{c}</option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm"
              title="From date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm"
              title="To date"
            />
            {(search || levelFilter !== 'all' || categoryFilter !== 'all' || dateFrom || dateTo) && (
              <Button variant="ghost" size="sm" onClick={() => {
                setSearch(''); setLevelFilter('all'); setCategoryFilter('all');
                setDateFrom(''); setDateTo('');
              }}>
                Clear filters
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-12 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Activity className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">No log entries found</p>
              <p className="text-sm mt-1">Try adjusting your filters or check back later.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-36">Timestamp</TableHead>
                    <TableHead className="w-28">Level</TableHead>
                    <TableHead className="w-28">Category</TableHead>
                    <TableHead className="w-24">Action</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-40">User</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map(log => (
                    <TableRow key={log.id} className={
                      log.level === 'ERROR' ? 'bg-red-50/40 dark:bg-red-950/20' :
                      log.level === 'WARNING' ? 'bg-yellow-50/30 dark:bg-yellow-950/10' : ''
                    }>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        <div>{new Date(log.created_at).toLocaleDateString()}</div>
                        <div>{new Date(log.created_at).toLocaleTimeString()}</div>
                      </TableCell>
                      <TableCell><LevelBadge level={log.level} /></TableCell>
                      <TableCell><CategoryBadge category={log.category} /></TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">
                          {log.action}
                        </code>
                      </TableCell>
                      <TableCell className="text-sm max-w-sm">
                        <p className="truncate" title={log.description}>{log.description}</p>
                        {log.resource && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {log.resource}{log.resource_id ? ` #${log.resource_id}` : ''}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {log.user_name ? (
                          <div>
                            <div className="font-medium truncate max-w-36" title={log.user_name}>{log.user_name}</div>
                            {log.user_email && (
                              <div className="text-xs text-muted-foreground truncate max-w-36" title={log.user_email}>
                                {log.user_email}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs italic">System</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total.toLocaleString()}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline" size="sm"
                      disabled={page === 0}
                      onClick={() => handlePageChange(page - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm px-2">{page + 1} / {totalPages}</span>
                    <Button
                      variant="outline" size="sm"
                      disabled={page >= totalPages - 1}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
