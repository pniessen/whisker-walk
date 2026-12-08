// The places under a roof (Old House step 1, ruling H7): the den and the Old
// House. Indoors there is no weather, no secrets, no strays or legend and no
// sky birds (game/walk.js), and the sound is the den's fire, never birdsong or
// crickets (audio.js). The den's own rules (its zoom cap, its shop, its placed
// furniture, and no daily goals or corner map) stay keyed on 'den' alone: the
// house has goals and a map (Old House step 2, D11, D12).
// Imports only the family flag (which imports nothing), so it sits in start-up at no cost.
import { IS_FAMILY } from './familyflag.js';
export const INDOOR_AREAS = Object.freeze(['den', 'house', 'upstairs', 'playroom', ...(IS_FAMILY ? ['family'] : [])]); // (the den's Upstairs: its landing and its Playroom, src/world/upstairs.js) // the family build's own house is the Old House's kind

/** @param {string} id */
export function isIndoor(id) {
  return INDOOR_AREAS.includes(id);
}
