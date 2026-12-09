// =============================================================================
// THE SQUARE'S PEOPLE AND RHYTHM (Market beauty pass 10). Part of the Market's story stage (marketstagelife.js): no triangle,
// mesh or caster is added. One pooled Points of little painted pictures (one CanvasTexture sheet drawn in code, normal blend)
// and, on the stallholders already built, one arm that is never the sneak game's (the left; the game swings the right):
//   * THE MARKET DAY. A day is DAY_LEN walk seconds (it starts a little after sunrise, so the first stalls are open). The stalls open
//     one by one round the square: a porter carries a crate in from behind, sets it by the counter and goes; at midday a lunchtime
//     lull (fewer shoppers, the stallholders eat a bun); the afternoon rush (a crowd of shoppers walking about the square, the
//     murmur louder); at closing time the porters take the crates back, lamps glow at each stall and shutters roll down in front
//     of the counters, one by one; then the next morning's opening. Dusk walks stand in the afternoon, night walks have the night.
//   * SMALL REACTIONS, never anything the game counts. A stallholder facing her waves (the left arm) when she walks politely by (not
//     running); a child at the flower and fruit stalls crouches and waves; the pigeons waddle aside and come back; sitting still to
//     listen to the fiddler brings a few bars and little notes.
//   * TWO AMBIENT STORIES on a loop: a customer haggles at the flower or the fruit stall and walks off with a paper bag; a delivery cart
//     comes in to the fish stall, three sacks are set down and carried in, and it rolls out; and the baker slides out a tray of loaves.
//   * THE SEASON: the date's season puts its goods out by every stall (spring flower buckets, summer ice cream, autumn pumpkins, winter
//     wreaths), and paints the shop windows (marketfacade.js).
// Everything is a pure function of the walk's seconds (hash01, no Math.random) with a few bounded small states (who waves, who has
// stepped aside); nothing is made after the start and nothing grows. Reduced motion shows the still picture (crates by the stalls, goods
// out, a few people standing); lite and bare draw none of it. Part of the story stage, not start-up.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { withLocalUuids } from './localuuids.js';
import { STALLS, MUSICIAN, awningHeight } from './marketplan.js';

export const RSALT = 457;
export const DAY_LEN = 300; // walk seconds in one market day
export const DAY_START = 0.07; // where in the day a walk begins
const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));

const SHOPS = STALLS.filter((s) => s.w > 0);
// the stalls in the order round the square (they open, and close, in this order)
const ORDER = [...SHOPS].sort((a, b) => Math.atan2(a.at.z, a.at.x) - Math.atan2(b.at.z, b.at.x));
export const SHOP_COUNT = ORDER.length;
export const PORTER_LEN = 0.07;
export const pStart = (/** @type {number} */ i) => 0.04 + 0.014 * i; // the porter brings stall i's crate in
export const qStart = (/** @type {number} */ i) => 0.82 + 0.008 * i; // and takes it away
export const cShut = (/** @type {number} */ i) => qStart(i) + 0.07; // the shutter rolls down
export const rOpen = (/** @type {number} */ i) => pStart(i) + 0.07; // and up the next morning

// the market day at walk second t: { m: 0..1 through the day, day: how many days have gone }; dusk stands in the afternoon, reduced motion mid-morning
export function dayAt(/** @type {number} */ t, o = /** @type {{ reduced?: boolean, dusk?: boolean }} */ ({}), out = { m: 0, day: 0 }) {
  if (o.reduced) { out.m = 0.35; out.day = 0; return out; }
  if (o.dusk) { out.m = 0.8; out.day = 0; return out; }
  const u = DAY_START + Math.max(0, t) / DAY_LEN;
  out.day = Math.floor(u);
  out.m = u - out.day;
  return out;
}

// how busy the square is at m: { crowd 0..1, lull 0..1, rush 0..1 }
export function crowdAt(/** @type {number} */ m, out = { crowd: 0, lull: 0, rush: 0 }) {
  const core = ss(0.05, 0.2, m) * (1 - ss(0.86, 0.95, m));
  out.lull = ss(0.4, 0.45, m) * (1 - ss(0.56, 0.61, m));
  out.rush = ss(0.6, 0.68, m) * (1 - ss(0.82, 0.88, m));
  out.crowd = clamp01(core * (0.35 + 0.65 * out.rush - 0.25 * out.lull));
  return out;
}

// stall i at m (the first day has no morning shutters: the stalls are open when she arrives):
// { porter: -1 or 0..1 through the carry, loaded: the crate is in the porter's arms, crate: 0|1 the crate stands by the counter,
//   closed: 0..1 the shutter, lamp: 0..1 the lamp's glow }
export function stallDay(/** @type {number} */ i, /** @type {number} */ m, /** @type {number} */ day, out = { porter: -1, loaded: false, crate: 0, closed: 0, lamp: 0 }) {
  const p = pStart(i); const q = qStart(i);
  out.porter = -1; out.loaded = false;
  const mu = (m - p) / PORTER_LEN;
  const eu = (m - q) / PORTER_LEN;
  if (m < 0.5) {
    out.crate = mu >= 0.62 ? 1 : 0;
    if (mu >= 0 && mu < 1) {
      out.porter = mu < 0.6 ? mu / 0.6 : mu < 0.65 ? 1 : 1 - (mu - 0.65) / 0.35;
      out.loaded = mu < 0.62;
    }
  } else {
    out.crate = eu < 0.5 ? 1 : 0;
    if (m < q) out.crate = 1;
    if (eu >= 0 && eu < 1) {
      out.porter = eu < 0.45 ? eu / 0.45 : eu < 0.55 ? 1 : 1 - (eu - 0.55) / 0.45;
      out.loaded = eu >= 0.5;
    }
  }
  if (m >= 0.5) { out.closed = ss(cShut(i), cShut(i) + 0.03, m); out.lamp = ss(q, q + 0.04, m); }
  else if (day >= 1) { out.closed = 1 - ss(rOpen(i), rOpen(i) + 0.03, m); out.lamp = 1 - ss(p, p + 0.04, m); } else { out.closed = 0; out.lamp = 0; }
  return out;
}

// the season's goods and which cell shows them
export const CELLS = Object.freeze({ crate: 0, sack: 1, shutter: 2, porterA: 3, porterB: 4, kid: 5, kidCrouch: 6, kidWaveA: 7, kidWaveB: 8, shopA: 9, shopB: 10, bagA: 11, bagB: 12, haggle: 13, standBag: 14, pigeon: 15, pigeonWalk: 16, pigeonPeck: 17, cartA: 18, cartB: 19, tray: 20, bun: 21, note: 22, glow: 23, pumpkin: 24, bucket: 25, iceCream: 26, wreath: 27, pigeonFly: 28, coin: 29, waveArc: 30 });
export const SEASON_CELL = Object.freeze({ spring: CELLS.bucket, summer: CELLS.iceCream, autumn: CELLS.pumpkin, winter: CELLS.wreath });

