# User Management Page: Supabase Schema & Permission Issue

## Problem

When building the user management page, SQL queries to tables like `users_profiles` failed with errors such as:

```
ERROR: 42P01: relation "users_profiles" does not exist. maybe need to define schema
```

or

```
permission denied for table users_profiles
```

## Cause

- The tables are in the `dnexforms` schema, not the default `public` schema.
- SQL queries and Supabase permissions were referencing tables without the schema prefix.

## Solution

### 1. Always Use the Schema Prefix

Reference tables as `dnexforms.users_profiles`, `dnexforms.users`, and `dnexforms.users_sessions` in all SQL and Supabase queries.

**Example:**

```sql
SELECT * FROM dnexforms.users_profiles;
```

**Supabase JS Client:**

```js
const { data, error } = await supabase
  .schema("dnexforms")
  .from("users_profiles")
  .select("*");
```

### 2. Grant Permissions with Schema

Grant `SELECT` permissions to all required roles using the schema prefix:

```sql
GRANT SELECT ON TABLE dnexforms.users TO anon;
GRANT SELECT ON TABLE dnexforms.users TO authenticated;
GRANT SELECT ON TABLE dnexforms.users TO service_role;

GRANT SELECT ON TABLE dnexforms.users_profiles TO anon;
GRANT SELECT ON TABLE dnexforms.users_profiles TO authenticated;
GRANT SELECT ON TABLE dnexforms.users_profiles TO service_role;

GRANT SELECT ON TABLE dnexforms.users_sessions TO anon;
GRANT SELECT ON TABLE dnexforms.users_sessions TO authenticated;
GRANT SELECT ON TABLE dnexforms.users_sessions TO service_role;
```

### 3. (Optional) Row Level Security (RLS)

If RLS is enabled, add a policy to allow reads:

```sql
CREATE POLICY "Allow read for all" ON dnexforms.users FOR SELECT USING (true);
CREATE POLICY "Allow read for all" ON dnexforms.users_profiles FOR SELECT USING (true);
CREATE POLICY "Allow read for all" ON dnexforms.users_sessions FOR SELECT USING (true);
```

Or, disable RLS for these tables if you want them fully open.

## Troubleshooting

- If you see `permission denied for table ...`, check your GRANT statements and RLS policies.
- If you see `relation ... does not exist`, make sure you use the schema prefix (`dnexforms.users_profiles`).

## Summary

- Always use the `dnexforms` schema in SQL and Supabase queries.
- Grant permissions using the schema prefix.
- Update all queries and permissions to avoid missing relation or permission errors when building the user management page.

## [BUG] Profile Update Fails: "permission denied for table users_profiles"

### Problem

- When attempting to create or update a user profile from the admin UI, the operation fails with:
  - `"message": "permission denied for table users_profiles"`
- Debug output shows the error code `42501` and the action attempted is `insert` or `update`.

### Root Cause

- The Supabase `service_role` (used by the API for admin actions) did **not** have the required privileges on the `dnexforms.users_profiles` table.
- By default, new tables in custom schemas may not grant permissions to the service role.

### Solution

- Grant the necessary privileges to the `service_role` on the `users_profiles` table.

#### SQL to Run in Supabase SQL Editor:

```sql
GRANT INSERT, UPDATE, SELECT ON TABLE dnexforms.users_profiles TO service_role;
-- Or, to grant all privileges:
GRANT ALL PRIVILEGES ON TABLE dnexforms.users_profiles TO service_role;
```

- Run this as a database admin/owner in the Supabase SQL Editor.

### Verification

- After running the SQL, profile creation and updates from the admin UI succeed.
- Debug output returns `success: true` and the updated profile data.

### Notes

- This issue can occur for any new table in a custom schema. Always check and grant permissions for the `service_role` if using Supabase admin APIs.
