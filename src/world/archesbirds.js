// =============================================================================
// ARCHES, birds and insects (beauty pass). The nature kit's own birds, insects and plants, coloured and placed for this desert: two ravens working the ground beside the flats path, a canyon wren (rufous, white throat,
// long bill) at the first fin's north end where its song is heard, and two painted-lady-and-sulphur butterflies over desert globemallow (orange spikes) beside grey-green sage-like shrubs, the low plants that really grow in
// slickrock pockets where the rain collects. The birds are one kit mesh, the butterflies another, the shrubs a third and the spikes a fourth. Seeded, clock-driven, no
// random number, no collider, no light. LOW draws about half, LITE none, reduced motion holds one pleasant frame. Part of the lazy stage (archesstageb.js); nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';
import { makeGrassClump, makeFlowers } from './natureplantflora.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { hash01 } from './hashmath.js';
import * as P from './archesplan.js';
import * as LP from './archeslifeplan.js';

const BLOOM = [0xe8742a, 0xf0a050, 0xe05a24]; // globemallow's orange cups
/** The ravens: the kit's walking crow, glossy blue-black. */
const RAVEN = Object.freeze({ size: 2.1, colours: [0x1d1c26, 0x25242e, 0x1d1c26, 0x101016], beakColour: 0x15151a, legColour: 0x15151a });
/** The canyon wren: rufous back and belly, a grey head, a clean white throat (the pale head zone), a long thin bill, a cocked tail. */
const WREN = Object.freeze({ size: 1.5, beak: { len: 0.05, depth: 0.011, curve: 0.25 }, tail: { len: 0.12, width: 0.04 }, colours: [0x8a4e2c, 0xa5593a, 0xa8a090, 0x5a3622], beakColour: 0x4a3a30, legColour: 0x3a2c26 });

/** The mounds' places: beside the first path and the rain dishes, clear of paths, colliders and crust, spaced apart. A pure function of the plan. */
export function bloomSites() {
  const cols = P.archesColliders(), gardens = P.crustGardens(), dishes = P.potholes();
  const free = (/** @type {number} */ x, /** @type {number} */ z) => {
    const g = P.pathGap(x, z);
    return g > 1.6 && g < 5 && x > P.ARCHES_BOUNDS.minX + 4 && x < P.ARCHES_BOUNDS.maxX - 4 && z > P.ARCHES_BOUNDS.minZ + 4 && z < P.ARCHES_BOUNDS.maxZ - 4
      && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.2) && !gardens.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 2.5) && !dishes.some((d) => Math.hypot(x - d.x, z - d.z) < d.across / 2 + 0.9);
  };
  /** @type {{ x: number, z: number }[]} */ const cand = [];
  for (let i = 0; i < 60; i++) { // along the landing path and the flats, where the rain runs off
    const t = hash01(i, 1, 71), x = -40 + 20 * t + (hash01(i, 2, 71) - 0.5) * 12, z = 28 - 20 * t + (hash01(i, 3, 71) - 0.5) * 12;
    if (free(x, z)) cand.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
  }
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (const c of cand) if (out.length < 4 && out.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > 5)) out.push(c);
  return out;
}

/** Where the two ravens work the ground: beside the pothole-flats path, a few metres off it, clear of colliders, crust and rain dishes. A pure function of the plan (the first free spot scanning the path's length). */
export function ravenSpot() {
  const cols = P.archesColliders(), gardens = P.crustGardens(), dishes = P.potholes();
  for (let i = 0; i < 40; i++) {
    const t = 0.3 + 0.015 * i, side = i % 2 ? 1 : -1, x = -22 + 22 * t + side * 0.6, z = 12 + 4 * t + side * 3.3;
    const g = P.pathGap(x, z);
    if (g > 2 && g < 4.5 && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 2) && !gardens.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 3) && !dishes.some((d) => Math.hypot(x - d.x, z - d.z) < d.across / 2 + 1.5)) return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  }
  return { x: -9, z: 18 };
}

