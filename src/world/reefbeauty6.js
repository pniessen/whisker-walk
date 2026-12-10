// =============================================================================
// THE REEF: BEAUTY PASS 6 ("her voice and moves, and the weather above the water"). Lives in the lazy story stage (made once a walk by reeflife.js).
// No new mesh, caster or triangle: ONE pooled normal-blend Points ('reef:voice', a four-picture sheet drawn in code: soft glow, bubble, starfish, spark),
// a few more lines in the ceiling's shader (reeflight's 'reef:shimmer', chained after pass 5's), and small hooks in the shoals, fish, crabs, sand puffs,
// anemones and sleeping turtle that are already there.
//   * HER VOICE: a meow sends a soft ring of bubbles out from her; the fish and glints within a few metres drift gently away, the crabs scuttle a little
//     way off and back, the sleeping turtle lifts its head, and the Sealab hums one low note (nearer is louder, nothing past ~38 m).
//   * HER MOVES: a jump or a dive (a sudden rise off the sand) throws a crown of droplets and lets a column of bubbles climb; a pounce that lands puffs
//     sand and makes the anemones within a metre and a half shut (pass 3's own puffs and anemones).
//   * THE WEATHER ABOVE THE WATER, by the real clock (a 3-hour block of the date picks calm / a rain shower / a storm; `weather` overrides): rain shows
//     as ring ripples on the surface seen from underneath and small drops that sink and fade; a storm roils the surface and lets the light waver (a few
//     per cent, slow: never a flash); calm days give clearer, stronger sun shafts and a faint glitter. Reduced motion: none of it, at any hour.
//   * FESTIVE EVENINGS (holidays.js, the Settings choice `holidayDecor`; 'off' shows none): a string of little lights along the Sealab (Christmas red,
//     gold and green; Hanukkah blue and white, with a blue-white lantern glowing for each night so far; Winter Lights gold and ice) and, at Christmas,
//     a glowing starfish on top of the tallest branch coral. Brighter after dark. Reduced motion: still, and the same at every hour.
// Everything pooled and bounded; draws no random number (hashes of a counter) and reads the clock only to choose the weather (every 60 s, overridable).
// Lite rung: half the lights and smaller pools. Bare rung: not made.
// =============================================================================

import * as THREE from 'three'; import { cuesOn } from '../cues.js';
import * as P from './reefplan.js';
import { makeGlow } from './reefbeauty2.js';
import { hash01 } from './reefcritters.js';
import { TAU, smooth, chainShader } from './reefkit.js';
import { createReefBeauty7, slotCount } from './reefbeauty7.js';
import { activeHolidays, nightOf } from '../holidays.js';
import { bus } from '../events.js';

const SALT = 0x72656636;
/** @param {number} i @param {number} k */
const H = (i, k) => hash01(i + k * 1451, SALT);

export const CELL = Object.freeze({ glow: 0, bubble: 1, star: 2, spark: 3 }); // (pass 7 adds 4 and 5, a tiny glass fish each way, and 6, a white sea star: reefbeauty7.js CELLS)
const CELLS_N = 7;
export const VOICE = Object.freeze({ ring: 24, crown: 10, column: 12, rain: 30, gap: 1.2, life: 1.9, spread: 8, reachTurtle: 12, hum: Object.freeze({ x: 9, z: -34.5, hear: 38, hz: 196, gain: 0.022 }) });
export const LIGHTS = Object.freeze({ bulbs: 24, swags: 3, x0: 0.2, x1: 18, z: -29.2, y: 4.55, sag: 0.55, lanterns: 8, lanternY: 3.5 });
export const WEATHER = Object.freeze({ block: 3 * 3600 * 1000, storm: 0.12, rain: 0.38, ease: 0.12, every: 60 }); // (a block of the date: hash < storm is a storm, < rain a shower, else calm)
/** @param {Date | number | null} [now] */
export const weatherOf = (now) => { const t = now instanceof Date ? now.getTime() : Date.now(); const h = H(Math.floor(t / WEATHER.block), 1); return h < WEATHER.storm ? 'storm' : h < WEATHER.rain ? 'rain' : 'calm'; };

