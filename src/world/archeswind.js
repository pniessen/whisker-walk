// ARCHES beauty pass: WIND AND MOTION (lazy: loaded with the life, never at start-up). A breeze crosses the slickrock and what stands there answers it: the juniper and pinyon crowns heave and settle
// in slow gusts that travel across the place (archesplants.js, the nature kit's own shader at a larger lean), and the sandy pockets beside the paths now hold Indian ricegrass, the airy bunchgrass of
// the Colorado Plateau's sand (with a few pale seed-heads on hair-thin stalks), which leans and nods in the same gusts. One instanced draw, built from the kit's mesher and assembler
// (natureplantgeo.js, natureplantbase.js): a vertex sway in the shader, roots fixed, tips leading, so nothing a collider, a perch or a job stands on moves. No new collider, no light, no see-through layer.
// Seeded only (hash01 of the place), no random number, no clock of its own (the walk's time comes in through update). Reduced motion holds the kit's one still frame; LOW keeps half the tufts, LITE none.
import * as THREE from 'three';
import { createMesher, rgb, lerp3, stream, arc, byHeight } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import * as P from './archesplan.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Tuft */

const STRAW = 0x8e8a4e, GOLD = 0xd9c887, SEED = 0xeadfc2;
/** The most tufts, and where they may stand: this far (metres) from a path's edge (a child sees them from the path, the path stays clear), and this far from any solid thing. */
export const RICEGRASS = Object.freeze({ max: 16, nearPath: 0.9, farPath: 3.6, clear: 1.1, cell: 4.5 });

/** Where Indian ricegrass grows: in loose bunches of two or three on the open sand beside the paths, never on a path, a collider, a crust garden, a pothole, a point of interest or the arrival. Pure and seeded by place. */
export function ricegrassSpots() {
  const B = P.ARCHES_BOUNDS, solids = P.archesColliders(), holes = P.potholes();
  /** @param {number} x @param {number} z */
  const free = (x, z) => {
    if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
    const gap = P.pathGap(x, z);
    if (gap < RICEGRASS.nearPath || gap > RICEGRASS.farPath) return false;
    if (Math.hypot(x - P.ARCHES_SPAWN.x, z - P.ARCHES_SPAWN.z) < 4) return false;
    for (const s of solids) if (Math.hypot(x - s.x, z - s.z) < s.r + RICEGRASS.clear) return false;
    for (const g of P.CRUST_GARDENS) if (Math.hypot(x - g.x, z - g.z) < g.r + 1.8) return false;
    for (const h of holes) if (Math.hypot(x - h.x, z - h.z) < h.across / 2 + 0.8) return false;
    for (const p of P.ARCHES_POIS) if (Math.hypot(x - p.x, z - p.z) < 2.2) return false;
    return true;
  };
  /** @type {Tuft[]} */ const out = [];
  const cells = [];
  for (let cx = B.minX; cx < B.maxX; cx += RICEGRASS.cell) for (let cz = B.minZ; cz < B.maxZ; cz += RICEGRASS.cell) cells.push([cx, cz]);
  cells.sort((a, b) => hash01(a[0], a[1], 301) - hash01(b[0], b[1], 301) || a[0] - b[0] || a[1] - b[1]); // the same order every time, scattered over the place
  for (const [cx, cz] of cells) {
    if (out.length >= RICEGRASS.max) break;
    const x0 = cx + hash01(cx, cz, 302) * RICEGRASS.cell, z0 = cz + hash01(cx, cz, 303) * RICEGRASS.cell;
    const n = 2 + Math.floor(hash01(cx, cz, 304) * 2); // a bunch of two or three
    for (let k = 0; k < n && out.length < RICEGRASS.max; k++) {
      const a = hash01(cx, cz, 310 + k) * 6.283, d = k ? 0.7 + hash01(cx, cz, 320 + k) * 0.6 : 0;
      const x = Math.round((x0 + Math.cos(a) * d) * 100) / 100, z = Math.round((z0 + Math.sin(a) * d) * 100) / 100;
      if (!free(x, z)) continue;
      out.push(Object.freeze({ x, z, scale: Math.round((1.7 + hash01(x, z, 330) * 0.7) * 1000) / 1000, yaw: Math.round(hash01(x, z, 331) * 6283) / 1000 }));
    }
  }
  return out;
}

