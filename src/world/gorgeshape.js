import { createGround } from '../ground.js';
import { highlandsRecords, SCRAMBLE_GRADE } from './gorgehighlands.js';

// =============================================================================
// The Gorge's shape, as data. Pure: no THREE, nothing drawn here.
//
// The Gorge is a deep rock gorge with a shaded floor and a stream. A path is
// cut into its east wall in three legs (A, B, C) that climb, hairpin by
// hairpin, from the floor past the Lookout Ledge and the Wide Ledge to a
// bright clifftop. Caves and dens go into the rock on the way.
//
// THE FRAME (G1). The Gorge sits directly east of the Moor in the same z
// frame: a Moor point (x, z) is the Gorge point (x - 100, z). Metres, x east,
// z south, so north is -z. The Narrows (x < -18, z -16..-6) is the way in
// from the Moor; the floor (x -18..2) runs off the map north and south.
//
// One record feeds both the ground (createGround) and the rock that is drawn,
// so a rim the cat stops at and the rock she sees can never disagree.
//
// WHY MASSES ARE CUT (G2). Every opening (path legs, ledges, caves, dens) is
// an axis-aligned rectangle, and each rock mass is cut round them by
// rectangle subtraction into the pieces left over. Those pieces are ordinary
// flat strips, so the ground engine needs no "carve" shape, and nothing
// walkable ever lies under rock except inside a cave or den, under its ceiling.
//
// WHY THERE ARE LIPS (G3). Every walkable edge with a drop of 1.5 m or more
// has a lip: a strip 0.4 m wide, 0.35 m above the walkable ground beside it.
// That is more than a step (STEP_MAX plus a sub-step's grade, 0.245), so it is
// a wall both ways. The cat stops at a low rock band she can see and never
// hangs over a drop, and the legs only meet at their hairpins.
//
// THE CAMP (part 4). CliffClan lives on the Wide Ledge's southern part
// (WIDE_LEDGE_RECT), and its den (CAMP_DEN) is cut into the east rock behind
// it, at the ledge's own height, open to the ledge along x = 20. The den is
// not a deep cave (it is lit, never darkened) and not a small den (no nap).
// CLAN_STAND_ON is the clan's ground: the strays' ground plus every open
// ledge and path leg and the camp den, so a clan cat can walk the cliff path
// on patrol. The B -> C turn at the ledge's north end stays open to all.
// =============================================================================

// Heights (G6).
export const FLOOR = 0;
export const LOOKOUT = 4;
export const WIDE_LEDGE = 8;
export const CLIFFTOP = 12;
export const WEST_TOP = 9; // the gorge's west wall, under the clifftop so the view goes over it
export const SHOULDER = 14; // the crag between the Lookout and the clifftop
export const RIM = 20; // every mass at the map's edges
export const LIP_H = 0.35;
export const LIP_W = 0.4;

// Headroom over a cave's or den's floor.
export const CORRIDOR_HEADROOM = 2.6;
export const CHAMBER_HEADROOM = 3.0;
export const DEN_HEADROOM = 1.8;

// The ground's ceilings sit this far inside each cave or den rectangle, so
// none touches the rock rim round it (validateGround measures a ceiling's
// clearance right on its edges). The drawn caps use the full rectangles.
const CEIL_INSET = 0.001;

/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number, y0: number, y1: number, along: string | null, tag: string, kind: string }} GorgeRect */
// A flat rectangle at height y.
export function rect(/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {number} */ y, /** @type {string} */ tag, kind = 'walk') {
  return Object.freeze({ minX, maxX, minZ, maxZ, y0: y, y1: y, along: null, tag, kind });
}

// A ramp along z: yA at zA, yB at zB. y0 is the height at minZ, y1 at maxZ.
export function rampZ(/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ zA, /** @type {number} */ yA, /** @type {number} */ zB, /** @type {number} */ yB, /** @type {string} */ tag, kind = 'walk') {
  const lowFirst = zA <= zB;
  return Object.freeze({
    minX, maxX,
    minZ: lowFirst ? zA : zB,
    maxZ: lowFirst ? zB : zA,
    y0: lowFirst ? yA : yB,
    y1: lowFirst ? yB : yA,
    along: 'z', tag, kind,
  });
}

