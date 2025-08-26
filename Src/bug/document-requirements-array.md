# Bug: DocumentRequirementsBuilder - docs.map is not a function

## Problem

- Runtime error: `docs.map is not a function` in DocumentRequirementsBuilder.
- Cause: The value passed to the builder was sometimes a string (e.g., "{}" or "") or an object, not an array. This happens when parsing schemaDocument if the value is not a valid array.

## Solution

- Updated the integration to always pass an array to DocumentRequirementsBuilder:
  - If `JSON.parse(schemaDocument)` is not an array, pass `[]` instead.
  - This ensures `docs.map` is always safe and prevents runtime errors.

## Result

- The document requirements builder now works reliably, regardless of the initial value of schemaDocument.
- No more runtime errors when switching to or initializing the document requirements step.
