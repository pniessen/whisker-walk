// =============================================================================
// THE GREAT WALL: THE PLAN (slice 1, the layout). The numbers of the walkable place: pure data and pure functions (no THREE, no clock, no Math.random).
// greatwall.js and the stage draw from these; test/greatwall.contract.test.js reads them. North is -z, east is +x. Design: docs/superpowers/specs/2026-12-09-great-wall-design.md.
//   * The ridge climbs from west to east (0.1 m per metre). The wall deck runs along it at z -4, 5 m wide, 4 m above the south shoulder, with a 1.3 m parapet each side.
//   * The south shoulder is the walkable hillside south of the wall (a worn path, pines, the garden court). The north side is a painted slope into fog and is never walkable.
//   * Stairs are sloping ground (a strip of 1 in 3), as in the Gorge: the Gate stair climbs north from the shoulder onto the deck; each tower is a bastion that
//     grows out of the wall's south face, a stair climbing 4 m from the deck to its beacon platform. Nothing falls, nothing leaps: an edge is a rim of 3 m or more.
// =============================================================================

import { createGround } from '../ground.js';

export const GREATWALL_NAME = 'The Great Wall';
export const GREATWALL_BOUNDS = Object.freeze({ minX: -54, maxX: 54, minZ: -10, maxZ: 24 });
export const GREATWALL_SPAWN = Object.freeze({ x: -48, z: 16 });

/** The camera's highest pitch here (about 26 degrees down, the design's D3 value, shared with Skyreach): a parapet always sits between the lens and the drop. */
export const CAMERA_PITCH_MAX = 0.45;

// ---- the ridge --------------------------------------------------------------------------------------------------------------------
export const RIDGE = Object.freeze({ x0: -52, x1: 52, slope: 0.1 });
/** The south shoulder's height at x (the hillside the cat walks on); the same at every z across it. */
export const shoulderY = (/** @type {number} */ x) => (Math.min(RIDGE.x1, Math.max(RIDGE.x0, x)) - RIDGE.x0) * RIDGE.slope;
export const DECK = Object.freeze({ z: -4, w: 5, rise: 4, parapetH: 1.3, parapetT: 0.5 });
/** The deck's walking height at x: the shoulder plus 4 m. */
export const deckY = (/** @type {number} */ x) => shoulderY(x) + DECK.rise;
export const SHOULDER = Object.freeze({ z0: 0, z1: 23 });
/** Where the cat may not stand, on every side of the walkable shapes: the ground is this much lower, so every edge is a rim, never a slope she could slide down. */
export const PIT = -3;

/** The Gate's stair: from the shoulder at the south, 12 m north up onto the deck's south side (1 in 3). */
export const GATE = Object.freeze({ x: -48, w: 3.5, zFoot: 10.5, zHead: -1.5 });
/** The three beacon towers (x of each): a 12 m stair from the deck's south side up 4 m to a 5 x 5 m platform; the beacons themselves are slice 2. */
export const TOWER_XS = Object.freeze([-22, 6, 34]);
export const TOWER = Object.freeze({ stairW: 3.5, zFoot: -1.5, zHead: 10.5, platZ0: 10.5, platZ1: 15.5, platW: 5, up: 4, parapetH: 1.3 });
/** The platform's height over tower `cx`'s deck. */
export const platformY = (/** @type {number} */ cx) => deckY(cx) + TOWER.up;
export const platformCentre = (/** @type {number} */ cx) => Object.freeze({ x: cx, z: (TOWER.platZ0 + TOWER.platZ1) / 2, y: platformY(cx) });

/** The garden court: a terrace of the shoulder beside Tower 2 (a pond, a bench, a plum tree). A look, not a fact. */
export const COURT = Object.freeze({ minX: 10, maxX: 26, minZ: 4, maxZ: 16, pond: Object.freeze({ x: 18.5, z: 10.5, r: 2.4 }), bench: Object.freeze({ x: 13, z: 5.4 }), plum: Object.freeze({ x: 24.2, z: 6.2 }) });

// ---- the ground (the walk's: strips and discs, ground.js) -----------------------------------------------------------------------------
/** The ground spec: the deck, the shoulder, the Gate stair, the three tower stairs and their platforms. Everything else is the pit (a rim, a wall). */
export function greatwallGroundSpec() {
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [
    { x0: RIDGE.x0, z0: DECK.z, x1: RIDGE.x1, z1: DECK.z, width: DECK.w, y0: deckY(RIDGE.x0), y1: deckY(RIDGE.x1) },
    { x0: RIDGE.x0, z0: (SHOULDER.z0 + SHOULDER.z1) / 2, x1: RIDGE.x1, z1: (SHOULDER.z0 + SHOULDER.z1) / 2, width: SHOULDER.z1 - SHOULDER.z0, y0: shoulderY(RIDGE.x0), y1: shoulderY(RIDGE.x1) },
    { x0: GATE.x, z0: GATE.zFoot, x1: GATE.x, z1: GATE.zHead, width: GATE.w, y0: shoulderY(GATE.x), y1: deckY(GATE.x) },
  ];
  for (const cx of TOWER_XS) {
    strips.push({ x0: cx, z0: TOWER.zFoot, x1: cx, z1: TOWER.zHead, width: TOWER.stairW, y0: deckY(cx), y1: platformY(cx) });
    strips.push({ x0: cx, z0: TOWER.platZ0, x1: cx, z1: TOWER.platZ1, width: TOWER.platW, y: platformY(cx) });
  }
  return { base: PIT, strips };
}
export function createGreatwallGround() {
  return createGround(greatwallGroundSpec());
}

