---
description: Generate a Playwright test draft from a spec in ai/specs
---

Read the spec file I give you from `ai/specs/` and the rules in
`.github/copilot-instructions.md`.

1. Find the test case id in the spec and check it exists in
   `docs/test-cases.md`. If it does not, stop and tell me.
2. Reuse the page object in `pages/`. If a step needs a locator or an action
   that does not exist yet, add it to the page object, not to the spec.
3. Write the test in the matching file in `tests/e2e/` or `tests/api/`, with
   the id at the start of the title.
4. Cover every line under "Expected result". For each line under "Must fail
   if", make sure an assertion would fail in that situation.
5. List what you assumed and what a reviewer should double-check.
