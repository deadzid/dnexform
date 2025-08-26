# DNexForm: Base Build & Structure Documentation

This document describes the core build, structure, and implementation details for the DNexForm application. It is intended as a reference for future rebuilds to ensure all critical flows and conventions are followed exactly.

---

## 1. Login Page

- **Location:** `/app/login` (main entry: `/app/login/page.tsx`)
- **Purpose:** User authentication (email + password).
- **Key Features:**
  - Uses a custom form, not Supabase Auth UI.
  - Calls `/api/auth/login` endpoint.
  - On success, stores session token (cookie/localStorage) and redirects by role.
  - Error handling for invalid credentials.
- **UI:**
  - Modern, minimal, with branding/logo.
  - Uses NextUI, Tailwind, and custom Button/Input components.

---

## 2. Register Page

- **Location:** `/app/login/register` (main entry: `/app/login/register/page.tsx`)
- **Purpose:** User self-registration.
- **Key Features:**
  - Collects email, password, and basic profile info.
  - Calls `/api/auth/register` endpoint.
  - Password is hashed (bcrypt) before storing in Supabase.
  - On success, may auto-login or redirect to login page.
- **UI:**
  - Similar to login, with extra fields for profile.
  - Validation for required fields and password strength.

---

## 3. Onboarding in `/user/new`

- **Location:** `/app/user/new` (main entry: `/app/user/new/page.tsx`)
- **Purpose:** First-time user onboarding/profile completion.
- **Key Features:**
  - Fetches current user via `/api/auth/session-info`.
  - Loads and updates profile in `dnexforms.users_profiles`.
  - Multi-step form: personal info, company, department, etc.
  - On completion, redirects to `/user` dashboard.
- **UI:**
  - Stepper/Progress indicator.
  - Uses SectionedFormBuilder for dynamic fields.
  - All fields validated before submission.

---

## 4. User Forms Application in `/user/forms/[id]`

- **Location:** `/app/user/forms/[id]` (main entry: `/app/user/forms/[id]/page.tsx`)
- **Purpose:** User applies to a published form (multi-step, schema-driven).
- **Key Features:**
  - Fetches form schema via CRUD API (not direct DB fetch).
  - Uses `components/form-builder/FormApplication.tsx` for all steps:
    - General Info (read-only)
    - User Info (auto-filled from profile, read-only)
    - Non-Financial (read-only preview)
    - Financial (if required)
    - Documents (required from schema, user can add supporting docs)
    - Review & Submit (all info shown, must accept terms)
  - Submits to `/api/forms` (creates row in `forms_submissions` with all data and form metadata).
  - Debug info is hidden for end users.
- **UI:**
  - Modern stepper, color-coded by category.
  - Required/supporting documents clearly separated.

---

## 5. Admin Forms Application in `/admin/forms/view/[id]`

- **Location:** `/app/admin/forms/view/[id]` (main entry: `/app/admin/forms/view/[id]/page.tsx`)
- **Purpose:** Admin views and manages a form (multi-step, schema-driven, edit/preview toggle).
- **Key Features:**
  - Uses the same `FormApplication` component as user flow, with `mode="admin"` and `adminEditMode` toggle.
  - All steps editable by admin (toggle between preview/edit for non-financial step).
  - Can publish form (sets status to "Published" and increments version).
  - Approver step allows configuring approvers.
  - All changes update the form row in `forms` table.
- **UI:**
  - Stepper, tabs, and card layout.
  - Admin-only controls (publish, edit toggle, etc).

---

## 6. Admin Create Form in `/admin/forms/create`

- **Location:** `/app/admin/forms/create` (main entry: `/app/admin/forms/create/page.tsx`)
- **Purpose:** Admin creates a new form (multi-step, schema-driven, builder + JSON view).
- **Key Features:**
  - 6 steps: General Info, User Info, Non-Financial, Financial, Documents, Approval Steps.
  - Each step uses a builder (SectionedFormBuilder, FinancialTableBuilder, DocumentRequirementsBuilder, SimpleApprovalFlowBuilder) and a JSON code tab.
  - DocumentRequirementsBuilder in admin mode: add/edit/remove required docs (name + file types), no upload/supporting docs.
  - Each step updates the form row in the `forms` table (never creates duplicate rows).
  - Final submit only updates the existing row.
  - All schemas stored as JSONB in the `forms` table.
- **UI:**
  - Stepper, builder/code tabs, modern card layout.
  - All changes reflected in JSON for transparency.

---

## CRUD API Pattern: Usage & Rationale

- **Pattern:**

  - All data access (read, create, update, delete) for forms, submissions, user profiles, and sessions is performed via centralized API endpoints (e.g., `/api/forms`, `/api/auth/session-info`).
  - The frontend never queries the database directly (no direct Supabase client usage in pages/components for protected data).

