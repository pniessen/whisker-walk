// Tiny Town's ground: flat felt at 0, four platform decks at the stations' deckY, each reached by a gentle ramp from the path, and the plank bridge a step above the felt.
// Pure data and one createGround call (src/ground.js): every height comes from the plan (the stations' deckY, the bridge deck's rect). A ramp is never steeper than 1 in 3 (MAX_PATH_GRADE).
import { createGround } from '../ground.js';
import { STATIONS, BRIDGE } from './tinytownplan.js';

export const RAMP = Object.freeze({ len: 2.4, w: 2, bridgeY: 0.1 }); // 0.5 m up over 2.4 m: 1 in 4.8; the plank bridge stands 0.1 m above the felt (a legal step)

/** Which way each station's ramp runs out from its platform: along the path that serves it (the spine east/west, the spurs north/south). */
export const RAMP_DIRS = Object.freeze({ depot: Object.freeze({ x: 1, z: 0 }), forest: Object.freeze({ x: -1, z: 0 }), town: Object.freeze({ x: 0, z: 1 }), lakeside: Object.freeze({ x: 0, z: -1 }) });

/** The ramp of a station: from the platform's edge (deckY) out to the felt (0). */
export function rampOf(/** @type {typeof STATIONS[number]} */ s) {
  const d = /** @type {{ x: number, z: number }} */ (RAMP_DIRS[/** @type {keyof typeof RAMP_DIRS} */ (s.id)]);
  const hx = d.x ? s.w / 2 : 0, hz = d.z ? s.d / 2 : 0; // the platform's edge on that side
  return { x0: s.x + d.x * hx, z0: s.z + d.z * hz, y0: s.deckY, x1: s.x + d.x * (hx + RAMP.len), z1: s.z + d.z * (hz + RAMP.len), y1: 0, width: RAMP.w };
}

export function createTinytownGround() {
  return createGround({
    base: 0,
    strips: [
      ...STATIONS.map((s) => ({ x0: s.x - s.w / 2, z0: s.z, x1: s.x + s.w / 2, z1: s.z, width: s.d, y: s.deckY })), // the platform decks
      ...STATIONS.map(rampOf),
      { x0: (BRIDGE.minX + BRIDGE.maxX) / 2, z0: BRIDGE.minZ, x1: (BRIDGE.minX + BRIDGE.maxX) / 2, z1: BRIDGE.maxZ, width: BRIDGE.maxX - BRIDGE.minX, y: RAMP.bridgeY },
    ],
    discs: [],
    ceilings: [],
  });
}
