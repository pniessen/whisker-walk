// =============================================================================
// ANDEAN TERRACES: THE PLAN (slice 1, the layout). The numbers of the walkable place: pure data and pure functions (no THREE, no clock, no random number).
// terraces.js and the stage draw from these; test/terraces.contract.test.js reads them. North is -z, east is +x, heights are metres. Design: docs/superpowers/specs/2026-12-09-andean-terraces-design.md.
//   * Five stone terraces climb north, each 1.2 m above the last (T1 the water terrace at 0 m, T5 the high terrace at 4.8 m), each a little narrower than the one below. T3 is cut in two
//     by a narrow gap that only the plank bridge crosses.
//   * Four flights of stairs are sloping ground (a strip of 1 in 3 or less, as the Treehouse's and the Great Wall's): they zig-zag up the terraces' faces. A terrace edge is a rim of 1.2 m or
//     more (a wall in both directions, src/ground.js canStep) and a row of low-wall colliders stands half a metre inside it, so she is never near a drop. Nothing falls, nothing leaps.
//   * The ground outside the terraces is the PIT: nothing the cat can stand on. The drawn hillside and the cloud sea are the stage's (terracesparts.js).
// =============================================================================

import { createGround } from '../ground.js';

export const TERRACES_NAME = 'Andean Terraces';
export const TERRACES_BOUNDS = Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 });
export const TERRACES_SPAWN = Object.freeze({ x: 0, z: 26 });
export const PIT = -4; // the ground off every terrace: a rim of at least 4 m, never a slope she could slide down
export const RISE = 1.2; // each terrace stands this much over the one below

/** @typedef {{ id: string, name: string, y: number, x0: number, x1: number, z0: number, z1: number }} Slab */
const T = (/** @type {string} */ id, /** @type {string} */ name, /** @type {number} */ y, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1) => Object.freeze({ id, name, y, x0, x1, z0, z1 });
/** The terraces' tops (the slabs a cat walks on). T3 is two slabs, west and east of the gap. Edges: z0 the north (uphill) side, z1 the south (downhill) side. */
export const SLABS = Object.freeze([
  T('t1', 'the water terrace', 0, -30, 30, 12, 30),
  T('t2', 'the second terrace', 1.2, -26, 26, 1, 12),
  T('t3w', 'the third terrace, west', 2.4, -22, -1.5, -9, 1),
  T('t3e', 'the third terrace, east', 2.4, 1.5, 22, -9, 1),
  T('t4', 'the fourth terrace', 3.6, -18, 18, -18, -9),
  T('t5', 'the high terrace', 4.8, -14, 14, -26, -18),
]);
export const slabOf = (/** @type {string} */ id) => SLABS.find((k) => k.id === id) ?? null;
/** The terraces by number (T3 is the west slab and the east slab together). */
export const TERRACE_LEVELS = Object.freeze([0, 1.2, 2.4, 3.6, 4.8]);
export const GAP = Object.freeze({ x0: -1.5, x1: 1.5, z0: -9, z1: 1 }); // the narrow gap across T3: the pit, crossed by the bridge only

// ---- the stairs: four flights of sloping ground, each from the lower terrace up to the edge of the next (the Treehouse's rule) ----------------------------
const FLIGHT_W = 2.6; // the strip; the rails stand inside it, so the walking width is about 0.9 m
const FLIGHT_LEN = 4.5; // a rise of 1.2 over 4.5 m is a grade of 0.27, under 1 in 3
const F = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ zFoot, /** @type {number} */ zHead, /** @type {number} */ y0) => Object.freeze({ id, x0: x, z0: zFoot, y0, x1: x, z1: zHead, y1: y0 + RISE, w: FLIGHT_W });
export const STAIRS = Object.freeze([
  F('f1', -16, 12 + FLIGHT_LEN, 12, 0), // T1 to T2, west
  F('f2', -12, 1 + FLIGHT_LEN, 1, 1.2), // T2 to T3 (the west half)
  F('f3', 12, -9 + FLIGHT_LEN, -9, 2.4), // T3 (the east half, over the bridge) to T4
  F('f4', -8, -18 + FLIGHT_LEN, -18, 3.6), // T4 to T5
]);
export const stairOf = (/** @type {string} */ id) => STAIRS.find((k) => k.id === id) ?? null;
export const STAIR_GRADE_MAX = 1 / 3; // ground.js MAX_PATH_GRADE (copied: this file reads no player code)
export const stairGrade = (/** @type {{ x0: number, z0: number, y0: number, x1: number, z1: number, y1: number }} */ k) => Math.abs(k.y1 - k.y0) / Math.hypot(k.x1 - k.x0, k.z1 - k.z0);

