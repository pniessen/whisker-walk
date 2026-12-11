// =============================================================================
// THE SQUARE'S FESTIVE EVENINGS AND SURPRISES (Market beauty pass 11). Part of the Market's story stage (marketstagelife.js): no
// caster is added. One pooled Points of little painted pictures (its own 8 x 4 sheet drawn in code, normal blend,
// the pass 10 shader), and a few lines in the shop windows (marketfacade.js).
// Cloth, chalk and the lights' wire are geometry (marketflats.js: two triangles a cloth), so nothing flat hangs in the air.
//   * THE REAL HOLIDAY, by the game's own calendar (holidays.js activeHolidays and nightOf, and the Settings choice 'holidayDecor' the
//     walk hands in; `?holiday=` overrides it as everywhere): Christmas strings small red, gold and green bulbs along every awning
//     and a chestnut roaster steams at the baker's counter; Hanukkah strings blue and white ones and a menorah burns in a window, one
//     more light each night; both at once alternate; Winter Lights (late Dec to 6 Jan) is warm gold and ice white; and in autumn,
//     on any other day, a harvest fair's bunting hangs along the awnings. The bulbs glow bigger as the evening comes. Off shows none.
//   * A MUSIC BOX at the fiddler's feet: sit still beside it at dusk and its lid opens, a dancer turns and a few soft bell notes rise.
//   * A SMALL PARADE (on about one walk in six, ctx.parade forces it): five children with a drum, ribbons and flags cross the square once
//     and throw confetti. Nothing is counted.
// A pure function of the walk's seconds (hash01, no Math.random, no clock read here: the date comes in as ctx.now). Reduced motion keeps
// the lights and bunting still and shows no steam, box playing or parade; lite and bare draw none. Everything is made once.
// =============================================================================
import * as THREE from 'three'; import { cuesOn, deco } from '../cues.js';
import { hash01 } from './warehouselook.js';
import { withLocalUuids } from './localuuids.js';
import { activeHolidays, nightOf } from '../holidays.js';
import { STALLS, MUSICIAN, awningHeight, fromStall } from './marketplan.js';
import { seasonOf } from './marketseason.js';
import { makeSheet, VERT, FRAG, CELL, COLS, ROWS } from './marketrhythm.js';
import { person, oval, limb, soft } from './marketpaint.js';
import { createFlats, createWire } from './marketflats.js';
import { BARE_RUNG } from '../render/quality.js';
import { VN, VCELLS, paintVoice, createVoice } from './marketvoice.js';
import { SN, SCELLS, paintStreet, createStreet } from './marketstreet.js';

export const FSALT = 613;
const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const PI = Math.PI;

// which festival the square wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', christmas, hanukkah, night } or null.
// The same rule as holidaydecor.js decorSet (a chosen holiday that is not in its window falls back to Automatic), kept here because that
// chunk is the lazy decor's; a test holds the two equal. 'off' dresses nothing, harvest bunting included.
/** @typedef {{ kind: 'christmas' | 'hanukkah' | 'both' | 'winter' | 'harvest', christmas: boolean, hanukkah: boolean, night: number }} Fest */
/** @typedef {{ tier?: { shadows?: boolean, name?: string, rung?: number } | null, reducedMotion?: boolean, festive?: string, fest?: Fest | null, night?: boolean, dusk?: boolean, visits?: number, parade?: boolean, ground?: { y?: (x: number, z: number) => number } | null, voice?: string, street?: string, vforce?: string | null, puddles?: number[][], onToll?: () => void }} FestCtx */
/** @typedef {import('three').Scene} Scene */
/** @typedef {{ x: number, z: number }} Cat */
/** @typedef {{ musicBox?: (d: number) => void }} Sound */
/** @param {string} [pick] @param {Date} [now] @param {string} [season] @returns {Fest | null} */
export function festivalOf(pick = 'auto', now = new Date(), season = undefined) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas');
  let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  if ((season ?? seasonOf(now)) === 'autumn') return { kind: 'harvest', christmas: false, hanukkah: false, night: 0 };
  return null;
}

