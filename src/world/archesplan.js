// =============================================================================
// ARCHES: THE PLAN (slice 1: the place). A red-rock desert of slickrock, sandstone fins and stone windows (about 100 x 80 m) where
// the landing is south-west and the walk climbs toward the north-east: a landing shelf with a cairn, nine rain potholes (dry and
// cracked), a maze of six sandstone fins with slots and hop gaps between them, a slickrock bowl with a freestanding arch and a
// frame stone, Balanced Rock on the way, a thin Long Span arch along the north wall the path runs under, a Double Arch to look
// at, and dark crust gardens ringed by cairns that act as a soft wall (the lesson is taught by layout, never by scolding):
// pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams).
// North is -z, east is +x, metres. Every edge is a rise, never a drop: the north wall is a 4 m rise, the south and east are
// shoulder-high rim rocks, the west is a long gentle slope; no cliff she can reach. There is no water here. Nothing real is
// named: no real place, person, arch or building; no rock art, at all (sacred heritage, so the world leaves it out rather than
// draw it). The life (the wren, the lizard, the kit fox, the raven, the bighorn), the story and the jobs are later slices.
//
//   N: the north wall (a 4 m rise); a layered skyline of banded mesas, buttes and fins in haze (0 walkable)
//   ================================================================ THE FIN MAZE (six sandstone fins, slots and hop gaps) ========================================
//        six fins side by side (each 18 to 26 m long, 2.4 m high, round-topped), slots 1.2 m wide between them, three gaps
//        narrowed to 1.0 m at the top for hops; the Peek Window (a cat-sized hidden arch, 0.8 m) at the west end
//   THE BOWL AND FREESTANDING ARCH (a slickrock bowl 16 m across; an arch about 6.5 m tall and 5 m wide on its west rim; a frame stone on the east rim)
//   THE LONG SPAN (a thin arch spanning about 38 m along the north wall; the path runs under it)     THE DOUBLE ARCH (scenery to look at and walk past)
//   THE POTHOLE FLATS (nine rain potholes, 0.8 to 2.5 m across, a drawn dish about 0.15 m deep; dry and cracked at the start)
//   BALANCED ROCK (a 3 m boulder on a 6 m pedestal, on the way)        THE CRUST GARDENS (dark speckled patches, ringed by cairns that act as a soft wall)
//   ~ the light slickrock lines: from the landing to the flats to the fins (south ends), the fins (north end) to the bowl, and a loop back along the north wall under the Long Span ~
//   THE LANDING SHELF (-40, 26), the south-west corner: a flat slickrock shelf, a cairn; SPAWN here, the walk climbs north-east
//   ~ the sun sets over the west; the moon rises in the east; the sky eases between three looks by the walk's own second ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const ARCHES_NAME = 'Arches'; // a working name: no real place, person, arch or building is named anywhere a child sees
export const ARCHES_BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -40, maxZ: 40 }); // about 100 x 80 m (est.); the landing is south-west and the walk climbs toward the north-east
export const ARCHES_SPAWN = Object.freeze({ x: -40, z: 26 }); // the landing shelf, the south-west corner, on the slickrock line, 1 m inside its edge, the walk climbs north-east

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground: slickrock, a rise at every edge, no water ------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ slickrock: true, crust: true, water: false }); // light slickrock lines over red rock; the dark crust gardens are drawn patches; there is no water here
export const EDGES = freeze({ north: 4, south: 'rim', east: 'rim', west: 'slope', drop: false }); // every edge is a rise, never a drop: the north wall is a 4 m rise, the south and east are shoulder-high rim rocks, the west is a long gentle slope; no cliff she can reach

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const LANDING = freeze({ x: -40, z: 26, shelf: true, cairn: true }); // the landing shelf: a flat slickrock shelf, a cairn; the tour balloon sets down here (slice 2)
export const POTHOLE_FLATS = freeze({ minX: -30, maxX: -15, minZ: 1, maxZ: 18, count: 9, acrossMin: 0.8, acrossMax: 2.5, dish: 0.15, dry: true }); // nine rain potholes (a drawn dish about 0.15 m deep); dry and cracked at the start
export const FIN_MAZE = freeze({ minX: 2, maxX: 40, minZ: -10, maxZ: 22, fins: 6, lengthMin: 18, lengthMax: 26, height: 2.4, topW: 1.4, baseW: 4.4, slotW: 1.2, hopGaps: 3, hopGapW: 1.0, peekWindow: 0.8 }); // six sandstone fins side by side, round-topped, slots 1.2 m wide between them, three gaps narrowed to 1.0 m at the top for hops; the Peek Window (a cat-sized hidden arch, 0.8 m) at the west end
export const BOWL = freeze({ x: 30, z: -26, across: 16, archTall: 6.5, archWide: 5, frameStone: true }); // a slickrock bowl 16 m across with a freestanding arch about 6.5 m tall and 5 m wide on its west rim and a frame stone on the east rim
export const BALANCED_ROCK = freeze({ x: -4, z: 26, boulder: 3, pedestal: 6 }); // Balanced Rock: a 3 m boulder on a 6 m pedestal, on the way
export const LONG_SPAN = freeze({ minX: -38, maxX: 0, z: -32, span: 38, thin: true, pathUnder: true }); // a thin arch spanning about 38 m along the north wall; the path runs under it
export const DOUBLE_ARCH = freeze({ x: 36, z: 30, joined: 2 }); // two joined arches: scenery to look at and walk past
export const CRUST = freeze({ gardens: 3, cairnRing: true, keepOff: 0.5 }); // dark crust gardens, each ringed by cairns that act as a soft wall; no crust cell within 0.5 m of a route; the lesson is taught by layout, never by scolding