// ---- the sheet: 8 x 4 cells of 32 px, painted once with a few shapes each
export const CELL = 32; export const COLS = 8; export const ROWS = 5; // pass 13: a fifth row (cells 32 to 39) for marketstreet.js
function paintSheet(/** @type {CanvasRenderingContext2D} */ g) {
  const R = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const E = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ rx, /** @type {number} */ ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); };
  const at = (/** @type {number} */ i, /** @type {() => void} */ f) => { g.save(); g.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); f(); g.restore(); };
  const SKIN = '#e8b890'; const TROUSER = '#4a4a5c'; const BAG = '#c8a060';
  // a person, feet at the cell's bottom: o = { shirt, hair, step 0|1|2 (stand, stride, together), arms: 'down'|'up'|'out'|'wave'|'carry', bag, crouch }
  const person = (/** @type {import('../types/marketrhythm.js').PersonLook} */ o) => {
    const { shirt, hair = '#4a3020', step = 0, arms = 'down', bag = false, crouch = false } = o;
    const top = crouch ? 11 : 0;
    g.save(); g.translate(0, top);
    const leg = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ h) => R(TROUSER, x, y, 4, h);
    if (crouch) { R(TROUSER, 10, 24, 12, 6); R(SKIN, 9, 28, 14, 3); } else if (step === 1) { leg(10, 22, 9); leg(18, 22, 9); R('#2a2420', 9, 29, 5, 2); R('#2a2420', 18, 29, 5, 2); } else if (step === 2) { leg(13, 22, 4); leg(15, 22, 4); R('#2a2420', 12, 29, 5, 2); R('#2a2420', 16, 29, 5, 2); } else { leg(12, 22, 8); leg(17, 22, 8); R('#2a2420', 11, 29, 5, 2); R('#2a2420', 17, 29, 5, 2); }
    R(shirt, 10, 11, 12, 12);
    E(SKIN, 16, 6, 4.5, 5);
    E(hair, 16, 3.5, 5, 3.2);
    const arm = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) => R(shirt, x, y, w, h);
    if (arms === 'up' || arms === 'carry') { arm(8, 3, 3, 10); arm(21, 3, 3, 10); R(SKIN, 8, 1, 3, 3); R(SKIN, 21, 1, 3, 3); } else if (arms === 'out') { arm(3, 12, 8, 3); arm(21, 12, 8, 3); R(SKIN, 1, 12, 3, 3); R(SKIN, 28, 12, 3, 3); } else if (arms === 'wave') { arm(7, 12, 3, 10); arm(22, 1, 3, 12); R(SKIN, 22, -1, 4, 4); } else { arm(7, 12, 3, 10); arm(22, 12, 3, 10); R(SKIN, 7, 22, 3, 3); R(SKIN, 22, 22, 3, 3); }
    if (bag) { R(BAG, 23, 21, 7, 8); R('#a8803c', 24, 19, 5, 2); }
    g.restore();
  };
  at(CELLS.crate, () => { R('#9a6a38', 3, 14, 26, 16); R('#6e4a22', 3, 14, 26, 2); R('#6e4a22', 3, 21, 26, 2); R('#6e4a22', 3, 28, 26, 2); R('#6e4a22', 3, 14, 3, 16); R('#6e4a22', 26, 14, 3, 16); E('#d03a2a', 10, 13, 4.5, 3.5); E('#e0a020', 17, 12, 4.5, 3.8); E('#5a9a38', 24, 13, 4, 3.4); });
  at(CELLS.sack, () => { E('#d8c8a0', 16, 21, 11, 9); R('#c8b888', 12, 9, 8, 6); R('#8a6a38', 11, 12, 10, 2); E('#b0a078', 16, 22, 6, 1.5); });
  at(CELLS.shutter, () => { R('#7a5230', 0, 0, 32, 32); for (let y = 0; y < 32; y += 6) { R('#5a3a20', 0, y + 4, 32, 2); R('#946a40', 0, y, 32, 1); } R('#3a2a1c', 0, 30, 32, 2); R('#caa040', 14, 26, 4, 3); });
  at(CELLS.porterA, () => person({ shirt: '#3a6a9a', arms: 'carry', step: 1 }));
  at(CELLS.porterB, () => person({ shirt: '#3a6a9a', arms: 'carry', step: 2 }));
  at(CELLS.kid, () => person({ shirt: '#e06a8a', hair: '#7a4a20' }));
  at(CELLS.kidCrouch, () => person({ shirt: '#e06a8a', hair: '#7a4a20', crouch: true }));
  at(CELLS.kidWaveA, () => person({ shirt: '#e06a8a', hair: '#7a4a20', crouch: true, arms: 'wave' }));
  at(CELLS.kidWaveB, () => { g.save(); g.translate(2, 0); person({ shirt: '#e06a8a', hair: '#7a4a20', crouch: true, arms: 'wave' }); g.restore(); });
  at(CELLS.shopA, () => person({ shirt: '#5a9a5a', step: 1 }));
  at(CELLS.shopB, () => person({ shirt: '#5a9a5a', step: 2, hair: '#c8a060' }));
  at(CELLS.bagA, () => person({ shirt: '#b84a3a', step: 1, bag: true, hair: '#2a2a2a' }));
  at(CELLS.bagB, () => person({ shirt: '#b84a3a', step: 2, bag: true, hair: '#2a2a2a' }));
  at(CELLS.haggle, () => person({ shirt: '#8a5aa8', arms: 'out', hair: '#6a6a6a' }));
  at(CELLS.standBag, () => person({ shirt: '#8a5aa8', bag: true, hair: '#6a6a6a' }));
  const pigeon = (/** @type {number} */ head, /** @type {number} */ tail) => { E('#8a94a8', 15, 21, 9, 5.5); E('#6a748a', 22, 21, 4, 4); E('#8a94a8', 8, head, 3.6, 3.4); E('#4a6a5a', 10, head + 3, 3, 2); R('#e0a040', 3, head + 0.5, 3, 1.5); R('#d09080', 12, 26, 2, 5 + tail); R('#d09080', 17, 26, 2, 5 - tail); E('#2a2a2a', 7, head - 0.5, 0.9, 0.9); };
  at(CELLS.pigeon, () => pigeon(15, 0));
  at(CELLS.pigeonWalk, () => pigeon(16, 1.5));
  at(CELLS.pigeonPeck, () => pigeon(22, 0));
  at(CELLS.pigeonFly, () => { pigeon(14, 0); g.fillStyle = '#a6aec0'; g.beginPath(); g.moveTo(13, 17); g.quadraticCurveTo(10, 5, 20, 2); g.quadraticCurveTo(21, 10, 19, 18); g.fill(); g.fillStyle = '#7e889e'; g.beginPath(); g.moveTo(18, 18); g.quadraticCurveTo(22, 8, 30, 8); g.quadraticCurveTo(26, 14, 23, 20); g.fill(); });
  const cart = (/** @type {number} */ a) => () => {
    R('#8a5a30', 4, 12, 24, 9); R('#6a4220', 4, 12, 24, 2); R('#5a3a1c', 0, 15, 5, 2);
    E('#d8c8a0', 11, 10, 6, 5); E('#cdbd92', 20, 10, 6, 5);
    for (const x of [10, 22]) { E('#2a2420', x, 25, 5.5, 5.5); E('#caa870', x, 25, 3.8, 3.8); R('#2a2420', x - 0.5 + a * 2, 20.5, 1, 9); R('#2a2420', x - 4.5, 24.5 + a, 9, 1); }
  };
  at(CELLS.cartA, cart(0)); at(CELLS.cartB, cart(1));
  at(CELLS.tray, () => { R('#b8bcc4', 1, 21, 30, 4); R('#8a8e96', 1, 24, 30, 1.5); E('#c8802c', 8, 17, 5.6, 4); E('#d89038', 17, 16, 6, 4.4); E('#c8802c', 25, 17, 5, 4); R('#f0d890', 6, 16, 3, 1); R('#f0d890', 16, 15, 3, 1); });
  at(CELLS.bun, () => { E('#d8a050', 16, 18, 10, 7); E('#e8c070', 16, 15, 8, 4); R('#f6e8c0', 12, 14, 1.5, 1.5); R('#f6e8c0', 18, 13, 1.5, 1.5); });
  at(CELLS.note, () => { E('#2a2230', 11, 24, 5.5, 4); R('#2a2230', 15, 6, 2.2, 19); g.fillStyle = '#2a2230'; g.beginPath(); g.moveTo(17, 6); g.quadraticCurveTo(25, 9, 22, 17); g.lineTo(20, 14); g.quadraticCurveTo(22, 11, 17, 10); g.fill(); });
  at(CELLS.glow, () => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(0.35, 'rgba(255,190,100,0.55)'); r.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  at(CELLS.pumpkin, () => { R('#5a8a32', 14, 6, 4, 6); E('#e07a20', 9, 21, 8, 8.5); E('#e07a20', 23, 21, 8, 8.5); E('#f08a28', 16, 21, 8.5, 9); R('#c05e10', 12, 14, 1, 14); R('#c05e10', 19, 14, 1, 14); });
  at(CELLS.bucket, () => { R('#5a8a3a', 14, 8, 2, 12); R('#5a8a3a', 9, 10, 2, 10); R('#5a8a3a', 21, 9, 2, 11); E('#f06a9a', 10, 8, 4, 4); E('#f8d84a', 16, 6, 4, 4); E('#e84a4a', 22, 7, 4, 4); E('#ffffff', 16, 12, 3, 3); R('#6a8aa8', 7, 18, 18, 13); R('#8aaac8', 7, 18, 18, 2); R('#4a6a88', 7, 27, 18, 2); });
  at(CELLS.iceCream, () => { g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(9, 17); g.lineTo(23, 17); g.lineTo(16, 31); g.fill(); R('#b88840', 12, 20, 8, 1); E('#f4a0b8', 16, 12, 7.5, 5.5); E('#fff4d8', 16, 8, 6, 4.5); E('#d83a3a', 16, 3.5, 2, 2); });
  at(CELLS.wreath, () => { g.strokeStyle = '#2f6a3a'; g.lineWidth = 6; g.beginPath(); g.arc(16, 16, 10, 0, 6.3); g.stroke(); g.strokeStyle = '#4a8a4a'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 11, 0.4, 5.6); g.stroke(); E('#d83a3a', 13, 7, 2, 2); E('#d83a3a', 21, 24, 2, 2); E('#d83a3a', 8, 20, 2, 2); R('#d83a3a', 12, 24, 3, 5); R('#d83a3a', 17, 24, 3, 5); E('#a82020', 16, 25, 2.5, 2.5); });
  at(CELLS.waveArc, () => { g.lineCap = 'round'; g.strokeStyle = 'rgba(40,30,20,0.55)'; g.lineWidth = 4.2; g.beginPath(); g.arc(16, 18, 11, 3.6, 5.8); g.stroke(); g.beginPath(); g.arc(16, 18, 6.5, 3.8, 5.6); g.stroke(); g.strokeStyle = '#fff6c8'; g.lineWidth = 2.4; g.beginPath(); g.arc(16, 18, 11, 3.6, 5.8); g.stroke(); g.beginPath(); g.arc(16, 18, 6.5, 3.8, 5.6); g.stroke(); });
  at(CELLS.coin, () => { E('#e8b830', 16, 16, 5, 5); E('#fff0a0', 14, 14, 1.6, 1.6); });
}

