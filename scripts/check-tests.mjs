// Quality gate for test code, including AI-generated tests.
// Runs in CI before any test executes. It does not judge whether a test is
// clever; it blocks the mistakes AI assistants make most often and keeps every
// test traceable to an approved test case.
//
//   node scripts/check-tests.mjs
//
// Rules:
//   R1  no .only / .skip left in committed specs
//   R2  no fixed sleeps (waitForTimeout): use web-first assertions instead
//   R3  no raw CSS/XPath locators in E2E specs: locators live in page objects
//   R4  every test title carries a test case id (@TC-xxx)
//   R5  every test case id exists in docs/test-cases.md
//   R6  every approved test case is covered by at least one test
//   R7  no console.log in specs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const specs = walk(join(root, 'tests')).filter((p) => p.endsWith('.spec.ts'));
const catalogue = readFileSync(join(root, 'docs', 'test-cases.md'), 'utf8');
const approved = new Set([...catalogue.matchAll(/\|\s*(TC-\d{3})\s*\|/g)].map((m) => m[1]));

const problems = [];
const covered = new Set();

for (const file of specs) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const lines = readFileSync(file, 'utf8').split('\n');
  const isE2E = rel.startsWith('tests/e2e/');

  lines.forEach((line, i) => {
    const at = `${rel}:${i + 1}`;
    if (/\b(test|describe)\.(only|skip)\(/.test(line)) problems.push(`${at}  R1  .only/.skip must not be committed`);
    if (/waitForTimeout\(/.test(line)) problems.push(`${at}  R2  fixed sleep, use an expect() that waits instead`);
    if (isE2E && /\.locator\(|xpath=|\$\(/.test(line)) problems.push(`${at}  R3  raw locator in a spec, move it to a page object`);
    if (/console\.log\(/.test(line)) problems.push(`${at}  R7  console.log left in a spec`);

    const m = line.match(/(?<![\w.])test\(\s*(['"`])(.+?)\1/);
    if (m) {
      const ids = [...m[2].matchAll(/@(TC-\d{3})/g)].map((x) => x[1]);
      if (ids.length === 0) problems.push(`${at}  R4  test "${m[2]}" has no @TC-xxx id`);
      for (const id of ids) {
        if (!approved.has(id)) problems.push(`${at}  R5  ${id} is not in docs/test-cases.md`);
        covered.add(id);
      }
    }
  });
}

for (const id of approved) {
  if (!covered.has(id)) problems.push(`docs/test-cases.md  R6  ${id} is approved but has no automated test`);
}

console.log(`Checked ${specs.length} spec files, ${covered.size} test case ids, ${approved.size} approved test cases.`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log('  ' + p);
  process.exit(1);
}
console.log('Quality gate passed.');
