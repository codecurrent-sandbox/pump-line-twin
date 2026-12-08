#!/usr/bin/env node
// Maps JUnit test results to the requirements in requirements.json and prints a Markdown table.
// A test belongs to every requirement ID (REQ-XXX-NNN) in its describe block or name.
// Usage: node scripts/traceability.mjs [junit.xml] [output.md]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [junitPath = 'reports/junit.xml', outPath] = process.argv.slice(2);
const { workItemUrl, requirements } = JSON.parse(
  readFileSync(new URL('../requirements.json', import.meta.url), 'utf8'),
);

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const attr = (attrs, name) => decode(attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? '');

const xml = existsSync(junitPath) ? readFileSync(junitPath, 'utf8') : '';
const cases = [...xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)].map(([, attrs, body = '']) => ({
  name: `${attr(attrs, 'classname')} ${attr(attrs, 'name')}`,
  status: /<(failure|error)\b/.test(body) ? 'failed' : /<skipped\b/.test(body) ? 'skipped' : 'passed',
}));

const known = new Set(requirements.map((r) => r.id));
const byRequirement = new Map();
const unknown = new Set();
for (const testCase of cases) {
  for (const id of new Set(testCase.name.match(/REQ-[A-Z]+-\d{3}/g) ?? [])) {
    if (!known.has(id)) unknown.add(id);
    if (!byRequirement.has(id)) byRequirement.set(id, []);
    byRequirement.get(id).push(testCase);
  }
}

const rows = requirements.map((r) => {
  const tests = byRequirement.get(r.id) ?? [];
  const failed = tests.filter((t) => t.status === 'failed').length;
  const passed = tests.filter((t) => t.status === 'passed').length;
  const skipped = tests.length - failed - passed;
  let result;
  if (tests.length === 0) {
    result =
      r.verification === 'ci'
        ? '🔁 This CI run'
        : r.verification === 'deploy'
          ? '🚀 Deploy workflow, not this run'
          : '⚠️ No tests yet';
  } else if (failed > 0) result = `❌ ${failed} of ${tests.length} failed`;
  else if (passed === 0) result = `⏭️ ${skipped} skipped`;
  // A skipped test is missing evidence, so it never counts as verified.
  else if (skipped > 0) result = `⚠️ ${passed} passed, ${skipped} skipped`;
  else result = `✅ ${passed} passed`;
  const workItem = r.workItem ? `[AB#${r.workItem}](${workItemUrl}${r.workItem})` : '—';
  return `| \`${r.id}\` | ${r.title} | ${workItem} | ${tests.length} | ${result} |`;
});

const lines = [
  '## Requirement traceability',
  '',
  xml
    ? `${cases.length} tests, mapped to ${requirements.length} requirements by the requirement ID in their names.`
    : `No test results found at \`${junitPath}\`.`,
  '',
  '| Requirement | Title | Work item | Tests | Result |',
  '|---|---|---|---:|---|',
  ...rows,
];
if (unknown.size > 0) {
  lines.push('', `Tests name requirements that are missing in requirements.json: ${[...unknown].map((id) => `\`${id}\``).join(', ')}`);
}

const markdown = `${lines.join('\n')}\n`;
process.stdout.write(markdown);
if (outPath) writeFileSync(outPath, markdown);
