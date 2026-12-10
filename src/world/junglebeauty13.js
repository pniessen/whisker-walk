// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 13 (2026-11-28), the seasons and the jungle's visitors. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// ONE small pooled normal-blend Points (`jungle:visitors`), a sprite atlas drawn once on one CanvasTexture (no mesh, no triangle, no caster, no collider, nothing she can stand on or bump into). Every point is
// a pure function of the walk's clock, her place and a few eased floats: nothing is allocated per frame and nothing grows.
//   (a) THE SEASON (from the date; the same four everywhere): SPRING orchid blossoms in the crowns and a nesting pair of parrots that feed one another; SUMMER a heavy bloom and a hummingbird that visits the
//       lodge's feeder; AUTUMN a dry-season golden light (a few soft gold glows high in the canopy) and clouds of migrating butterflies drifting through; WINTER a mist lying low in the valley and the
//       sloth asleep (soft Z bubbles rising from its crown).
//   (b) VISITORS ON THE WALK'S DAY (the jungle's own hour: junglereact.dayAt): a toucan on a fork in the morning, a troop of monkeys crossing the log bridge at midday with a baby on its mother's back, a
//       capybara family at the water in the afternoon, a firefly dance over the moss pool at dusk. All shy and kind: the toucan flies up and away if she comes close and comes back when she has gone; the troop
//       waits on the bank while she is near the bridge; the capybaras slide quietly into the shallows; the dancers widen their ring. Nothing ever blocks her.
//   (c) A SURPRISE: stand on the log bridge when the sun is low enough and a RAINBOW rises in the river's spray (three arc sprites, a mist at its foot, a few glints); and the frogs on their pads sing a quiet
//       chorus that goes silent as she nears them and starts again after she has left (a soft ring rises from each singer; the croak is the walk's voice-capped one).
// Reduced motion: every visitor stands or lies still, no crossing, no dance, no drifting; the rainbow only fades in and out; the frog chorus is sound only. The lower rungs draw fewer points; the bare rung hides
// the Points in one place (render/baregate.js). No random draw at run time; the clock arrives as `t`; no word.
// =============================================================================
import * as THREE from 'three'; import { cuesOn, deco } from '../cues.js';
import * as P from './jungleplan.js';
import { dayAt, DAY } from './junglereact.js';
import { rungOf } from './junglesparkle.js';
import { creaturePlan } from './junglebeauty5.js';
import { beauty2Plan } from './junglebeauty2.js';
import { bus } from '../events.js';
import { createRoomSlots, drawRoomCells, slotCount, slothSite, ROWS } from './junglebeauty15.js';
import { createSlots20, drawCells20, count20 } from './junglebeauty20.js'; // pass 20: a coati family
import { createSlots21, drawCells21, count21 } from './junglebeauty21.js'; // pass 21: a turtle sunning on the bank
import { createSlots23, drawCells23, count23 } from './junglebeauty23.js'; // pass 23: an egret wading in the river
import { createSlots22, drawCells22 } from './junglebeauty22.js'; // pass 22: a kingfisher on a snag (shares the shooting star's slot by day)
import { createSlots19, drawCells19, count19 } from './junglebeauty19.js'; // pass 19: the shed skin, the rare swinging monkey, the carried leaf
import { createSlots18, drawCells18, count18 } from './junglebeauty18.js'; // pass 18: the dusk bat, the drifting leaf, the rare shooting star
import { createSlots17, drawCells17, count17 } from './junglebeauty17.js'; // pass 17: the gecko, the leaping fish, the leaf-cutter ants, the rare morpho
import { createSlots16, drawCells16, count16 } from './junglebeauty16.js'; // pass 16: the web, the snail, the dragonfly, the macaws' crossing
import { V14, sst as sstep, hash, festivalOf, festPlan, eveningOf, twinkle, chorusAt, fungusPulse, CHIME_AT, onBridge } from './junglebeauty14.js';

const TAU = Math.PI * 2;
/** @param {number} v @param {number} tgt @param {number} dt @param {number} rate */
const ease = (v, tgt, dt, rate) => v + (tgt - v) * (1 - Math.exp(-Math.max(0, dt) * rate));

/** The date's season in the canopy: 'spring' (Mar-May), 'summer' (Jun-Aug), 'autumn' (Sep-Nov), 'winter' (Dec-Feb). Pure. */
/** @param {unknown} date */
export function quarterOf(date) { const m = (date instanceof Date ? date : new Date()).getMonth(); return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter'; }
export const QUARTERS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);

/** A day window: 0 outside [a, b] of the jungle's day phase p, eased in and out over `r` of the phase. Pure. */
/** @param {number} p @param {number} a @param {number} b @param {number} [r] */
export const windowAt = (p, a, b, r = 0.04) => sstep((p - a) / r) * sstep((b - p) / r);
/** The visitors' windows (phase p of dayAt): toucan morning, monkeys midday, capybaras afternoon, fireflies dusk. */
export const HOURS = Object.freeze({ toucan: Object.freeze(/** @type {[number, number]} */ ([0.04, 0.36])), monkeys: Object.freeze(/** @type {[number, number]} */ ([0.34, 0.56])), capybara: Object.freeze(/** @type {[number, number]} */ ([0.52, 0.78])), dance: Object.freeze(/** @type {[number, number]} */ ([0.75, 0.94])) });
/** @param {number} p */
export const visitorsAt = (p) => ({ toucan: windowAt(p, ...HOURS.toucan), monkeys: windowAt(p, ...HOURS.monkeys), capybara: windowAt(p, ...HOURS.capybara), dance: windowAt(p, ...HOURS.dance) });
/** How strongly the sun is at a rainbow's angle (low enough, not night): 0..1. Pure. */
/** @param {ReturnType<typeof dayAt>} day */
export function bowAngle(day) { return sstep((0.62 - day.noon) / 0.4) * (1 - sstep((day.night - 0.15) / 0.3)); }

export const V13 = Object.freeze({
  season: Object.freeze({ high: 24, low: 14, lite: 8 }), fire: Object.freeze({ high: 18, low: 11, lite: 6 }), notes: Object.freeze({ high: 4, low: 3, lite: 2 }),
  monkeys: Object.freeze({ high: 4, low: 3, lite: 2 }), capy: Object.freeze({ high: 3, low: 3, lite: 2 }),
  shy: Object.freeze({ toucan: 4.8, troop: 3.2, capy: 5.5, dance: 3.2, frog: 6.5, frogBack: 9 }),
  bridge: Object.freeze({ x: P.LOG_BRIDGE.x, z: P.LOG_BRIDGE.z, half: 1.5, long: P.LOG_BRIDGE.len / 2 }),
});
const CELL = Object.freeze({ toucan: 0, monkey: 1, z: 2, capy: 3, butterfly: 4, hummer: 5, feeder: 6, parrot: 7, blossom: 8, glow: 9, soft: 10, ring: 11, arcL: 12, arcM: 13, arcR: 14, spark: 15, star: 16, leaf: 17, lantern: 18, arm: 19, carry: 37 }); // pass 14: a fifth row of the atlas (the star, a leaf, a paper lantern, a monkey's raised arm)
const BAND = Object.freeze([0xf0605a, 0xf5a04a, 0xf5dc5a, 0x7ccf6a, 0x5ab4e8, 0x6a74d8, 0xa066d0]);
/** @param {number} hex @param {Float32Array} out @param {number} o */
const rgb = (hex, out, o) => { out[o] = ((hex >> 16) & 255) / 255; out[o + 1] = ((hex >> 8) & 255) / 255; out[o + 2] = (hex & 255) / 255; };

