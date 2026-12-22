// LAVENDER VALLEY: THE WILD ANIMALS (a beauty pass). Two kinds that really live in the dry hill country of the south (the Luberon kind): the brown hare, which lies up in the open rows and the rough grass between
// them, and the hedgehog, which comes out of the dry hedges in the warm evening to forage along the track's verge. Three of them in all, built by the shared nature kit (natureanimals.js: one joined body each, calm
// movement, feet on the ground), 1 to 4 m from the cart track or the valley-floor lane where a child walking sees them, on the flat valley floor, off the paths, the stream, the colliders, the drawn rows and the verge's
// plants. They look up at the cat and go a little way off, calmly; they never run, flee or are chased. One draw call. Seeded by hash01 only; nothing here reads a clock or Math.random (the walk's own clock drives them).
// Reduced motion holds the kit's one pleasant still frame. LOW keeps two of the three in leaner bodies, LITE none. Part of the lazy stage (lavenderstageb.js wraps the life slot with addWild; the kit itself is
// stage c, lavenderstagec.js); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { farLevel } from './lavenderfar.js';
import { onRow, firstViewSites } from './lavenderfirst.js';
import { ST } from './lavenderstages.js';

const SALT = 137;
/** What stands where: the kinds (the hedgehog between the two hares), and the stretch of path each keeps beside. [path index, first leg, last leg] */
export const WILD = /** @type {readonly { kind: string, zone: number[], scale: number, off?: number }[]} */ (Object.freeze([
  Object.freeze({ kind: 'hare', zone: [0, 0, 1], scale: 1.45 }), // by the first bend, in view from the spawn
  Object.freeze({ kind: 'hedgehog', zone: [0, 2, 3], scale: 2.2, off: 1.05 }), // on the verge, close to the track so it is seen farther up the track
  Object.freeze({ kind: 'hare', zone: [5, 1, 3], scale: 1.45 }), // on the lane's open grass
]));
/** The look laid over a kind: a warm brown coat that stands out from the dry gold and green grass. */
const LOOKS = /** @type {Record<string, Record<string, unknown>>} */ ({ hare: { colours: [0x9a6a3e, 0xe6d6b8] }, hedgehog: {} });

/** May an animal stand or step at (x, z)? Flat valley floor, 0.5 m off every path, off the stream, the drawn rows, the colliders and the spawn. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z) {
  const ground = wildGround(), B = P.LAVENDER_BOUNDS, sp = P.LAVENDER_SPAWN;
  if (x < B.minX + 3 || x > B.maxX - 3 || z > B.maxZ - 2 || P.terraceAt(x, z)?.id !== 'T1' || ground.y(x, z) !== 0 || Math.abs(x) < P.BED_HW + 1) return false;
  if (P.pathGap(x, z) < 0.5 || P.inStream(x, z) || Math.hypot(x - sp.x, z - sp.z) < 3.4 || Math.abs(z - P.TERRACES[0].minZ) < 6) return false;
  if (P.CROSSINGS.some((c) => Math.abs(c.x - x) < 2.4 && z < c.z + P.RAMP_RUN + 1.5)) return false;
  if ([-1.2, 0, 1.2].some((d) => onRow(x, z + d, ground, wildSolids()))) return false; // a row's mound is wider than its line: stand clear of it
  return !wildSolids().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}
/** @type {ReturnType<typeof P.createLavenderGround> | null} */ let gCache = null;
/** @type {ReturnType<typeof P.lavenderColliders> | null} */ let sCache = null;
function wildGround() { gCache ??= P.createLavenderGround(); return gCache; }
function wildSolids() { sCache ??= P.lavenderColliders(); return sCache; }

/** Where the animals stand, in a fixed order: { kind, x, z, yaw, scale }. Pure: the same every walk. */
export function wildSites() {
  const verge = firstViewSites();
  /** @type {{ kind: string, x: number, z: number, yaw: number, scale: number }[]} */ const out = [];
  WILD.forEach((w, i) => {
    const [pi, l0, l1] = w.zone, g = P.PATHS[pi];
    for (let n = 0; n < 80; n++) {
      const li = l0 + Math.floor(hash01(i, n, SALT) * (l1 - l0 + 1)), [ax, az, bx, bz] = g.segs[Math.min(li, g.segs.length - 1)], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      const along = len * (0.15 + 0.7 * hash01(i, n, SALT + 1)), side = hash01(i, n, SALT + 2) < 0.5 ? -1 : 1, off = g.w / 2 + (w.off ?? 1) + (w.off ? 0.6 : 1.4) * hash01(i, n, SALT + 3);
      const x = Math.round((ax + ux * along - uz * off * side) * 100) / 100, z = Math.round((az + uz * along + ux * off * side) * 100) / 100, gap = P.pathGap(x, z);
      if (gap < 1 || gap > 2.8 || !wildFree(x, z)) continue;
      if (verge.some((v) => Math.hypot(x - v.x, z - v.z) < 1.1) || out.some((o) => Math.hypot(x - o.x, z - o.z) < 6)) continue;
      out.push({ kind: w.kind, x, z, yaw: Math.round(hash01(i, n, SALT + 4) * 628) / 100, scale: w.scale });
      break;
    }
  });
  return out;
}

/** @typedef {Parameters<typeof farLevel>[0]} Tier */
/** The animals a level keeps: all on high, every other one on low, none on lite (the kit does the same by its own quality word). */
export const wildLevel = (/** @type {Tier} */ tier) => (ST.c ? farLevel(tier) : 'lite');

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the wild animals to the valley's life. Returns the same life, grown (`wild` is the kit's group: `object`, `animals`, `info`). */
export function addWild(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, kit = ST.c, level = wildLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  const sites = wildSites();
  const wild = kit && scene && level !== 'lite'
    ? kit.makeAnimals({ animals: sites.map((s) => ({ kind: s.kind, x: s.x, z: s.z, yaw: s.yaw, scale: s.scale, look: LOOKS[s.kind] })), seed: 31, quality: level, reducedMotion: still, ground: (/** @type {number} */ x, /** @type {number} */ z) => wildGround().y(x, z), ok: wildFree, name: 'lavender:wild' })
    : null;
  if (wild && scene) scene.add(wild.object);
  let T = 0;
  const update = life.update, dispose = life.dispose;
  return Object.assign(life, {
    wild,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      update(dt, t, cat);
      if (!wild) return;
      if (!still) T += Math.min(dt, 0.1);
      wild.update(T, cat ?? null);
    },
    dispose() { if (wild) { scene?.remove(wild.object); wild.dispose(); } dispose(); },
  });
}
