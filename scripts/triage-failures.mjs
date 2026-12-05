// Failure triage agent: reads a Playwright JSON report and explains each failure.
//
//   node scripts/triage-failures.mjs <report.json> [--title "..."]
//
// For every failed or flaky test it decides: product bug, test bug, flaky test
// or environment problem, quotes the evidence and suggests the next step.
// With ANTHROPIC_API_KEY set, the decision is made by Claude from the error
// text and the test source; without it, simple rules are used. The output is
// advisory: it goes to results/triage.md and the CI job summary and never
// changes the build result on its own.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const reportPath = args.find((a) => !a.startsWith('--')) || 'results/report.json';
const titleIdx = args.indexOf('--title');
const title = titleIdx >= 0 ? args[titleIdx + 1] : 'Failure triage';
const MODEL = process.env.TRIAGE_MODEL || 'claude-opus-5-5';
const strip = (s) => String(s || '').replace(/\u001b\[[0-9;]*m/g, '');

function collect(report) {
  const out = [];
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) {
        const results = t.results || [];
        const statuses = results.map((r) => r.status);
        const failed = statuses.some((s) => s === 'failed' || s === 'timedOut');
        if (!failed) continue;
        const last = results.findLast((r) => r.status === 'failed' || r.status === 'timedOut') || {};
        const errs = (last.errors && last.errors.length ? last.errors : [last.error || {}]);
        out.push({
          id: (spec.title.match(/@(TC-\d{3})/) || [])[1] || spec.title,
          test: spec.title,
          project: t.projectName,
          location: `${spec.file}:${spec.line}`,
          passedOnRetry: statuses.at(-1) === 'passed',
          error: strip(errs.map((x) => x.message || x.value || '').join('\n---\n')).slice(0, 2000),
          source: snippet(spec.file, spec.line),
        });
      }
    }
    for (const child of suite.suites || []) walk(child);
  };
  for (const s of report.suites || []) walk(s);
  return out;
}

function snippet(file, line) {
  for (const base of ['tests', '.']) {
    const p = join(base, file);
    if (existsSync(p)) {
      const lines = readFileSync(p, 'utf8').split('\n');
      return lines.slice(Math.max(0, line - 1), line + 25).join('\n');
    }
  }
  return '';
}

function byRules(f) {
  if (f.passedOnRetry) return { category: 'flaky', confidence: 'medium', evidence: 'failed first, passed on retry', next_step: 'Check for timing assumptions; quarantine if it repeats.' };
  if (/ECONNREFUSED|ENOTFOUND|net::ERR_|getaddrinfo|socket hang up|status:? 5\d\d|HTTP 5\d\d/i.test(f.error)) {
    return { category: 'environment', confidence: 'medium', evidence: f.error.split('\n')[0], next_step: 'Check that the app or API is reachable, then rerun.' };
  }
  const exp = f.error.match(/Expected[^\n]*\n?[^\n]*/);
  const rec = f.error.match(/Received[^\n]*/);
  if (exp && rec) {
    return { category: 'product-bug or test-bug', confidence: 'low', evidence: (exp[0] + ' / ' + rec[0]).replace(/\s+/g, ' ').slice(0, 200), next_step: 'The app returned a different result: check it against the test case; if the case is right, it is a product bug.' };
  }
  if (/waiting for|toBeVisible|not visible|element is not/.test(f.error)) {
    return { category: 'product-bug or test-bug', confidence: 'low', evidence: (f.error.match(/waiting for[^\n]*/) || [f.error.split('\n')[0]])[0].slice(0, 200), next_step: 'An action did not complete: the element is missing or did not reach the expected state. Check the app state in the trace before touching the locator.' };
  }
  return { category: 'needs review', confidence: 'low', evidence: f.error.split('\n')[0], next_step: 'Open the trace and compare the expected and received values.' };
}

const SYSTEM = `You triage failed end-to-end and API tests for a QA team.
For each failure decide one category:
- "product-bug": the application behaves differently from what the test expects, and the expectation matches the test case.
- "test-bug": the test itself is wrong: bad locator, wrong expectation, missing wait, wrong test data.
- "flaky": the failure depends on timing or order; a pass on retry is strong evidence.
- "environment": the app, network or service was unavailable or misconfigured.
Rules: use only the error text and test source you are given. Quote the decisive line as evidence. Do not invent causes.
If the evidence is not enough, say so with confidence "low".
Answer with JSON only: an array of objects {"id", "category", "confidence" ("high"|"medium"|"low"), "evidence", "next_step"}, one per failure, in the same order.`;

async function byModel(failures) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic();
  const payload = failures.map(({ id, test, project, location, passedOnRetry, error, source }) => ({ id, test, project, location, passedOnRetry, error, source }));
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system: SYSTEM,
    messages: [{ role: 'user', content: 'Failures:\n' + JSON.stringify(payload, null, 2) }],
  });
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const json = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
  if (!Array.isArray(json) || json.length !== failures.length) throw new Error('unexpected answer shape');
  return json;
}

const report = JSON.parse(readFileSync(reportPath, 'utf8'));
const failures = collect(report);
let verdicts = failures.map(byRules);
let source = 'rules';
if (failures.length && process.env.ANTHROPIC_API_KEY) {
  try {
    verdicts = await byModel(failures);
    source = MODEL;
  } catch (e) {
    console.log(`Model triage failed (${e.message}); falling back to rules.`);
  }
}

const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const md = failures.length
  ? [
      `## ${title}`,
      '',
      `${failures.length} failure(s), triaged by ${source}.`,
      '',
      '| Test | Project | Category | Confidence | Evidence | Next step |',
      '|---|---|---|---|---|---|',
      ...failures.map((f, i) => {
        const v = verdicts[i] || {};
        return `| ${esc(f.id)} | ${esc(f.project)} | **${esc(v.category)}** | ${esc(v.confidence)} | ${esc(v.evidence).slice(0, 220)} | ${esc(v.next_step)} |`;
      }),
      '',
    ].join('\n')
  : `## ${title}\n\nNo failures to triage.\n`;

mkdirSync('results', { recursive: true });
writeFileSync(join('results', 'triage.md'), md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);