// ---- the bridge: a raised strip over the gap, level with T3, with a rail each side -------------------------------------------------------------------------
export const BRIDGE = Object.freeze({ x0: -3.5, x1: 3.5, z: -4, w: 2.2, y: 2.4, railZ: 1.0 });

// ---- the pool: a shallow, drawn disc on the water terrace (walkable; llamas drink here in slice 2) -------------------------------------------------------
export const POOL = Object.freeze({ x: -14, z: 21, r: 3.4 });

// ---- the ground: strips for every slab, the stairs and the bridge; the rest is the pit -----------------------------------------------------------------------
export function terracesGroundSpec() {
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = SLABS.map((k) => ({ x0: k.x0, z0: (k.z0 + k.z1) / 2, x1: k.x1, z1: (k.z0 + k.z1) / 2, width: k.z1 - k.z0, y: k.y }));
  for (const k of STAIRS) strips.push({ x0: k.x0, z0: k.z0, x1: k.x1, z1: k.z1, width: k.w, y0: k.y0, y1: k.y1 });
  strips.push({ x0: BRIDGE.x0, z0: BRIDGE.z, x1: BRIDGE.x1, z1: BRIDGE.z, width: BRIDGE.w, y: BRIDGE.y });
  return { base: PIT, strips };
}
export function createTerracesGround() {
  return createGround(terracesGroundSpec());
}

// ---- the colliders (circles only, as everywhere) -------------------------------------------------------------------------------------------------------------
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
export const COPING_R = 0.45; // the low wall along every open edge: its circles overlap, so it is a continuous line
export const COPING_INSET = 0.5; // its centre line, in from the terrace's edge
const COPING_STEP = 0.9;
/** The ground height the plan's strips give at (x, z), without building the ground (the max over every strip that holds it, else the pit). */
function heightAt(/** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */ strips, /** @type {number} */ x, /** @type {number} */ z) {
  let y = PIT;
  for (const s of strips) {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len2 = dx * dx + dz * dz;
    const t = len2 > 0 ? ((x - s.x0) * dx + (z - s.z0) * dz) / len2 : 0;
    if (t < 0 || t > 1) continue;
    const ex = x - (s.x0 + t * dx), ez = z - (s.z0 + t * dz);
    if (ex * ex + ez * ez > (s.width / 2) * (s.width / 2)) continue;
    const y0 = s.y0 ?? s.y ?? 0;
    y = Math.max(y, y0 + t * ((s.y1 ?? y0) - y0));
  }
  return y;
}
/** The low wall: along each slab's edge, wherever the ground just outside is more than half a metre lower (so not where a flight, the bridge or the next terrace joins). */
export function copingColliders() {
  const strips = terracesGroundSpec().strips;
  /** @type {{ x: number, z: number, r: number }[]} */
  const cols = [];
  const seen = new Set();
  const add = (/** @type {Slab} */ k, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ nz) => {
    const px = x + nx * (COPING_INSET + 0.6), pz = z + nz * (COPING_INSET + 0.6);
    const out = heightAt(strips, px, pz);
    // a drop just outside; or a higher terrace there whose corner leaves a drop a step along the edge (the notch beside a narrower terrace), so no one stands by a corner's drop
    if (out > k.y - 0.5 && !(out > k.y + 0.5 && [-0.9, 0.9].some((t) => heightAt(strips, px + Math.abs(nz) * t, pz + Math.abs(nx) * t) < k.y - 0.5))) return;
    const key = `${r2(x)},${r2(z)}`;
    if (seen.has(key)) return;
    seen.add(key);
    cols.push({ x: r2(x), z: r2(z), r: COPING_R });
  };
  for (const k of SLABS) {
    const nA = Math.ceil((k.x1 - k.x0 - 2 * COPING_INSET) / COPING_STEP), nB = Math.ceil((k.z1 - k.z0 - 2 * COPING_INSET) / COPING_STEP);
    for (let i = 0; i <= nA; i++) {
      const x = k.x0 + COPING_INSET + (i * (k.x1 - k.x0 - 2 * COPING_INSET)) / nA;
      add(k, x, k.z1 - COPING_INSET, 0, 1); // the south edge
      add(k, x, k.z0 + COPING_INSET, 0, -1); // the north edge
    }
    for (let j = 0; j <= nB; j++) {
      const z = k.z0 + COPING_INSET + (j * (k.z1 - k.z0 - 2 * COPING_INSET)) / nB;
      add(k, k.x0 + COPING_INSET, z, -1, 0); // the west edge
      add(k, k.x1 - COPING_INSET, z, 1, 0); // the east edge
    }
  }
  return cols;
}

