# Bug: Financial Table Builder Not Used in Financial Step

## Problem

- The financial step in the admin form builder was using the old SectionedFormBuilder, which did not support financial calculations, drag-and-drop, or the required table structure.
- The UI was not using the full width of the container, making the table builder cramped and less usable.

## Solution

- Replaced SectionedFormBuilder with the new FinancialTableBuilder in the financial step (step 4) of the admin form builder.
- FinancialTableBuilder supports:
  - Drag-and-drop for sections and rows
  - Section and row operators (add, subtract, multiply, divide)
  - Subtotals, tax/SST, and grand total calculations
  - Outputs JSON for DB storage via onChange
- Updated the layout to use the full width of the container for better usability and visibility.

## Result

- The financial step now provides a robust, user-friendly table builder for financial schemas, and the output is stored as JSON in the database.