// which festival the Reef wears: { kind: 'christmas'|'hanukkah'|'both'|'winter', christmas, hanukkah, night } or null. The same rule as marketfest.js festivalOf
// (a chosen holiday that is not in its window falls back to Automatic; 'off' dresses nothing), kept here so the Reef does not load the Market (a test holds the two equal).
export function festOf(pick = 'auto', now = new Date()) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas'); let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false; else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  return null;
}
const PAL = Object.freeze({
  christmas: [[1, 0.28, 0.22], [1, 0.82, 0.32], [0.3, 1, 0.42], [1, 0.95, 0.85]],
  hanukkah: [[0.35, 0.62, 1], [0.92, 0.96, 1], [0.6, 0.82, 1]],
  winter: [[1, 0.84, 0.4], [0.9, 0.96, 1], [1, 0.9, 0.6]],
});

// the tallest branch coral (where the Christmas starfish sits): { x, y, z } or null
export function treeSpot() {
  let best = /** @type {ReturnType<typeof P.scatterCoral>[number] | null} */ (null);
  for (const k of P.scatterCoral()) if (k.kind === 'branch' && (!best || k.s > best.s)) best = k;
  return best ? { x: best.x, y: P.reefY(best.x, best.z) + best.s * 2.0 + 0.4, z: best.z } : null;
}