/** A flight's rails: a collider every metre inside both edges of the strip, from a little above its foot to a little before its head (the rail is drawn there). */
export function railColliders(/** @type {{ x0: number, z0: number, z1: number, w: number }} */ k) {
  const cols = [], dir = Math.sign(k.z1 - k.z0), n = Math.floor(Math.abs(k.z1 - k.z0));
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) cols.push({ x: r2(k.x0 + s * (k.w / 2 - 0.2)), z: r2(k.z0 + dir * (0.5 + i)), r: 0.3 });
  return cols;
}
/** The bridge's two rails: a post collider each metre along both sides, inside the strip. */
export function bridgeColliders() {
  const cols = [];
  for (let x = BRIDGE.x0 + 0.5; x <= BRIDGE.x1 - 0.4; x += 1) for (const s of [-1, 1]) cols.push({ x: r2(x), z: r2(BRIDGE.z + s * BRIDGE.railZ), r: 0.2 });
  return cols;
}

/** The store hut on T2, a standing stone on T3's west half and a ring of stones for the pen on T4 (open to the south): solid, drawn by the stage. */
export const STORE = Object.freeze({ x: 19, z: 6, r: 2.0, h: 2.4 });
export const STANDING_STONE = Object.freeze({ x: -17, z: -4, r: 0.55, h: 2.2 });
export const PEN = Object.freeze({ x: 8, z: -13.5, r: 3.2, stones: 22, gap: Math.PI / 2 }); // stones on a ring; the gap faces south (+z), where the pen's gate is
export const penStones = () => Array.from({ length: PEN.stones }, (_, i) => {
  const a = Math.PI / 2 + PEN.gap / 2 + (i * (2 * Math.PI - PEN.gap)) / (PEN.stones - 1); // from the gap's west side all the way round to its east side
  return Object.freeze({ x: r2(PEN.x + Math.cos(a) * PEN.r), z: r2(PEN.z + Math.sin(a) * PEN.r), r: 0.4 });
});
/** The groves (terracesbigplants.js draws them): three little stands of queñua and eucalyptus in the soil 2 to 4 m behind a wall, each trunk a collider. */
export const GROVES = Object.freeze([
  ['quenua', 't2', 6.8, 8.6, 1.0], ['gum', 't2', 8.8, 9.3, 1.0], ['quenua', 't2', 9.6, 7.9, 0.78], ['gum', 't2', 5.2, 7.3, 0.72],
  ['gum', 't2', -6.4, 8.9, 1.0], ['quenua', 't2', -4.4, 9.3, 0.86], ['gum', 't2', -7.9, 7.4, 0.76],
  ['quenua', 't5', -9.2, -23.4, 1.0], ['gum', 't5', -6.8, -23.1, 0.92], ['gum', 't5', -11.2, -22.9, 0.7],
].map(([kind, slab, x, z, scale]) => Object.freeze({ kind: /** @type {'quenua' | 'gum'} */ (kind), slab: String(slab), x: Number(x), z: Number(z), scale: Number(scale) })));
export const TREE_R = 0.3;
export function terracesColliders() {
  const cols = [...copingColliders(), ...bridgeColliders(), ...GROVES.map((g) => ({ x: g.x, z: g.z, r: TREE_R }))];
  for (const k of STAIRS) cols.push(...railColliders(k));
  cols.push({ x: STORE.x, z: STORE.z, r: STORE.r }, { x: STANDING_STONE.x, z: STANDING_STONE.z, r: STANDING_STONE.r });
  cols.push(...penStones());
  return cols;
}

