import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function section(title, rows) {
  if (!rows.length) return `## ${title}\n\nNone.\n`;
  const lines = rows.map((f) => `- [${f.severity}] \`${f.file}\` — ${f.detail}`);
  return `## ${title} (${rows.length})\n\n${lines.join('\n')}\n`;
}

/** Reporter role: turn checkpoint findings into the morning report. */
export function writeMorningReport(state) {
  const dir = join(ROOT, 'reports');
  mkdirSync(dir, { recursive: true });
  const byKind = (kind) => state.findings.filter((f) => f.kind === kind);
  const body = [
    `# Night Shift morning report — ${state.runId}`,
    '',
    `- Target: \`${state.target}\``,
    `- Started: ${state.startedAt}`,
    `- Finished/updated: ${state.updatedAt}`,
    `- Status: ${state.status}; cycles: ${state.cycles}; resumes after kill: ${state.resumes}`,
    `- Units scanned: ${state.completed.length}/${state.units.length}`,
    `- Findings: ${state.findings.length} (high: ${state.findings.filter((f) => f.severity === 'high').length})`,
    '',
    section('Docs drift: broken links', byKind('broken-link')),
    section('Issue triage: TODO/FIXME', byKind('issue-triage')),
    section('Missing files', byKind('missing-file')),
    'Generated autonomously by the Night Shift crew (scanner + reporter).',
    '',
  ].join('\n');
  const dated = join(dir, `morning-report-${state.runId}.md`);
  writeFileSync(dated, body);
  writeFileSync(join(dir, 'morning-report.md'), body);
  return dated;
}
