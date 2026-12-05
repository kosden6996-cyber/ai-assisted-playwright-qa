# AI-assisted Playwright QA

[![tests](https://github.com/kosden6996-cyber/ai-assisted-playwright-qa/actions/workflows/tests.yml/badge.svg)](https://github.com/kosden6996-cyber/ai-assisted-playwright-qa/actions/workflows/tests.yml)

E2E and API test automation with **Playwright and TypeScript**, built with an
AI-assisted workflow: GitHub Copilot writes drafts, automated gates and a human
reviewer decide what is merged.

**Latest test report:** https://kosden6996-cyber.github.io/ai-assisted-playwright-qa/

## What is inside

| Part | Where |
|---|---|
| E2E tests of a Todo app on desktop Chrome and a mobile profile | `tests/e2e/`, page object in `pages/` |
| API tests with a response contract check | `tests/api/` |
| Approved test cases, every test traceable to one | `docs/test-cases.md` |
| Quality gate for AI-generated test code | `scripts/check-tests.mjs` |
| Rules and prompt for GitHub Copilot | `.github/copilot-instructions.md`, `.github/prompts/` |
| Review checklist for AI-generated changes | `.github/pull_request_template.md` |
| Mutation check: 8 deliberate bugs, each must be caught by the right tests | `scripts/mutation-check.mjs`, `docs/mutations.json` |
| Failure triage agent: classifies each failure (product bug, test bug, flaky, environment) with evidence, using Claude when an API key is set | `scripts/triage-failures.mjs` |
| App under test with switchable bugs, served locally | `app/`, `scripts/serve.mjs` |
| CI: gate, type check, tests, mutation check, HTML report on GitHub Pages, daily run | `.github/workflows/tests.yml` |

## How a test gets here

1. A spec is written in `ai/specs/` (steps, expected result, "must fail if").
2. Copilot generates a draft using the repository rules and the prompt file.
3. CI runs the quality gate and the type check before any test runs. The gate
   blocks typical AI mistakes: committed `.only`, fixed sleeps, raw CSS
   locators in specs, tests without an approved test case id, approved cases
   without a test.
4. The suite runs on desktop and mobile; failures keep a trace, a screenshot
   and a video.
5. The mutation check switches on deliberate bugs in the app one by one and
   requires the right tests to fail. A green suite alone does not prove that a
   test would notice a broken feature; this does.
6. A person reviews the pull request with the checklist: does the test prove
   the expected result, and would it fail if the feature broke?

Details: [docs/ai-workflow.md](docs/ai-workflow.md).

## Run locally

```bash
npm install
npx playwright install chromium
npm run check:tests
npm test
npm run mutation
npm run report
```

## Targets

- E2E: a small Todo app in `app/` with switchable bugs (`?fault=<name>`), served locally
- API: the public fake REST API, https://jsonplaceholder.typicode.com
