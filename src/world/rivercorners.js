import * as THREE from 'three';
import { Tris, dressMesh, bothSidesLit, smoothstep } from './dressing.js';
import { makeFern } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import {
  COL, mix, shade, vnoise, surface, mossAt, paintMoss, logBody, bracket, toadstool, lump,
} from './rivercornerparts.js';

// The River's nature corners (the owner's beauty pass, 2026-12-22): three small scenes a child can name, 2 to 3 m from the paths, each one big thing, a few middle things, a few tiny finds.
//   1. THE ALDER LOG (arrival view, north side): a fallen alder trunk, moss painted into its bark, a sawn end with growth rings, bracket fungi on the path side, a toadstool trio, ferns at both ends.
//   2. THE MOSSY STUMP (arrival view, south side): a flared stump, a wren's nest of twigs and moss in the dish of its top with three speckled eggs, two brackets, toadstools and a fern at its foot.
//   3. THE RIVER BOULDERS (long path, south side): a mossy boulder with two smaller stones, an empty snail shell on one, toadstools and a fern between them.
// Wet marsh woods really have all of these together: alder and willow logs and stumps rot where the ground is damp, bracket fungi and toadstools come with them, ferns root in their shade, wrens nest in stumps, river stones wear moss.
// One merged vertex-coloured mesh ('natureCorners', no cast, no collider) plus one kit fern draw. Seeded (hash01), nothing is drawn from Math.random. HIGH full, LOW the same places in coarser shapes with fewer finds, LITE none.
// The ferns are the nature kit's (still under reduced motion, the wind only when update() is called).

/** The three corners: where they stand. Never within CLEAR of a path, water, a find, a tree or the spawn (test/river.contract.test.js checks; this file must not import river.js, that would join its import cycle). */
export const CORNERS = Object.freeze({
  log: Object.freeze({ a: [37.0, 36.2], b: [34.0, 37.0], r0: 0.34, r1: 0.25 }),
  stump: Object.freeze({ x: 39.0, z: 43.0, r: 0.42, h: 0.64 }),
  stones: Object.freeze({ x: 17.7, z: 40.2 }),
});
export const CORNER_FERNS = Object.freeze([[35.0, 35.7], [33.0, 36.5], [17.1, 40.9]].map((p) => Object.freeze(p)));
export const MAX_CORNER_TRIANGLES = 2500;
/** Small round colliders under the log, the stump and the boulders (0.25 to 0.5 m), so the cat walks round them. */
export const CORNER_COLLIDERS = Object.freeze([
  { x: 36.5, z: 36.35, r: 0.4 }, { x: 35.5, z: 36.6, r: 0.4 }, { x: 34.5, z: 36.9, r: 0.4 }, { x: 39.0, z: 43.0, r: 0.45 },
  { x: 17.7, z: 40.2, r: 0.5 }, { x: 18.75, z: 40.9, r: 0.5 }, { x: 16.75, z: 39.65, r: 0.4 },
  // the ferns (soft, but her paws would stand in them): one small round each
  { x: 35.0, z: 35.7, r: 0.5 }, { x: 33.0, z: 36.5, r: 0.5 }, { x: 17.1, z: 40.9, r: 0.5 },
].map((c) => Object.freeze(c)));

