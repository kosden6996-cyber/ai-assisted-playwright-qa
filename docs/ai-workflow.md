# AI-assisted test development workflow

AI writes the first draft. People and automated gates decide what gets merged.

```
spec (ai/specs/*.md)
   -> GitHub Copilot prompt (.github/prompts/new-test.prompt.md)
   -> draft test + page object changes
   -> quality gate (scripts/check-tests.mjs) and type check
   -> test run on desktop and mobile in CI
   -> mutation check: do the tests fail when the feature is broken?
   -> human review with the checklist (.github/pull_request_template.md)
   -> merge
```

## 1. Spec first

A test starts as a short spec in `ai/specs/`: the test case id from
`docs/test-cases.md`, steps and expected result in plain language. The spec is
the contract the generated code is reviewed against.

## 2. Generate with Copilot

Copilot reads the repository rules from `.github/copilot-instructions.md`
(page objects, role-based locators, no sleeps, test case ids) and the prompt
file `.github/prompts/new-test.prompt.md`. The output is a draft, never a
finished test.

## 3. Automated gates

- `npm run check:tests` blocks the typical AI mistakes: committed `.only`,
  fixed sleeps, raw CSS locators in specs, tests without a test case id, ids
  that are not approved, approved cases without a test.
- `npm run typecheck` catches invented APIs and wrong types.
- The suite runs on desktop Chrome and a mobile profile; failures keep a trace,
  a screenshot and a video.

## 4. Mutation check

`npm run mutation` switches on each deliberate bug from `docs/mutations.json`
and runs the E2E suite against the broken app. A bug that no test notices, or
a listed test case that still passes, fails the build. This turns the review
question "would this test fail if the feature broke?" into evidence, which
matters most for generated tests that look plausible but assert too little.

## 5. Failure triage

When tests fail, `scripts/triage-failures.mjs` reads the Playwright JSON report
and the test source and classifies each failure: product bug, test bug, flaky
test or environment, with the decisive line quoted as evidence and a next step.
With `ANTHROPIC_API_KEY` in the repository secrets the decision is made by
Claude; without it, simple rules are used. The result is advisory and appears in
the CI job summary. The mutation job runs it on a deliberately broken build, so
the output can be checked against a known cause.

## 6. Human review

The reviewer checks what a machine cannot: does the test prove the expected
result from the spec, or does it only pass? Would it fail if the feature broke?
The checklist is in the pull request template.

## Why these rules exist

Each rule answers a typical weakness of AI-generated test code. New rules are
added here together with the reason, so the standards grow from evidence
rather than taste.

| Rule | Why it exists |
|---|---|
| R2 no fixed sleeps | Generated drafts tend to add `waitForTimeout` to "fix" timing, which hides real problems and slows the suite |
| R3 locators in page objects | Drafts repeat CSS selectors in every test; one UI change then breaks many files |
| R4 to R6 traceability | A generated test without an approved case is untestable scope creep |
