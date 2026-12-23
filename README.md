# Night Shift — autonomous overnight crew

A two-role agent crew that does a real chore while you sleep: **docs-drift +
issue triage** over a local repo. It checkpoints to disk after every unit of
work, so pulling the plug (kill -9, power loss, crash) loses nothing —
restart resumes from the cursor and finishes with a morning report.

Built for the **WeMakeDevs Night Shift hackathon** with **Tirion** and
running on **Omega** (`@future-agi/omega-core`, sdk/memory). With no keys /
package installed it runs in a zero-dependency fallback mode (disk checkpoint
is the memory), which is also how the resume test below runs.

## Crew

| Role | Job |
| --- | --- |
| `scanner` (`src/scanner.js`) | One file per cycle: broken relative Markdown links (docs drift), `TODO`/`FIXME` triage with severity |
| `reporter` (`src/reporter.js`) | Turns checkpoint findings into `reports/morning-report.md` |

Support: `src/checkpoint.js` (atomic tmp+rename state), `src/logger.js`
(timestamped `runs/<runId>.log`), `src/omega.js` (Omega/Tirion adapter with
guarded dynamic import — fallback never breaks resume).

## Run

```bash
cp .env.example .env        # fill TIRION_API_KEY / OMEGA_API_KEY when available
npm install                 # installs @future-agi/omega-core (needs registry access)
node index.js --target ./sample-repo --interval-ms 60000
```

Overnight / >=6h run: point `--target` at a real repo and keep the default
60s interval (or slower); every cycle appends a timestamped line to
`runs/<runId>.log` and saves `state/checkpoint.json`. That log is the
autonomous-run evidence. `--fresh` starts a new run instead of resuming;
`--max-cycles N` pauses after N units (restart resumes).

## Pull the plug (demo, <=3 min)

```bash
node test/pull-the-plug.mjs   # starts crew, SIGKILLs mid-run, restarts, verifies
npm test                      # scanner unit tests (node:test, no deps)
```

Demo script: start `npm run demo`, show units ticking + checkpoint cursor,
`kill -9` the process, restart, show `RESUME cursor=…`, let it finish, open
`reports/morning-report.md`. Under 3 minutes end to end.

## Quality gate

`sonar-project.properties` is ready for SonarQube Cloud; set
`sonar.organization` / `sonar.projectKey` after creating the project and run
the scanner or the GitHub Action until the quality gate passes.

## Layout

```
index.js            crew entry point (scanner loop + reporter + signals)
src/                scanner, reporter, checkpoint, logger, omega adapter
sample-repo/        demo target with intentional drift (broken links, TODO/FIXME)
test/               unit tests + pull-the-plug resume test
runs/ reports/ state/   generated at runtime (gitignored)
```

## Built with
- **Tirion** (Sonar's coding agent) — primary build tool for this project.
- **Omega** (`@future-agi/omega-core` 1.9.0) — runtime memory: every
  checkpointed unit is mirrored into Omega `FileMemoryStore` (scope
  `agent`, agentId `night-shift`) and recalled on resume. No API key
  needed for local Omega memory.
- Other AI tooling used during the hackathon is disclosed here per rules:
  an LLM coding assistant helped scaffold and wire the Omega adapter.
