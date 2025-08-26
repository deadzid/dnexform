-- DNEXForms Database Permission Setup Script
-- Run this script to correctly configure permissions for the dnexforms schema and tables

-- Grant schema usage permissions
GRANT USAGE ON SCHEMA dnexforms TO postgres;
GRANT USAGE ON SCHEMA dnexforms TO service_role;
GRANT USAGE ON SCHEMA dnexforms TO anon;
GRANT USAGE ON SCHEMA dnexforms TO authenticated;

-- Grant table permissions for forms table
GRANT ALL ON dnexforms.forms TO postgres;
GRANT ALL ON dnexforms.forms TO service_role;
GRANT SELECT ON dnexforms.forms TO anon;
GRANT ALL ON dnexforms.forms TO authenticated;

-- Grant permissions for other tables as needed
GRANT ALL ON dnexforms.submissions TO postgres, service_role, authenticated;
GRANT SELECT ON dnexforms.submissions TO anon;

GRANT ALL ON dnexforms.submission_comments TO postgres, service_role, authenticated;
GRANT SELECT ON dnexforms.submission_comments TO anon;

GRANT ALL ON dnexforms.users TO postgres, service_role;
GRANT SELECT ON dnexforms.users TO authenticated;

GRANT ALL ON dnexforms.user_profiles TO postgres, service_role, authenticated;
GRANT SELECT ON dnexforms.user_profiles TO anon;

-- Reset RLS settings
ALTER TABLE dnexforms.forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE dnexforms.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dnexforms.submission_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE dnexforms.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dnexforms.user_profiles ENABLE ROW LEVEL SECURITY;

-- Create appropriate RLS policies for forms
CREATE POLICY "Service role full access" 
ON dnexforms.forms
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Authenticated users can view all forms" 
ON dnexforms.forms
FOR SELECT
USING (auth.role() = 'authenticated');

-- Add additional policies for other tables as needed

-- Verify the permissions (uncomment and run these one at a time to check)
-- SELECT grantee, privilege_type FROM information_schema.role_table_grants WHERE table_name = 'forms' AND table_schema = 'dnexforms';
-- SELECT * FROM pg_policies WHERE schemaname = 'dnexforms' AND tablename = 'forms'; 