// SNOWVILLE beauty pass "big plants": the firs' PLAN. Pure data and functions (no THREE, no kit, no clock, no Math.random: hash01 and seeded streams), so the strung lights and the tests can read it without loading the drawing
// (snowvillebigplants.js draws it with the nature kit). Every fir the plan has gets a kit crown; the 24 nearest the walk's usual line (the arrival, the lane, the square, the hearth, the wood's near edge), the eight strung with
// lights and the new groves get the full shape, every other one the kit's far shape. Three small groves (a grown fir and young ones) flank the arrival court and the lane: new trunks, so they come with colliders.
import * as P from './snowvilleplan.js';
import * as D from './snowvilledetailplan.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import { GREAT_FIR } from './snowvillewingplan.js';
import { SINK, spiral } from './snowvillefirskin.js';

/** @typedef {{ x: number, z: number, y: number, scale: number, yaw: number }} Crown */
/** @typedef {{ x: number, z: number, s: number, tiers: number, rim: boolean, grove?: boolean }} Fir */

export const NEAR_COUNT = 28;
/** The two landmark firs (the village fir with its baubles and star, the Great Fir with its show) as kit crowns: the old cones are not drawn, and what hangs on them lies on the kit's tiers (snowvillefirskin.js). Scale 1 is the kit's 5 m. */
export const LANDMARKS = Object.freeze([{ x: P.SQUARE_FIR.x, z: P.SQUARE_FIR.z, scale: P.SQUARE_FIR.h / 5 }, { x: GREAT_FIR.x, z: GREAT_FIR.z, scale: GREAT_FIR.h / 5 }]);

/** Groves of young firs and a grown one beside the arrival court and the lane: [centre x, centre z, radius, count]. */
const GROVES = Object.freeze([[-10.5, 18, 3.4, 5], [12.5, 18.5, 3.2, 5], [-8.5, 33, 2.4, 3]]);

let _groves = /** @type {Fir[] | null} */ (null);
/** The new firs: pure and cached. The first of each grove is the grown one, the others 0.62 to 0.9 of its size. Each must stand on open ground (the detail pass's own test) and clear of its birches, stumps, snowmen and well. */
export function groveFirs() {
  if (_groves) return _groves;
  const rng = mulberry32(0x67726f76), out = /** @type {Fir[]} */ ([]);
  const old = P.scatterFirs();
  const kept = [...D.birches(), ...D.stumps(), ...D.snowmen(), D.well()];
  for (const [cx, cz, rad, n] of GROVES) {
    let tries = 0, made = 0;
    while (made < n && tries++ < 400) {
      const a = rng() * 6.283, r = Math.sqrt(rng()) * rad, x = Math.round((cx + Math.cos(a) * r) * 100) / 100, z = Math.round((cz + Math.sin(a) * r) * 100) / 100;
      const s = made === 0 ? 1.0 + rng() * 0.15 : 0.62 + rng() * 0.28;
      if (!D.isOpen(x, z, 1.4, out) || old.some((o) => Math.hypot(o.x - x, o.z - z) < 2.4 * (o.s + s) * 0.5 + 0.5) || kept.some((o) => Math.hypot(o.x - x, o.z - z) < 1.8)) continue;
      out.push({ x, z, s: Math.round(s * 100) / 100, tiers: 3, rim: false, grove: true }); made++;
    }
  }
  return (_groves = out);
}
/** The new trunks' colliders (a trunk the cat can reach is solid, like the old firs): the same radius rule as snowvilleplan.js firColliders. */
export const groveColliders = () => groveFirs().map((k) => Object.freeze({ x: k.x, z: k.z, r: Math.round(0.42 * k.s * 100) / 100 + 0.05 }));

/** The walk's usual line: the arrival, the lane, the square, the hearth, up toward the wood. */
const LINE = [[0, 30], [0, 22], [-3, 14], [-2, 4], [0, -8], [0, -18]];
const lineGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...LINE.map(([lx, lz]) => Math.hypot(x - lx, z - lz)));

/** The eight firs strung with lights (snowvillebeauty.js stringFirs picks the same: the village's nearest, not the rim and not the village fir). */
function stringedOnes() {
  return P.scatterFirs().filter((k) => !k.rim && Math.hypot(k.x + 2, k.z - 12) < 30 && Math.hypot(k.x - P.SQUARE_FIR.x, k.z - P.SQUARE_FIR.z) > 3)
    .sort((a, b) => Math.hypot(a.x + 2, a.z - 12) - Math.hypot(b.x + 2, b.z - 12)).slice(0, 8);
}

/** The plan's firs plus the groves, each with its crown, in two lists: `near` (full shape) and `far`. Pure. */
export function crownPlan() {
  const all = /** @type {Fir[]} */ ([...P.scatterFirs(), ...groveFirs()]);
  const lm = LANDMARKS.map((l) => ({ x: l.x, z: l.z, y: P.snowY(l.x, l.z) - SINK, scale: l.scale, yaw: hash01(l.x, l.z, 52) * 6.283 }));
  const strung = new Set(stringedOnes().map((k) => `${k.x},${k.z}`)); // (by place: the plan builds fresh objects every call)
  const ranked = all.map((k, i) => ({ i, gap: k.rim ? 99 : k.grove ? -1 : strung.has(`${k.x},${k.z}`) ? 0 : lineGap(k.x, k.z) })).sort((a, b) => a.gap - b.gap || a.i - b.i);
  const nearIdx = new Set(ranked.slice(0, NEAR_COUNT - lm.length).map((r) => r.i));
  const near = /** @type {Crown[]} */ ([...lm]), far = /** @type {Crown[]} */ ([]);
  all.forEach((k, i) => {
    const wob = 0.92 + 0.2 * hash01(k.x, k.z, 51), scale = Math.round(k.s * wob * 100) / 100;
    (nearIdx.has(i) ? near : far).push({ x: k.x, z: k.z, y: P.snowY(k.x, k.z) - SINK, scale: Math.min(scale, 1.8), // (no tree is grown past the kit's natural size by more than 1.8 times; the Great Fir, a landmark, is 1.9)
      yaw: hash01(k.x, k.z, 52) * 6.283 });
  });
  return { near, far };
}

/** The strung lights' places on one crown (world x, z, y): `count` bulbs spiralling up the upper skin. The old places lay on the old cones. `k` is a plan fir (x, z, s); `i` its index (for the spiral's turn). */
export function crownBulbs(/** @type {{ x: number, z: number, s: number }} */ k, /** @type {number} */ i, count = 22) {
  const c = crownPlan(), mine = [...c.near, ...c.far].find((q) => q.x === k.x && q.z === k.z);
  return spiral(k.x, k.z, mine?.scale ?? k.s, count, i * 1.3);
}