// A part-1 strip: a centreline along z for a ramp, along x for a flat rect,
// with the width of the cross span.
export function toStrip(/** @type {GorgeRect} */ s) {
  if (s.along === 'z') {
    const x = (s.minX + s.maxX) / 2;
    return { x0: x, z0: s.minZ, x1: x, z1: s.maxZ, width: s.maxX - s.minX, y0: s.y0, y1: s.y1 };
  }
  const z = (s.minZ + s.maxZ) / 2;
  return { x0: s.minX, z0: z, x1: s.maxX, z1: z, width: s.maxZ - s.minZ, y0: s.y0, y1: s.y1 };
}

// The rectangles left of r once every hole is cut out. Each piece keeps r's
// other fields. Holes that only touch r cut nothing.
export function subtractRects(/** @type {GorgeRect} */ r, /** @type {readonly GorgeRect[]} */ holes) {
  let pieces = [r];
  for (const h of holes) {
    const next = /** @type {GorgeRect[]} */ ([]);
    for (const p of pieces) {
      const x0 = Math.max(p.minX, h.minX);
      const x1 = Math.min(p.maxX, h.maxX);
      const z0 = Math.max(p.minZ, h.minZ);
      const z1 = Math.min(p.maxZ, h.maxZ);
      if (x1 <= x0 || z1 <= z0) {
        next.push(p);
        continue;
      }
      const part = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => {
        if (maxX > minX && maxZ > minZ) next.push(Object.freeze({ ...p, minX, maxX, minZ, maxZ }));
      };
      part(p.minX, x0, p.minZ, p.maxZ); // west of the hole
      part(x1, p.maxX, p.minZ, p.maxZ); // east
      part(x0, x1, p.minZ, z0); // north
      part(x0, x1, z1, p.maxZ); // south
    }
    pieces = next;
  }
  return pieces;
}

// Leg C's height: 8 at z 32, rising to 12 at z -18.
const C_SOUTH = 32;
const C_NORTH = -18;
export function cY(/** @type {number} */ z) {
  return WIDE_LEDGE + ((C_SOUTH - z) / (C_SOUTH - C_NORTH)) * (CLIFFTOP - WIDE_LEDGE);
}
export const SNUG_Y = cY(20.2); // 8.944: the Snug Cave stop meets leg C within a step

// ---- The walkable shapes, and their lips ----
const LEG_A = rampZ(2.4, 5.4, 34, FLOOR, -2, LOOKOUT, 'legA');
export const LOOKOUT_LEDGE = rect(2.4, 8.8, -8, -2, LOOKOUT, 'lookout');
const LEG_B = rampZ(5.8, 8.8, -2, LOOKOUT, 32, WIDE_LEDGE, 'legB');
export const TURN = rect(5.8, 20, 32, 35.5, WIDE_LEDGE, 'turn'); // the B -> C turn, open to all
export const WIDE_LEDGE_RECT = rect(5.8, 20, 35.5, 48, WIDE_LEDGE, 'wideLedge'); // the camp's ledge
const LEG_C = rampZ(9.2, 12.2, C_SOUTH, WIDE_LEDGE, C_NORTH, CLIFFTOP, 'legC');
const CLIFF = rect(2.4, 34, -40, -18, CLIFFTOP, 'clifftop');
const SNUG_STOP = rect(12.2, 15, 18.7, 21.7, SNUG_Y, 'snugStop');

// The Pine Highlands (gorgehighlands.js): the west top walked, the scramble up to it and the hanging bridge across.
export const HIGHLANDS = highlandsRecords({ rect, rampZ, WEST_TOP, CLIFFTOP, LIP_H });

export const WALK_SHAPES = Object.freeze([
  LEG_A, LOOKOUT_LEDGE, LEG_B, TURN, WIDE_LEDGE_RECT, LEG_C, CLIFF, SNUG_STOP,
  rampZ(2.0, 2.4, 34, FLOOR + LIP_H, -2, LOOKOUT + LIP_H, 'lipA', 'lip'),
  rect(2.0, 2.4, -8, -2, LOOKOUT + LIP_H, 'lipLookout', 'lip'),
  rampZ(5.4, 5.8, -2, LOOKOUT + LIP_H, 32, WIDE_LEDGE + LIP_H, 'lipB', 'lip'),
  rect(5.4, 5.8, 32, 48, WIDE_LEDGE + LIP_H, 'lipWide', 'lip'),
  rampZ(8.8, 9.2, C_SOUTH, WIDE_LEDGE + LIP_H, C_NORTH, CLIFFTOP + LIP_H, 'lipC', 'lip'),
  ...HIGHLANDS.lipTop,
  ...HIGHLANDS.walks,
]);

