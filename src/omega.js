/**
 * Omega adapter (@future-agi/omega-core 1.9.0).
 *
 * Real path: FileMemoryStore from omega-core (local, no API key needed)
 * mirrors every checkpointed unit into Omega memory under scope "agent".
 * Fallback path: package not installed -> disk checkpoint is the memory,
 * so the crew still runs and resumes with zero dependencies.
 * The dynamic import is guarded on purpose; never make it a static import.
 */
export async function createMemory(log) {
  try {
    const { FileMemoryStore } = await import('@future-agi/omega-core');
    const store = new FileMemoryStore(
      new URL('../state/omega-memory.json', import.meta.url).pathname,
    );
    const hits = await store.search({
      text: 'night-shift unit',
      scopes: ['agent'],
      agentId: 'night-shift',
      limit: 5,
    });
    log('omega', `FileMemoryStore active (omega-core), recall hits=${hits.length}`);
    return {
      mode: 'omega',
      async remember(entry) {
        await store.put({
          scope: 'agent',
          agentId: 'night-shift',
          content: `night-shift unit cursor=${entry.cursor} file=${entry.file} findings=${entry.findings}`,
          tags: ['night-shift'],
          importance: 0.6,
        });
      },
      async recall(text) {
        const found = await store.search({
          text,
          scopes: ['agent'],
          agentId: 'night-shift',
          limit: 5,
        });
        return found.map((hit) => hit.record.content);
      },
    };
  } catch (error) {
    log('omega', `fallback mode: omega-core unavailable (${error.code || error.message})`);
    return { mode: 'fallback', async remember() {}, async recall() { return null; } };
  }
}

export function tirionStatus(log) {
  // Tirion is the build-time coding agent (BYO model, no Tirion API key);
  // the crew itself runs on Omega. See README "Built with".
  log('tirion', 'build agent: Tirion (see README), runtime: Omega');
  return true;
}
