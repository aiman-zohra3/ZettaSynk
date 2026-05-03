-- ══════════════════════════════════════════════════════
-- Workflows Schema for Supabase
-- Run this in Supabase Dashboard → SQL Editor
-- ══════════════════════════════════════════════════════

-- 1. Workflows table
create table if not exists public.workflows (
  id           text primary key,
  name         text not null,
  description  text not null,
  category     text not null default 'General',
  status       text not null default 'active',
  trigger_type text not null default 'event',
  trigger_config  jsonb not null default '{}',
  condition_config jsonb,
  action_config   jsonb not null default '{}',
  last_run     timestamptz,
  success_count int not null default 0,
  failure_count int not null default 0,
  total_runs   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 2. Workflow logs
create table if not exists public.workflow_logs (
  id             bigserial primary key,
  workflow_id    text not null references public.workflows(id) on delete cascade,
  workflow_name  text not null,
  status         text not null,   -- SUCCESS | FAILED | RUNNING
  message        text not null,
  execution_time float not null default 0,
  details        jsonb,
  created_at     timestamptz not null default now()
);

-- 3. Follow-ups
create table if not exists public.workflow_followups (
  id                   bigserial primary key,
  lead_id              int not null,
  lead_name            text not null,
  follow_up_date       text not null,
  follow_up_time       text not null,
  created_by_workflow  text not null,
  completed            boolean not null default false,
  created_at           timestamptz not null default now()
);

-- 4. Inventory alerts
create table if not exists public.workflow_inventory_alerts (
  id           bigserial primary key,
  product_id   int not null,
  product_name text not null,
  message      text not null,
  workflow_id  text not null,
  created_at   timestamptz not null default now(),
  unique (product_id)   -- one active alert per product
);

-- 5. Email templates
create table if not exists public.workflow_email_templates (
  workflow_id  text primary key,
  from_email   text not null,
  subject      text not null,
  body         text not null,
  variables    jsonb not null default '[]',
  updated_at   timestamptz not null default now()
);

-- ── Indexes ────────────────────────────────────────────
create index if not exists idx_workflow_logs_workflow_id on public.workflow_logs(workflow_id);
create index if not exists idx_workflow_logs_created_at  on public.workflow_logs(created_at desc);
create index if not exists idx_followups_created_at      on public.workflow_followups(created_at desc);
create index if not exists idx_inv_alerts_created_at     on public.workflow_inventory_alerts(created_at desc);

-- ── RLS: allow anon + authenticated full access (adjust per your auth setup) ──
alter table public.workflows                  enable row level security;
alter table public.workflow_logs              enable row level security;
alter table public.workflow_followups         enable row level security;
alter table public.workflow_inventory_alerts  enable row level security;
alter table public.workflow_email_templates   enable row level security;

-- Allow authenticated users full access
create policy "auth full access" on public.workflows                  for all to authenticated using (true) with check (true);
create policy "auth full access" on public.workflow_logs              for all to authenticated using (true) with check (true);
create policy "auth full access" on public.workflow_followups         for all to authenticated using (true) with check (true);
create policy "auth full access" on public.workflow_inventory_alerts  for all to authenticated using (true) with check (true);
create policy "auth full access" on public.workflow_email_templates   for all to authenticated using (true) with check (true);

-- Allow service role (backend) full access
create policy "service full access" on public.workflows                  for all to service_role using (true) with check (true);
create policy "service full access" on public.workflow_logs              for all to service_role using (true) with check (true);
create policy "service full access" on public.workflow_followups         for all to service_role using (true) with check (true);
create policy "service full access" on public.workflow_inventory_alerts  for all to service_role using (true) with check (true);
create policy "service full access" on public.workflow_email_templates   for all to service_role using (true) with check (true);

-- ── Seed default workflows ─────────────────────────────
insert into public.workflows (id, name, description, category, status, trigger_type, trigger_config, condition_config, action_config)
values
  (
    'crm_followup',
    'Auto Follow-up Reminder',
    'Creates follow-up reminders 24h ahead when leads are created or moved to New, Qualified, or Proposition',
    'CRM', 'active', 'event',
    '{"events": ["lead_created", "lead_stage_changed"], "stages": ["new","qualified","proposition"]}',
    null,
    '{"type": "create_followup", "delay_hours": 24}'
  ),
  (
    'qualified_email',
    'Qualified Lead Email',
    'Sends email to the lead when the pipeline stage changes to Qualified only',
    'CRM', 'active', 'event',
    '{"event": "lead_stage_changed", "target_stage": "qualified"}',
    null,
    '{"type": "send_email", "template_id": "qualified_email"}'
  ),
  (
    'low_stock_alert',
    'Low Stock Alert',
    'Triggers when forecasted quantity is at least 30% below on hand',
    'Inventory', 'active', 'event',
    '{"event": "stock_updated"}',
    '{"type": "forecast_below_on_hand", "threshold_percent": 30}',
    '{"type": "create_alert"}'
  )
on conflict (id) do nothing;

-- Seed default email template
insert into public.workflow_email_templates (workflow_id, from_email, subject, body, variables)
values (
  'qualified_email',
  'aimanzohra02@gmail.com',
  'Welcome to ZettaSynk - Next Steps',
  E'Dear {lead_name},\n\nThank you for your interest in ZettaSynk!\n\nWe''re excited to inform you that your inquiry has been qualified and we''d like to discuss how our platform can help transform your business operations.\n\nOur team will reach out to you within 24 hours to schedule a demo.\n\nBest regards,\nThe ZettaSynk Team',
  '["lead_name", "company_name"]'
)
on conflict (workflow_id) do nothing;
