// Scent Meadow: the living green, all from the shared nature kit (natureplant*.js; docs/nature-kit/plants.md). The long grass (one meadow of tufts that sway in the wind and part round the cat),
// drifts of daisies, poppies and cornflowers (centred on the plan's seeded flower spots), the great oak (keep: 'all', so it is never bare), the hawthorn (a C of blossoming shrubs round the nest
// hollow) and a lumpy hedge along the boundary with a shrub on it here and there. Seeded only; LOW draws about half, LITE the oak, a few tufts and the bare hedge. Lazy: stage b only.
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { makeShrub, makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';
import * as P from './scentmeadowplan.js';
import { trailGap, TRAMPLE_R } from './scentmeadowtrailplan.js';
import { mulberry32 } from '../rng.js';
import { OAK_LIMBS, limbTip } from './scentmeadowoak.js';

const AREA = Object.freeze({ minX: -37.2, maxX: 37.2, minZ: -32.2, maxZ: 32.2 });
const KEEP_OUT = Object.freeze([
  { x: P.LOG.x, z: P.LOG.z, r: 2.9 }, { x: P.OAK.x, z: P.OAK.z, r: 1.6 }, { x: P.RUG.x, z: P.RUG.z, r: 2.2 }, { x: P.BASKET.x, z: P.BASKET.z, r: 0.9 },
  ...P.HAYCOCKS.map((h) => ({ x: h.x, z: h.z, r: 2 })), { x: P.HAWTHORN.x, z: P.HAWTHORN.z, r: 5.2 }, { x: P.GATE.x, z: P.GATE.z, r: 4 },
]);
/** Is (x, z) open meadow where long grass may stand: off the mown path (and its edge) and the three scent trails' lines (trampled low: the prints lie flat and tall grass would hide them), off every landmark's footprint and inside the hedge. */
export function grassOk(/** @type {number} */ x, /** @type {number} */ z) {
  return x > AREA.minX && x < AREA.maxX && z > AREA.minZ && z < AREA.maxZ && P.pathGap(x, z) > 0.55 && trailGap(x, z) > TRAMPLE_R && !KEEP_OUT.some((k) => Math.hypot(x - k.x, z - k.z) < k.r);
}

// the great oak: a main crown 12 m high and two lower lobes so the dome is full, not a few clusters on branches
const OAK_CROWNS = Object.freeze([
  { x: P.OAK.x, z: P.OAK.z, scale: P.OAK.h / 4.2, yaw: 0.6 },
  { x: P.OAK.x + 0.5, z: P.OAK.z - 0.3, y: 3.4, scale: 3.0, yaw: 2.1 },
  { x: P.OAK.x - 0.5, z: P.OAK.z + 0.3, y: 3.0, scale: 2.8, yaw: 4.0 },
]);
/** The oak's wide, low leaf masses: one over the end of each heavy limb (scentmeadowoak.js) and a few between them higher up, so the crown is a broad field-oak dome 15 m across, its underside about 4.5 m up. */
export function oakLeafMasses() {
  const tips = OAK_LIMBS.map((l, i) => ({ ...limbTip(l), y: limbTip(l).y - 1.3, scale: 2.7 + (i % 3) * 0.25, yaw: i * 1.3 }));
  const between = OAK_LIMBS.map((l, i) => { const a = l.a + 0.6; return { x: P.OAK.x + Math.cos(a) * 2.4, z: P.OAK.z + Math.sin(a) * 2.4, y: 7.6 + (i % 2) * 0.6, scale: 2.5, yaw: i * 2.1 }; });
  return [...tips, ...between].map((p) => ({ ...p, x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2) }));
}
const OAK_GREENS = [0x47693a, 0x587c44, 0x3c5e33];
const GRASS_GREEN = 0x6f9a3e, HEDGE_GREENS = [0x4f7a42, 0x5f8a4a, 0x467040], HAW_GREENS = [0x55803f, 0x66934a, 0x4a7539];
const DAISY = [0xffffff, 0xf6f2e4], POPPY = [0xd83a24, 0xe5482b, 0xc92e1e], CORN = [0x4a6fd0, 0x5c7fe0, 0x3e5cc0];

/** The flower drifts: the plan's seeded spots, each a loose cluster of one kind (daisies, poppies, cornflowers in turn), a few of the next kind mixed in at its edge. @returns {{ daisy: Placement[], poppy: Placement[], corn: Placement[] }} */
export function flowerDrifts() {
  const rnd = mulberry32(0x5ca17), out = /** @type {{ daisy: Placement[], poppy: Placement[], corn: Placement[] }} */ ({ daisy: [], poppy: [], corn: [] });
  const kinds = /** @type {const} */ (['daisy', 'poppy', 'corn', 'daisy', 'corn', 'poppy']);
  P.meadowFlowers().forEach((c, i) => {
    const n = 10 + Math.floor(rnd() * 5), r0 = 1.5 + rnd() * 0.8;
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r0, x = +(c.x + Math.cos(a) * d).toFixed(2), z = +(c.z + Math.sin(a) * d).toFixed(2);
      if (!grassOk(x, z)) continue;
      const kind = d > r0 * 0.7 && rnd() < 0.4 ? kinds[(i + 1) % kinds.length] : kinds[i % kinds.length];
      out[kind].push({ x, z, scale: (0.9 + rnd() * 0.6) * (kind === 'corn' ? 1.15 : 1.4) });
    }
  });
  return out;
}
/** @typedef {{ x: number, z: number, scale?: number, colour?: number }} Placement */