export function makeSheet(paint = paintSheet) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = CELL * COLS; c.height = CELL * ROWS;
  const g = c.getContext('2d');
  if (!g) return null;
  paint(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return t;
}

export const VERT = `
attribute float aCell; attribute float aSize; attribute float aFlip; attribute float aAlpha; attribute vec3 aTint;
uniform float uPx;
varying float vCell; varying float vFlip; varying float vA; varying vec3 vTint;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vCell = aCell; vFlip = aFlip; vA = aAlpha; vTint = aTint;
  gl_Position = aAlpha < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uPx * projectionMatrix[1][1] / max(0.1, -mv.z), 1.0, 300.0);
}`;
export const FRAG = `
uniform sampler2D uAtlas; uniform vec3 uTone;
varying float vCell; varying float vFlip; varying float vA; varying vec3 vTint;
void main() {
  vec2 pc = vec2(mix(gl_PointCoord.x, 1.0 - gl_PointCoord.x, vFlip), gl_PointCoord.y);
  float col = mod(vCell, ${COLS}.0); float row = floor(vCell / ${COLS}.0);
  vec4 c = texture2D(uAtlas, vec2((col + pc.x) / ${COLS}.0, 1.0 - (row + pc.y) / ${ROWS}.0));
  if (c.a * vA < 0.03) discard;
  gl_FragColor = vec4(c.rgb * vTint * uTone, c.a * vA);
  #include <colorspace_fragment>
}`;

// ---- where things are (each stall's frame, in typed arrays so nothing is made per frame)
const NS = ORDER.length;
const SX = new Float32Array(NS); const SZ = new Float32Array(NS); const FX = new Float32Array(NS); const FZ = new Float32Array(NS);
const SW = new Float32Array(NS); const SD = new Float32Array(NS); const SIDE = new Float32Array(NS);
ORDER.forEach((s, i) => { SX[i] = s.at.x; SZ[i] = s.at.z; FX[i] = s.face.x; FZ[i] = s.face.z; SW[i] = s.w; SD[i] = s.d; SIDE[i] = hash01(i, 1, RSALT) < 0.5 ? -1 : 1; });
// stall i's frame: lx along the counter (right = (-fz, fx)), lz out of its front
const wx = (/** @type {number} */ i, /** @type {number} */ lx, /** @type {number} */ lz) => SX[i] - lx * FZ[i] + lz * FX[i];
const wz = (/** @type {number} */ i, /** @type {number} */ lx, /** @type {number} */ lz) => SZ[i] + lx * FX[i] + lz * FZ[i];
const indexOf = (/** @type {string} */ id) => ORDER.findIndex((s) => s.id === id);
export const RIDX = Object.freeze({ flowers: indexOf('flowers'), fruit: indexOf('fruit'), fish: indexOf('fish'), baker: indexOf('baker') });
const LANTERN = ORDER.map((s) => [-0.5, 0.5].map((h) => { const lx = h * (s.w - 0.3) * 0.9; const lz = s.d / 2 + 0.45; return { lx, lz, y: awningHeight(s, lx, lz) - 0.4 }; }));

const N = /** @type {Record<string, number>} */ ({ shut: NS * 3, lamp: NS * 2, crate: NS, porter: NS, ring: 8, kid: 2, hag: 3, cart: 2, sack: 3, tray: 2, steam: 3, pigeon: 4, note: 4, season: NS, bun: NS });
const I = /** @type {Record<string, number>} */ ({});
let total = 0;
for (const k of Object.keys(N)) { I[k] = total; total += N[k]; }
export const RHYTHM_COUNT = total;

