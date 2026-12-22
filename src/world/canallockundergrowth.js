// Canal Lock, beauty pass "undergrowth": the meadow's own low plants, built from the nature kit (docs/nature-kit/plants.md): big tussocks of rough meadow grass and a mixed drift of buttercups, white campion and ragged-robin
// (the three that really grow together on a wet English canal verge). They thicken where the ground is wet and shaded: at the waterline of both banks and in the lee of every pollard willow, thin along the towpath's verge,
// and leave the meadow's open middle bare. Two kit draws (one grass, one flowers), only the plants near the cat are drawn (`near`), they sway on the world's wind and part for her. Seeded only (hash01 of the place); no collider,
// no light. LOW draws about half (the kit's own rule), LITE none, reduced motion holds the kit's still frame. Part of the lazy stage (canallockstageb.js).
import { makeGrassClump, makeFlowers } from './natureplantflora.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, z: number, y: number, scale: number, yaw: number }} Spot */
const B = P.CANALLOCK_BOUNDS;
export const GRASS_COLOURS = Object.freeze([0x6f9a4e, 0x7aa356, 0x628c48]); // the kit's grass takes one `blade` colour per call: these three are the seeds of the three calls' variety
export const FLOWER_COLOURS = Object.freeze([0xf2d84a, 0xf4d03a, 0xf4f1e6, 0xe08bb4]); // buttercup yellow (most), white campion, ragged-robin pink: all cup-shaped, which is what the kit's cupped bloom draws
export const NEAR = 9; // metres: the kit draws only the plants this close to the cat
export const CAPS = Object.freeze({ grass: 8, drifts: 8 }); export const PER_DRIFT = 8, DRIFT_R = 1.7; // plants in the whole place (the ring draws only the few near the cat)
const WILLOWS = P.willows();

/** How much undergrowth (0 to 1) wants to grow at (x, z): wet at the waterline, shaded under the willows, a little along the towpath's verge. */
export function wanting(/** @type {number} */ x, /** @type {number} */ z) {
  let w = 0.2;
  const bankS = z - 2.0, bankN = -8 - z; // distance from the south and north banks of the pounds
  if (x < -8.5 || x > 7.5) { const b = Math.min(Math.abs(bankS), Math.abs(bankN)); if (b < 4) w = Math.max(w, 0.65 * (1 - b / 4)); }
  for (const t of WILLOWS) { const d = Math.hypot(x - t.x, z - t.z); if (d < 4.5) w = Math.max(w, 0.9 * (1 - d / 4.5)); }
  const g = P.pathGap(x, z);
  if (g < 3) w = Math.max(w, 0.22 * (1 - g / 3));
  return w;
}

/** Is (x, z) a place the plants may stand? Clear of every path (with room for a tussock's width), the water, the lock and the terrace walls, the cottage, the shed, the spawn, the colliders and the points of interest. */
function clear(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false; // inside the hedge
  if (P.pathGap(x, z) < 1.1 || P.inWater(x, z)) return false;
  if (z > -8.8 && z < 2.9) return false; // the canal and its stone coping
  if (x > -10.5 && x < 12) return false; // the lock, its lawn and the stairs
  if (Math.hypot(x - P.COTTAGE.x, z - P.COTTAGE.z) < 7 || Math.hypot(x - P.SHED.x, z - P.SHED.z) < 3.5) return false;
  if (Math.hypot(x - P.CANALLOCK_SPAWN.x, z - P.CANALLOCK_SPAWN.z) < 3.5) return false;
  for (const c of G.canalLockSolids()) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.9) return false;
  for (const p of P.CANALLOCK_POIS) if (Math.hypot(x - p.x, z - p.z) < 2.2) return false;
  for (const z2 of P.ZONES) if (z2.id === 'lock' && Math.hypot(x - z2.x, z - z2.z) < z2.r) return false;
  // level ground only: nothing on a stair, a slope or a terrace edge
  const y = G.CANALLOCK_GROUND.y(x, z);
  for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (Math.abs(G.CANALLOCK_GROUND.y(x + dx, z + dz) - y) > 0.05) return false;
  return true;
}

/** @param {number} salt @param {number} cap @param {number} cell @param {number} drift How strongly the plants gather in drifts (0 even, 1 patches). @returns {Spot[]} */
function scatter(salt, cap, cell, drift) {
  /** @type {{ x: number, z: number, y: number, scale: number, yaw: number, rank: number }[]} */
  const cands = [];
  for (let gx = Math.floor(B.minX / cell); gx * cell < B.maxX; gx++) {
    for (let gz = Math.floor(B.minZ / cell); gz * cell < B.maxZ; gz++) {
      const x = (gx + 0.15 + 0.7 * hash01(gx, gz, salt)) * cell, z = (gz + 0.15 + 0.7 * hash01(gx, gz, salt + 1)) * cell;
      const patch = hash01(Math.floor(x / 6), Math.floor(z / 6), salt + 2); // a drift is a 6 m patch that is rich or poor
      const want = wanting(x, z) * (1 - drift + drift * patch * 1.6);
      if (hash01(gx, gz, salt + 3) > want || !clear(x, z)) continue;
      cands.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: G.CANALLOCK_GROUND.y(x, z), scale: 0.85 + 0.5 * hash01(gx, gz, salt + 4), yaw: hash01(gx, gz, salt + 5) * Math.PI * 2, rank: hash01(gx, gz, salt + 6) });
    }
  }
  cands.sort((a, b) => b.rank - a.rank || a.x - b.x || a.z - b.z);
  return cands.slice(0, cap).map(({ x, z, y, scale, yaw }) => ({ x, z, y, scale, yaw }));
}

