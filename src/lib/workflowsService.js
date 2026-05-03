/**
 * Supabase-backed workflows service
 * All workflow data (workflows, logs, follow-ups, inventory alerts, email templates)
 * is read/written directly to Supabase from the frontend.
 */
import { supabase } from '@/lib/supabase';

// ── Workflows ────────────────────────────────────────────────────────────────
export async function getWorkflows() {
  const { data, error } = await supabase
    .from('workflows')
    .select('*')
    .order('created_at');
  if (error) throw error;
  return data || [];
}

export async function getWorkflow(id) {
  const { data, error } = await supabase
    .from('workflows')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function toggleWorkflow(id, status) {
  const { data, error } = await supabase
    .from('workflows')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Logs ─────────────────────────────────────────────────────────────────────
export async function getLogs(workflowId = null, limit = 100) {
  let query = supabase
    .from('workflow_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (workflowId) query = query.eq('workflow_id', workflowId);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function addLog({ workflowId, workflowName, status, message, executionTime = 0, details = null }) {
  const { data, error } = await supabase
    .from('workflow_logs')
    .insert({
      workflow_id: workflowId,
      workflow_name: workflowName,
      status,
      message,
      execution_time: executionTime,
      details,
    })
    .select()
    .single();
  if (error) throw error;

  // Update workflow stats
  const updates = {
    last_run: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  // Use rpc or just increment via select then update
  const { data: wf } = await supabase.from('workflows').select('total_runs,success_count,failure_count').eq('id', workflowId).single();
  if (wf) {
    await supabase.from('workflows').update({
      ...updates,
      total_runs: wf.total_runs + 1,
      success_count: status === 'SUCCESS' ? wf.success_count + 1 : wf.success_count,
      failure_count: status === 'FAILED' ? wf.failure_count + 1 : wf.failure_count,
    }).eq('id', workflowId);
  }

  return data;
}

// ── Follow-ups ───────────────────────────────────────────────────────────────
export async function getFollowups() {
  const { data, error } = await supabase
    .from('workflow_followups')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function addFollowup({ leadId, leadName, followUpDate, followUpTime, workflowId }) {
  const { data, error } = await supabase
    .from('workflow_followups')
    .insert({
      lead_id: leadId,
      lead_name: leadName,
      follow_up_date: followUpDate,
      follow_up_time: followUpTime,
      created_by_workflow: workflowId,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function completeFollowup(id) {
  const { data, error } = await supabase
    .from('workflow_followups')
    .update({ completed: true })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Inventory Alerts ─────────────────────────────────────────────────────────
export async function getInventoryAlerts(limit = 50) {
  const { data, error } = await supabase
    .from('workflow_inventory_alerts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function upsertInventoryAlert({ productId, productName, message, workflowId }) {
  const { data, error } = await supabase
    .from('workflow_inventory_alerts')
    .upsert({
      product_id: productId,
      product_name: productName,
      message,
      workflow_id: workflowId,
      created_at: new Date().toISOString(),
    }, { onConflict: 'product_id' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Email Templates ──────────────────────────────────────────────────────────
export async function getEmailTemplate(workflowId) {
  const { data, error } = await supabase
    .from('workflow_email_templates')
    .select('*')
    .eq('workflow_id', workflowId)
    .single();
  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = not found
  return data || null;
}

export async function updateEmailTemplate({ workflowId, fromEmail, subject, body }) {
  const { data, error } = await supabase
    .from('workflow_email_templates')
    .upsert({
      workflow_id: workflowId,
      from_email: fromEmail,
      subject,
      body,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'workflow_id' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Stats helper ─────────────────────────────────────────────────────────────
export async function getWorkflowStats() {
  const workflows = await getWorkflows();
  const total = workflows.length;
  const active = workflows.filter(w => w.status === 'active').length;
  const paused = workflows.filter(w => w.status === 'paused').length;
  const errorCount = workflows.filter(w => w.status === 'error').length;
  const totalRuns = workflows.reduce((s, w) => s + (w.total_runs || 0), 0);
  const totalSuccess = workflows.reduce((s, w) => s + (w.success_count || 0), 0);
  const successRate = totalRuns > 0 ? Math.round((totalSuccess / totalRuns) * 100) : 0;

  // Runs & failures today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const { data: todayLogs } = await supabase
    .from('workflow_logs')
    .select('status')
    .gte('created_at', todayStart.toISOString());

  const runsToday = todayLogs?.length || 0;
  const failuresToday = todayLogs?.filter(l => l.status === 'FAILED').length || 0;

  const { count: openAlerts } = await supabase
    .from('workflow_inventory_alerts')
    .select('*', { count: 'exact', head: true });

  return { total, active, paused, error: errorCount, success_rate: successRate, runs_today: runsToday, failures_today: failuresToday, open_inventory_alerts: openAlerts || 0 };
}
