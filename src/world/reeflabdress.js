// =============================================================================
// THE REEF, THE SEALAB'S DRESSING (beauty backlog REF-4): a soft blue-green glow pool on the floor in front of each of the aquarium hall's three tanks (colour
// only, no light), notes and clipboards (flat quads with scribble lines, no words) on the bench, pinned above it and hung on the tanks' cabinets, and five jars
// on a shelf on the hall's east wall, two of them with a few tiny beads that rise. Lab-stage chunk only: everything goes into the lab's own buckets (fixtures,
// detail, glass, glow; no new mesh, draw, light or texture), the shelf and the pools in the room's own rung, the small pieces in `detail` (the lower rungs
// leave it undrawn) and the low tier draws fewer jars and beads. The beads rise on a seeded loop (labBeadAt, run by reeflablive.js while she is inside; still
// and half-way up under reduced motion). Nothing over a path, a job spot, a hook or a doorway (labDressSpots is the list the tests read). Its own hashed
// stream: no random number, no clock. Imports nothing of the Reef's plan or three: reeflabparts.js hands in its kit.
// =============================================================================

import * as L from './reeflabplan.js';

export const LAB_DRESS_SALT = 0x4a1;
const hash = (/** @type {number} */ i, /** @type {number} */ k) => { const n = Math.sin(i * 91.73 + k * 47.31 + LAB_DRESS_SALT) * 43758.5453; return n - Math.floor(n); };
const BENCH = Object.freeze({ x: 11.4, z: -35.3, top: 0.55 }); // reeflabparts.js's bench in the aquarium hall (2.8 x 0.5)
const SHELF = Object.freeze({ x: 18.04, y: 1.0, z0: -38.5, z1: -35.8 }); // a board on the hall's east wall (the wall's face is x 18.2), under its porthole
const JAR_Z = Object.freeze([-38.2, -37.6, -37.0, -36.4, -36.0]);
const BUBBLING = Object.freeze([1, 3]); // the jars with a bead column
const LOW_JARS = Object.freeze([1, 2, 3]);
export const BEADS = Object.freeze({ full: 4, low: 2, h: 0.2, r: 0.014 }); // a column's beads, how far they rise, and a bead's radius
const FILL = Object.freeze([0xe08a6a, 0x7fb25a, 0xb58ad8, 0xe8c25a, 0x6fb8c8]);

/** @typedef {{ kind: 'pool' | 'note' | 'clip' | 'jar', x: number, y: number, z: number, face?: string, rot?: number, w?: number, h?: number, rx?: number, rz?: number, i?: number }} DressSpot */

/** Every dressed place, pure (no three). `low` is the low tier: fewer jars (and, in the build, fewer beads). */
/** @returns {DressSpot[]} */
export function labDressSpots(low = false) {
  /** @type {DressSpot[]} */
  const out = [];
  for (const t of L.TANKS) out.push({ kind: 'pool', x: t.x, y: 0, z: t.z + 0.8, rx: t.w / 2 + 0.3, rz: 0.75, i: t.id }); // the floor in front of the cabinet
  [[10.75, 0.3], [11.5, -0.22], [12.2, 0.55]].forEach(([x, rot], i) => out.push({ kind: i === 1 ? 'clip' : 'note', x, y: BENCH.top, z: BENCH.z + (hash(i, 1) - 0.5) * 0.12, face: 'u', rot, i }));
  [[10.5, 1.32, 0.04], [11.75, 1.46, -0.05], [12.35, 1.25, 0.08]].forEach(([x, y, rot], i) => out.push({ kind: 'note', x, y, z: -35.04, face: 'n', rot, i: i + 3 })); // pinned to the band wall over the bench
  [[L.TANKS[0].x - 0.6, 0.45, 'clip'], [L.TANKS[1].x + 0.2, 0.5, 'note'], [L.TANKS[2].x + 0.7, 0.42, 'clip']].forEach(([x, y, kind], i) => out.push({ kind: /** @type {'clip' | 'note'} */ (kind), x: /** @type {number} */ (x), y: /** @type {number} */ (y), z: L.TANKS[i].z + 0.425, face: 's', rot: (hash(i, 2) - 0.5) * 0.1, i: i + 6 })); // hung on the tanks' cabinets
  JAR_Z.forEach((z, i) => { if (!low || LOW_JARS.includes(i)) out.push({ kind: 'jar', x: SHELF.x, y: SHELF.y + 0.04, z, i }); });
  return out;
}

/** One bead: where it rises, how fast, where in the loop it starts. @returns {{ x: number, y: number, z: number, sp: number, ph: number, k: number }[]} */
export function labBeads(low = false) {
  return BUBBLING.filter((j) => !low || LOW_JARS.includes(j)).flatMap((j, c) => Array.from({ length: low ? BEADS.low : BEADS.full }, (_, b) => {
    const k = c * 8 + b;
    return { x: SHELF.x + (hash(k, 3) - 0.5) * 0.06, y: SHELF.y + 0.1, z: JAR_Z[j] + (hash(k, 4) - 0.5) * 0.06, sp: 0.16 + 0.1 * hash(k, 5), ph: (b + hash(k, 6) * 0.6) / (low ? BEADS.low : BEADS.full), k };
  }));
}
/** A bead's offset from where it is drawn at t = 0 (the build's picture, the still one): it rises BEADS.h and starts again, with a small sway. Written into `out` (the running walk passes one it keeps, so a frame makes no object). @param {{ sp: number, ph: number, k: number }} b @param {number} t @param {{ dx: number, dy: number, dz: number }} [out] */
export function labBeadAt(b, t, out = { dx: 0, dy: 0, dz: 0 }) {
  const n = b.ph + t * b.sp;
  out.dx = 0.012 * Math.sin(t * 2.3 + b.k) - 0.012 * Math.sin(b.k);
  out.dy = (n - Math.floor(n) - (b.ph - Math.floor(b.ph))) * BEADS.h;
  out.dz = 0;
  return out;
}

