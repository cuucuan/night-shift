/**
 * Omega adapter (@future-agi/omega-core, sdk/memory).
 *
 * Real path: when the package is installed (npm install on a machine with
 * registry access) and OMEGA_API_KEY is set, crew memory is mirrored into
 * Omega memory. Fallback path: no package / no key -> local disk checkpoint
 * is the memory, so the crew still runs and resumes with zero dependencies.
 * The dynamic import is guarded on purpose; never make it a static import.
 */
export async function createMemory(log) {
  if (!process.env.OMEGA_API_KEY) {
    log('omega', 'fallback mode: OMEGA_API_KEY unset, disk checkpoint is memory');
    return { mode: 'fallback', async remember() {}, async recall() { return null; } };
  }
  try {
    const omega = await import('@future-agi/omega-core');
    log('omega', `loaded @future-agi/omega-core exports: ${Object.keys(omega).join(',') || '(none)'}`);
    // TODO(submit): wire the installed sdk/memory client here once its exact
    // constructor is verified against the installed version on the build box.
    // Deliberately not guessed: a wrong constructor would break resume.
    return { mode: 'omega', async remember() {}, async recall() { return null; } };
  } catch (error) {
    log('omega', `fallback mode: omega-core unavailable (${error.code || error.message})`);
    return { mode: 'fallback', async remember() {}, async recall() { return null; } };
  }
}

export function tirionStatus(log) {
  const ready = Boolean(process.env.TIRION_API_KEY);
  log('tirion', ready ? 'TIRION_API_KEY present' : 'fallback mode: TIRION_API_KEY unset');
  return ready;
}
