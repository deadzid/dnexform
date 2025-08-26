# Login & Session Bug Report and Fixes

## Problem Summary

- Login was failing or not redirecting, and session cookies were not being set or read correctly.

## Issues Encountered

1. **Table/Column Mismatches**

   - Registration and login were using different tables/views (`dnexforms_users` vs `dnexforms.users`).
   - Session table was sometimes referenced as `sessions`, sometimes as `users_sessions`.

2. **Function Parameter Ambiguity**

   - Postgres function parameters and table columns had the same names, causing ambiguity errors.
   - Changing parameter names required matching changes in code, and Supabase/PostgREST is strict about this.

3. **Permission Errors**

   - Service role did not have `USAGE` on schema or `ALL PRIVILEGES` on tables.
   - RLS (Row Level Security) was sometimes enabled, blocking access.

4. **Supabase Schema Cache**

   - After function changes, Supabase/PostgREST schema cache took time to update, causing 'function not found' errors.

5. **Frontend Redirect Handling**

   - The backend returned a 303 redirect, but fetch/XHR in the frontend does not follow redirects automatically.
   - Solution: Check `response.redirected` in the frontend and set `window.location.href = response.url`.

6. **Session Cookie Not Set/Read**
   - Even after successful login, the session cookie was not present in the browser for subsequent requests.
   - This is because Next.js API routes set cookies on the response, but fetch/XHR requests do not update the browser's cookie jar unless the request is made from the browser context and the cookie is not `SameSite=Strict`.
   - Solution: Ensure cookie is set with `SameSite=Lax` and `path=/`, and that the frontend is not running into cross-origin issues.

## Final Solution

- Use a direct insert into `dnexforms.users_sessions` for session creation (no function needed).
- Ensure all permissions are granted:
  ```sql
  GRANT ALL PRIVILEGES ON TABLE dnexforms.users_sessions TO service_role;
  GRANT USAGE ON SCHEMA dnexforms TO service_role;
  -- Disable RLS or add an allow-all policy for service_role
  ```
- In the frontend, after login, check `response.redirected` and set `window.location.href = response.url`.
- Ensure the session cookie is set with `SameSite=Lax`, `httpOnly`, and `path=/`.

## Lessons Learned

- Always keep function parameter names and code in sync, or use direct table operations for simple cases.
- Always check and explicitly set permissions for custom schemas and tables in Supabase.
- For login flows, handle redirects manually in the frontend if using fetch/XHR.
- After changing database functions, allow time for Supabase schema cache to update.
- Debug cookie issues by checking browser dev tools and server response headers.

## Final Fix: Role-Based Redirect and Direct DB Session

- After successful login, users are redirected to their dashboard based on their role:
  - `/user` for role `user`
  - `/approver` for role `approver`
  - `/admin` for role `admin`
  - Fallback to `/login/login-info` if role is missing/unknown
- Session is created by direct insert into `dnexforms.users_sessions` (no function needed)
- All permissions and cookie settings are correct
- The login flow is now robust, secure, and matches requirements

### Final Working Flow

1. User submits login form (HTML POST)
2. API route checks credentials, creates session in DB, sets cookie
3. User is redirected to their dashboard based on role
4. Session cookie is present and can be used for further authentication

## Session Info Endpoint Fix

- The `/api/auth/session-info` endpoint was previously returning mock or fallback user IDs if it could not find a real session or user in the database.
- **Now fixed:**
  - It reads the session token from the cookie.
  - Looks up the session in `dnexforms.users_sessions`.
  - If found and not expired, looks up the user in `dnexforms.users`.
  - Returns the real user info (id, email, role, etc) if valid.
  - If the session is missing, expired, or the user is not found, it returns an error and no user.
- **Result:**
  - No more mock or fallback IDs are ever returned.
  - All session-based logic (such as the "Created By" field) is now secure and always uses the real authenticated user.

## Form Creation API Standardization Fix

- All form creation now uses the `/api/forms` API endpoint.
- The `/api/forms` endpoint implements the standard for form creation, trying all correct insert methods and providing detailed debug info if it fails.
- No direct SQL or RPC calls are used for forms in the frontend or admin pages.
- This ensures all form creation is consistent, robust, and easy to debug.
- If form creation fails, the API returns detailed error/debug info to help diagnose permission or schema issues.

## Base CRUD API for dnexforms Schema

- A new base CRUD API is implemented at `/api/dnexforms-crud`.
- Supports `create`, `read`, `update`, `delete` for any table in the `dnexforms` schema.
- All table and column references are validated and sanitized.
- All future form/database operations must use this API—no direct table or schema references in frontend or feature code.
- Uses Supabase admin client for all operations (no raw SQL or public schema RPC).
- Returns detailed error/debug info if anything fails.
- This standardizes, secures, and simplifies all database access for forms and related features.

## Permission Fix for dnexforms CRUD API

- Permission errors prevented form creation and other CRUD operations on the `dnexforms.forms` table.
- **Fix:** Run the following SQL in Supabase SQL editor:

```sql
-- Grant schema usage
GRANT USAGE ON SCHEMA dnexforms TO service_role;

-- Grant all privileges on the forms table
GRANT ALL ON dnexforms.forms TO service_role;

-- (Optional) Grant to authenticated as well
GRANT ALL ON dnexforms.forms TO authenticated;

-- Enable Row Level Security (RLS) and add a policy for service_role
ALTER TABLE dnexforms.forms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access"
  ON dnexforms.forms
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
```

- After running this script, all CRUD operations via the `/api/forms` endpoint will work as expected.
- Repeat for other tables in the `dnexforms` schema as needed.

## Supabase Schema Exposure & .schema('dnexforms') Fix

### Problem/Symptoms

- All CRUD API calls to `dnexforms.forms` failed with errors like:
  - `relation "public.dnexforms.forms" does not exist`
  - Insert/select returned empty error objects or no data
- Direct SQL in the Supabase SQL editor worked, but API/Next.js code failed.
- Debug output showed the Supabase client was looking for `public.dnexforms.forms` (which does not exist).

### Why This Happened

- By default, Supabase/PostgREST only exposes tables in the `public` schema to the API.
- When you use `.from('dnexforms.forms')`, Supabase interprets this as a table named `dnexforms.forms` in the `public` schema, not as the `forms` table in the `dnexforms` schema.
- Unless you explicitly expose the `dnexforms` schema in your Supabase API settings, the API cannot see or access your custom schema/tables.

### The Fix

1. **Expose the `dnexforms` schema in Supabase API settings:**
   - Go to Supabase dashboard → Settings → API.
   - Add `dnexforms` to the "Exposed Schemas" list (comma-separated, e.g. `public,storage,dnexforms`).
   - Save and restart your API/project if needed.
2. **Update all Supabase client calls to use the schema:**
   - Use `.schema('dnexforms').from('forms')` for all CRUD operations.
   - Do **not** use `dnexforms.forms` as the table name in `.from()`.
   - Example:
     ```js
     supabaseAdmin.schema('dnexforms').from('forms').insert({ ... })
     ```
3. **Test and confirm:**
   - After these changes, all API CRUD operations work as expected.
   - Data is inserted, selected, updated, and deleted from the correct schema/table.

### Summary

- The error was caused by the API not being able to see the custom schema.
- The fix is to expose the schema in Supabase settings and always use `.schema('dnexforms')` in your Supabase client code.
- This is now the standard for all future API/database operations in this project.
