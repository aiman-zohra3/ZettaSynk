"use client"

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Activity, ArrowLeft, RefreshCw } from 'lucide-react'
import { getLogs, getWorkflow } from '@/lib/workflowsService'

function Shimmer({ className = '' }) {
  return <div className={`shimmer-effect ${className}`} />
}

function LogsSkeleton() {
  return (
    <div className="space-y-3 p-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Shimmer className="h-4 w-36" />
          <Shimmer className="h-4 w-16" />
          <Shimmer className="h-4 w-64" />
          <Shimmer className="h-4 w-12" />
        </div>
      ))}
    </div>
  )
}

export default function CRMFollowupLogsPage() {
  const [logs, setLogs] = useState([])
  const [workflow, setWorkflow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchData = useCallback(async () => {
    try {
      setError(null)
      const [wf, logData] = await Promise.all([
        getWorkflow('crm_followup'),
        getLogs('crm_followup', 100),
      ])
      setWorkflow(wf)
      setLogs(logData)
    } catch (e) {
      console.error(e)
      setError('Failed to load data. Retrying in 30s.')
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
    total: logs.length,
    success: logs.filter((l) => l.status === 'SUCCESS').length,
    failed: logs.filter((l) => l.status === 'FAILED').length,
  }

  const getLogStatusBadge = (status) => {
    const colors = {
      SUCCESS: 'bg-green-100 text-green-800',
      FAILED: 'bg-red-100 text-red-800',
      RUNNING: 'bg-blue-100 text-blue-800',
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || colors.RUNNING}`}>
        {status}
      </span>
    )
  }

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/workflows">
          <Button variant="ghost" size="icon" aria-label="Back to workflows">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="h-8 w-8" />
            CRM Follow-up Workflow
          </h1>
          <p className="text-muted-foreground mt-1">
            {workflow ? workflow.description : 'Auto Follow-up Reminder workflow execution history'}
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchData}>Retry</Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Executions</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <Shimmer className="h-8 w-16" /> : <div className="text-2xl font-bold">{stats.total}</div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Successful</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <Shimmer className="h-8 w-16" /> : <div className="text-2xl font-bold text-green-600">{stats.success}</div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <Shimmer className="h-8 w-16" /> : <div className="text-2xl font-bold text-red-600">{stats.failed}</div>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Execution Logs</CardTitle>
              <CardDescription>Recent activity from the CRM Follow-up workflow</CardDescription>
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
                    <th className="text-left p-3 font-medium">Time</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Message</th>
                    <th className="text-left p-3 font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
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
                        No execution logs yet. The workflow will create logs when leads trigger follow-ups.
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
