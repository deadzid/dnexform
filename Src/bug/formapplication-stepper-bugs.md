# FormApplication Stepper: Approach, Bugs, and Fixes

## Overview

The `FormApplication` component implements a modular, schema-driven, multi-step form for user submissions, supporting:

- User profile display
- Non-financial, financial, document, and approver steps
- Robust review and submission
- Full data persistence and rehydration

This document details the architectural approach, step-by-step flow, major bugs encountered, and the solutions for each.

---

## Step-by-Step Flow

### 1. User Profile (Pre-Step)

- **Approach:**
  - Fetches user profile from `users_profiles` (dnexforms schema) and displays below the form title.
  - Not a form step; always visible for context.
- **Bugs & Fixes:**
  - **Profile not showing in admin view:**
    - _Fix:_ Fallback to users table or submission fields if profile missing.
  - **Profile not showing for new users:**
    - _Fix:_ Always join users and users_profiles for best match.

### 2. Non-Financial Step

- **Approach:**
  - Uses `SectionedFormRenderer` for schema-driven, multi-section forms.
  - On save, stores the _full schema with injected values_ in `data_non_financial`.
  - On navigation, always rehydrates from the latest DB state.
- **Bugs & Fixes:**
  - **Infinite update loop (maximum update depth):**
    - _Cause:_ Calling parent `onChange` in hydration effect.
    - _Fix:_ Only call `onChange` in user action handlers, never in hydration.
  - **Data not persisting on navigation:**
    - _Fix:_ Always update parent state after save, always pass latest as initialValue.
  - **Profile data not stored in submission:**
    - _Fix:_ Always include `data_user: userInfo` in payload when saving step 1.

### 3. Financial Step

- **Approach:**
  - Uses `FinancialTableBuilder` for dynamic, schema-driven financial tables.
  - All numbers formatted with thousands separators.
  - Data saved as JSON in `data_financial`.
- **Bugs & Fixes:**
  - **Old builder used, missing features:**
    - _Fix:_ Replaced with new builder supporting drag-and-drop, calculations.
  - **Formatting issues:**
    - _Fix:_ All numbers use `toLocaleString` for display.
  - **Update loop:**
    - _Fix:_ Same as non-financial: only call `onChange` in user actions.

### 4. Documents Step

- **Approach:**
  - Modular, schema-driven document renderer (`DocumentRender`).
  - Always merges schema and values for display.
  - Handles uploads, metadata, and supporting docs.
  - Review step uses a table view with file preview dialog.
- **Bugs & Fixes:**
  - **Schema not showing:**
    - _Cause:_ Schema not loaded from DB or not merged with values.
    - _Fix:_ Always merge schema and values before render.
  - **Infinite update loop:**
    - _Fix:_ Only hydrate local state from props if value is different; never call `onChange` in hydration.
  - **Type errors (find/map):**
    - _Fix:_ Always ensure value is an array before merging.
  - **File preview issues:**
    - _Fix:_ Table view with eye icon, dialog for PDF/image preview.

### 5. Approver Step

- **Approach:**
  - Uses `SimpleApprovalFlowBuilder` for dynamic approver assignment.
  - Data saved as JSON in `data_approver`.
- **Bugs & Fixes:**
  - **Profile not showing for approvers:**
    - _Fix:_ Always join users and users_profiles for display.

### 6. Review Step

- **Approach:**
  - Fetches the latest submission from DB by `submissionId`.
  - Displays all data as read-only, using the same sectioned layout as the form.
  - No merging or schema parsing; uses the saved schema-with-values for display.
- **Bugs & Fixes:**
  - **Review not showing latest data:**
    - _Fix:_ Always fetch from DB on entering review step.
  - **Non-financial review re-parsing schema:**
    - _Fix:_ Only use saved schema-with-values from `data_non_financial`.
  - **Documents review not user-friendly:**
    - _Fix:_ Table view with file preview dialog.

---

## General Architectural Choices

- **Single source of truth:** All data is saved and loaded from the DB, never from local state alone.
- **Schema-driven:** All steps render from schema, and save the full schema-with-values for robust rehydration.
- **No update loops:** Only call `onChange` in user actions, never in hydration effects.
- **Defensive checks:** Always check for valid IDs before DB/API calls.
- **Modular components:** Each step uses a dedicated, reusable renderer for maintainability.

---

## Common Pitfalls & How to Avoid

- **Update loops:** Never call parent `onChange` in hydration; only in user actions.
- **Type errors:** Always ensure merged values are arrays/objects as expected.
- **Ambiguous DB queries:** Always use unique IDs for fetch/update.
- **Schema/data mismatch:** Always merge schema and values before render.

---

## Result

- The form application is robust, modular, and user-friendly.
- All data is reliably saved, rehydrated, and reviewed.
- The architecture supports easy future customization and extension.

## [2024-06-09] Font Color Editing for Categories & Statuses in Field Settings

### Problem

- Font color was not editable for form categories and submission statuses in the admin field settings UI.
- Attempts to add a font color column resulted in linter/type errors because the `fontColor` property was missing or not typed correctly in the state/type definitions.

### Solution

- Added a `fontColor` property to both form categories and submission statuses in `fieldSettings.json`.
- Updated all state and edit logic to always include `fontColor` when adding or editing categories/statuses.
- Updated the admin UI to allow editing font color via a color input in the "Font" column.
- The badge preview in the "Label" column now uses the selected font color for both categories and statuses.
- Updated type definitions so `fontColor` is always present, resolving linter/type errors and allowing safe access in JSX.

### Result

- Admin can now set both background and font color for categories and statuses, with a live preview in the UI.
- No more linter/type errors related to `fontColor`.
- The UI is robust, type-safe, and user-friendly for color customization.

## [2024-05-10] Approver API: Filtering forms_submissions by nested approver id in data_approver

### Problem

- The `forms_submissions` table stores approvers in a nested JSON structure: `data_approver` is an array of steps, each with an `approvers` array, each with an `id`.
- Supabase/Postgres `.filter('data_approver', 'cs', id)` does **not** work for matching nested values like `approvers[].id`.
- As a result, the API returned no results for the current approver, even though the data was present.

### Workaround

- Fetch all `forms_submissions` from the `dnexforms` schema.
- Filter in Node.js to only include submissions where **any** `approvers[].id` in any step matches the current user's id.

#### Example code:

```js
async function getSubmissionsForApprover(id) {
  const { data, error } = await supabaseAdmin
    .schema("dnexforms")
    .from("forms_submissions")
    .select("*");
  if (error) throw new Error(error.message);
  return (data || []).filter((sub) => {
    try {
      const approverSteps = Array.isArray(sub.data_approver)
        ? sub.data_approver
        : typeof sub.data_approver === "string"
        ? JSON.parse(sub.data_approver)
        : [];
      return approverSteps.some(
        (step) =>
          Array.isArray(step.approvers) &&
          step.approvers.some((a) => a.id === id)
      );
    } catch {
      return false;
    }
  });
}
```

### Note

- This approach works for now, but is not optimal for large datasets.
- **Future improvement:** Implement a Postgres function (RPC) to filter nested JSONB on the server for better performance and scalability.
