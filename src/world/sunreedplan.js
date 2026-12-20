// =============================================================================
// SUNREED: THE PLAN, under the world's own names. The numbers are pyramidsplan.js (written by the local Codex model, checked and fixed in slice 1: see its notes); this file only gives them
// the names the generator and its tests look for (SUNREED_NAME, SUNREED_BOUNDS, SUNREED_SPAWN, SUNREED_POIS) and passes everything else through. Pure data: no THREE, no clock, no Math.random.
// =============================================================================

import { PYRAMIDS_NAME, PYRAMIDS_BOUNDS, PYRAMIDS_SPAWN, PYRAMIDS_POIS } from './pyramidsplan.js';

export * from './pyramidsplan.js';
export const SUNREED_NAME = PYRAMIDS_NAME;
export const SUNREED_BOUNDS = PYRAMIDS_BOUNDS;
export const SUNREED_SPAWN = PYRAMIDS_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const SUNREED_POIS = PYRAMIDS_POIS;
