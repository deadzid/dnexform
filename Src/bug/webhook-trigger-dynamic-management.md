# Dynamic Webhook Trigger Management Bug/Feature Documentation

## Overview

This document describes the implementation and rationale for the dynamic management of webhook triggers in the admin settings UI.

## Problem

Previously, webhook triggers were hardcoded in the backend or API, making it difficult to add, remove, or update triggers as the workflow evolved. This approach was not flexible or maintainable for complex or changing business processes.

## Solution: Dynamic Trigger Management

### 1. Master Trigger List (`trigger.json`)

- All possible triggers are defined in a JSON file: `app/admin/settings/trigger.json`.
- Each trigger has a `trigger_type` (unique name) and a `description`.
- Example:
  ```json
  [
    {
      "trigger_type": "trigger_formsubmit",
      "description": "On form submission"
    },
    { "trigger_type": "trigger_formupdate", "description": "On form update" },
    { "trigger_type": "trigger_formdelete", "description": "On form deletion" },
    { "trigger_type": "trigger_approved", "description": "On approval" },
    { "trigger_type": "trigger_rejected", "description": "On rejection" },
    {
      "trigger_type": "trigger_comment",
      "description": "On submission comment"
    }
  ]
  ```

### 2. UI Dropdown for Adding Triggers

- The admin UI reads from `trigger.json` and shows a dropdown of triggers that are **not yet in the database**.
- Admins can select a trigger and add it to the `webhook_configs` table with a single click.
- This ensures only needed triggers are added to the DB, and prevents duplicates.

### 3. Editable Table for Managing Triggers

- The UI displays all triggers currently in the database in a compact, editable table.
- Each row allows editing of the trigger's enabled state, webhook URL, and other settings.
- Changes are saved directly to the database.

### 4. Benefits

- **Flexible:** New triggers can be added to the workflow by simply updating `trigger.json`.
- **Maintainable:** No need to hardcode triggers in the backend or UI code.
- **Always in Sync:** The UI and DB always reflect the current set of triggers needed for the workflow.
- **User-Friendly:** Admins can manage triggers without developer intervention.

### 5. Setup/Migration Notes

- To add a new trigger, update `trigger.json` and deploy.
- No database migration is needed unless you want to pre-populate triggers.
- The UI and backend will handle the rest automatically.

## TODO (Required for Future Development)

- **Whenever a new webhook trigger is added to the API/backend, it MUST also be added to `app/admin/settings/trigger.json`.**
- This ensures the admin UI dropdown stays in sync with the backend triggers and prevents missing configuration options.
- Make this a standard part of the development workflow for any new workflow event or trigger.

## Summary

This system provides a robust, scalable, and maintainable way to manage webhook triggers for any workflow, supporting both current and future business needs.
