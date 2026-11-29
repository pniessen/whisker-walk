// The Treehouse, beauty pass 14: where she stands decides which sound bed is loudest (pure numbers; treehouseliving.js makes the sound). The stream runs under the two bridges, so it is heard on and beside them
// (a little less up on the wood than down below); the canopy wind follows her height and the forest floor's rustle and crickets the reverse (those two stay in treehouseliving.js).
import * as P from './treehouseplan.js';

const sm = (u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };
/** how near she is to either bridge (metres, flat), the nearest of all their segments */
export function bridgeDist(x, z) {
  let best = Infinity;
  for (const l of P.BRIDGE_LINES) for (let i = 0; i + 1 < l.length; i++) {
    const a = l[i]; const b = l[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u)));
  }
  return best;
}
/** the stream bed's weight 0..1: full beside a bridge, gone 7 m away; a little softer high on the wood (hk 0 on the ground, 1 high up) */
export const streamAt = (x, z, hk = 0) => (Number.isFinite(x) && Number.isFinite(z) ? sm(1 - bridgeDist(x, z) / 7) * (1 - 0.35 * hk) : 0);
