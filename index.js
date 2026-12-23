#!/usr/bin/env node
/**
 * Night Shift crew: scanner + reporter, checkpointed to disk after every unit.
 * Kill it at any point (pull the plug); restart resumes from the cursor,
 * never rescanning a completed unit. Zero required dependencies: Omega /
 * Tirion activate via env + installed package, otherwise fallback mode.
 *
 * Usage: node index.js [--target ./sample-repo] [--interval-ms 60000]
 *                      [--max-cycles 0] [--fresh]
 */
import { freshState, loadCheckpoint, saveCheckpoint } from './src/checkpoint.js';
import { createLogger } from './src/logger.js';
import { createMemory, tirionStatus } from './src/omega.js';
import { writeMorningReport } from './src/reporter.js';
import { discoverUnits, scanUnit } from './src/scanner.js';

function parseArgs(argv) {
  const args = {
    target: process.env.NIGHT_SHIFT_TARGET || './sample-repo',
    intervalMs: Number(process.env.NIGHT_SHIFT_INTERVAL_MS || 60000),
    maxCycles: Number(process.env.NIGHT_SHIFT_MAX_CYCLES || 0),
    fresh: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--target') args.target = argv[++i];
    else if (argv[i] === '--interval-ms') args.intervalMs = Number(argv[++i]);
    else if (argv[i] === '--max-cycles') args.maxCycles = Number(argv[++i]);
    else if (argv[i] === '--fresh') args.fresh = true;
  }
  return args;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let state = args.fresh ? null : loadCheckpoint();
  const resumed = Boolean(state && state.status === 'running' && state.target === args.target);
  if (!resumed) state = freshState(args.target);
  else state.resumes += 1;

  const { log, path: logPath } = createLogger(state.runId);
  log('crew', resumed
    ? `RESUME run=${state.runId} cursor=${state.cursor}/${state.units.length} resumes=${state.resumes}`
    : `START run=${state.runId} target=${args.target} intervalMs=${args.intervalMs}`);
  log('crew', `run log: ${logPath}`);
  tirionStatus(log);
  const memory = await createMemory(log);

  if (!state.units.length) state.units = discoverUnits(args.target);
  saveCheckpoint(state);
  log('scanner', `units=${state.units.length} alreadyCompleted=${state.completed.length}`);

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      saveCheckpoint(state);
      log('crew', `${signal}: checkpoint saved at cursor=${state.cursor}, exiting`);
      process.exit(0);
    });
  }

  while (state.cursor < state.units.length) {
    const file = state.units[state.cursor];
    const findings = scanUnit(args.target, file);
    state.findings.push(...findings);
    state.completed.push(file);
    state.cursor += 1;
    state.cycles += 1;
    saveCheckpoint(state); // checkpoint BEFORE sleeping: kill-safe at any instant
    await memory.remember({ cursor: state.cursor, file, findings: findings.length });
    log('scanner', `unit ${state.cursor}/${state.units.length} ${file} findings=${findings.length}`);
    if (args.maxCycles > 0 && state.cycles >= args.maxCycles) break;
    if (state.cursor < state.units.length) await sleep(args.intervalMs);
  }

  const done = state.cursor >= state.units.length;
  state.status = done ? 'done' : 'running';
  saveCheckpoint(state);
  const report = writeMorningReport(state);
  log('reporter', `morning report: ${report}`);
  log('crew', done
    ? `DONE units=${state.completed.length} findings=${state.findings.length} resumes=${state.resumes}`
    : `PAUSED cursor=${state.cursor}/${state.units.length} (restart to resume)`);
}

main().catch((error) => {
  console.error(`${new Date().toISOString()} [crew] FATAL ${error.stack || error}`);
  process.exitCode = 1;
});
