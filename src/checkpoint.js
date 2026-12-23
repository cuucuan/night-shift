import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const STATE_PATH = join(ROOT, 'state', 'checkpoint.json');

export function freshState(target) {
  const now = new Date().toISOString();
  return {
    version: 1,
    runId: `run-${now.replace(/[:.]/g, '-')}`,
    status: 'running',
    target,
    startedAt: now,
    updatedAt: now,
    cursor: 0,
    units: [],
    completed: [],
    findings: [],
    cycles: 0,
    resumes: 0,
  };
}

export function loadCheckpoint() {
  if (!existsSync(STATE_PATH)) return null;
  try {
    const state = JSON.parse(readFileSync(STATE_PATH, 'utf8'));
    return state && state.version === 1 ? state : null;
  } catch {
    return null;
  }
}

/** Atomic save: write temp file in same dir, then rename over the checkpoint. */
export function saveCheckpoint(state) {
  state.updatedAt = new Date().toISOString();
  mkdirSync(dirname(STATE_PATH), { recursive: true });
  const tmp = `${STATE_PATH}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(tmp, STATE_PATH);
}