/** The low desert plants, from the nature kit's plant builders, at the bloom sites: a grey-green sage-like shrub (blackbrush and sagebrush are what grow in slickrock pockets) and tall spikes of orange globemallow standing by it. Two kit meshes. */
function makePlants(/** @type {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion: boolean }} */ o) {
  const sites = bloomSites().slice(0, 3);
  const common = { tier: o.tier ?? null, reducedMotion: o.reducedMotion };
  // Open tufts, not mounds: thin dry-green grass leaves (galleta and Indian ricegrass grow like this in slickrock pockets), two small clumps spread round each site with gaps between, no higher than the cat's back.
  const ring = (/** @type {number} */ k, /** @type {number} */ seed) => { const a = k * 2.4 + seed, d = 0.35 + 0.5 * hash01(k, seed, 73); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const tufts = makeGrassClump({ ...common, seed: 5, blade: 0x9aa066, dry: 0.35, placements: sites.flatMap((s, i) => [0, 1].slice(0, i === 2 ? 1 : 2).map((k) => { const [dx, dz] = ring(k, i); return { x: s.x + dx, z: s.z + dz, scale: 1.2 + hash01(k, i, 72) * 0.4, yaw: k * 1.7 }; })) });
  const spikes = makeFlowers({ ...common, head: 'spike', seed: 6, colours: BLOOM, placements: sites.slice(0, 2).flatMap((s, i) => [0].map((k) => { const [dx, dz] = ring(k + 5, i + 3); return { x: s.x + dx, z: s.z + dz, scale: 0.8 + hash01(k, i, 76) * 0.25 }; })) }); // slim orange globemallow spikes among the tufts, about 0.5 m
  return { shrubs: tufts, spikes };
}

/** The raven, the wren and the butterflies: two kit meshes. `update(t, cat)` every frame; `dispose()` when the place goes. */
export function createArchesWings(/** @type {{ parent: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion;
  const cols = P.archesColliders(), w = LP.WREN_SPOTS[0], r = ravenSpot();
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => (Math.hypot(x - w.x, z - w.z) < 3.5 || Math.hypot(x - r.x, z - r.z) < 4) && P.pathGap(x, z) > 0.8 && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.3);
  const birds = makeBirds({
    birds: [{ kind: 'songbird', x: w.x, z: w.z, y: 0, yaw: 2.2, look: WREN }, ...[[0, 0, 0.6], [1.3, 0.7, 2.4]].map(([dx, dz, yaw]) => ({ kind: /** @type {'crow'} */ ('crow'), x: r.x + dx, z: r.z + dz, y: 0, yaw, look: RAVEN }))],
    seed: 41, quality, reducedMotion: still, ground: () => 0, ok, name: 'arches:wings',
  });
  const plants = makePlants({ tier: ctx.tier, reducedMotion: still });
  const sites = bloomSites().slice(0, 3);
  const flies = makeInsects({
    insects: sites.slice(0, 2).map((s, i) => ({ kind: /** @type {'butterfly'} */ ('butterfly'), x: s.x, z: s.z, y: 0.8, scale: 1.8, colours: [...BUTTERFLY_COLOURS[i === 0 ? 0 : 1]] })),
    sites: sites.map((s) => [s.x, 0.55, s.z]), seed: 9, quality, reducedMotion: still, name: 'arches:butterflies',
  });
  ctx.parent.add(birds.object, flies.object, plants.shrubs.object, plants.spikes.object);
  const pl = [plants.shrubs, plants.spikes], plTris = pl.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0);
  return {
    info: { triangles: birds.info.triangles + flies.info.triangles + plTris, drawCalls: birds.info.drawCalls + flies.info.drawCalls + pl.reduce((n, p) => n + p.stats.draws, 0) },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); flies.update(t, cat ?? null); for (const p of pl) p.update(t, cat); },
    dispose() { ctx.parent.remove(birds.object, flies.object, plants.shrubs.object, plants.spikes.object); birds.dispose(); flies.dispose(); for (const p of pl) p.dispose(); },
  };
}
