// SNOWVILLE, BEAUTY PASS 12: NIGHT LIFE AND THE TOWN'S WARMTH. NET ZERO triangles: ONE pooled Points ("snowville:night"), no mesh, caster, light, collider, word, gameplay effect or progress.
//   By the real clock (weather.state.hour: the walk's own hour):
//   * Windows: now and then a family silhouette (a parent, sometimes a child) walks across a lit front window. Chimney smoke curls up lit warm from below (a gentler wisp by day).
//   * Lamps and lanterns: every street lamp has a flame, a soft glow and a warm pool on the snow; a row of small lanterns lines the lane and the pond's rim.
//   * The lamplighter: at dusk a figure with a lit pole walks the lamps in turn (about a minute), each lamp brightening as he reaches it, then goes in at the baker's door.
//   * The skating moment: at dusk two small figures glide a loop on the pond, ice sparkling behind them (no gameplay).
//   * Moonlight: a glittering road of moon-glints on the snow toward the moon.
//   * Sound (all optional): an owl's hoot from the firs, a far-off sleigh's bells; the wind bed is quieter by night (SHARED.night).
//   Festival evenings (18-24 Dec, 31 Dec, 1 Jan) are RICH (every slot shows, the lanterns turn amber / rose / gold / ice, the skaters carry lanterns and stay out till 22:00, the lamplighter leaves sparkles);
//   ordinary days are GENTLER (about two thirds of the slots, warm amber only). One atlas (CanvasTexture: dot, person, bust, star, bar), normal blending with darker, bluer tints (additive washes out on snow).
//   PASS 13: her meow makes the chimneys puff (the smoke swells for a couple of seconds, SHARED.hear is the cue); the warm pools on the snow (lamps and lane lanterns) use a POOL cell whose lower edge fades out, so no cut shows where the sprite meets the ground.
//   PASS 15 (snowvilletales.js, slots of this same Points, the atlas gains a snow-ball and a paw cell): sound beds that follow where she stands, a snow fort, a bird feeder, a mitten, a fox's tracks, the pond's skate-light and a shooting star on a rare night.
//   Reduced motion = still (silhouettes at the windows, smoke fixed, lamps lit, skaters mid-glide, no tour, no twinkle). Lite = fewer slots; the bare rung's gate hides the draw and this skips its frame.
//   Draws no random number, reads no clock (the hour arrives from the weather, time as `t`). Everything is pooled: nothing grows.
import * as THREE from 'three';
import * as P from './snowvilleplan.js';
import { SHARED } from './snowvillealive.js';
import { owlHoot, farSleigh } from './snowvillesound.js';
import { bareGateOn } from '../render/baregate.js';
import { createFolk, folkCount, festOf } from './snowvillefolk.js';
import { createTales, talesCount } from './snowvilletales.js';
import { createSmall, smallCount, drawSmallCells } from './snowvillesmall.js';
import { createSmall17, small17Count, drawSmall17Cells } from './snowvillesmall17.js';
import { createSmall18, small18Count, drawSmall18Cells } from './snowvillesmall18.js';
import { createSmall19, small19Count, drawSmall19Cells } from './snowvillesmall19.js';
import { createSmall20, small20Count, drawSmall20Cells } from './snowvillesmall20.js';
import { createSmall21, small21Count, drawSmall21Cells } from './snowvillesmall21.js';
import { createSmall22, small22Count, drawSmall22Cells } from './snowvillesmall22.js';
import { createSmall23, small23Count, drawSmall23Cells } from './snowvillesmall23.js';
import { createSmall24, small24Count, drawSmall24Cells } from './snowvillesmall24.js';
import { createSmall25, small25Count, drawSmall25Cells } from './snowvillesmall25.js';
import { createSmall26, small26Count, drawSmall26Cells } from './snowvillesmall26.js';
import { createSmall27, small27Count, drawSmall27Cells } from './snowvillesmall27.js';
import { createSmall28, small28Count, drawSmall28Cells } from './snowvillesmall28.js';
import { createSmall29, small29Count, drawSmall29Cells, CELLS } from './snowvillesmall29.js';

