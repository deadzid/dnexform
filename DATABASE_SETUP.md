# Database Setup Instructions

This document outlines the steps to set up the database for the DnexForm application.

## Issue: "Failed to check for forms table"

If you're seeing the error `Failed to check for forms table: Failed to execute SQL query after multiple attempts (Error code: DB_QUERY_ERROR)`, it means that:

1. The application is trying to access the forms table in the dnexforms schema
2. The required dnexforms schema exists, but the forms table might not be properly created
3. The RPC functions (exec_query, execute_sql, query_wrapper) exist in the public schema

## Solution

### Step 1: Verify Supabase Configuration

Make sure your `.env.local` file contains the correct Supabase configuration:

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Step 2: Create the Schema and RPC Functions

1. First, ensure the RPC functions are created in the public schema by running the `create_rpc_functions.sql` script in the Supabase SQL editor.
2. The functions needed are:
   - `public.exec_query` - for executing SELECT queries
   - `public.execute_sql` - for executing non-SELECT queries
   - `public.query_wrapper` - a wrapper function that can call either of the above

### Step 3: Create the Forms Table

Run the following SQL in the Supabase SQL editor:

```sql
-- Create the schema
CREATE SCHEMA IF NOT EXISTS dnexforms;

-- Create forms table
CREATE TABLE IF NOT EXISTS dnexforms.forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  schema_user JSONB DEFAULT '{}'::jsonb,
  schema_non_financial JSONB DEFAULT '{}'::jsonb,
  schema_financial JSONB DEFAULT '{}'::jsonb,
  schema_document JSONB DEFAULT '{}'::jsonb,
  schema_approver JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'active',
  created_by TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Step 4: Test the Connection

1. Access the application and navigate to http://localhost:3000/api/debug/db-test
2. This will show you if the database connection is working and if the schema and tables exist
3. If the schema exists but the tables do not, you can create them using the SQL above

## Using the Direct API for Testing

We've created a direct API endpoint that bypasses the regular form creation flow. You can use this for testing:

POST http://localhost:3000/api/debug/form-direct

```json
{
  "title": "Test Form",
  "description": "Test form description",
  "category": "admin",
  "schema_non_financial": {
    "version": 1,
    "fields": [
      {
        "type": "text",
        "label": "Sample Field"
      }
    ]
  }
}
```

GET http://localhost:3000/api/debug/form-direct
This will retrieve all forms in the database.

## Troubleshooting

If you continue to see issues:

1. Check for syntax errors in SQL queries
2. Ensure the RPC functions exist in the public schema
3. Verify that the correct schema name (dnexforms) is being used in all queries
4. Check the database logs for any errors
5. Try using the direct API endpoint for testing

## Database Schema

The application requires the following tables in the **dnexforms** schema:

- `dnexforms.forms`: Stores form definitions
- `dnexforms.submissions`: Stores form submissions
- `dnexforms.submission_comments`: Stores comments on submissions
- `dnexforms.users`: Stores user accounts
- `dnexforms.user_profiles`: Stores user profile information
- `dnexforms.sessions`: Stores session information

## RPC Functions

The application requires the following RPC functions in the **dnexforms** schema:

- `dnexforms.exec_query(query_text TEXT)`: Executes a SQL query and returns results as JSON
- `dnexforms.execute_sql(sql TEXT)`: Alias for exec_query
- `dnexforms.query_wrapper(sql_string TEXT)`: Alias for exec_query

## Permission Setup

After creating the database tables, you need to configure the correct permissions for the `dnexforms` schema. Without proper permissions, form creation and other operations will fail with permission errors.

Execute the SQL commands in `database_permissions_setup.sql` to set up all the necessary permissions:

```sql
-- Execute the permission setup script
\i database_permissions_setup.sql
```

This script will:

1. Grant schema usage permissions to all relevant roles
2. Set appropriate table-level permissions for each role
3. Configure Row Level Security (RLS) policies

### Common Permission Errors

If you encounter any of these errors, you may need to run the permission setup script:

- **PGRST106**: "The schema must be one of the following: public, storage, graphql_public"
- **42501**: "permission denied for table forms"

### Manual Permission Setup

If you prefer to set up permissions manually, here are the essential commands:

```sql
-- Grant schema usage
GRANT USAGE ON SCHEMA dnexforms TO postgres, service_role, anon, authenticated;

-- Grant table permissions
GRANT ALL ON dnexforms.forms TO postgres, service_role, authenticated;
GRANT SELECT ON dnexforms.forms TO anon;

-- Set up RLS policies as needed
CREATE POLICY "Service role full access"
ON dnexforms.forms
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');
```

For more details, see the bug report at `src/bug/database_permission_issue.md`.