// ---- the perches: the plan's hop proof (every hop gains at most HOP_MAX and reaches at most HOP_SPAN, under the baseline's 1.6 and 2.6) ---------------------------------
export const HOP_MAX = 1.4;
export const HOP_SPAN = 2.4;
/** @type {(id: string, x: number, z: number, y: number) => Readonly<{ id: string, x: number, z: number, y: number, kind: string }>} */
const P = (id, x, z, y) => Object.freeze({ id, x, z, y, kind: 'stone' });
/** The two ends of every hop up the stack (a perch on a terrace's edge, the next one 1.8 m from it on the terrace above); within a terrace, and over the bridge, she walks. None on T1 (the ground is the first step). */
export const TERRACES_PERCHES = Object.freeze([
  P('t2s', 0, 11.1, 1.2), P('t2n', -7, 1.9, 1.2), // T1 to T2 from the ground; T2's north perch sits under the next hop
  P('t3s', -7, 0.1, 2.4), P('t3e-n', 16, -8.1, 2.4), // T3's west half (walked to the east half over the bridge)
  P('t4s', 16, -9.9, 3.6), P('t4n', -3, -17.1, 3.6),
  P('t5s', -3, -18.9, 4.8),
]);

// ---- places of interest (never empty; each clear of every collider) ---------------------------------------------------------------------------------------------------
export const TERRACES_POIS = Object.freeze([[0, 24], [-8, 21], [0, 6], [-12, -3], [0, -13], [0, -22]].map(([x, z]) => Object.freeze({ x, z })));
/** The places the later slices will use, by name (the maize store, the sun-stone, the llama pen, the high terrace's ledge). */
export const ANCHORS = Object.freeze({
  spawn: TERRACES_SPAWN,
  pool: Object.freeze({ x: POOL.x, z: POOL.z, y: 0 }),
  store: Object.freeze({ x: STORE.x - 3, z: STORE.z, y: 1.2 }),
  sunStone: Object.freeze({ x: STANDING_STONE.x + 2, z: STANDING_STONE.z, y: 2.4 }),
  pen: Object.freeze({ x: PEN.x, z: PEN.z, y: 3.6 }),
  ledge: Object.freeze({ x: 11, z: -22, y: 4.8 }),
});

// ---- the look: cool, thin mountain light over warm stone, ochre grass and a glacier-blue sky ---------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x6fa6d6, horizon: 0xdbe9ef, fogNear: 34, fogFar: 120,
  stone: 0xb9a583, stoneLight: 0xd3c5a3, stoneDark: 0x8f7e66, grass: 0xb4a458, grassDry: 0xc6b266, ichu: 0xcdb765, wood: 0x6a4a34, thatch: 0xc9a85c, water: 0x86c6d0,
  sunColor: 0xf3f6ff, sunIntensity: 1.25, hemiSky: 0xbcd6f2, hemiIntensity: 0.75, envScale: 0.6,
  ridge: Object.freeze([0xa9bfd0, 0xbccbd6, 0xcfd9df]), // three far ridges, nearest first, each paler (haze)
  cloud: 0xf4f8fb,
});

// ---- the mist: two layers of soft points drifting across the steps (terracesmist.js). The low layer rides at her terrace's level (a hand below it, swelling), the thin one a few metres above it. ---------
export const MIST = Object.freeze({
  drift: 0.3, // metres a second, sideways (the high layer a little slower)
  low: Object.freeze({ below: 0.3, count: 56, size: 6.5, opacity: 0.5 }), // y = the cat's terrace less `below`, with a gentle swell (so it lies over the steps below her and dips into her own)
  high: Object.freeze({ above: 3.6, count: 16, size: 8.0, opacity: 0.22 }),
});

// ---- the far ridges (flat cut-outs in fog) ----------------------------------------------------------------------------------------------------------------------------
export const FAR_RIDGES = Object.freeze([{ z: -62, y: 10, amp: 6 }, { z: -92, y: 18, amp: 8 }, { z: -128, y: 28, amp: 10 }]);
export const ridgeCrest = (/** @type {number} */ k, /** @type {number} */ x) => FAR_RIDGES[k].y + FAR_RIDGES[k].amp * (0.55 * Math.sin(x * 0.05 + k * 1.7) + 0.3 * Math.sin(x * 0.12 + k) + 0.15 * Math.sin(x * 0.27 + 2 * k));
