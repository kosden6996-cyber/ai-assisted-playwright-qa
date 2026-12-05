# Approved test cases

Every automated test references one of these ids in its title (`@TC-001`).
The quality gate (`scripts/check-tests.mjs`) fails the build if a test has no id,
uses an id that is not listed here, or if a listed case has no automated test.

The mutation check (`scripts/mutation-check.mjs`) proves the E2E cases catch real
bugs: `docs/mutations.json` lists deliberate bugs and the cases that must fail.

## E2E: Todo app (`app/`, served locally by `scripts/serve.mjs`)

| ID | Case | Expected result |
|---|---|---|
| TC-001 | Add a new item | Item appears in the list, counter shows 1, input is cleared |
| TC-002 | Add several items | Items keep the order they were added, counter shows 3 |
| TC-003 | Filter active and completed | Each filter shows only matching items, "All" shows everything |
| TC-004 | Clear completed | Only completed items are removed, the button disappears |
| TC-005 | Reload the page | Items and their completed state are kept |
| TC-006 | Submit empty or blank input | No item is created |

## API: Posts (https://jsonplaceholder.typicode.com)

| ID | Case | Expected result |
|---|---|---|
| TC-101 | Get a single post | 200, JSON, body matches the post contract |
| TC-102 | Filter posts by user | 200, every post matches the contract and belongs to the user |
| TC-103 | Create a post | 201, response echoes the payload and has a numeric id |
| TC-104 | Get a post that does not exist | 404 |
