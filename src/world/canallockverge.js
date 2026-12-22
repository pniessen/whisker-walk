// Canal Lock: the towpath's south verge, a meadow bank from the nature kit (src/world/natureplant*.js, docs/nature-kit/plants.md): drifts of mixed grass and flowers (makeMeadow, taller away from the path),
// small drifts of wildflowers in it (buttercups, daisies, clover, purple sprigs and a few thistles at the back) and four field trees drawn on every quality setting (keep: 'all'; their trunks are solid,
// canallockground.js), casting shade on HIGH. Made with the life (it knows the tier and reduced motion) and moved by its clock, like the Tulip Polder's tulips. Eight draw calls on HIGH, about 21,000 triangles (LOW about half, LITE a few hundred).
// Seeded only (a seeded stream and the kit's hash), no clock, no random number. Where it grows is canallockplan.js's VERGE, inVerge and VERGE_TREES.
import * as THREE from 'three';
import { makeMeadow, makeFlowers, makeTreeCrown } from './natureplant.js';
import { mulberry32 } from '../rng.js';
import * as P from './canallockplan.js';
import { CANALLOCK_GROUND } from './canallockground.js';

const gy = (/** @type {number} */ x, /** @type {number} */ z) => CANALLOCK_GROUND.y(x, z);
/** @typedef {{ head: 'open' | 'daisy' | 'sprig' | 'clover' | 'thistle', colours: number[], eye?: number, drifts: number, each: number, back?: boolean, scale?: number }} Drift */
/** The wildflowers by kind: how many drifts, how many plants in each, whether they keep to the back of the bank. */
export const VERGE_FLOWERS = /** @type {readonly Drift[]} */ (Object.freeze([
  { head: 'open', colours: [0xf4d21c, 0xf0c818], eye: 0xcfa012, drifts: 5, each: 7 }, // buttercups
  { head: 'daisy', colours: [0xffffff, 0xfbf6e8], drifts: 4, each: 6 },
  { head: 'clover', colours: [0xd36b9a, 0xf2eef0], drifts: 3, each: 6 },
  { head: 'sprig', colours: [0x9a5cc0, 0xb070c8], drifts: 3, each: 4, back: true, scale: 1.3 }, // purple sprigs in the taller grass at the back
  { head: 'thistle', colours: [0x9a4ab8], drifts: 2, each: 3, back: true },
]));

/** Every wildflower's spot, by kind: drifts of a few plants round a seeded centre on the verge (the back ones in its southern half). */
export function vergeFlowerSpots() {
  const rnd = mulberry32(0x7e26);
  return VERGE_FLOWERS.map((f) => {
    /** @type {{ x: number, z: number, y: number, scale: number }[]} */ const out = [];
    for (let d = 0; d < f.drifts; d++) {
      let cx = 0, cz = 0;
      for (let k = 0; k < 40; k++) {
        cx = P.VERGE.minX + 2 + rnd() * (P.VERGE.maxX - P.VERGE.minX - 4);
        cz = f.back ? 9 + rnd() * 3 : 6.6 + rnd() * 4;
        if (P.inVerge(cx, cz)) break;
      }
      for (let i = 0, k = 0; i < f.each && k < f.each * 6; k++) {
        const a = rnd() * Math.PI * 2, r = 1.3 * Math.sqrt(rnd()), x = cx + Math.cos(a) * r * 1.6, z = cz + Math.sin(a) * r;
        if (!P.inVerge(x, z)) continue;
        out.push({ x, z, y: gy(x, z), scale: (f.scale ?? 1) * (0.85 + rnd() * 0.35) });
        i++;
      }
    }
    return out;
  });
}

/**
 * The verge, built for one walk: { group, update(t, cat), dispose() }. `tier` is the walk's quality (a name or quality.js's tier object), `reducedMotion` holds the wind still.
 * @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx
 */
export function createVerge(ctx) {
  const group = new THREE.Group();
  group.name = 'canallock:verge';
  const common = { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const spots = vergeFlowerSpots();
  const parts = [
    makeMeadow({ ...common, area: P.VERGE, ok: P.inVerge, count: 150, back: [0, 1], edge: 1.4, seed: 11, y: gy, colours: [0xf4d21c, 0xf6f4ee, 0xc98ad0, 0xd36b9a], grass: 0x5c8c42 }),
    ...VERGE_FLOWERS.map((f, i) => makeFlowers({ ...common, head: f.head, colours: f.colours, eye: f.eye, placements: spots[i], seed: 20 + i })),
    makeTreeCrown({ ...common, kind: 'broadleaf', keep: 'all', shadow: true, seed: 31, placements: P.VERGE_TREES.map((t) => ({ x: t.x, z: t.z, y: gy(t.x, t.z) - 0.02, scale: t.s })), colours: [0x5a8a44, 0x6c9a4e, 0x4a7a3a] }),
  ];
  for (const p of parts) group.add(p.object);
  return {
    group,
    /** The kit's own count per part: tufts or plants drawn, triangles each, draw calls. */
    stats: () => parts.map((p) => ({ name: p.object.name, ...p.stats })),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { group.remove(p.object); p.dispose(); } },
  };
}
