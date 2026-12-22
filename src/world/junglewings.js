// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS, BIRDS AND INSECTS. Built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md), coloured and placed for a lowland rainforest clearing.
//   BIRDS (what a Neotropical forest edge really has, with the macaws and the toucan the lodge already keeps in the crowns): a loose group of three blue-grey tanagers working the low growth east of
//   the arrival lane (soft blue-grey, deeper blue wings and tail: the commonest garden bird of that forest), two tinamous walking the leaf litter west of the moss pool (round, brown, short-tailed ground
//   birds), and a swallow-tailed kite circling high over the clearing (white below, black wings and a deeply forked tail). Ground birds stand, look, peck and hop; the cat sets them looking and then
//   fluttering off a few metres, and they come back; the kite ignores her.
//   INSECTS: a blue morpho, an orange julia and a sulphur butterfly, and a honey bee, all on the wildflowers of jungleundergrowth.js (their own spots, at the height of the bloom).
// Two draw calls (the birds' one mesh, the insects' one mesh), about 3,900 triangles on HIGH, no light, no collider, no shadow pass, nothing see-through, no glowing dots. Seeded only (mulberry32), the
// walk's own clock, reduced motion holds the kit's one pleasant frame, LOW draws about half (every other bird and insect), LITE none. Lazy story stage (junglestagestory.js) only.
// =============================================================================
import { mulberry32 } from '../rng.js';
import * as P from './jungleplan.js';
import { flowerSpots } from './jungleundergrowth.js';

export const WINGS = Object.freeze({ seed: 0x6a77696e, soar: 11, flowerH: 0.24, triCap: 4000 });

/** Blue-grey tanager: soft blue-grey, a paler belly, blue wings and tail. */
export const TANAGER = Object.freeze({ size: 1.0, colours: [0x6a8fc6, 0x9db8da, 0x6f93c8, 0x2f62b8], beakColour: 0x4a5560, legColour: 0x3a3a3e });
/** Tinamou: a deep round body, small head, short tail, mottled brown. */
export const TINAMOU = Object.freeze({ size: 0.95, belly: 1.55, girth: 0.085, head: 0.024, neck: 0.03, legLen: 0.075, tail: Object.freeze({ len: 0.05 }), beak: Object.freeze({ len: 0.03, depth: 0.012, curve: 0.25, wide: 1 }),
  colours: [0x7a5c3c, 0xb59a74, 0x7d6a58, 0x4a3a2a], beakColour: 0x6b5a48, legColour: 0xa68a6a });
/** Swallow-tailed kite: white head and underside, black back, wings and a deeply forked tail. */
export const KITE = Object.freeze({ size: 1.1, colours: [0x1d1f26, 0xf4f4f0, 0xf4f4f0, 0x1a1c22], tail: Object.freeze({ len: 0.34, fork: 1, width: 0.05 }), beakColour: 0x2a2a2e, legColour: 0x2a2a2e });
const BUTTERFLIES = Object.freeze([[0x3f7de0, 0x161a2a, 0xf4efe0], [0xe8742a, 0x2a1810, 0xf4efe0], [0xf3d84a, 0x6b5a1e, 0xe8742a]]);

/** The arrival lane's centre line (the spawn, the ring, the walk to the lodge's steps). */
const LANE = [[0, 38, 0, 28], [0, 28, -6, 20], [-6, 20, -6, 16]];
const laneDist = (/** @type {number} */ x, /** @type {number} */ z) => {
  let best = 1e9;
  for (const [ax, az, bx, bz] of LANE) { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t))); }
  return best;
};
/** True where a bird may stand, walk and land: inside the walk, off the lane, the ring, the pool's water, the signpost, the lodge, the river, every collider. Pure. */
export function birdOk(/** @type {number} */ x, /** @type {number} */ z, solid = P.jungleColliders()) {
  if (!P.clearOf(x, z, 0.4) || laneDist(x, z) < 2.6) return false;
  if (Math.hypot(x - P.MOSS_POOL.x, z - P.MOSS_POOL.z) < P.MOSS_POOL.r + 0.6) return false;
  return !solid.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.6);
}

/** @param {number} cx @param {number} cz @param {number} r @param {() => number} rnd @param {{ x: number, z: number }[]} others @param {number} gap */
function spot(cx, cz, r, rnd, others, gap, solid = P.jungleColliders()) {
  for (let i = 0; i < 80; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, x = Math.round((cx + Math.cos(a) * d) * 100) / 100, z = Math.round((cz + Math.sin(a) * d) * 100) / 100;
    if (birdOk(x, z, solid) && !others.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) return { x, z };
  }
  return { x: cx, z: cz };
}

