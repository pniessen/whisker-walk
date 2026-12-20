// =============================================================================
// GEYSER BASIN: THE PLAN. The numbers of the walkable place are geyserbasinplan.js (written by the local Codex model; this file re-exports all of it under the id's names).
// kettle.js and the stage draw from these; test/kettle.contract.test.js reads them. North is -z, east is +x, metres.
// =============================================================================

import * as R from './geyserbasinplan.js';

export * from './geyserbasinplan.js';
export const KETTLE_NAME = R.GEYSERBASIN_NAME;
export const KETTLE_BOUNDS = R.GEYSERBASIN_BOUNDS;
export const KETTLE_SPAWN = R.GEYSERBASIN_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const KETTLE_POIS = R.GEYSERBASIN_POIS;
/** Everything solid, built once (the walk reads it; the flood tests read it). */
export const kettleColliders = () => R.geyserBasinColliders();