// ---- the fins: six sandstone fins side by side (the data the maze and the colliders read) ------------------------------------------------------------------------------------------------
export const FINS = freeze([6, 11.6, 17.2, 22.8, 28.4, 34].map((x) => freeze({ x, z0: -12, z1: 10, r: 2.2 }))); // six fins side by side, each a round-topped ridge 2.2 m half-wide (4.4 m at the base), 22 m long, z -12..10, well north of the landing-to-maze line; the slots between them are 1.2 m wide

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(1.4, [[-40, 28, -22, 12]]), // the landing shelf to the pothole flats
  group(1.4, [[-22, 12, 0, 16], [0, 16, 0, -12]]), // the flats to the fin maze's west side, then north along it (west of the fins)
  group(1.4, [[3, -14, 26, -24]]), // the maze's north end (clear of the first fin's end cap), down the slickrock to the bowl
  group(1.4, [[26, -24, 0, -32], [0, -32, -38, -32]]), // the bowl's rim, then the loop back along the north wall, under the Long Span
  group(2.4, [[-38, -32, -40, 28]]), // the long gentle slope on the west, back down to the landing shelf (the loop closes): wider here so the shelf is fully on the path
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

/** There is no water here (the desert is dry): true nowhere. Kept for the other plans' shape. */
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

// ---- the horizon: a layered skyline in haze (0 walkable) ---------------------------------------------------------------------------------------------------------------------------------------------
export const HORIZON = freeze({ skyline: true, rings: 3, walkable: false, fog: true }); // three rings of banded mesas, buttes, fins and far arches (archesskyline.js), paler ring by ring: 0 walkable, about 2,600 triangles

// ---- the Peek Window: a cat-sized hidden arch at the fin maze's west end (the secret) --------------------------------------------------------------------------------------------
export const PEEK_WINDOW = freeze({ x: 2.5, z: 4, wide: 0.8 }); // a cat-sized hidden arch (0.8 m) at the west end of the fin maze: the secret of the walk, never a locked door