// ---- Caves (walked in part 3) and dens. Each cave's rects run mouth to
// chamber: corridor, bend, chamber. ----
const caveRects = (/** @type {string} */ id, /** @type {number} */ y, /** @type {[number, number, number, number]} */ corridor, /** @type {[number, number, number, number]} */ bend, /** @type {[number, number, number, number]} */ chamber) => Object.freeze([
  rect(...corridor, y, `${id}-corridor`, 'cave'),
  rect(...bend, y, `${id}-bend`, 'cave'),
  rect(...chamber, y, `${id}-chamber`, 'cave'),
]);

export const GORGE_CAVES = Object.freeze([
  Object.freeze({
    id: 'echo', name: 'the Echo Cave', mouth: Object.freeze({ x: -18, z: 23.5 }),
    path: Object.freeze([[-18, 23.5], [-27.5, 23.5], [-27.5, 30], [-28.5, 32.5]].map((o) => Object.freeze(o))),
    rects: caveRects('echo', FLOOR, [-26, -18, 22, 25], [-29, -26, 22, 30], [-32, -25, 30, 35]),
    y: FLOOR,
  }),
  Object.freeze({
    id: 'snug', name: 'the Snug Cave', mouth: Object.freeze({ x: 15, z: 20.2 }),
    path: Object.freeze([[15, 20.2], [22.5, 20.2], [22.5, 12], [22.5, 9.5]].map((o) => Object.freeze(o))),
    rects: caveRects('snug', SNUG_Y, [15, 24, 18.7, 21.7], [21, 24, 12, 21.7], [19, 26, 7, 12]),
    y: SNUG_Y,
  }),
  Object.freeze({
    id: 'glitter', name: 'the Glitter Cave', mouth: Object.freeze({ x: 34, z: -24.5 }),
    path: Object.freeze([[34, -24.5], [41.5, -24.5], [41.5, -37], [41.5, -39.5]].map((o) => Object.freeze(o))),
    rects: caveRects('glitter', CLIFFTOP, [34, 43, -26, -23], [40, 43, -37, -23], [38, 45, -42, -37]),
    y: CLIFFTOP,
  }),
]);

const den = (/** @type {string} */ tag, /** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {number} */ y, /** @type {{ x: number, z: number }} */ mouth) =>
  Object.freeze({ ...rect(minX, maxX, minZ, maxZ, y, tag, 'den'), id: tag, mouth: Object.freeze(mouth) });

// Shallow dens, each with the centre of its open edge as `mouth`.
export const GORGE_DENS = Object.freeze([
  den('denW1', -20.6, -18, 6, 8.6, FLOOR, { x: -18, z: 7.3 }),
  den('denW2', -20.6, -18, -34, -31.4, FLOOR, { x: -18, z: -32.7 }),
  den('denE', 2, 4.6, -46, -43.4, FLOOR, { x: 2, z: -44.7 }),
  den('denLookout', 4, 6.6, -10.6, -8, LOOKOUT, { x: 5.3, z: -8 }),
  den('denTop', 10, 12.6, -42.6, -40, CLIFFTOP, { x: 11.3, z: -40 }),
]);

// CliffClan's den (K2): cut into the rock behind the Wide Ledge, at the
// ledge's height, its mouth the middle of its open west side. A corridor's
// headroom, room for kits to hop and for the close cave camera. Not in
// GORGE_DENS (no nap) and not in GORGE_CAVES (never darkened).
export const CAMP_DEN_HEADROOM = 2.6;
export const CAMP_DEN = Object.freeze({
  ...rect(20, 26, 37, 43, WIDE_LEDGE, 'campDen', 'den'), id: 'campDen', mouth: Object.freeze({ x: 20, z: 40 }),
});

// ---- Rock masses, cut round every opening ----
const MASSES_UNCUT = [
  rect(-62, -40, -62, -16, RIM, 'westRimN', 'rock'),
  rect(-62, -40, -6, 62, RIM, 'westRimS', 'rock'),
  rect(-40, -18, -62, -16, WEST_TOP, 'westTopN', 'rock'),
  rect(-40, -18, -6, 62, WEST_TOP, 'westTopS', 'rock'),
  rect(2, 62, -62, -40, RIM, 'northRim', 'rock'),
  rect(34, 62, -40, -18, RIM, 'eastRimTop', 'rock'),
  rect(2, 8.8, -18, -8, SHOULDER, 'shoulder', 'rock'),
  rect(12.2, 62, -18, 32, RIM, 'eastMass', 'rock'),
  rect(20, 62, 32, 48, RIM, 'eastMassS', 'rock'),
  rect(5.4, 62, 48, 62, RIM, 'southRim', 'rock'),
];