/** The shrubs of the hawthorn: a C round the hollow (open to the east, where the nest is). */
export function hawthornShrubs() {
  const H = P.HAWTHORN, out = /** @type {Placement[]} */ ([]);
  for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + (i / 8) * Math.PI; out.push({ x: H.x - 1 + Math.cos(a) * 4.2, z: H.z + Math.sin(a) * 2.6, scale: 1.55 + (i % 3) * 0.12 }); } // the round back, west
  for (const sx of [-0.4, 1.6, 3]) for (const sz of [-1, 1]) out.push({ x: H.x + sx, z: H.z + sz * 2.55, scale: 1.45 });
  out.push({ x: H.x - 2.4, z: H.z, scale: 1.7 });
  return out.filter((p) => Math.hypot(p.x - (H.x + 2), p.z - H.z) > 1.3);
}

/** The boundary hedge's shrubs: one every 2.8 m round the box, the gate's gap left open. */
export function hedgeShrubs() {
  const L = P.BOUNDARY.line, X = P.BOUNDARY.lineX, out = /** @type {Placement[]} */ ([]), step = 2.8;
  for (let x = -X; x <= X; x += step) { out.push({ x, z: -L, scale: 1.9 }); if (Math.abs(x) > P.GATE.w / 2 + 1) out.push({ x, z: L, scale: 1.9 }); }
  for (let z = -L + step; z < L; z += step) { out.push({ x: -X, z, scale: 1.9 }); out.push({ x: X, z, scale: 1.9 }); }
  return out.map((p, i) => ({ ...p, x: +(p.x + ((i * 7) % 5 - 2) * 0.12).toFixed(2), scale: (p.scale ?? 1) * (0.85 + ((i * 3) % 5) * 0.08) }));
}

/** Hedgerow trees standing just outside the hedge, a few to a side (none behind the gate's lane), so the meadow's rim is not one flat green wall. */
export function hedgeTrees() {
  const L = P.BOUNDARY.line + 3.5, X = P.BOUNDARY.lineX + 3.5;
  const spots = [[-27, -L], [-9, -L - 1.5], [9, -L], [27, -L - 1], [X, -18], [X + 1, 4], [X, 22], [-X, -6], [-X - 1, 15], [-22, L], [21, L + 1]];
  return spots.map(([x, z], i) => ({ x, z, yaw: i * 1.9, scale: +(1.7 + ((i * 5) % 7) * 0.12).toFixed(2) }));
}

/** The kit's pieces in the scene; `update(t, cat)` and `dispose()`. `quality` is a tier name or quality.js's tier object. */
export function drawPlants(/** @type {import('three').Scene} */ scene, { quality = /** @type {unknown} */ ('high'), reducedMotion = false } = {}) {
  const tier = /** @type {'high' | 'low' | 'lite'} */ (tierName(/** @type {never} */ (quality))), base = { tier, reducedMotion };
  const fl = flowerDrifts();
  const parts = [
    makeMeadow({ ...base, seed: 7, area: AREA, ok: grassOk, count: 5600, edge: 2.2, height: 1.3, grass: GRASS_GREEN, flowers: 0.3, colours: [0xf4f1e6, 0xf2d23c, 0xd9a0d8, 0xf0a0b8], back: [0, -1], near: 21 }),
    makeFlowers({ ...base, seed: 11, head: 'daisy', placements: fl.daisy, colours: DAISY, near: 26 }),
    makeFlowers({ ...base, seed: 12, head: 'open', petals: 6, eye: 0x1d1a18, placements: fl.poppy, colours: POPPY, near: 26 }),
    makeFlowers({ ...base, seed: 13, head: 'thistle', placements: fl.corn, colours: CORN, near: 26 }),
    makeTreeCrown({ ...base, seed: 3, kind: 'broadleaf', placements: [...OAK_CROWNS], colours: OAK_GREENS, trunk: 0x5a4632, keep: 'all', shadow: true }),
    makeShrub({ ...base, seed: 4, colours: OAK_GREENS, placements: oakLeafMasses(), keep: 'all', shadow: true }),
    makeShrub({ ...base, seed: 5, blossom: true, colours: HAW_GREENS, placements: hawthornShrubs(), keep: 'all', shadow: true }),
    makeShrub({ ...base, seed: 9, colours: HEDGE_GREENS, placements: hedgeShrubs(), keep: 'all' }),
    makeTreeCrown({ ...base, seed: 14, kind: 'broadleaf', placements: hedgeTrees(), colours: [0x4e7440, 0x5d8248, 0x43683a], trunk: 0x56442f, keep: 'all' }),
  ];
  const LABELS = ['meadow', 'daisy', 'poppy', 'corn', 'oak', 'oakleaves', 'hawthorn', 'hedgeshrub', 'hedgetree'];
  parts.forEach((p, i) => { // each kit mesh is named for this place (the solid-props check reads the names; the instanced geometry sits at the origin, the plants are matrices)
    p.object.name = 'scentmeadow:plants' + i;
    for (const c of p.object.children) if (c.name.startsWith('natureplant:')) c.name = 'scentmeadow:' + LABELS[i] + (c.name.endsWith(':shadow') ? 'shade' : '');
    scene.add(p.object);
  });
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
