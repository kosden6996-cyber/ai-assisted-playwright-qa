// Mutation check: proves the E2E suite catches real bugs.
//
// A green suite says nothing on its own: a test that asserts too little also
// passes. This script switches on each deliberate bug from docs/mutations.json,
// runs the E2E suite against the broken app and checks two things:
//   1. the bug is caught at all (at least one test fails: the mutant is "killed");
//   2. every test case listed in must_fail actually failed.
// It is the automated version of the review question "would this test fail if
// the feature broke?", which matters most for AI-generated tests.
//
//   node scripts/mutation-check.mjs
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const { mutations } = JSON.parse(readFileSync(join(root, 'docs', 'mutations.json'), 'utf8'));
mkdirSync(join(root, 'results'), { recursive: true });

function failedIds(reportFile) {
  const report = JSON.parse(readFileSync(reportFile, 'utf8'));
  const failed = new Set();
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      if (!spec.ok) for (const m of spec.title.matchAll(/@(TC-\d{3})/g)) failed.add(m[1]);
    }
    for (const child of suite.suites || []) walk(child);
  };
  for (const s of report.suites || []) walk(s);
  return failed;
}

const rows = [];
let survived = 0;
let gaps = 0;

for (const [fault, { bug, must_fail: mustFail }] of Object.entries(mutations)) {
  const out = join(root, 'results', `mutation-${fault}.json`);
  spawnSync('npx', ['playwright', 'test', '--project=e2e-desktop', '--reporter=json', '--retries=0'], {
    cwd: root,
    shell: process.platform === 'win32',
    env: { ...process.env, FAULT: fault, PLAYWRIGHT_JSON_OUTPUT_NAME: out },
    stdio: 'ignore',
  });
  const failed = failedIds(out);
  const killed = failed.size > 0;
  const missed = mustFail.filter((id) => !failed.has(id));
  if (!killed) survived++;
  if (missed.length) gaps++;
  rows.push({ fault, bug, killed, caughtBy: [...failed].sort(), missed });
  console.log(`${killed ? 'KILLED  ' : 'SURVIVED'} ${fault.padEnd(20)} caught by ${[...failed].sort().join(', ') || 'nothing'}${missed.length ? `  | expected but passed: ${missed.join(', ')}` : ''}`);
}

const total = rows.length;
const score = Math.round((100 * (total - survived)) / total);
const md = [
  `## Mutation check: ${total - survived} of ${total} bugs caught (${score}%)`,
  '',
  '| Deliberate bug | Caught | Failed test cases | Expected but passed |',
  '|---|---|---|---|',
  ...rows.map((r) => `| ${r.bug} | ${r.killed ? 'yes' : '**no**'} | ${r.caughtBy.join(', ') || 'none'} | ${r.missed.join(', ') || ''} |`),
  '',
].join('\n');
writeFileSync(join(root, 'results', 'mutation.md'), md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);

console.log(`\nMutation score: ${score}% (${total - survived}/${total}), coverage gaps: ${gaps}`);
if (survived || gaps) process.exit(1);
