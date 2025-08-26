# Edit Flow for Rejected Submissions (Audit Trail)

## Problem

Previously, editing a rejected submission would either update the old row (breaking audit trail) or create multiple new rows (one per step). This made it difficult to track the full history of rejections and resubmissions.

## Solution (Current Build)

### 1. Immutable Rejected Submissions

- Once a submission is marked as `rejected`, it is never updated. It remains as a permanent audit record.

### 2. Editing a Rejected Submission

- When a user (or admin) clicks the edit (pencil) button on a rejected submission:
  - The form is prefilled with the rejected data.
  - On the first step (Non-Financial), clicking "Next" will **create a new row** in `forms_submissions` (operation: `create`).
  - The new row will have a new `id`.
  - The previous (rejected) submission's `id` is appended to the new row's `reject_history` JSON array (for audit trail).
  - If the previous submission already has a `reject_history` array, all previous ids are preserved and the new row's `reject_history` is the full chain.

### 3. Subsequent Steps

- For all steps after the first, the form uses the new `id` created in step 1.
- All subsequent steps use `update` operations on this new row.
- Only one new row is created per edit session.

### 4. Defensive Checks

- If the new id is not set after step 1, further updates are blocked and an error is shown.

### 5. UI/UX

- A message is shown when editing a rejected submission: "You are editing a rejected submission. A new submission will be created and linked to the previous one for audit purposes."

### 6. Admin Flow

- This logic is now applied to both user and admin edit flows. Admins editing a rejected submission will trigger the same new-row-and-link logic as users.

## Example

- Submission A is rejected (id: `A`).
- User edits A, submits step 1: new row B is created, `reject_history: ["A"]`.
- If B is also rejected, and user edits B, new row C is created, `reject_history: ["A", "B"]`.
- The full chain of rejections is preserved for audit.

## Files/Components Updated

- `FormEdit.tsx` (user and admin)
- `app/user/forms/edit/[submissionId]/page.tsx`
- `app/admin/forms/edit/[submissionId]/page.tsx` (if present)

## Status

- [x] User edit flow fixed
- [x] Admin edit flow fixed
- [x] Defensive checks and audit trail logic in place
- [x] Documented in this file
