// =============================================================================
// DUNE OASIS, BEAUTY PASS (big plants): THE OASIS SHRUBS. Tamarisk and oleander, the tall shrubs that really grow at a desert spring beside date palms, built from the shared nature kit's makeShrub
// (docs/nature-kit/plants.md): grey-green tamarisk lumps, and oleander with pale pink blossom. Planted in loose clumps of one to three in the gaps between the palms, a few metres off the water; never
// in the pool, never at the beach where she drinks, never within reach of a palm, a tent or any collider, never on the arrival court or the camp's floor. Seeded (a stream, no random number), no
// collider of its own (soft, about shoulder high), two draws (tamarisk, oleander), a pleasant still frame in reduced motion, half on LOW, none on LITE (the kit does all three).
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import * as P from './dunesplan.js';
import { makeShrub } from './natureplantshrub.js'; // the shrub module itself, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';

const TAMARISK = Object.freeze([0x6d8f60, 0x7d9c6c, 0x5c7f52]);
const OLEANDER = Object.freeze([0x4f7d48, 0x5f8e50, 0x44703f]);
const BLOSSOM = Object.freeze([0xeaa6b8, 0xf3c5cf, 0xe38aa2]);
const CLUMPS = 3;

/** The shrubs' places: { x, z, scale, kind } (kind 'tamarisk' | 'oleander'). Pure and seeded; clumps of one to three round the pool. */
export function shrubPlan() {
  const rng = mulberry32(0x7a3a);
  const solids = P.dunesColliders();
  /** @type {{ x: number, z: number, scale: number, kind: 'tamarisk' | 'oleander' }[]} */ const out = [];
  /** @param {number} x @param {number} z */
  const clear = (x, z) => !P.inPool(x, z, 0.9) && !solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.95) && !out.some((o) => Math.hypot(x - o.x, z - o.z) < 0.9)
    && P.FLATS.every((f) => f.id === 'pool' || Math.hypot(x - f.x, z - f.z) > f.r) && P.DUNES_POIS.every((q) => Math.hypot(x - q.x, z - q.z) > 2.5);
  let guard = 0; let clumps = 0;
  while (clumps < CLUMPS && guard++ < 400) {
    const a = rng() * Math.PI * 2;
    if (a > 3.7 && a < 5.2) continue; // the open beach on the north-west shore, where she comes down to drink (and the way in)
    const [x, z] = P.shore(a, 1.7 + rng() * 2.4);
    if (!clear(x, z)) continue;
    const n = 1 + Math.floor(rng() * 2.2);
    const kind = clumps % 2 ? 'oleander' : 'tamarisk';
    for (let k = 0; k < n; k++) {
      const q = k === 0 ? [x, z] : [x + (rng() - 0.5) * 2.2, z + (rng() - 0.5) * 2.2];
      if (k > 0 && !clear(q[0], q[1])) continue;
      out.push({ x: Math.round(q[0] * 100) / 100, z: Math.round(q[1] * 100) / 100, scale: Math.round((k === 0 ? 1.5 + rng() * 0.5 : 0.95 + rng() * 0.5) * 100) / 100, kind });
    }
    clumps++;
  }
  return out;
}

/** Both shrub meshes in one group, ready to add to the scene: { object, update(t, cat), dispose(), plan }. `tier` is the walk's tier, `reducedMotion` holds the still frame. */
export function createShrubs(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ o = {}) {
  const plan = shrubPlan();
  const mk = (/** @type {'tamarisk' | 'oleander'} */ kind) => {
    const low = tierName(o.tier) === 'low'; // (LOW keeps every other one first, so it is at most half before the kit thins it again)
    const placements = plan.filter((s) => s.kind === kind).filter((s, i) => !low || i % 2 === 0).map((s, i) => ({ x: s.x, z: s.z, y: P.duneY(s.x, s.z) - 0.05, scale: s.scale, colour: BLOSSOM[i % BLOSSOM.length] }));
    return makeShrub({ placements, colours: [...(kind === 'oleander' ? OLEANDER : TAMARISK)], seed: kind === 'oleander' ? 11 : 5, tier: o.tier, reducedMotion: o.reducedMotion, blossom: kind === 'oleander' });
  };
  const parts = [mk('tamarisk'), mk('oleander')];
  const object = new THREE.Group();
  object.name = 'dunes:shrubs';
  for (const p of parts) object.add(p.object);
  return {
    object,
    plan,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); },
  };
}
