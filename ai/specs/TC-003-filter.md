# TC-003 Filter active and completed items

Area: E2E, Todo list
Page object: `pages/TodoPage.ts`

## Steps

1. Open the app.
2. Add two items: "Open issue" and "Fixed bug".
3. Mark "Fixed bug" as completed.
4. Open the "Active" filter.
5. Open the "Completed" filter.
6. Open the "All" filter.

## Expected result

- After step 3 "Fixed bug" is shown as completed and the counter shows 1.
- Step 4 shows only "Open issue".
- Step 5 shows only "Fixed bug".
- Step 6 shows both items.

## Must fail if

- completing an item does not change its state;
- a filter shows items of the other state.
