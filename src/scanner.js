import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';

const SCANNABLE = new Set(['.md', '.txt', '.js', '.mjs', '.json', '.yml', '.yaml']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'runs', 'reports', 'state']);

/** Discover work units (one file = one unit) in stable sorted order. */
export function discoverUnits(target) {
  const root = resolve(target);
  const units = [];
  const walk = (dir, depth) => {
    if (depth > 6) return;
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory() && !SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), depth + 1);
      else if (entry.isFile() && SCANNABLE.has(extname(entry.name))) units.push(relative(root, join(dir, entry.name)));
    }
  };
  walk(root, 0);
  return units;
}

function brokenLinks(root, file, text) {
  const findings = [];
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const href = match[1];
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const dest = resolve(dirname(join(root, file)), href.split('#')[0]);
    if (!existsSync(dest)) findings.push({ file, kind: 'broken-link', severity: 'high', detail: href });
  }
  return findings;
}

function todoTriage(file, text) {
  const findings = [];
  text.split('\n').forEach((line, index) => {
    const match = line.match(/\b(TODO|FIXME|XXX)\b[:\s-]*(.*)/);
    if (!match) return;
    const severity = match[1] === 'FIXME' ? 'high' : 'medium';
    findings.push({ file, kind: 'issue-triage', severity, detail: `L${index + 1} ${match[1]} ${match[2].trim()}`.trim() });
  });
  return findings;
}

/** Scanner role: docs-drift (broken relative links) + issue triage (TODO/FIXME). */
export function scanUnit(target, file) {
  const root = resolve(target);
  const full = join(root, file);
  if (!existsSync(full) || !statSync(full).isFile()) {
    return [{ file, kind: 'missing-file', severity: 'high', detail: 'listed but gone at scan time' }];
  }
  const text = readFileSync(full, 'utf8');
  return [...brokenLinks(root, file, text), ...todoTriage(file, text)];
}