// the ring the shoppers walk, round the fountain
const RING = Array.from({ length: N.ring }, (_, j) => ({ r: 8.1 + 0.2 * (j % 3) + 0.1 * (j % 2), a0: hash01(j, 2, RSALT) * 6.283, v: (0.85 + 0.35 * hash01(j, 3, RSALT)) * (j % 2 ? -1 : 1), kid: j === 3 || j === 6, bag: j % 2 === 0 }));
export const PIGEONS_AT = { x: 4.6, z: 7.4 };
const HAG = { period: 66, walkIn: 9, haggle: 8, hand: 2, walkOut: 9 };
const CART = { period: 96, arrive: 12, unload: 12, leave: 11 };
const TRAY = { period: 38, out: 1.6, stay: 8, back: 1.6 };
const WAVE = { near: 3.6, far: 1.1, speed: 3.3, secs: 2.7, gap: 45, ease: 7 };
const KID = { near: 3.4, secs: 2.6, gap: 30 };
const PGN = { scare: 2.0, away: 1.9, speed: 1.1, back: 0.7, calm: 3.4, flutter: 1.5, hear: 12 };
const GLANCE = { near: 8, secs: 1.7, up: 0.32, turn: 0.8 };
// pass 13: the faces. Eyes lead the head in a glance (and blink at its start and end); a smile and a squint when she sits nicely near the stall; a
// wink with the neighbour's 'psst' wave. Only the people kit's eye and mouth joints move (no mesh, nothing the sneak game reads).
const FACE = { eye: 0.34, still: 1.8, near: 3.6, ease: 4, sx: 0.75, sy: 0.55, squint: 0.45 };
export const FACE_EYE_MAX = FACE.eye;
const PSST = { gap: 55, near: 7, nb: 12, secs: 2.7 };
const BARS = { still: 2.2, near: 4.4, secs: 6, gap: 40 };
const PI = Math.PI;
const HAND = new THREE.Vector3(); // pass 12: scratch, the waving hand's place
const LEFT = { up: [0.12, 0, -2.4], eat: [0.65, 0, -0.22], eatFore: [2.2, 0, 0] };

