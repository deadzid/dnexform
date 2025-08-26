# Bug: User Information Form Builder Not Showing Prebuilt Fields

## Problem

- When entering Step 2 (User Information) in the admin form builder, the form was blank or required the admin to manually add sections/fields.
- This was caused by either:
  - Old localStorage drafts being loaded (from previous implementations).
  - The builder being initialized with an empty or default JSON (e.g., `{"sections":[]}`), so no fields were shown.

## Solution

- Removed all use of localStorage for the user info builder (no `autoSaveKey` prop).
- Changed the initial state of `schemaUser` to always use the prebuilt schema (matching the `users_profiles` table columns) by default:
  ```ts
  const [schemaUser, setSchemaUser] = useState(() =>
    JSON.stringify(getDefaultUserInfoSchema(), null, 2)
  );
  ```
- Removed the `useEffect` that tried to set the schema on Step 2 entry, since the default is now always prebuilt.

## Result

- The User Information builder always shows the prebuilt fields every time you enter Step 2.
- No more blank builder or interference from localStorage.
- Admin can immediately review or edit the prebuilt fields as intended.

## [BUG] User Profile Not Showing in User Application Form

### Problem

When loading the user application form, the user profile (step 1) was always empty, even though the user existed and had a profile in the database. Debug output showed:

```
"error": "relation \"public.user_profiles\" does not exist"
```

### Root Cause

The `/api/auth/profile` endpoint was querying the `user_profiles` table in the default `public` schema, but the project uses the `users_profiles` table in the `dnexforms` schema.

### Fix

- Updated all queries in `/api/auth/profile/route.ts` to use:
  - `.schema('dnexforms').from('users_profiles')`
- This applies to all select, insert, and update operations for user profiles.

### Result

- User profile now loads correctly in the user application form step.
- Debug output confirms the correct schema/table is used.

## [ENHANCEMENT] Unified Reusable FormApplication Component

### Problem

Previously, the admin and user form flows had separate implementations, leading to duplicated code and inconsistent UI/UX. Any redesign or schema change in the admin view would not automatically reflect for users.

### Solution

- Extracted the entire multi-step form logic (stepper, all step layouts, review/summary, document upload, approver logic, debug sections) into a single reusable component: `components/form-builder/FormApplication.tsx`.
- Both `/admin/forms/view/[id]` and `/user/forms/[id]` now use this component, passing the correct props for their context (admin/user).
- All admin/user differences (e.g., publish button, approver step, edit/preview mode) are parameterized via props.
- Any redesign or schema change in the admin view is now automatically reflected for users.

### Result

- **Single source of truth** for all form UI/UX.
- **Future-proof:** Any changes in the admin form flow are instantly reflected for users.
- **Consistent experience** for all roles, with only minor differences controlled by props.