- **How It Works:**

  - Each API endpoint receives a `table`, `operation` (read, create, update, delete), and `data` payload.
  - The API handler validates the request, checks permissions, and performs the DB operation using the Supabase admin client.
  - All business logic, validation, and error handling is centralized in the API layer.
  - Example usage:
    ```ts
    // Fetch a form by ID
    await fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        table: "forms",
        operation: "read",
        data: { id: formId },
      }),
    });
    ```

- **Why Use This Pattern:**

  - **Security:** Prevents exposing service role keys or sensitive queries to the client. All sensitive logic stays server-side.
  - **Consistency:** All data access and validation is handled in one place, reducing bugs and duplication.
  - **Maintainability:** Changes to schema, validation, or business rules are made in the API, not scattered across the frontend.
  - **Future-proofing:** Easy to add logging, auditing, rate limiting, or migrate to a different backend without changing the frontend.
  - **Role-based Access:** The API can enforce role checks (user, admin, approver) for each operation.

- **Best Practices:**
  - Always use the CRUD API endpoints for all data access and mutations.
  - Never use the Supabase client directly in frontend code for protected tables.
  - Keep all business logic, validation, and error handling in the API layer.

---

## General Codebase Notes

- **Component Structure:**
  - All form logic is DRY and unified via `components/form-builder/FormApplication.tsx`.
  - Builders (SectionedFormBuilder, FinancialTableBuilder, DocumentRequirementsBuilder, SimpleApprovalFlowBuilder) are reusable and schema-driven.
- **API:**
  - All data fetches and mutations go through `/api/forms` or `/api/auth/*` endpoints (never direct DB fetch from client).
  - Session and user info always via `/api/auth/session-info`.
- **Database:**
  - All schemas and submissions stored as JSONB in the relevant tables.
  - No duplicate rows for the same form during creation/edit.
- **Approver User Dropdown:**
  - In both admin and user form flows, fetch both `users` and `users_profiles` tables via the CRUD API.
  - Join them in-memory by matching `users.id === users_profiles.user_id`.
  - Pass the joined array to the form builder as `userProfiles`.
  - This ensures all users (with or without profiles) are available for approver selection, matching the behavior in `/admin/users`.
- **Styling:**
  - Uses Tailwind CSS, NextUI, and custom color tokens.
  - Category color coding for forms.
- **Error Handling:**
  - All async operations use try/catch and display user-friendly errors.
- **Debug:**
  - Debug info is available in admin/dev mode but hidden for end users.

---

## 2024-XX-XX: User Form Submission JSON Error Bug

- **Bug:** User form submission failed with `Unexpected end of JSON input`.
- **Root Cause:** The frontend called `/api/auth/session-info` with POST, but the API only supports GET. This resulted in an empty response and JSON parse error.
- **Fix:** Changed the fetch call to use GET: `fetch("/api/auth/session-info")`.
- **Result:** Submissions now create successfully and the error is resolved.

---

## 2024-XX-XX: User FormApplication Save-on-Each-Step Flow (New)

- **Overview:**

  - The user form application now uses a robust, step-by-step save pattern, matching the admin create flow for maintainability and reliability.
  - All data is stored in the `forms_submissions` table using the CRUD API (`/api/forms`).
  - The process is DRY, role-safe, and future-proof.

- **Step-by-Step Storing Process:**

  1. **Step 1 (Non-Financial):**
     - On first "Next", creates a new row in `forms_submissions` with the user's non-financial data, `form_id`, and `user_id`.
     - Stores only the `data_non_financial` field at this point.
     - The returned `id` is tracked as `submissionId` in local state.
  2. **Subsequent Steps:**
     - On each "Next", updates only the relevant field in the same row (e.g., `data_financial`, `data_document`, `data_approver`), using the `submissionId`.
     - Each update is a PATCH-style update via the CRUD API.
  3. **Review Step:**
     - Fetches the full submission row from the DB and displays a readable summary of all sections (non-financial, financial, documents, approvers).
     - User must check a confirmation box before submitting.
  4. **Final Submit:**
     - On "Submit", updates the row's `status` to `pending`.
     - On success, advances to a dedicated "Success" step/page with an animated checkmark and a link to `/user/forms`.

- **Implementation Details:**

  - All state is managed locally in the `FormApplication` component.
  - The CRUD API is used for all create/update/read operations; no direct DB access from the client.
  - The flow is DRY and matches the admin create pattern for consistency.
  - The review step is user-friendly and readable, not a JSON dump.
  - The success page is a dedicated step, not an overlay.

- **Benefits:**
  - Robust against reloads and network errors (each step is saved).
  - Easy to maintain and extend for future requirements.
  - Consistent user experience across admin and user flows.

---

**This document must be updated if any of the above flows or structures change.**
