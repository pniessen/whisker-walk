// THE LONG HILL: BIRDS AND INSECTS (beauty pass). Built from the nature kit (docs/nature-kit/birds.md): naturebirds.js (two ground birds) and natureinsects.js (butterflies and a dragonfly), two merged meshes, two draw calls.
//   a large-billed crow (the black crow of Japanese hills and village edges; it walks and pecks about the tea-house yard, bigger beak than a rook's)
//   a brown-eared bulbul (the grey-brown hill songbird with the rust patch behind the eye: it hops about the verge of the first climb)
//   two butterflies: a swallowtail-yellow one and a cabbage white, "puddling" at the damp earth edges of the path (no wild flowers grow on this hill, so the sites are the path's own verge)
//   one red dragonfly (an autumn darter) hunting along the bamboo grove's edge
// Why these: hill cedars, bamboo and a tea house are the setting of a Japanese hill village; crows, bulbuls, yellow swallowtails, whites and red darters are the commonest birds and insects there.
// Seeded placement only (hash01 of the place; no random draw), clear of the paths, the colliders, the groves and the spawn; the kit's own clock-driven motion; reduced motion holds the kit's still frame; LOW draws half, LITE none.
// Nothing here is solid, lit, glowing or see-through. Part of the lazy stage (hillpathstageb.js wraps the life slot with addBirdsAndInsects); nothing runs at start-up.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The large-billed crow: black with a heavy, deep, curved beak and a rounded tail. */
const CROW = Object.freeze({ size: 2.1, beak: { len: 0.085, depth: 0.03, curve: 0.3, wide: 0.9 }, tail: { len: 0.15, width: 0.07 }, colours: [0x1e2026, 0x30323a, 0x1b1c22, 0x14151a], beakColour: 0x1a1a1d, legColour: 0x222226 });
/** The brown-eared bulbul: grey-brown back, pale grey belly, a rust cheek (the head colour carries it), dark beak. */
const BULBUL = Object.freeze({ size: 2.4, beak: { len: 0.02, depth: 0.0075 }, tail: { len: 0.1, width: 0.032 }, colours: [0x7b746a, 0xcfcbc2, 0x7d6354, 0x4d453d], beakColour: 0x2b2622, legColour: 0x4a3f38 });
const YELLOW_SWALLOWTAIL = Object.freeze([0xf0d24a, 0x2a2418, 0xe8742a]);
const WHITE = Object.freeze([0xf5f3ea, 0x23201c, 0x23201c]);

/** The tiers: 'lite' (bare, or the game's rung 6 and over, the kit's own rule), 'low' (half), else 'high'. */
export function birdLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare) return 'lite';
  const t = birdTier(tier.rung ?? 0);
  if (t === 'high' && (tier.name === 'low' || tier.shadows === false)) return 'low';
  return t;
}

const B = P.HILLPATH_BOUNDS;
const blockers = () => P.hillPathColliders().filter((c) => c.r > 0.2); // trunks, rocks, tea house, bell and bench (the gate feet are thin: the path test covers them)
/** Where a bird or an insect may be: inside the hill, off the paths, off every collider and the bamboo groves, clear of the spawn. */
export function birdsOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }[]} */ hard = blockers()) {
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 4 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < 0.9) return false;
  const G = P.VISIBLE_GROVE;
  if (x > G.minX - 1 && x < G.maxX + 1 && z > G.minZ - 1 && z < G.maxZ + 1) return false;
  if (Math.hypot(x - P.HIDDEN_GROVE.x, z - P.HIDDEN_GROVE.z) < P.HIDDEN_GROVE.r + 1) return false;
  if (Math.hypot(x - P.HILLPATH_SPAWN.x, z - P.HILLPATH_SPAWN.z) < 3) return false;
  return !hard.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}

