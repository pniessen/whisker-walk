// =============================================================================
// GEYSER BASIN: THE PLAN (slice 1: the place). A warm, pale-gold plain of steaming ground (96 x 84 m) crossed by a
// wooden boardwalk that is the only path: Boardwalk A, the west loop (2.2 m wide, about 152 m, rails on the outside of every turn),
// and Boardwalk B, the east spur (about 44 m — the spec says "about 60 m"; the bounds and the deck's fixed place
// cap it shorter; flagged in the result) to the east hot pools and the viewing deck. Beside the boards: six little
// vents (1.5 m cones; three have paw plates on the boardwalk next to them), five colour-ringed hot pools (the
// rainbow pool 14 x 10 m near the start, rail all round except the warm shelf's one gap), a 6 x 4 m patch of mud
// pots seen over a rail, and the big geyser (cone 14 x 10 m) north-east in its own 18 m fenced ring, with the
// viewing deck (16 x 8 m) facing it. The ground outside the rails is a no-walk fence band (data, EDGES), never a
// drop. Pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams).
// North is -z, east is +x, metres. The spec's coordinates are measured from the north-west corner, so this file
// maps them with x = specX - 48 and z = specZ - 42. No real place, street, person or building is named; the spec's
// working name was "Kettle Basin" — the queue's name, "Geyser Basin", is used here. The life, the story and the
// jobs are later slices (docs/superpowers/specs/2026-12-10-geyser-basin-design.md sections 5 and 6).
//
//   N: the big geyser's fenced ring (r 9) around the cone (28, -12); the viewing deck (20..36, -30..-22) faces it
//        THE VIEWING DECK: benches, rail; SPAWN-side boardwalk B arrives at its west edge
//   ~ the east spur B runs from the loop's north-east corner past the hot pools: gold (0, -16), green (13, -18),
//     blue (2, -28), rust (28, -36) — each ringed by a rail ~
//   THE MUD POTS (-26, -18), 6 x 4 m, four bubbling pots, seen over the rail from the loop's north side
//   ================= BOARDWALK A, the west loop (x -44..-8, z -10..30; rails on the outside) =================
//   THE RAINBOW POOL (-26, 18), 14 x 10 m inside the loop: rail all round except one gap; the warm shelf
//   (4 x 2 m, paw-deep 0.08 m) at (-20.5, 18), reached by a short boardwalk spur from the loop's east side
//   THE RANGER HUT (-44..-36, 35.2..41.2) south-west and the map sign beside it; the three paw plates on the loop's
//   north side at (-34, -10), (-24, -10), (-14, -10); three more vents along the loop's west side
//   SPAWN (-38, 30) on the boardwalk in front of the hut's door: the first sight is the loop and the steam
// =============================================================================

import { mulberry32 } from '../rng.js';

export const GEYSERBASIN_NAME = 'Geyser Basin'; // a working name: no real place, person, vent, pool or building is named anywhere a child sees
export const GEYSERBASIN_BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 }); // the ground 96 x 84 m, as the spec's layout section says
export const GEYSERBASIN_SPAWN = Object.freeze({ x: -38, z: 30 }); // on Boardwalk A in front of the ranger hut's door, 1 m inside its edge, looking north up the loop

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground and the edges -------------------------------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ heightfield: true, pale: true, gold: true, rust: true, rise: 0 }); // one gently rolled heightfield: pale crust, gold and rust patches, as the spec's section 4 says
export const EDGES = freeze({ north: 'fence-band', east: 'fence-band', west: 'fence-band', south: 'fence-band', drop: false }); // the ground outside the rails is a no-walk fence band (a plain rail wall), never a drop: no holes, no pockets, nothing to fall into. The band is drawn data here, not a collider list; the colliders are the structures below

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const RANGER_HUT = freeze({ x: -40, z: 38.2, w: 8, d: 6, door: 'north' }); // the ranger hut 8 x 6 m south-west (the spec has it at z 32..38; moved 3.2 m south: the follow camera starts 4.4 m behind the spawn at 2.9 m high, which put it inside the hut and the first picture was the roof): the spawn court and the return arch are beside it (the arch is a later slice)
export const MAP_SIGN = freeze({ x: -34.5, z: 34.6 }); // the map sign beside the hut's east side: it draws the vents' beats and the big one's (slice 2); positions only, so no collider
export const VENTS = freeze( // six small vents: 1.5 m cones along the boardwalk; three have a paw plate on the boardwalk next to them
  /** @type {{ x: number, z: number, plate: boolean }[]} */ ([
    { x: -34, z: -13.5, plate: true },
    { x: -24, z: -13.5, plate: true },
    { x: -14, z: -13.5, plate: true },
    { x: -46.5, z: 14, plate: false },
    { x: -46.5, z: 4, plate: false },
    { x: -46.5, z: -6, plate: false },
  ].map((v) => freeze(v))));
