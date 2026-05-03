"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Save, Mail } from 'lucide-react'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

export default function WorkflowDetailPage() {
  const params = useParams()
  const router = useRouter()
  const workflowId = params.id

  const [workflow, setWorkflow] = useState(null)
  const [logs, setLogs] = useState([])
  const [emailTemplate, setEmailTemplate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!workflowId) return
    if (workflowId === 'qualified_email') {
      setLoading(false)
      router.replace('/workflows/qualified_email')
      return
    }
    fetchWorkflowDetails()
  }, [workflowId, router])

  const fetchWorkflowDetails = async () => {
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows/${workflowId}`)
      const data = await response.json()
      if (data.success) {
        setWorkflow(data.workflow)
        setLogs(data.logs)
        if (data.email_template) {
          setEmailTemplate(data.email_template)
        }
      }
    } catch (error) {
      console.error('Error fetching workflow details:', error)
    } finally {
      setLoading(false)
    }
  }

  const saveEmailTemplate = async () => {
    if (!emailTemplate) return
    
    setSaving(true)
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows/${workflowId}/template`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_email: emailTemplate.from_email,
          subject: emailTemplate.subject,
          body: emailTemplate.body
        })
      })
      
      if (response.ok) {
        alert('Email template saved successfully!')
      }
    } catch (error) {
      console.error('Error saving template:', error)
      alert('Failed to save template')
    } finally {
      setSaving(false)
    }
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
        <p>Loading workflow details...</p>
      </div>
    )
  }

  if (!workflow) {
    return (
      <div className="p-8">
        <p>Workflow not found</p>
        <Link href="/workflows">
          <Button className="mt-4">Back to Workflows</Button>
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
        <div>
          <h1 className="text-3xl font-bold">{workflow.name}</h1>
          <p className="text-muted-foreground mt-1">{workflow.description}</p>
        </div>
      </div>

      {/* Workflow Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Workflow Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Category</label>
              <div className="mt-1">
                <Badge>{workflow.category}</Badge>
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium text-muted-foreground">Trigger Type</label>
              <div className="mt-1">
                <Badge variant="outline">{workflow.trigger_type}</Badge>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">Trigger Configuration</label>
              <pre className="mt-1 p-3 bg-muted rounded text-xs overflow-auto">
                {JSON.stringify(workflow.trigger_config, null, 2)}
              </pre>
            </div>

            {workflow.condition_config && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Condition</label>
                <pre className="mt-1 p-3 bg-muted rounded text-xs overflow-auto">
                  {JSON.stringify(workflow.condition_config, null, 2)}
                </pre>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-muted-foreground">Action Configuration</label>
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
            <div>
              <label className="text-sm font-medium text-muted-foreground">Total Runs</label>
              <div className="text-2xl font-bold mt-1">{workflow.total_runs}</div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">Success Count</label>
              <div className="text-2xl font-bold text-green-600 mt-1">{workflow.success_count}</div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">Failure Count</label>
              <div className="text-2xl font-bold text-red-600 mt-1">{workflow.failure_count}</div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">Success Rate</label>
              <div className="text-2xl font-bold text-blue-600 mt-1">
                {workflow.success_rate?.toFixed(1) || 0}%
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">Last Run</label>
              <div className="text-sm mt-1">
                {workflow.last_run ? new Date(workflow.last_run).toLocaleString() : 'Never'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Email Template Editor */}
      {emailTemplate && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Email Template
                </CardTitle>
                <CardDescription>Customize the email sent by this workflow</CardDescription>
              </div>
              <Button onClick={saveEmailTemplate} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Template'}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">From Email</label>
              <Input
                value={emailTemplate.from_email}
                onChange={(e) => setEmailTemplate({...emailTemplate, from_email: e.target.value})}
                placeholder="sales@zettasynk.com"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Subject</label>
              <Input
                value={emailTemplate.subject}
                onChange={(e) => setEmailTemplate({...emailTemplate, subject: e.target.value})}
                placeholder="Email subject"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Body</label>
              <Textarea
                value={emailTemplate.body}
                onChange={(e) => setEmailTemplate({...emailTemplate, body: e.target.value})}
                placeholder="Email body (use {lead_name}, {company_name} for variables)"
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
                      No execution logs yet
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
