// SQL to create a function to check if a user exists
// You can run this query manually in the Supabase SQL editor

export const createCheckUserFunction = `
-- Function to check if a user exists
CREATE OR REPLACE FUNCTION dnexforms.check_user_exists(user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  user_exists BOOLEAN;
BEGIN
  -- Check in the users table
  SELECT EXISTS(SELECT 1 FROM dnexforms.users WHERE id = user_id) INTO user_exists;
  RETURN user_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to the anon and service_role
GRANT EXECUTE ON FUNCTION dnexforms.check_user_exists(UUID) TO anon, service_role;
`;

// SQL to debug the foreign key constraint
export const debugForeignKeyConstraint = `
-- Show the foreign key constraint details
SELECT
  con.conname AS constraint_name,
  con.contype AS constraint_type,
  pg_catalog.pg_get_constraintdef(con.oid) AS constraint_definition,
  rel.relname AS table_name,
  ns.nspname AS schema_name
FROM
  pg_catalog.pg_constraint con
  INNER JOIN pg_catalog.pg_class rel ON rel.oid = con.conrelid
  INNER JOIN pg_catalog.pg_namespace ns ON ns.oid = rel.relnamespace
WHERE
  con.conname = 'forms_created_by_fkey'
  OR (rel.relname = 'forms' AND con.contype = 'f');

-- Check if the user exists directly in users table
SELECT * FROM dnexforms.users WHERE id = '[USER_ID]';
`;

// SQL to debug the session-user relationship
export const debugSessionUser = `
-- Check sessions that link to a specific user
SELECT s.*, u.email 
FROM dnexforms.sessions s
LEFT JOIN dnexforms.users u ON s.user_id = u.id
WHERE s.user_id = '[USER_ID]';

-- Check if the user ID exists in any table
SELECT 
  'users' AS table_name, count(*) 
FROM dnexforms.users 
WHERE id = '[USER_ID]'
UNION ALL
SELECT 
  'user_profiles' AS table_name, count(*) 
FROM dnexforms.user_profiles 
WHERE user_id = '[USER_ID]';
`;

// SQL to fix a missing user (run this only if needed!)
export const createMissingUser = `
-- Only execute if the user should exist but doesn't
INSERT INTO dnexforms.users (
  id, 
  email, 
  role, 
  created_at, 
  updated_at
) VALUES (
  '[USER_ID]',  -- Replace with the session user ID
  'session-user@example.com',  -- Replace with a valid email
  'admin',  -- Set appropriate role
  NOW(),
  NOW()
);
`; 