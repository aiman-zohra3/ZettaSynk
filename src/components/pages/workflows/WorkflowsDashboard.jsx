"use client"

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Activity, CheckCircle, PauseCircle, XCircle, Zap, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { getWorkflows, getLogs, getWorkflowStats, toggleWorkflow as sbToggle } from '@/lib/workflowsService'

// ── Shimmer ──────────────────────────────────────────────────────────────────
function Shimmer({ className = '', style = {} }) {
  return <div className={`shimmer-effect ${className}`} style={style} />
}

function StatCardSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2"><Shimmer className="h-3 w-24 rounded" /></CardHeader>
      <CardContent><Shimmer className="h-7 w-12 rounded" /></CardContent>
    </Card>
  )
}

function TableRowSkeleton({ cols = 6 }) {
  return (
    <tr className="border-b">
      {[...Array(cols)].map((_, i) => (
        <td key={i} className="p-3"><Shimmer className="h-4 rounded" style={{ width: `${60 + i * 15}px` }} /></td>
      ))}
    </tr>
  )
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function getStatusBadge(status) {
  const map = {
    active:  { variant: 'default',     icon: CheckCircle,  text: 'Active'  },
    paused:  { variant: 'secondary',   icon: PauseCircle,  text: 'Paused'  },
    error:   { variant: 'destructive', icon: XCircle,      text: 'Error'   },
  }
  const cfg = map[status] || map.active
  const Icon = cfg.icon
  return (
    <Badge variant={cfg.variant} className="flex items-center gap-1 w-fit">
      <Icon className="h-3 w-3" />
      {cfg.text}
    </Badge>
  )
}

function getLogStatusBadge(status) {
  const colors = {
    SUCCESS: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    FAILED:  'bg-red-100  text-red-800  dark:bg-red-900/30  dark:text-red-300',
    RUNNING: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  }
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${colors[status] || colors.RUNNING}`}>
      {status}
    </span>
  )
}

function successRate(w) {
  if (!w.total_runs) return 0
  return ((w.success_count / w.total_runs) * 100).toFixed(1)
}

// ── Component ─────────────────────────────────────────────────────────────────
export function WorkflowsDashboard() {
  const [workflows, setWorkflows] = useState([])
  const [stats, setStats]         = useState({})
  const [logs, setLogs]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [toggling, setToggling]   = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [wfs, lgz, sts] = await Promise.all([
        getWorkflows(),
        getLogs(null, 100),
        getWorkflowStats(),
      ])
      setWorkflows(wfs)
      setLogs(lgz)
      setStats(sts)
    } catch (e) {
      console.error('Workflows load error:', e)
      setError(e.message || 'Failed to load workflows from Supabase')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const interval = setInterval(() => getLogs(null, 100).then(setLogs).catch(() => {}), 10000)
    return () => clearInterval(interval)
  }, [load])

  const handleToggle = async (workflowId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active'
    setToggling(workflowId)
    try {
      const updated = await sbToggle(workflowId, newStatus)
      setWorkflows(prev => prev.map(w => w.id === workflowId ? { ...w, ...updated } : w))
      setStats(prev => ({
        ...prev,
        active: newStatus === 'active' ? (prev.active || 0) + 1 : (prev.active || 1) - 1,
        paused: newStatus === 'paused' ? (prev.paused || 0) + 1 : (prev.paused || 1) - 1,
      }))
    } catch (e) {
      console.error('Toggle error:', e)
    } finally {
      setToggling(null)
    }
  }

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <Shimmer className="h-8 w-40 rounded" />
            <Shimmer className="h-4 w-72 rounded" />
          </div>
          <Shimmer className="h-9 w-24 rounded" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {[...Array(7)].map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
        <Card>
          <CardHeader>
            <Shimmer className="h-5 w-28 rounded" />
            <Shimmer className="h-3 w-56 rounded mt-1" />
          </CardHeader>
          <CardContent>
            <table className="w-full">
              <tbody>
                {[...Array(3)].map((_, i) => <TableRowSkeleton key={i} cols={6} />)}
              </tbody>
            </table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Shimmer className="h-5 w-36 rounded" />
          </CardHeader>
          <CardContent>
            <table className="w-full">
              <tbody>
                {[...Array(5)].map((_, i) => <TableRowSkeleton key={i} cols={7} />)}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Zap className="h-8 w-8" />
            Workflows
          </h1>
          <p className="text-muted-foreground mt-1">
            Automate your business processes with intelligent workflows
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 text-sm">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{error} — <button className="underline font-medium" onClick={load}>Retry</button></span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {[
          { label: 'Total',          value: stats.total              ?? 0, color: '' },
          { label: 'Active',         value: stats.active             ?? 0, color: 'text-green-600' },
          { label: 'Paused',         value: stats.paused             ?? 0, color: 'text-gray-600' },
          { label: 'Success Rate',   value: `${stats.success_rate   ?? 0}%`, color: 'text-blue-600' },
          { label: 'Runs Today',     value: stats.runs_today         ?? 0, color: 'text-indigo-600' },
          { label: 'Failures Today', value: stats.failures_today     ?? 0, color: 'text-red-600' },
          { label: 'Stock Alerts',   value: stats.open_inventory_alerts ?? 0, color: 'text-amber-600' },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Workflows Table */}
      <Card>
        <CardHeader>
          <CardTitle>Workflows</CardTitle>
          <CardDescription>Manage and monitor your automated workflows</CardDescription>
        </CardHeader>
        <CardContent>
          {workflows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No workflows found. Run the Supabase SQL schema to seed default workflows.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Workflow Name</th>
                    <th className="text-left p-3 font-medium">Category</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Last Run</th>
                    <th className="text-left p-3 font-medium">Success Rate</th>
                    <th className="text-left p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {workflows.map((workflow) => (
                    <tr key={workflow.id} className="border-b hover:bg-muted/50">
                      <td className="p-3 font-medium">{workflow.name}</td>
                      <td className="p-3">
                        <Badge variant="outline">{workflow.category}</Badge>
                      </td>
                      <td className="p-3">{getStatusBadge(workflow.status)}</td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {workflow.last_run ? new Date(workflow.last_run).toLocaleString() : 'Never'}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{successRate(workflow)}%</span>
                          <span className="text-xs text-muted-foreground">
                            ({workflow.success_count}/{workflow.total_runs})
                          </span>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant={workflow.status === 'active' ? 'outline' : 'default'}
                            disabled={toggling === workflow.id}
                            onClick={() => handleToggle(workflow.id, workflow.status)}
                          >
                            {toggling === workflow.id ? '…' : workflow.status === 'active' ? 'Pause' : 'Activate'}
                          </Button>
                          <Link href={`/workflows/${workflow.id}`}>
                            <Button size="sm" variant="ghost">View Details</Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Live Execution Logs</CardTitle>
              <CardDescription>Real-time workflow execution history (auto-refreshes every 10s)</CardDescription>
            </div>
            <Badge variant="outline" className="flex items-center gap-1">
              <Activity className="h-3 w-3 animate-pulse" />
              Live
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No execution logs yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Timestamp</th>
                    <th className="text-left p-3 font-medium">Workflow</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Message</th>
                    <th className="text-left p-3 font-medium">Duration</th>
                    <th className="text-left p-3 font-medium min-w-[200px]">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b hover:bg-muted/50">
                      <td className="p-3 text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="p-3 text-sm font-medium">{log.workflow_name}</td>
                      <td className="p-3">{getLogStatusBadge(log.status)}</td>
                      <td className="p-3 text-sm">{log.message}</td>
                      <td className="p-3 text-sm text-muted-foreground whitespace-nowrap">
                        {log.execution_time?.toFixed(3)}s
                      </td>
                      <td className="p-3 text-xs text-muted-foreground font-mono max-w-xs break-all">
                        {log.details ? JSON.stringify(log.details).slice(0, 300) : '—'}
                        {log.details && JSON.stringify(log.details).length > 300 ? '…' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
