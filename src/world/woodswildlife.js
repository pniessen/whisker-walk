import { Vector3 } from 'three';
import { hash01 } from './builder.js';
import { waterGap } from './water.js';
import { segDist } from '../segdist.js';
import { makeAnimals, animalTier } from './natureanimals.js';

// Woods beauty pass: wild animals (the shared nature kit, docs/nature-kit/animals.md). Two red squirrels and a hedgehog, the
// animals that really live in an oak and ferns wood. Each sits 2-3.5 m beside a path (1-2 m from its edge), in the open ground
// where the cat passes: the first squirrel by the spawn path, the second by the road to the clearing, the hedgehog by the east
// path. They are the kit's bodies unchanged, a little larger than life (x1.5) so a child sees them from the path. One mesh, one
// draw call, about 2,400 triangles (LOW: the first squirrel and the hedgehog, about 1,600; LITE: none). No light, no collider,
// nothing see-through. Placement is seeded (hash01), clear of paths, water, trunks, undergrowth, job spots and the fallen log,
// and the kit keeps them there while they move. Self-driven while drawn (onBeforeRender), like the fireflies, so no life stage
// carries it; the cat's spot is taken from the camera (she stands about 3.5 m in front of it). Reduced motion: one still frame.

const SALT = 0x5a11;
const SIZE = 2.2;
// One squirrel at the kit's low detail (490 triangles): the Woods has only about 620 triangles of room under its 70,000 ceiling.
/** The slots: kind, the path segment it sits by (index into WOODS_PATHS), and the stretch of it (0..1) a seeded spot is drawn from. */
const SLOTS = Object.freeze([
  { kind: 'squirrel', seg: 0, t0: 0.15, t1: 0.45 },
]);
const NEAR = 2.6; // nearest to a path's centre line (the path is 3 m wide, so about 1 m from its edge)
const FAR = 3.6; // furthest (2 m from its edge)

/** @typedef {{ x: number, z: number, r: number }} Disc */

/** The kit's tier for a quality word, a rung number or a resolved tier. @param {unknown} q */
export function wildTier(q) {
  const t = /** @type {{ name?: string, rung?: number, bare?: boolean } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return 'high';
  if (t.bare || t.name === 'lite' || t.name === 'bare') return 'lite';
  const byRung = animalTier(t.rung ?? 0);
  return t.name === 'low' && byRung === 'high' ? 'low' : byRung;
}

/**
 * Where an animal may be and go: off every path's tarmac, water, trunk and bush, and clear of the job spots.
 * @param {{ colliders: Disc[], paths: readonly (readonly number[])[], waters: readonly unknown[], keep: readonly (readonly number[])[], bushes?: Disc[] }} w
 */
export function wildFree(w, /** @type {number} */ x, /** @type {number} */ z, pad = 0) {
  if (Math.abs(x) > 46 || Math.abs(z) > 46) return false;
  if (w.paths.some((s) => segDist(x, z, s[0], s[1], s[2], s[3]) < 1.9 + pad)) return false;
  if (w.waters.some((a) => waterGap(a, x, z) < 2.5 + pad)) return false;
  if (w.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7 + pad)) return false;
  if ((w.bushes ?? []).some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6 + pad)) return false;
  return !w.keep.some((k) => Math.hypot(x - k[0], z - k[1]) < 2.5 + pad);
}

/**
 * The three seeded spots, one per slot. @param {Parameters<typeof wildFree>[0]} w
 * @returns {{ kind: string, x: number, z: number, yaw: number }[]}
 */
export function wildSpots(w) {
  /** @type {{ kind: string, x: number, z: number, yaw: number }[]} */
  const out = [];
  SLOTS.forEach((slot, i) => {
    const s = w.paths[slot.seg];
    const len = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1;
    for (let k = 0; k < 80; k++) {
      const t = slot.t0 + (slot.t1 - slot.t0) * hash01(i * 97 + k, 1, SALT);
      const side = hash01(i, 2, SALT) < 0.5 ? -1 : 1, off = NEAR + (FAR - NEAR) * hash01(i * 97 + k, 3, SALT);
      const x = Math.round((s[0] + (s[2] - s[0]) * t - side * off * (s[3] - s[1]) / len) * 100) / 100;
      const z = Math.round((s[1] + (s[3] - s[1]) * t + side * off * (s[2] - s[0]) / len) * 100) / 100;
      if (!wildFree(w, x, z, 0.5) || out.some((o) => Math.hypot(x - o.x, z - o.z) < 6)) continue;
      out.push({ kind: slot.kind, x, z, yaw: hash01(i, 4, SALT) * Math.PI * 2 });
      break;
    }
  });
  return out;
}

/**
 * Adds the animals' one mesh to the scene and returns the kit's group (or null on LITE).
 * @param {import('three').Object3D} scene
 * @param {Parameters<typeof wildFree>[0] & { quality?: unknown, reducedMotion?: boolean }} o
 */
export function addWildAnimals(scene, o) {
  const quality = wildTier(o.quality), still = !!o.reducedMotion;
  if (quality === 'lite') return null;
  const wild = makeAnimals({
    animals: wildSpots(o).map((p) => ({ ...p, scale: SIZE })), seed: 21, quality: 'low', reducedMotion: still,
    ok: (x, z) => wildFree(o, x, z), name: 'woods:wildlife',
  });
  if (!wild.info.count) return null;
  scene.add(wild.object);
  const born = performance.now(), cat = { x: 0, z: 0 }, dir = new Vector3();
  let last = -1;
  /** @param {import('three').Camera} cam */
  const tick = (cam) => {
    const t = still ? 0 : (performance.now() - born) / 1000;
    if (t === last) return;
    last = t;
    cam.getWorldDirection(dir);
    const l = Math.hypot(dir.x, dir.z) || 1;
    cat.x = cam.position.x + 3.5 * dir.x / l; cat.z = cam.position.z + 3.5 * dir.z / l;
    wild.update(t, still ? null : cat);
  };
  if (still) wild.update(0, null);
  else wild.object.traverse((/** @type {import('three').Object3D} */ m) => { if (m.type === 'Mesh') m.onBeforeRender = (/** @type {unknown} */ _r, /** @type {unknown} */ _s, /** @type {import('three').Camera} */ cam) => tick(cam); });
  wild.object.userData.wildlife = { info: wild.info, update: wild.update, animals: wild.animals };
  return wild;
}
