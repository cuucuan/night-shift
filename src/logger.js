import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Timestamped run log under runs/ — this is the >=6h autonomous run evidence. */
export function createLogger(runId) {
  const dir = join(ROOT, 'runs');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${runId}.log`);
  const log = (role, message) => {
    const line = `${new Date().toISOString()} [${role}] ${message}`;
    appendFileSync(path, `${line}\n`);
    console.log(line);
  };
  return { log, path };
}