/** @param {CanvasRenderingContext2D} g @param {number} c */
function paintSheet(g, c) {
  /** @param {number} x @param {number} y @param {number} r @param {string} f */
  const E = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  /** @param {number} cx @param {number} cy @param {number} r @param {number} a */
  const glow = (cx, cy, r, a) => { const q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.35, `rgba(255,255,255,${a * 0.45})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(cx - r, cy - r, r * 2, r * 2); };
  glow(32, 32, 31, 1); // soft glow
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3.4; g.beginPath(); g.arc(c + 32, 32, 25, 0, TAU); g.stroke(); // a bubble: a ring, a faint body and a highlight
  E(c + 32, 32, 24, 'rgba(210,240,255,0.22)'); E(c + 24, 23, 5, 'rgba(255,255,255,0.9)');
  const sx = c * 2 + 32;
  glow(sx, 32, 31, 0.55); // a starfish: five fat points, a warm body and a bright heart
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 11 : 28; g.lineTo(sx + Math.cos(a) * r, 33 + Math.sin(a) * r); } g.closePath();
  g.fillStyle = '#ffd860'; g.fill(); g.strokeStyle = '#ff9a3a'; g.lineWidth = 3; g.stroke(); E(sx, 33, 7, '#fff6c8');
  const px = c * 3 + 32; // a spark: a bright core with a cross
  glow(px, 32, 22, 1); g.fillStyle = 'rgba(255,255,255,0.9)'; if (!cuesOn()) { g.fillRect(px - 30, 31, 60, 2); g.fillRect(px - 1, 2, 2, 60); }
  for (const [cell, dir] of [[4, 1], [5, -1]]) { // a tiny glass fish, a pale lens with a tail and a bright eye (both ways)
    const fx = c * cell + 32; const S = (/** @type {number} */ x) => fx + dir * x;
    g.fillStyle = 'rgba(190,235,255,0.5)'; g.beginPath(); g.moveTo(S(-8), 32); g.lineTo(S(-27), 17); g.lineTo(S(-27), 47); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(fx, 32, 22, 12, 0, 0, TAU); g.fillStyle = 'rgba(205,240,255,0.55)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.stroke();
    E(S(11), 29, 3.2, 'rgba(255,255,255,1)'); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(Math.min(S(-6), S(10)), 36, 16, 2.4);
  }
  const wx = c * 6 + 32; // a white sea star for the tinted constellation: five fat points and a bright heart
  glow(wx, 32, 31, 0.5); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 12 : 29; g.lineTo(wx + Math.cos(a) * r, 33 + Math.sin(a) * r); } g.closePath();
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; g.stroke(); E(wx, 33, 7, 'rgba(255,255,255,1)');
}
function makeSheet() {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = 64 * CELLS_N; cv.height = 64;
  const g = cv.getContext('2d'); if (!g) return null;
  paintSheet(g, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return t;
}

// the note the Sealab hums for her meow (a soft low pair of sines; `loud` 0..1 by how near she is). Optional-safe: only a real, un-muted audio object.
/** @param {{ getContext?: () => AudioContext | null, isMuted?: () => boolean, getMaster?: () => AudioNode | null } | null | undefined} audio @param {number} loud */
export function humNote(audio, loud) {
  try {
    if (!audio || typeof audio.getContext !== 'function' || audio.isMuted?.() || !(loud > 0.01)) return false;
    const ac = audio.getContext(); if (!ac?.createOscillator || !ac.createGain) return false;
    const dest = audio.getMaster?.() ?? ac.destination; const t = ac.currentTime;
    [[VOICE.hum.hz, 1], [VOICE.hum.hz * 1.5, 0.35]].forEach(([hz, k]) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, VOICE.hum.gain * k * loud), t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 1.8);
    });
    return true;
  } catch { return false; }
}

// createReefBeauty6({ scene, reducedMotion, rung, audio, now, weather, holidayDecor, sun, fill, beauty, critters, react, nightlife, level }) -> the pass's api
/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, rung?: string, audio?: Parameters<typeof humNote>[0], now?: Date | null, weather?: string | null, holidayDecor?: string, sun?: { intensity: number } | null, fill?: { intensity: number } | null, beauty?: ReturnType<typeof import('./reefbeauty2.js').createReefBeauty2> | null, critters?: ReturnType<typeof import('./reefcritters.js').createReefCritters> | null, react?: ReturnType<typeof import('./reefbeauty3.js').createReefBeauty3> | null, nightlife?: ReturnType<typeof import('./reefbeauty5.js').createReefBeauty5> | null }} o */
export function createReefBeauty6({ scene, reducedMotion = false, rung = 'high', audio = null, now = /** @type {Date | null} */ (null), weather = /** @type {string | null} */ (null), holidayDecor = 'auto', sun = /** @type {{ intensity: number } | null} */ (null), fill = /** @type {{ intensity: number } | null} */ (null), beauty = /** @type {ReturnType<typeof import('./reefbeauty2.js').createReefBeauty2> | null} */ (null), critters = /** @type {ReturnType<typeof import('./reefcritters.js').createReefCritters> | null} */ (null), react = /** @type {ReturnType<typeof import('./reefbeauty3.js').createReefBeauty3> | null} */ (null), nightlife = /** @type {ReturnType<typeof import('./reefbeauty5.js').createReefBeauty5> | null} */ (null) }) {
  const lite = rung === 'lite';
  const N_RING = lite ? 8 : VOICE.ring; const N_CROWN = lite ? 5 : VOICE.crown; const N_COL = lite ? 6 : VOICE.column; const N_RAIN = lite ? 14 : VOICE.rain;
  const A_RING = 0; const A_CROWN = A_RING + N_RING; const A_COL = A_CROWN + N_CROWN; const A_RAIN = A_COL + N_COL; const A_BULB = A_RAIN + N_RAIN;
  const A_LANT = A_BULB + LIGHTS.bulbs; const A_STAR = A_LANT + LIGHTS.lanterns * 2; const A_SEA = A_STAR + 2; const sea = createReefBeauty7({ reducedMotion, rung, audio: /** @type {null} */ (audio) }); const N = A_SEA + slotCount(rung);
  const fixedNow = now instanceof Date; const clockNow = () => (fixedNow ? now : new Date());
  const fest = festOf(holidayDecor, clockNow());
  const pts = makeGlow(N, 0.3, 120); pts.name = 'reef:voice';
  const sheet = makeSheet();
  const mat = pts.material; const prevPts = mat.onBeforeCompile;
  mat.blending = THREE.NormalBlending; mat.map = sheet; mat.needsUpdate = true;
  pts.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
  pts.geometry.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(N), 1));
  mat.onBeforeCompile = (sh, r) => {
    prevPts.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aC; varying float vC;').replace('gl_PointSize = size * aS;', 'vC = aC; gl_PointSize = size * aS;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vC;').replace('#include <map_particle_fragment>', 'diffuseColor *= texture2D(map, vec2((gl_PointCoord.x + floor(vC + 0.5)) / 7.0, 1.0 - gl_PointCoord.y));');
  };
  mat.customProgramCacheKey = () => 'reef-voice-points';
  pts.renderOrder = 4; pts.visible = false; scene.add(pts);
  const pp = pts.geometry.attributes.position; const pc = pts.geometry.attributes.color; const ps = pts.geometry.attributes.aS; const pk = pts.geometry.attributes.aC;
  /** @param {number} i @param {number} cell @param {number} x @param {number} y @param {number} z @param {number} s @param {number} r @param {number} g @param {number} b @param {number} a */
  const put = (i, cell, x, y, z, s, r, g, b, a) => { pp.setXYZ(i, x, y, z); pk.setX(i, cell); ps.setX(i, s); pc.setXYZW(i, r, g, b, a); };
  /** @param {number} i */
  const off = (i) => { pc.setW(i, 0); };
  for (let i = 0; i < N; i++) { pk.setX(i, CELL.bubble); ps.setX(i, 0.5); }

  // ---- the pooled little things (age < 0 is waiting, age > life is gone)
  const age = new Float32Array(N).fill(99); const life = new Float32Array(N).fill(1); const vel = new Float32Array(N * 3); const kind = new Uint8Array(N); const size = new Float32Array(N);
  /** @param {number} i @param {number} k @param {number} x @param {number} y @param {number} z @param {number} vx @param {number} vy @param {number} vz @param {number} l @param {number} s @param {number} [wait] */
  const emit = (i, k, x, y, z, vx, vy, vz, l, s, wait = 0) => { age[i] = -wait; life[i] = l; kind[i] = k; size[i] = s; pp.setXYZ(i, x, y, z); vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; };
  let counter = 0; let nRing = 0; let nCrown = 0; let nCol = 0; let nRain = 0;
  const st = { meows: 0, jumps: 0, lands: 0, hums: 0, startled: 0, drops: 0 };
  const CY = P.SURFACE_Y;

  // ---- the weather
  const fixedWx = typeof weather === 'string' && ['calm', 'rain', 'storm'].includes(weather);
  let wkind = fixedWx ? weather : weatherOf(clockNow()); let recheck = 0;
  const lv = { rain: 0, storm: 0, clear: 0 }; // eased 0..1
  const uni = { uRain: { value: 0 }, uStorm: { value: 0 }, uClear: { value: 0 }, uW: { value: 0 } };
  const ceil = scene.getObjectByName('reef:shimmer'); let unhook = /** @type {(() => void) | null} */ (null);
  /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]} */ const shafts = []; scene.traverse((m) => { if (m.name === 'reef:shaft' && /** @type {THREE.Mesh} */ (m).material) shafts.push(/** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>} */ (m)); });
  /** @type {(THREE.HemisphereLight | THREE.AmbientLight)[]} */ const hemis = []; scene.traverse((o) => { const l = /** @type {THREE.HemisphereLight & THREE.AmbientLight} */ (o); if (l.isHemisphereLight || l.isAmbientLight) hemis.push(l); });
  const fog = /** @type {{ isFog?: boolean } | null} */ (scene.fog)?.isFog ? /** @type {THREE.Fog} */ (scene.fog) : null;
  const ceilBase = ceil?.material?.color; const grey = new THREE.Color(0x4d6a78);
  const sand = nightlife ? scene.getObjectByName('reef:ground')?.material?.color : null; // (pass 5 writes the sand's colour fresh each frame, so this grade rides on top of it; without pass 5 there is no grade)
  if (ceil?.material) { // the surface from underneath: rain's rings, the storm's roil and a calm day's glitter, over what passes 1 and 5 already draw
    unhook = chainShader(ceil.material, uni, (/** @type {string} */ p) => `${p}-weather6`, (/** @type {{ vertexShader: string, fragmentShader: string }} */ sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRain; uniform float uStorm; uniform float uClear; uniform float uW;')
        .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec2 wq = vMapUv * 38.0; vec2 warp = vec2(sin(wq.y + uW * 1.7) + sin(wq.y * 0.37 - uW), cos(wq.x * 0.8 + uW * 1.3) + sin(wq.x * 0.31 + uW * 0.8)) * 0.02 * uStorm;
  diffuseColor *= texture2D(map, vMapUv + warp);
#endif
  diffuseColor.rgb *= 1.0 - 0.4 * uStorm - 0.16 * uRain;
  { vec2 cq = vMapUv * 4.5; vec2 ci = floor(cq); vec2 cf = fract(cq) - 0.5; float ring = 0.0; float glit = 0.0;
    for (int ox = -1; ox <= 1; ox++) for (int oy = -1; oy <= 1; oy++) {
      vec2 id = ci + vec2(float(ox), float(oy)); float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453); float h2 = fract(sin(dot(id, vec2(269.5, 183.3))) * 43758.5453);
      vec2 c0 = vec2(float(ox), float(oy)) + vec2(h, h2) - 0.5 - cf;
      float on = step(h2, (uRain + uStorm) * 1.0); float ph = fract(uW * (0.22 + 0.2 * h) * (1.0 + uStorm) + h2 * 7.0); float rr = length(c0); float rad = ph * 0.62;
      ring += on * smoothstep(0.1, 0.0, abs(rr - rad)) * (1.0 - ph) * (1.0 - ph);
      float tw = pow(max(0.0, sin(uW * (0.8 + h) + h2 * 40.0)), 14.0); glit += step(0.9, h) * smoothstep(0.1, 0.0, rr) * tw * uClear;
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.96, 1.0), clamp(ring * 1.2 + glit * 0.7, 0.0, 0.95)); diffuseColor.a = max(diffuseColor.a, clamp(ring * 1.3 + glit * 0.7, 0.0, 0.95)); }`);
    });
  }

  // ---- the festive evenings: fixed places, set once
  /** @type {{ i: number, cell: number, x: number, y: number, z: number, s: number, c: number[], ph: number, a?: number, star?: boolean }[]} */ const festLights = []; // { i, cell, x, y, z, s, c: [r,g,b], tw }
  if (fest) {
    /** @param {number} j */
    const pal = (j) => (fest.kind === 'both' ? PAL[j % 2 ? 'christmas' : 'hanukkah'] : PAL[/** @type {'christmas' | 'hanukkah' | 'winter'} */ (fest.kind)]);
    const per = Math.round(LIGHTS.bulbs / LIGHTS.swags); const span = (LIGHTS.x1 - LIGHTS.x0) / LIGHTS.swags;
    for (let j = 0; j < LIGHTS.bulbs; j++) {
      if (lite && j % 2) continue;
      const sw = Math.floor(j / per); const u = ((j % per) + 0.5) / per;
      const x = LIGHTS.x0 + sw * span + u * span; const y = LIGHTS.y - LIGHTS.sag * Math.sin(Math.PI * u) * 1.0;
      const p = pal(j); festLights.push({ i: A_BULB + j, cell: CELL.spark, x, y, z: LIGHTS.z, s: 2.9, c: p[j % p.length], ph: j * 1.7 });
    }
    if (fest.hanukkah) { // a blue-white lantern for each night so far
      const lit = Math.max(1, Math.min(8, fest.night || 1));
      for (let j = 0; j < lit && j < LIGHTS.lanterns; j++) {
        const x = 1.6 + j * 2.25; const c = j % 2 ? [0.9, 0.96, 1] : [0.5, 0.74, 1];
        festLights.push({ i: A_LANT + j * 2, cell: CELL.glow, x, y: LIGHTS.lanternY, z: LIGHTS.z - 0.1, s: 5.6, c, ph: j * 2.1, a: 0.85 });
        festLights.push({ i: A_LANT + j * 2 + 1, cell: CELL.spark, x, y: LIGHTS.lanternY, z: LIGHTS.z - 0.1, s: 1.5, c: [1, 1, 1], ph: j * 2.1 + 1 });
      }
    }
    if (fest.christmas) {
      const tree = treeSpot();
      if (tree) {
        festLights.push({ i: A_STAR, cell: CELL.star, x: tree.x, y: tree.y, z: tree.z, s: 6.2, c: [1, 0.95, 0.75], ph: 0.4, star: true });
        festLights.push({ i: A_STAR + 1, cell: CELL.glow, x: tree.x, y: tree.y, z: tree.z, s: 11, c: [1, 0.85, 0.4], ph: 0.4, a: 0.55 });
      }
    }
  }
  /** @param {number} tm @param {number} ni */
  const drawFest = (tm, ni) => {
    const lvl = reducedMotion ? 0.8 : 0.58 + 0.42 * ni; // (reduced motion: one steady level, the same at every hour)
    for (const L of festLights) {
      const tw = reducedMotion ? 1 : 0.86 + 0.14 * Math.sin(tm * 1.3 + L.ph);
      const a = Math.min(1, (L.a ?? 0.95) * lvl * tw);
      put(L.i, L.cell, L.x, L.y, L.z, L.s * (L.star ? 0.9 + 0.2 * lvl : 1) * (L.cell === CELL.glow ? 0.75 + 0.5 * lvl : 1), L.c[0], L.c[1], L.c[2], a);
    }
  };

  // ---- the voice and the moves
  /** @param {{ x: number, y: number, z: number }} cat @param {number} [big] */
  const ring = (cat, big = 1) => { // a soft ring of bubbles leaving her, spreading and climbing a little
    const y = cat.y + 0.55;
    const per = N_RING >> 1; // two rings, the second a beat behind the first
    for (let b = 0; b < N_RING; b++) {
      const r2 = b >= per; const k = b % per; const a = (k / per) * TAU + H(counter, 1) * 0.4 + (r2 ? 0.26 : 0); const sp = (2.3 + 0.3 * H(counter + b, 2)) * big * (r2 ? 0.8 : 1); const i = A_RING + (nRing++ % N_RING);
      emit(i, 1, cat.x + Math.cos(a) * 0.3, y, cat.z + Math.sin(a) * 0.3, Math.cos(a) * sp, 0.3 + 0.15 * H(counter + b, 3), Math.sin(a) * sp, VOICE.life, 0.28 + 0.12 * H(counter + b, 4), r2 ? 0.28 : 0);
    }
    counter++;
  };
  /** @param {{ x: number, y: number, z: number }} cat */
  const splash = (cat) => { // a crown of droplets and a column of bubbles
    const g = P.reefY(cat.x, cat.z);
    for (let b = 0; b < N_CROWN; b++) { const a = (b / N_CROWN) * TAU + H(counter, 5); emit(A_CROWN + (nCrown++ % N_CROWN), 1, cat.x + Math.cos(a) * 0.25, g + 0.3, cat.z + Math.sin(a) * 0.25, Math.cos(a) * 1.15, 1.25, Math.sin(a) * 1.15, 1.3, 0.2 + 0.08 * H(counter + b, 6)); }
    for (let b = 0; b < N_COL; b++) emit(A_COL + (nCol++ % N_COL), 1, cat.x + (H(counter + b, 7) - 0.5) * 0.3, g + 0.2, cat.z + (H(counter + b, 8) - 0.5) * 0.3, 0, 0.9 + 0.5 * H(counter + b, 9), 0, 2.2, 0.2 + 0.1 * H(counter + b, 10), b * 0.12);
    counter++;
  };
  /** @param {{ x: number, y: number, z: number }} cat */
  const meow = (cat) => {
    st.meows++;
    const loud = Math.max(0, 1 - Math.hypot(cat.x - VOICE.hum.x, cat.z - VOICE.hum.z) / VOICE.hum.hear);
    if (humNote(audio, loud * loud * 0.7 + (loud > 0 ? 0.3 * loud : 0))) st.hums++;
    if (reducedMotion) return;
    ring(cat);
    st.startled += (beauty?.startle?.(cat.x, cat.y + 0.5, cat.z, VOICE.spread) ?? 0) + (critters?.fish?.startle?.(cat.x, cat.y + 0.5, cat.z, VOICE.spread) ?? 0) + (critters?.crabs?.startle?.(cat.x, cat.z, 6) ?? 0);
    const ns = nightlife?.state; if (ns && Math.hypot(cat.x - ns.x, cat.z - ns.z) < VOICE.reachTurtle) nightlife.hear?.();
  };
  /** @param {{ x: number, y: number, z: number }} cat */
  const land = (cat) => { st.lands++; react?.pounceAt?.(cat.x, cat.y, cat.z); };
  let pendMeow = false; let pendLand = false; let cool = 0; let jumpCool = 0;
  const offs = [bus.on('tip:did', (/** @type {{ id?: string } | null} */ e) => { if (e && e.id === 'call') pendMeow = true; }), bus.on('pounce:land', () => { pendLand = true; })];

  let rainClock = 0; let clock = 0; let ni = 0; const last = { x: 0, y: 0, z: 0, ok: false };
  const api = {
    points: pts, counts: { points: N, bulbs: festLights.filter((l) => l.cell === CELL.spark && l.i < A_LANT).length, lights: festLights.length },
    uniforms: uni, fest,
    get weather() { return wkind; },
    get levels() { return { ...lv }; },
    get state() { return { ...st, kind: wkind, fest: fest?.kind ?? null, rain: lv.rain, storm: lv.storm, clear: lv.clear }; },
    /** @param {string} k */
    setWeather(k) { if (['calm', 'rain', 'storm'].includes(k)) wkind = k; },
    meow, jump: splash, land, sea,
    /** @param {number} dt @param {{ x: number, y: number, z: number } | null | undefined} cat @param {THREE.Camera | null} [camera] @param {number | null} [level] */
    update(dt, cat, camera = null, level = null) {
      dt = Math.max(0, Math.min(dt, 0.5)) || 0; clock += dt; const tm = reducedMotion ? 0 : clock;
      ni = level ?? nightlife?.level ?? 0;
      if (!fixedWx && !reducedMotion) { recheck += dt; if (recheck > WEATHER.every) { recheck = 0; wkind = weatherOf(new Date()); } }
      // ---- her voice and her moves (none under reduced motion except the Sealab's hum, which is only sound)
      cool = Math.max(0, cool - dt); jumpCool = Math.max(0, jumpCool - dt);
      if (cat) {
        if (pendMeow && cool <= 0) { cool = VOICE.gap; meow(cat); }
        if (pendLand) land(cat);
        if (!reducedMotion && last.ok && dt > 1e-4 && jumpCool <= 0) {
          const g = P.reefY(last.x, last.z); const vy = (cat.y - last.y) / dt;
          if (vy > 2.2 && last.y - g < 0.9) { jumpCool = 1.2; st.jumps++; splash(cat); }
        }
        last.x = cat.x; last.y = cat.y; last.z = cat.z; last.ok = true;
      }
      pendMeow = false; pendLand = false;
      // ---- the weather above: levels ease toward the kind (reduced motion keeps all at zero)
      if (!reducedMotion) {
        const e = Math.min(1, dt * WEATHER.ease * 4);
        lv.rain += ((wkind === 'rain' ? 1 : wkind === 'storm' ? 0.7 : 0) - lv.rain) * e; lv.storm += ((wkind === 'storm' ? 1 : 0) - lv.storm) * e; lv.clear += ((wkind === 'calm' ? 1 : 0) - lv.clear) * e;
        const wet = Math.max(lv.rain, lv.storm);
        const flick = 1 + lv.storm * 0.08 * (Math.sin(tm * 1.9) + Math.sin(tm * 3.1 + 1.3) + Math.sin(tm * 0.8 + 0.4)) / 3; // (slow and shallow: a few per cent)
        if (sun) sun.intensity *= (1 + 0.1 * lv.clear * (1 - ni)) * (1 - 0.3 * lv.rain - 0.42 * lv.storm) * flick;
        for (const l of hemis) l.intensity *= (1 + 0.08 * lv.clear * (1 - ni)) * (1 - 0.2 * lv.rain - 0.36 * lv.storm) * flick; // (the water itself greys and dims in a shower, more in a storm)
        if (fog) fog.color.multiplyScalar(1 - 0.18 * lv.rain - 0.32 * lv.storm).lerp(grey, 0.3 * wet);
        scene.backgroundIntensity *= 1 - 0.2 * lv.rain - 0.36 * lv.storm;
        if (fill) fill.intensity *= (1 - 0.15 * wet) * (2 - flick);
        for (const m of shafts) m.material.opacity = Math.min(0.5, m.material.opacity * (1 + 0.9 * lv.clear * (1 - 0.5 * ni)) * (1 - 0.45 * lv.rain - 0.35 * lv.storm) * flick);
        if (sand) sand.multiplyScalar(1 - 0.3 * lv.rain - 0.5 * lv.storm).lerp(grey, 0.12 * lv.rain + 0.3 * lv.storm); // (pass 7: the weather reads on the sand she plays on)
        if (ceilBase) { ceilBase.multiplyScalar(1 - 0.16 * lv.rain - 0.3 * lv.storm).lerp(grey, 0.4 * lv.storm); }
        uni.uRain.value = lv.rain; uni.uStorm.value = lv.storm; uni.uClear.value = lv.clear * (1 - ni); uni.uW.value = tm;
        // rain drops sinking from the surface round her
        if (cat && wet > 0.05) {
          const every = 0.2 / wet / (lite ? 0.55 : 1); rainClock += dt;
          while (rainClock > every) { rainClock -= every; const i = A_RAIN + (nRain++ % N_RAIN); st.drops++; const a = H(nRain, 11) * TAU; const r = 1 + 6 * Math.sqrt(H(nRain, 12)); emit(i, 1, cat.x + Math.cos(a) * r, cat.y + 1.2 + 4.3 * H(nRain, 15), cat.z + Math.sin(a) * r, 0, -1.1 - 0.5 * H(nRain, 13), 0, 2.4, 0.26 + 0.12 * H(nRain, 14)); }
        }
      }
      // ---- draw the pooled things
      let live = 0;
      for (let i = 0; i < A_BULB; i++) {
        if (age[i] > life[i]) { if (pc.getW(i) !== 0) off(i); continue; }
        age[i] += dt; if (age[i] < 0) { off(i); continue; } live++;
        const u = age[i] / life[i]; const x = pp.getX(i) + vel[i * 3] * dt; let y = pp.getY(i) + vel[i * 3 + 1] * dt; const z = pp.getZ(i) + vel[i * 3 + 2] * dt;
        const rainy = i >= A_RAIN;
        const drag = Math.max(0, 1 - (rainy ? 0.6 : 1.3) * dt); vel[i * 3] *= drag; vel[i * 3 + 2] *= drag; if (!rainy) vel[i * 3 + 1] = vel[i * 3 + 1] * drag + (i >= A_COL ? 0 : 0.25 * dt);
        const f = Math.sin(Math.PI * Math.min(1, u * 1.15)); const wob = Math.sin(age[i] * 5 + i) * 0.04;
        y = Math.max(y, P.reefY(x, z) + 0.05);
        put(i, CELL.bubble, x + wob, y, z - wob, size[i] * (0.8 + 0.5 * u) * 4.2, 0.8, 0.95, 1, 0.8 * f);
      }
      let any = live > 0;
      if (festLights.length) { drawFest(tm, ni); any = true; }
      if (sea.update(dt, cat, camera, ni, A_SEA, put, off)) any = true; // pass 7: the sea-star constellation and the ring of glass fish
      pts.visible = any;
      for (const at of [pp, pc, ps, pk]) at.needsUpdate = true;
    },
    dispose() {
      for (const o of offs) o?.();
      sea.dispose(); scene.remove(pts); pts.geometry.dispose(); pts.material.dispose(); sheet?.dispose();
      unhook?.();
    },
  };
  return api;
}
