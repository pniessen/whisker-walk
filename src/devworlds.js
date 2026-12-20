// Dev-switch worlds: a world that is built but not on the map yet is reached with ?<id>=1 in the address (a solo walk there, never in a room; walk.js beginWalkFromHomebase).
// Every world in the registry (src/world/registry/<id>.js, one file each: scripts/newworld.mjs writes it) is one, so a new world edits no line here.
// Read at call time, never at import. Tiny on purpose: it is in the start-up download.
import { REGISTRY_IDS } from './world/areas.js';

/** The ids of every dev-switch world (the tests that list the places read them here). */
export const DEV_WORLD_IDS = [...REGISTRY_IDS];
/** The id of the dev-switch world the address names, or null. */
export function devWorldShortcut() {
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '');
    return DEV_WORLD_IDS.find((id) => q.get(id) === '1') ?? null;
  } catch {
    return null;
  }
}