// ---- the potholes: nine rain potholes in the flats (drawn dishes, never solid) --------------------------------------------------------------------------------------------
export function potholes() {
  const rnd = mulberry32(0x51a3);
  /** @type {{ x: number, z: number, across: number, dish: number }[]} */
  const out = [];
  const P = POTHOLE_FLATS;
  for (let i = 0; i < 1200 && out.length < P.count; i++) {
    const across = P.acrossMin + rnd() * (P.acrossMax - P.acrossMin);
    const x = P.minX + across / 2 + rnd() * (P.maxX - P.minX - across);
    const z = P.minZ + across / 2 + rnd() * (P.maxZ - P.minZ - across);
    if (pathGap(x, z) < across / 2 + 0.8) continue; // the dishes stay off the slickrock line
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < across / 2 + p.across / 2 + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), across: round2(across), dish: P.dish }));
  }
  return out;
}

// ---- the crust gardens: three dark patches, each ringed by cairns that act as a soft wall --------------------------------------------------------------------------------------------
export const CRUST_GARDENS = freeze([ // the cairns are low stones: a suggestion, never a wall that blocks her; the lesson is taught by layout, never by scolding
  freeze({ x: -12, z: -8, r: 3 }),
  freeze({ x: 42, z: -6, r: 3 }), // moved from (16, -20): that sat on the bowl path (3,-14)-(26,-24), crust under the route; now east of the fins, clear of every route
  freeze({ x: -30, z: -10, r: 3 }),
]);
export function crustGardens() {
  const rnd = mulberry32(0x7c2d);
  /** @type {{ x: number, z: number, r: number, ring: readonly { x: number, z: number, s: number }[] }[]} */
  const out = [];
  for (const g of CRUST_GARDENS) {
    /** @type {{ x: number, z: number, s: number }[]} */
    const ring = [];
    for (let i = 0; i < 60 && ring.length < 7; i++) {
      const a = rnd() * Math.PI * 2;
      const s = 0.25 + rnd() * 0.2;
      const x = g.x + Math.cos(a) * (g.r + 0.4), z = g.z + Math.sin(a) * (g.r + 0.4);
      if (ring.some((p) => Math.hypot(x - p.x, z - p.z) < 1)) continue;
      ring.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
    }
    out.push(freeze({ x: g.x, z: g.z, r: g.r, ring: freeze(ring) }));
  }
  return out;
}

// ---- the fallen stones: a few sandstone blocks scattered on the open desert --------------------------------------------------------------------------------------------
/** Where a scatter may stand: inside the bounds, clear of the paths, the fins, the landmarks, the gardens and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = ARCHES_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the slickrock lines
  for (const f of FINS) if (z >= f.z0 - 1 && z <= f.z1 + 1 && Math.abs(x - f.x) < f.r + 1 + r) return false; // the fins are walls
  if (Math.hypot(x - BALANCED_ROCK.x, z - BALANCED_ROCK.z) < 3 + r) return false;
  if (Math.hypot(x - BOWL.x, z - BOWL.z) < 9 + r) return false; // the bowl's rim stays clear
  if (Math.hypot(x - PEEK_WINDOW.x, z - PEEK_WINDOW.z) < 2 + r) return false;
  if (Math.hypot(x - DOUBLE_ARCH.x, z - DOUBLE_ARCH.z) < 3 + r) return false;
  if (Math.hypot(x - LANDING.x, z - LANDING.z) < 3) return false;
  if (Math.hypot(x - (LANDING.x + 4), z - (LANDING.z + 4)) < 2) return false; // the shelf's cairn stays clear
  if (Math.hypot(x - ARCHES_SPAWN.x, z - ARCHES_SPAWN.z) < 3) return false;
  for (const g of CRUST_GARDENS) if (Math.hypot(x - g.x, z - g.z) < g.r + 1.5 + r) return false; // the gardens stay clear
  if (Math.hypot(x - (BOWL.x - 7.5), z - (BOWL.z - 1)) < 2 + r) return false; // the arch's leg stays clear
  if (Math.hypot(x - (BOWL.x - 7.5), z - (BOWL.z - 1 - BOWL.archWide)) < 2 + r) return false; // the arch's other leg stays clear
  for (const g of CRUST_GARDENS) if (Math.hypot(x - g.x, z - g.z) < g.r + 1.5 + r) return false; // the gardens stay clear
  return true;
}
/** The Long Span's two feet (the arch stands 3 m north of the path so neither foot is in the walkway; she walks under it between them). */
export const LONG_SPAN_FEET = freeze([[LONG_SPAN.minX, LONG_SPAN.z - 3], [LONG_SPAN.maxX, LONG_SPAN.z - 3]].map(([x, z]) => freeze({ x, z, r: 1 })));