// ---- where things are (pure, from the plan) ---------------------------------------------------------------------------------------------------------------------------
/** @param {number} x */
const riverZ = (x) => { const r = P.RIVER_PATH; let j = 0; while (j < r.length - 2 && x > r[j + 1][0]) j++; const u = Math.max(0, Math.min(1, (x - r[j][0]) / (r[j + 1][0] - r[j][0]))); return r[j][1] + (r[j + 1][1] - r[j][1]) * u; };
/** @param {number} x @param {number} z */
const treesNear = (x, z) => P.scatterTrees().filter((k) => !k.rim && k.kind !== 'palm' && k.top >= 5.5).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
/** The scenery of the visitors, from the plan alone. Pure. */
export function sitesOf() {
  const arrive = treesNear(P.JUNGLE_SPAWN.x, P.JUNGLE_SPAWN.z - 4).filter((k) => Math.hypot(k.x - P.JUNGLE_SPAWN.x, k.z - P.JUNGLE_SPAWN.z) > 9);
  const sl = creaturePlan().sloth; const fork = arrive.find((k) => Math.hypot(k.x - sl.x, k.z - sl.z) > 3) ?? arrive[0]; // not the sloth's tree
  const ux = P.JUNGLE_SPAWN.x - fork.x; const uz = P.JUNGLE_SPAWN.z - fork.z; const ul = Math.hypot(ux, uz) || 1;
  const toucan = { x: fork.x + (ux / ul) * (0.36 * fork.s + 0.2), z: fork.z + (uz / ul) * (0.36 * fork.s + 0.2), y: Math.min(3.0, fork.top * 0.45), fx: ux / ul, fz: uz / ul };
  const bankX = -3; const bankZ = riverZ(bankX) + P.RIVER_W + 0.9;
  const capy = [[0, 0, 1.2], [1.1, 0.5, 0.6], [-0.9, 0.7, 0.55]].map(([dx, dz, s]) => ({ x: bankX + dx, z: bankZ + dz, s }));
  const pool = { x: P.MOSS_POOL.x, z: P.MOSS_POOL.z, y: P.jungleY(P.MOSS_POOL.x, P.MOSS_POOL.z) + 1.25 };
  const crowns = treesNear(0, 24).slice(0, 8).map((k, i) => ({ x: k.x + Math.cos(i * 2.1) * 0.9 * k.s, z: k.z + Math.sin(i * 2.1) * 0.9 * k.s, y: k.top * (0.55 + 0.3 * hash(i * 5 + 1)) }));
  const nestTree = treesNear(0, 22).filter((k) => k.top >= 6)[1] ?? treesNear(0, 22)[0];
  const nest = { x: nestTree.x + 0.7 * nestTree.s, z: nestTree.z + 0.6 * nestTree.s, y: Math.min(6, nestTree.top * 0.62) };
  const feeder = { x: P.LODGE.x1 + 0.6, z: P.LODGE.z1 - 2.4, y: P.LODGE.deck + 1.9 }; // by the veranda's east end, in the open
  const shrubs = beauty2Plan().shrubs.slice().sort((a, b) => Math.hypot(a.x + 2, a.z - 24) - Math.hypot(b.x + 2, b.z - 24)).slice(0, 2).map((k) => ({ x: k.x, z: k.z, s: k.s }));
  const slothAt = creaturePlan().sloth;
  return { toucan, capy, pool, crowns, nest, feeder, slothAt, shrubs };
}

