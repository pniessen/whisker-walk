// =============================================================================
// RED ROCK DESERT, birds and insects (beauty pass). The nature kit's own birds, insects and plants, coloured and placed for this red-rock desert: a loose flock of three pinyon jays (slate blue, the
// jay that really lives among junipers and sage) working the ground a few metres off the road, one red-tailed hawk circling high over the flats, and butterflies and a bee at two low flower patches
// (orange globemallow spikes, yellow desert marigolds) beside the road. Animals only; nothing sacred, no word. The birds are one kit mesh, the insects another, the flowers two.
// Seeded and clock-driven, no random number, no collider, no light. LOW draws about half, LITE none, reduced motion holds one still frame (and the hawk, which would hang in the sky, is left out).
// Part of the lazy stage (redrockdesertstageb.js, through redrockdesertlife.js); nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';
import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as P from './redrockdesertplan.js';
import * as LP from './redrockdesertlifeplan.js';

/** The pinyon jay: slate blue, paler below, a darker head and wing tips; a kit crow that walks and pecks. */
const JAY = Object.freeze({ size: 2.6, colours: [0x5a7aa8, 0x8aa4c8, 0x44608e, 0x2a3a5a], beakColour: 0x1c1c22, legColour: 0x2a2428 });
/** The red-tailed hawk: brown back, pale belly, rufous tail end (the accent zone). */
const HAWK = Object.freeze({ size: 1.4, colours: [0x6a4a34, 0xe8dcc4, 0x5a4030, 0xb4562e], beakColour: 0x2a2620, legColour: 0xc9a74a });
const MARIGOLD = [0xf2c230, 0xf7d04a, 0xe8b020];
const BLOOM = [0xe8742a, 0xf0a050, 0xe05a24]; // globemallow's orange cups
const SPAWN = P.REDROCKDESERT_SPAWN, SPAN = Object.freeze({ minX: -40, maxX: 40, minZ: -20, maxZ: 38 });