// createRhythm(scene, area, { reducedMotion, tier, season, dusk, night, ground }) -> { points, update(...), state, dispose() } | null
export function createRhythm(/** @type {THREE.Scene} */ scene, /** @type {{ keepers?: Record<string, { live?: import('../types/marketrhythm.js').KeeperLive | null } | undefined> } | null | undefined} */ area, ctx = /** @type {import('../types/marketrhythm.js').RhythmCtx} */ ({})) {
  if (!scene) return null;
  const reduced = !!ctx.reducedMotion;
  const tier = ctx.tier ?? null;
  const lite = !!tier && (tier.shadows === false || tier.name === 'low' || (tier.rung ?? 0) >= 3);
  if (lite) return null;
  const season = ctx.season ?? 'autumn';
  const night = !!ctx.night;
  const gy = ctx.ground?.y ? ctx.ground.y(0, 0) : 0;
  const pos = new Float32Array(total * 3); const cell = new Float32Array(total); const size = new Float32Array(total);
  const flip = new Float32Array(total); const alpha = new Float32Array(total); const tint = new Float32Array(total * 3).fill(1);
  const geo = new THREE.BufferGeometry();
  for (const [name, arr, n] of /** @type {[string, Float32Array, number][]} */ ([['position', pos, 3], ['aCell', cell, 1], ['aSize', size, 1], ['aFlip', flip, 1], ['aAlpha', alpha, 1], ['aTint', tint, 3]])) geo.setAttribute(name, new THREE.BufferAttribute(arr, n));
  const made = withLocalUuids('market-rhythm', () => {
    const tex = makeSheet();
    const mat = new THREE.ShaderMaterial({ uniforms: { uAtlas: { value: tex }, uPx: { value: 270 }, uTone: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
    return { tex, mat, points: new THREE.Points(geo, mat) };
  });
  const { tex, mat, points } = made;
  points.name = 'marketRhythm';
  points.frustumCulled = false;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(points);
  const tone = mat.uniforms.uTone.value;

  // a sprite: feet at y (its centre half its size up)
  const put = (/** @type {number} */ j, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ c, /** @type {number} */ a, f = 0) => { pos[j * 3] = x; pos[j * 3 + 1] = y + s * 0.5; pos[j * 3 + 2] = z; size[j] = s; cell[j] = c; alpha[j] = a; flip[j] = f; };
  const tintOf = (/** @type {number} */ j, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b) => { tint[j * 3] = r; tint[j * 3 + 1] = g; tint[j * 3 + 2] = b; };
  for (let j = 0; j < N.ring; j++) { const v = 0.82 + 0.3 * hash01(j, 4, RSALT); tintOf(I.ring + j, v, 0.9 + 0.1 * hash01(j, 5, RSALT), 1.05 - 0.2 * hash01(j, 6, RSALT)); }
  for (let j = 0; j < N.pigeon; j++) { const v = 0.85 + 0.25 * hash01(j, 7, RSALT); tintOf(I.pigeon + j, v, v, v + 0.05); }

  // the keepers (marketlive.js leaves each one's handle on area.keepers[id].live): their left arm, which the sneak game never touches
  const keep = ORDER.map((s) => ({ s, rec: /** @type {{ group: import('three').Object3D, row?: { st?: { bubble?: unknown, cooing?: number | null, shooT: number, treatOut?: unknown, facing: number } } } | null} */ (null), bones: /** @type {(import('three').Object3D | null)[] | null} */ (null), rest: new Float32Array(9), w: 0, on: false, waveT: -1, lastWave: -999, eat: 0, grabbed: false, gl: -1, head: /** @type {import('three').Object3D | null} */ (null), headOn: false, headRest: [0, 0, 0], eyes: /** @type {import('three').Object3D[] | null} */ (null), mouth: /** @type {import('three').Object3D | null} */ (null), sm: 0, rel: 0, faceOn: false, psstT: -1 }));
  const BONES = ['upperArmL', 'forearmL', 'handL'];
  function grab(/** @type {(typeof keep)[number]} */ k) {
    if (k.grabbed) return k.bones !== null;
    const live = area?.keepers?.[k.s.id]?.live ?? null;
    if (!live) return false; // not yet made (the walk has no stallholders in a picture): look again next frame
    k.grabbed = true;
    const b = live.person?.bones;
    if (!b || !b.upperArmL || !b.forearmL) return false;
    k.rec = live;
    k.bones = [b.upperArmL, b.forearmL, b.handL ?? null];
    k.head = b.head ?? null;
    k.eyes = b.eyeL && b.eyeR ? [b.eyeL, b.eyeR] : null; // pass 13: the people kit's own eyes and mouth joints, moved by the faces below
    k.mouth = b.mouth ?? null;
    return true;
  }
  const saveRest = (/** @type {(typeof keep)[number]} */ k) => { for (let q = 0; q < 3; q++) { const r = k.bones?.[q]?.rotation; if (r) { k.rest[q * 3] = r.x; k.rest[q * 3 + 1] = r.y; k.rest[q * 3 + 2] = r.z; } } k.on = true; };
  const setBone = (/** @type {(typeof keep)[number]} */ k, /** @type {number} */ q, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w) => { const r = k.bones?.[q]?.rotation; if (r) r.set(k.rest[q * 3] + (x - k.rest[q * 3]) * w, k.rest[q * 3 + 1] + (y - k.rest[q * 3 + 1]) * w, k.rest[q * 3 + 2] + (z - k.rest[q * 3 + 2]) * w); };
  const freeArm = (/** @type {(typeof keep)[number]} */ k) => { if (!k.on) return; for (let q = 0; q < 3; q++) { const r = k.bones?.[q]?.rotation; if (r) r.set(k.rest[q * 3], k.rest[q * 3 + 1], k.rest[q * 3 + 2]); } k.on = false; k.w = 0; };
  // calm: the keeper is serving, not cooing at her, not shooing, no warning showing
  const calm = (/** @type {(typeof keep)[number]} */ k) => { const st = k.rec?.row?.st; return !st || (!st.bubble && st.cooing == null && !(st.shooT > 0)); };

  // small states
  const day = { m: 0, day: 0 };
  const busy = { crowd: 0, lull: 0, rush: 0 };
  const sd = { porter: -1, loaded: false, crate: 0, closed: 0, lamp: 0 };
  const kid = [{ t: -1, last: -999, ix: RIDX.flowers }, { t: -1, last: -999, ix: RIDX.fruit }];
  const pg = Array.from({ length: N.pigeon }, (_, j) => ({ x: PIGEONS_AT.x + (hash01(j, 8, RSALT) - 0.5) * 2.2, z: PIGEONS_AT.z + (hash01(j, 9, RSALT) - 0.5) * 1.6, hx: 0, hz: 0, tx: 0, tz: 0, mode: 0, calm: 0, fx: 0, fl: 0 }));
  for (const p of pg) { p.hx = p.x; p.hz = p.z; p.tx = p.x; p.tz = p.z; }
  const bars = { t: -1, next: 8, still: 0, lx: 0, lz: 0, moved: false };
  const glance = { n: 0 }; // pass 12: how many stallholders glanced up at her meow (the tests read it)
  let rx = 1; let rz = 0; // the camera's right, on the ground
  let gone = false;

  // the season's goods by every stall
  const SEAS = { cell: SEASON_CELL[/** @type {keyof typeof SEASON_CELL} */ (season)] ?? CELLS.pumpkin };
  function placeSeason() {
    for (let i = 0; i < NS; i++) {
      const j = I.season + i;
      const side = SIDE[i];
      if (season === 'winter') put(j, wx(i, side * (SW[i] / 2 + 0.05), SD[i] / 2 + 0.3), 1.55 + gy, wz(i, side * (SW[i] / 2 + 0.05), SD[i] / 2 + 0.3), 0.6, SEAS.cell, 1);
      else if (season === 'summer') put(j, wx(i, -side * (SW[i] / 2 - 0.3), SD[i] / 2 + 0.06), 0.9 + gy, wz(i, -side * (SW[i] / 2 - 0.3), SD[i] / 2 + 0.06), 0.42, SEAS.cell, 1);
      else put(j, wx(i, side * (SW[i] / 2 + 0.4), SD[i] / 2 + 0.25), gy, wz(i, side * (SW[i] / 2 + 0.4), SD[i] / 2 + 0.25), season === 'spring' ? 0.62 : 0.5, SEAS.cell, 1, i % 2);
    }
  }
  placeSeason();

  const flipOf = (/** @type {number} */ dx, /** @type {number} */ dz) => (dx * rx + dz * rz < 0 ? 1 : 0);

  function rhythm(/** @type {number} */ t, /** @type {number} */ dt, /** @type {THREE.Camera | null | undefined} */ camera, /** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat, /** @type {number} */ speed, /** @type {unknown} */ session, /** @type {import('../types/marketrhythm.js').RhythmSound | null | undefined} */ sound) {
    dayAt(t, { reduced, dusk: ctx.dusk }, day);
    crowdAt(day.m, busy);
    const m = day.m;
    // the stalls: crates, porters, lamps, shutters
    for (let i = 0; i < NS; i++) {
      stallDay(i, m, day.day, sd);
      const sc = SIDE[i];
      // the porter's path: from behind the stall and aside, along its flank to the front corner
      const bx = SW[i] / 2 + 1.2; const fz = SD[i] / 2 + 0.65;
      const crateX = wx(i, sc * (SW[i] / 2 + 0.7), SD[i] / 2 + 0.55); const crateZ = wz(i, sc * (SW[i] / 2 + 0.7), SD[i] / 2 + 0.55);
      if (sd.crate && !reduced) put(I.crate + i, crateX, gy, crateZ, 0.5, CELLS.crate, 1);
      else if (reduced) put(I.crate + i, crateX, gy, crateZ, 0.5, CELLS.crate, 1);
      else alpha[I.crate + i] = 0;
      if (sd.porter >= 0 && !night) {
        const u = sd.porter;
        const lx = sc * (bx + (SW[i] / 2 + 0.7 - bx) * u); const lz = -SD[i] / 2 - 1.0 + (fz - -SD[i] / 2 + 1.0) * u;
        const px = wx(i, lx, lz); const pz = wz(i, lx, lz);
        const fr = Math.floor(t * 3.4 + i) % 2;
        const dir = sd.loaded ? 1 : -1;
        put(I.porter + i, px, gy + 0.03 * fr, pz, 1.6, fr ? CELLS.porterA : CELLS.porterB, 1, flipOf(FX[i] * dir, FZ[i] * dir) );
        if (sd.loaded) put(I.crate + i, px, gy + 1.62 + 0.03 * fr, pz, 0.46, CELLS.crate, 1);
      } else alpha[I.porter + i] = 0;
      // lamps (the stall's two lanterns glow), shutters
      for (let q = 0; q < 2; q++) {
        const L = LANTERN[i][q];
        put(I.lamp + i * 2 + q, wx(i, L.lx, L.lz), L.y - 0.6 + gy, wz(i, L.lx, L.lz), 1.2, CELLS.glow, night ? 0 : 0.5 * sd.lamp);
      }
      const cl = night ? 0 : sd.closed;
      for (let q = 0; q < 3; q++) {
        const lx = (q - 1) * SW[i] / 3; const lz = SD[i] / 2 + 0.16;
        put(I.shut + i * 3 + q, wx(i, lx, lz), 1.0 + (1 - cl) * 1.3 + gy, wz(i, lx, lz), SW[i] / 3 + 0.14, CELLS.shutter, cl > 0.03 ? Math.min(1, cl * 3) : 0);
      }
    }
    // the shoppers walking about: more in the rush, fewer at lunch and at closing
    for (let j = 0; j < N.ring; j++) {
      const R = RING[j]; const k = I.ring + j;
      const a = night ? 0 : ss(0.08 + 0.1 * j, 0.18 + 0.1 * j, busy.crowd);
      if (a < 0.02) { alpha[k] = 0; continue; }
      const th = R.a0 + (R.v * t) / R.r;
      const dx = -Math.sin(th) * Math.sign(R.v); const dz = Math.cos(th) * Math.sign(R.v);
      const fr = Math.floor(t * 2.6 + j) % 2;
      const sz = R.kid ? 1.15 : 1.58 + 0.12 * (j % 3);
      put(k, Math.cos(th) * R.r, gy + 0.02 * fr, Math.sin(th) * R.r, sz, R.bag ? (fr ? CELLS.bagA : CELLS.bagB) : (fr ? CELLS.shopA : CELLS.shopB), a, flipOf(dx, dz));
    }
    // the keepers' arms
    for (let i = 0; i < NS; i++) {
      const k = keep[i];
      const have = grab(k);
      const wI = I.bun + i;
      alpha[wI] = 0;
      if (!have || night) { if (k.on) freeArm(k); continue; }
      const kr = /** @type {NonNullable<typeof k.rec>} */ (k.rec); const p = kr.group.position;
      const yaw = kr.group.rotation.y;
      const fxs = Math.sin(yaw); const fzs = Math.cos(yaw);
      // her walking by: waves, once a while, to someone at her counter's side, never while she runs or the stall is cooing at her
          let wave = 0;
      const cd = cat ? Math.hypot(cat.x - p.x, cat.z - p.z) : 99;
      const facing = cat ? ((cat.x - p.x) * fxs + (cat.z - p.z) * fzs) / (cd || 1) > 0.4 : false;
      if (k.waveT < 0 && cat && cd > WAVE.far && cd < WAVE.near && facing && speed < WAVE.speed && calm(k) && t - k.lastWave > WAVE.gap && busy.crowd >= 0.05) { k.waveT = 0; k.lastWave = t; }
      if (k.waveT >= 0) {
        k.waveT += dt;
        if (k.waveT > WAVE.secs || !calm(k)) k.waveT = -1;
        else wave = Math.sin(PI * (k.waveT / WAVE.secs)) ** 0.5;
      }
      const lunch = busy.lull > 0.5 && k.waveT < 0 && calm(k) && hash01(i, 10, RSALT) < 0.8 ? ss(0.5, 0.9, busy.lull) : 0;
      const want = Math.max(wave, lunch);
      if (want > 0 || k.w > 0.001) {
        if (!k.on) saveRest(k);
        k.w += (want - k.w) * Math.min(1, dt * WAVE.ease);
        if (k.w < 0.002 && want === 0) { freeArm(k); continue; }
        if (wave >= lunch && wave > 0) {
          const wv = Math.sin(t * 7);
          setBone(k, 0, LEFT.up[0], LEFT.up[1], LEFT.up[2], k.w);
          setBone(k, 1, 0, 0, -(PI + LEFT.up[2] + 0.5 * wv), k.w); // pass 12: a wider wave, and two little arcs beside the hand that swing with it
          const hb = /** @type {NonNullable<typeof k.bones>} */ (k.bones)[2] ?? /** @type {NonNullable<typeof k.bones>} */ (k.bones)[1];
          if (typeof hb?.getWorldPosition === 'function') { hb.getWorldPosition(HAND); put(wI, HAND.x, HAND.y - 0.5, HAND.z, 0.6, CELLS.waveArc, 0.9 * k.w * ss(0.2, 0.6, k.w), wv > 0 ? 1 : 0); }
        } else {
          setBone(k, 0, LEFT.eat[0], LEFT.eat[1], LEFT.eat[2], k.w);
          setBone(k, 1, LEFT.eatFore[0], LEFT.eatFore[1], LEFT.eatFore[2], k.w);
          put(wI, p.x + fxs * 0.24, (kr.group.position.y) + 1.34, p.z + fzs * 0.26, 0.42, CELLS.bun, k.w); // pass 12: the bun 0.42 m, so it reads
        }
      }
    }
    // the children at the flower and fruit stalls
    for (let q = 0; q < 2; q++) {
      const c = kid[q]; const i = c.ix; const k = I.kid + q;
      const side = -SIDE[i];
      const lx = side * (SW[i] / 2 + 0.9); const lz = SD[i] / 2 + 1.0;
      const x = wx(i, lx, lz); const z = wz(i, lx, lz);
      stallDay(i, m, day.day, sd);
      const vis = night ? 0 : 1 - sd.closed;
      if (vis < 0.05) { alpha[k] = 0; continue; }
      const near = cat ? Math.hypot(cat.x - x, cat.z - z) : 99;
      if (c.t < 0 && cat && near < KID.near && speed < WAVE.speed && t - c.last > KID.gap && !reduced) { c.t = 0; c.last = t; }
      let cl = /** @type {number} */ (CELLS.kid); let sz = 1.12;
      if (c.t >= 0) {
        c.t += dt;
        if (c.t > KID.secs) c.t = -1;
        else if (c.t < 0.35) cl = CELLS.kidCrouch;
        else cl = Math.floor(c.t * 5) % 2 ? CELLS.kidWaveA : CELLS.kidWaveB;
      }
      put(k, x, gy, z, sz, cl, vis, cat ? flipOf(cat.x - x, cat.z - z) : 0);
    }
    // the baker's tray
    if (!night && !reduced) {
      const i = RIDX.baker;
      const u = (t + 5) % TRAY.period;
      stallDay(i, m, day.day, sd);
      const open = 1 - sd.closed;
      let k = 0;
      if (u < TRAY.out) k = ss(0, 1, u / TRAY.out); else if (u < TRAY.out + TRAY.stay) k = 1; else if (u < TRAY.out * 2 + TRAY.stay) k = 1 - ss(0, 1, (u - TRAY.out - TRAY.stay) / TRAY.back);
      const lx = -0.6; const lz = SD[i] / 2 - 0.45 + 0.85 * k;
      put(I.tray, wx(i, lx, lz), gy + 0.94, wz(i, lx, lz), 0.74, CELLS.tray, open * Math.min(1, k * 6));
      for (let q = 0; q < N.steam; q++) {
        const f = ((t * 0.33 + q / N.steam) % 1);
        const a = k > 0.95 ? 0.4 * Math.sin(PI * f) * open : 0;
        put(I.steam + q, wx(i, lx + Math.sin(t + q * 2) * 0.08, lz), gy + 1.1 + f * 0.8, wz(i, lx + Math.sin(t + q * 2) * 0.08, lz), 0.4 + 0.2 * f, CELLS.glow, a);
        tintOf(I.steam + q, 1, 1, 1);
      }
    } else { alpha[I.tray] = 0; for (let q = 0; q < N.steam; q++) alpha[I.steam + q] = 0; }
    // the customer who haggles, then walks off with a bag
    haggle(t);
    cartStory(t);
  }

  function haggle(/** @type {number} */ t) {
    const H = HAG; const k = I.hag;
    if (reduced || night) { alpha[k] = alpha[k + 1] = alpha[k + 2] = 0; return; }
    const cycle = Math.floor(t / H.period); const u = t - cycle * H.period;
    const i = cycle % 2 ? RIDX.fruit : RIDX.flowers;
    stallDay(i, day.m, day.day, sd);
    const open = 1 - sd.closed;
    const sx = wx(i, 1.0, SD[i] / 2 + 0.95); const sz = wz(i, 1.0, SD[i] / 2 + 0.95);
    const x0 = wx(i, 5.0, SD[i] / 2 + 5.0); const z0 = wz(i, 5.0, SD[i] / 2 + 5.0);
    const x1 = wx(i, -5.0, SD[i] / 2 + 5.5); const z1 = wz(i, -5.0, SD[i] / 2 + 5.5);
    alpha[k] = alpha[k + 1] = alpha[k + 2] = 0;
    if (!(open > 0.5) || u >= H.walkIn + H.haggle + H.hand + H.walkOut) return;
    let x; let z; let cl; let f; let bob = 0;
    const fr = Math.floor(t * 2.6) % 2;
    if (u < H.walkIn) { const s = ss(0, 1, u / H.walkIn); x = x0 + (sx - x0) * s; z = z0 + (sz - z0) * s; cl = fr ? CELLS.shopA : CELLS.shopB; f = flipOf(sx - x0, sz - z0); bob = 0.02 * fr; } else if (u < H.walkIn + H.haggle) {
      const h = u - H.walkIn; x = sx; z = sz; cl = Math.floor(h * 1.25) % 2 ? CELLS.haggle : CELLS.kid; f = flipOf(-FX[i], -FZ[i]);
      if (cl === CELLS.kid) { cl = CELLS.haggle; bob = 0; }
      if (h > 4.2 && h < 6.2) put(k + 1, x - FZ[i] * 0.0 + FX[i] * 0.2, gy + 1.45 + 0.08 * Math.sin(h * 6), z + FZ[i] * 0.2, 0.2, CELLS.coin, 1);
    } else if (u < H.walkIn + H.haggle + H.hand) { x = sx; z = sz; cl = CELLS.standBag; f = flipOf(x1 - sx, z1 - sz); } else {
      const s = ss(0, 1, (u - H.walkIn - H.haggle - H.hand) / H.walkOut); x = sx + (x1 - sx) * s; z = sz + (z1 - sz) * s; cl = fr ? CELLS.bagA : CELLS.bagB; f = flipOf(x1 - sx, z1 - sz); bob = 0.02 * fr;
    }
    const a = open * (u < 1 ? u : 1) * (u > H.walkIn + H.haggle + H.hand + H.walkOut - 1 ? H.walkIn + H.haggle + H.hand + H.walkOut - u : 1);
    put(k, x, gy + bob, z, 1.62, cl, Math.max(0, a), f);
    tintOf(k, 1, 1, 1);
  }

  const CX = { x0: -20.5, z0: 4.9, x1: -12.4, z1: 4.9 };
  function cartStory(/** @type {number} */ t) {
    const C = CART; const k = I.cart;
    alpha[k] = alpha[k + 1] = 0; for (let q = 0; q < N.sack; q++) alpha[I.sack + q] = 0;
    if (reduced || night) return;
    const u = (t + 20) % C.period; const end = C.arrive + C.unload + C.leave;
    if (u >= end) return;
    let x; let a = 1; let moving = true;
    if (u < C.arrive) { x = CX.x0 + (CX.x1 - CX.x0) * ss(0, 1, u / C.arrive); a = Math.min(1, u * 1.5); } else if (u < C.arrive + C.unload) { x = CX.x1; moving = false; } else { const s = ss(0, 1, (u - C.arrive - C.unload) / C.leave); x = CX.x1 + (CX.x0 - CX.x1) * s; a = Math.min(1, (end - u) * 1.5); }
    const fr = moving ? Math.floor(t * 4) % 2 : 0;
    put(k, x, gy + 0.02 * fr, CX.z1, 1.5, fr ? CELLS.cartB : CELLS.cartA, a, 0);
    // the carter, pushing it from behind (left of it going in)
    put(k + 1, x - 1.15, gy + 0.03 * (moving ? fr : 0), CX.z1 + 0.05, 1.62, moving ? (fr ? CELLS.porterA : CELLS.porterB) : CELLS.haggle, a, moving ? 0 : 0);
    if (u > C.arrive) {
      const unl = (u - C.arrive) / C.unload;
      for (let q = 0; q < N.sack; q++) {
        const st = (q + 0.5) / (N.sack + 0.5);
        if (unl < st) continue;
        const carried = clamp01((unl - st - 0.22) / 0.2);
        const sa = unl < 1 ? 1 - carried : 0;
        if (sa > 0.02) put(I.sack + q, CX.x1 + 1.0 + q * 0.45, gy, CX.z1 + 0.3 + 0.1 * q, 0.52, CELLS.sack, sa);
      }
    }
  }

  function pigeons(/** @type {number} */ t, /** @type {number} */ dt, /** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat) {
    for (let j = 0; j < N.pigeon; j++) {
      const p = pg[j]; const k = I.pigeon + j;
      const dc = cat ? Math.hypot(cat.x - p.x, cat.z - p.z) : 99;
      if (p.mode === 0 && dc < PGN.scare) {
        const dx = p.x - /** @type {import('../types/marketrhythm.js').RhythmCat} */ (cat).x; const dz = p.z - /** @type {import('../types/marketrhythm.js').RhythmCat} */ (cat).z; const l = Math.hypot(dx, dz) || 1;
        p.tx = p.hx + (dx / l) * PGN.away + (hash01(j, 11, RSALT) - 0.5) * 0.8; p.tz = p.hz + (dz / l) * PGN.away;
        p.mode = 1; p.calm = 0; // walks aside
      }
      let cl = /** @type {number} */ (CELLS.pigeon); let bob = 0;
      if (p.mode === 1 || p.mode === 2) {
        const gx = p.mode === 1 ? p.tx : p.hx; const gz = p.mode === 1 ? p.tz : p.hz;
        const dx = gx - p.x; const dz = gz - p.z; const l = Math.hypot(dx, dz);
        const v = (p.mode === 1 ? PGN.speed : PGN.back) * dt;
        if (l <= v) { p.x = gx; p.z = gz; if (p.mode === 2) { p.mode = 0; p.calm = 0; } else p.mode = 3; } else { p.x += (dx / l) * v; p.z += (dz / l) * v; p.fx = flipOf(dx, dz); }
        cl = Math.floor(t * 6 + j) % 2 ? CELLS.pigeonWalk : CELLS.pigeon; bob = 0.015 * (Math.floor(t * 6 + j) % 2);
      } else if (p.mode === 3) { // the far spot: waits until she has gone, then goes back and settles
        if (dc > PGN.calm) p.calm += dt; else p.calm = 0;
        if (p.calm > 1.3) p.mode = 2;
      } else cl = Math.floor(t * 1.7 + j * 2.3) % 4 === 0 ? CELLS.pigeonPeck : CELLS.pigeon;
      if (p.fl > 0) { // pass 12: her meow: they flutter up a hand's breadth and settle, wings out
        p.fl -= dt;
        const u = Math.max(0, p.fl) / PGN.flutter;
        cl = Math.floor(t * 9 + j) % 2 ? CELLS.pigeonFly : CELLS.pigeon;
        bob += 0.16 * Math.abs(Math.sin(t * 9 + j * 1.3)) * Math.min(1, u * 3);
      }
      put(k, p.x, gy + bob, p.z, 0.36, cl, night ? 0 : 1, p.fx);
    }
  }

  function listen(/** @type {number} */ t, /** @type {number} */ dt, /** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat, /** @type {number} */ still, /** @type {import('../types/marketrhythm.js').RhythmSound | null | undefined} */ sound) {
    for (let q = 0; q < N.note; q++) alpha[I.note + q] = 0;
    if (!cat || reduced) return;
    const dm = Math.hypot(cat.x - MUSICIAN.x, cat.z - MUSICIAN.z);
    if (bars.t < 0 && dm < BARS.near && dm > 0.9 && still >= BARS.still && t >= bars.next) { bars.t = 0; bars.next = t + BARS.gap; sound?.fiddle?.(dm); }
    if (bars.t < 0) return;
    bars.t += dt;
    if (bars.t > BARS.secs) { bars.t = -1; return; }
    for (let q = 0; q < N.note; q++) {
      const age = bars.t - q * 0.9;
      if (age < 0 || age > 2.8) continue;
      put(I.note + q, MUSICIAN.x + 0.35 * Math.sin(age * 2 + q) + 0.2, gy + 1.5 + age * 0.55, MUSICIAN.z + 0.25 * Math.cos(age * 1.6 + q), 0.32, CELLS.note, Math.sin(PI * age / 2.8) * 0.95);
    }
  }

  // pass 12: a stallholder's glance up at her meow: the head turns toward her and tips up a little (the keepers' heads are never the sneak game's:
  // it moves the right arm and the bubbles; the rest pose is saved and put back)
  function glances(/** @type {number} */ dt, /** @type {import('../types/marketrhythm.js').RhythmCat} */ cat) {
    for (let i = 0; i < NS; i++) {
      const k = keep[i];
      if (k.gl < 0 || !k.head) continue;
      const r = k.head.rotation;
      if (!k.headOn) { k.headRest[0] = r.x; k.headRest[1] = r.y; k.headRest[2] = r.z; k.headOn = true; }
      k.gl += dt;
      const u = k.gl / GLANCE.secs;
      if (u >= 1 || night) { r.set(k.headRest[0], k.headRest[1], k.headRest[2]); k.headOn = false; k.gl = -1; continue; }
      const w = Math.sin(PI * u) ** 0.6;
      const yaw = k.rec ? Math.atan2(cat.x - k.rec.group.position.x, cat.z - k.rec.group.position.z) - k.rec.group.rotation.y : 0;
      const rel = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      k.rel = rel;
      r.set(k.headRest[0] - GLANCE.up * w, k.headRest[1] + Math.max(-GLANCE.turn, Math.min(GLANCE.turn, rel)) * w, k.headRest[2]);
    }
  }

  // pass 13: the stallholders' faces (see FACE): the eyes lead the glance and blink, a smile for a cat sitting nicely, a wink for a 'psst'
  function faces(/** @type {number} */ t, /** @type {number} */ dt, /** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat, /** @type {number} */ still) {
    for (let i = 0; i < NS; i++) {
      const k = keep[i];
      if (!k.eyes || !k.rec) continue;
      const st = k.rec.row?.st;
      const d = cat ? Math.hypot(cat.x - k.rec.group.position.x, cat.z - k.rec.group.position.z) : 99;
      const sit = !!cat && still >= FACE.still && d < FACE.near && calm(k) && !night;
      k.sm += ((sit || k.psstT >= 0 ? 1 : 0) - k.sm) * Math.min(1, dt * FACE.ease);
      let yaw = 0; let pitch = 0; let lid = 0; let wink = 0;
      if (k.gl >= 0) {
        const u = k.gl / GLANCE.secs;
        yaw = Math.max(-FACE.eye, Math.min(FACE.eye, k.rel)) * ss(0, 0.2, u) * (1 - ss(0.7, 0.95, u));
        pitch = -0.12 * ss(0, 0.2, u) * (1 - ss(0.7, 0.95, u));
        const b = (/** @type {number} */ a) => { const q = (u - a) / 0.1; return q > 0 && q < 1 ? Math.sin(PI * q) : 0; };
        lid = Math.max(b(0.04), b(0.86));
      }
      if (k.psstT >= 0) { k.psstT += dt; if (k.psstT > PSST.secs) k.psstT = -1; else { const q = (k.psstT / PSST.secs - 0.3) / 0.3; wink = q > 0 && q < 1 ? Math.sin(PI * q) : 0; } }
      if (k.sm < 0.002 && k.gl < 0 && k.psstT < 0) { if (k.faceOn) { k.faceOn = false; k.eyes[0].rotation.set(0, 0, 0); k.eyes[1].rotation.set(0, 0, 0); k.eyes[0].scale.set(1, 1, 1); k.eyes[1].scale.set(1, 1, 1); k.mouth?.scale.set(1, 1, 1); k.sm = 0; } continue; }
      k.faceOn = true;
      const sq = 1 - FACE.squint * k.sm;
      for (let q = 0; q < 2; q++) { k.eyes[q].rotation.set(pitch, yaw, 0); k.eyes[q].scale.set(1, sq * (1 - 0.9 * Math.max(lid, q ? wink : 0)), 1); }
      k.mouth?.scale.set(1 + FACE.sx * k.sm, 1 + FACE.sy * k.sm, 1);
      void st;
    }
  }

  // pass 13: a neighbour's 'psst'. When a guarded stall's keeper is turned to the back shelf with a treat out and she is near, the nearest calm
  // neighbour waves her left arm (the pass 10 wave) with a wink and a soft little sound, once in a long while. It says nothing about the sneak
  // game's rules and changes none of them: nothing here reads or sets anything the game counts.
  let psstAt = -999;
  const psst = { n: 0 };
  function psstTo(/** @type {number} */ t, /** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat, /** @type {import('../types/marketrhythm.js').RhythmSound | null | undefined} */ sound) {
    if (!cat || t - psstAt < PSST.gap) return;
    for (let g = 0; g < NS; g++) {
      const G = keep[g]; const st = G.rec?.row?.st;
      if (!st || !st.treatOut || !(st.facing > 0.6) || st.cooing != null || st.shooT > 0) continue;
      const gp = /** @type {NonNullable<typeof G.rec>} */ (G.rec).group.position;
      if (Math.hypot(cat.x - gp.x, cat.z - gp.z) > PSST.near) continue;
      let best = -1; let bd = PSST.nb;
      for (let i = 0; i < NS; i++) {
        const N = keep[i];
        if (i === g || !N.rec || !N.bones || N.waveT >= 0 || N.psstT >= 0 || !calm(N)) continue;
        const d = Math.hypot(N.rec.group.position.x - gp.x, N.rec.group.position.z - gp.z);
        if (d < bd) { bd = d; best = i; }
      }
      if (best < 0) continue;
      const N = keep[best];
      N.waveT = 0; N.lastWave = t; N.psstT = 0; psstAt = t; psst.n++;
      sound?.voice?.('psst', Math.hypot(cat.x - /** @type {NonNullable<typeof N.rec>} */ (N.rec).group.position.x, cat.z - /** @type {NonNullable<typeof N.rec>} */ (N.rec).group.position.z));
      return;
    }
  }

  const api = {
    points,
    state: { day, busy, bars, pg, kid, keep, glance, psst },
    // pass 12: her meow. The pigeons flutter (those within earshot of her), the nearby stallholders glance up. Nothing under reduced motion.
    meow(/** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat) {
      if (gone || reduced || night || !cat) return 0;
      let n = 0;
      for (let j = 0; j < N.pigeon; j++) { if (Math.hypot(pg[j].x - cat.x, pg[j].z - cat.z) < PGN.hear) { pg[j].fl = PGN.flutter * (0.8 + 0.4 * hash01(j, 12, RSALT)); n++; } }
      for (let i = 0; i < NS; i++) {
        const k = keep[i];
        if (k.gl < 0 && k.rec && k.head && calm(k) && Math.hypot(cat.x - k.rec.group.position.x, cat.z - k.rec.group.position.z) < GLANCE.near) { k.gl = 0; glance.n++; }
      }
      return n;
    },
    // pass 13: the church bell tolled: every pigeon on the ground flutters up a hand's breadth and settles. Nothing under reduced motion.
    flutter() {
      if (gone || reduced || night) return 0;
      for (let j = 0; j < N.pigeon; j++) pg[j].fl = PGN.flutter * (0.8 + 0.4 * hash01(j, 13, RSALT));
      return N.pigeon;
    },
    // update(dt, t, cat, camera, session, sound, toneVec, speed, still)
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('../types/marketrhythm.js').RhythmCat | null | undefined} */ cat, /** @type {THREE.Camera | null | undefined} */ camera, /** @type {unknown} */ session, /** @type {import('../types/marketrhythm.js').RhythmSound | null | undefined} */ sound, /** @type {THREE.Vector3 | null | undefined} */ toneVec, speed = 0, still = 0) {
      if (gone) return;
      if (typeof window !== 'undefined' && window.innerHeight) mat.uniforms.uPx.value = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2) * 0.5;
      if (toneVec) tone.copy(toneVec);
      const e = camera?.matrixWorld?.elements;
      if (e) { const l = Math.hypot(e[0], e[2]) || 1; rx = e[0] / l; rz = e[2] / l; }
      if (!reduced && !night) psstTo(t, cat, sound);
      rhythm(t, reduced ? 0 : dt, camera, cat, speed, session, sound);
      if (!reduced) { pigeons(t, dt, cat); listen(t, dt, cat, still, sound); if (cat) glances(dt, cat); faces(t, dt, cat, still); } else { for (let j = 0; j < N.pigeon; j++) put(I.pigeon + j, pg[j].hx, gy, pg[j].hz, 0.36, CELLS.pigeon, 1); }
      if (sound) sound.crowd?.(night ? 0 : busy.rush - 0.6 * busy.lull);
      geo.attributes.position.needsUpdate = true; geo.attributes.aCell.needsUpdate = true; geo.attributes.aSize.needsUpdate = true;
      geo.attributes.aFlip.needsUpdate = true; geo.attributes.aAlpha.needsUpdate = true; geo.attributes.aTint.needsUpdate = true;
    },
    dispose() {
      if (gone) return;
      gone = true;
      for (const k of keep) { freeArm(k); if (k.faceOn && k.eyes) { k.eyes[0].rotation.set(0, 0, 0); k.eyes[1].rotation.set(0, 0, 0); k.eyes[0].scale.set(1, 1, 1); k.eyes[1].scale.set(1, 1, 1); k.mouth?.scale.set(1, 1, 1); } if (k.headOn && k.head) k.head.rotation.set(k.headRest[0], k.headRest[1], k.headRest[2]); }
      scene.remove(points);
      geo.dispose(); mat.dispose(); tex?.dispose();
    },
  };
  return api;
}
