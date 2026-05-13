-- HubSpot Connections Table
-- Run this in your Supabase SQL Editor to create the table for HubSpot account connections

CREATE TABLE IF NOT EXISTS hubspot_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL DEFAULT 'HubSpot Account',
    access_token TEXT NOT NULL,
    account_name TEXT DEFAULT '',
    portal_id TEXT DEFAULT '',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (Row Level Security)
ALTER TABLE hubspot_connections ENABLE ROW LEVEL SECURITY;

-- Allow all operations (adjust for production security)
CREATE POLICY "Allow all operations on hubspot_connections"
    ON hubspot_connections
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Index for active connections
CREATE INDEX IF NOT EXISTS idx_hubspot_connections_active
    ON hubspot_connections (is_active);
