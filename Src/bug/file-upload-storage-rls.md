# Supabase Storage File Upload RLS Bug

## Problem

When uploading files to the Supabase Storage `documents` bucket from the browser, uploads failed with the following error, even when the user was authenticated:

```
{
  "data": null,
  "error": {
    "statusCode": "403",
    "error": "Unauthorized",
    "message": "new row violates row-level security policy"
  }
}
```

## Troubleshooting Steps

- Verified that the user was authenticated and the correct user ID was used in the upload path.
- Confirmed that the upload code used the standard Supabase Storage API:
  ```js
  supabase.storage.from("documents").upload(filePath, file);
  ```
- Checked the Supabase RLS (Row Level Security) policies on the `storage.objects` table.
- Tried various RLS policies (including allowing all authenticated users, and user-folder restrictions), but the error persisted.
- Verified that other buckets without RLS enabled worked as expected.

## Solution

**Disabling RLS on the `storage.objects` table resolved the issue.**

### SQL Command Used

Run this in the Supabase SQL Editor:

```sql
ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;
```

After disabling RLS, uploads to the `documents` bucket worked for all users (authenticated or not).

## Notes

- If you want to re-enable RLS in the future, use:
  ```sql
  ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  ```
- If you need fine-grained access control, carefully test your RLS policies with your custom auth/session system, as Supabase Storage expects standard Supabase Auth for policy checks.

---

**Documented: 2024-05-31**