/** The birds' places, seeded: the tanagers 6 to 9 m east of the lane, the tinamous 8 to 10 m west of the pool, the kite over the clearing. Pure. */
export function birdPlaces(solid = P.jungleColliders()) {
  const rnd = mulberry32(WINGS.seed ^ 0x31);
  /** @type {{ kind: string, x: number, z: number, y: number, yaw: number, scale: number, look: object }[]} */
  const out = [];
  /** @type {{ x: number, z: number }[]} */ const used = [];
  const add = (/** @type {string} */ kind, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ r, /** @type {object} */ look, /** @type {number} */ scale, /** @type {number} */ gap) => {
    const p = spot(cx, cz, r, rnd, used, gap, solid); used.push(p);
    out.push({ kind, x: p.x, z: p.z, y: P.jungleY(p.x, p.z), yaw: rnd() * Math.PI * 2, scale, look });
  };
  for (let i = 0; i < 3; i++) add('songbird', 6.9, 29.2, 1.5, TANAGER, 3.0, 1.1); // the loose group of three
  for (let i = 0; i < 2; i++) add('crow', -15.5, 29, 1.8, TINAMOU, 2.6, 1.6); // two tinamous (the kit's round ground bird)
  out.push({ kind: 'soarer', x: 2, z: 24, y: P.jungleY(2, 24) + WINGS.soar, yaw: 0, scale: 3.0, look: KITE });
  return out;
}

/** The flower heads the insects visit: the wildflowers of the undergrowth pass, at the height of the bloom. Pure. */
export function flowerSites(solid = P.jungleColliders()) {
  return flowerSpots(undefined, solid).map((f) => /** @type {number[]} */ ([f.x, f.y + WINGS.flowerH * f.scale * 0.95, f.z]));
}

/** The insects' places: each on its own flower (spread through the list so LOW's every second one keeps a mix). Pure. */
export function insectPlaces(sites = flowerSites()) {
  const kinds = /** @type {const} */ (['butterfly', 'bee', 'butterfly', 'butterfly']);
  if (!sites.length) return [];
  let b = 0;
  return kinds.map((kind, i) => {
    const s = sites[(i * 3 + 1) % sites.length];
    return { kind, x: s[0], z: s[2], y: s[1], scale: kind === 'bee' ? 2.6 : 3.6, colours: kind === 'bee' ? undefined : [...BUTTERFLIES[b++ % BUTTERFLIES.length]] };
  });
}

/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** `ctx` = { scene, tier, reducedMotion }. Returns { birds, insects, ready, update(t, cat), dispose() }; the kit loads lazily, so birds and insects are null until `ready` resolves; LITE draws none. */
/** @param {{ scene: import('three').Scene, tier?: string | { bare?: boolean, rung?: number }, reducedMotion?: boolean }} ctx */
export function createJungleWings({ scene, tier, reducedMotion = false }) {
  const rung = !tier ? 0 : typeof tier === 'string' ? (tier === 'lite' ? 7 : tier === 'low' ? 3 : 0) : tier.bare ? 7 : (tier.rung ?? 0);
  const self = /** @type {{ birds: ReturnType<typeof import('./naturebirds.js').makeBirds> | null, insects: ReturnType<typeof import('./natureinsects.js').makeInsects> | null, ready: Promise<void>, update: (t: number, cat?: CatSpot) => void, dispose: () => void }} */ ({ birds: null, insects: null, ready: Promise.resolve(), update() {}, dispose() {} });
  if (rung >= 6) return self;
  let gone = false;
  self.ready = Promise.all([import('./naturebirds.js'), import('./natureinsects.js')]).then(([{ makeBirds, birdTier }, { makeInsects }]) => {
    if (gone) return;
    const quality = birdTier(rung);
    const solid = P.jungleColliders();
    const birds = makeBirds({ birds: /** @type {never} */ (birdPlaces(solid)), seed: 41, quality, lean: true, reducedMotion, ground: P.jungleY, ok: (x, z) => birdOk(x, z, solid), name: 'jungle:birds' });
    const sites = flowerSites(solid);
    const insects = makeInsects({ insects: insectPlaces(sites), sites, seed: 23, quality, reducedMotion, name: 'jungle:insects' });
    scene.add(birds.object, insects.object); self.birds = birds; self.insects = insects;
  });
  self.update = (t, cat) => { const c = cat ?? undefined; self.birds?.update(t, c); self.insects?.update(t, c); };
  self.dispose = () => { gone = true; for (const k of [self.birds, self.insects]) if (k) { scene.remove(k.object); k.dispose(); } self.birds = null; self.insects = null; };
  return self;
}
