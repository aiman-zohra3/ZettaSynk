"use client"

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Activity, ArrowLeft, Mail, RefreshCw, Save } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
const WORKFLOW_ID = 'qualified_email'

export default function QualifiedEmailWorkflowPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [emailTemplate, setEmailTemplate] = useState(null)

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/workflows/${WORKFLOW_ID}`)
      const data = await res.json()
      if (data.success) {
        setLogs(data.logs || [])
        if (data.email_template) {
          setEmailTemplate({ ...data.email_template })
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const saveTemplate = async () => {
    if (!emailTemplate) return
    setSaving(true)
    try {
      const res = await fetch(`${API_URL}/api/v1/workflows/${WORKFLOW_ID}/template`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_email: emailTemplate.from_email,
          subject: emailTemplate.subject,
          body: emailTemplate.body,
        }),
      })
      if (res.ok) {
        alert('Email template saved.')
      } else {
        alert('Failed to save template.')
      }
    } catch {
      alert('Failed to save template.')
    } finally {
      setSaving(false)
    }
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Activity className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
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
            <Mail className="h-8 w-8" />
            Qualified Lead Email
          </h1>
          <p className="text-muted-foreground mt-1">
            Runs when a lead is moved to <strong>Qualified</strong> only. Email is sent to the lead&apos;s address from Odoo (<code className="text-xs">email_from</code>).
          </p>
        </div>
      </div>

      {emailTemplate && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email template
            </CardTitle>
            <CardDescription>
              From address should match your Gmail account used for SMTP (see project docs for SMTP setup).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">From email</label>
              <Input
                className="mt-1"
                value={emailTemplate.from_email || ''}
                onChange={(e) => setEmailTemplate((t) => ({ ...t, from_email: e.target.value }))}
                placeholder="aimanzohra02@gmail.com"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Subject</label>
              <Input
                className="mt-1"
                value={emailTemplate.subject || ''}
                onChange={(e) => setEmailTemplate((t) => ({ ...t, subject: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Body</label>
              <Textarea
                className="mt-1 font-mono text-sm min-h-[200px]"
                value={emailTemplate.body || ''}
                onChange={(e) => setEmailTemplate((t) => ({ ...t, body: e.target.value }))}
                placeholder="Use {lead_name} and {company_name}"
              />
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span>Variables:</span>
              <code>{'{lead_name}'}</code>
              <code>{'{company_name}'}</code>
            </div>
            <Button onClick={saveTemplate} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving…' : 'Save template'}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Execution logs</CardTitle>
              <CardDescription>Recent runs when leads move to Qualified</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={fetchData}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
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
                    <td className="p-3 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="p-3">{getLogStatusBadge(log.status)}</td>
                    <td className="p-3">{log.message}</td>
                    <td className="p-3 text-muted-foreground">{log.execution_time?.toFixed(3)}s</td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-muted-foreground">
                      No logs yet. Move a lead with an email to the Qualified stage in CRM.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        SMTP is configured on the backend (see <code className="text-xs">docs/WORKFLOW_SMTP_QUALIFIED_LEAD.md</code>).
      </p>
    </div>
  )
}
