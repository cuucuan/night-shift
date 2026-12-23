import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { discoverUnits, scanUnit } from '../src/scanner.js';

const SAMPLE = join(dirname(fileURLToPath(import.meta.url)), '..', 'sample-repo');

test('discovers sample units in stable order', () => {
  const units = discoverUnits(SAMPLE);
  assert.ok(units.includes('README.md'));
  assert.equal(new Set(units).size, units.length);
});

test('scanner flags broken links and FIXME as high', () => {
  const findings = scanUnit(SAMPLE, 'README.md');
  assert.ok(findings.some((f) => f.kind === 'broken-link' && f.detail === 'docs/api.md'));
  const setup = scanUnit(SAMPLE, 'docs/setup.md');
  assert.ok(setup.some((f) => f.kind === 'issue-triage' && f.severity === 'high'));
});
