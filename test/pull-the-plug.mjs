/**
 * Pull-the-plug test: start the crew, SIGKILL it mid-run (no cleanup chance),
 * restart it, and verify it resumes from the checkpoint cursor, completes
 * every unit exactly once, and writes the morning report.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkpoint = join(ROOT, 'state', 'checkpoint.json');
rmSync(checkpoint, { force: true });

const run = (args) => {
  const child = spawn(process.execPath, ['index.js', ...args], { cwd: ROOT });
  let out = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  child.stderr.on('data', (chunk) => { out += chunk; });
  return { child, output: () => out };
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitExit = (child) => new Promise((resolve) => child.on('exit', resolve));

// Phase 1: slow interval, kill -9 after ~2 units are checkpointed.
const first = run(['--target', './sample-repo', '--interval-ms', '2000', '--fresh']);
await sleep(9000); // omega-core import takes a few seconds before unit 1
first.child.kill('SIGKILL');
await waitExit(first.child);
const mid = JSON.parse(readFileSync(checkpoint, 'utf8'));
console.log(`after SIGKILL: cursor=${mid.cursor}/${mid.units.length} completed=${mid.completed.length} status=${mid.status}`);
if (!(mid.cursor >= 1 && mid.cursor < mid.units.length)) throw new Error('kill did not land mid-run');

// Phase 2: restart fast; must RESUME, not restart from zero.
const second = run(['--target', './sample-repo', '--interval-ms', '50']);
const code = await waitExit(second.child);
console.log(second.output());
const end = JSON.parse(readFileSync(checkpoint, 'utf8'));
const report = join(ROOT, 'reports', 'morning-report.md');
const checks = {
  exitCodeZero: code === 0,
  resumedLogged: second.output().includes('RESUME'),
  statusDone: end.status === 'done',
  allUnitsOnce: end.completed.length === end.units.length && new Set(end.completed).size === end.units.length,
  resumesCounted: end.resumes >= 1,
  reportExists: existsSync(report),
  findingsFound: end.findings.length > 0,
};
console.log('checks:', checks);
console.log(`final: units=${end.completed.length}/${end.units.length} findings=${end.findings.length} resumes=${end.resumes}`);
if (Object.values(checks).some((ok) => !ok)) process.exit(1);
console.log('PULL-THE-PLUG TEST PASS');
