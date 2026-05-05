'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Plus, Trash2, RefreshCw, CheckCircle, XCircle, Clock, Wifi, WifiOff,
  Eye, EyeOff, Database, ChevronDown, ChevronUp, AlertCircle, Loader2,
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

// ── helpers ──────────────────────────────────────────────────────────────────

function StatusBadge({ status, isActive }) {
  if (!isActive) return (
    <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-100">Disabled</Badge>
  );
  const map = {
    connected: 'bg-green-100 text-green-700 hover:bg-green-100',
    error:     'bg-red-100   text-red-700   hover:bg-red-100',
    pending:   'bg-yellow-100 text-yellow-700 hover:bg-yellow-100',
  };
  const icons = {
    connected: <CheckCircle className="w-3 h-3 mr-1" />,
    error:     <XCircle     className="w-3 h-3 mr-1" />,
    pending:   <Clock       className="w-3 h-3 mr-1" />,
  };
  const label = { connected: 'Connected', error: 'Error', pending: 'Pending' };
  const cls = map[status] || map.pending;
  return (
    <Badge className={`flex items-center ${cls}`}>
      {icons[status] || icons.pending}
      {label[status] || status}
    </Badge>
  );
}

function Dot({ connected }) {
  return (
    <span className={`inline-block w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
      {children}
    </div>
  );
}

// ── Add Connection Modal ──────────────────────────────────────────────────────

function AddConnectionModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', url: '', database: '', username: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setResult(null);
    try {
      const res = await fetch(`${API}/api/v1/odoo-connections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setResult({ ok: true, msg: data.test?.message || 'Connection saved!' });
        setTimeout(() => { onSaved(); onClose(); }, 1500);
      } else {
        setResult({ ok: false, msg: data.detail || 'Failed to save connection.' });
      }
    } catch (err) {
      setResult({ ok: false, msg: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-background rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              Add Odoo Connection
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">Connect a new Odoo instance to ZettaSynk</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl leading-none">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <Field label="Display Name">
            <Input value={form.name} onChange={set('name')} placeholder="e.g. Company HQ" required />
          </Field>

          <Field label="Odoo URL">
            <Input value={form.url} onChange={set('url')} placeholder="https://mycompany.odoo.com" required />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Database">
              <Input value={form.database} onChange={set('database')} placeholder="mycompany" required />
            </Field>
            <Field label="Username / Email">
              <Input value={form.username} onChange={set('username')} placeholder="admin@company.com" required />
            </Field>
          </div>

          <Field label="Password or API Key">
            <div className="relative">
              <Input
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                placeholder="••••••••"
                className="pr-10"
                required
              />
              <button type="button" className="absolute right-3 top-2.5 text-muted-foreground" onClick={() => setShowPw(p => !p)}>
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          {result && (
            <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${result.ok ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}>
              {result.ok ? <CheckCircle className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
              {result.msg}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Testing &amp; Saving…</> : 'Add Connection'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Connection Card ───────────────────────────────────────────────────────────

function ConnectionCard({ conn, onRefresh }) {
  const [testing,  setTesting]  = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [testMsg,  setTestMsg]  = useState(null);

  const handleTest = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const res = await fetch(`${API}/api/v1/odoo-connections/${conn.id}/test`, { method: 'POST' });
      const data = await res.json();
      setTestMsg({ ok: data.success, msg: data.message });
      onRefresh();
    } catch (err) {
      setTestMsg({ ok: false, msg: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    try {
      await fetch(`${API}/api/v1/odoo-connections/${conn.id}/toggle`, { method: 'POST' });
      onRefresh();
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${conn.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await fetch(`${API}/api/v1/odoo-connections/${conn.id}`, { method: 'DELETE' });
      onRefresh();
    } finally {
      setDeleting(false);
    }
  };

  const isConnected = conn.status === 'connected' && conn.is_active;

  return (
    <Card className={`transition-all ${!conn.is_active ? 'opacity-60' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2 rounded-lg ${isConnected ? 'bg-green-100 dark:bg-green-900/30' : 'bg-muted'}`}>
              {isConnected ? <Wifi className="h-5 w-5 text-green-600" /> : <WifiOff className="h-5 w-5 text-muted-foreground" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Dot connected={isConnected} />
                <CardTitle className="text-base truncate">{conn.name}</CardTitle>
              </div>
              <CardDescription className="text-xs truncate mt-0.5">{conn.url}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge status={conn.status} isActive={conn.is_active} />
            <button onClick={() => setExpanded(e => !e)} className="text-muted-foreground hover:text-foreground">
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0 space-y-3">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <div className="text-muted-foreground">Database</div><div className="font-mono">{conn.database}</div>
            <div className="text-muted-foreground">Username</div><div className="font-mono">{conn.username}</div>
            <div className="text-muted-foreground">Records synced</div><div>{(conn.records_synced || 0).toLocaleString()}</div>
            {conn.last_tested_at && <>
              <div className="text-muted-foreground">Last tested</div>
              <div>{new Date(conn.last_tested_at).toLocaleString()}</div>
            </>}
          </div>
          {conn.error_message && (
            <div className="flex items-start gap-2 text-xs bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded p-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{conn.error_message}</span>
            </div>
          )}
          {testMsg && (
            <div className={`flex items-center gap-2 text-xs rounded p-2 ${testMsg.ok ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'}`}>
              {testMsg.ok ? <CheckCircle className="h-3.5 w-3.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 shrink-0" />}
              {testMsg.msg}
            </div>
          )}
          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" variant="outline" onClick={handleTest} disabled={testing}>
              {testing ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />}
              Test Connection
            </Button>
            <Button size="sm" variant="outline" onClick={handleToggle} disabled={toggling}>
              {conn.is_active ? 'Disable' : 'Enable'}
            </Button>
            <Button size="sm" variant="outline" onClick={handleDelete} disabled={deleting}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 ml-auto">
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function ConnectorManager() {
  const [connections, setConnections] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showAdd,     setShowAdd]     = useState(false);
  const [backendDown, setBackendDown] = useState(false);

  const fetchConnections = useCallback(async () => {
    try {
      const res  = await fetch(`${API}/api/v1/odoo-connections`, { signal: AbortSignal.timeout(6000) });
      const data = await res.json();
      if (data.success) {
        setConnections(data.connections || []);
        setBackendDown(false);
      }
    } catch {
      setBackendDown(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchConnections(); }, [fetchConnections]);

  const total     = connections.length;
  const connected = connections.filter(c => c.status === 'connected' && c.is_active).length;
  const errors    = connections.filter(c => c.status === 'error').length;
  const disabled  = connections.filter(c => !c.is_active).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Odoo Connections</h1>
          <p className="text-muted-foreground mt-1">
            Connect multiple Odoo instances — ZettaSynk merges their data into one unified view.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchConnections} size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Odoo Account
          </Button>
        </div>
      </div>

      {/* Backend warning */}
      {backendDown && (
        <div className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-300 px-4 py-3 rounded-lg">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="text-sm">Backend unreachable — start the backend server to manage connections.</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Accounts', value: total,     color: '' },
          { label: 'Connected',      value: connected, color: 'text-green-600' },
          { label: 'Errors',         value: errors,    color: errors > 0 ? 'text-red-600' : '' },
          { label: 'Disabled',       value: disabled,  color: 'text-muted-foreground' },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${color}`}>{loading ? '—' : value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Unified data info */}
      {connected > 1 && (
        <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 px-4 py-3 rounded-lg text-sm">
          <Database className="h-4 w-4 shrink-0" />
          <span>
            <strong>{connected} Odoo instances connected.</strong> CRM, Inventory, HR and Sales data is automatically merged across all accounts.
          </span>
        </div>
      )}

      {/* Connection list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : connections.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-4">
            <div className="p-4 bg-muted rounded-full">
              <Database className="h-10 w-10 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">No Odoo accounts connected</h3>
              <p className="text-muted-foreground text-sm mt-1 max-w-xs">
                Click <strong>Add Odoo Account</strong> and enter your Odoo URL, database name, username and password.
              </p>
            </div>
            <Button onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Odoo Account
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {connections.map(conn => (
            <ConnectionCard key={conn.id} conn={conn} onRefresh={fetchConnections} />
          ))}
        </div>
      )}

      {/* How it works */}
      <Card className="bg-muted/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">How unified data works</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1.5">
          <p>• Add one or more Odoo instances above — each with its own URL, database and credentials.</p>
          <p>• ZettaSynk connects to each account at query time and merges results: leads, products, invoices, employees are combined into a single list.</p>
          <p>• Stats (revenue, head count, stock totals) are <strong>summed</strong> across all active accounts.</p>
          <p>• Disabling a connection removes it from the data merge without deleting its credentials.</p>
        </CardContent>
      </Card>

      {/* Add modal */}
      {showAdd && (
        <AddConnectionModal onClose={() => setShowAdd(false)} onSaved={fetchConnections} />
      )}
    </div>
  );
}