const CAVE_RECTS = GORGE_CAVES.flatMap((c) => c.rects);
const OPENINGS = [...WALK_SHAPES, ...CAVE_RECTS, ...GORGE_DENS, CAMP_DEN, ...HIGHLANDS.rims];

// (the Highlands' rims are masses too, 0.35 m over the Highlands: they stand in the masses cut round them)
export const MASSES = Object.freeze([...MASSES_UNCUT.flatMap((m) => subtractRects(m, OPENINGS)), ...HIGHLANDS.rims]);

// ---- Ceilings: one cap over every cave and den rectangle, full size ----
export const CEILINGS = Object.freeze([
  ...GORGE_CAVES.flatMap((c) => c.rects.map((/** @type {GorgeRect} */ r) => {
    const headroom = r.tag.endsWith('-chamber') ? CHAMBER_HEADROOM : CORRIDOR_HEADROOM;
    return Object.freeze({ ...r, y0: r.y0 + headroom, y1: r.y0 + headroom });
  })),
  ...GORGE_DENS.map((d) => Object.freeze({ ...d, y0: d.y0 + DEN_HEADROOM, y1: d.y0 + DEN_HEADROOM })),
  Object.freeze({ ...CAMP_DEN, y0: CAMP_DEN.y0 + CAMP_DEN_HEADROOM, y1: CAMP_DEN.y0 + CAMP_DEN_HEADROOM }),
]);

// The ground's ceilings: each cap inset by CEIL_INSET, plus a thin bridge
// over every seam where two rects of one cave meet edge to edge, so the
// inset leaves no gap inside a cave.
function groundCeilings() {
  const out = [];
  const inset = (/** @type {GorgeRect} */ r) => ({ ...r, minX: r.minX + CEIL_INSET, maxX: r.maxX - CEIL_INSET, minZ: r.minZ + CEIL_INSET, maxZ: r.maxZ - CEIL_INSET });
  const asCeiling = (/** @type {GorgeRect} */ r) => {
    const s = toStrip(r);
    return { x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1, width: s.width, y: r.y0 };
  };
  for (const c of CEILINGS) out.push(asCeiling(inset(c)));
  const caveCeilings = CEILINGS.filter((c) => c.kind === 'cave');
  for (let i = 0; i < caveCeilings.length; i++) {
    for (let j = i + 1; j < caveCeilings.length; j++) {
      const a = caveCeilings[i];
      const b = caveCeilings[j];
      if (a.tag.split('-')[0] !== b.tag.split('-')[0]) continue;
      const x0 = Math.max(a.minX, b.minX);
      const x1 = Math.min(a.maxX, b.maxX);
      const z0 = Math.max(a.minZ, b.minZ);
      const z1 = Math.min(a.maxZ, b.maxZ);
      if (x1 < x0 || z1 < z0 || (x1 === x0 && z1 === z0)) continue; // apart, or touching at a corner
      if (x1 > x0 && z1 > z0) continue; // they overlap: the insets already cover the join
      const seamAlongZ = x1 === x0;
      out.push(asCeiling(/** @type {GorgeRect} */ ({
        minX: seamAlongZ ? x0 - CEIL_INSET : x0 + CEIL_INSET,
        maxX: seamAlongZ ? x1 + CEIL_INSET : x1 - CEIL_INSET,
        minZ: seamAlongZ ? z0 + CEIL_INSET : z0 - CEIL_INSET,
        maxZ: seamAlongZ ? z1 - CEIL_INSET : z1 + CEIL_INSET,
        y0: Math.min(a.y0, b.y0),
        along: null,
      })));
    }
  }
  return out.map((o) => Object.freeze(o));
}

