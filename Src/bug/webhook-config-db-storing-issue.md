# Webhook Config DB Storing Issue

## Symptom

- When saving or updating a webhook config, the UI shows a success message, but the changes are not reflected in the database or after reloading the page.
- No error is shown, but the updated field does not persist.

## Cause

- The `upsert` operation in Supabase requires a unique constraint on the conflict key (here, `trigger_type`).
- If the unique constraint is missing, Supabase may insert a new row instead of updating the existing one, or the update may silently fail.
- Additionally, referencing the table without the correct schema (should be `dnexforms.webhook_configs`) can cause the wrong table to be updated or queried.
- Permissions for the table may also block updates if not set for `service_role` or `authenticated`.

## Solution

### 1. Add Unique Constraint

Ensure the `webhook_configs` table has a unique constraint on `trigger_type`:

```sql
ALTER TABLE dnexforms.webhook_configs
ADD CONSTRAINT webhook_configs_trigger_type_unique UNIQUE (trigger_type);
```

### 2. Use Correct Schema in API

Always use the schema-qualified table reference in Supabase queries:

```js
supabaseAdmin.schema("dnexforms").from("webhook_configs");
```

### 3. Grant Table Permissions

Grant the necessary permissions to all relevant roles:

```sql
GRANT ALL ON dnexforms.webhook_configs TO postgres;
GRANT ALL ON dnexforms.webhook_configs TO service_role;
GRANT ALL ON dnexforms.webhook_configs TO authenticated;
GRANT SELECT ON dnexforms.webhook_configs TO anon;
```

### 4. Refresh UI After Save

After a successful save, reload the configs from the API to ensure the UI reflects the latest data.

## Example Fix in API Route

```js
const { data, error } = await supabaseAdmin
  .schema("dnexforms")
  .from("webhook_configs")
  .upsert(cleanConfigs, { onConflict: "trigger_type" })
  .select();
```

## Summary

- Always ensure a unique constraint on upsert keys.
- Use the correct schema in all queries.
- Grant proper permissions for all roles that need access.
- Refresh UI state after saving to reflect changes.
