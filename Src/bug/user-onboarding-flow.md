# User Onboarding Flow: Build & Bug Documentation

## Overview

This document describes the onboarding flow for new users in the DNEX Forms app, including key bugs found and how they were fixed.

---

## Onboarding Flow (Implemented)

- **Registration:**

  - New users register with email and password.
  - All new users are assigned the role `"new"` by default.

- **Onboarding Requirement:**

  - On first login, users with role `"new"` are redirected to `/user/new`.
  - A full-screen modal requires them to complete their profile (first name, last name, etc.).
  - The rest of the UI is blocked until profile creation is complete.
  - A note is shown: "To proceed further, please complete your profile."

- **Profile Creation:**

  - The form submits a PATCH to `/api/admin/users/profile` to create the profile.
  - On success, a PATCH is sent to `/api/admin/users` to update the user's role to `"user"`.
  - Animated success message and a 5-second countdown are shown, then the user is redirected to `/user` (dashboard).

- **Dashboard Access Restriction:**
  - The `/user` layout checks the user's role via `/api/auth/session-info`.
  - Only users with role `"user"` can access the dashboard.
  - Users with role `"new"` are always redirected to onboarding.
  - Users with other roles are redirected to their respective dashboards.

---

## Key Bugs & Fixes

- **Profile Existence Check:**

  - Fixed: Now uses the CRUD API to check if a profile exists for the current `user_id` before showing onboarding.

- **Role Update Fails:**

  - Fixed: Added PATCH support to `/api/admin/users` for updating user roles via the CRUD API.

- **Unexpected end of JSON input:**

  - Fixed: No longer parses empty responses as JSON after PATCH requests.

- **Bypass Onboarding:**

  - Fixed: Users with role `"new"` are blocked from accessing `/user` and always redirected to onboarding.

- **Redirection:**

  - Fixed: After onboarding, users are redirected to `/user` (not `/user/dashboard`).

- **[NEW] Two-Step Insert/Update Bug:**
  - Issue: Splitting the onboarding into two steps (first insert profile, then update role on a separate action) caused issues where the insert or update would not always work as expected, or the UI would not reflect the correct state.
  - Resolution: Reverted to the original single-submit flow, where both the profile upsert and role update happen in sequence on one submit. This restored reliability and user experience.

---

## Final Working Flow

1. New user registers (role = `"new"`).
2. On login, user is redirected to `/user/new`.
3. User completes profile in a modal. Cannot access anything else.
4. On submit, profile is created and role is updated to `"user"`.
5. Animated success and countdown, then redirect to `/user`.
6. Only users with role `"user"` can access the user dashboard.

---

**This onboarding flow ensures all users complete their profile before accessing the app, and enforces role-based access throughout.**
