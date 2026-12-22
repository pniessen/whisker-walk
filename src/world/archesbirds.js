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

/** The globemallow mounds, merged into the world's own 'dry' mesh: a low grey-green leafy dome, and orange cups standing clear above it on grey-green stems (the plant's real habit: spikes of cups over a low clump). */
export function drawBloom(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  bloomSites().slice(0, 3).forEach((s, i) => {
    const k = 1 + hash01(i, 5, 72) * 0.3;
    for (const [dx, dz, rr] of [[0, 0, 0.5], [0.38, 0.12, 0.3]]) kit.put('dry', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(rr * k, 0), s.x + dx * k, 0.03, s.z + dz * k, { sy: 0.4, yaw: i + dx * 5 }), MOUND, 0.7 + dx), { noCast: true }); // two overlapping leafy domes
    for (let b = 0; b < 3; b++) { // three flower spikes: a thin stem, and three orange blossoms up its top third, the lowest the biggest
      const a = hash01(i, b, 73) * Math.PI * 2, r = Math.sqrt(hash01(i, b, 74)) * 0.3 * k, h = 0.6 + hash01(i, b, 76) * 0.35, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
      kit.put('dry', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.012, 0.022, h, 3), x, h / 2, z), 0x7d8c62, 0.3), { noCast: true });
      for (let c = 0; c < 3; c++) kit.put('dry', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.1 - c * 0.02, 0), x + (c % 2 - 0.5) * 0.04, h - 0.05 - c * 0.11 + 0.22, z, { sy: 0.85, yaw: c + b }), BLOOM[(b + c) % 3], 0.3), { noCast: true });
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
  const sites = bloomSites().slice(0, 3);
  const flies = makeInsects({
    insects: sites.slice(0, 2).map((s, i) => ({ kind: /** @type {'butterfly'} */ ('butterfly'), x: s.x, z: s.z, y: 0.8, scale: 1.8, colours: [...BUTTERFLY_COLOURS[i === 0 ? 0 : 1]] })),
    sites: sites.map((s) => [s.x, 0.55, s.z]), seed: 9, quality, reducedMotion: still, name: 'arches:butterflies',
  });
  ctx.parent.add(birds.object, flies.object);
  return {
    info: { triangles: birds.info.triangles + flies.info.triangles, drawCalls: birds.info.drawCalls + flies.info.drawCalls },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); flies.update(t, cat ?? null); },
    dispose() { ctx.parent.remove(birds.object, flies.object); birds.dispose(); flies.dispose(); },
  };
}
