# forms_submissions Status Check Constraint Bug

## Problem

When trying to insert a row into the `dnexforms.forms_submissions` table with `status: 'draft'`, the following error occurred:

```
new row for relation "forms_submissions" violates check constraint "submissions_status_check"
```

**Debug Response:**

```
{
  "success": false,
  "data": null,
  "error": "new row for relation \"forms_submissions\" violates check constraint \"submissions_status_check\"",
  ...
}
```

## Diagnosis

- The table had a check constraint on the `status` column, only allowing certain values (e.g. 'pending', 'approved', 'rejected').
- The value 'draft' was not included in the allowed list, so any insert or update with `status: 'draft'` failed.

## Solution

- The check constraint was updated to allow 'draft' as a valid status value.

**SQL Fix:**

```sql
ALTER TABLE dnexforms.forms_submissions
  DROP CONSTRAINT submissions_status_check,
  ADD CONSTRAINT submissions_status_check
    CHECK (status IN ('pending', 'approved', 'rejected', 'draft'));
```

## Result

- After running the above SQL, inserts and updates with `status: 'draft'` now succeed.
- This allows step-by-step draft saving in the form submission flow.

---

**Tip:** Always check your table constraints if you get a `violates check constraint` error, and update them if your business logic changes.