/** @typedef {{ THREE: typeof import('three'), tone: (g: import('three').BufferGeometry, hex: number) => import('three').BufferGeometry, bx: (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry?: number) => import('three').BufferGeometry, cy: (rt: number, rb: number, h: number, x: number, y: number, z: number, hex: number, seg?: number) => import('three').BufferGeometry, COL: Record<string, number> }} LabDressKit */
/** @param {LabDressKit} kit @param {boolean} [low] */
export function drawLabDressing(kit, low = false) {
  const { THREE, tone, bx, cy, COL } = kit;
  const f = /** @type {import('three').BufferGeometry[]} */ ([]); const D = /** @type {import('three').BufferGeometry[]} */ ([]);
  const glass = /** @type {import('three').BufferGeometry[]} */ ([]); const glow = /** @type {import('three').BufferGeometry[]} */ ([]);
  const spots = labDressSpots(low);
  // a flat sheet in a spot's plane: (ox, oy) from its middle, `lift` off the surface, turned `rot` in the plane
  const sheet = (/** @type {DressSpot} */ s, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ ox, /** @type {number} */ oy, /** @type {number} */ lift, /** @type {number} */ hex) => {
    const g = new THREE.PlaneGeometry(w, h).translate(ox, oy, lift).rotateZ(s.rot ?? 0);
    if (s.face === 'u') g.rotateX(-Math.PI / 2); else if (s.face === 'n') g.rotateY(Math.PI);
    return tone(g.translate(s.x, s.y, s.z), hex);
  };
  for (const s of spots) {
    if (s.kind === 'pool') { // two steps of one soft blue-green ellipse, brightest at the middle; unlit colour on the floor (the floor's tiles are at 0.02)
      [[1, 0x80cbc0], [0.55, 0xa8e4d3]].forEach(([k, hex], n) => glow.push(tone(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale((s.rx ?? 1) * k, 1, (s.rz ?? 1) * k).translate(s.x, 0.035 + n * 0.006, s.z), hex)));
    } else if (s.kind === 'note' || s.kind === 'clip') {
      const clip = s.kind === 'clip';
      const w = clip ? 0.22 : 0.17 + 0.05 * hash(s.i ?? 0, 7); const h = clip ? 0.3 : 0.2;
      if (clip) { D.push(sheet(s, w + 0.04, h + 0.04, 0, 0, 0.004, COL.wood), sheet(s, 0.1, 0.04, 0, h / 2 + 0.005, 0.01, COL.brass)); }
      D.push(sheet(s, w, h, 0, -(clip ? 0.015 : 0), clip ? 0.009 : 0.004, s.i === 4 || s.i === 7 ? 0xf2e08a : COL.paper));
      for (let n = 0; n < (clip ? 4 : 3); n++) D.push(sheet(s, w * (0.5 + 0.35 * hash((s.i ?? 0) * 5 + n, 8)), 0.011, (hash((s.i ?? 0) * 5 + n, 9) - 0.5) * 0.03, h * (0.26 - n * 0.17) - (clip ? 0.015 : 0), clip ? 0.013 : 0.008, 0x3a4a5a)); // scribble lines
    } else { // a jar on the shelf: glass body (the glass bucket), a brass lid, and a coloured fill, or in a bubbling jar just a specimen so the beads show through
      const j = s.i ?? 0;
      glass.push(tone(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 6, 1, true).translate(s.x, s.y + 0.13, s.z), COL.glass));
      D.push(cy(0.095, 0.095, 0.03, s.x, s.y + 0.26, s.z, COL.brass, 6));
      if (BUBBLING.includes(j)) D.push(cy(0.0, 0.05, 0.1, s.x, s.y + 0.01, s.z, FILL[j], 4));
      else D.push(cy(0.078, 0.078, 0.12 + 0.05 * hash(j, 10), s.x, s.y + 0.01, s.z, FILL[j], 6));
    }
  }
  // the shelf: one board on the wall
  f.push(bx(0.3, 0.04, SHELF.z1 - SHELF.z0 + 0.3, SHELF.x - 0.02, SHELF.y - 0.0, (SHELF.z0 + SHELF.z1) / 2, COL.woodDark));
  // the beads: tiny pale octahedra in the glow bucket, drawn half-way up their climb (labBeadAt moves them)
  const beads = labBeads(low).map((b) => ({ spec: b, g: tone(new THREE.SphereGeometry(BEADS.r, 3, 2).translate(b.x, b.y + BEADS.h * (b.ph - Math.floor(b.ph)) , b.z), 0xdaf6f8) }));
  return { f, D, glass, glow, beads };
}
