-- Create admin_settings table for storing admin config (e.g., Telegram)
CREATE TABLE IF NOT EXISTS dnexforms.admin_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Permissions (following bug doc and other tables)
-- Allow service_role full access
GRANT ALL ON TABLE dnexforms.admin_settings TO service_role;
-- Allow anon read access
GRANT SELECT ON TABLE dnexforms.admin_settings TO anon;
-- No RLS
ALTER TABLE dnexforms.admin_settings DISABLE ROW LEVEL SECURITY; 