/** Drift centres along the verges of the meadow path and the towpath (where she walks): alternate sides, a tussock-width off the path's edge. @returns {{ x: number, z: number }[]} */
function verge() {
  /** @type {{ x: number, z: number }[]} */
  const out = [];
  for (let z = 27, i = 0; z > 7; z -= 5.5, i++) out.push({ x: -52 + (i % 2 ? 1 : -1) * (1.2 + 1.9 + hash01(i, 1, 7220)), z: z + hash01(i, 2, 7220) * 2 });
  for (let x = -55, i = 0; x < -11; x += 6.5, i++) out.push({ x: x + hash01(i, 3, 7220) * 2, z: 4 + 1.25 + 2 + hash01(i, 4, 7220) * 1.2 });
  return out.filter((c) => clear(c.x, c.z));
}

/** The whole plan: where every tussock and every flower stands. Pure and seeded: the same every walk. Flowers grow in drifts (a centre, `PER_DRIFT` plants within `DRIFT_R` m): mostly one species with a second mixed through it. */
export function undergrowthPlan() {
  const vg = verge(), grass = [...scatter(7101, CAPS.grass, 2.4, 0.3).map((s) => ({ ...s, scale: s.scale * 3.4 })), ...vg.map((c, i) => ({ x: Math.round((c.x + 1.3 * Math.cos(i * 2.4)) * 100) / 100, z: Math.round((c.z + 1.3 * Math.sin(i * 2.4)) * 100) / 100, y: 0, scale: 2.8 + hash01(i, 5, 7230), yaw: hash01(i, 6, 7230) * 6.28 }))].filter((p) => clear(p.x, p.z)).map((p) => ({ ...p, y: G.CANALLOCK_GROUND.y(p.x, p.z) })); // a tussock leans against each verge drift
  /** @type {(Spot & { colour: number })[]} */
  const flowers = [];
  [...vg, ...scatter(7203, CAPS.drifts, 6, 0)].forEach((c, d) => {
    const first = d % 5 === 4 ? FLOWER_COLOURS[2] : FLOWER_COLOURS[0], second = FLOWER_COLOURS[hash01(d, 1, 7210) < 0.5 ? 2 : 3]; // buttercup (sometimes white campion) with ragged-robin or campion mixed in
    for (let k = 0; k < PER_DRIFT; k++) {
      const a = hash01(d, k, 7211) * Math.PI * 2, r = DRIFT_R * Math.sqrt(hash01(d, k, 7212)), x = Math.round((c.x + Math.cos(a) * r) * 100) / 100, z = Math.round((c.z + Math.sin(a) * r) * 100) / 100;
      if (!clear(x, z)) continue;
      flowers.push({ x, z, y: G.CANALLOCK_GROUND.y(x, z), scale: (0.8 + 0.45 * hash01(d, k, 7213)) * 1.35, yaw: hash01(d, k, 7214) * Math.PI * 2, colour: hash01(d, k, 7215) < 0.7 ? first : second });
    }
  });
  return { grass, flowers };
}

/** The two kit draws as one group; `update(t, cat)` every frame. LITE draws nothing (the kit's own rule). */
export function createUndergrowth(/** @type {{ tier?: unknown, reducedMotion?: boolean }} */ ctx) {
  const plan = undergrowthPlan();
  const common = { tier: /** @type {import('./natureplantbase.js').TierLike} */ (ctx.tier), reducedMotion: !!ctx.reducedMotion, near: NEAR };
  const grass = makeGrassClump({ ...common, placements: plan.grass, seed: 31, blade: 0x6f9a4e, dry: 0.35 });
  const flowers = makeFlowers({ ...common, near: 10, placements: plan.flowers, seed: 37, head: 'tulip', colours: [...FLOWER_COLOURS], leaf: 0x56903f });
  grass.object.name = 'canallock:undergrowth-grass'; flowers.object.name = 'canallock:undergrowth-flowers';
  return { objects: [grass.object, flowers.object], parts: [grass, flowers], update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { grass.update(t, cat); flowers.update(t, cat); }, dispose() { grass.dispose(); flowers.dispose(); } };
}