// the parade runs on about one walk in six (the walk's visit count to the square picks it; ctx.parade true/false forces it)
export const PARADE = Object.freeze({ chance: 0.17, speed: 1.15, z: 6.8, from: 22, spread: 50, span: 17, gap: 1.25, kids: 5, rate: 0.5 });
export const paradeOn = (/** @type {number | undefined} */ visits) => hash01(Math.floor(visits ?? 0), 3, FSALT) < PARADE.chance;
const BOX = Object.freeze({ x: MUSICIAN.x - 0.75, z: MUSICIAN.z + 0.55, near: 2.4, still: 2.2, evening: 0.6, secs: 6, gap: 60 });

export const FCELLS = Object.freeze({ bulb: 0, flag: 1, roaster: 2, puff: 3, boxShut: 4, boxOpen: 5, note: 6, drumA: 8, drumB: 9, ribbonA: 10, ribbonB: 11, flagA: 12, flagB: 13, conf: 15, confLong: 16, sparkle: 17 });

function paintSheet(/** @type {CanvasRenderingContext2D} */ g) {
  const R = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const E = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ rx, /** @type {number} */ ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); };
  const glow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ rgb, /** @type {number} */ a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const at = (/** @type {number} */ i, /** @type {() => void} */ f) => { g.save(); g.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); f(); g.restore(); };
  at(FCELLS.bulb, () => { glow(16, 19, 13, '255,255,255', 0.35); soft(g, '#4a443c', 12.5, 0, 7, 9, 2); E('#ffffff', 16, 18, 9, 10); E('#ffffff', 12.6, 15, 2.6, 3.4); });
  at(FCELLS.flag, () => { R('#777', 3, 0, 26, 2); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(4, 2); g.lineTo(28, 2); g.lineTo(16, 28); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(8, 4); g.lineTo(16, 22); g.moveTo(24, 4); g.lineTo(16, 22); g.stroke(); });
  at(FCELLS.roaster, () => { limb(g, '#5a4030', 2.5, [11, 22, 8.5, 30]); limb(g, '#5a4030', 2.5, [21, 22, 23.5, 30]); E('#8a5a2c', 16, 20, 11, 5); E('#c88a48', 16, 18, 11, 4.2); E('#ff8a28', 16, 18, 8, 2.6); E('#6a3a18', 12, 17.5, 2.4, 1.7); E('#6a3a18', 17, 18, 2.4, 1.7); E('#6a3a18', 21, 17.5, 2.2, 1.6); limb(g, '#8a5a2c', 2, [3.5, 17, 7, 17]); });
  at(FCELLS.puff, () => glow(16, 16, 15, '255,255,255', 0.9));
  const box = (/** @type {boolean} */ open) => () => {
    soft(g, '#7a4a26', 5, 19, 22, 11, 3); soft(g, '#a8683a', 5, 19, 22, 3.4, 1.6); soft(g, '#caa040', 13.6, 22, 4.8, 4.6, 1.8);
    if (open) { soft(g, '#a8683a', 6, 5.5, 20, 14, 4); soft(g, '#e8c8a0', 7.6, 8, 16.8, 10, 3); oval(g, '#f0a0c0', 16, 11.6, 2.2, 2.2); soft(g, '#f0a0c0', 14.2, 13.4, 3.6, 4.4, 1.6); oval(g, '#f6e8d0', 16, 17.6, 4.4, 1); } else { soft(g, '#8a5430', 5, 12.5, 22, 8, 4); soft(g, '#a8683a', 6, 13.4, 20, 2.4, 1.2); soft(g, '#caa040', 13.6, 16.6, 4.8, 3.8, 1.4); }
  };
  at(FCELLS.boxShut, box(false)); at(FCELLS.boxOpen, box(true));
  at(FCELLS.note, () => { E('#ffffff', 11, 24, 5.5, 4); R('#ffffff', 15, 6, 2.2, 19); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(17, 6); g.quadraticCurveTo(25, 9, 22, 17); g.lineTo(20, 14); g.quadraticCurveTo(22, 11, 17, 10); g.fill(); });
  // a little child, feet at the cell's bottom (marketpaint.js), holding a drum, a ribbon or a flag: o = { shirt, hair, step 1|2, prop }
  const kid = (/** @type {{ shirt: string, hair: string, step: number, prop: string }} */ o) => {
    const { prop } = o;
    person(g, o);
    if (prop === 'drum') { soft(g, '#c83a3a', 8.5, 18.5, 15, 8.5, 3); oval(g, '#f0e0b0', 16, 19.6, 7.4, 2); limb(g, '#f0e0b0', 1.4, [10, 26, 22, 26]); limb(g, '#8a5a2a', 1.4, [22.5, 18, 25, 11]); oval(g, '#ffffff', 25, 11, 1.6, 1.6); }
    else if (prop === 'ribbon') { limb(g, '#8a5a2a', 1.6, [24.5, 24, 26, 4]); g.strokeStyle = '#e8503a'; g.lineWidth = 2; g.beginPath(); g.moveTo(26, 4); g.quadraticCurveTo(31, 6, 27, 11); g.quadraticCurveTo(22, 14, 28, 19); g.stroke(); g.strokeStyle = '#f0c030'; g.beginPath(); g.moveTo(26, 4); g.quadraticCurveTo(21, 5, 24, 10); g.stroke(); }
    else { limb(g, '#8a5a2a', 1.6, [24, 24, 26, 2]); g.fillStyle = '#3a8ad8'; g.beginPath(); g.moveTo(27, 1); g.quadraticCurveTo(30, 3, 32, 4); g.quadraticCurveTo(29, 6, 26.6, 8.6); g.fill(); }
  };
  at(FCELLS.drumA, () => kid({ shirt: '#d8a02a', hair: '#3a2418', step: 1, prop: 'drum' })); at(FCELLS.drumB, () => kid({ shirt: '#d8a02a', hair: '#3a2418', step: 2, prop: 'drum' }));
  at(FCELLS.ribbonA, () => kid({ shirt: '#8a5aa8', hair: '#c8a060', step: 1, prop: 'ribbon' })); at(FCELLS.ribbonB, () => kid({ shirt: '#8a5aa8', hair: '#c8a060', step: 2, prop: 'ribbon' }));
  at(FCELLS.flagA, () => kid({ shirt: '#e06a8a', hair: '#7a4a20', step: 1, prop: 'flag' })); at(FCELLS.flagB, () => kid({ shirt: '#e06a8a', hair: '#7a4a20', step: 2, prop: 'flag' }));
  at(FCELLS.conf, () => soft(g, '#ffffff', 7, 8, 18, 15, 6));
  at(FCELLS.confLong, () => soft(g, '#ffffff', 2, 11, 28, 9, 4.4));
  at(FCELLS.sparkle, () => { glow(16, 16, 11, deco('255,240,190', '255,255,255'), 0.9); if (cuesOn()) return; R('#fffbe8', 15, 5, 2, 22); R('#fffbe8', 5, 15, 22, 2); });
  paintVoice({ g, at, R, E }); // beauty pass 12 (marketvoice.js): cells 18 to 27
  paintStreet({ g, at, R, E }); // beauty pass 13 (marketstreet.js): cells 32 to 38
}