/** @param {Tris} t @param {boolean} hi */
function addLog(t, hi) {
  const L = CORNERS.log, salt = 61;
  const g = logBody(t, [...L.a], [...L.b], L.r0, L.r1, salt, hi ? 12 : 7, hi ? 8 : 4);
  const face = (/** @type {number} */ u) => { const ang = u * Math.PI * 2; return [Math.cos(ang) * g.sx, 0, Math.cos(ang) * g.sz]; }; // sideways, out of the bark
  const shelves = hi ? [[0.3, 0.5, 0.17], [0.36, 0.42, 0.12], [0.62, 0.48, 0.14], [0.74, 0.53, 0.1]] : [[0.3, 0.47, 0.16], [0.62, 0.47, 0.13]];
  for (const [v, u, R] of shelves) {
    const p = g.at(v, u), n = face(u);
    const nl = Math.hypot(n[0], n[2]);
    bracket(t, p, [n[0] / nl, 0, n[2] / nl], [g.ax, 0, g.az], R, salt + Math.round(v * 10));
  }
  // a broken-off branch stub on the top, near the thin end
  const stubAt = g.at(0.58, 0.3), up = [0, 1, 0];
  void up;
  lump(t, stubAt[0], stubAt[1] + 0.02, stubAt[2], 0.04, 0.09, 0.04, 6, 3, salt + 3, (p, n) => mix(COL.bark, COL.rot, smoothstep(0.7, 1, n[1])), { wobble: 0.2, flat: 0 });
  if (hi) {
    const cols = [COL.cap, COL.capOrange, COL.capDark];
    [[35.8, 37.5, 0.07, 0.036], [35.6, 37.7, 0.05, 0.028], [36.0, 37.75, 0.06, 0.032]].forEach(([x, z, h, R], i) => toadstool(t, x, 0, z, h, R, cols[i], 0.12 * (i - 1)));
  }
}

