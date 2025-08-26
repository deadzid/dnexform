# Bug: Admin Forms Page Not Listing All Forms

## Problem

- The admin forms page was not listing any forms, even though forms existed in the database.
- The `/api/forms` route for the 'read' operation required an `id` in the request, so it only supported fetching a single form by ID and could not return all forms.

## Solution

- Updated the 'read' case in `app/api/forms/route.ts`:
  - If `data.id` is present, fetch a single form by ID.
  - If not, fetch **all forms** from the table.
- This allows the admin forms page to fetch and list all forms, and tabs can filter them client-side.

## Result

- The admin forms page now correctly lists all forms in the database, and the tabs work as client-side filters for Drafts and Active forms.