// the bulbs' and bunting's colours (linear tints; the sheet's bulbs and flags are white)
const PAL = Object.freeze({
  christmas: [[1, 0.1, 0.08], [1, 0.74, 0.2], [0.1, 0.85, 0.25]],
  hanukkah: [[0.15, 0.4, 1], [0.92, 0.96, 1], [0.5, 0.72, 1]],
  winter: [[1, 0.78, 0.3], [0.72, 0.9, 1], [1, 0.9, 0.62]],
  harvest: [[0.95, 0.46, 0.08], [0.72, 0.12, 0.08], [0.95, 0.72, 0.16], [0.42, 0.62, 0.16], [0.6, 0.32, 0.12]],
});
const CONF = [[1, 0.25, 0.3], [1, 0.8, 0.2], [0.3, 0.7, 1], [0.4, 0.9, 0.4], [1, 0.5, 0.8], [0.7, 0.5, 1]];

const SHOPS = STALLS.filter((s) => s.w > 0);
const NS = SHOPS.length;
const PER = 6;
/** @type {Record<string, number>} */ const N = { bulb: NS * PER, roaster: 1, steam: 3, box: 1, boxGlow: 1, dancer: 1, note: 3, kid: PARADE.kids, conf: 34, ...VN, ...SN };
/** @type {Record<string, number>} */ const I = {};
let total = 0;
for (const k of Object.keys(N)) { I[k] = total; total += N[k]; }
export const FEST_COUNT = total;
const BAKER = Math.max(0, SHOPS.findIndex((s) => s.id === 'baker'));
const KIDS = [FCELLS.drumA, FCELLS.ribbonA, FCELLS.flagA, FCELLS.ribbonA, FCELLS.drumA];

