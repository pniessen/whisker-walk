// =============================================================================
// WATTLE CREEK: THE PLAN. The numbers of the walkable place are australiaplan.js (written by the local Codex model; this file re-exports all of it); this file only adds what BUILDING it
// needs: the names the world files use, the yard's rails (solid, so the drawn fence is a fence) and the one list of colliders. Pure data and pure functions (no THREE, no clock, no Math.random).
// wattle.js and the stage draw from these; test/wattle.contract.test.js reads them. North is -z, east is +x, metres.
//   * The ground is flat (no ground record): the plan's "gently rolled" swell is painted (the ground's tint), never walked, so nothing can drop her and she never sinks into a rise.
//   * The water is shallow and wadeable, so the world's `waters` list stays empty (no swim, no push-out): the billabong, the rock pool and the dry creek bed are painted flat.
// Design: docs/superpowers/specs/2026-12-10-australia-design.md (section 1 and 5).
// =============================================================================

import * as R from './australiaplan.js';

export * from './australiaplan.js';
export const WATTLE_NAME = R.AUSTRALIA_NAME;
export const WATTLE_BOUNDS = R.AUSTRALIA_BOUNDS;
export const WATTLE_SPAWN = R.AUSTRALIA_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const WATTLE_POIS = R.AUSTRALIA_POIS;

const freeze = Object.freeze;
/** The rail yard's solid sides: the east side and the near end of the south side (the north and the west stay open, where the track comes in). Posts every 0.9 m, so two touch and nothing slips between. */
export const YARD_RAILS = freeze([
  freeze({ x0: R.STATION.x + R.STATION.yardW / 2, z0: R.STATION.z - R.STATION.yardD / 2, x1: R.STATION.x + R.STATION.yardW / 2, z1: R.STATION.z + R.STATION.yardD / 2 }),
  freeze({ x0: R.STATION.x + 3, z0: R.STATION.z + R.STATION.yardD / 2, x1: R.STATION.x + R.STATION.yardW / 2, z1: R.STATION.z + R.STATION.yardD / 2 }),
]);
const railPosts = () => YARD_RAILS.flatMap((r) => {
  const n = Math.ceil(Math.hypot(r.x1 - r.x0, r.z1 - r.z0) / 0.9);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: Math.round((r.x0 + ((r.x1 - r.x0) * i) / n) * 100) / 100, z: Math.round((r.z0 + ((r.z1 - r.z0) * i) / n) * 100) / 100, r: 0.5 }));
});
/** The low boulder to sit on, at the bluff's foot (the plan names its height, 1.2 m, but gives it no place or collider: slice 1 puts it south-east of the bluff, clear of the pool, the boulder ring and the paths). */
export const LOW_BOULDER = freeze({ x: R.LEANING_ROCK.x + 3, z: R.LEANING_ROCK.z + R.LEANING_ROCK.d / 2 + 3, r: 1.0 });
/** Everything solid: the plan's (the bluff's wall, the boulders, the gums, the Station's buildings and the mounds), the low boulder and the yard's rail posts. */
export const wattleColliders = () => [...R.australiaColliders(), { x: LOW_BOULDER.x, z: LOW_BOULDER.z, r: LOW_BOULDER.r }, ...railPosts()];