/** The bowl's rim: 24 low rocks round the 16 m bowl, left open where the bowl path comes in and by the freestanding arch's legs (so the rim is solid and has gaps she can walk through). */
export function bowlRim() {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.2, x = BOWL.x + Math.cos(a) * (BOWL.across / 2 + 0.8), z = BOWL.z + Math.sin(a) * (BOWL.across / 2 + 0.8);
    if (pathGap(x, z) <= 1.4 || Math.hypot(x - (BOWL.x - 7.5), z - (BOWL.z - 3.5)) < 3.4) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(0.5 + (((i * 7919) % 10) / 10) * 0.4) }));
  }
  return out;
}
export function stones() {
  const rnd = mulberry32(0x2f6b);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 600 && out.length < 10; i++) {
    const x = -48 + rnd() * 96, z = -38 + rnd() * 76;
    const s = 0.5 + rnd() * 0.7;
    if (!room(x, z, 0.6 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.6 * s + 0.6 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}

/** Where the big plants beside a rock root: in the sand BESIDE it (its drawn radius + 0.5 m from its middle; the rim's go outward), the three stones nearest a path, then the bowl's two biggest far rim rocks; each a 0.4 m collider of its own. */
export function plantFeet() {
  const at = (/** @type {{ x: number, z: number }} */ c, /** @type {number} */ rock, /** @type {number} */ a) => freeze({ x: round2(c.x + Math.cos(a) * (rock + 0.5)), z: round2(c.z + Math.sin(a) * (rock + 0.5)), r: 0.4 });
  const near = stones().sort((a, b) => pathGap(a.x, a.z) - pathGap(b.x, b.z)).slice(0, 3).map((s) => at(s, 0.56 * s.s, Math.sin(s.x * 12.9 + s.z * 78.2) * 3.1));
  const rim = bowlRim().filter((r) => r.z < BOWL.z - 3).sort((a, b) => b.r - a.r).slice(0, 2).map((r) => at(r, r.r, Math.atan2(r.z - BOWL.z, r.x - BOWL.x)));
  return [...near, ...rim];
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The fins (as chains of circles along each ridge), Balanced Rock, the freestanding arch's leg, the frame stone, the Double Arch's legs, the cairn ring of the landing shelf, the Long Span's two feet, the bowl's rim rocks, the crust cairns (each a small stack, the gaps between stay open) and the stones as { x, z, r } circles; the Long Span's span (she walks under it), the crust patches (flat), the potholes (drawn dishes) and the paths are not solid, so these are the only solid structures; nothing solid stands on a path. */
export function archesColliders() {
  const out = [];
  for (const f of FINS) for (let z = f.z0; z <= f.z1 + 0.01; z += 1.6) out.push({ x: f.x, z: round2(z), r: round2(f.r) }); // each fin: a round-topped wall of circles, 2.2 m half-wide
  out.push({ x: BALANCED_ROCK.x, z: BALANCED_ROCK.z, r: 1.6 }); // Balanced Rock's pedestal
  out.push({ x: BOWL.x - 7.5, z: BOWL.z - 1, r: 0.5 }); // the freestanding arch's west leg, on the bowl's west rim
  out.push({ x: BOWL.x - 7.5, z: BOWL.z - 1 - BOWL.archWide, r: 0.5 }); // the arch's other leg, 5 m north of the first (the arch spans along z, clear of the bowl path); the plan had one leg, so the cat would have walked through the other
  out.push({ x: BOWL.x + 7.5, z: BOWL.z, r: 0.5 }); // the frame stone, on the east rim
  out.push({ x: DOUBLE_ARCH.x - 2.2, z: DOUBLE_ARCH.z, r: 0.6 }); // the Double Arch's two joined legs: scenery to walk past
  out.push({ x: DOUBLE_ARCH.x + 2.2, z: DOUBLE_ARCH.z, r: 0.6 });
  out.push({ x: LANDING.x + 4, z: LANDING.z + 4, r: 0.5 }); // the landing shelf's cairn: on the shelf, clear of the slickrock lines
  for (const s of stones()) out.push({ x: s.x, z: s.z, r: round2(0.5 * s.s) }); // the fallen stones
  out.push({ x: DOUBLE_ARCH.x - 1.8, z: DOUBLE_ARCH.z + 1.2, r: 0.6 }); // the Double Arch's second, smaller arch behind the first: its two feet
  out.push({ x: DOUBLE_ARCH.x + 1.8, z: DOUBLE_ARCH.z + 1.2, r: 0.6 });
  for (const s of [-1, 1]) out.push({ x: PEEK_WINDOW.x, z: round2(PEEK_WINDOW.z + s * (PEEK_WINDOW.wide / 2 + 0.2)), r: 0.2 }); // the Peek Window's two feet: 0.8 m of open stone between them, a cat-sized door she can walk through
  for (const f of LONG_SPAN_FEET) out.push({ x: f.x, z: f.z, r: f.r }); // the Long Span's feet (she walks under the arch, never through a foot)
  for (const r of bowlRim()) out.push({ x: r.x, z: r.z, r: round2(r.r * 0.85) }); // the bowl's rim rocks
  for (const g of crustGardens()) for (const c of g.ring) out.push({ x: c.x, z: c.z, r: round2((c.s + 0.12) * 0.85) }); // the cairns (each a small solid stack; the gaps between them stay open)
  for (const f of plantFeet()) out.push({ x: f.x, z: f.z, r: f.r }); // the trunks of the big plants that stand beside a rock
  return out;
}

// ---- the look (red rock and a pale sky; the sun sets over the west, the moon rises in the east; no water anywhere) ---------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x7fb0d8, horizon: 0xf0dcc0, // a clear desert blue overhead, a warm haze at the horizon (the far skyline sits in it)
  rock: 0xb5623e, rockShade: 0x8f4a30, slickrock: 0xc98a5a, // the red-rock fins, the lighter slickrock
  path: 0xd9a878, crust: 0x4a3f38, // the light slickrock lines, the dark crust of the gardens
  water: 0x000000, // none: the desert is dry, there is no water here
});
export const ARCHES_POIS = freeze([
  [LANDING.x, LANDING.z], // the landing shelf: the spawn, the cairn
  [-22, 8], // the pothole flats: the nine rain dishes
  [8.8, 22.5], // the fin maze's south end: the slots and hop gaps
  [PEEK_WINDOW.x, PEEK_WINDOW.z], // the Peek Window: the secret at the west end
  [BALANCED_ROCK.x, BALANCED_ROCK.z - 2.4], // Balanced Rock: the 3 m boulder on its 6 m pedestal (its north foot: the rock's own centre is inside its pedestal collider)
  [BOWL.x - 6.3, BOWL.z - 1.4], // the freestanding arch's doorstep, just inside the west rim
  [-19, -32], // the Long Span: the thin arch the path runs under
  [DOUBLE_ARCH.x, DOUBLE_ARCH.z], // the Double Arch: scenery to look at and walk past
  ...crustGardens().map((g) => [g.x, g.z + g.r + 1.6]), // the crust gardens: just outside their cairn ring's south side, where she stops to look (it was 0.9 m out, inside a cairn's collider)
].map(([x, z]) => freeze({ x, z })));