export const PLATES = freeze( // the three paw plates on the boardwalk, next to their vents: she stands on one for one puff (slice 2)
  /** @type {[number, number][]} */ ([[-34, -10], [-24, -10], [-14, -10]]));
export const POOLS = freeze( // five hot pools, 5 to 14 m wide: the rainbow pool near the start, the others east along spur B; `keep` is the radius scatters stay outside (the ring plus 1 m)
  /** @type {{ x: number, z: number, r: number, keep: number, colour: string, w?: number, d?: number }[]} */ ([
    { x: -26, z: 18, r: 0, keep: 7.6, colour: 'rainbow', w: 14, d: 10 },
    { x: 0, z: -16, r: 3, keep: 4.15, colour: 'gold' },
    { x: 13, z: -18, r: 2.5, keep: 3.65, colour: 'green' },
    { x: 2, z: -28, r: 3, keep: 4.15, colour: 'blue' },
    { x: 28, z: -36, r: 3.5, keep: 4.65, colour: 'rust' },
  ].map((p) => freeze(p))));
export const MUD_POTS = freeze({ x: -26, z: -18, w: 6, d: 4, pots: /** @type {[number, number][]} */ ([[-27.6, -19], [-24.4, -19], [-27.6, -17], [-24.4, -17]]) }); // the 6 x 4 m mud patch north, four bubbling pots, seen over a rail from the loop
export const GEYSER = freeze({ x: 28, z: -12, w: 14, d: 10, fenceR: 9 }); // the big geyser: cone 14 x 10 m north-east (spec 76, 30) in its own fenced ring of 18 m across
export const BENCHES = freeze([{ x: 24, z: -28.9 }, { x: 32, z: -28.9 }].map((b) => freeze(b))); // the deck's two benches, 2.4 m long, along its north side facing the geyser (the plan left them to the builder: drawn data, never block; they are low solid things the cat could stand in, so each is held by three small circles)
export const DECK = freeze({ x0: 20, z0: -30, x1: 36, z1: -22, benches: 2, rail: true }); // the viewing deck 16 x 8 m north-east (spec 68..84, 12..20): a raised wooden stage facing the geyser; the benches are drawn data (low, never block), the rail is a collider
export const SHELF = freeze({ x: -20.5, z: 18, w: 4, d: 2, depth: 0.08, on: 'rainbow' }); // the warm shelf: paw-deep (0.08 m) flat ledge on the rainbow pool, reached by a boardwalk spur; optional, off the loop

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.2, [ // Boardwalk A, the west loop: about 152 m of 2.2 m boards, rails on the outside of every turn, the only walkable network
    [-44, 30, -8, 30], // the south run, from the hut's court east to the loop's south-east corner
    [-8, 30, -8, -10], // the east run, north to the north-east corner (the deck's spur leaves here)
    [-8, -10, -44, -10], // the north run, west to the north-west corner
    [-44, -10, -44, 30], // the west run, south back to the spawn run: the loop closes
  ]),
  group(2.2, [ // Boardwalk B, the east spur: the loop's north-east corner, past the hot pools, to the deck (about 44 m; the spec says "about 60 m" — the bounds cap it shorter, flagged in the result)
    [-8, -10, 17.5, -10], // east from the corner, along the pools' south side (it stops at x 17.5, not 20: the geyser's fence ring crosses x 20, so a board there had posts across it)
    [17.5, -10, 17.5, -26], // north, west of the geyser's ring (its nearest post is at x 19)
    [17.5, -26, 20, -26], // east onto the deck's west edge
  ]),
  group(2, [[-8, 18, -21.5, 18]]), // the warm shelf's spur: off the loop's east side, west across the whole shelf (the paw-deep ledge at (-20.5, 18) is on this path, so the cat can stand on it; off the loop, optional; the spec gives no width for it, 2 m is my choice)
  group(2.2, [[-38, 30, -38, 35]]), // the hut's doorstep court: a short landing from the spawn run to the door (the hut's own ground; the boardwalk itself stays unbroken)
]);

/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