// createFest(scene, { reducedMotion, tier, fest, night, dusk, visits, parade, ground }) -> { points, update(...), state, dispose() } | null
export function createFest(/** @type {Scene | null | undefined} */ scene, /** @type {FestCtx} */ ctx = {}) {
  if (!scene) return null;
  const tier = ctx.tier ?? null;
  const lite = !!tier && (tier.shadows === false || tier.name === 'low' || (tier.rung ?? 0) >= 3);
  if (lite || (tier?.rung ?? 0) >= BARE_RUNG) return null;
  const reduced = !!ctx.reducedMotion;
  const festOn = ctx.festive !== 'off'; // a picture's 'before': no festive evening
  const fest = festOn ? ctx.fest ?? null : null;
  const night = !!ctx.night;
  const base = night ? 1 : ctx.dusk ? 0.85 : 0; // how dark it is before the day's own part is added
  const parade = festOn && !reduced && !night && (ctx.parade ?? paradeOn(ctx.visits));
  const gy = ctx.ground?.y ? ctx.ground.y(0, 0) : 0;
  const pos = new Float32Array(total * 3); const cell = new Float32Array(total); const size = new Float32Array(total);
  const flip = new Float32Array(total); const alpha = new Float32Array(total); const tint = new Float32Array(total * 3).fill(1);
  const geo = new THREE.BufferGeometry();
  for (const [name, arr, n] of /** @type {any[][]} */ ([['position', pos, 3], ['aCell', cell, 1], ['aSize', size, 1], ['aFlip', flip, 1], ['aAlpha', alpha, 1], ['aTint', tint, 3]])) geo.setAttribute(name, new THREE.BufferAttribute(arr, n));
  const made = withLocalUuids('market-fest', () => {
    const tex = makeSheet(paintSheet);
    const mat = new THREE.ShaderMaterial({ uniforms: { uAtlas: { value: tex }, uPx: { value: 270 }, uTone: { value: new THREE.Vector3(1, 1, 1) }, uSkip: { value: new THREE.Vector4(VCELLS.tarp, VCELLS.tarp, SCELLS.chalk1, SCELLS.chalk4) } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
    return { tex, mat, points: new THREE.Points(geo, mat) };
  });
  const { tex, mat, points } = made;
  points.name = 'marketFest';
  points.frustumCulled = false;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(points);
  const tone = mat.uniforms.uTone.value;
  let rx = 1; let rz = 0; // the camera's right, on the ground
  const put = (/** @type {number} */ j, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ c, /** @type {number} */ a, f = 0) => { pos[j * 3] = x; pos[j * 3 + 1] = y + s * 0.5; pos[j * 3 + 2] = z; size[j] = s; cell[j] = c; alpha[j] = a; flip[j] = f; };
  const tintOf = (/** @type {number} */ j, /** @type {number[]} */ c) => { tint[j * 3] = c[0]; tint[j * 3 + 1] = c[1]; tint[j * 3 + 2] = c[2]; };

  const flipOf = (/** @type {number} */ dx, /** @type {number} */ dz) => (dx * rx + dz * rz < 0 ? 1 : 0);
  // beauty pass 12 (marketvoice.js): her voice and moves, the shower's canopies, the cafe's steam, the market cat and the delivery bicycle
  const voice = ctx.voice === 'off' ? null : createVoice({ put, alpha, tintOf, I, gy, reduced, night, force: ctx.vforce ?? null, puddles: (ctx.puddles ?? []).map((/** @type {number[]} */ p) => ({ x: p[0], z: p[1], rx: p[2], rz: p[3] })) });
  // beauty pass 13 (marketstreet.js): the street artist's chalk picture and the church bells' flock of pigeons
  const street = ctx.street === 'off' ? null : createStreet({ put, alpha, tintOf, I, gy, reduced, night, force: ctx.vforce ?? null, onToll: ctx.onToll });
  // the shower's canopies hang from the awnings and the chalk picture lies on the cobbles: geometry that follows their slots
  const flats = [
    createFlats(points, tex, Array.from({ length: voice ? VN.tarp : 0 }, (_, i) => ({ j: I.tarp + i, yaw: Math.atan2(SHOPS[i].face.x, SHOPS[i].face.z) })), 'canopy', { cols: COLS, rows: ROWS, drop: 0.5 }),
    createFlats(points, tex, Array.from({ length: street ? SN.chalk : 0 }, (_, i) => ({ j: I.chalk + i })), 'ground', { cols: COLS, rows: ROWS, y: gy + 0.03 }),
  ];
  // the bulbs or bunting along every awning's front edge: where they hang and their colours, set once
  const bx = new Float32Array(N.bulb); const by = new Float32Array(N.bulb); const bz = new Float32Array(N.bulb);
  const lights = fest && fest.kind !== 'harvest';
  const kind = fest?.kind;
  for (let i = 0; i < NS; i++) {
    const s = SHOPS[i];
    for (let k = 0; k < PER; k++) {
      const j = i * PER + k;
      const lx = ((k + 0.5) / PER - 0.5) * s.w * 0.94; const lz = s.d / 2 + 0.47;
      const p = fromStall(s, lx, lz);
      bx[j] = p.x; bz[j] = p.z; by[j] = awningHeight(s, lx, lz) + gy - (fest?.kind === 'harvest' ? 0.02 : 0.1); // the wire's height there
      if (!fest) { alpha[I.bulb + j] = 0; continue; }
      const pal = kind === 'both' ? PAL[(i + k) % 2 ? 'christmas' : 'hanukkah'] : PAL[/** @type {Exclude<Fest['kind'], 'both'>} */ (kind)];
      tintOf(I.bulb + j, pal[(k + i) % pal.length]);
      cell[I.bulb + j] = lights ? FCELLS.bulb : FCELLS.flag;
    }
  }
  // the wire they hang on: post to post along each awning's front edge, through every bulb's socket, sagging a little between
  const wireAt = (/** @type {number} */ i, /** @type {number} */ lx) => { const s = SHOPS[i]; const p = fromStall(s, lx, s.d / 2 + 0.47); return [p.x, awningHeight(s, lx, s.d / 2 + 0.47) + gy - (lights ? 0.1 : 0.02), p.z]; };
  const wire = fest ? createWire(points, SHOPS.map((s, i) => {
    const xs = [-s.w / 2, ...Array.from({ length: PER }, (_, k) => ((k + 0.5) / PER - 0.5) * s.w * 0.94), s.w / 2];
    return xs.flatMap((lx, k) => { const here = wireAt(i, lx); if (!k) return [here]; const mid = wireAt(i, (xs[k - 1] + lx) / 2); mid[1] -= 0.035; return [mid, here]; });
  })) : null;
  // the roaster's puffs and the parade's kids are tinted white; confetti gets its colour
  for (let q = 0; q < N.conf; q++) tintOf(I.conf + q, CONF[q % CONF.length]);
  tintOf(I.note, [1, 0.85, 0.4]); tintOf(I.note + 1, [1, 0.7, 0.85]); tintOf(I.note + 2, [0.7, 0.9, 1]);
  tintOf(I.boxGlow, [1, 0.8, 0.45]);
  const roast = fest && (fest.christmas || fest.kind === 'winter');
  const PAR = { start: PARADE.from + hash01(Math.floor(ctx.visits ?? 0), 4, FSALT) * PARADE.spread, dir: hash01(Math.floor(ctx.visits ?? 0), 5, FSALT) < 0.5 ? -1 : 1, len: 2 * PARADE.span / PARADE.speed };
  const state = { kind: kind ?? null, glow: 0, box: { t: -1, next: 10, still: 0 }, parade: { on: parade, ...PAR } };
  let gone = false;

  function bulbs(/** @type {number} */ t) {
    if (!fest) return;
    const g = state.glow;
    for (let j = 0; j < N.bulb; j++) {
      const q = I.bulb + j;
      if (lights) {
        const tw = reduced ? 1 : 0.84 + 0.16 * Math.sin(t * 1.3 + j * 1.7);
        const s = 0.3 * (1 + 0.25 * g);
        put(q, bx[j], by[j] - s, bz[j], s, FCELLS.bulb, (0.78 + 0.22 * g) * tw); // its socket on the wire
      } else put(q, bx[j], by[j] - 0.36, bz[j], 0.36, FCELLS.flag, 1, j & 1);
    }
  }

  function roaster(/** @type {number} */ t) {
    const s = SHOPS[BAKER];
    const lx = -0.95; const lz = s.d / 2 + 0.45;
    const p = fromStall(s, lx, lz);
    const on = roast ? 1 : 0;
    put(I.roaster, p.x, gy - 0.04, p.z, 0.8, FCELLS.roaster, on); // on its own legs, on the cobbles
    for (let q = 0; q < N.steam; q++) {
      const f = reduced ? (q + 0.5) / N.steam : (t * 0.3 + q / N.steam) % 1;
      tintOf(I.steam + q, [0.9, 0.93, 1]);
      put(I.steam + q, p.x + Math.sin(t * 0.9 + q * 2) * 0.05 * (reduced ? 0 : 1), gy + 0.55 + f * 1.2, p.z, 0.5 + 0.5 * f, VCELLS.steam, on * (reduced ? 0.6 : 0.95 * Math.sin(PI * f))); // pass 12: bigger and greyer-edged, so it reads over the lantern's glare
    }
  }

  function box(/** @type {number} */ t, /** @type {number} */ dt, /** @type {Cat | null | undefined} */ cat, /** @type {number} */ still, /** @type {Sound | null | undefined} */ sound) {
    const b = state.box;
    put(I.box, BOX.x, gy, BOX.z, 0.42, b.t >= 0 ? FCELLS.boxOpen : FCELLS.boxShut, festOn ? 1 : 0);
    for (let q = 0; q < N.note; q++) alpha[I.note + q] = 0;
    alpha[I.boxGlow] = alpha[I.dancer] = 0;
    if (!cat || reduced) return;
    const d = Math.hypot(cat.x - BOX.x, cat.z - BOX.z);
    if (b.t < 0 && d < BOX.near && still >= BOX.still && state.glow >= BOX.evening && t >= b.next) { b.t = 0; b.next = t + BOX.gap; sound?.musicBox?.(d); }
    if (b.t < 0) return;
    b.t += dt;
    if (b.t > BOX.secs) { b.t = -1; return; }
    const fade = Math.min(1, b.t * 2, (BOX.secs - b.t) * 2);
    put(I.boxGlow, BOX.x, gy + 0.05, BOX.z, 0.95, FCELLS.puff, 0.4 * fade);
    put(I.dancer, BOX.x, gy + 0.36, BOX.z, 0.24, FCELLS.sparkle, 0.9 * fade, Math.floor(b.t * 3) % 2);
    for (let q = 0; q < N.note; q++) {
      const age = b.t - 0.5 - q * 0.8;
      if (age < 0 || age > 2.6) continue;
      put(I.note + q, BOX.x + 0.28 * Math.sin(age * 2 + q * 2) , gy + 0.55 + age * 0.5, BOX.z + 0.12 * Math.cos(age * 1.7 + q), 0.28, FCELLS.note, Math.sin(PI * age / 2.6) * 0.95);
    }
  }

  function paradeTo(/** @type {number} */ t) {
    if (!state.parade.on) return;
    const P = state.parade; const T = t - P.start;
    const act = T > -1 && T < P.len + 6;
    for (let q = 0; q < N.kid; q++) {
      const k = I.kid + q;
      const u = T - q * (PARADE.gap / PARADE.speed); // seconds she has been on the way
      if (!act || u < 0 || u > P.len) { alpha[k] = 0; continue; }
      const x = P.dir * (-PARADE.span + PARADE.speed * u); const z = PARADE.z + 0.35 * Math.sin(q * 2.1);
      const fr = Math.floor(t * 3.1 + q) % 2;
      put(k, x, gy + 0.03 * fr, z, 1.45, KIDS[q] + (fr ? 1 : 0), Math.min(1, u * 0.6, (P.len - u) * 0.6), flipOf(P.dir, 0));
    }
    for (let q = 0; q < N.conf; q++) {
      const k = I.conf + q;
      const cyc = (T * PARADE.rate) + q / N.conf; const n = Math.floor(cyc); const f = cyc - n;
      const ts = (n - q / N.conf) / PARADE.rate; // the second it was thrown
      const who = q % N.kid; const us = ts - who * (PARADE.gap / PARADE.speed);
      if (!(us > 1 && us < P.len - 1)) { alpha[k] = 0; continue; }
      const h = hash01(q, n, FSALT);
      const x = P.dir * (-PARADE.span + PARADE.speed * us) + (h - 0.5) * 1.8 + 0.5 * Math.sin(f * 7 + q) * f;
      const z = PARADE.z + (hash01(n, q, FSALT + 1) - 0.5) * 2.2;
      const y = Math.max(0, 2.1 - 2.6 * f * f + 0.5 * f);
      put(k, x, gy + y - 0.05, z, 0.3 + 0.14 * h, q % 3 ? FCELLS.conf : FCELLS.confLong, f > 0.8 ? (1 - f) * 5 : 1, q & 1);
    }
  }

  const api = {
    points,
    state,
    voice,
    street,
    meow() { voice?.meow(); },
    land() { voice?.land(); },
    // update(dt, t, cat, camera, toneVec, part, still, sound)
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Cat | null | undefined} */ cat, /** @type {{ matrixWorld?: { elements: ArrayLike<number> } } | null | undefined} */ camera, /** @type {import('three').Vector3 | null | undefined} */ toneVec, part = 0.35, still = 0, sound = /** @type {Sound | null} */ (null), wet = 0) {
      if (gone) return;
      if (typeof window !== 'undefined' && window.innerHeight) mat.uniforms.uPx.value = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2) * 0.5;
      if (toneVec) tone.copy(toneVec);
      const e = camera?.matrixWorld?.elements;
      if (e) { const l = Math.hypot(e[0], e[2]) || 1; rx = e[0] / l; rz = e[2] / l; }
      state.glow = Math.max(base, reduced ? 0 : ss(0.7, 0.85, part));
      bulbs(t);
      roaster(t);
      box(t, reduced ? 0 : dt, cat, still, sound);
      paradeTo(t);
      voice?.update(reduced ? 0 : dt, t, cat, part, reduced ? 0 : wet, sound, flipOf);
      street?.update(reduced ? 0 : dt, t, cat, sound, flipOf);
      for (const a of ['position', 'aCell', 'aSize', 'aFlip', 'aAlpha', 'aTint']) geo.attributes[a].needsUpdate = true;
      for (const f of flats) f.update({ position: pos, size, cell, alpha }, tone);
    },
    dispose() {
      if (gone) return;
      gone = true;
      scene.remove(points);
      for (const f of flats) f.dispose();
      wire?.dispose(); geo.dispose(); mat.dispose(); tex?.dispose();
    },
  };
  return api;
}
