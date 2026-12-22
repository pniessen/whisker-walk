// =============================================================================
// ARCHES, birds and insects (beauty pass). The nature kit's own birds and insects, coloured and placed for this desert: a raven riding the wind off the north wall, a canyon wren (rufous, white throat,
// long bill) at the first fin's north end where its song is heard, and two painted-lady-and-sulphur butterflies over desert globemallow, the orange-flowered grey-green mounds that really grow on this
// kind of slickrock where the rain collects. The mounds are drawn into the world's existing 'dry' mesh (no draw call of their own); the birds are one kit mesh and the butterflies another. Seeded, clock-driven, no
// random number, no collider, no light. LOW draws about half, LITE none, reduced motion holds one pleasant frame. Part of the lazy stage (archesstageb.js); nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './archesplan.js';
import * as LP from './archeslifeplan.js';
import * as K from './hollowkit.js';

const MOUND = 0x8a9870, BLOOM = [0xe8742a, 0xf0a050, 0xe05a24]; // grey-green leaves; globemallow's orange cups
/** The raven: the kit's soarer, glossy blue-black with a long wedge tail. */
const RAVEN = Object.freeze({ size: 1.5, colours: [0x1d1c26, 0x25242e, 0x1d1c26, 0x101016], beakColour: 0x15151a, legColour: 0x15151a });
/** The canyon wren: rufous back and belly, a grey head, a clean white throat (the pale head zone), a long thin bill, a cocked tail. */
const WREN = Object.freeze({ size: 1.5, beak: { len: 0.05, depth: 0.011, curve: 0.25 }, tail: { len: 0.12, width: 0.04 }, colours: [0x8a4e2c, 0xa5593a, 0xd9d2c4, 0x5a3622], beakColour: 0x4a3a30, legColour: 0x3a2c26 });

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

/** The globemallow mounds, merged into the world's own 'dry' mesh: a grey-green leafy dome and a dozen-odd orange cups on short stems rising out of it. */
export function drawBloom(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  bloomSites().forEach((s, i) => {
    const k = 0.9 + hash01(i, 5, 72) * 0.35;
    kit.put('dry', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.5 * k, 0), s.x, 0.12, s.z, { sy: 0.7, yaw: i }), MOUND, 0.6), { noCast: true });
    for (let b = 0; b < 8; b++) {
      const a = hash01(i, b, 73) * Math.PI * 2, r = Math.sqrt(hash01(i, b, 74)) * 0.4 * k, y = 0.3 + (1 - r / (0.5 * k)) * 0.22;
      kit.put('dry', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.15, 0.1, 6, 1, true), s.x + Math.cos(a) * r, y, s.z + Math.sin(a) * r, { roll: (hash01(i, b, 75) - 0.5) * 0.6 }), BLOOM[b % 3], 0.4), { noCast: true });
    }
  });
}

/** The raven, the wren and the butterflies: two kit meshes. `update(t, cat)` every frame; `dispose()` when the place goes. */
export function createArchesWings(/** @type {{ parent: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion;
  const cols = P.archesColliders(), w = LP.WREN_SPOTS[0], r = LP.RAVENS[0];
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - w.x, z - w.z) < 3.5 && P.pathGap(x, z) > 0.8 && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.3);
  const birds = makeBirds({
    birds: [{ kind: 'songbird', x: w.x, z: w.z, y: 0, yaw: 2.2, look: WREN }, { kind: 'soarer', x: r.x, z: r.z, y: 9, yaw: 0.6, look: RAVEN }],
    seed: 41, quality, reducedMotion: still, ground: () => 0, ok, name: 'arches:wings',
  });
  const sites = bloomSites();
  const flies = makeInsects({
    insects: sites.slice(0, 2).map((s, i) => ({ kind: /** @type {'butterfly'} */ ('butterfly'), x: s.x, z: s.z, y: 0.5, scale: 1.8, colours: [...BUTTERFLY_COLOURS[i === 0 ? 0 : 1]] })),
    sites: sites.map((s) => [s.x, 0.55, s.z]), seed: 9, quality, reducedMotion: still, name: 'arches:butterflies',
  });
  ctx.parent.add(birds.object, flies.object);
  return {
    info: { triangles: birds.info.triangles + flies.info.triangles, drawCalls: birds.info.drawCalls + flies.info.drawCalls },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); flies.update(t, cat ?? null); },
    dispose() { ctx.parent.remove(birds.object, flies.object); birds.dispose(); flies.dispose(); },
  };
}
