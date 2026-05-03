"use client"

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Activity, ArrowLeft, RefreshCw, Package } from 'lucide-react'
import { getLogs, getWorkflow, getInventoryAlerts } from '@/lib/workflowsService'

function Shimmer({ className = '' }) {
  return <div className={`shimmer-effect ${className}`} />
}

function LogsSkeleton() {
  return (
    <div className="space-y-3 p-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Shimmer className="h-4 w-36 rounded" />
          <Shimmer className="h-4 w-16 rounded" />
          <Shimmer className="h-4 w-64 rounded" />
          <Shimmer className="h-4 w-12 rounded" />
        </div>
      ))}
    </div>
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

export default function LowStockAlertLogsPage() {
  const [logs,     setLogs]     = useState([])
  const [alerts,   setAlerts]   = useState([])
  const [workflow, setWorkflow] = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)

  const fetchData = useCallback(async () => {
    setError(null)
    try {
      const [wf, logData, alertData] = await Promise.all([
        getWorkflow('low_stock_alert'),
        getLogs('low_stock_alert', 100),
        getInventoryAlerts(50),
      ])
      setWorkflow(wf)
      setLogs(logData)
      setAlerts(alertData)
    } catch (e) {
      console.error(e)
      setError('Failed to load data from Supabase.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const stats = {
    total:   logs.length,
    success: logs.filter(l => l.status === 'SUCCESS').length,
    failed:  logs.filter(l => l.status === 'FAILED').length,
  }

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/workflows">
          <Button variant="ghost" size="icon" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Package className="h-8 w-8" />
            Low Stock Alert
          </h1>
          <p className="text-muted-foreground mt-1">
            {workflow?.description ?? 'Triggers when forecasted quantity is at least 30% below on hand.'}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchData}>Retry</Button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Executions', value: stats.total,   color: '' },
          { label: 'Successful',       value: stats.success, color: 'text-green-600' },
          { label: 'Failed',           value: stats.failed,  color: 'text-red-600' },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              {loading
                ? <Shimmer className="h-8 w-16 rounded" />
                : <div className={`text-2xl font-bold ${color}`}>{value}</div>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Open Inventory Alerts */}
      {(loading || alerts.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Open Inventory Alerts</CardTitle>
            <CardDescription>Products currently flagged by this workflow</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <LogsSkeleton /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium">Product</th>
                      <th className="text-left p-3 font-medium">Message</th>
                      <th className="text-left p-3 font-medium">Triggered At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map(alert => (
                      <tr key={alert.id} className="border-b hover:bg-muted/50">
                        <td className="p-3 font-medium">{alert.product_name}</td>
                        <td className="p-3 text-muted-foreground">{alert.message}</td>
                        <td className="p-3 text-muted-foreground whitespace-nowrap">
                          {new Date(alert.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    {alerts.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-8 text-center text-muted-foreground">
                          No active stock alerts.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Execution Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Execution Logs</CardTitle>
              <CardDescription>Recent runs of the Low Stock Alert workflow</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={fetchData}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LogsSkeleton />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Timestamp</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Message</th>
                    <th className="text-left p-3 font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.id} className="border-b hover:bg-muted/50">
                      <td className="p-3 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                      <td className="p-3">{getLogStatusBadge(log.status)}</td>
                      <td className="p-3">{log.message}</td>
                      <td className="p-3 text-muted-foreground">{log.execution_time?.toFixed(3)}s</td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-muted-foreground">
                        No execution logs yet. Open Inventory → Products to trigger the stock check.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


export default function LowStockAlertLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, success: 0, failed: 0 })

  const fetchLogs = async () => {
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows/logs?workflow_id=low_stock_alert&limit=100`)
      const data = await response.json()
      if (data.success) {
        setLogs(data.logs)
        setStats({
          total: data.logs.length,
          success: data.logs.filter(l => l.status === 'SUCCESS').length,
          failed: data.logs.filter(l => l.status === 'FAILED').length
        })
      }
    } catch (error) {
      console.error('Error fetching logs:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
    const interval = setInterval(fetchLogs, 30000)
    return () => clearInterval(interval)
  }, [])

  const getLogStatusBadge = (status) => {
    const colors = {
      SUCCESS: 'bg-green-100 text-green-800',
      FAILED: 'bg-red-100 text-red-800',
      RUNNING: 'bg-blue-100 text-blue-800'
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || colors.RUNNING}`}>
        {status}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p>Loading workflow logs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Activity className="h-8 w-8" />
          Low Stock Alert — Workflow Logs
        </h1>
        <p className="text-muted-foreground mt-1">
          Runs when product forecasted quantity is at least 30% below on hand; alerts appear on the Inventory dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Executions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Successful</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.success}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Execution Logs</CardTitle>
              <CardDescription>Recent runs of the Low Stock Alert workflow</CardDescription>
            </div>
            <button onClick={fetchLogs} className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-gray-50">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 font-medium">Timestamp</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-left p-3 font-medium">Message</th>
                  <th className="text-left p-3 font-medium">Execution Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b hover:bg-muted/50">
                    <td className="p-3 text-sm">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3">{getLogStatusBadge(log.status)}</td>
                    <td className="p-3 text-sm">{log.message}</td>
                    <td className="p-3 text-sm text-muted-foreground">
                      {log.execution_time?.toFixed(3)}s
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-muted-foreground">
                      No execution logs yet. Open Inventory → Products to evaluate stock against the workflow rule.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