// ---- the colliders (circles only, as everywhere): the continuous parapet line, the platform parapets, the posts and props ----------------
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
export const PARAPET_R = 0.4;
/** A deck parapet's centre line: DECK.z -/+ 2.25. */
export const PARAPET_Z = Object.freeze([DECK.z - 2.25, DECK.z + 2.25]);
/** The gaps in the deck's south parapet: where the Gate stair and the tower stairs join it. */
const southGaps = () => [GATE.x, ...TOWER_XS].map((x) => [x - 2.1, x + 2.1]);

/** @returns {{ x: number, z: number, r: number }[]} */
export function parapetColliders() {
  const cols = [];
  const gaps = southGaps();
  for (let x = RIDGE.x0 + 0.5; x <= RIDGE.x1 - 0.4; x += 1) {
    cols.push({ x: r2(x), z: PARAPET_Z[0], r: PARAPET_R });
    if (!gaps.some(([a, b]) => x > a && x < b)) cols.push({ x: r2(x), z: PARAPET_Z[1], r: PARAPET_R });
  }
  for (const z of [DECK.z - 1.5, DECK.z - 0.5, DECK.z + 0.5, DECK.z + 1.5]) cols.push({ x: RIDGE.x1 - 0.1, z, r: PARAPET_R }); // the east end of the deck: closed
  for (const z of [DECK.z - 1.5, DECK.z - 0.5, DECK.z + 0.5, DECK.z + 1.5]) cols.push({ x: RIDGE.x0 + 0.1, z, r: PARAPET_R }); // and the west end
  return cols;
}

/** The three open edges of a tower platform (its north edge is the stair's: open between the stair's rails). */
export function platformColliders(/** @type {number} */ cx) {
  const cols = [];
  const h = TOWER.platW / 2 - 0.25;
  for (let k = 0; k <= 4; k++) {
    const d = -h + (k * 2 * h) / 4; // five along each side, the corners included
    cols.push({ x: r2(cx + d), z: TOWER.platZ1 - 0.25, r: 0.3 }); // south
    if (Math.abs(d) > 1.9) cols.push({ x: r2(cx + d), z: TOWER.platZ0 + 0.25, r: 0.3 }); // north, either side of the stair
    cols.push({ x: r2(cx - h), z: r2(TOWER.platZ0 + 0.25 + d + h), r: 0.3 }, { x: r2(cx + h), z: r2(TOWER.platZ0 + 0.25 + d + h), r: 0.3 }); // west and east
  }
  return cols;
}

/** The Gate's two posts (the arch over the stair's foot). */
export const GATE_POSTS = Object.freeze([-2.5, 2.5].map((d) => Object.freeze({ x: GATE.x + d, z: GATE.zFoot + 0.4, r: 0.35 })));

/** The pines along the shoulder's far side (a hash of the place, no random number): never within 3 m of a stair or a tower. */
export const PINES = Object.freeze((() => {
  const out = [];
  for (let i = 0; i < 26; i++) {
    const x = -50 + i * 4 + ((i * 7) % 5) * 0.4;
    const z = 20.2 + ((i * 5) % 7) * 0.45;
    out.push(Object.freeze({ x: r2(x), z: r2(z), s: r2(0.85 + ((i * 3) % 5) * 0.1) }));
  }
  return out;
})());

/** A few shoulder pines near the wall's face, between the towers (clear of every stair). */
export const FACE_PINES = Object.freeze([[-36, 3.4], [-12, 6.5], [16, 3.2], [44, 6]].map(([x, z]) => Object.freeze({ x, z, s: 0.8 })));

/** The low blocks either side of the Gate's arch (drawn by greatwallparts.js, each a collider). */
export const GATE_WINGS = Object.freeze([-1, 1].flatMap((side) => [0, 1].map((i) => Object.freeze({ x: r2(GATE.x + side * (5.2 + i * 1.2)), z: GATE.zFoot + 0.4, h: r2(1.1 - i * 0.25) }))));

