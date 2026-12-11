// PASS 13 additions (same Points, same rules): a SNOW-CAT the village kids built by the pond's east shore, a second figure that gains one detail (eyes and nose, whiskers and scarf, a bell, a snow mouse) on each of her first four
// visits, like the snowman; a deeper FURROW when she runs (soft blue grooves in the same ring of prints, deeper and longer-lasting in fresh snow); the warm window light on the snow now uses a POOL cell whose lower edge fades
// to nothing, so it no longer shows a cut where the sprite meets the ground; and the fill rate counts the new snowfall and gust.
// SNOWVILLE, BEAUTY PASS 11: SHE LEAVES HER MARK IN THE SNOW. NET ZERO triangles: ONE pooled Points ("snowville:marks"), no mesh, caster, light, collider, word, gameplay effect or progress.
//   * Soft pawprints (a ring of at most 64) that fill in with a gentle dusting over about a minute (faster in a blizzard); none on the pond's ice.
//   * A low fan of powder when she lands, kicked-up snow behind her when she runs, breath puffs whose rhythm and size follow her speed, snow that clumps on her whiskers after a landing or a sniff and melts.
//   * A snowman the village kids built near the square: it stands bare at first and gains small details (eyes and nose, buttons and arms, a scarf, a hat, then a little snow cat) each time she walks up to it during a walk.
//   * Icicle glints along each cottage's eave that flash and ting when she passes; warm window light on the snow in front of each cottage that brightens as she comes near.
//   One atlas (CanvasTexture: dot, paw, snow ball, star) and normal blending with blue-grey tints (white or additive Points wash out on snow). Reduced motion = prints, the snowman, still glints and window light, no spray,
//   breath, clumps or twinkle. Lite = fewer dots; the bare rung's gate hides the draw and this skips its frame. Draws no random number, reads no clock (time arrives as `t`). Everything is pooled: nothing grows.
import * as THREE from 'three'; import { cuesOn } from '../cues.js';
import * as P from './snowvilleplan.js';
import { SHARED } from './snowvillealive.js';
import { iceChime, villageBell } from './snowvillesound.js';
import { bareGateOn } from '../render/baregate.js';
import { bus } from '../events.js';