/** @param {Tris} t @param {boolean} hi */
function addStump(t, hi) {
  const S = CORNERS.stump, salt = 83, nu = hi ? 12 : 7, nv = hi ? 6 : 3;
  const rAt = (/** @type {number} */ v, /** @type {number} */ u) => {
    const flare = 1 + 0.55 * Math.pow(1 - v, 3) * (0.55 + 0.45 * Math.sin(u * Math.PI * 2 * 4 + 0.8)); // buttress roots at the foot
    const bark = Math.sin(u * Math.PI * 2 * 8 + vnoise(v * 5, u * 3, salt) * 4) * 0.012 + (vnoise(v * 9, u * 8, salt + 2) - 0.5) * 0.03;
    return S.r * flare * (1 + (1 - v) * 0.06) + bark;
  };
  const rim = S.h; // the top is a shallow dish: rim a little higher than the middle
  const P = (/** @type {number} */ u, /** @type {number} */ v) => {
    const ang = u * Math.PI * 2;
    const y = v * S.h - 0.05 + 0.1 * smoothstep(0.7, 1, v) * 0 + (v >= 1 ? 0 : 0);
    const m = mossAt([S.x + Math.cos(ang) * S.r, y, S.z + Math.sin(ang) * S.r], [Math.cos(ang), 0.3, Math.sin(ang)], salt, 0.05);
    const r = rAt(v, u) + m * 0.014 * vnoise(v * 18, u * 10, salt + 1);
    return /** @type {number[]} */ ([S.x + Math.cos(ang) * r, y, S.z + Math.sin(ang) * r]);
  };
  surface(t, nu, nv, P, (p, n) => {
    const w = vnoise(p[0] * 9 + p[2] * 7, p[1] * 12, salt + 2);
    let base = mix(COL.bark, COL.barkPale, smoothstep(0.55, 0.9, w) * 0.6);
    base = mix(base, COL.barkDark, (1 - Math.min(1, p[1] / 0.2)) * 0.35); // damp at the foot
    return paintMoss(base, mossAt(p, n, salt, 0.12), p, salt);
  });
  // the dished top: a ring from the rim in to a hollow, pale cut wood with rings, a mossy fringe
  const top = S.h - 0.05;
  const dish = 2;
  surface(t, nu, dish, (u, w) => {
    const ang = u * Math.PI * 2, rr = rAt(1, u) * (1 - w);
    return /** @type {number[]} */ ([S.x + Math.cos(ang) * rr, top - 0.07 * Math.sin(w * Math.PI * 0.5) * 1 - 0.0, S.z + Math.sin(ang) * rr]);
  }, (p, n, u, w) => {
    const band = Math.floor(w * 7) % 2;
    const wood = mix(band ? COL.wood : COL.ring, COL.heart, 0.35 + 0.3 * vnoise(p[0] * 12, p[2] * 12, salt));
    return paintMoss(mix(COL.rot, wood, smoothstep(0.1, 0.5, w)), mossAt(p, [0, 1, 0], salt + 4, -0.05) * (1 - w * 0.9), p, salt);
  }, { closed: true, dir: [0, 1, 0] });
  void rim;
  // brackets on the path side (north), and the wren's nest in the dish
  for (const [u, v, R] of /** @type {number[][]} */ (hi ? [[0.75, 0.45, 0.15], [0.8, 0.3, 0.11]] : [[0.77, 0.4, 0.13]])) {
    const p = P(u, v), ang = u * Math.PI * 2;
    bracket(t, [p[0], p[1], p[2]], [Math.cos(ang), 0, Math.sin(ang)], [-Math.sin(ang), 0, Math.cos(ang)], R, salt + Math.round(u * 9));
  }
  const nx = S.x + 0.02, nz = S.z - 0.01, ny = top - 0.05, R = 0.15;
  surface(t, hi ? 10 : 6, hi ? 4 : 3, (u, v) => {
    const a = u * Math.PI * 2, b = v * Math.PI * 2, tr = 0.036 * (1 + 0.25 * Math.sin(a * 5 + v * 3));
    const rr = R + Math.cos(b) * tr;
    return /** @type {number[]} */ ([nx + Math.cos(a) * rr, ny + 0.03 + Math.sin(b) * tr * 0.9, nz + Math.sin(a) * rr]);
  }, (p, n, u, v) => {
    const k = vnoise(u * 20, v * 6, salt + 8);
    return mix(mix(COL.twig, COL.twigDark, k), COL.moss, smoothstep(0.55, 0.9, vnoise(u * 7, 3, salt + 9)) * 0.7);
  });
  // lining and three eggs resting in it
  surface(t, hi ? 8 : 5, 1, (u, w) => {
    const a = u * Math.PI * 2, rr = R * (1 - w) * 0.98;
    return /** @type {number[]} */ ([nx + Math.cos(a) * rr, ny + 0.015 + 0.03 * w * 0 - 0.012 * (1 - w) * 0, nz + Math.sin(a) * rr]);
  }, (p) => mix(COL.lining, COL.twig, 0.25 + 0.3 * vnoise(p[0] * 30, p[2] * 30, salt + 10)), { closed: true, dir: [0, 1, 0] });
  const eggs = [[-0.035, -0.02], [0.03, -0.03], [0.0, 0.04]];
  eggs.forEach(([dx, dz], i) => lump(t, nx + dx, ny + 0.043, nz + dz, 0.026, 0.021, 0.021, 6, 4, salt + 20 + i,
    (p) => mix(COL.egg, COL.eggSpot, smoothstep(0.7, 0.9, vnoise(p[0] * 90, p[2] * 90 + p[1] * 40, salt + 30)) * 0.8), { wobble: 0.03, yaw: i * 1.7, flat: 0.2 }));
  if (hi) [[39.7, 42.35, 0.06, 0.03, COL.cap], [39.9, 42.2, 0.045, 0.024, COL.capOrange]].forEach(([x, z, h, R2, c], i) => toadstool(t, /** @type {number} */ (x), 0, /** @type {number} */ (z), /** @type {number} */ (h), /** @type {number} */ (R2), /** @type {number[]} */ (c), 0.1 * i - 0.1));
}

