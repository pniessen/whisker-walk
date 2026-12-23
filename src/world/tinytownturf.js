// Tiny Town's model-railway turf: the felt painted as scatter flock (the nature kit's painter, laid onto the felt mesh, so no new draw), and the table's dressing:
// sponge bushes, tiny white fences and flower dots, merged by bucket in the toy kit. Stage b only (tinytownstageb.js); every spot is seeded, so the table is the same every time.
import * as THREE from 'three';
import { makePaintedGround, makeGroundDressing } from './natureground.js'; // the kit's one door: importing its parts directly left natureground-*.js a 40-byte stub
import { mulberry32 } from '../rng.js';
import * as P from './tinytownplan.js';
import { paint, place, slab } from './tinytownkit.js';

const B = P.TINYTOWN_BOUNDS;
const POND = P.POND;
/** The distance to the pond's edge (negative inside it). */
const pondGap = (/** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(POND.minX - x, x - POND.maxX), dz = Math.max(POND.minZ - z, z - POND.maxZ);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
};

/** The turf's recipe: flock in four greens near the felt, lighter grass-mix patches and darker moss tufts, a straw verge worn along the paths, damp moss at the pond. */
export const TINYTOWN_TURF = Object.freeze({
  ground: /** @type {const} */ ('turf'), box: B, size: 512, seed: 61, key: 'tinytown',
  colours: Object.freeze([0x7fa060, 0x6c9450, 0x90b068, 0x78a05a]),
  paths: P.PATHS, water: pondGap, patches: 1.2,
  zones: Object.freeze([
    { near: /** @type {const} */ ('noise'), within: 0.62, ground: /** @type {const} */ ('meadow'), colour: 0x9fbf6a, amount: 0.55, scale: 9 }, // lighter grass-mix patches
    { near: /** @type {const} */ ('noise'), within: 0.7, ground: /** @type {const} */ ('moss'), colour: 0x5b8a46, amount: 0.5, scale: 5 }, // darker coarse-turf tufts
    { near: /** @type {const} */ ('path'), from: 0.1, within: 1.2, ground: /** @type {const} */ ('straw'), colour: 0xb8b070, amount: 0.3, wobble: 0.7 }, // a sun-faded edge to every painted path
  ]),
});

/** Paints the felt (the scene's ground mesh that is not a trail) as flock; null if there is none. */
export function paintTinytownTurf(/** @type {THREE.Scene} */ scene) {
  const felt = /** @type {THREE.Mesh | undefined} */ (scene.children.find((c) => /** @type {THREE.Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return felt ? makePaintedGround({ ...TINYTOWN_TURF, onto: felt, grain: 0.5 }) : null;
}

/** Adds the painted turf's tier to the life and disposes the turf with it (as alpineground.js withGround does). @template {{ dispose: () => void }} T */
export function withTurf(/** @type {T} */ life, /** @type {{ tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintTinytownTurf>} */ turf) {
  turf?.setTier(/** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier));
  const done = life.dispose;
  life.dispose = () => { turf?.dispose(); done.call(life); };
  return life;
}

const SOLID = P.tinytownColliders();
/** True where a piece of radius r may stand: on the table, off every path, the rails, the pond and every collider, clear of the stations and the start. */
function free(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (x < B.minX + 1.5 || x > B.maxX - 1.5 || z < B.minZ + 1.5 || z > B.maxZ - 1.5) return false;
  if (P.pathGap(x, z) < r + 0.4 || P.loopGap(x, z) < r + 0.9 || pondGap(x, z) < r + 0.6) return false;
  if (Math.hypot(x - P.TINYTOWN_SPAWN.x, z - P.TINYTOWN_SPAWN.z) < 3) return false;
  if (P.STATIONS.some((s) => Math.hypot(x - s.x, z - s.z) < 4.5)) return false;
  return !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3);
}

const SPONGE = [0x4f7f3c, 0x5f9446, 0x6e9f4c, 0x44703a]; // sponge-foam greens, a little darker than the flock so they stand off it
const DOTS = [0xe0503c, 0xf2c94a, 0xf4f0e6, 0x6f8fe0, 0xe88ab4];

/** Seeded sponge bushes (clumps of two or three foam balls), white picket runs beside the paths, and flower dots in small drifts. */
export function drawTurfDressing(/** @type {ReturnType<typeof import('./tinytownkit.js').createKit>} */ kit, /** @type {THREE.Material} */ m) {
  const rnd = mulberry32(611);
  const ball = new THREE.IcosahedronGeometry(1, 0);
  let bushes = 0;
  for (let t = 0; t < 900 && bushes < 46; t++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = B.minZ + rnd() * (B.maxZ - B.minZ), r = 0.35 + rnd() * 0.3;
    if (!free(x, z, r + 0.4)) continue;
    bushes++;
    const n = 2 + (rnd() < 0.5 ? 1 : 0), hex = SPONGE[(bushes + (rnd() < 0.3 ? 1 : 0)) % SPONGE.length];
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, s = r * (k === 0 ? 1 : 0.6 + rnd() * 0.25), off = k === 0 ? 0 : r * 0.8;
      const g = ball.clone().scale(s, s * (0.75 + rnd() * 0.2), s);
      kit.put('sponge', m, place(paint(g, hex), x + Math.cos(a) * off, s * 0.6, z + Math.sin(a) * off, rnd() * 6));
    }
  }
  ball.dispose();
  drawFences(kit, m, rnd);
  const dot = new THREE.OctahedronGeometry(0.06, 0);
  let drifts = 0;
  for (let t = 0; t < 900 && drifts < 40; t++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = B.minZ + rnd() * (B.maxZ - B.minZ);
    if (!free(x, z, 0.6)) continue;
    drifts++;
    const hex = DOTS[drifts % DOTS.length];
    for (let k = 0; k < 7; k++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.7;
      kit.put('dots', m, place(paint(dot.clone(), hex), x + Math.cos(a) * d, 0.08 + rnd() * 0.05, z + Math.sin(a) * d, 0), { noCast: true });
    }
  }
  dot.dispose();
}

const GRASS = [0x7aa85a, 0x8fb862, 0x6a9a4e, 0xa8b46a]; // static-grass greens, with a dry tuft now and then
/** Model-railway static grass: a few dozen seeded tufts and pebbles on the turf (the nature kit's dressing, its own module), one unshadowed mesh. */
export function drawStaticGrass(/** @type {THREE.Scene} */ scene) {
  const rnd = mulberry32(613);
  /** @type {import('./naturegrounddress.js').DressPlacement[]} */ const spots = [];
  for (let t = 0; t < 1500 && spots.length < 90; t++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = B.minZ + rnd() * (B.maxZ - B.minZ);
    if (!free(x, z, 0.3)) continue;
    spots.push({ x, z, y: 0.02, kind: spots.length % 3 === 2 ? 'pebble' : 'tuft', scale: 0.7 + rnd() * 0.5, yaw: rnd() * 6 });
  }
  const grass = makeGroundDressing({ placements: spots, tuftColours: GRASS, seed: 613 });
  grass.object.name = 'tinytown:grass';
  scene.add(grass.object);
  return grass;
}

/** Short white picket runs along the paths' verges (a post every 0.4 m and two rails), only where the whole run is clear. */
function drawFences(/** @type {ReturnType<typeof import('./tinytownkit.js').createKit>} */ kit, /** @type {THREE.Material} */ m, /** @type {() => number} */ rnd) {
  let runs = 0;
  for (const g of P.PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let s = 2; s + 3 < len; s += 5 + rnd() * 3) {
        const side = rnd() < 0.5 ? -1 : 1, off = g.w / 2 + 0.55, run = 2 + rnd() * 1.4;
        const ox = -uz * side * off, oz = ux * side * off;
        const x0 = ax + ux * s + ox, z0 = az + uz * s + oz, x1 = x0 + ux * run, z1 = z0 + uz * run;
        let ok = true;
        for (let q = 0; q <= 1.001 && ok; q += 0.25) ok = free(x0 + (x1 - x0) * q, z0 + (z1 - z0) * q, 0.15);
        if (!ok || rnd() < 0.35) continue;
        runs++;
        const yaw = Math.atan2(-uz, ux), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        kit.put('fences', m, slab(mx, 0.1, mz, run, 0.05, 0.04, 0xf4efe2, yaw), { noCast: true });
        kit.put('fences', m, slab(mx, 0.21, mz, run, 0.05, 0.04, 0xf4efe2, yaw), { noCast: true });
        const posts = Math.max(2, Math.round(run / 0.4));
        for (let p = 0; p <= posts; p++) kit.put('fences', m, slab(x0 + (x1 - x0) * (p / posts), 0, z0 + (z1 - z0) * (p / posts), 0.06, 0.32, 0.06, 0xfbf7ec, yaw), { noCast: true }); // the fences are thin: no shadow, one caster fewer
      }
    }
  }
  return runs;
}