/** Is (x, z) in water? The pools are footprints; a point on a path (a board, a bridge) is dry ground and never "in water". The warm shelf is paw-deep water on a path, so it is never in water either. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false;
  const R = POOLS[0]; // the rainbow pool: an ellipse 14 x 10 m (its long axis east-west)
  const rx = (R.w ?? 0) / 2 + 1, rz = (R.d ?? 0) / 2 + 1;
  if (((x - R.x) / rx) ** 2 + ((z - R.z) / rz) ** 2 <= 1) return true;
  for (const p of POOLS.slice(1)) if (Math.hypot(x - p.x, z - p.z) <= p.r) return true;
  return false;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('hut', -40, 36.2, 8, 'The Ranger Hut and Map Sign'),
  Z('spawn', -38, 30, 5, 'The Spawn Court'),
  Z('loop', -26, 10, 20, 'Boardwalk A, the West Loop'),
  Z('rainbow', -26, 18, 10, 'The Rainbow Pool'),
  Z('shelf', -20.5, 18, 4, 'The Warm Shelf'),
  Z('vents', -24, -12, 12, 'The Six Vents'),
  Z('mud', -26, -18, 6, 'The Mud Pots'),
  Z('spurB', 6, -12, 14, 'Boardwalk B, the East Spur'),
  Z('pools', 11, -24, 14, 'The East Hot Pools'),
  Z('deck', 28, -26, 10, 'The Viewing Deck'),
  Z('geyser', 28, -12, 10, 'The Big Geyser'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the rails: posts along the boardwalks' outer edges, the pools' rings and the geyser's fence --------------------------------------------------------------------------------------------
/** Rail posts are { x, z, r: 0.2 } circles at most 0.9 m apart along their line (the self-check allows 1 m for r 0.2). The deliberate openings (named in results/T18.md): the hut's court gap in the loop's south outer rail, the shelf spur's gap in the loop's east inner rail, the spur B foot and the deck's west side where boards simply end, the rainbow pool ring's shelf-side gap, and the geyser fence's south gate. The spec's "every turn has a rail on the outside" is read as: the rails run on the OUTSIDE of every turn; the inside corners stay open so no pocket forms. */
const RAIL_R = 0.2;
const RAIL_STEP = 0.9;
/** Posts along a straight run from (x1, z1) to (x2, z2), skipping any point within 1.4 m of a named point (the gaps). */
function railRun(/** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2, /** @type {[number, number][]} */ skips) {
  /** @type {[number, number][]} */
  const out = [];
  const len = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.round(len / RAIL_STEP));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = round2(x1 + (x2 - x1) * t), z = round2(z1 + (z2 - z1) * t);
    if (skips.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 1.4)) continue; // the gap where a board or a shelf meets the rail
    out.push([x, z]);
  }
  return out;
}
/** Posts around an ellipse (a pool's ring), at most RAIL_STEP apart, skipping points near named gaps. */
function ringRun(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {[number, number][]} */ skips) {
  /** @type {[number, number][]} */
  const out = [];
  const per = Math.PI * (rx + rz); // a rough circumference, enough to space the posts
  const n = Math.max(8, Math.round(per / RAIL_STEP));
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = round2(cx + rx * Math.cos(t)), z = round2(cz + rz * Math.sin(t));
    if (skips.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 1.4)) continue; // the gap
    out.push([x, z]);
  }
  return out;
}
export function rails() {
  /** @type {[number, number][]} */
  const out = [];
  // Boardwalk A: the outer-side rails of the west loop (the spec: "every turn has a rail on the outside"; the inside corners stay open so no pocket forms and the flood can walk the whole loop). Gaps: the hut's court (x -38, south run), the shelf spur (z 18, east run), the spur B foot (the north-east corner).
  out.push(...railRun(-45.1, 31.1, -6.9, 31.1, [[-38, 31.1]])); // the south run's outer side
  out.push(...railRun(-45.1, -11.1, -6.9, -11.1, [])); // the north run's outer side
  out.push(...railRun(-45.1, -11.1, -45.1, 31.1, [])); // the west run's outer side
  out.push(...railRun(-6.9, -11.1, -6.9, 31.1, [[-6.9, -10]])); // the east run's outer side (gap at spur B's foot: the plan had posts across the board there; the shelf spur leaves from the run's centre, not through this rail)
  // Boardwalk A's inner-side rails (the spec: rails both sides). They run on the two runs no branch meets (south and north); at the corners and at the shelf spur's and spur B's junctions the rails simply end, the same convention as the outer rails. A rail across a junction would seal the board off from the flood's point of view.
  out.push(...railRun(-42.9, 28.9, -9.1, 28.9, [])); // the south run's inner side
  out.push(...railRun(-42.9, -8.9, -9.1, -8.9, [])); // the north run's inner side
  // Boardwalk B: the outer-side rails of the east spur. Its foot at the loop's north-east corner is open (the rails of the two boards simply end there); the deck's west side is open where the spur arrives.
  out.push(...railRun(-6.9, -11.1, 15.9, -11.1, [])); // the pools' side of the east leg (it ends at the north leg's west edge, so no post stands on the corner's board)
  // (no rail on the north leg's east side: the geyser's fence ring stands 0.4 m from the board there)
  // The warm shelf's spur: rails on both sides, stopping at the shelf's east edge (the shelf is paw-deep, the cat steps down onto it; no rail across the step).
  out.push(...railRun(-9.1, 16.9, -22.2, 16.9, [])); // 1.1 m from the spur's middle: the plan had them 0.1 m inside the board
  out.push(...railRun(-9.1, 19.1, -22.2, 19.1, []));
  // The rainbow pool: a rail ring all round except the shelf's one gap on its east side (the spur arrives there).
  const R = POOLS[0], RW = R.w ?? 0, RD = R.d ?? 0;
  out.push(...ringRun(R.x, R.z, RW / 2 + 0.4, RD / 2 + 0.4, [[R.x + RW / 2 + 0.4, R.z]]));
  // The four east pools' rings (the header says each is ringed by a rail; the plan had none, so the cat could walk into the water): 0.9 m outside the water, closed.
  for (const p of POOLS.slice(1)) out.push(...ringRun(p.x, p.z, p.r + 0.9, p.r + 0.9, []));
  // The geyser's own fence ring, 18 m across, closed (the plan left a gate gap on its south side that let her walk round inside the ring; a later slice may open a gate). Posts at most 0.9 m apart along the ring.
  const G = GEYSER;
  out.push(...ringRun(G.x, G.z, G.fenceR, G.fenceR, []));
  // The mud pots are seen over the loop's own north rail: no extra rail here, so nothing seals the board off.
  // The viewing deck's rail on its east, north and south sides (its west side meets spur B: a gap there).
  out.push(...railRun(36, -30, 36, -22, []));
  out.push(...railRun(20, -30, 36, -30, []));
  out.push(...railRun(20, -22, 36, -22, []));
  const seen = new Set(); // the corners are named by two runs: one post each
  return out.filter(([x, z]) => !seen.has(x + ',' + z) && seen.add(x + ',' + z));
}

