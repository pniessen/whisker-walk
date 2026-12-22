// ARCHES beauty pass: NATURE CORNERS, where they are. Pure data and pure functions (no THREE, no clock, no random call). Three small natural scenes close beside the walked paths, each one big thing with a
// few small ones, all things the Colorado Plateau really has: a silvered juniper log that fell and weathered (orange and grey-green lichen on its sunny side, a broken limb, juniper berries and a pinyon
// cone lying by it), a low dead juniper whose two forks hold a raven's stick nest with three eggs (ravens do nest in junipers and on ledges), and a woodrat's midden: a heap of sticks, cones and packed
// amber debris against the foot of the first fin (the rats really stack them in the lee of a rock). Dry bunchgrass roots at the foot of each, where seed collects. No new collider: the log and the nest stump
// are low and soft (a paw steps over them) and the midden leans on the fin, whose circles are solid already. Nothing sacred, no words, no animal drawn.
import * as P from './archesplan.js';

/** @typedef {{ id: 'log' | 'nest' | 'midden', x: number, z: number, yaw: number, scale?: number }} Corner */
/** @typedef {{ id: Corner['id'], x: number, z: number, scale: number, yaw: number }} Tuft */

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** The corners. The log lies in the wedge between the landing's two paths, the nest stump a little further up the same wedge (both in the arrival view, phone included), the midden against the first fin's west foot. */
export const CORNERS = /** @type {readonly Corner[]} */ (freeze([
  freeze({ id: 'log', x: -35.2, z: 19.4, yaw: -0.45 }),
  freeze({ id: 'nest', x: -33.0, z: 16.8, yaw: 0.9, scale: 1.4 }),
  freeze({ id: 'midden', x: 3.85, z: -2.4, yaw: Math.PI, scale: 1.5 }),
]));

/** How far each corner reaches from its middle (metres): the log half its length, the stump its forks, the midden half its heap. */
export const CORNER_REACH = freeze({ log: 1.8, nest: 1.0, midden: 1.4 });

/** The dry bunchgrass at each corner's foot: [corner id, dx, dz] in the corner's own frame (x along its axis). Scale 1 always (the kit's natural size). */
const TUFTS = /** @type {[Corner['id'], number, number][]} */ ([
  ['log', -1.5, 0.7], ['log', 1.7, -0.5],
  ['nest', 0.6, 0.25],
  ['midden', -0.2, -0.95], ['midden', 0.1, -1.1],
]);

/** The tufts' places, in the world. Same every time. */
export function cornerTufts() {
  return TUFTS.map(([id, dx, dz], i) => {
    const c = /** @type {Corner} */ (CORNERS.find((k) => k.id === id)), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    return /** @type {Tuft} */ (freeze({ id, x: round2(c.x + cs * dx + sn * dz), z: round2(c.z - sn * dx + cs * dz), scale: 1, yaw: round2(((i * 2.399) % 6.283)) }));
  });
}

/** LOW keeps the log, the big corner; LITE none; HIGH all three. */
export function cornersForTier(/** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return [...CORNERS];
  return CORNERS.filter((c) => c.id === 'log');
}

/** Whether a corner's footprint is clear of everything the plan walks or builds (used by the tests and nothing else). */
export function cornerClear(/** @type {Corner} */ c) {
  const reach = CORNER_REACH[c.id];
  if (c.id !== 'midden' && P.pathGap(c.x, c.z) < reach + 0.3) return false;
  if (c.id === 'midden' && P.pathGap(c.x, c.z) < 1.5) return false;
  for (const p of P.ARCHES_POIS) if (Math.hypot(c.x - p.x, c.z - p.z) < reach + 1.5) return false;
  if (Math.hypot(c.x - P.ARCHES_SPAWN.x, c.z - P.ARCHES_SPAWN.z) < 4) return false;
  for (const g of P.CRUST_GARDENS) if (Math.hypot(c.x - g.x, c.z - g.z) < g.r + 1.5 + reach) return false;
  for (const d of P.potholes()) if (Math.hypot(c.x - d.x, c.z - d.z) < d.across / 2 + reach) return false;
  return true;
}

/** The small solid circles (HQ, round two): the log (three along its length, local x -0.9, 0.3, 1.5) and the dead juniper's stump, so a child cannot walk through them. The midden leans on a fin that is solid already. */
export function cornerColliders() {
  const out = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  for (const c of CORNERS) {
    if (c.id === 'midden') continue;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    for (const d of c.id === 'log' ? [-0.9, 0.3, 1.5] : [0]) out.push({ x: round2(c.x + cs * d), z: round2(c.z - sn * d), r: c.id === 'log' ? 0.3 : 0.35 });
  }
  return out;
}