/** A stair's handrails: a collider every metre along both edges, inside the strip (the rail is drawn there), so the walking width is the strip less the rails. */
export function railColliders(/** @type {number} */ x, /** @type {number} */ zA, /** @type {number} */ zB, /** @type {number} */ w) {
  const cols = [], n = Math.floor(Math.abs(zB - zA)) - 1, dir = Math.sign(zB - zA);
  for (let k = 0; k <= n; k++) for (const s of [-1, 1]) cols.push({ x: r2(x + s * (w / 2 - 0.2)), z: r2(zA + dir * (0.5 + k)), r: 0.3 });
  return cols;
}

/** The nature corners' small colliders (greatwallcorners.js draws the things): six circles down the fallen log, one on the stump, one on each boulder. Each edge is at least 1 m from the trail's slabs. */
export const CORNER_COLLIDERS = Object.freeze([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => Object.freeze({ x: r2(-45.2 + 2.6 * t), z: r2(12 + 2 * t), r: r2(0.3 - 0.1 * t) })).concat([{ x: -43.4, z: 19.15, r: 0.3 }, { x: -34.6, z: 13.4, r: 0.5 }, { x: -33.4, z: 13, r: 0.28 }].map((c) => Object.freeze(c))));

export function greatwallColliders() {
  const cols = parapetColliders();
  for (const cx of TOWER_XS) {
    cols.push(...platformColliders(cx));
    const p = platformCentre(cx);
    cols.push({ x: p.x, z: p.z, r: 0.5 }); // the brazier
  }
  cols.push(...GATE_POSTS.map((p) => ({ ...p })), ...GATE_WINGS.map((b) => ({ x: b.x, z: b.z, r: 0.6 })), ...railColliders(GATE.x, GATE.zFoot - 0.5, GATE.zHead, GATE.w));
  for (const cx of TOWER_XS) cols.push(...railColliders(cx, TOWER.zFoot + 0.5, TOWER.zHead - 0.5, TOWER.stairW));
  cols.push({ x: COURT.pond.x, z: COURT.pond.z, r: COURT.pond.r - 0.3 });
  cols.push({ x: COURT.bench.x, z: COURT.bench.z, r: 0.55 }, { x: COURT.plum.x, z: COURT.plum.z, r: 0.4 });
  for (const p of [...PINES, ...FACE_PINES]) cols.push({ x: p.x, z: p.z, r: r2(0.3 * p.s) });
  cols.push(...CORNER_COLLIDERS.map((c) => ({ ...c })));
  return cols;
}

/** The walk's places of interest (never empty): the Gate, the beacon platforms and the court. */
export const GREATWALL_POIS = Object.freeze([[GATE.x, 12], [TOWER_XS[0], 11.6], [TOWER_XS[1], 11.6], [TOWER_XS[2], 11.6], [COURT.pond.x, COURT.pond.z + 3.4], [0, DECK.z]].map(([x, z]) => Object.freeze({ x, z })));

// ---- the look: a pale misty morning ----------------------------------------------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x86a9cc, horizon: 0xd9e3df, fogNear: 38, fogFar: 135,
  grass: 0x6f9a52, grassDry: 0x93a05a, path: 0xb9a57a, stone: 0xb7a88b, stoneLight: 0xcfc2a4, stoneDark: 0x8d8068, tile: 0x4f6f6a, roofTrim: 0xa84a3c, wood: 0x6a4a34,
  pine: 0x3f6a46, pineLight: 0x57804f, rock: 0x8a8576, water: 0x7fb3b0, plum: 0xe7a6b8, plumLeaf: 0x7a9a58,
  ridgeFar: Object.freeze([0xb4c6cf, 0xc3d0d4, 0xd0dad9]), // three far ridges, nearest first, each paler (haze)
});

/** The visible hillside's height (the drawn heightfield, not the walk's ground): the shoulder where she walks, dropping steeply into fog on the north side, rising into pine hills in the far south. */
export function terrainY(/** @type {number} */ x, /** @type {number} */ z) {
  const s = shoulderY(x);
  if (z < -8) return s - (-8 - z) * 0.85;
  if (z > SHOULDER.z1) return s + (z - SHOULDER.z1) * 0.3 + 0.35 * Math.sin(x * 0.21 + z * 0.17);
  return s;
}

/** Every far-tower cut-out on the skyline (x of each on the far ridge); they are what the relay lights, in slice 2. */
export const FAR_TOWERS = Object.freeze([-70, -40, -8, 24, 56, 88]);
/** The far ridges: z behind the wall, base height and crest wave (pure, so the cut-outs sit on the crest they stand on). */
export const FAR_RIDGES = Object.freeze([{ z: -75, y: 12, amp: 7 }, { z: -105, y: 22, amp: 9 }, { z: -140, y: 32, amp: 11 }]);
export const ridgeCrest = (/** @type {number} */ k, /** @type {number} */ x) => FAR_RIDGES[k].y + FAR_RIDGES[k].amp * (0.55 * Math.sin(x * 0.045 + k * 1.7) + 0.3 * Math.sin(x * 0.11 + k) + 0.15 * Math.sin(x * 0.23 + 2 * k));
