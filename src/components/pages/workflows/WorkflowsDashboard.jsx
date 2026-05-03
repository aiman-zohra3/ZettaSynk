"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Activity, CheckCircle, PauseCircle, XCircle, Zap } from 'lucide-react'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

export function WorkflowsDashboard() {
  const [workflows, setWorkflows] = useState([])
  const [stats, setStats] = useState({})
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWorkflows()
    fetchLogs()

    // Auto-refresh logs every 10 seconds
    const interval = setInterval(() => {
      fetchLogs()
    }, 10000)

    return () => clearInterval(interval)
  }, [])

  const fetchWorkflows = async () => {
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows`)
      const data = await response.json()
      if (data.success) {
        setWorkflows(data.workflows)
        setStats(data.stats || {})
      }
    } catch (error) {
      console.error('Error fetching workflows:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchLogs = async () => {
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows/logs?limit=100`)
      const data = await response.json()
      if (data.success) {
        setLogs(data.logs)
      }
    } catch (error) {
      console.error('Error fetching logs:', error)
    }
  }

  const toggleWorkflow = async (workflowId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active'
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows/${workflowId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      if (response.ok) {
        fetchWorkflows()
      }
    } catch (error) {
      console.error('Error toggling workflow:', error)
    }
  }

  const getStatusBadge = (status) => {
    const variants = {
      active: { variant: 'default', icon: CheckCircle, text: 'Active' },
      paused: { variant: 'secondary', icon: PauseCircle, text: 'Paused' },
      error: { variant: 'destructive', icon: XCircle, text: 'Error' }
    }
    const config = variants[status] || variants.active
    const Icon = config.icon
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.text}
      </Badge>
    )
  }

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
          <p>Loading workflows...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Zap className="h-8 w-8" />
          Workflows
        </h1>
        <p className="text-muted-foreground mt-1">
          Automate your business processes with intelligent workflows
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Workflows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Paused</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{stats.paused || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.success_rate || 0}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Runs Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">{stats.runs_today ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Failures Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.failures_today || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{stats.open_inventory_alerts ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Workflows Table */}
      <Card>
        <CardHeader>
          <CardTitle>Workflows</CardTitle>
          <CardDescription>Manage and monitor your automated workflows</CardDescription>
        </CardHeader>
        <CardContent>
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
                        <div className="text-sm font-medium">
                          {workflow.success_rate?.toFixed(1) || 0}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          ({workflow.success_count}/{workflow.total_runs})
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          variant={workflow.status === 'active' ? 'outline' : 'default'}
                          onClick={() => toggleWorkflow(workflow.id, workflow.status)}
                        >
                          {workflow.status === 'active' ? 'Pause' : 'Activate'}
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
        </CardContent>
      </Card>

      {/* Live Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Live Execution Logs</CardTitle>
              <CardDescription>Real-time workflow execution history</CardDescription>
            </div>
            <Badge variant="outline" className="flex items-center gap-1">
              <Activity className="h-3 w-3 animate-pulse" />
              Auto-refreshing
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 font-medium">Timestamp</th>
                  <th className="text-left p-3 font-medium">Workflow ID</th>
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
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 text-xs font-mono text-muted-foreground">{log.workflow_id}</td>
                    <td className="p-3 text-sm font-medium">{log.workflow_name}</td>
                    <td className="p-3">{getLogStatusBadge(log.status)}</td>
                    <td className="p-3 text-sm">{log.message}</td>
                    <td className="p-3 text-sm text-muted-foreground whitespace-nowrap">
                      {log.execution_time?.toFixed(3)}s
                    </td>
                    <td className="p-3 text-xs text-muted-foreground font-mono max-w-md break-all">
                      {log.details != null ? JSON.stringify(log.details).slice(0, 400) : '—'}
                      {log.details != null && JSON.stringify(log.details).length > 400 ? '…' : ''}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-muted-foreground">
                      No execution logs yet. Workflows will appear here when triggered.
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
