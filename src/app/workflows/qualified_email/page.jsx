"use client"

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Mail, RefreshCw, Save, CheckCircle } from 'lucide-react'
import { getLogs, getWorkflow, getEmailTemplate, updateEmailTemplate } from '@/lib/workflowsService'

const WORKFLOW_ID = 'qualified_email'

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

function TemplateSkeleton() {
  return (
    <div className="space-y-4">
      <Shimmer className="h-9 w-full rounded" />
      <Shimmer className="h-9 w-full rounded" />
      <Shimmer className="h-40 w-full rounded" />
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

export default function QualifiedEmailWorkflowPage() {
  const [logs,          setLogs]          = useState([])
  const [loading,       setLoading]       = useState(true)
  const [saving,        setSaving]        = useState(false)
  const [saveSuccess,   setSaveSuccess]   = useState(false)
  const [saveError,     setSaveError]     = useState(null)
  const [fetchError,    setFetchError]    = useState(null)
  const [emailTemplate, setEmailTemplate] = useState(null)

  const fetchData = useCallback(async () => {
    setFetchError(null)
    try {
      const [wf, logData, tmpl] = await Promise.all([
        getWorkflow(WORKFLOW_ID),
        getLogs(WORKFLOW_ID, 100),
        getEmailTemplate(WORKFLOW_ID),
      ])
      setLogs(logData)
      if (tmpl) setEmailTemplate({ ...tmpl })
      else if (!emailTemplate) {
        // seed a blank template so the editor appears
        setEmailTemplate({ workflow_id: WORKFLOW_ID, from_email: '', subject: '', body: '' })
      }
    } catch (e) {
      console.error(e)
      setFetchError('Failed to load data from Supabase.')
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const saveTemplate = async () => {
    if (!emailTemplate) return
    setSaving(true)
    setSaveSuccess(false)
    setSaveError(null)
    try {
      await updateEmailTemplate({
        workflowId: WORKFLOW_ID,
        fromEmail:  emailTemplate.from_email,
        subject:    emailTemplate.subject,
        body:       emailTemplate.body,
      })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (e) {
      console.error(e)
      setSaveError('Failed to save template.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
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
            Runs when a lead is moved to <strong>Qualified</strong> stage. Email is sent to the lead&apos;s address.
          </p>
        </div>
      </div>

      {/* Fetch error */}
      {fetchError && (
        <div className="flex items-center justify-between bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded">
          <span>{fetchError}</span>
          <Button variant="outline" size="sm" onClick={fetchData}>Retry</Button>
        </div>
      )}

      {/* Email template editor */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email template
          </CardTitle>
          <CardDescription>
            From address should match your Gmail account used for SMTP.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <TemplateSkeleton />
          ) : (
            <>
              <div>
                <label className="text-sm font-medium">From email</label>
                <Input
                  className="mt-1"
                  value={emailTemplate?.from_email || ''}
                  onChange={(e) => setEmailTemplate(t => ({ ...t, from_email: e.target.value }))}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Subject</label>
                <Input
                  className="mt-1"
                  value={emailTemplate?.subject || ''}
                  onChange={(e) => setEmailTemplate(t => ({ ...t, subject: e.target.value }))}
                  placeholder="Your lead has been qualified"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Body</label>
                <Textarea
                  className="mt-1 font-mono text-sm min-h-[200px]"
                  value={emailTemplate?.body || ''}
                  onChange={(e) => setEmailTemplate(t => ({ ...t, body: e.target.value }))}
                  placeholder="Use {lead_name} and {company_name}"
                />
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span>Variables:</span>
                <code>{'{lead_name}'}</code>
                <code>{'{company_name}'}</code>
              </div>
              <div className="flex items-center gap-3">
                <Button onClick={saveTemplate} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving…' : 'Save template'}
                </Button>
                {saveSuccess && (
                  <span className="flex items-center gap-1 text-green-600 text-sm">
                    <CheckCircle className="h-4 w-4" /> Saved
                  </span>
                )}
                {saveError && <span className="text-red-600 text-sm">{saveError}</span>}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Execution logs */}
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
                        No logs yet. Move a lead with an email to the Qualified stage in CRM.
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