/** The nearest allowed spot to an anchor, searched outward in a seeded spiral (the same answer every time). */
function homeNear(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ salt, /** @type {{ x: number, z: number, r: number }[]} */ hard) {
  for (let i = 0; i < 400; i++) {
    const r = Math.sqrt(i) * 0.45, a = hash01(ax + i, az, salt) * Math.PI * 2;
    const x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r;
    if (birdsOk(x, z, hard) && birdsOk(x + 1.2, z, hard) && birdsOk(x - 1.2, z, hard) && birdsOk(x, z + 1.2, hard) && birdsOk(x, z - 1.2, hard)) return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  }
  return { x: ax, z: az };
}

/** The pieces' plan: the two birds' homes, the insects' homes and the damp verge sites they visit. Pure data; the same every time. */
export function birdsPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, birds: [], insects: [], sites: [] };
  const hard = blockers();
  const crow = homeNear(-3, 58, 11, hard), bulbul = homeNear(9, 55, 12, hard);
  const birds = [
    { kind: 'crow', ...crow, yaw: 2.2, look: CROW },
    { kind: 'songbird', ...bulbul, yaw: -1.1, look: BULBUL },
  ];
  /** @type {number[][]} */ const sites = [];
  for (let leg = 0; leg < 3; leg++) { // the damp earth just off the first three legs of the climb: a butterfly's puddling spots
    const [ax, az, bx, bz] = P.PATHS[0].segs[leg], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let k = 1; k <= 5; k++) {
      const t = k / 6, side = hash01(leg, k, 21) < 0.5 ? -1 : 1, off = P.PATHS[0].w / 2 + 0.9 + hash01(leg, k, 22) * 0.6;
      const x = ax + (bx - ax) * t + nx * off * side, z = az + (bz - az) * t + nz * off * side;
      if (birdsOk(x, z, hard)) sites.push([Math.round(x * 100) / 100, Math.round((terrainY(x, z) + 0.1) * 100) / 100, Math.round(z * 100) / 100]);
    }
  }
  const at = (/** @type {number} */ i) => sites[i % Math.max(1, sites.length)] ?? [8, 0.1, 54];
  const insects = /** @type {import('./natureinsects.js').InsectPlace[]} */ ([
    { kind: 'butterfly', x: at(2)[0], z: at(2)[2], y: at(2)[1], scale: 3.2, colours: [...YELLOW_SWALLOWTAIL] },
    { kind: 'butterfly', x: at(7)[0], z: at(7)[2], y: at(7)[1], scale: 2.8, colours: [...WHITE] },
    { kind: 'dragonfly', x: 10.5, z: 40, y: terrainY(10.5, 40) + 0.9, scale: 2.4 },
  ]);
  return { level, birds, insects, sites };
}

/** Adds the birds and insects to a life object (hillpathlife.js's) by chaining update and dispose onto it and keeping every other member. LITE adds nothing. */
export function addBirdsAndInsects(/** @type {{ group: import('three').Group, update?: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const level = birdLevel(ctx?.tier);
  if (!ctx?.scene || level === 'lite') return life;
  const plan = birdsPlan(level), still = !!ctx.reducedMotion;
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => terrainY(x, z), hard = blockers();
  const flock = makeBirds({ birds: plan.birds.map((b) => ({ ...b, y: terrainY(b.x, b.z) })), seed: 31, quality: level, reducedMotion: still, ground, ok: (x, z) => birdsOk(x, z, hard), name: 'hillpath:birds' });
  const bugs = makeInsects({ insects: plan.insects, sites: plan.sites, seed: 17, quality: level, reducedMotion: still, name: 'hillpath:insects' });
  for (const o of [flock.object, bugs.object]) {
    o.traverse((/** @type {import('three').Object3D} */ m) => { m.castShadow = false; m.receiveShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); });
    ctx.scene.add(o);
  }
  let T = 0, done = false;
  flock.update(0, undefined);
  bugs.update(0, undefined);
  return {
    ...life,
    birds: flock,
    insects: bugs,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update?.(dt, t, cat);
      if (!still) T += Math.min(dt, 0.1);
      flock.update(T, still ? undefined : cat); // a still frame never reacts to the cat
      bugs.update(T, still ? undefined : cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      ctx.scene.remove(flock.object, bugs.object);
      flock.dispose();
      bugs.dispose();
    },
  };
}