const hash = (/** @type {number} */ n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (/** @type {number} */ u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const TAU = Math.PI * 2;
const SZ = 1.55; // (a point sprite's size reads about 0.65 of the same size in metres at the walk's field of view; this is the factor back)
export const NIGHT = Object.freeze({
  scale: Object.freeze({ high: 1, low: 0.7, lite: 0.4 }), puffs: Object.freeze({ high: 5, low: 4, lite: 3 }), lane: 8, pond: 4, moon: Object.freeze({ high: 14, low: 9, lite: 5 }),
  gentle: 0.67, tour: Object.freeze({ speed: 1.6, pause: 2.4, delay: 5, from: Object.freeze({ x: -7, z: 35 }) }),
  skate: Object.freeze({ rx: 4.6, rz: 3.3, rate: 0.46, on: 52, off: 38 }), owl: Object.freeze({ first: 22, min: 34, span: 40 }), far: Object.freeze({ first: 41, min: 70, span: 60 }),
});
const DOT = 0; const PERSON = 1; const BUST = 2; const STAR = 3; const BAR = 4; const POOL = 5;
/** How much the chimneys puff, a time `a` seconds after she meowed: 0 before and after, a soft swell between. Pure. */
export const puffAfter = (/** @type {number} */ a) => (a < 0 || a > 3 ? 0 : Math.sin((a / 3) * Math.PI) ** 2);
const AMBER = [1, 0.7, 0.3]; const GLOWC = [1, 0.72, 0.35]; const FLAME = [1, 0.92, 0.62]; const SMOKE_DAY = [0.86, 0.89, 0.96]; const SMOKE_NIGHT = [0.52, 0.6, 0.8]; const UNDERLIT = [1, 0.7, 0.45];
const SIL = [0.012, 0.007, 0.007]; const COAT = [0.016, 0.022, 0.055]; const HAT = [0.008, 0.01, 0.022]; // (vertex colours are linear: these are deep, not black, once drawn)
 const CREAM = [0.96, 0.9, 0.78]; const POLE = [0.06, 0.035, 0.025]; const POOLC = [1, 0.62, 0.26]; const SKIN = [0.95, 0.74, 0.58]; const ICEW = [0.8, 0.92, 1];
const COATS = [[0.62, 0.16, 0.2], [0.12, 0.45, 0.5]]; const SCARVES = [[0.95, 0.95, 1], [1, 0.82, 0.38]];
const mix3 = (/** @type {number[]} */ out, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ k) => { out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k; return out; };
const FEST_LANT = [[1, 0.62, 0.22], [1, 0.45, 0.4], [1, 0.82, 0.42], [0.55, 0.82, 1]]; const MOONC = [0.74, 0.88, 1];

// ---- pure helpers ----------------------------------------------------------------------------------------------------------------------------------------
/** How far into the evening the hour h (0 .. 24) is: 1 from dark to dawn, easing in from 15:00 to 18:00 and out from 06:00 to 07:30. Pure. */
export function eveningAt(/** @type {number} */ h) { return h < 6 ? 1 : h < 7.5 ? 1 - sm((h - 6) / 1.5) : h < 15 ? 0 : sm((h - 15) / 3); }
/** The dusk window (the lamplighter's round and the skaters): 15:40 to 19:50. With `rich` the skaters stay out until 22:00. Pure. */
export function duskAt(/** @type {number} */ h, rich = false) { const end = rich ? 22 : 19.4; return sm((h - 15.6) / 0.6) * (1 - sm((h - end) / (rich ? 0.5 : 0.8))); }
/** The lamps in the order he lights them (nearest next, from the court's end), and his timeline: arrival, lit and leave times in seconds from the tour's start. Pure. */
export function lampTour() {
  const T = NIGHT.tour; const left = P.LAMPS.slice(); let cur = /** @type {{ x: number, z: number }} */ (T.from); const stops = []; let t = T.delay;
  const baker = /** @type {(typeof P.COTTAGES)[number]} */ (P.COTTAGES.find((c) => c.id === 'baker')); const door = { x: baker.x + Math.sin(baker.yaw) * (baker.d / 2 + 0.5), z: baker.z + Math.cos(baker.yaw) * (baker.d / 2 + 0.5) };
  while (left.length) {
    let bi = 0; let bd = 1e9; left.forEach((l, i) => { const d = Math.hypot(l.x - cur.x, l.z - cur.z); if (d < bd) { bd = d; bi = i; } });
    const l = left.splice(bi, 1)[0]; const ax = l.x - 0.55; const az = l.z + 0.25; // (he stops a pace short of the post)
    const walk = Math.hypot(ax - cur.x, az - cur.z) / T.speed; stops.push({ lamp: P.LAMPS.indexOf(l), x0: cur.x, z0: cur.z, x1: ax, z1: az, t0: t, t1: t + walk, lit: t + walk + 1.1, t2: t + walk + T.pause }); t += walk + T.pause; cur = { x: ax, z: az };
  }
  const home = Math.hypot(door.x - cur.x, door.z - cur.z) / T.speed;
  return { stops, home: { x0: cur.x, z0: cur.z, x1: door.x, z1: door.z, t0: t, t1: t + home }, end: t + home + 1 };
}
const TOUR = lampTour();
/** The lamplighter at `u` seconds into the tour: { x, z, a (0 .. 1 seen), pose 0 walking / 1 lighting / 2 gone, lit: lamp index -> 0 .. 1 }. Pure. Sets out. */
export function lighterAt(/** @type {number} */ u, out = { x: 0, z: 0, a: 0, pose: 2, lamp: -1, hx: 1, hz: 0, lit: /** @type {number[]} */ ([]) }) {
  const T = NIGHT.tour; for (let i = 0; i < P.LAMPS.length; i++) out.lit[i] = 0;
  out.a = 0; out.pose = 2; out.lamp = -1; out.x = T.from.x; out.z = T.from.z;
  if (u < 0) return out;
  const fadeIn = sm(u / 1.2);
  for (const s of TOUR.stops) {
    out.lit[s.lamp] = sm((u - s.lit) / 1.2);
    if (u >= s.t0 && u < s.t2) { const k = Math.min(1, (u - s.t0) / Math.max(1e-6, s.t1 - s.t0)); out.x = s.x0 + (s.x1 - s.x0) * k; out.z = s.z0 + (s.z1 - s.z0) * k; out.pose = u >= s.t1 && u < s.t2 - 0.4 ? 1 : 0; out.lamp = s.lamp; const l = Math.hypot(s.x1 - s.x0, s.z1 - s.z0) || 1; out.hx = (s.x1 - s.x0) / l; out.hz = (s.z1 - s.z0) / l; out.a = fadeIn; }
  }
  const h = TOUR.home;
  if (u >= h.t0 && u < TOUR.end) { const k = Math.min(1, (u - h.t0) / Math.max(1e-6, h.t1 - h.t0)); out.x = h.x0 + (h.x1 - h.x0) * k; out.z = h.z0 + (h.z1 - h.z0) * k; out.pose = 0; out.a = 1 - sm((u - h.t1) / 1); const l = Math.hypot(h.x1 - h.x0, h.z1 - h.z0) || 1; out.hx = (h.x1 - h.x0) / l; out.hz = (h.z1 - h.z0) / l; }
  return out;
}
/** A skater's place on the pond's loop at time t: (x, z) and the lean. `who` 0 or 1 (half a loop apart). Pure. */
export function skaterAt(/** @type {number} */ who, /** @type {number} */ t, out = { x: 0, z: 0, hx: 1, hz: 0 }) {
  const S = NIGHT.skate; const a = t * S.rate * (who ? 1.06 : 1) + who * Math.PI; const c = Math.cos(a); const s = Math.sin(a);
  out.x = P.POND.x + c * S.rx; out.z = P.POND.z + s * S.rz; const l = Math.hypot(-s * S.rx, c * S.rz) || 1; out.hx = (-s * S.rx) / l; out.hz = (c * S.rz) / l; return out;
}

// the atlas: five 64 px cells in a row (dot, person, bust, star, bar), white with the soft edges in alpha
let _atlas = /** @type {THREE.CanvasTexture | null} */ (null);
function atlas() {
  if (_atlas) return _atlas;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = 64 * CELLS; cv.height = 64;
  const g = cv.getContext('2d'); if (!g) return null;
  const blob = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, a = 1) => { g.save(); g.translate(cx, cy); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.6, `rgba(255,255,255,${a * 0.75})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
  blob(32, 32, 30, 30); // dot
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64 + 32, 13, 7.5, 0, TAU); g.fill(); // person: head, coat, two legs
  g.beginPath(); g.moveTo(64 + 24, 23); g.lineTo(64 + 40, 23); g.lineTo(64 + 44, 50); g.lineTo(64 + 20, 50); g.closePath(); g.fill(); g.fillRect(64 + 23, 49, 8, 12); g.fillRect(64 + 33, 49, 8, 12);
  g.beginPath(); g.arc(128 + 32, 25, 11, 0, TAU); g.fill(); g.beginPath(); g.ellipse(128 + 32, 62, 25, 20, 0, 0, TAU); g.fill(); // bust: a head and shoulders
  blob(192 + 32, 32, 26, 3.2); blob(192 + 32, 32, 3.2, 26); blob(192 + 32, 32, 8, 8); // star
  blob(256 + 32, 32, 3.4, 30); // bar: a pole
  { g.save(); g.beginPath(); g.rect(320, 0, 64, 64); g.clip(); blob(320 + 32, 32, 31, 31); g.globalCompositeOperation = 'destination-out'; const fd = g.createLinearGradient(0, 11, 0, 34); fd.addColorStop(0, 'rgba(0,0,0,0)'); fd.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fd; g.fillRect(320, 11, 64, 53); g.restore(); } // pool: a soft glow whose lower edge (where it meets the ground) fades out
  { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(384 + 32, 32, 21, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(384 + 32, 32, 27, 0, TAU); g.stroke(); } // ring (pass 14): a wreath
  { const gr = g.createRadialGradient(448 + 25, 24, 2, 448 + 32, 32, 28); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#eef4ff'); gr.addColorStop(1, '#9db2d6'); g.fillStyle = gr; g.beginPath(); g.arc(448 + 32, 32, 28, 0, TAU); g.fill(); } // snow ball (pass 15)
  blob(512 + 32, 42, 15, 11); for (const [x, y] of [[-14, 18], [-5, 9], [5, 9], [14, 18]]) blob(512 + 32 + x, y + 8, 7, 8); // paw: a pad and four toes, toes up (pass 15)
  drawSmallCells(g); // pass 16: a curled dog, a dog with its head up, a mouse, a reindeer in two strides
  drawSmall17Cells(g); // pass 17: a cardinal sitting and with its wings up
  drawSmall18Cells(g); // pass 18: a bunny's ear and a squirrel sitting up
  drawSmall19Cells(g); // pass 19: a crow walking and flying, a kite
  drawSmall20Cells(g); // pass 20: a cat sitting, a cat in a loaf
  drawSmall21Cells(g); // pass 21: a hanging bird feeder
  drawSmall22Cells(g); // pass 22: a mailbox, its flag up and down, a cat weathervane
  drawSmall23Cells(g); // pass 23: an ice-fisher's hole, rod, float, ripple, a cord and a mitten
  drawSmall24Cells(g); // pass 24: a child lying two ways, standing, and the snow angel's print
  drawSmall25Cells(g); // pass 25: a lamplighter walking, two strides
  drawSmall26Cells(g); // pass 26: a child pushing a snowball, two strides, and a bare patch
  drawSmall27Cells(g); // pass 27: a fox trotting in two strides and diving into the snow
  drawSmall28Cells(g); // pass 28: a woodpecker clinging, head up and head thrust, and its white belly
  drawSmall29Cells(g); // pass 29: a blue jay, head up and head down, and its pale breast
  const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  _atlas = tex; return tex;
}
const toWorld = (/** @type {(typeof P.COTTAGES)[number]} */ c, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) => { const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); return [c.x + lx * co + lz * s, P.snowY(c.x, c.z) - 0.08 + ly, c.z - lx * s + lz * co, co, -s]; };

export function createNight({ scene = /** @type {THREE.Scene} */ (/** @type {unknown} */ (null)), audio = null, rung = /** @type {'high' | 'low' | 'lite'} */ ('high'), motion = true, weather = /** @type {{ state?: { hour?: number, kind?: string | null }, night?: number, w?: { bl?: number } } | null} */ (null), rich = false, holidayDecor = 'auto', now = null, people = /** @type {import('./snowvillepeople.js').VillagerSink | null} */ (null) }) {
  const K = NIGHT.scale[rung]; const cots = P.COTTAGES; const nc = cots.length; const gate = rich ? 1 : NIGHT.gentle;
  const nWin = nc * (K < 0.5 ? 1 : 2); const nPuff = NIGHT.puffs[rung]; const nLamp = P.LAMPS.length; const nLum = K < 0.5 ? 6 : NIGHT.lane + NIGHT.pond; const nMoon = NIGHT.moon[rung];
  const o = /** @type {{ [k: string]: number }} */ ({}); let N = 0; const take = (/** @type {string} */ k, /** @type {number} */ n) => { o[k] = N; N += n; };
  take('win', nWin); take('smoke', nc * nPuff); take('lamp', nLamp * 3); take('lum', nLum * 2); take('lighter', 8); take('skate', 2 * 9); take('moon', nMoon);
  const talesN = talesCount(rung); const fest = festOf(holidayDecor, now ?? new Date()); take('small29', small29Count(rung)); take('small28', small28Count(rung)); take('small27', small27Count(rung)); take('small26', small26Count(rung)); take('small25', small25Count(rung)); take('small24', small24Count(rung)); take('small23', small23Count(rung)); take('small22', small22Count(rung)); take('small21', small21Count(rung)); take('small20', small20Count(rung)); take('small19', small19Count(rung)); take('small18', small18Count(rung)); take('small17', small17Count(rung)); take('small', smallCount(rung)); take('tales', talesN); take('folk', folkCount(rung, fest)); // (pass 14: the town's people and the season's rhythm, slots of this same Points)
  const pos = new Float32Array(N * 3); const col = new Float32Array(N * 4); const scl = new Float32Array(N); const cell = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aS', new THREE.BufferAttribute(scl, 1)); geo.setAttribute('aK', new THREE.BufferAttribute(cell, 1));
  const mat = new THREE.PointsMaterial({ map: atlas(), alphaTest: 0.01, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, fog: true });
  mat.onBeforeCompile = (/** @type {{ vertexShader: string, fragmentShader: string }} */ sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aS;\nattribute float aK;\nvarying float vK;\nvoid main() {').replace('gl_PointSize = size;', 'gl_PointSize = size * aS;\n\tvK = aK;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vK;\nvoid main() {').replace('#include <map_particle_fragment>', 'float flipK = vK < 0.0 ? 1.0 : 0.0; diffuseColor *= texture2D( map, vec2( ( mix( gl_PointCoord.x, 1.0 - gl_PointCoord.x, flipK ) + abs( vK ) ) * ' + (1 / CELLS).toFixed(7) + ', 1.0 - gl_PointCoord.y ) );');
  };
  const pts = new THREE.Points(geo, mat); pts.name = 'snowville:night'; pts.frustumCulled = false; pts.renderOrder = 7;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(pts);
  const set = (/** @type {number} */ i, /** @type {number} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ rgb, /** @type {number} */ a, /** @type {number} */ s) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 4] = rgb[0]; col[i * 4 + 1] = rgb[1]; col[i * 4 + 2] = rgb[2]; col[i * 4 + 3] = a; cell[i] = c; scl[i] = a > 0.01 ? s * SZ : 0; };

  const putAt = (/** @type {number} */ base) => (/** @type {number} */ i, /** @type {number} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ rgb, /** @type {number} */ a, /** @type {number} */ sz) => set(base + i, c, x, y, z, rgb, a, sz); // (one slot writer per voice, offset into the one Points)
  const tales = /** @type {Extract<ReturnType<typeof createTales>, { dispose: () => void }>} */ (createTales({ put: putAt(o.tales), audio, rung, motion, now, rich })); // pass 15: the sound of the town and tiny stories
  const small = /** @type {Extract<ReturnType<typeof createSmall>, { dispose: () => void }>} */ (createSmall({ put: putAt(o.small), audio, rung, motion, now, rich })); // pass 16: small living things and a rare visitor
  const small17 = /** @type {Extract<ReturnType<typeof createSmall17>, { dispose: () => void }>} */ (createSmall17({ put: putAt(o.small17), audio, rung, motion, now, rich })); // pass 17: a cardinal and the ice lanterns
  const small18 = /** @type {Extract<ReturnType<typeof createSmall18>, { dispose: () => void }>} */ (createSmall18({ put: putAt(o.small18), audio, rung, motion, rich })); // pass 18: a squirrel and a clump of snow
  const small19 = /** @type {Extract<ReturnType<typeof createSmall19>, { dispose: () => void }>} */ (createSmall19({ put: putAt(o.small19), audio, rung, motion })); // pass 19: a crow and a kite
  const small20 = /** @type {Extract<ReturnType<typeof createSmall20>, { dispose: () => void }>} */ (createSmall20({ put: putAt(o.small20), audio, rung, motion })); // pass 20: cats at the windows and on a step
  const small23 = /** @type {Extract<ReturnType<typeof createSmall23>, { dispose: () => void }>} */ (createSmall23({ put: putAt(o.small23), rung, motion })); // pass 23: an ice-fisher's float and a line of mittens
  const small26 = /** @type {Extract<ReturnType<typeof createSmall26>, { dispose: () => void }>} */ (createSmall26({ put: putAt(o.small26), rung, motion, people })); // pass 26: a child rolling a snowball and the bare trail it leaves
  const small27 = /** @type {Extract<ReturnType<typeof createSmall27>, { dispose: () => void }>} */ (createSmall27({ put: putAt(o.small27), rung, motion })); // pass 27: a fox mousing in the snow
  const small28 = /** @type {Extract<ReturnType<typeof createSmall28>, { dispose: () => void }>} */ (createSmall28({ put: putAt(o.small28), rung, motion })); // pass 28: a woodpecker drumming on a birch
  const small29 = /** @type {Extract<ReturnType<typeof createSmall29>, { dispose: () => void }>} */ (createSmall29({ put: putAt(o.small29), rung, motion })); // pass 29: a blue jay hopping across the snow
  const small25 = /** @type {Extract<ReturnType<typeof createSmall25>, { dispose: () => void }>} */ (createSmall25({ put: putAt(o.small25), rung, motion, people })); // pass 25: a lamplighter tending the lane lamps
  const small24 = /** @type {Extract<ReturnType<typeof createSmall24>, { dispose: () => void }>} */ (createSmall24({ put: putAt(o.small24), rung, motion, people })); // pass 24: a child making a snow angel
  const small22 = /** @type {Extract<ReturnType<typeof createSmall22>, { dispose: () => void }>} */ (createSmall22({ put: putAt(o.small22), rung, motion })); // pass 22: a mailbox with a flag and a cat weathervane
  const small21 = /** @type {Extract<ReturnType<typeof createSmall21>, { dispose: () => void }>} */ (createSmall21({ put: putAt(o.small21), rung, motion })); // pass 21: a bird feeder on the village fir
  const folk = createFolk({ put: putAt(o.folk), audio, rung, motion, fest, now, rich, people });
  const flat = () => (people?.on ? 0 : 1); // (with the jointed villagers about, the sprite figures and the dots on them stay out)

  // ---- fixed places -------------------------------------------------------------------------------------------------------------------------------------
  const wins = /** @type {{ x: number, y: number, z: number, rx: number, rz: number, ph: number, per: number, on: boolean, id: number }[]} */ ([]); // each window: world x, y, z, the sideways step (right vector), a phase, a period, whether this slot is in the gentle set
  for (let ci = 0; ci < nc; ci++) for (let j = 0; j < nWin / nc; j++) { const c = cots[ci]; const w = toWorld(c, (j ? 1 : -1) * c.w * 0.32, c.h * 0.55 - 0.08, c.d / 2 + 0.2); wins.push({ x: w[0], y: w[1], z: w[2], rx: w[3], rz: w[4], ph: hash(ci * 9 + j) * 20, per: 9 + 8 * hash(ci * 5 + j + 3), on: hash(ci * 3 + j + 50) < gate, id: ci * 2 + j }); }
  const chim = cots.map((c) => { const rise = Math.min(c.w, c.d) * 0.36 + 0.4; const w = toWorld(c, c.w * 0.28, c.h + rise + 1.05, -c.d * 0.2); return { x: w[0], y: w[1], z: w[2] }; });
  const lamps = P.LAMPS.map((l) => ({ x: l.x, y: P.snowY(l.x, l.z), z: l.z }));
  const lums = /** @type {{ x: number, z: number, y: number, ph: number, on: boolean, k: number }[]} */ ([]); // lane lanterns on both sides of the lane from the arch down, and four on the pond's rim
  for (let i = 0; i < NIGHT.lane; i++) { const z = 22 - 3.6 * (i >> 1); const x = (i & 1 ? 2.3 : -2.3); lums.push({ x, z, y: 0, ph: 0, on: false, k: 0 }); }
  for (let i = 0; i < NIGHT.pond; i++) { const a = 2.6 + i * 0.5; lums.push({ x: P.POND.x + Math.cos(a) * (P.POND.r + 0.6), z: P.POND.z + Math.sin(a) * (P.POND.r + 0.6), y: 0, ph: 0, on: false, k: 0 }); }
  if (K < 0.5) lums.splice(2, lums.length - 6);
  lums.forEach((l, i) => { l.y = P.snowY(l.x, l.z); l.ph = hash(i + 80) * TAU; l.on = i % 3 !== 2 || rich; l.k = i % FEST_LANT.length; });

  // ---- state -----------------------------------------------------------------------------------------------------------------------------------------------
  const st = { has: false, t0: -1, tour0: -1, hour: 12, eve: 0, night: 0, dusk: 0, skate: 0, glow: 0, nextOwl: /** @type {number} */ (NIGHT.owl.first), nextFar: /** @type {number} */ (NIGHT.far.first), owls: 0, fars: 0, lighter: { x: 0, z: 0, a: 0, pose: 2, lamp: -1, hx: 1, hz: 0, lit: new Array(nLamp).fill(0) }, silhouettes: 0, winA: new Float32Array(nWin), rich };
  const sk = { x: 0, z: 0, hx: 1, hz: 0 }; const q = { x: 0, z: 0, hx: 0, hz: 0 }; const sc = [0, 0, 0]; const cA = [0, 0, 0]; const skp = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
  // a person sprite H metres tall standing at (x, y, z): the sprite's size and centre, and where the head and the neck fall
  const body = (/** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ H, /** @type {number[]} */ rgb, /** @type {number} */ a, /** @type {number} */ extra) => { const S = H / 0.86; set(k, PERSON, x, y + 0.45 * S + extra, z, rgb, a * flat(), S); return S; };

  function step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x?: number, z?: number } | null | undefined} */ cat, fwd = null) {
    if (bareGateOn()) { tales.hush(); people?.hide(); return; } // (the bottom rung draws no Points: nothing to do)
    if (!st.has) { st.has = true; st.t0 = t; }
    const T = motion ? t : 0;
    const h = weather?.state?.hour ?? 12; st.hour = h;
    const eve = eveningAt(h); const night = weather?.night ?? eve; const dusk = duskAt(h, rich);
    st.eve = eve; st.night = night; st.dusk = dusk; SHARED.night = night;
    const cx = cat?.x ?? P.SNOWVILLE_SPAWN.x; const cz = cat?.z ?? P.SNOWVILLE_SPAWN.z;
    const fl = rich ? 1.15 : 1;

    // sounds: an owl and far bells (optional; nothing when muted or without a real audio object)
    if (motion && t >= st.nextOwl) { if (night > 0.5) { try { owlHoot(audio, st.owls, 1); } catch { /* optional */ } st.owls++; } st.nextOwl = t + NIGHT.owl.min + NIGHT.owl.span * hash(st.owls + 7); }
    if (motion && t >= st.nextFar) { if (eve > 0.4) { try { farSleigh(audio, st.fars); } catch { /* optional */ } st.fars++; } st.nextFar = t + NIGHT.far.min + NIGHT.far.span * hash(st.fars + 17); }

    // family silhouettes at the lit front windows (a parent or a child walking across; by evening only)
    let sil = 0;
    for (let i = 0; i < nWin; i++) {
      const w = wins[i]; const k = o.win + i; let a = 0; let side = 0; let size = 0.46;
      if (w.on && eve > 0.3) {
        if (motion) { const u = (T + w.ph) / w.per; const n = Math.floor(u); const f = u - n; if (hash(n * 13 + w.id) < (rich ? 0.9 : 0.5) && f < 0.6) { const v = f / 0.6; a = Math.min(1, Math.sin(v * Math.PI) * 3) * 0.92; side = (hash(n + w.id * 4) < 0.5 ? -1 : 1) * (0.2 - 0.4 * v); size = hash(n * 7 + w.id) < 0.3 ? 0.34 : 0.46; sil++; } }
        else if (hash(w.id + 31) < 0.55) { a = 0.9; side = 0.04 * (w.id % 3 - 1); sil++; }
      }
      st.winA[i] = a * eve;
      set(k, BUST, w.x + w.rx * side, w.y, w.z + w.rz * side, SIL, a * eve, size);
    }
    st.silhouettes = sil;

    // chimney smoke curling up, lit warm from below by the window glow (a gentler wisp by day)
    for (let q2 = 0; q2 < 3; q2++) sc[q2] = SMOKE_DAY[q2] + (SMOKE_NIGHT[q2] - SMOKE_DAY[q2]) * eve; const puff = motion ? puffAfter(t - SHARED.hear) : 0; const amp = (0.2 + 0.2 * eve) * fl * (1 + 1.1 * puff); // (pass 13: her meow makes the chimneys puff)
    for (let ci = 0; ci < nc; ci++) {
      const cm = chim[ci];
      for (let j = 0; j < nPuff; j++) {
        const k = o.smoke + ci * nPuff + j; const u = ((T * 0.1 + j / nPuff + ci * 0.17) % 1 + 1) % 1;
        const curl = 0.32 * u * Math.sin(u * 9 + ci * 1.7 + j); const lean = u * u * 1.7 * (1 + 0.6 * puff);
        const warm = eve * Math.max(0, 1 - u * 3.2); const a = amp * Math.min(1, u / 0.1) * Math.pow(1 - u, 1.3);
        set(k, DOT, cm.x + SHARED.wx * lean + curl, cm.y + 3.4 * u, cm.z + SHARED.wz * lean + curl * 0.6, mix3(cA, sc, UNDERLIT, warm), a, (0.45 + 1.15 * u) * (1 + 0.35 * puff));
      }
    }

    // the lamplighter's round (dusk: from the walk's first moment in the window; reduced motion = all lit, he stands by the first post)
    const L = st.lighter; const tourOn = dusk > 0.02;
    if (tourOn && st.tour0 < 0) st.tour0 = t; // (the round starts when the dusk window first opens in the walk, once)
    if (tourOn) { if (motion) lighterAt(t - st.tour0, L); else { lighterAt(-1, L); L.lit.fill(1); L.a = 0.9; L.pose = 1; L.x = TOUR.stops[0].x1; L.z = TOUR.stops[0].z1; } } else { L.a = 0; L.lit.fill(0); }
    const tw = motion ? 1 : 0; let glow = 0;
    for (let i = 0; i < nLamp; i++) {
      const l = lamps[i]; const on = 0.2 + 0.8 * Math.max(night, tourOn ? L.lit[i] : 0); const flick = 1 + tw * 0.07 * Math.sin(T * 1.9 + i * 2.3); const a = on * flick * fl; glow += on;
      const k = o.lamp + i * 3;
      set(k, DOT, l.x, l.y + 2.78, l.z, GLOWC, 0.46 * a, 2.3); set(k + 1, DOT, l.x, l.y + 2.78, l.z, FLAME, 0.9 * Math.min(1, a), 0.34);
      set(k + 2, POOL, l.x, l.y + 0.07, l.z, POOLC, 0.2 * a * (0.5 + 0.5 * on), 3.2); // (pass 13: the pool cell fades out at its lower edge, so the pool can be wider with no cut where the sprite meets the snow)
    }
    // the lane's small lanterns (evening only)
    for (let i = 0; i < nLum; i++) {
      const l = lums[i]; const k = o.lum + i * 2; const a = l.on ? Math.min(1, eve * 1.3) * (1 + tw * 0.1 * Math.sin(T * 2.4 + l.ph)) : 0; const c = rich ? FEST_LANT[l.k] : AMBER; glow += a * 0.08;
      set(k, DOT, l.x, l.y + 0.32, l.z, c, 0.95 * a, 0.3); set(k + 1, POOL, l.x, l.y + 0.07, l.z, c, 0.17 * a * fl, 1.8);
    }
    // the lamplighter himself (a coat, a hat, a cream scarf, his pole with its flame, his hand lantern; on a festival evening a few sparkles behind him)
    {
      const k = o.lighter; const a = L.a; const bob = motion ? 0.03 * Math.sin(T * 7) : 0; const x = L.x; const z = L.z; const y = P.snowY(x, z); const rxv = L.hz; const rzv = -L.hx;
      const lit = L.pose === 1 && L.lamp >= 0 ? 1 : 0; const px = lit ? P.LAMPS[L.lamp].x : x + rxv * 0.34; const pz = lit ? P.LAMPS[L.lamp].z : z + rzv * 0.34;
      const S = body(k, x, y, z, 1.62, COAT, a, bob);
      set(k + 1, DOT, x, y + 0.45 * S + 0.37 * S + bob, z, HAT, a * flat(), 0.4); set(k + 2, DOT, x, y + 0.45 * S + 0.14 * S + bob, z, CREAM, a * flat(), 0.3);
      set(k + 3, BAR, lit ? (x + px) / 2 : px, y + (lit ? 1.4 : 0.78), lit ? (z + pz) / 2 : pz, POLE, a * flat(), lit ? 2.8 : 1.5);
      // the jointed one holds a real pole in his right hand, its flame at the tip (the hand lantern changes sides)
      const hold = people?.on ? -1 : 1; const fx = lit ? px : x + rxv * 0.34 * hold; const fz = lit ? pz : z + rzv * 0.34 * hold; const fy = y + (lit ? 2.78 : people?.on ? 1.9 : 1.55);
      people?.show('lighter', { x, y: y - 0.02, z, hx: lit ? px - x : L.hx, hz: lit ? pz - z : L.hz, vis: a, act: lit ? 'light' : 'carry', tip: [fx, fy, fz] });
      set(k + 4, DOT, fx, fy, fz, FLAME, a * (lit ? 0.95 : 0.55) * (1 + tw * 0.15 * Math.sin(T * 9)), lit ? 0.4 : 0.22);
      const hl = people?.on ? 0.36 : -0.3; set(k + 5, DOT, x + rxv * hl, y + 0.62, z + rzv * hl, FLAME, a * 0.95, 0.2); set(k + 6, DOT, x + rxv * hl, y + 0.62, z + rzv * hl, GLOWC, a * 0.4, 1.1);
      const sp = rich && a > 0.1 && motion ? Math.max(0, Math.sin(T * 5.3)) : 0;
      set(k + 7, STAR, x - L.hx * 0.7, y + 0.5 + 0.4 * ((T * 0.9) % 1), z - L.hz * 0.7, FLAME, a * sp * 0.8, 0.3);
    }
    // the skating moment: two small figures glide a loop on the pond at dusk (the cycle: about 50 s out, 40 s away)
    const cp = NIGHT.skate.on + NIGHT.skate.off; const cph = t % cp;
    const skOn = dusk * (motion ? sm((cph - 1) / 3) * (1 - sm((cph - NIGHT.skate.on) / 3)) : 1); st.skate = skOn;
    for (let who = 0; who < 2; who++) {
      const k = o.skate + who * 9; const tt = motion ? t : who * 3 + 1; skaterAt(who, tt, sk); skp[who].x = sk.x; skp[who].z = sk.z; const y = P.snowY(sk.x, sk.z) + 0.05;
      const bob = motion ? 0.02 * Math.sin(T * 3 + who) : 0; const S = body(k, sk.x, y, sk.z, who ? 0.95 : 1.15, COATS[who], skOn, bob); // (the second is the smaller)
      set(k + 1, DOT, sk.x, y + 0.45 * S + 0.3 * S + bob, sk.z, SKIN, skOn * flat(), 0.2 * S); set(k + 2, DOT, sk.x, y + 0.45 * S + 0.14 * S + bob, sk.z, SCARVES[who], skOn * flat(), 0.17 * S);
      people?.show(who ? 'skater1' : 'skater0', { x: sk.x, y: y - 0.03, z: sk.z, hx: sk.hx, hz: sk.hz, vis: skOn, act: motion ? 'skate' : 'idle', k: who * 2 });
      set(k + 3, DOT, sk.x + sk.hx * 0.3, y + 0.62 * S * 0.8, sk.z + sk.hz * 0.3, FLAME, rich ? skOn * 0.95 : 0, 0.2); // (a lantern in her hand on a festival evening)
      for (let j = 0; j < 5; j++) { skaterAt(who, tt - 0.18 * (j + 1), q); set(k + 4 + j, STAR, q.x, P.snowY(q.x, q.z) + 0.06, q.z, ICEW, motion ? skOn * 0.6 * (1 - j / 5) : 0, 0.34 - 0.04 * j); }
    }
    // moonlight: a road of glints on the snow toward the moon (night only)
    for (let i = 0; i < nMoon; i++) {
      const d = 5 + 17 * ((i + 0.5) / nMoon); const lat = (hash(i + 120) - 0.5) * (1 + 0.34 * d); const mx = -0.31; const mz = -0.95;
      const x = cx + mx * d - mz * lat; const z = cz + mz * d + mx * lat; const twk = motion ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(T * (1.1 + hash(i + 140)) + i * 5), 3) : 0.7;
      set(o.moon + i, STAR, x, P.snowY(x, z) + 0.05, z, MOONC, night * 0.62 * twk, 0.7 + 0.06 * d);
    }
    const fg = folk.step({ t, cat: { x: cx, z: cz }, h, eve, night, fwd, busy: !!weather?.state?.kind }); // pass 14
    const tg = tales.step({ t, cat: { x: cx, z: cz }, h, eve, night, fwd, busy: !!weather?.state?.kind, kind: weather?.state?.kind ?? null, gust: Math.min(1, (weather?.w?.bl ?? 0) + 0.25 + (motion ? 0.2 * Math.sin(t * 0.13) : 0)), skaters: skp, skOn }); // pass 15
    small.step({ t, cat: { x: cx, z: cz }, night }); // pass 16
    small17.step({ t, cat: { x: cx, z: cz }, night }); // pass 17
    small18.step({ t, cat: { x: cx, z: cz }, night }); // pass 18
    small19.step({ t, cat: { x: cx, z: cz }, night }); // pass 19
    small20.step({ t, cat: { x: cx, z: cz }, night }); // pass 20
    small21.step({ t, night }); // pass 21
    small22.step({ t, night }); // pass 22
    small23.step({ t, night }); // pass 23
    small24.step({ t, night }); // pass 24
    small25.step({ t, night }); // pass 25
    small26.step({ t, night }); // pass 26
    small27.step({ t, night }); // pass 27
    small28.step({ t, night }); // pass 28
    small29.step({ t, night }); // pass 29
    st.glow = Math.min(0.5, (glow / (nLamp + 4)) * 0.6 + Math.min(0.2, fg) + Math.min(0.1, tg));
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.aS.needsUpdate = geo.attributes.aK.needsUpdate = true;
  }
  return {
    points: pts, step, state: st, count: N, offsets: o, folk, tales, small, small17, small18, small19, small20, small21, small22, small23, small24, small25, small26, small27, small28, small29, fest,
    get glow() { return st.glow; },
    dispose() { tales.dispose(); small.dispose(); small17.dispose(); small18.dispose(); small19.dispose(); small20.dispose(); small21.dispose(); small22.dispose(); small23.dispose(); small24.dispose(); small25.dispose(); small26.dispose(); small27.dispose(); small28.dispose(); small29.dispose(); scene.remove(pts); geo.dispose(); mat.dispose(); SHARED.night = 0; },
  };
}