// ---- the seeded scatters: crusty mineral ledges and a few dry shrubs ---------------------------------------------------------------------------------------------------------------------------------
const CRUST = freeze([0xd9c9a8, 0xcbb98f]); // the pale crust's mineral ledges
const SHRUB = freeze([0x8a9c76, 0x7d8f6a]); // a few dry shrubs, far from the boards
/** Where a scatter may stand: inside the bounds, clear of the paths, the water, the pools' rings, the mud patch, the geyser's fence, the deck, the hut and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = GEYSERBASIN_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the edge band
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the boardwalks
  if (inWater(x, z)) return false; // nothing stands in the water
  for (const p of POOLS) if (Math.hypot(x - p.x, z - p.z) < p.keep + r) return false; // the pools' rings stay clear
  for (const v of VENTS) if (Math.hypot(x - v.x, z - v.z) < 1.6 + r) return false; // the vents stay clear
  if (Math.abs(x - MUD_POTS.x) < MUD_POTS.w / 2 + 1.5 + r && Math.abs(z - MUD_POTS.z) < MUD_POTS.d / 2 + 1.5 + r) return false; // the mud patch stays clear
  if (Math.hypot(x - GEYSER.x, z - GEYSER.z) < GEYSER.fenceR + 1 + r) return false; // the geyser's fence stays clear
  if (x > DECK.x0 - 2 - r && x < DECK.x1 + 2 + r && z > DECK.z0 - 2 - r && z < DECK.z1 + 2 + r) return false; // the deck stays clear
  if (Math.abs(x - RANGER_HUT.x) < RANGER_HUT.w / 2 + 2 + r && Math.abs(z - RANGER_HUT.z) < RANGER_HUT.d / 2 + 2 + r) return false; // the hut stays clear
  if (Math.hypot(x - GEYSERBASIN_SPAWN.x, z - GEYSERBASIN_SPAWN.z) < 3) return false;
  return true;
}
export function crustLedges() {
  const rnd = mulberry32(0x6d44);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 800 && out.length < 16; i++) {
    const x = -46 + rnd() * 92, z = -40 + rnd() * 80;
    const s = 0.5 + rnd() * 0.9;
    if (!room(x, z, 0.7 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7 * s + 0.7 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}
export function dryShrubs() {
  const rnd = mulberry32(0x7e55);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 12; i++) {
    const x = -46 + rnd() * 92, z = -40 + rnd() * 80;
    const s = 0.6 + rnd() * 0.6;
    if (!room(x, z, 0.6 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.6 * s + 0.6 * p.s + 2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The ranger hut, the six vent cones, the mud pots' four domes, the big geyser's cone, the rails' posts and the crust ledges as { x, z, r } circles; the boardwalks, the pools (water is not solid; their rings are the rails above), the warm shelf (paw-deep, a path), the map sign and the deck's benches (drawn data) are not solid, so these are the only solid structures; nothing solid stands on a path, and the fence band at the edges is drawn data (EDGES), not colliders. */