/** The one prototype tuft (scale 1 is about 0.65 m): a full fan of fine arching blades from the root, and three hair-thin stalks that bow over and carry a pale, airy seed-head. About 100 triangles. */
export function ricegrassGeometry() {
  const m = createMesher(), rnd = stream(77), H = 0.8;
  for (let i = 0; i < 10; i++) { // the blades: long, thin, arching over, straw at the root and gold at the tip
    const a = (i / 10) * 6.283 * 1.618 + rnd() * 0.5, h = 0.42 + rnd() * 0.3, lean = h * (0.4 + rnd() * 0.5), r = 0.02 + rnd() * 0.05, dx = Math.cos(a), dz = Math.sin(a);
    m.ribbon(arc(h, lean, dx, dz, 4, dx * r, dz * r), (t) => 0.05 * (1 - t * t * 0.96) + 0.003, [-dz, dx], rgb(STRAW, 0.5 + rnd() * 0.15), lerp3(rgb(STRAW, 1.25), rgb(GOLD, 1), 0.75), byHeight(H));
  }
  for (let i = 0; i < 3; i++) { // the seed stalks: tall, thin, bowing over, each with a feathery head of pale seeds
    const a = i * 2.1 + rnd(), h = H * (0.92 + rnd() * 0.16), lean = 0.14 + rnd() * 0.14, dx = Math.cos(a), dz = Math.sin(a), stem = arc(h, lean, dx, dz, 4, dx * 0.02, dz * 0.02);
    m.ribbon(stem, (t) => 0.013 * (1 - t * 0.5), [-dz, dx], rgb(STRAW, 0.9), rgb(GOLD, 0.95), byHeight(H));
    const top = stem[3];
    for (let k = 0; k < 2; k++) { // two fine seed-branches fanned out from the stalk's top
      const b = a + (k - 0.5) * 1.1, bx = Math.cos(b), bz = Math.sin(b);
      m.ribbon([top, [top[0] + bx * 0.06, top[1] + 0.08, top[2] + bz * 0.06], [top[0] + bx * 0.11 + dx * 0.03, top[1] + 0.11, top[2] + bz * 0.11 + dz * 0.03]], (t) => 0.045 * (1 - t * 0.6), [-bz, bx], rgb(GOLD, 1), rgb(SEED, 1.05), byHeight(H));
    }
  }
  return m.build();
}

/** Ricegrass as one kit result ({ object, update(t, cat), dispose() }, one draw). @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o */
export function makeRicegrass(o) {
  const tier = tierName(o.tier), spots = tier === 'lite' ? [] : ricegrassSpots();
  if (!spots.length) return { object: new THREE.Group(), update() {}, dispose() {}, stats: { count: 0, trianglesEach: 0, draws: 0 } };
  return assemble({ placements: spots.map((s) => ({ x: s.x, z: s.z, scale: s.scale, yaw: s.yaw })), seed: 9, tier, reducedMotion: !!o.reducedMotion, geometry: ricegrassGeometry(), kind: 'arches-ricegrass', amp: 0.34, push: 0.1, reach: 0.7, colours: [0xffffff] });
}

/** Wraps the life's maker so the ricegrass comes and goes with the life, on its clock. @template {{ tier?: unknown, reducedMotion?: boolean }} C @template {{ group: THREE.Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withWind(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const grass = makeRicegrass({ tier: /** @type {import('./natureplantbase.js').TierLike} */ (ctx?.tier), reducedMotion: !!ctx?.reducedMotion });
    life.group.add(grass.object);
    return {
      ...life,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
        life.update(dt, t, cat);
        grass.update(t, cat);
      },
      dispose() {
        life.group.remove(grass.object);
        grass.dispose();
        life.dispose();
      },
    };
  };
}