/** Spots the animals of the life already use: a flower or a flock keeps clear of them. */
const spots = () => [LP.MOSEY_SPOT, ...LP.JACKRABBIT_SPOTS, ...LP.RAVEN_SPOTS, LP.LIZARD_SPOT, LP.WREN_SPOT, P.JUNIPER_SHADE];
const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ pad) => {
  const pool = P.ROCK_POOL;
  if (x < SPAN.minX || x > SPAN.maxX || z < SPAN.minZ || z > SPAN.maxZ) return false;
  if (x > pool.minX - 3 && x < pool.maxX + 3 && z > pool.minZ - 3 && z < pool.maxZ + 3) return false;
  return !P.redrockdesertColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad) && !spots().some((s) => Math.hypot(x - s.x, z - s.z) < 4);
};
/** Seeded candidates, nearest the spawn first. */
function candidates(/** @type {number} */ salt, /** @type {number} */ n) {
  /** @type {{ x: number, z: number, d: number }[]} */ const out = [];
  for (let i = 0; i < n; i++) {
    const x = Math.round((hash01(i, 1, salt) - 0.5) * 36 * 100) / 100, z = Math.round((38 - hash01(i, 2, salt) * 56) * 100) / 100;
    out.push({ x, z, d: Math.hypot(x - SPAWN.x, z - SPAWN.z) });
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Where the two flower patches are: 2 to 6 m off the road and the side paths, clear of colliders, the pool and the other animals, 7 m apart, the nearest to the spawn first. A pure function of the plan. */
export function bloomSites() {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (const c of candidates(91, 400)) {
    const g = P.pathGap(c.x, c.z);
    if (out.length < 2 && c.d > 7 && c.z < 30 && Math.hypot(c.x - jaySpot().x, c.z - jaySpot().z) > 8 && g > 2 && g < 6 && clear(c.x, c.z, 1.8) && out.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > 7)) out.push({ x: c.x, z: c.z });
  }
  return out;
}

/** Where the jays work the ground: 5 to 10 m off the path, in view from the road a short way up it, clear of everything solid. A pure function of the plan. */
export function jaySpot() {
  for (const c of candidates(37, 400)) {
    const g = P.pathGap(c.x, c.z);
    if (c.d > 12 && c.d < 34 && g > 5 && g < 10 && clear(c.x, c.z, 2.5)) return { x: c.x, z: c.z };
  }
  return { x: 9, z: 12 };
}

/** The flower patches from the kit: an orange globemallow spike and two yellow marigolds at each site. Two kit meshes. */
function makePlants(/** @type {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion: boolean }} */ o) {
  const sites = bloomSites();
  const common = { tier: o.tier ?? null, reducedMotion: o.reducedMotion };
  const ring = (/** @type {number} */ k, /** @type {number} */ seed, /** @type {number} */ r0 = 0.3) => { const a = k * 2.1 + seed * 1.3, d = r0 + 0.35 * hash01(k, seed, 73); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const at = (/** @type {number} */ n, /** @type {(k: number, s: { x: number, z: number }, i: number, d: number[]) => object} */ f, /** @type {number} */ r0) => sites.flatMap((s, i) => Array.from({ length: n }, (_, k) => { const d = ring(k, i, r0); return f(k, { x: s.x + d[0], z: s.z + d[1] }, i, d); }));
  const spikes = makeFlowers({ ...common, head: 'spike', seed: 6, colours: BLOOM, placements: /** @type {Parameters<typeof makeFlowers>[0]["placements"]} */ (at(1, (k, p, i) => ({ ...p, scale: 1.5 + hash01(k, i, 76) * 0.3 }), 0.5)) });
  const gold = makeFlowers({ ...common, head: 'open', seed: 7, colours: MARIGOLD, placements: /** @type {Parameters<typeof makeFlowers>[0]["placements"]} */ (at(2, (k, p, i) => ({ ...p, scale: 2.6 + hash01(k, i, 77) * 0.5 }), 0.25)) });
  return { spikes, gold, sites };
}

/** The jays, the hawk, the butterflies, the bee and their flowers: a few kit meshes. `update(t, cat)` every frame; `dispose()` when the place goes. */
export function createRedrockdesertWings(/** @type {{ parent: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion;
  const j = jaySpot();
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - j.x, z - j.z) < 5 && P.pathGap(x, z) > 3.5 && !P.redrockdesertColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5);
  const flock = [[0, 0, 0.6], [1.5, 0.6, 2.4], [-1.2, 1.4, 4.0]];
  const birds = makeBirds({
    birds: [...flock.map(([dx, dz, yaw]) => ({ kind: /** @type {'crow'} */ ('crow'), x: j.x + dx, z: j.z + dz, y: 0, yaw, look: JAY })), ...(still ? [] : [{ kind: /** @type {'soarer'} */ ('soarer'), x: 8, z: -6, y: 16, look: HAWK }])],
    seed: 43, lean: true, quality, reducedMotion: still, ground: () => 0, ok, name: 'redrockdesert:wings',
  });
  const plants = makePlants({ tier: ctx.tier, reducedMotion: still });
  const sites = plants.sites, tops = sites.map((s) => /** @type {[number, number, number]} */ ([s.x + 0.1, 0.5, s.z]));
  const flies = makeInsects({
    insects: [
      ...[0, 1, 0].map((n, i) => ({ kind: /** @type {'butterfly'} */ ('butterfly'), x: sites[n].x, z: sites[n].z, y: 0.6, scale: 2.4, colours: [...BUTTERFLY_COLOURS[[1, 0, 3][i]]] })),
      ...sites.slice(0, 1).map((s) => ({ kind: /** @type {'bee'} */ ('bee'), x: s.x, z: s.z, y: 0.6, scale: 2.6 })),
    ],
    sites: tops, seed: 9, quality, reducedMotion: still, name: 'redrockdesert:insects',
  });
  const pl = [plants.spikes, plants.gold];
  ctx.parent.add(birds.object, flies.object, ...pl.map((p) => p.object));
  const plTris = pl.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0);
  return {
    info: { triangles: birds.info.triangles + flies.info.triangles + plTris, drawCalls: birds.info.drawCalls + flies.info.drawCalls + pl.reduce((n, p) => n + p.stats.draws, 0) },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); flies.update(t, cat ?? null); for (const p of pl) p.update(t, cat); },
    dispose() { ctx.parent.remove(birds.object, flies.object, ...pl.map((p) => p.object)); birds.dispose(); flies.dispose(); for (const p of pl) p.dispose(); },
  };
}
