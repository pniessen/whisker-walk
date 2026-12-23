// TUMBLEFORD: THE GROUND. The plain's sand with a slow mottle, the cactus garden's rocky earth, the lookout's pale rise and the arroyo's grey gravel bed (tinted into the ground's own vertex colours,
// so no extra draw), and the trails: Main Street's dust, the boardwalk's planks, the trails' packed sand and the arroyo's gravel, each one soft-edged ribbon mesh (pathribbon.js).
// The walk's ground is flat (the flat-trace physics), so the 0.6 m arroyo and the 0.8 m rise are painted, never dug or heaped; she can never drop into either.
import * as P from './tumblefordplan.js';
import { addTrails } from './pathribbon.js';
import { path } from './builder.js';
import { smoothstep, lerp3, lin } from './dressing.js';

const SAND = lin(P.LOOK.sand);
const rel = (/** @type {number} */ hex) => lin(hex).map((v, i) => v / SAND[i]); // what the sand is multiplied by to read as `hex`
const ROCK = rel(P.LOOK.rock), GRAVEL = rel(0x9c8d70), RISE = [1.07, 1.05, 1.0];
const _g = [1, 1, 1];
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
const arroyoBed = P.PATHS.find((g) => g.role === 'arroyo');

/** The ground's tint at (x, z). */
export function tumblefordGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.19 - x * 0.09) + 0.04 * Math.sin(x * 0.8 + z * 0.6);
  let c = [m, m * 0.99, m * 0.95];
  const rock = 1 - smoothstep(0, 3, rectGap(P.CACTUS_GARDEN, x, z));
  if (rock > 0) c = lerp3(c, [m * ROCK[0], m * ROCK[1], m * ROCK[2]], rock * 0.8);
  const rise = 1 - smoothstep(P.LOOKOUT.rise * 4, 9, Math.hypot(x - P.LOOKOUT.x, z - P.LOOKOUT.z));
  if (rise > 0) c = lerp3(c, [m * RISE[0], m * RISE[1], m * RISE[2]], rise * 0.7);
  if (arroyoBed) {
    const bz = arroyoBed.segs[0][1], gravel = 1 - smoothstep(P.ARROYO.width / 2, P.ARROYO.width / 2 + 1.2, Math.abs(z - bz));
    if (gravel > 0) c = lerp3(c, [m * GRAVEL[0], m * GRAVEL[1], m * GRAVEL[2]], gravel * 0.85);
  }
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** The trails, one ribbon mesh per kind: street dust, boardwalk planks, packed-sand trails, arroyo gravel. They run past the box's edge so no end shows. */
export function drawTrails(/** @type {import('three').Scene} */ scene) {
  const edge = P.TUMBLEFORD_BOUNDS.maxZ, rows = /** @type {[string, string, number][]} */ ([['boards', 'wood', 0xa68558]]); // the look pass paints the street, trails and arroyo into the ground itself (tumblefordpaint.js, no seam): only the planks stay a ribbon
  for (const g of P.PATHS) if (g.role !== 'boards') for (const s of g.segs) scene.add(path(...(/** @type {[number, number, number, number]} */ (s)), g.w, { footprint: true })); // the painted ones keep their hidden footprints (what the walk and the gate rules read as a path)
  for (const [role, surface, color] of rows) addTrails(scene, P.PATHS.filter((g) => g.role === role).map((g) => ({ w: g.w, segs: g.segs })), { surface, color }, `tumbleford-${role}`, { edge, extend: role === 'street' || role === 'arroyo' ? 14 : 0 });
}