/** @param {Tris} t @param {boolean} hi */
function addStones(t, hi) {
  const { x, z } = CORNERS.stones, salt = 97;
  const paint = (/** @type {number} */ s, /** @type {number} */ bias) => (/** @type {number[]} */ p, /** @type {number[]} */ n) => {
    const grain = vnoise(p[0] * 8 + p[2] * 6, p[1] * 9, s);
    let base = mix(mix(COL.stone, COL.stonePale, grain), COL.stoneWarm, smoothstep(0.6, 0.9, vnoise(p[0] * 3, p[2] * 3, s + 1)) * 0.5);
    base = mix(base, COL.stoneDark, (1 - Math.min(1, Math.max(0, (p[1] - 0.02) / 0.15))) * 0.4 + (1 - Math.min(1, n[1] * 0.5 + 0.5)) * 0.2);
    return paintMoss(base, mossAt(p, n, s, bias), p, s);
  };
  const nu = hi ? 10 : 7, nv = hi ? 5 : 3;
  lump(t, x, 0.24, z, 0.86, 0.52, 0.66, nu, nv, salt, paint(salt, 0.1), { wobble: 0.14, yaw: 0.5, flat: 0.45 });
  lump(t, x + 1.05, 0.12, z + 0.7, 0.4, 0.26, 0.33, hi ? 8 : 6, hi ? 4 : 3, salt + 3, paint(salt + 3, 0.05), { wobble: 0.14, yaw: 1.2, flat: 0.4 });
  lump(t, x - 0.95, 0.09, z - 0.55, 0.3, 0.22, 0.26, hi ? 7 : 5, hi ? 4 : 3, salt + 6, paint(salt + 6, 0.0), { wobble: 0.14, yaw: 2.2, flat: 0.4 });
  if (hi) {
    // an empty snail shell on the small stone: a coiled, banded little dome
    lump(t, x + 1.05, 0.4, z + 0.58, 0.045, 0.036, 0.045, 6, 4, salt + 9, (p, n) => mix(COL.shell, COL.shellBand, smoothstep(0.55, 0.75, Math.sin(Math.atan2(p[2] - (z + 0.58), p[0] - (x + 1.05)) * 3 + p[1] * 90) * 0.5 + 0.5)), { wobble: 0.04, flat: 0.15 });
    [[x + 0.6, z + 1.15, 0.06, 0.032, COL.cap]].forEach(([px, pz, h, R, c], i) => toadstool(t, /** @type {number} */ (px), 0, /** @type {number} */ (pz), /** @type {number} */ (h), /** @type {number} */ (R), /** @type {number[]} */ (c), 0.12 * i));
  }
}

/**
 * The corners as { mesh, ferns, update, dispose }. `quality` is a tier name or a tier object, `reducedMotion` holds the ferns still. LITE returns nothing to draw.
 * @param {import('three').Object3D} scene @param {unknown} quality @param {boolean} [reducedMotion]
 */
export function addRiverCorners(scene, quality, reducedMotion = false) {
  const tier = tierName(/** @type {import("./natureplantbase.js").TierLike} */ (quality));
  if (tier === 'lite') return { mesh: null, ferns: null, update() {}, dispose() {} };
  const hi = tier === 'high';
  const t = new Tris();
  addLog(t, hi); addStump(t, hi); addStones(t, hi);
  const mesh = dressMesh([t.geometry()], { name: 'natureCorners', side: THREE.DoubleSide });
  mesh.userData.noContactShadow = true;
  bothSidesLit(mesh.material);
  scene.add(mesh);
  const spots = hi ? CORNER_FERNS : CORNER_FERNS.filter((_, i) => i % 2 === 0);
  const ferns = makeFern({ placements: spots.map(([x, z], i) => ({ x, z, scale: 0.9 + 0.12 * (i % 2) })), seed: 5, tier, reducedMotion });
  ferns.object.name = 'natureCornerFerns';
  scene.add(ferns.object);
  return {
    mesh,
    ferns,
    update(/** @type {number} */ time, /** @type {{ x: number, z: number } | undefined} */ cat) { ferns.update(time, cat); },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); scene.remove(ferns.object); ferns.dispose(); },
  };
}
void shade;

/**
 * Pays for the corners: the River's reed mesh loses its fifth blade (8 triangles) on `count` clumps,
 * spread evenly over the bed. Placement is untouched; those clumps keep four blades.
 * @param {THREE.Mesh} reeds a mesh from reedBed (5 blades of 24 indices per clump)
 * @param {number} count how many clumps lose a blade
 */
export function thinReeds(reeds, count) {
  const idx = reeds.geometry.index;
  if (!idx) return reeds;
  const clumps = Math.floor(idx.count / 120);
  /** @type {number[]} */
  const keep = [];
  for (let c = 0; c < clumps; c++) {
    const drop = Math.floor(((c + 1) * count) / clumps) > Math.floor((c * count) / clumps);
    for (let i = c * 120; i < c * 120 + (drop ? 96 : 120); i++) keep.push(idx.getX(i));
  }
  reeds.geometry.setIndex(keep);
  return reeds;
}