// Where strays and ghosts may stand (G7): open ground only, under no roof.
// No cave or den is here (ruling F35): the Snug Cave's corridor isn't, so a
// stray let into its bend and chamber was held there all walk. Part 3 gives
// only the cave's homed cat a rectangle of its own.
export const STAND_ON = Object.freeze([
  { minX: -18, maxX: 2, minZ: -50, maxZ: 50 }, // the floor
  { minX: 2, maxX: 5.4, minZ: 34, maxZ: 50 }, // the approach
  { minX: -50, maxX: -18, minZ: -16, maxZ: -6 }, // the Narrows
  { minX: 2.4, maxX: 34, minZ: -40, maxZ: -18 }, // the clifftop
].map((o) => Object.freeze(o)));

// Where a clan cat may stand (K4): the strays' ground plus every open ledge
// and path leg and the camp den. Never a lip, a deep cave, a small den or the
// Snug Cave stop.
export const CLAN_STAND_ON = Object.freeze([
  ...STAND_ON,
  ...[
    { minX: 2.4, maxX: 5.4, minZ: -2, maxZ: 34 }, // leg A
    { minX: 2.4, maxX: 8.8, minZ: -8, maxZ: -2 }, // the Lookout
    { minX: 5.8, maxX: 8.8, minZ: -2, maxZ: 32 }, // leg B
    { minX: 5.8, maxX: 20, minZ: 32, maxZ: 48 }, // the turn and the Wide Ledge
    { minX: 9.2, maxX: 12.2, minZ: -18, maxZ: 32 }, // leg C
    { minX: 20, maxX: 26, minZ: 37, maxZ: 43 }, // the camp den
  ].map((o) => Object.freeze(o)),
]);

export const GORGE_GROUND_SPEC = Object.freeze({
  base: FLOOR,
  strips: Object.freeze([...[...WALK_SHAPES, ...CAVE_RECTS, ...GORGE_DENS, CAMP_DEN, ...MASSES].map((s) => Object.freeze({ ...toStrip(s), terrain: true })), ...HIGHLANDS.bridgeStrips]),
  discs: Object.freeze([]),
  ceilings: Object.freeze(groundCeilings()),
  maxGrade: SCRAMBLE_GRADE, // the Highlands' scramble climbs at 1 in 2; every other strip is held to 1 in 3 by test/gorgeshape.test.js
});

// The ground is STACKED (ground.js): the hanging bridge is over the floor, so a spot can hold two floors. Every strip but
// the bridge's is `terrain` (the plain highest-wins rule, exactly as before); the bridge's deck, sides and the floor under
// them are floors. Her cell starts on the floor (a reader that never moves it sees the floor under the bridge); the walk's
// standOn() sets it to her own floor each frame, and then she reads the floor under her feet (the floor under the bridge, or the deck itself).
const groundOf = (/** @type {readonly object[]} */ strips, /** @type {object | null} */ stack) => createGround(/** @type {any} */ ({ ...GORGE_GROUND_SPEC, strips, ...(stack ? { stack } : {}) }));
export function gorgeGround() {
  return groundOf(GORGE_GROUND_SPEC.strips, { cell: { y: FLOOR, x: 0, z: 0, under: false }, walkers: true });
}

// The Gorge's ground as it was before the Highlands' bridge: not stacked, no bridge. A stacked ground reads a strip's edge a
// micrometre wide (so nobody drops through a seam between floors), and that flips the rock-or-opening answer at the exact
// seams the Gorge's caves are dressed by (caveroom.js: rockAt, wallHolds): the caves are read off this one, so their
// chambers stay exactly as recorded (test/gorge5.test.js).
export function gorgeBareGround() {
  const bridge = new Set(/** @type {object[]} */ (HIGHLANDS.bridgeStrips));
  return groundOf(GORGE_GROUND_SPEC.strips.filter((s) => !bridge.has(s)), null);
}

// For the corner map: the rock (masses, lips, and the roofed caves and dens)
// and the raised ledges, as plain rectangles.
export function mapShapes() {
  const box = (/** @type {GorgeRect} */ s, /** @type {string} */ tone) => ({ minX: s.minX, maxX: s.maxX, minZ: s.minZ, maxZ: s.maxZ, tone });
  return [
    ...MASSES.map((s) => box(s, 'rock')),
    ...CAVE_RECTS.map((s) => box(s, 'rock')),
    ...GORGE_DENS.map((s) => box(s, 'rock')),
    box(CAMP_DEN, 'rock'),
    ...WALK_SHAPES.map((s) => box(s, s.kind === 'lip' ? 'rock' : 'ledge')),
    HIGHLANDS.bridgeBox, // the hanging bridge
  ];
}
