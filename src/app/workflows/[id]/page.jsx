"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Save, Mail, CheckCircle, PauseCircle, XCircle } from 'lucide-react'
import Link from 'next/link'
import {
  getWorkflow, getLogs, getEmailTemplate,
  updateEmailTemplate, toggleWorkflow
} from '@/lib/workflowsService'

function Shimmer({ className = '' }) {
  return <div className={`shimmer-effect ${className}`} />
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
  if (!w?.total_runs) return '0.0'
  return ((w.success_count / w.total_runs) * 100).toFixed(1)
}

export default function WorkflowDetailPage() {
  const params   = useParams()
  const router   = useRouter()
  const workflowId = params.id

  const [workflow,       setWorkflow]       = useState(null)
  const [logs,           setLogs]           = useState([])
  const [emailTemplate,  setEmailTemplate]  = useState(null)
  const [loading,        setLoading]        = useState(true)
  const [saving,         setSaving]         = useState(false)
  const [toggling,       setToggling]       = useState(false)
  const [error,          setError]          = useState(null)
  const [saveMsg,        setSaveMsg]        = useState(null)

  useEffect(() => {
    if (!workflowId) return
    // redirect legacy qualified_email direct route
    if (workflowId === 'qualified_email_redirect') {
      router.replace('/workflows/qualified_email')
      return
    }
    load()
  }, [workflowId])

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [wf, lgz, tmpl] = await Promise.all([
        getWorkflow(workflowId),
        getLogs(workflowId, 50),
        getEmailTemplate(workflowId),
      ])
      setWorkflow(wf)
      setLogs(lgz)
      setEmailTemplate(tmpl)
    } catch (e) {
      setError(e.message || 'Failed to load workflow')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveTemplate = async () => {
    if (!emailTemplate) return
    setSaving(true)
    setSaveMsg(null)
    try {
      await updateEmailTemplate({
        workflowId,
        fromEmail: emailTemplate.from_email,
        subject:   emailTemplate.subject,
        body:      emailTemplate.body,
      })
      setSaveMsg('Saved successfully!')
      setTimeout(() => setSaveMsg(null), 3000)
    } catch (e) {
      setSaveMsg('Error: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async () => {
    if (!workflow) return
    setToggling(true)
    try {
      const newStatus = workflow.status === 'active' ? 'paused' : 'active'
      const updated = await toggleWorkflow(workflowId, newStatus)
      setWorkflow(prev => ({ ...prev, ...updated }))
    } catch (e) {
      console.error('Toggle error:', e)
    } finally {
      setToggling(false)
    }
  }

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <div className="flex items-center gap-4">
          <Shimmer className="h-9 w-9 rounded" />
          <div className="space-y-2">
            <Shimmer className="h-7 w-56 rounded" />
            <Shimmer className="h-4 w-80 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardHeader><Shimmer className="h-5 w-32 rounded" /></CardHeader>
              <CardContent className="space-y-3">
                {[...Array(4)].map((_, j) => <Shimmer key={j} className="h-8 w-full rounded" />)}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error || !workflow) {
    return (
      <div className="p-8 space-y-4">
        <p className="text-red-600">{error || 'Workflow not found'}</p>
        <Link href="/workflows">
          <Button>← Back to Workflows</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/workflows">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{workflow.name}</h1>
          <p className="text-muted-foreground mt-1">{workflow.description}</p>
        </div>
        <Button
          variant={workflow.status === 'active' ? 'outline' : 'default'}
          disabled={toggling}
          onClick={handleToggle}
        >
          {toggling ? '…' : workflow.status === 'active' ? 'Pause Workflow' : 'Activate Workflow'}
        </Button>
      </div>

      {/* Config + Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Category</p>
              <Badge className="mt-1">{workflow.category}</Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Trigger Type</p>
              <Badge variant="outline" className="mt-1">{workflow.trigger_type}</Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Trigger Config</p>
              <pre className="mt-1 p-3 bg-muted rounded text-xs overflow-auto">
                {JSON.stringify(workflow.trigger_config, null, 2)}
              </pre>
            </div>
            {workflow.condition_config && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Condition</p>
                <pre className="mt-1 p-3 bg-muted rounded text-xs overflow-auto">
                  {JSON.stringify(workflow.condition_config, null, 2)}
                </pre>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Action Config</p>
              <pre className="mt-1 p-3 bg-muted rounded text-xs overflow-auto">
                {JSON.stringify(workflow.action_config, null, 2)}
              </pre>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: 'Total Runs',    value: workflow.total_runs,   color: '' },
              { label: 'Successful',    value: workflow.success_count, color: 'text-green-600' },
              { label: 'Failed',        value: workflow.failure_count, color: 'text-red-600' },
              { label: 'Success Rate',  value: `${successRate(workflow)}%`, color: 'text-blue-600' },
            ].map(({ label, value, color }) => (
              <div key={label}>
                <p className="text-sm font-medium text-muted-foreground">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Last Run</p>
              <p className="text-sm mt-1">
                {workflow.last_run ? new Date(workflow.last_run).toLocaleString() : 'Never'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Email Template Editor */}
      {emailTemplate && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Email Template
                </CardTitle>
                <CardDescription>Customize the email sent by this workflow</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                {saveMsg && (
                  <span className={`text-sm ${saveMsg.startsWith('Error') ? 'text-red-600' : 'text-green-600'}`}>
                    {saveMsg}
                  </span>
                )}
                <Button onClick={handleSaveTemplate} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving…' : 'Save Template'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">From Email</label>
              <Input
                value={emailTemplate.from_email}
                onChange={(e) => setEmailTemplate({ ...emailTemplate, from_email: e.target.value })}
                placeholder="sales@zettasynk.com"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Subject</label>
              <Input
                value={emailTemplate.subject}
                onChange={(e) => setEmailTemplate({ ...emailTemplate, subject: e.target.value })}
                placeholder="Email subject"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Body</label>
              <Textarea
                value={emailTemplate.body}
                onChange={(e) => setEmailTemplate({ ...emailTemplate, body: e.target.value })}
                placeholder="Use {lead_name}, {company_name} for variables"
                rows={12}
                className="mt-1 font-mono text-sm"
              />
            </div>
            <div className="bg-muted p-3 rounded">
              <p className="text-sm font-medium mb-2">Available Variables:</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{'{lead_name}'}</Badge>
                <Badge variant="secondary">{'{company_name}'}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Execution Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Execution Logs</CardTitle>
          <CardDescription>Recent execution history for this workflow</CardDescription>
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
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Message</th>
                    <th className="text-left p-3 font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b hover:bg-muted/50">
                      <td className="p-3 text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="p-3">{getLogStatusBadge(log.status)}</td>
                      <td className="p-3 text-sm">{log.message}</td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {log.execution_time?.toFixed(3)}s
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
