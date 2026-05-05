-- =============================================
-- Odoo Connections Table
-- Run in Supabase Dashboard → SQL Editor
-- =============================================

CREATE TABLE IF NOT EXISTS odoo_connections (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name        TEXT        NOT NULL,                         -- display name e.g. "HQ Odoo"
  url         TEXT        NOT NULL,                         -- https://mycompany.odoo.com
  database    TEXT        NOT NULL,                         -- Odoo database name
  username    TEXT        NOT NULL,                         -- Odoo login username/email
  password    TEXT        NOT NULL,                         -- Odoo password or API key
  is_active   BOOLEAN     DEFAULT true,
  status      TEXT        DEFAULT 'pending',                -- 'connected' | 'error' | 'pending'
  last_tested_at TIMESTAMPTZ,
  error_message  TEXT,
  records_synced INTEGER  DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (allow all for anon/service role)
ALTER TABLE odoo_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "odoo_connections_all" ON odoo_connections;
CREATE POLICY "odoo_connections_all" ON odoo_connections
  FOR ALL USING (true) WITH CHECK (true);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_odoo_connections_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS odoo_connections_updated_at ON odoo_connections;
CREATE TRIGGER odoo_connections_updated_at
  BEFORE UPDATE ON odoo_connections
  FOR EACH ROW EXECUTE FUNCTION update_odoo_connections_updated_at();