export function geyserBasinColliders() {
  const out = [];
  for (const dx of [-2.6, 0, 2.6]) out.push({ x: RANGER_HUT.x + dx, z: RANGER_HUT.z, r: 3 }); // the ranger hut: 8 x 6 m held by three circles (the plan's one circle left the hut's corners and the door open to stand in)
  for (const v of VENTS) out.push({ x: v.x, z: v.z, r: 0.8 }); // the six vent cones, 1.5 m across
  for (const b of BENCHES) for (const dx of [-0.85, 0, 0.85]) out.push({ x: b.x + dx, z: b.z, r: 0.4 });
  for (const [mx, mz] of MUD_POTS.pots) out.push({ x: mx, z: mz, r: 0.7 }); // the four bubbling pots, low domes
  out.push({ x: GEYSER.x, z: GEYSER.z, r: 5.4 }); // the big geyser's cone, 14 x 10 m held by one circle
  for (const [x, z] of rails()) out.push({ x, z, r: RAIL_R }); // the rails' posts, at most 0.9 m apart except at named gaps
  for (let z = 16.9; z <= 19.15; z += 0.45) out.push({ x: -22.6, z: round2(z), r: 0.3 }); // the warm shelf's far edge: she stands on the ledge, never in the pool beyond it
  for (const c of crustLedges()) out.push({ x: c.x, z: c.z, r: round2(0.6 * c.s) }); // the crusty mineral ledges
  for (const s of dryShrubs()) out.push({ x: s.x, z: s.z, r: round2(0.5 * s.s) }); // the few dry shrubs
  return out;
}

// ---- the look (a bright morning with a soft steam haze: pale gold, rust and warm water colours; never glow in the dark) ---------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xcfdde4, horizon: 0xefe6cf, // a bright morning sky over a pale horizon
  crust: 0xe3d5b4, gold: 0xd8b57e, rust: 0xc08a5a, // the ground: pale crust, gold and rust patches
  wood: 0xa9825e, // the boardwalks' planks
  water: 0x7fb8ad, // the pools' warm teal: each ring is a vertex colour, never a glow
  steam: 0xf2efe6, // the soft steam haze: a particle fade, never a wall
});
export const GEYSERBASIN_POIS = freeze([
  [GEYSERBASIN_SPAWN.x, GEYSERBASIN_SPAWN.z], // the spawn: on the boardwalk in front of the hut's door
  [-38, 34.4], // the ranger hut: the greeting, at its door (the plan put this point inside the hut itself)
  [MAP_SIGN.x, MAP_SIGN.z], // the map sign: the vents' beats and the big one's (positions only)
  [-34, -10], // the first paw plate: stand on it for one puff
  [-24, -10], // the second paw plate
  [-14, -10], // the third paw plate
  [-26, -18], // the mud pots: seen over the rail from the loop's north side
  [-26, 11.4], // the rainbow pool: where she stands to look at it, on the loop's inside just outside its rail (the plan put this point at the pool's centre, which she cannot reach)
  [-20.5, 18], // the warm shelf: paw-deep (0.08 m), reached by its spur
  [0, -10], // the gold pool: seen from the boardwalk (the plan put the four east points at the pools' centres, behind their rails)
  [13, -10], // the green pool: seen from the boardwalk
  [2, -22.8], // the blue pool: from its south side
  [22.4, -36], // the rust pool: from its west side
  [28, -26], // the viewing deck: the benches, the rail, the geyser in view (its centre, on the deck)
  [28, -2], // the big geyser: seen from the standing spot just outside its fence ring's south gate (the cone itself stays fenced; the POI is the spot she stands on, not the cone)
].map(([x, z]) => freeze({ x, z })));