// ---- the sprite atlas (4 x 4 cells of 64, drawn once) -------------------------------------------------------------------------------------------------------------
function atlas() {
  const S = 64; const c = document.createElement('canvas'); c.width = S * 4; c.height = S * ROWS; const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  /** @param {number} k @param {() => void} fn */
  const at = (k, fn) => { x.save(); x.translate((k % 4) * S, Math.floor(k / 4) * S); fn(); x.restore(); };
  /** @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {string} col @param {number} [rot] */
  const ell = (cx, cy, rx, ry, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); x.fill(); };
  /** @param {number[][]} pts @param {string} col */
  const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); x.fill(); };
  /** @param {number[]} a @param {number[]} b @param {string} col @param {number} w */
  const line = (a, b, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); };
  /** @param {number} cx @param {number} cy @param {number} r @param {string} col @param {number} a */
  const blob = (cx, cy, r, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  at(CELL.toucan, () => { line([14, 44], [4, 54], '#2a2a34', 5); ell(24, 36, 14, 9, '#26262e', -0.25); ell(36, 34, 7, 7, '#f6f0dc'); ell(40, 24, 7, 7, '#26262e'); poly([[44, 19], [60, 24], [58, 33], [45, 31]], '#f0902a'); poly([[44, 19], [60, 24], [59, 26], [45, 23]], '#f5d84a'); ell(42, 23, 2.2, 2.2, '#fff'); ell(42.5, 23, 1.2, 1.2, '#101018'); line([26, 44], [26, 52], '#d8c878', 2); line([32, 44], [32, 52], '#d8c878', 2); });
  at(CELL.monkey, () => { x.strokeStyle = '#6a4024'; x.lineWidth = 3.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(12, 34); x.bezierCurveTo(2, 28, 4, 12, 14, 14); x.stroke(); ell(28, 34, 15, 8, '#7a4a2a'); ell(34, 33, 8, 5, '#8c5c36'); for (const lx of [16, 22, 34, 40]) line([lx, 38], [lx + (lx < 28 ? -1 : 1), 52], '#5a361e', 4); ell(46, 26, 7, 7, '#7a4a2a'); ell(48, 28, 4.5, 4, '#e8c49a'); ell(49, 25, 1.4, 1.4, '#101010'); ell(41, 21, 3, 3, '#7a4a2a'); });
  at(CELL.z, () => { x.fillStyle = '#fff'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(40,60,120,0.8)'; x.lineWidth = 6; x.strokeText('z', 32, 34); x.fillText('z', 32, 34); });
  at(CELL.capy, () => { ell(28, 38, 21, 12, '#8c6a42'); ell(26, 34, 15, 7, '#9c7a50'); for (const lx of [14, 22, 36, 44]) poly([[lx - 3, 44], [lx + 3, 44], [lx + 2, 56], [lx - 2, 56]], '#6a4c2c'); ell(51, 33, 9, 8, '#8c6a42'); ell(57, 36, 5, 5, '#6a4c2c'); ell(52, 29, 1.6, 1.6, '#101010'); });
  at(CELL.butterfly, () => { ell(20, 26, 12, 15, '#f08a28', -0.4); ell(44, 26, 12, 15, '#f08a28', 0.4); ell(22, 42, 8, 9, '#e8b838', 0.5); ell(42, 42, 8, 9, '#e8b838', -0.5); ell(20, 22, 4, 5, '#3a2210', -0.4); ell(44, 22, 4, 5, '#3a2210', 0.4); ell(32, 32, 2.6, 13, '#2a1a10'); line([32, 20], [26, 10], '#2a1a10', 1.5); line([32, 20], [38, 10], '#2a1a10', 1.5); });
  at(CELL.hummer, () => { ell(30, 34, 12, 6, '#2fae6a', -0.3); ell(40, 31, 5, 5, '#c8203a'); ell(36, 33, 5, 4, '#e8f0e0'); poly([[44, 30], [62, 28], [44, 33]], '#2a2a2a'); ell(41, 29.5, 1.2, 1.2, '#101010'); poly([[18, 36], [6, 46], [20, 40]], '#1a6a40'); ell(26, 22, 12, 4, 'rgba(230,250,255,0.75)', -0.7); ell(32, 20, 11, 3.5, 'rgba(230,250,255,0.55)', -0.3); });
  at(CELL.feeder, () => { line([32, 6], [32, 18], '#6a5a3a', 2); ell(32, 34, 11, 16, 'rgba(255,255,255,0.35)'); ell(32, 38, 9, 11, '#d83a40'); ell(32, 22, 5, 3, '#8a8a90'); ell(32, 54, 10, 3, '#f0c020'); ell(32, 54, 2.5, 1.5, '#8a2a20'); });
  at(CELL.parrot, () => { ell(30, 36, 9, 14, '#d82a2a', 0.2); ell(36, 22, 7, 7, '#d82a2a'); poly([[40, 20], [48, 24], [40, 27]], '#f0d870'); ell(38, 21, 1.8, 1.8, '#fff'); ell(38.4, 21, 1, 1, '#101010'); ell(24, 38, 5, 11, '#2a58c8', 0.3); poly([[24, 48], [16, 62], [30, 52]], '#2a58c8'); poly([[28, 48], [28, 62], [34, 50]], '#f0c020'); });
  at(CELL.blossom, () => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ell(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, 9, 6, '#fff', a); } ell(32, 32, 5, 5, '#f8e060'); });
  at(CELL.glow, () => { blob(32, 32, 30, deco('255,245,150', '220,240,255'), 0.8); ell(32, 32, 9, 9, deco('rgba(255,250,200,0.95)', 'rgba(240,248,255,0.95)')); ell(32, 32, 4.5, 4.5, 'rgba(255,255,255,1)'); });
  at(CELL.soft, () => { blob(32, 32, 31, '255,255,255', 1); });
  at(CELL.ring, () => { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 34, 10, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); x.beginPath(); x.arc(32, 34, 18, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); ell(32, 44, 3, 3, '#fff'); });
  /** @param {number} k @param {number} phi */
  const arc = (k, phi) => at(k, () => { // the rainbow: a 60 degree piece of a ring of radius 40 px, the piece's middle at the cell's middle; seven bands
    const R = 40; const cx = 32 - R * Math.cos(phi); const cy = 32 + R * Math.sin(phi); const half = Math.PI / 6;
    for (let b = 0; b < 7; b++) { const hex = BAND[b]; x.strokeStyle = `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},0.85)`; x.lineWidth = 3.2; x.lineCap = 'butt'; x.beginPath(); x.arc(cx, cy, R - b * 2.6, -(phi + half), -(phi - half)); x.stroke(); }
  });
  arc(CELL.arcL, Math.PI * 5 / 6); arc(CELL.arcM, Math.PI / 2); arc(CELL.arcR, Math.PI / 6);
  at(CELL.spark, () => { blob(32, 32, 14, '255,255,255', 0.9); if (cuesOn()) return; line([32, 6], [32, 58], 'rgba(255,255,255,0.8)', 2.2); line([6, 32], [58, 32], 'rgba(255,255,255,0.8)', 2.2); });
  at(CELL.star, () => { if (cuesOn()) { blob(32, 32, 31, '255,255,255', 0.55); ell(32, 32, 17, 17, '#ffd0e6'); ell(32, 32, 7, 7, '#ffffff'); return; } blob(32, 32, 31, '255,226,110', 0.55); const sp = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 11 : 27; sp.push([32 + Math.cos(a) * r, 33 + Math.sin(a) * r]); } poly(sp, '#fff1a0'); x.strokeStyle = '#e8a41e'; x.lineWidth = 2.2; x.lineJoin = 'round'; x.beginPath(); x.moveTo(sp[0][0], sp[0][1]); for (let i = 1; i < 10; i++) x.lineTo(sp[i][0], sp[i][1]); x.closePath(); x.stroke(); ell(32, 33, 6, 6, '#fffdf0'); });
  at(CELL.leaf, () => { ell(32, 32, 12, 25, '#ffffff', 0.5); line([18, 52], [46, 12], 'rgba(40,40,10,0.45)', 2); line([32, 32], [42, 36], 'rgba(40,40,10,0.3)', 1.5); line([32, 32], [22, 26], 'rgba(40,40,10,0.3)', 1.5); });
  at(CELL.lantern, () => { blob(32, 36, 30, '255,255,255', 0.28); line([32, 2], [32, 12], '#4a3220', 2); poly([[22, 12], [42, 12], [38, 17], [26, 17]], '#5a3a22'); ell(32, 34, 13, 15, '#f2f2f2'); ell(32, 34, 7, 10, 'rgba(255,255,255,0.45)'); line([20, 34], [44, 34], 'rgba(90,40,20,0.3)', 1.4); poly([[24, 48], [40, 48], [37, 53], [27, 53]], '#5a3a22'); line([32, 53], [32, 61], '#c89a40', 2.2); });
  at(CELL.arm, () => { x.strokeStyle = '#6a4024'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(26, 60); x.quadraticCurveTo(34, 40, 32, 22); x.stroke(); ell(32, 17, 7, 7, '#8c5c36'); for (const dx of [-4, 0, 4]) line([32 + dx, 14], [32 + dx * 1.5, 6], '#8c5c36', 2.6); });
  drawCells16({ at, ell, poly, line, blob, x }); drawCells17({ at, ell, poly, line, blob, x }); drawCells18({ at, ell, poly }); drawCells19({ at, ell, poly, line }); drawCells20({ at, ell, poly, line }); drawCells21({ at, ell, poly, line }); drawCells22({ at, ell, poly, line }); drawCells23({ at, ell, poly, line }); drawRoomCells({ at, ell, poly, line, blob, x }); // pass 16 (the web, the snail, the dragonfly); pass 15: the lamp, stove and kettle, the hammock cushion, the herbs, the clock and its pendulum, the journal, the sloth
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; return t;
}

