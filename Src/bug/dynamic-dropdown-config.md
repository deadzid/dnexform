# Dynamic Dropdown Configuration: JSON-Driven Admin UI & Usage

## Overview

This document describes the implementation of a dynamic, developer/admin-editable dropdown configuration system for form categories (and other dropdowns) in the dnexform project. The system allows:

- Centralized management of dropdown options via a JSON file.
- Admins to edit options through a UI at `/admin/fieldsetting`.
- All dropdowns in the app to use the latest options from this config, with changes reflected instantly.

---

## 1. JSON Config File Location

- The config file is located at:
  ```
  app/admin/fieldsetting/fieldSettings.json
  ```
- Example structure:
  ```json
  {
    "formCategories": [
      { "value": "admin", "label": "Admin" },
      { "value": "hr", "label": "HR" },
      { "value": "finance", "label": "Finance" },
      { "value": "mis", "label": "MIS" },
      { "value": "procurement", "label": "Procurement" }
    ]
  }
  ```

---

## 2. Admin UI for Editing Dropdowns

- The admin page at `/admin/fieldsetting` provides a UI for managing dropdown options.
- Features:
  - Loads the current config from the JSON file via a server-side API.
  - Allows adding, editing, and deleting options.
  - All changes are saved to the JSON file via a POST request to `/api/admin/fieldsetting`.
  - Shows loading, saving, and error states for a smooth experience.
- **Tech:** Uses React hooks and fetches data from the API.

---

## 3. Server-Side API for Config Management

- API route: `/api/admin/fieldsetting`
- **GET**: Returns the current config JSON.
- **POST**: Accepts the updated config and writes it to the JSON file (admin-only in production).
- Uses Node.js `fs` module to read/write the file on the server.
- Example usage in the admin UI:
  ```js
  // Load
  fetch("/api/admin/fieldsetting").then((res) => res.json());
  // Save
  fetch("/api/admin/fieldsetting", {
    method: "POST",
    body: JSON.stringify(newConfig),
  });
  ```

---

## 4. Consuming the Config in Dropdowns

- Anywhere a dropdown (e.g., form category) is needed, import the config:
  ```js
  import fieldSettings from "@/app/admin/fieldsetting/fieldSettings.json";
  // ...
  <Select value={category} onValueChange={setCategory}>
    <SelectTrigger className="w-full">
      <SelectValue placeholder="Select category" />
    </SelectTrigger>
    <SelectContent>
      {fieldSettings.formCategories.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>;
  ```
- This ensures all dropdowns use the latest options from the config file.

---

## 5. Extending to Other Dropdowns

- To add more dropdowns (e.g., departments, units), add new arrays to the JSON file and update the admin UI and consumers accordingly.

---

## 6. Security Note

- In production, ensure the POST API is protected so only authorized admins can update the config.

---

## Summary

- The dropdown config is now centralized, editable via UI, and used everywhere in the app for consistency and maintainability.
