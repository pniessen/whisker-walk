// =============================================================================
// WATTLE CREEK, BEAUTY PASS: THE UNDERGROWTH. Two drifts of the shared nature kit (docs/nature-kit/plants.md), coloured for this dry bush: (1) a meadow of native tussock grass with everlasting flowers
// through it (yellow, cream and a pink-mauve, the colours of the paper daisies and billy buttons that flush after rain on the red plain), filling the two banks beside the worn track from the Crossing
// east (the first stretch the walk sees), and (2) a drift of five of the kit's daisies, paper daisies (yellow, cream or pink on a thin stalk with a golden eye), on the south bank. Native grass and paper daisies grow together on
// red clay plains in the Australian inland; no
// garden flower, no fern or shrub (the kit's are being redrawn). Nothing stands on a path, in the creek's channel, in the water, on a collider, or on the south bank's feeding ground, where the
// birds walk (so nothing hides them). 2 draw calls (the kit's: one for the meadow, one for the daisies) and at most 2,500 triangles on HIGH, about half on LOW, a few tufts only on LITE (the meadow keeps one
// tuft in seven there). Seeded placement only (hash01); the kit's own wind and its parting for the cat; reduced motion holds the kit's one still frame. Part of the lazy stage (wattlestageb.js).
// =============================================================================

import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as P from './wattleplan.js';

const SEED = 0x5a1d;
/** The everlastings' colours: sulphur yellow, cream, pink-mauve. */
const BLOOM = Object.freeze([0xf0c53a, 0xf3eedb, 0xd98fb6]);
/** The tussock green (a dry grey-green, a little fresher than the plain's own scattered tussocks) and the seed heads (straw). */
const GRASS = 0x80a050;
const STRAW = Object.freeze([0xdccf8c, 0xc9b87c, 0xd2c690]);
/** Where the meadow may grow: the two banks beside the track from the Crossing east. The south bank leaves the birds' feeding ground (z 6.6 to 8.6) bare. */
const AREA = Object.freeze({ minX: -34, maxX: -17, minZ: -3.8, maxZ: 12.4 });
/** The daisies' drift: [x0, x1, z0, z1, how many]: one drift of five on the south bank, inside the meadow. */
const DRIFTS = Object.freeze([[-31, -22, 9.8, 11.8, 5]]);

const colliders = () => P.wattleColliders();
/** Is (x, z) in the dry creek bed's channel (6 m wide, plus a metre)? */
function inChannel(/** @type {number} */ x, /** @type {number} */ z) {
  const pts = P.CREEK.points;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    if (Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) <= P.CREEK.width / 2 + 1) return true;
  }
  return false;
}
/** May a plant stand at (x, z)? Inside the place, off every path (a metre and a bit), the channel, the water, every collider and the plan's own tussocks and shrubs; never in the birds' feeding ground. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.WATTLE_BOUNDS;
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (Math.hypot(x - P.WATTLE_SPAWN.x, z - P.WATTLE_SPAWN.z) < 5) return false;
  if (P.pathGap(x, z) < 1.2 || P.inWater(x, z) || inChannel(x, z)) return false;
  if (z > 5 && z < 9.4 && x < -14) return false; // the birds' feeding ground stays open
  if (colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9)) return false;
  if (P.tussocks().some((q) => Math.hypot(x - q.x, z - q.z) < 0.9) || P.shrubs().some((q) => Math.hypot(x - q.x, z - q.z) < 1.1)) return false;
  return true;
}
/** The meadow's options (one place, read by the build and the test). */
const meadowOptions = (/** @type {unknown} */ tier, /** @type {boolean} */ reducedMotion) => ({ area: AREA, ok: undergrowthOk, count: 48, height: 1, back: /** @type {[number, number]} */ ([0, 1]), edge: 0.9, flowers: 0.85, colours: [...BLOOM], grass: GRASS, seedColours: [...STRAW], seed: SEED, tier: /** @type {never} */ (tier), reducedMotion });

/** The seeded places of the meadow's tufts (a pure function: the contract test reads it). */
export function meadowSpots() {
  const o = meadowOptions('high', false);
  return meadowPlacements(o);
}
/** The seeded places of the paper daisies: each drift's plants within about a metre of each other, in the drift's box, every one allowed. */
export function daisySpots() {
  /** @type {{ x: number, z: number, scale: number, colour: number }[]} */
  const out = [];
  DRIFTS.forEach(([x0, x1, z0, z1, n], d) => {
    let cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let k = 0; k < 40; k++) { // the drift's heart: the first seeded spot in the box with room all round
      const x = x0 + hash01(k, d, SEED + 2) * (x1 - x0), z = z0 + hash01(d, k, SEED + 3) * (z1 - z0);
      if ([[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([dx, dz]) => undergrowthOk(x + dx, z + dz))) { cx = x; cz = z; break; }
    }
    const colour = BLOOM[Math.floor(hash01(d, 5, SEED + 4) * BLOOM.length) % BLOOM.length];
    for (let i = 0, made = 0; i < 40 && made < n; i++) {
      const a = hash01(d, i, SEED + 6) * Math.PI * 2, r = 0.25 + hash01(i, d, SEED + 7) * 0.7, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!undergrowthOk(x, z)) continue;
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: 0.9 + hash01(made, d, SEED + 8) * 0.25, colour: hash01(i, d, SEED + 9) < 0.7 ? colour : BLOOM[(made + d) % BLOOM.length] });
      made++;
    }
  });
  return out;
}

/** Adds the undergrowth to a life object (chains update and dispose, keeps every other member). */
export function addUndergrowth(/** @type {{ update?: (dt: number, t: number, cat?: unknown) => unknown, dispose: () => void }} */ life, /** @type {{ scene?: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null } | undefined} */ ctx) {
  if (!ctx?.scene) return life;
  const scene = ctx.scene, still = !!ctx.reducedMotion;
  const meadow = makeMeadow(meadowOptions(ctx.tier, still));
  const daisies = makeFlowers({ head: 'daisy', eye: 0xb8862a, placements: daisySpots(), colours: [...BLOOM], seed: SEED + 1, tier: ctx.tier, reducedMotion: still });
  meadow.object.name = 'wattle:meadow';
  daisies.object.name = 'wattle:daisies';
  scene.add(meadow.object, daisies.object);
  let done = false;
  return {
    ...life,
    undergrowth: { meadow, daisies },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat0) {
      const cat = /** @type {{ x: number, z: number } | undefined} */ (cat0);
      life.update?.(dt, t, cat0);
      if (still) return;
      meadow.update(t, cat);
      daisies.update(t, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(meadow.object, daisies.object);
      meadow.dispose();
      daisies.dispose();
    },
  };
}
