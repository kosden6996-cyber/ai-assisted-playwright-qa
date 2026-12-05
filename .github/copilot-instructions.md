# Rules for GitHub Copilot in this repository

You write Playwright tests in TypeScript. Your output is a draft that a person
reviews, so make it easy to review.

- Every test title starts with the test case id from `docs/test-cases.md`,
  for example `test('@TC-007 ...')`. Never invent an id: if the case is not in
  the catalogue, say so instead of writing the test.
- Specs do not contain locators. Add or reuse methods and locators in the page
  object in `pages/`. Prefer `getByRole`, `getByPlaceholder`, `getByTestId`;
  never CSS or XPath.
- Never use `waitForTimeout` or other fixed sleeps. Use web-first assertions
  (`await expect(locator).toHaveText(...)`) that wait on their own.
- One behaviour per test. Arrange, act, assert, separated by a blank line.
- Assert the expected result from the spec, not only that something is visible.
  A test must fail if the feature breaks.
- API tests check the status code and the response contract
  (`tests/api/schema.ts`).
- Do not leave `.only`, `.skip` or `console.log`.
- Before finishing, run `npm run check:tests` and `npm run typecheck` and fix
  every problem they report.