// ---- the pooled sprites ------------------------------------------------------------------------------------------------------------------------------------------------
/** `season` is one of QUARTERS (or null: from `date`). update(dt, t, catPos, rain, camera, hush). */
/** @param {{ scene: THREE.Object3D, tier?: unknown, reducedMotion?: boolean, date?: Date | null, quarter?: string | null, frogs?: { x: number, y: number, z: number, shown?: number }[], sing?: ((k: number) => unknown) | null, voice?: Record<string, (...args: number[]) => unknown> | null, now?: Date | null, holidayDecor?: string, seed?: number }} opts */
export function createJungleVisitors({ scene, tier = null, reducedMotion = false, date = /** @type {Date | null} */ (null), quarter = /** @type {string | null} */ (null), frogs = /** @type {{ x: number, y: number, z: number, shown?: number }[]} */ ([]), sing = /** @type {((k: number) => unknown) | null} */ (null), voice = /** @type {Record<string, (...args: number[]) => unknown> | null} */ (null), now = /** @type {Date | null} */ (null), holidayDecor = 'auto', seed = 0 }) {
  const rung = rungOf(tier); const mo = reducedMotion ? 0 : 1;
  const Q = QUARTERS.includes(/** @type {string} */ (quarter)) ? quarter : quarterOf(date ?? now ?? new Date());
  const S = sitesOf();
  const nS = V13.season[rung]; const nFire = V13.fire[rung]; const nNote = Math.min(frogs.length, V13.notes[rung]); const nMk = V13.monkeys[rung]; const nCap = V13.capy[rung];
  // the slots, in order
  const iSeason = 0; const iToucan = iSeason + nS; const iMonkey = iToucan + 1; const iBaby = iMonkey + nMk; const iCapy = iBaby + 1; const iFire = iCapy + nCap; const iBow = iFire + nFire; const iMist = iBow + 3; const iGlint = iMist + 3;
  const iNote = iGlint + 3;
  // pass 14: the festive string and star (only on a festive walk), her voice and moves, the night's fungus
  const fest = festivalOf(holidayDecor, now instanceof Date ? now : (date instanceof Date ? date : new Date()), Q); const FP = festPlan(fest, V14.lanterns[rung]);
  const iFest = iNote + nNote; const iRe = iFest + FP.length; const RI = rung === 'high' ? 0 : rung === 'low' ? 1 : 2;
  const nPar = [2, 2, 1][RI]; const nArm = [2, 1, 1][RI]; const nGl = [3, 2, 1][RI]; const nLf = [4, 3, 1][RI]; const nKn = [2, 1, 1][RI];
  const iPar = iRe; const iArm = iPar + nPar; const iGl = iArm + nArm; const iLf = iGl + nGl; const iKn = iLf + nLf; const iRoom = iKn + nKn; const iSmall = iRoom + slotCount(rung); const iS17 = iSmall + count16(rung); const iS18 = iS17 + count17(rung); const iS19 = iS18 + count18(rung); const iS20 = iS19 + count19(rung); const iS21 = iS20 + count20(rung); const iS23 = iS21 + count21(rung); const iFung = iS23 + count23(rung); // pass 15: the lodge's rooms, the parade and the sloth sit before the fungus (the last slots)
  const FUNG = beauty2Plan().mushrooms.slice().sort((a, b) => Math.hypot(a.x, a.z - 24) - Math.hypot(b.x, b.z - 24)).slice(0, V14.fungus[rung]).map((m) => ({ x: m.x, z: m.z, y: P.jungleY(m.x, m.z) + 0.3 }));
  const SL = slothSite([S.toucan, S.slothAt]);
  const N = iFung + FUNG.length;
  const pos = new Float32Array(N * 3); const col = new Float32Array(N * 3).fill(1); const aS = new Float32Array(N); const aA = new Float32Array(N); const aC = new Float32Array(N);
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -50;
  /** @param {number} i */
  const hide = (i) => { pos[i * 3 + 1] = -50; aA[i] = 0; };
  /** @param {number} i @param {number} x @param {number} y @param {number} z @param {number} size @param {number} a @param {number} cell @param {number} [flip] */
  const put = (i, x, y, z, size, a, cell, flip = 1) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; aS[i] = size; aA[i] = a; aC[i] = flip < 0 ? -(cell + 1) : cell + 1; };
  /** @param {number} i @param {number} hex @param {number} [k] */
  const tint = (i, hex, k = 1) => { rgb(hex, col, i * 3); col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; };
  // colours that never change
  for (let i = 0; i < nS; i++) { if (Q === 'spring') tint(i, [0xf0a8d8, 0xffffff, 0xc89af0, 0xf8d0e8][i % 4]); else if (Q === 'summer') tint(i, [0xffd848, 0xff9a5a, 0xff7aa8, 0xffffff][i % 4]); else if (Q === 'autumn') tint(i, i < nS - 4 ? [0xffa030, 0xffc848, 0xe87820][i % 3] : 0xffd070); else tint(i, 0xdce8f0); }
  for (let j = 0; j < nFire; j++) tint(iFire + j, [0xfff060, 0xd0ff60][j % 2]);
  for (let j = 0; j < 3; j++) { tint(iBow + j, 0xffffff); tint(iMist + j, 0xe8f2ff); tint(iGlint + j, 0xffffff); }
  tint(iBaby, 0xffe0c0);
  for (let j = 0; j < FP.length; j++) tint(iFest + j, FP[j].hex);
  for (let j = 0; j < nPar; j++) tint(iPar + j, j ? 0xb8d0ff : 0xffffff);
  for (let j = 0; j < nArm; j++) tint(iArm + j, 0xffffff);
  for (let j = 0; j < nGl; j++) tint(iGl + j, 0xfff0b0);
  for (let j = 0; j < nLf; j++) tint(iLf + j, [0x7ccf50, 0xe8c040, 0x58b040, 0xd89030][j % 4]);
  for (let j = 0; j < nKn; j++) tint(iKn + j, 0xe0c090);
  for (let j = 0; j < FUNG.length; j++) tint(iFung + j, j % 3 ? 0x66ffcc : 0x7ad8ff);
  for (let j = 0; j < nNote; j++) tint(iNote + j, 0xdff8c8);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aS, 1)); geo.setAttribute('aA', new THREE.BufferAttribute(aA, 1)); geo.setAttribute('aCell', new THREE.BufferAttribute(aC, 1));
  const tex = atlas();
  const mat = new THREE.PointsMaterial({ map: tex, alphaTest: 0.01, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: true }); // normal blend: a bird on a bright leaf stays a bird
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nattribute float aA;\nattribute float aCell;\nvarying float vA;\nvarying float vCell;\nvoid main() {\n vA = aA; vCell = aCell;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vA;\nvarying float vCell;\nvoid main() {').replace('#include <map_particle_fragment>', 'float cI = abs(vCell) - 1.0; vec2 pc = vec2(vCell < 0.0 ? 1.0 - gl_PointCoord.x : gl_PointCoord.x, 1.0 - gl_PointCoord.y); diffuseColor *= texture2D(map, (vec2(mod(cI, 4.0), ' + (ROWS - 1) + '.0 - floor(cI / 4.0)) + pc) * vec2(0.25, ' + (1 / ROWS).toFixed(6) + '));').replace('#include <fog_fragment>', 'gl_FragColor.a *= vA;\n#include <fog_fragment>');
  };
  const pts = new THREE.Points(geo, mat); pts.name = 'jungle:visitors'; pts.frustumCulled = false; pts.renderOrder = 3;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true, sloth: SL });
  scene.add(pts);

  // state: a few floats, nothing grows
  const st = { rx: 1, rz: 0, fx: 0, fz: -1, ax: 0, az: 0, cloudK: -1, cloudDir: 1, cloudX: 0, cloudZ: 0, toucanFlee: 0, toucanBack: 0, troopS: -1, troopDir: 1, troopNext: 0, crossings: 0, capySub: 0, capyBack: 0, fireOpen: 0, bow: 0, bowX: 0, bowZ: 0, bowYaw: 0, bowLatched: false,
    hush: 0, nextSong: 6, songs: 0, singing: false, wasDrawn: true,
    camX: 0, camY: 3, camZ: 40, meowed: false, landed: false, nextMeow: 0, nextLand: 0, meows: 0, lands: 0, ansT0: -1e9, ansI: 99, parT: [-9, -9], landT: -9, landX: 0, landY: 0, landZ: 0, waveT: -9, chimeT: -9, nightK: -1, chorusK: 0, beat: -1, beats: 0, fest: fest ? fest.kind : null };
  const room = createRoomSlots(iRoom, rung, { put, hide, tint, cell: CELL, st, still: !mo, seed, sloth: SL });
  const small = createSlots16(iSmall, rung, { put, hide, tint, cell: CELL, st, still: !mo, seed });
  const small17 = createSlots17(iS17, rung, { put, hide, tint, cell: CELL, still: !mo, seed });
  const small18 = createSlots18(iS18, rung, { put, hide, tint, cell: CELL, st, still: !mo, seed });
  const small19 = createSlots19(iS19, rung, { put, hide, tint, cell: CELL, st, still: !mo, seed });
  const small20 = createSlots20(iS20, rung, { put, hide, tint, st, still: !mo, seed });
  const small21 = createSlots21(iS21, rung, { put, hide, tint, still: !mo });
  const small22 = createSlots22(small18.starSlot, rung, { put, still: !mo });
  const small23 = createSlots23(iS23, rung, { put, hide, still: !mo });
  const mk = new Float32Array(Math.max(1, nMk) * 4); // where the troop's monkeys are this frame (x, y, z, shown)
  const offs = [bus.on('tip:did', (/** @type {{ id?: string } | null} */ e) => { if (e && e.id === 'call') st.meowed = true; }), bus.on('pounce:land', () => { st.landed = true; })];
  const noteT = new Float32Array(Math.max(1, nNote)).fill(-9);
  /** @param {number} vx @param {number} vz */
  const side = (vx, vz) => (vx * st.rx + vz * st.rz < 0 ? -1 : 1);
  const _c = { x: 0, y: 0, z: 0, s: 0 };

  /** @param {number} dt @param {number} t @param {{ x: number, z: number } | null} catPos @param {number} [rain] @param {{ position: { x: number, y: number, z: number } } | null} [camera] @param {boolean} [hush] */
  function update(dt, t, catPos, rain = 0, camera = /** @type {{ position: { x: number, y: number, z: number } } | null} */ (null), hush = false) {
    const cx = catPos ? catPos.x : 0; const cz = catPos ? catPos.z : 0;
    if (catPos && camera) { const dx = cx - camera.position.x; const dz = cz - camera.position.z; const L = Math.hypot(dx, dz); if (L > 0.01) { st.rx = -dz / L; st.rz = dx / L; } }
    if (camera) { st.camX = camera.position.x; st.camY = camera.position.y; st.camZ = camera.position.z; }
    const day = dayAt(t); const p = day.p; const vis = visitorsAt(p); const dry = 1 - Math.min(1, rain * 1.4);
    const lightDay = 1 - 0.85 * day.night;
    // ---- the frog chorus (sound and soft rings): silent while she is near, back a little after she leaves
    { let dmin = 1e9; for (let j = 0; j < frogs.length; j++) { const d = Math.hypot(frogs[j].x - cx, frogs[j].z - cz); if (d < dmin) dmin = d; }
      if (dmin < V13.shy.frog) { st.hush = t + 3 + 2 * hash(st.songs + 3); st.singing = false; } else if (dmin > V13.shy.frogBack && t >= st.hush) st.singing = true;
      if (st.singing && !hush && rain < 0.04 && dmin < 36 && t >= st.nextSong && frogs.length > 0) {
        const j = st.songs % Math.max(1, nNote || frogs.length); if (nNote > 0) noteT[j % nNote] = t; if (sing) sing(900 + st.songs * 3); st.songs++;
        st.nextSong = t + (1.4 + 2.2 * hash(st.songs * 7 + 1)) * (1 + 1.2 * day.noon) * (0.7 + 0.5 * (1 - day.night)); // quieter in the noon heat, closer together at dusk and night
      }
      for (let j = 0; j < nNote; j++) { const age = t - noteT[j]; const f = frogs[j]; if (mo && age >= 0 && age < 1.6 && f) { const u = age / 1.6; put(iNote + j, f.x, f.y + 0.3 + 0.7 * u, f.z, 0.35 + 0.35 * u, (1 - u) * (1 - u) * 0.8 * (f.shown ?? 1), CELL.ring); } else hide(iNote + j); }
    }
    // ---- (a) the season
    if (camera && catPos) { const dx = cx - camera.position.x; const dz = cz - camera.position.z; const L = Math.hypot(dx, dz); if (L > 0.01) { st.fx = dx / L; st.fz = dz / L; } } st.ax = cx + st.fx * 8; st.az = cz + st.fz * 8; // where she is looking, ahead
    seasonUpdate(t, day, dry, lightDay, cx, cz);
    // ---- (b) the visitors
    toucanUpdate(dt, t, cx, cz, vis.toucan * dry);
    troopUpdate(dt, t, cx, cz, vis.monkeys * dry);
    capyUpdate(dt, t, cx, cz, vis.capybara * (1 - 0.8 * Math.min(1, rain)));
    danceUpdate(dt, t, cx, cz, vis.dance * dry);
    // ---- (c) the rainbow in the river's spray
    bowUpdate(dt, t, cx, cz, day, rain, camera);
    festUpdate(t, day, rain); answerUpdate(dt, t, cx, cz, rain); chorusUpdate(dt, t, day, rain, hush); room.update(t, day, rain, cx, cz); small.update(t, day, rain, cx, cz); small17.update(t, day, rain); small18.update(t, day, rain, cx, cz); small19.update(t, day, rain, cx, cz); small20.update(t, day, rain, cx, cz); small21.update(t, day, rain, cx, cz); small22.update(t, day, rain); small23.update(t, day, rain, cx, cz);
    geo.attributes.position.needsUpdate = true; geo.attributes.aA.needsUpdate = true; geo.attributes.aSize.needsUpdate = true; geo.attributes.aCell.needsUpdate = true;
  }

  /** @param {number} t @param {ReturnType<typeof dayAt>} day @param {number} dry @param {number} lightDay @param {number} cx0 @param {number} cz0 */
  function seasonUpdate(t, day, dry, lightDay, cx0, cz0) {
    const cr = S.crowns; const nn = nS;
    if (Q === 'spring' || Q === 'summer') {
      const first = 2; const heavy = Q === 'summer' ? 1.5 : 1;
      if (Q === 'spring') { // the nesting pair: one feeds the other every little while
        const feed = mo ? Math.max(0, Math.sin(t * 0.9)) ** 8 : 0; const s = side(S.toucan.fx, S.toucan.fz);
        put(iSeason, S.nest.x, S.nest.y + 0.05 * Math.sin(t * 0.7) * mo, S.nest.z, 0.85, lightDay, CELL.parrot, s);
        put(iSeason + 1 < nn ? iSeason + 1 : iSeason, S.nest.x + 0.34 * -s * st.rx, S.nest.y - 0.12 + 0.1 * feed, S.nest.z + 0.34 * -s * st.rz, 0.75, lightDay, CELL.parrot, -s);
        tint(iSeason, 0xffffff); if (iSeason + 1 < nn) tint(iSeason + 1, 0xb8d0ff);
      } else { // the hummingbird at the lodge feeder: a visit for a few seconds every little while
        const f = S.feeder; const cyc = 16; const u = ((t / cyc) % 1) * cyc; const visit = mo ? sstep(u / 1.2) * (1 - sstep((u - 6.5) / 1.2)) : 1;
        put(iSeason, f.x, f.y, f.z, 0.95, lightDay * (1 - 0.8 * Math.min(1, day.night)), CELL.feeder); tint(iSeason, 0xffffff);
        if (iSeason + 1 < nn) { const hov = mo ? 0.05 * Math.sin(t * 2.3) : 0; const k = 1 - visit; // it darts in from the east, hovers, and is gone
          put(iSeason + 1, f.x + 0.5 + 3.2 * k * (1 - k) * 2 + 3 * k, f.y - 0.05 + hov + 1.2 * k, f.z + 0.1, 0.75 * (0.92 + 0.12 * (mo ? Math.sin(t * 22) : 0)), visit * lightDay * (1 - Math.min(1, day.night)), CELL.hummer, -1); tint(iSeason + 1, 0xffffff); }
      }
      for (let i = first; i < nn; i++) { const k = i - first; const sh = S.shrubs[k % S.shrubs.length]; const c = k % 3 === 2 ? cr[(k / 3 | 0) % cr.length] : null; const a = k * 2.4 + 0.6; const rr = (0.55 + 0.35 * hash(k * 3 + 1)) * sh.s * (1 + 0.5 * (heavy - 1));
        const x = c ? c.x : sh.x + Math.cos(a) * rr; const z = c ? c.z : sh.z + Math.sin(a) * rr; const y = c ? c.y : P.jungleY(sh.x, sh.z) + 0.55 + 0.7 * hash(k * 5 + 2) * sh.s;
        put(i, x, y + 0.04 * Math.sin(t * 0.6 + i) * mo, z, (0.5 + 0.07 * (i % 3)) * heavy * (0.9 + 0.1 * Math.sin(t * 0.5 + i * 1.3) * mo), 0.95 * lightDay, CELL.blossom);
      }
    } else if (Q === 'autumn') { // a golden light high in the canopy and a cloud of butterflies drifting through now and then
      const nb = nn - 4; const cyc = 84; const k = Math.floor(t / cyc); const u = ((t - k * cyc) / 36) * mo + (mo ? 0 : 0.5); const on = mo ? sstep(Math.min(u, 1 - u) * 5) * (u > 0 && u < 1 ? 1 : 0) : 1; // a cloud is out for 36 s of every 84
      if (mo && k !== st.cloudK) { st.cloudK = k; st.cloudDir = hash(k * 3 + 1) < 0.5 ? 1 : -1; st.cloudX = st.ax; st.cloudZ = st.az; }
      const ox = st.cloudX; const oz = st.cloudZ; const along = (u - 0.5) * 26 * st.cloudDir; // it travels across her view
      for (let i = 0; i < nb; i++) { const h1 = hash(i * 7 + 2) * TAU; const h2 = hash(i * 7 + 3); const x = ox + st.rx * along + Math.cos(h1 + t * 0.3 * mo) * (1.2 + 2.6 * h2) + st.fx * 1.5 * Math.sin(t * 0.5 + i) * mo; const z = oz + st.rz * along + Math.sin(h1 + t * 0.3 * mo) * (1.2 + 2.6 * h2) + st.fz * 1.5 * Math.sin(t * 0.5 + i) * mo; const y = 1.8 + 1.7 * h2 + 0.5 * Math.sin(t * 0.9 + i * 1.9) * mo;
        const flap = mo ? 0.6 + 0.4 * Math.abs(Math.sin(t * 3.6 + i * 1.3)) : 0.9; put(i, x, y + P.jungleY(ox, oz), z, 0.55 * flap + 0.1, 0.95 * on * dry * lightDay, CELL.butterfly, hash(i * 3 + 9) < 0.5 ? 1 : -1); }
      for (let j = 0; j < 4; j++) { const i = nn - 4 + j; const x = st.ax + (j - 1.5) * 12 + 3 * Math.sin(t * 0.05 + j) * mo; const z = st.az + 6 * (j % 2 ? 1 : -1) + 8; put(i, x, 6.5 + 1.2 * j, z, 10 + 2 * j, (0.1 + 0.04 * Math.sin(t * 0.2 + j) * mo) * (0.35 * day.noon + 0.65 * (1 - day.night)) * lightDay, CELL.soft); } // soft gold glows (normal blend: they only warm, never brighten)
    } else { // winter: a low mist in the valley and a sleeping sloth
      const nm = nn - 3; const W = 26;
      for (let i = 0; i < nm; i++) { const bx = hash(i * 5 + 1) * W + t * 0.12 * mo; const bz = hash(i * 5 + 2) * W; const x = cx0 + ((((bx - cx0) % W) + W) % W) - W / 2; const z = cz0 + ((((bz - cz0) % W) + W) % W) - W / 2; const val = 0.3 + 0.7 * sstep(1 - Math.abs(z - riverZ(x)) / 14);
        put(i, x, P.jungleY(x, z) + 0.45 + 0.5 * hash(i * 5 + 3), z, 8 + 3.5 * hash(i * 5 + 4), Math.min(0.9, 1.15 * val * (0.8 + 0.2 * Math.sin(t * 0.13 + i) * mo) * (1 - 0.25 * day.noon)), CELL.soft); }
      for (let j = 0; j < 3; j++) { const i = nn - 3 + j; const u = mo ? (((t * 0.18 + j / 3) % 1)) : (j + 0.5) / 3; put(i, S.slothAt.x + 0.25 + 0.3 * u, S.slothAt.y + 0.7 + 0.9 * u, S.slothAt.z, 0.28 + 0.22 * u, Math.sin(u * Math.PI) * 0.85 * lightDay, CELL.z); }
    }
  }

  /** @param {number} dt @param {number} t @param {number} cx @param {number} cz @param {number} env */
  function toucanUpdate(dt, t, cx, cz, env) {
    const T = S.toucan; const d = Math.hypot(cx - T.x, cz - T.z);
    if (mo) { if (d < V13.shy.toucan) { st.toucanFlee = ease(st.toucanFlee, 1, dt, 2.2); st.toucanBack = t + 7; } else if (t >= st.toucanBack) st.toucanFlee = ease(st.toucanFlee, 0, dt, 0.6); }
    const f = st.toucanFlee; const s = side(T.fx, T.fz); const bob = mo ? 0.02 * Math.sin(t * 1.3) : 0;
    const away = f * f; // it hops up and sails off, away from her
    const ax = d > 0.01 ? (T.x - cx) / d : T.fx; const az = d > 0.01 ? (T.z - cz) / d : T.fz;
    const a = env * (1 - sstep((f - 0.55) / 0.45));
    if (a < 0.01) { hide(iToucan); return; }
    put(iToucan, T.x + ax * away * 7, T.y + 0.45 + bob + away * 3.5, T.z + az * away * 7, 1.5 * (1 - 0.3 * away), a, CELL.toucan, f > 0.2 ? side(ax, az) : s);
  }

  /** @param {number} dt @param {number} t @param {number} cx @param {number} cz @param {number} env */
  function troopUpdate(dt, t, cx, cz, env) {
    const B = V13.bridge; const g0 = P.jungleY(B.x, B.z); const top = g0 + 0.78; const lead = B.long + 2.6; const L = 2 * lead; // the walk of the troop: bank to bank
    const space = 1.25; const cross = L + space * nMk + 1;
    const running = st.troopS >= 0 && st.troopS < cross;
    if (!running && env > 0.85 && t >= st.troopNext && mo) { st.troopS = 0; st.troopDir = st.crossings % 2 ? -1 : 1; st.crossings++; }
    if (!mo) st.troopS = L * 0.5 + 0.8; // still: sitting along the log
    // she is near the troop: it waits (she is never in the way, they are only pictures; but a shy troop stays on the bank)
    let near = false;
    /** @param {number} i @param {{ x: number, y: number, z: number, s: number }} out */
    const posOf = (i, out) => { const s = st.troopS - i * space; const z = B.z + st.troopDir * (-lead + s); const onLog = Math.abs(z - B.z) < B.long - 0.3; out.z = z; out.x = B.x + (onLog ? 0.1 * Math.sin(i * 2) : 0.4 * Math.sin(i * 1.7)); out.y = onLog ? top : Math.max(P.jungleY(out.x, z), top - 0.78 * (1 - sstep((B.long + 0.3 - Math.abs(z - B.z)) / 0.9))); out.s = s; return out; };
    if (running || !mo) for (let i = 0; i < nMk; i++) { posOf(i, _c); if (_c.s > 0 && _c.s < L && Math.hypot(_c.x - cx, _c.z - cz) < V13.shy.troop) near = true; }
    if (running && mo && !near) st.troopS += dt * 1.15;
    if (st.troopS >= cross && mo) { st.troopS = -1; st.troopNext = t + 40 + 40 * hash(st.crossings * 5 + 3); }
    for (let i = 0; i < nMk; i++) {
      if (st.troopS < 0 || env < 0.02) { hide(iMonkey + i); mk[i * 4 + 3] = 0; continue; }
      posOf(i, _c); const u = _c.s; const edge = Math.min(sstep(u / 1.8), sstep((L - u) / 1.8)); const hop = mo && !near ? Math.abs(Math.sin(t * 5 + i * 1.9)) * 0.05 : 0;
      put(iMonkey + i, _c.x, _c.y + 0.4 + hop, _c.z, i === 1 ? 1.4 : 1.25 - 0.05 * i, env * edge, CELL.monkey, side(0, st.troopDir)); mk[i * 4] = _c.x; mk[i * 4 + 1] = _c.y + 0.4 + hop; mk[i * 4 + 2] = _c.z; mk[i * 4 + 3] = env * edge;
      if (i === 1) { const rb = st.troopS < 0 ? 0 : 1; put(iBaby, _c.x + 0.02, _c.y + 0.72 + hop, _c.z + 0.04 * st.troopDir, 0.5, env * edge * rb, CELL.monkey, side(0, st.troopDir)); }
    }
    if (nMk < 2 || st.troopS < 0 || env < 0.02) hide(iBaby);
  }

  /** @param {number} dt @param {number} t @param {number} cx @param {number} cz @param {number} env */
  function capyUpdate(dt, t, cx, cz, env) {
    const C = S.capy; const ox = C[0].x; const oz = C[0].z; const d = Math.hypot(cx - ox, cz - oz);
    if (mo) { if (d < V13.shy.capy) { st.capySub = ease(st.capySub, 1, dt, 0.7); st.capyBack = t + 8; } else if (t >= st.capyBack) st.capySub = ease(st.capySub, 0, dt, 0.35); }
    const sub = st.capySub;
    for (let i = 0; i < nCap; i++) {
      if (env < 0.02) { hide(iCapy + i); continue; }
      const c = C[i]; const x = c.x - 0.3 * sub * i; const z = c.z - sub * (1.6 + 0.2 * i); const g = P.jungleY(x, z); const breathe = mo ? 0.012 * Math.sin(t * 1.6 + i) : 0;
      put(iCapy + i, x, g + 0.28 * c.s + 0.12 - 0.32 * sub * sub + breathe, z, 1.7 * c.s * (1 + breathe), env * (1 - 0.25 * sub), CELL.capy, side(-1, 0.2));
    }
  }

  /** @param {number} dt @param {number} t @param {number} cx @param {number} cz @param {number} env */
  function danceUpdate(dt, t, cx, cz, env) {
    const C = S.pool; const near = Math.hypot(cx - C.x, cz - C.z) < V13.shy.dance;
    if (mo) st.fireOpen = ease(st.fireOpen, near ? 1 : 0, dt, near ? 1.6 : 0.5);
    const blink = 0.86 + 0.14 * (mo ? Math.sin(t * 1.7) : 1); // they all glow together
    for (let j = 0; j < nFire; j++) {
      if (env < 0.02) { hide(iFire + j); continue; }
      const ring = j % 2; const a = (mo ? t * (ring ? -0.55 : 0.7) : 0) + (j / nFire) * TAU * 2; const r = (1.5 + 0.9 * ring + 0.35 * Math.sin(t * 0.8 + j) * mo) * (1 + 0.7 * st.fireOpen);
      const fx = C.x + Math.cos(a) * r; const fz = C.z + Math.sin(a) * r; const far = Math.min(1.9, Math.max(0.8, Math.hypot(fx - st.camX, fz - st.camZ) / 8)); // pass 14: they keep one apparent size from near and far (a far firefly read as a speck)
      put(iFire + j, fx, C.y + 0.25 * ring + 0.3 * Math.sin(a * 2 + t * 0.6 * mo) + 0.25 * (j % 3), fz, 2.0 * far * (0.85 + 0.2 * Math.sin(t * 3 + j * 1.7) * mo), Math.min(1, env * blink * 1.15), CELL.glow);
    }
  }

  /** @param {number} dt @param {number} t @param {number} cx @param {number} cz @param {ReturnType<typeof dayAt>} day @param {number} rain @param {{ position: { x: number, y: number, z: number } } | null} camera */
  function bowUpdate(dt, t, cx, cz, day, rain, camera) {
    const B = V13.bridge; const g0 = P.jungleY(B.x, B.z);
    const on = Math.abs(cx - B.x) < B.half && Math.abs(cz - B.z) < B.long ? 1 : 0;
    const want = on * bowAngle(day) * (1 - Math.min(1, rain * 2));
    st.bow = ease(st.bow, want, dt, want > st.bow ? 0.7 : 0.5);
    if (st.bow > 0.02 && !st.bowLatched && camera) { // the arc stands in the spray ahead of her, where the camera looks, and stays put while it shows
      const dx = cx - camera.position.x; const dz = cz - camera.position.z; const L = Math.hypot(dx, dz) || 1; const k = 5.2;
      st.bowX = cx + (dx / L) * k; st.bowZ = cz + (dz / L) * k; st.bowYaw = Math.atan2(dx / L, dz / L); st.bowLatched = true;
    }
    if (st.bow < 0.01) { st.bowLatched = false; for (let j = 0; j < 3; j++) { hide(iBow + j); hide(iMist + j); hide(iGlint + j); } return; }
    if (!st.bowLatched) return;
    const R = 3.1; const a = st.bow * 0.7; const rx = -Math.cos(st.bowYaw); const rz = Math.sin(st.bowYaw); // along the arc's plane (right of the view)
    const yb = g0 + 0.1; const size = R * 1.6; // a cell is 64 px, the ring 40 px: the ring is R metres, the cell R * 1.6
    for (let j = 0; j < 3; j++) { const phi = [Math.PI * 5 / 6, Math.PI / 2, Math.PI / 6][j]; put(iBow + j, st.bowX + rx * R * Math.cos(phi), yb + R * Math.sin(phi), st.bowZ + rz * R * Math.cos(phi), size, a, CELL.arcL + j); }
    for (let j = 0; j < 3; j++) { const s = (j - 1) * 1.2; const rise = mo ? 0.2 * Math.sin(t * 0.5 + j) : 0; put(iMist + j, st.bowX + rx * (s * 1.4) + 0.5 * Math.sin(t * 0.3 + j) * mo, yb + 0.6 + rise + 0.4 * j, st.bowZ + rz * (s * 1.4), 2.6 + 0.4 * j, st.bow * 0.3, CELL.soft); }
    for (let j = 0; j < 3; j++) { const th = (0.2 + 0.28 * j) * Math.PI + (mo ? 0.12 * Math.sin(t * 0.9 + j * 2) : 0); put(iGlint + j, st.bowX + rx * Math.cos(th) * R * 0.96, yb + Math.sin(th) * R * 0.9 + size * 0.2, st.bowZ + rz * Math.cos(th) * R * 0.96, 0.28 + 0.12 * (mo ? Math.sin(t * 2.3 + j * 1.9) : 0), st.bow * 0.8 * (0.6 + 0.4 * (mo ? Math.sin(t * 2.3 + j * 1.9) : 1)), CELL.spark); }
  }

  // ---- pass 14 (a): the festive evening: the string along the eave and ridge, the star (or a door glow) and the garlands
  /** @param {number} t @param {ReturnType<typeof dayAt>} day @param {number} rain */
  function festUpdate(t, day, rain) {
    if (!FP.length) return;
    const ev = eveningOf(day); const still = !mo; const dim = 1 - 0.3 * Math.min(1, rain);
    for (let j = 0; j < FP.length; j++) {
      const f = FP[j]; const i = iFest + j; const big = f.cell === 'star' || f.cell === 'glow';
      const sw = mo && !big ? 0.05 * Math.sin(t * 0.9 + f.ph) : 0; const tw = twinkle(j, t, still, ev);
      const a = f.cell === 'glow' ? (0.34 + 0.4 * ev) * (still ? 1 : 0.88 + 0.12 * Math.sin(t * 1.3)) : f.cell === 'star' ? 0.7 + 0.3 * ev : f.cell === 'leaf' ? 0.95 : Math.min(1, tw + 0.1);
      put(i, f.x + sw, f.y, f.z, f.size * (f.cell === 'lantern' ? 0.92 + 0.12 * ev : 1), a * dim, CELL[/** @type {keyof typeof CELL} */ (f.cell)]);
    }
  }

  // ---- pass 14 (c): her voice and moves are answered
  /** @param {number} dt @param {number} t @param {number} cx @param {number} cz @param {number} rain */
  function answerUpdate(dt, t, cx, cz, rain) {
    /** @param {string} fn @param {number} k @param {number} [v] */
    const say = (fn, k, v) => { try { voice?.[fn]?.(k, /** @type {number} */ (v)); } catch { /* the walk's audio only, and optional */ } };
    if (st.meowed) { st.meowed = false; if (t >= st.nextMeow) { st.nextMeow = t + V14.gap; st.ansT0 = t; st.ansI = 0; st.meows++; st.waveT = t; st.chimeT = t; say('chime', 60 + st.meows * 3, 0.55); } }
    if (st.landed) { st.landed = false; if (t >= st.nextLand && onBridge(cx, cz)) { st.nextLand = t + V14.gap; st.landT = t; st.landX = cx; st.landZ = cz; st.landY = P.jungleY(P.LOG_BRIDGE.x, P.LOG_BRIDGE.z) + 0.78; st.lands++; say('knock', 20 + st.lands); } }
    const A = V14.answer; const script = /** @type {[number, string, number][]} */ ([[A.parrot1, 'call', 0], [A.frog, 'croak', 0], [A.parrot2, 'call', 1], [A.frog + A.step * 2, 'croak', 1], [A.frog + A.step * 3, 'croak', 2]]);
    while (st.ansI < script.length && t >= st.ansT0 + script[st.ansI][0]) {
      const [, fn, who] = script[st.ansI]; st.ansI++;
      if (fn === 'call') { st.parT[who] = t; say('call', 300 + st.meows * 7 + who * 11); } else { const j = who % Math.max(1, nNote); if (nNote > 0) noteT[j] = t; say('croak', 500 + st.meows * 5 + who * 3); }
    }
    // the two parrots cross her view in turn, calling (still, in reduced motion: they perch ahead of her)
    const lx = st.rx; const lz = st.rz; const fx = st.fx; const fz = st.fz;
    for (let j = 0; j < nPar; j++) {
      const age = t - st.parT[j]; const i = iPar + j;
      if (!(age >= 0 && age < 2.1)) { hide(i); continue; }
      const u = mo ? age / 2.1 : 0.5; const lat = (j ? 1 : -1) * (4.5 - 9 * u); const ax = cx + fx * 5.8 + lx * lat; const az = cz + fz * 5.8 + lz * lat;
      put(i, ax, P.jungleY(ax, az) + 2.7 + (mo ? 0.5 * Math.sin(u * Math.PI) + 0.06 * Math.sin(age * 14) : 0), az, 1.7, sstep(age / 0.2) * (1 - sstep((age - 1.6) / 0.5)), CELL.parrot, (j ? -1 : 1) * (mo ? 1 : 1));
    }
    // the monkeys on the log bridge wave (only when they are crossing)
    const wa = t - st.waveT;
    for (let j = 0; j < nArm; j++) {
      const i = iArm + j; const m = j === 0 ? 1 : 0; // the mother (with the baby on her back) and the next one
      if (!mo || !(wa >= 0.3 && wa < 0.3 + V14.wave) || mk[m * 4 + 3] < 0.3 || st.troopS < 0) { hide(i); continue; }
      const u = (wa - 0.3) / V14.wave; const fl = Math.floor(wa * 4 + j) % 2 ? 1 : -1;
      put(i, mk[m * 4] + 0.18 * fl, mk[m * 4 + 1] + 0.62, mk[m * 4 + 2], 1.0, mk[m * 4 + 3] * sstep(u / 0.1) * (1 - sstep((u - 0.82) / 0.18)), CELL.arm, fl);
    }
    // the porch wind-chime: a few glints in the air round it
    const ca = t - st.chimeT;
    for (let j = 0; j < nGl; j++) {
      const i = iGl + j; const age = ca - 0.3 - j * 0.22;
      if (!mo || !(age >= 0 && age < 1.5)) { hide(i); continue; }
      const u = age / 1.5; put(i, CHIME_AT.x + 0.35 * Math.cos(j * 2.4 + age * 3), CHIME_AT.y - 0.3 * j * 0.4 + 0.12 * Math.sin(age * 9 + j), CHIME_AT.z + 0.2 * Math.sin(j * 2.4), 0.3 + 0.2 * (1 - u), Math.sin(u * Math.PI) * 0.9, CELL.spark);
    }
    // a landing on the log bridge: a few leaves shaken loose and a ring of dust at the knock
    const la = t - st.landT;
    for (let j = 0; j < nLf; j++) {
      const i = iLf + j; const age = la - 0.08 * j;
      if (!mo || !(age >= 0 && age < 2.3)) { hide(i); continue; }
      const u = age / 2.3; const a0 = j * 2.1 + 0.4;
      put(i, st.landX + Math.cos(a0) * (0.4 + 0.9 * u) + 0.25 * Math.sin(age * 3 + j), st.landY + 3.0 - 3.2 * u * (0.55 + 0.45 * u), st.landZ + Math.sin(a0) * (0.4 + 0.9 * u) + 0.2 * Math.cos(age * 2.6), 1.2, sstep(age / 0.15) * (1 - sstep((u - 0.85) / 0.15)), CELL.leaf, j % 2 ? 1 : -1);
    }
    for (let j = 0; j < nKn; j++) {
      const i = iKn + j; const age = la - 0.12 * j;
      if (!mo || !(age >= 0 && age < 0.7)) { hide(i); continue; }
      const u = age / 0.7; put(i, st.landX, st.landY + 0.1, st.landZ, 0.9 + 1.5 * u, 0.7 * (1 - u) * (1 - u), CELL.ring);
    }
  }

  // ---- pass 14 (d): the night chorus on a rare night (crickets and frogs on the beat, the fungus breathing with them)
  /** @param {number} dt @param {number} t @param {ReturnType<typeof dayAt>} day @param {number} rain @param {boolean} hush */
  function chorusUpdate(dt, t, day, rain, hush) {
    const nk = Math.floor(t / DAY + 0.12 + 0.58); const want = chorusAt(day, nk, seed) * (rain > 0.04 ? 0 : 1);
    st.nightK = nk; st.chorusK = ease(st.chorusK, want, dt, 0.6);
    const b = Math.floor(t / V14.beat);
    if (b !== st.beat) {
      st.beat = b;
      if (st.chorusK > 0.35 && !hush) {
        st.beats++; try { voice?.chorus?.(0, st.beats); if (st.beats % 2 === 0 && st.singing) voice?.chorus?.(1, st.beats); } catch { /* optional audio */ }
        if (st.beats % 2 === 0 && nNote > 0 && st.singing) noteT[st.beats % nNote] = t;
      }
    }
    for (let j = 0; j < FUNG.length; j++) {
      const f = FUNG[j]; const i = iFung + j; const g = st.chorusK * fungusPulse(t, j, !mo);
      if (st.chorusK < 0.03) { hide(i); continue; }
      put(i, f.x, f.y, f.z, 1.9 + 0.8 * g, Math.min(1, 0.25 + 0.85 * g) * st.chorusK, CELL.glow);
    }
  }

  return {
    pts, quarter: Q, sloth: SL, counts: { points: N, room: room.count, small: small.count, small17: small17.count, small18: small18.count, small19: small19.count, small20: small20.count, small21: small21.count, small22: small22.count, small23: small23.count, season: nS, monkeys: nMk, capy: nCap, fire: nFire, notes: nNote }, state: st, sites: S, update, fest, festSlots: FP.length,
    dispose() { offs.forEach((f) => f()); scene.remove(pts); geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}