const hash = (/** @type {number} */ n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (/** @type {number} */ u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const TAU = Math.PI * 2;
export const MARK = Object.freeze({
  prints: Object.freeze({ high: 64, low: 40, lite: 24 }), fx: Object.freeze({ high: 40, low: 26, lite: 14 }), glints: Object.freeze({ high: 3, low: 2, lite: 1 }), spills: Object.freeze({ high: 2, low: 2, lite: 1 }),
  stride: 0.55, fillSecs: 60, run: 4.6, snowman: Object.freeze({ x: -8, z: 15.5, toX: -2, toZ: 22, near: 4.5, far: 10, maxVisits: 5 }), snowcat: Object.freeze({ x: -13, z: -11.5, toX: -6, toZ: -5, near: 4, far: 9, maxVisits: 4 }), furrow: Object.freeze({ gap: 0.33, fillSecs: 85 }), chimeNear: 2.2, chimeAway: 4.5, chimeGap: 1.2,
});
const DOT = 0; const PAW = 1; const BALL = 2; const STAR = 3; const POOL = 4; const FURROW = [0.2, 0.31, 0.66]; const INNER = [0.92, 0.32, 0.5]; const CATW = [0.8, 0.87, 1];
const SZ = 1.55; // (a point sprite's size reads about 0.65 of the same size in metres at the walk's field of view; this is the factor back)
const POW = [0.62, 0.78, 1]; const PRINT = [0.6, 0.7, 0.9]; const WARM = [1, 0.6, 0.2]; const ICE = [0.5, 0.82, 1]; const WHITE = [0.97, 0.98, 1];

// ---- pure helpers ----------------------------------------------------------------------------------------------------------------------------------------
/** A print's opacity and size scale at fill 0 (fresh) .. 1 (gone): a gentle dusting. Pure. */
export function printLook(/** @type {number} */ fill) { const f = Math.min(1, Math.max(0, fill)); return { a: 0.62 * Math.pow(1 - f, 1.5), k: 1 - 0.28 * f }; }
/** Her breath at speed s (m/s): seconds between puffs (shorter the faster), size and rise. Pure. */
export function breathFor(/** @type {number} */ s) { const v = Math.max(0, s); return { gap: Math.max(0.42, 1.9 - 0.2 * v), size: Math.min(0.6, 0.34 + 0.04 * v), rise: 0.22 + 0.03 * Math.min(v, 8), life: Math.max(0.9, 1.6 - 0.07 * v) }; }
/** How warm a window's light is as she nears its house (distance d, 0 .. 1). Pure. */
export function nearness(/** @type {number} */ d, r = 9) { return sm(1 - d / r); }
/** The snowman's pieces in the order they are drawn: [stage (the visit that adds it), cell, size m, local right, up, forward, rgb, facing-only]. */
const COAL = [0.03, 0.03, 0.05]; const WOOD = [0.22, 0.11, 0.05]; const SCARF = [0.1, 0.52, 0.58]; const HAT = [0.1, 0.14, 0.3];
export const SNOWMAN = Object.freeze(/** @type {any[][]} */ ([
  [0, BALL, 1.2, 0, 0.55, 0, WHITE, false], [0, BALL, 0.92, 0, 1.3, 0, WHITE, false], [0, BALL, 0.66, 0, 1.9, 0, WHITE, false],
  [2, DOT, 0.1, 0, 1.5, 0.4, COAL, true], [2, DOT, 0.1, 0, 1.25, 0.43, COAL, true], [2, DOT, 0.1, 0, 1.0, 0.44, COAL, true],
  [2, DOT, 0.1, 0.62, 1.4, 0, WOOD, false], [2, DOT, 0.1, 0.78, 1.58, 0, WOOD, false], [2, DOT, 0.1, -0.62, 1.4, 0, WOOD, false], [2, DOT, 0.1, -0.78, 1.58, 0, WOOD, false],
  [3, DOT, 0.22, -0.3, 1.6, 0.12, SCARF, false], [3, DOT, 0.24, 0, 1.58, 0.28, SCARF, true], [3, DOT, 0.22, 0.3, 1.6, 0.12, SCARF, false],
  [1, DOT, 0.08, -0.11, 1.98, 0.28, COAL, true], [1, DOT, 0.08, 0.11, 1.98, 0.28, COAL, true], [1, DOT, 0.12, 0, 1.9, 0.36, [1, 0.35, 0.05], true],
  [4, DOT, 0.46, 0, 2.2, 0, HAT, false], [4, DOT, 0.3, 0, 2.4, 0, HAT, false],
  [5, BALL, 0.5, 1.3, 0.28, 0.3, WHITE, false], [5, BALL, 0.22, 1.05, 0.2, -0.05, WHITE, false], [5, BALL, 0.34, 1.3, 0.62, 0.48, WHITE, false], [5, BALL, 0.12, 1.2, 0.84, 0.48, WHITE, false], [5, BALL, 0.12, 1.4, 0.84, 0.48, WHITE, false],
]).map((r) => Object.freeze(r)));

const PINK = [1, 0.55, 0.62]; const BELL = [1, 0.8, 0.2]; const RED = [0.62, 0.06, 0.1]; const MOUSE = [0.9, 0.92, 0.97];
/** The snow-cat's pieces (the snowman's way: [stage, cell, size m, right, up, forward, rgb, facing-only]); stage 0 stands from the first visit's sight. */
export const SNOWCAT = Object.freeze(/** @type {any[][]} */ ([
  [0, POOL, 3.3, 0, 0.05, -0.25, [0.3, 0.42, 0.78], false], // pass 14: a soft blue-grey shade under her so the white shape reads against the snow
  [0, BALL, 0.95, 0, 0.42, -0.1, CATW, false], [0, BALL, 0.72, 0, 0.36, -0.5, CATW, false], [0, BALL, 0.62, 0, 1.0, 0.28, CATW, false],
  [0, BALL, 0.3, -0.27, 1.34, 0.2, CATW, false], [0, BALL, 0.3, 0.27, 1.34, 0.2, CATW, false], [0, BALL, 0.17, -0.32, 1.52, 0.18, CATW, false], [0, BALL, 0.17, 0.32, 1.52, 0.18, CATW, false], [0, BALL, 0.3, 0.12, 0.28, -0.95, CATW, false], [0, BALL, 0.22, 0.3, 0.5, -1.1, CATW, false],
  [0, DOT, 0.17, -0.32, 1.5, 0.3, INNER, true], [0, DOT, 0.17, 0.32, 1.5, 0.3, INNER, true], // pass 14: pink inner ears, so the two bumps read as ears
  [1, DOT, 0.17, -0.15, 1.07, 0.55, COAL, true], [1, DOT, 0.17, 0.15, 1.07, 0.55, COAL, true], [1, DOT, 0.13, 0, 0.97, 0.6, PINK, true],
  [2, DOT, 0.06, -0.3, 0.95, 0.5, COAL, true], [2, DOT, 0.06, -0.42, 0.92, 0.45, COAL, true], [2, DOT, 0.06, 0.3, 0.95, 0.5, COAL, true], [2, DOT, 0.06, 0.42, 0.92, 0.45, COAL, true],
  [2, DOT, 0.3, -0.26, 0.7, 0.28, RED, false], [2, DOT, 0.32, 0, 0.68, 0.4, RED, true], [2, DOT, 0.3, 0.26, 0.7, 0.28, RED, false],
  [3, DOT, 0.12, 0, 0.56, 0.5, BELL, true], [4, BALL, 0.2, 0.62, 0.1, 0.62, MOUSE, false], [4, BALL, 0.09, 0.54, 0.24, 0.6, MOUSE, false], [4, BALL, 0.09, 0.7, 0.24, 0.6, MOUSE, false], [4, DOT, 0.04, 0.62, 0.14, 0.76, COAL, true],
]).map((r) => Object.freeze([r[0], r[1], r[2] * 1.3, r[3] * 1.3, r[4] * 1.3, r[5] * 1.3, r[6], r[7]])));
// the atlas: five 64 px cells in a row (dot, paw, snow ball, star, pool), white with the soft edges in alpha
let _atlas = /** @type {THREE.CanvasTexture | null} */ (null);
function atlas() {
  if (_atlas) return _atlas;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 64;
  const g = cv.getContext('2d'); if (!g) return null;
  const blob = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, a = 1) => { g.save(); g.translate(cx, cy); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.6, `rgba(255,255,255,${a * 0.75})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
  blob(32, 32, 30, 30); // dot
  blob(64 + 32, 42, 15, 11); for (const [x, y] of [[-14, 18], [-5, 9], [5, 9], [14, 18]]) blob(64 + 32 + x, y + 8, 7, 8); // paw: a pad and four toes, toes up
  { const gr = g.createRadialGradient(128 + 25, 24, 2, 128 + 32, 32, 28); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#eef4ff'); gr.addColorStop(1, '#9db2d6'); g.fillStyle = gr; g.beginPath(); g.arc(128 + 32, 32, 28, 0, TAU); g.fill(); } // snow ball
  if (cuesOn()) blob(192 + 32, 32, 17, 17); else { blob(192 + 32, 32, 26, 3.2); blob(192 + 32, 32, 3.2, 26); blob(192 + 32, 32, 8, 8); } // star (?cues=1: a round fleck)
  { g.save(); g.beginPath(); g.rect(256, 0, 64, 64); g.clip(); blob(256 + 32, 32, 31, 31); g.globalCompositeOperation = 'destination-out'; const fd = g.createLinearGradient(0, 11, 0, 34); fd.addColorStop(0, 'rgba(0,0,0,0)'); fd.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fd; g.fillRect(256, 11, 64, 53); g.restore(); } // pool: a soft glow whose lower edge (where it meets the ground) fades out
  const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  _atlas = tex; return tex;
}

const toWorld = (/** @type {{ x: number, z: number, yaw: number }} */ c, /** @type {number} */ lx, /** @type {number} */ lz) => ({ x: c.x + lx * Math.cos(c.yaw) + lz * Math.sin(c.yaw), z: c.z - lx * Math.sin(c.yaw) + lz * Math.cos(c.yaw) });
/** @param {number} px @param {number} pz @param {number} ax @param {number} az @param {number} bx @param {number} bz */
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax; const dz = bz - az; const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - (ax + dx * u), pz - (az + dz * u)); };

/** @param {{ scene: THREE.Object3D, audio?: unknown, rung?: 'high' | 'low' | 'lite', motion?: boolean, weather?: { state?: { kind?: string }, w?: { sn?: number, bl?: number }, night?: number } | null }} o */
export function createMarks({ scene, audio = null, rung = 'high', motion = true, weather = /** @type {{ state?: { kind?: string }, w?: { sn?: number, bl?: number }, night?: number } | null} */ (null) }) {
  const NP = MARK.prints[rung]; const NF = MARK.fx[rung]; const NG = MARK.glints[rung]; const NS = MARK.spills[rung];
  const cots = P.COTTAGES; const sn = MARK.snowman; const nSn = SNOWMAN.length; const sc = MARK.snowcat; const nSc = SNOWCAT.length;
  const iPrint = 0; const iFx = NP; const iSn = NP + NF; const iSc = iSn + nSn; const iGl = iSc + nSc; const iSp = iGl + cots.length * NG; const N = iSp + cots.length * NS;
  const pos = new Float32Array(N * 3); const col = new Float32Array(N * 4); const scl = new Float32Array(N); const cell = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aS', new THREE.BufferAttribute(scl, 1)); geo.setAttribute('aK', new THREE.BufferAttribute(cell, 1));
  const tex = atlas();
  const mat = new THREE.PointsMaterial({ map: tex, alphaTest: 0.01, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, fog: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aS;\nattribute float aK;\nvarying float vK;\nvoid main() {').replace('gl_PointSize = size;', 'gl_PointSize = size * aS;\n\tvK = aK;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vK;\nvoid main() {').replace('#include <map_particle_fragment>', 'diffuseColor *= texture2D( map, vec2( ( gl_PointCoord.x + vK ) * 0.2, 1.0 - gl_PointCoord.y ) );');
  };
  const pts = new THREE.Points(geo, mat); pts.name = 'snowville:marks'; pts.frustumCulled = false; pts.renderOrder = 6;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(pts);

  // ---- fixed slots: the snowman, the glints, the window light -----------------------------------------------------------------------------------------
  const sx = sn.x; const sz = sn.z; const sy = P.snowY(sx, sz); const fl = Math.hypot(sn.toX - sx, sn.toZ - sz); const fx0 = (sn.toX - sx) / fl; const fz0 = (sn.toZ - sz) / fl; const rx0 = fz0; const rz0 = -fx0;
  const born = new Float32Array(nSn).fill(-1); born.forEach((_, i) => { if (SNOWMAN[i][0] === 0) born[i] = -99; });
  const scy = P.snowY(sc.x, sc.z); const sfl = Math.hypot(sc.toX - sc.x, sc.toZ - sc.z); const sfx = (sc.toX - sc.x) / sfl; const sfz = (sc.toZ - sc.z) / sfl; const srx = sfz; const srz = -sfx;
  const cborn = new Float32Array(nSc).fill(-1); cborn.forEach((_, i) => { if (SNOWCAT[i][0] === 0) cborn[i] = -99; });
  const glints = /** @type {{ ci: number, x: number, y: number, z: number, ph: number }[]} */ ([]); const spills = /** @type {{ ci: number, x: number, y: number, z: number, ph: number, w: number }[]} */ ([]);
  cots.forEach((c, ci) => {
    const a = toWorld(c, -c.w / 2, c.d / 2 + 0.4); const b = toWorld(c, c.w / 2, c.d / 2 + 0.4);
    const gy = P.snowY(c.x, c.z) + c.h - 0.38;
    for (let j = 0; j < NG; j++) { const u = (j + 0.5) / NG; glints.push({ ci, x: a.x + (b.x - a.x) * u, y: gy, z: a.z + (b.z - a.z) * u, ph: hash(ci * 7 + j) * TAU }); }
    for (let j = 0; j < NS; j++) { const w = toWorld(c, (j === 0 ? -1 : 1) * c.w * 0.32, c.d / 2 + 1.25); spills.push({ ci, x: w.x, y: P.snowY(w.x, w.z) + 0.06, z: w.z, ph: hash(ci * 5 + j + 40) * TAU, w: 0 }); }
  });
  const eave = cots.map((c) => { const a = toWorld(c, -c.w / 2, c.d / 2 + 0.4); const b = toWorld(c, c.w / 2, c.d / 2 + 0.4); return { ax: a.x, az: a.z, bx: b.x, bz: b.z, armed: true, flash: -99 }; });
  glints.forEach((g, i) => { const k = iGl + i; pos[k * 3] = g.x; pos[k * 3 + 1] = g.y; pos[k * 3 + 2] = g.z; cell[k] = STAR; });
  spills.forEach((s, i) => { const k = iSp + i; pos[k * 3] = s.x; pos[k * 3 + 1] = s.y; pos[k * 3 + 2] = s.z; cell[k] = POOL; col[k * 4] = WARM[0]; col[k * 4 + 1] = WARM[1]; col[k * 4 + 2] = WARM[2]; });
  for (let i = 0; i < nSn; i++) cell[iSn + i] = SNOWMAN[i][1];
  for (let i = 0; i < nSc; i++) cell[iSc + i] = SNOWCAT[i][1];
  for (let i = 0; i < NP; i++) cell[iPrint + i] = PAW;

  // ---- pools -----------------------------------------------------------------------------------------------------------------------------------------------
  const pr = Array.from({ length: NP }, () => ({ on: false, x: 0, y: 0, z: 0, fill: 0, k: 1, deep: 0 }));
  const fx = Array.from({ length: NF }, () => ({ t0: -1, life: 0, mode: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ay: 0, size: 0.3, rgb: POW, a0: 1, cell: DOT, melt: 0 }));
  let ph = 0; let fh = 0; let seq = 1;
  const st = { has: false, px: 0, pz: 0, sp: 0, hx: 0, hz: 1, acc: 0, foot: 0, nextBreath: 0, nextKick: 0, landed: false, prevSniff: 0, visits: 0, armedV: true, catVisits: 0, armedC: true, nextFurrow: 0, nextChime: 0, chimes: 0, prints: 0, fills: 1, counts: { land: 0, kick: 0, breath: 0, clump: 0, ting: 0, visit: 0, catVisit: 0, furrow: 0 } };
  const c = { x: 0, y: 0, z: 0 };
  const takeFx = (/** @type {number} */ t0, /** @type {number} */ life, /** @type {Partial<typeof fx[number]>} */ o) => { const p = fx[fh]; fh = (fh + 1) % NF; seq++; return Object.assign(p, { t0, life, mode: 0, vx: 0, vy: 0, vz: 0, ay: 0, a0: 1, cell: DOT, melt: 0 }, o); };
  const stamp = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k, deep = 0) => { const p = pr[ph]; ph = (ph + 1) % NP; p.on = true; p.x = x; p.z = z; p.y = P.snowY(x, z) + 0.05; p.fill = 0; p.k = k; p.deep = deep; st.prints++; };
  const onIce = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - P.POND.x, z - P.POND.z) < P.POND.r;

  function clumps(/** @type {number} */ t) { // snow caught on her whiskers: a few small clumps either side of her muzzle, melting away
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; takeFx(t, 3.2 + 0.2 * (i % 3), { mode: 1, x: s * (0.07 + 0.04 * ((i >> 1) % 3)), y: 0.46 + 0.025 * (i % 3), z: 0.74 + 0.03 * (i >> 1), size: 0.1, rgb: WHITE, a0: 0.95, melt: 1 }); }
    st.counts.clump++;
  }
  function fan(/** @type {number} */ t) { // the low fan of powder at her paws when she lands
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4 * hash(seq + i); const s = 1.1 + 0.8 * hash(seq + i * 3); takeFx(t, 0.8, { x: c.x + Math.cos(a) * 0.2, y: c.y + 0.1, z: c.z + Math.sin(a) * 0.2, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 0.7 + 0.7 * hash(seq + i * 5), ay: -5, size: 0.3, rgb: POW, a0: 0.9 }); }
    if (!onIce(c.x, c.z)) { stamp(c.x - st.hz * 0.18, c.z + st.hx * 0.18, 1.5); stamp(c.x + st.hz * 0.18, c.z - st.hx * 0.18, 1.5); }
    st.counts.land++;
  }
  const tingAt = (/** @type {number} */ ci, /** @type {number} */ t) => { const e = eave[ci]; e.flash = t; };

  function sparkleAt(/** @type {number} */ t, /** @type {number} */ i, cat = false) { const r = cat ? SNOWCAT[i] : SNOWMAN[i]; const [ox, oz, ax, az, bx, bz] = cat ? [sc.x, sc.z, srx, srz, sfx, sfz] : [sx, sz, rx0, rz0, fx0, fz0]; const oy = cat ? scy : sy; const k = (i + 1) * 3; for (let j = 0; j < 3; j++) takeFx(t, 1.1, { x: ox + ax * r[3] + bx * r[5], y: oy + r[4] + 0.05 * j, z: oz + az * r[3] + bz * r[5], vx: (hash(k + j) - 0.5) * 0.5, vz: (hash(k + j + 9) - 0.5) * 0.5, vy: 0.4, ay: -0.2, size: 0.2, rgb: ICE, a0: 0.9, cell: STAR }); }

  /** One frame. cat { x, y, z } | null; session (sniffTime, wasZooming, perched) | null; fwd the camera's ground direction; camPos the camera's position. */
  /** @param {number} dt @param {number} t @param {{ x: number, y: number, z: number } | null | undefined} cat @param {{ sniffTime: number, wasZooming?: boolean, perched?: boolean } | null | undefined} session */
  function step(dt, t, cat, session, fwd = /** @type {{ x: number, z: number } | null} */ (null), camPos = /** @type {{ x: number, z: number } | null} */ (null)) {
    if (!cat) return;
    const d = Math.min(Math.max(dt, 0), 0.1);
    c.x = cat.x; c.z = cat.z; const gy = P.snowY(c.x, c.z); c.y = Number.isFinite(cat.y) ? cat.y : gy;
    if (bareGateOn()) { st.has = false; return; } // (the bottom rung draws no Points: nothing to do)
    const ground = (c.y - gy) < 0.35 && !session?.perched;
    let raw = 0;
    if (st.has && d > 0) { const dx = c.x - st.px; const dz = c.z - st.pz; const l = Math.hypot(dx, dz); raw = l / d; if (raw > 30) { raw = 0; } else if (l > 1e-4) { const k = Math.min(1, d * 10); st.hx += (dx / l - st.hx) * k; st.hz += (dz / l - st.hz) * k; const h = Math.hypot(st.hx, st.hz) || 1; st.hx /= h; st.hz /= h; st.acc += ground ? l : 0; } }
    else if (fwd && (fwd.x || fwd.z)) { const l = Math.hypot(fwd.x, fwd.z); st.hx = fwd.x / l; st.hz = fwd.z / l; }
    st.sp += (raw - st.sp) * Math.min(1, d * 8); st.px = c.x; st.pz = c.z; st.has = true;
    const moving = st.sp > 0.6;
    if (!moving && fwd && (fwd.x || fwd.z)) { const l = Math.hypot(fwd.x, fwd.z); st.hx = fwd.x / l; st.hz = fwd.z / l; }
    const hx = st.hx; const hz = st.hz; const sx_ = -hz; const sz_ = hx; // (her heading and her right)
    const kind = weather?.state?.kind; const rate = kind === 'blizzard' ? 2.5 : kind === 'gust' ? 2.2 : kind === 'hush' ? 1.8 : kind === 'snowfall' ? 1.6 : 1; st.fills = rate;
    const fresh = Math.min(1, (weather?.w?.sn ?? 0) + (weather?.w?.bl ?? 0)); // (fresh snow lies deeper: a deeper furrow)

    // prints: a paw every stride on snow
    if (ground && moving && !onIce(c.x, c.z)) while (st.acc >= MARK.stride) { st.acc -= MARK.stride; st.foot ^= 1; const o = st.foot ? 0.1 : -0.1; stamp(c.x + sx_ * o - hx * st.acc, c.z + sz_ * o - hz * st.acc, 0.85 + 0.15 * hash(seq + st.prints)); }
    else if (!moving || !ground) st.acc = Math.min(st.acc, MARK.stride);

    const emit = motion;
    if (st.landed) { st.landed = false; if (emit && ground) { fan(t); clumps(t); } }
    if (session) {
      const sn1 = +session.sniffTime || 0; if (sn1 > 0.01 && st.prevSniff <= 0.01 && emit) clumps(t); st.prevSniff = sn1;
      if (emit && ground && !session.wasZooming && st.sp > MARK.run && t >= st.nextKick && !onIce(c.x, c.z)) { // running: snow kicked up behind her
        st.nextKick = t + 0.11; st.counts.kick++;
        if (t >= st.nextFurrow) { st.nextFurrow = t + MARK.furrow.gap; st.counts.furrow++; stamp(c.x - hx * 0.45, c.z - hz * 0.45, 1, 1 + 0.6 * fresh); } // pass 13: a furrow between her paws
        for (let i = 0; i < (st.sp > 7 ? 2 : 1); i++) takeFx(t, 0.55, { x: c.x - hx * 0.8 + sx_ * (i ? 0.14 : -0.14), y: c.y + 0.05, z: c.z - hz * 0.8 + sz_ * (i ? 0.14 : -0.14), vx: -hx * st.sp * 0.22 + (hash(seq + i) - 0.5) * 0.8, vz: -hz * st.sp * 0.22 + (hash(seq + i + 7) - 0.5) * 0.8, vy: 0.9 + 0.9 * hash(seq + i + 3), ay: -6, size: 0.2, rgb: POW, a0: 0.7 });
      }
    }
    if (emit && ground && moving && t >= st.nextBreath) { // breath that keeps her pace
      const b = breathFor(st.sp); st.nextBreath = t + b.gap; st.counts.breath++;
      takeFx(t, b.life, { x: c.x + hx * 0.75, y: c.y + 0.55, z: c.z + hz * 0.75, vx: hx * 0.25, vz: hz * 0.25, vy: b.rise, size: b.size, rgb: POW, a0: 0.42 });
    }

    // the snowman and its visits
    const ds = Math.hypot(c.x - sx, c.z - sz);
    if (sn && ds < sn.near && st.armedV) {
      st.armedV = false;
      if (st.visits < sn.maxVisits) { st.visits++; st.counts.visit++; for (let i = 0; i < nSn; i++) if (SNOWMAN[i][0] === st.visits) { born[i] = t; if (emit) sparkleAt(t, i); } try { villageBell(audio, 3 + st.visits, 0.2); } catch { /* optional */ } }
    } else if (ds > sn.far) st.armedV = true;

    const cd = Math.hypot(c.x - sc.x, c.z - sc.z); // pass 13: the snow-cat's visits, the snowman's way
    if (cd < sc.near && st.armedC) {
      st.armedC = false;
      if (st.catVisits < sc.maxVisits) { st.catVisits++; st.counts.catVisit++; for (let i = 0; i < nSc; i++) if (SNOWCAT[i][0] === st.catVisits) { cborn[i] = t; if (emit) sparkleAt(t, i, true); } try { villageBell(audio, 8 + st.catVisits, 0.2); } catch { /* optional */ } }
    } else if (cd > sc.far) st.armedC = true;

    // icicles: a ting as she passes the eave
    for (let ci = 0; ci < eave.length; ci++) {
      const e = eave[ci]; const de = segDist(c.x, c.z, e.ax, e.az, e.bx, e.bz);
      if (e.armed && de < MARK.chimeNear && t >= st.nextChime) { e.armed = false; st.nextChime = t + MARK.chimeGap; st.chimes++; st.counts.ting++; if (emit) tingAt(ci, t); try { iceChime(audio, st.chimes * 5 + ci, 0.9); } catch { /* optional */ } }
      else if (!e.armed && de > MARK.chimeAway) e.armed = true;
    }

    // ---- the dots
    const night = weather?.night ?? 0;
    for (let i = 0; i < NP; i++) {
      const p = pr[i]; const k = iPrint + i;
      if (!p.on) { scl[k] = 0; continue; }
      p.fill += d * rate / (p.deep ? MARK.furrow.fillSecs : MARK.fillSecs); if (p.fill >= 1) { p.on = false; scl[k] = 0; continue; }
      const L = printLook(p.fill); cell[k] = p.deep ? DOT : PAW;
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; const PC = p.deep ? FURROW : PRINT; col[k * 4] = PC[0]; col[k * 4 + 1] = PC[1]; col[k * 4 + 2] = PC[2]; col[k * 4 + 3] = Math.min(1, L.a * (p.deep ? 1.7 : 1)); scl[k] = (p.deep ? 0.74 * p.deep : 0.3) * p.k * L.k * SZ;
    }
    for (let i = 0; i < NF; i++) {
      const p = fx[i]; const k = iFx + i; const age = t - p.t0;
      if (p.t0 < 0 || age < 0 || age > p.life) { scl[k] = 0; continue; }
      const u = age / p.life; let x; let y; let z;
      if (p.mode === 1) { x = c.x + sx_ * p.x + hx * p.z; z = c.z + sz_ * p.x + hz * p.z; y = c.y + p.y - 0.06 * u * u; }
      else { x = p.x + p.vx * age; z = p.z + p.vz * age; y = Math.max(P.snowY(x, z) + 0.04, p.y + p.vy * age + 0.5 * p.ay * age * age); }
      const a = p.a0 * Math.min(1, age / 0.1) * (p.melt ? 1 - u * u : Math.min(1, (p.life - age) / 0.45));
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 4] = p.rgb[0]; col[k * 4 + 1] = p.rgb[1]; col[k * 4 + 2] = p.rgb[2]; col[k * 4 + 3] = a; cell[k] = p.cell;
      scl[k] = a > 0.01 ? p.size * (p.melt ? 1 - 0.5 * u : 1 + 0.35 * u) * SZ : 0;
    }
    const cdx = camPos ? camPos.x - sx : 0; const cdz = camPos ? camPos.z - sz : 1; const cl = Math.hypot(cdx, cdz) || 1;
    const face = sm(((fx0 * cdx + fz0 * cdz) / cl + 0.35) / 0.6);
    const tone = 1 - 0.28 * night;
    for (let i = 0; i < nSn; i++) {
      const r = SNOWMAN[i]; const k = iSn + i; const b = born[i];
      const a = b === -99 ? 1 : b < 0 ? 0 : (motion ? Math.min(1, (t - b) / 1.2) : 1);
      pos[k * 3] = sx + rx0 * r[3] + fx0 * r[5]; pos[k * 3 + 1] = sy + r[4]; pos[k * 3 + 2] = sz + rz0 * r[3] + fz0 * r[5];
      const g = r[1] === BALL ? tone : 1; col[k * 4] = r[6][0] * g; col[k * 4 + 1] = r[6][1] * g; col[k * 4 + 2] = r[6][2] * Math.min(1, g * 1.06);
      const aa = a * (r[7] ? face : 1); col[k * 4 + 3] = aa; scl[k] = aa > 0.01 ? r[2] * SZ : 0;
    }
    const cdx2 = camPos ? camPos.x - sc.x : 0; const cdz2 = camPos ? camPos.z - sc.z : 1; const cl2 = Math.hypot(cdx2, cdz2) || 1; const face2 = sm(((sfx * cdx2 + sfz * cdz2) / cl2 + 0.35) / 0.6);
    for (let i = 0; i < nSc; i++) {
      const r = SNOWCAT[i]; const k = iSc + i; const b = cborn[i];
      const a = b === -99 ? 1 : b < 0 ? 0 : (motion ? Math.min(1, (t - b) / 1.2) : 1);
      pos[k * 3] = sc.x + srx * r[3] + sfx * r[5]; pos[k * 3 + 1] = scy + r[4]; pos[k * 3 + 2] = sc.z + srz * r[3] + sfz * r[5];
      const g = r[1] === BALL ? tone : 1; col[k * 4] = r[6][0] * g; col[k * 4 + 1] = r[6][1] * g; col[k * 4 + 2] = r[6][2] * Math.min(1, g * 1.06);
      const aa = a * (r[7] ? face2 : 1); col[k * 4 + 3] = aa; scl[k] = aa > 0.01 ? r[2] * SZ : 0;
    }
    for (let i = 0; i < glints.length; i++) {
      const g = glints[i]; const k = iGl + i; const near = nearness(Math.hypot(c.x - g.x, c.z - g.z), 14);
      const tw = motion ? Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + g.ph), 6) : 0.3; const fl2 = motion ? Math.exp(-Math.max(0, t - eave[g.ci].flash) * 2.6) * (t >= eave[g.ci].flash ? 1 : 0) : 0;
      const a = Math.min(1, (0.4 + 0.6 * tw) * (0.55 + 0.45 * near) + fl2); // (pass 12: the glints read a little more)
      col[k * 4] = ICE[0]; col[k * 4 + 1] = ICE[1]; col[k * 4 + 2] = ICE[2]; col[k * 4 + 3] = a; scl[k] = a > 0.02 ? (0.42 + 0.3 * fl2) * SZ : 0;
    }
    const dark = 0.8 + 0.4 * night;
    for (let i = 0; i < spills.length; i++) {
      const s = spills[i]; const k = iSp + i; const near = nearness(Math.hypot(c.x - s.x, c.z - s.z), 9);
      s.w += (near - s.w) * Math.min(1, d * 3);
      const a = (0.15 + 0.34 * s.w) * dark * (motion ? 1 + 0.07 * Math.sin(t * 1.7 + s.ph) : 1);
      col[k * 4 + 3] = a; scl[k] = 2.9 * SZ;
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.aS.needsUpdate = geo.attributes.aK.needsUpdate = true;
  }
  const off = [bus.on('pounce:land', () => { st.landed = true; })];
  return {
    points: pts, step, state: st, prints: pr, fx, born, cborn, count: N, snowcat: { i: iSc, n: nSc, x: sc.x, z: sc.z, yaw: Math.atan2(sc.toX - sc.x, sc.toZ - sc.z) }, // (the fauna layer draws the snow cat as a shape when she is near)
    dispose() { for (const f of off) f(); scene.remove(pts); geo.dispose(); mat.dispose(); },
  };
}
