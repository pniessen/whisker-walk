// SNOWVILLE, BEAUTY PASS 15: THE SOUND OF THE TOWN AND TINY STORIES. NET ZERO triangles, meshes and casters: no new object. Every picture below is one more slot of pass 12's pooled Points ("snowville:night"; the
// atlas gains a snow-ball and a paw cell), so this file is only the plan, the per-frame numbers and the sound. Part of the lazy story stage; nothing here runs at start-up.
//   (a) SOUND BEDS THAT FOLLOW WHERE SHE STANDS, cross-faded slowly and held under ONE cap (snowvillecoherence.js capBeds, plus the chime voice cap of snowvillesound.js for the short sounds): a crackling hearth by the
//       cottages and the village hearth (a soft hush and now and then a tick), wind in the pines along the east and west edges, the notice board's sign creaking a little more when the wind is up, the frozen pond's
//       occasional long singing creak, skates whooshing as the dusk skaters sweep past her, far sleigh bells from the sled hill, a chickadee's two notes near the feeder by day.
//   (b) TINY STORIES IN THE DETAILS: a half-built snow fort whose flag gains a detail on each of her first four visits in a walk (bounded, the snowman's way); a bird feeder on the west cottage where four chickadees
//       queue on the eave and take their turn; a child's mitten left on the notice board's edge with a little drift of snow that grows over a minute; the tracks of a fox that cross the lane and end at a burrow in the
//       bank (its two eyes shine there on dark evenings).
//   (c) A CALM SURPRISE: on a RARE clear night (the date's own draw, about one night in five, one in two on festival nights) the pond's ice glows with soft blue skate-light, two ghost skaters' trails gliding the loop;
//       once a walk, after the light has been up a while, a shooting star crosses the sky with one soft chime.
// Reduced motion = still (the fort, feeder, mitten and tracks stand as they are, the pond glow is lit and still, no star, no queue, no growth, no discrete sound). Lite = fewer slots. Draws no random number and reads no
// clock (the date comes in as `now`, the hour from the weather, time as `t`). Everything is pooled: nothing grows. Colours are darker and bluer than they look (the layer blends normally over bright snow).
import * as P from './snowvilleplan.js';
import { iceChime, sleighBells, takeVoice, soundCtx, noiseBuffer } from './snowvillesound.js';
import { capBeds, BED_CAP } from './snowvillecoherence.js';

/** @param {number} n */
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** @param {number} u */
const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const TAU = Math.PI * 2;
export const DOT = 0; export const STAR = 3; export const BAR = 4; export const POOL = 5; export const BALL = 7; export const PAW = 8; // (the night atlas's cells; 0 to 6 are pass 12 and 14's)
export const TALES = Object.freeze({
  scale: Object.freeze({ high: 1, low: 0.7, lite: 0.4 }),
  fort: Object.freeze({ x: 10.5, z: 29.5, toX: 1, toZ: 22, near: 4.5, far: 10, maxVisits: 4 }),
  mitten: Object.freeze({ near: 16, secs: 60 }), feeder: Object.freeze({ cottage: 'west2', turn: 4, hear: 13 }),
  fox: Object.freeze({ ax: -7.5, az: 25.2, via: Object.freeze([Object.freeze([3.9, 24.2])]), bx: 9.2, bz: 21, stride: 0.55 }),
  rare: Object.freeze({ plain: 0.2, rich: 0.5, starFrom: 14, starSecs: 2.2, starLast: 400 }),
  beds: Object.freeze({ hearthAt: Object.freeze([[P.HEARTH.x, P.HEARTH.z, 9], [-16.5, 8.5, 10]]), pines: 22, sign: Object.freeze([P.BOARD.x, P.BOARD.z, 9]), pond: Object.freeze([P.POND.x, P.POND.z, 15]), hill: Object.freeze([P.HILL.x, P.HILL.z, 24]) }),
});
const WH = [0.88, 0.92, 1]; const SHADE = [0.36, 0.48, 0.82]; const WOODC = [0.3, 0.18, 0.09]; const REDF = [0.78, 0.1, 0.14]; const GOLDF = [1, 0.82, 0.3]; const COALC = [0.03, 0.03, 0.05]; const SLEDC = [0.7, 0.14, 0.12]; const PINKC = [1, 0.62, 0.7];
const MITT = [0.45, 0.0, 0.03]; const CUFF = [0.95, 0.92, 0.84]; const FOXP = [0.28, 0.38, 0.7]; const DEN = [0.05, 0.06, 0.12]; const EYE = [1, 0.74, 0.28]; const BIRDB = [0.4, 0.45, 0.56]; const CHEEK = [1, 1, 1]; const ROOFR = [0.55, 0.06, 0.06]; const FEEDW = [0.78, 0.58, 0.3]; const SEED = [0.86, 0.66, 0.2];
const SKL = [0.2, 0.52, 1]; const SKS = [0.45, 0.78, 1]; const STARC = [0.92, 0.95, 1];

// ---- pure helpers ----------------------------------------------------------------------------------------------------------------------------------------
/** Is this a RARE clear night? The date's own draw (the same for every hour and every motion setting: only the hour and the sky decide whether it is seen). Pure. */
/** @param {Date} now @param {boolean} [rich] */
export function rareNight(now, rich = false) {
  const key = now.getFullYear() * 400 + now.getMonth() * 31 + now.getDate();
  return hash(key + 19) < (rich ? TALES.rare.rich : TALES.rare.plain);
}
/** The fort's pieces in the order they are drawn: [stage (the visit that adds it), cell, size m, right, up, forward, rgb, flag (sways)]. Stage 0 stands from the first sight. */
export const FORT_PIECES = Object.freeze((() => {
  /** @type {import('../types/snowvilletales').FortPiece[]} */ const o = []; const arc = (/** @type {number} */ l) => 0.55 + 0.5 * (l / 1.5) ** 2;
  o.push([0, DOT, 3.6, 0, 0.05, 0.3, SHADE, false]);
  for (let i = 0; i < 6; i++) { const l = -1.5 + 0.6 * i; o.push([0, BALL, 0.85, l, 0.34, arc(l), WH, false]); }
  for (let i = 0; i < 5; i++) { const l = -1.2 + 0.6 * i; o.push([0, BALL, 0.7, l, 0.88, arc(l) - 0.05, WH, false]); }
  o.push([0, BAR, 2.7, 0.2, 1.4, -0.15, WOODC, false], [0, BAR, 2.7, 0.2, 1.4, -0.15, WOODC, false], [0, DOT, 0.7, 0.55, 2.3, -0.15, REDF, true], [0, DOT, 0.42, 0.95, 2.26, -0.15, REDF, true]);
  for (const [r, f, s] of [[1.9, 0.9, 0.26], [2.15, 1.0, 0.22], [2.0, 1.25, 0.24], [2.3, 1.2, 0.2], [2.12, 1.1, 0.2]]) o.push([1, BALL, s, r, 0.13, f, WH, false]);
  o.push([2, DOT, 0.3, 0.5, 2.34, -0.12, WH, true], [2, DOT, 0.26, 0.74, 2.26, -0.12, [0.15, 0.3, 0.85], true], [2, STAR, 0.5, 0.55, 2.3, -0.1, GOLDF, true]);
  o.push([3, DOT, 0.44, -2.0, 0.3, 0.55, SLEDC, false], [3, DOT, 0.3, -2.0, 0.14, 0.55, [0.25, 0.2, 0.2], false], [3, DOT, 0.14, -1.8, 0.42, 0.78, [0.8, 0.7, 0.4], false]);
  o.push([4, BALL, 0.34, 0, 1.3, 0.5, WH, false], [4, BALL, 0.2, 0, 1.55, 0.58, WH, false], [4, DOT, 0.08, -0.07, 1.74, 0.56, PINKC, false], [4, DOT, 0.08, 0.07, 1.74, 0.56, PINKC, false], [4, DOT, 0.05, 0, 1.58, 0.68, COALC, false]);
  return o.map((r) => Object.freeze(r));
})());
/** The bird at queue place q (0 = on the feeder, 1 .. 3 waiting on the eave) when turn number `n` is `u` (0 .. 1) of the way through its change: { q (float), arc }. A bird at place 0 flits off and goes to the back. Pure. */
/** @param {number} j @param {number} n @param {number} u @param {number} [birds] */
export function queueAt(j, n, u, birds = 4) {
  const q0 = (((j - n) % birds) + birds) % birds; const q1 = (((j - n - 1) % birds) + birds) % birds; const k = sm(u / 0.5);
  if (q0 === 0) return { q: k < 1 ? 0 : birds - 1, from: 0, to: birds - 1, k, arc: Math.sin(Math.PI * k) }; // (the eater leaves and takes the back place)
  return { q: q0 + (q1 - q0) * k, from: q0, to: q1, k, arc: 0.4 * Math.sin(Math.PI * k) };
}
/** How tall the mitten's drift of snow is, 0 .. 1, `u` seconds after she first came near (a minute to full); reduced motion shows a settled drift. Pure. */
/** @param {number} u @param {boolean} [motion] */
export const driftAt = (u, motion = true) => (motion ? sm(u / TALES.mitten.secs) : 0.7);
/** The pond's skate-light 0 .. 1: a rare night and the real dark; eases in over a few seconds of the walk. Pure. */
/** @param {number} night @param {boolean} rare @param {unknown} kind @param {number} u @param {boolean} [motion] */
export const skateLightAt = (night, rare, kind, u, motion = true) => (rare && night > 0.85 && !kind ? (motion ? sm(u / 6) : 1) : 0);
/** The shooting star at `u` seconds after it begins: { head 0 .. 1 along the path, a (0 .. 1 seen) }. Pure. */
/** @param {number} u */
export function starAt(u) { const D = TALES.rare.starSecs; if (u < 0 || u > D + 0.6) return { head: 0, a: 0 }; return { head: Math.min(1, u / D), a: sm(u / 0.2) * sm((D + 0.6 - u) / 0.6) }; }
/** Where each bed lives, as weights 0 .. 1 at (x, z). Pure. */
/** @param {number} d @param {number} r */
const near = (d, r) => sm(1 - d / r);
/** @param {number} x @param {number} z @param {import('../types/snowvilletales').BedWeights} [out] */
export function bedWeights(x, z, out = /** @type {import('../types/snowvilletales').BedWeights} */ ({})) {
  const B = TALES.beds; out.hearth = Math.max(...B.hearthAt.map(([bx, bz, r]) => near(Math.hypot(x - bx, z - bz), r)));
  out.pines = sm((Math.abs(x) - B.pines) / 12); out.sign = near(Math.hypot(x - B.sign[0], z - B.sign[1]), B.sign[2]); out.pond = near(Math.hypot(x - B.pond[0], z - B.pond[1]), B.pond[2]); out.hill = near(Math.hypot(x - B.hill[0], z - B.hill[1]), B.hill[2]);
  return out;
}

// ---- sounds (all optional: nothing without a real, unmuted audio object; every short one takes a chime voice under the cap) ---------------------------------------------------------------
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {AudioContext} ac */
const outOf = (audio, ac) => audio?.getMaster?.() ?? ac.destination;
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {number} k @param {number} gain */
function tick(audio, k, gain) { // a little tick of the hearth: a short click of high noise
  const ac = soundCtx(audio); if (!ac) return false;
  const now = ac.currentTime; const src = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain();
  src.buffer = noiseBuffer(ac); f.type = 'highpass'; f.frequency.value = 1900 + 900 * hash(k + 3); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.014 * gain + 0.0001, now + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  src.connect(f); f.connect(g); g.connect(outOf(audio, ac)); src.start(now); src.stop(now + 0.08); return true;
}
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {number} [k] @param {number} [gain] */
export function signCreak(audio, k = 0, gain = 1) { // a long low creak of a swinging sign (a slow saw through a low pass, with a small shake)
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 1.3)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const f = ac.createBiquadFilter(); const g = ac.createGain(); const l = ac.createOscillator(); const lg = ac.createGain();
  o.type = 'sawtooth'; l.type = 'sine'; l.frequency.value = 21; lg.gain.value = 7; f.type = 'lowpass'; f.frequency.value = 520; const f0 = 120 * (1 + 0.12 * hash(k + 5));
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, now + 0.8); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.009 * gain + 0.0001, now + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
  l.connect(lg); lg.connect(o.frequency); o.connect(f); f.connect(g); g.connect(outOf(audio, ac)); o.start(now); l.start(now); o.stop(now + 1.1); l.stop(now + 1.1); return true;
}
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {number} [k] @param {number} [gain] */
export function iceSing(audio, k = 0, gain = 1) { // the pond's long singing creak: a glassy sine that falls fast then slowly
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 1.2)) return false;
  const now = ac.currentTime; const out = outOf(audio, ac); const f0 = 1100 * (1 + 0.1 * hash(k + 8));
  for (const [m, v, len] of [[1, 1, 1.0], [2.01, 0.25, 0.6]]) { const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0 * m, now); o.frequency.exponentialRampToValueAtTime(f0 * m * 0.34, now + 0.6); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.006 * v * gain + 0.0001, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + len); o.connect(g); g.connect(out); o.start(now); o.stop(now + len + 0.1); }
  return true;
}
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {number} [k] @param {number} [gain] */
export function skateWhoosh(audio, k = 0, gain = 1) { // skates sweeping past: a band of noise that rises and falls
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 1.0)) return false;
  const now = ac.currentTime; const src = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain();
  src.buffer = noiseBuffer(ac); src.loop = true; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(700, now); f.frequency.linearRampToValueAtTime(1500 + 200 * hash(k + 9), now + 0.35); f.frequency.linearRampToValueAtTime(800, now + 0.9);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.02 * gain + 0.0001, now + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
  src.connect(f); f.connect(g); g.connect(outOf(audio, ac)); src.start(now); src.stop(now + 1); return true;
}
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {number} [k] @param {number} [gain] */
export function chickadee(audio, k = 0, gain = 1) { // two thin falling notes, "fee-bee"
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.8)) return false;
  const now = ac.currentTime; const out = outOf(audio, ac); const f0 = 3300 * (1 + 0.05 * hash(k + 4));
  for (const [at, f, len] of [[0, f0, 0.16], [0.22, f0 * 0.88, 0.24]]) { const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(f * 0.93, now + at + len); g.gain.setValueAtTime(0.0001, now + at); g.gain.exponentialRampToValueAtTime(0.0045 * gain + 0.0001, now + at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + at + len); o.connect(g); g.connect(out); o.start(now + at); o.stop(now + at + len + 0.05); }
  return true;
}
/** @param {import('../types/snowvilletales').AudioLike | null} audio @param {number} [k] @param {number} [gain] */
export function wishChime(audio, k = 0, gain = 1) { // the shooting star's chime: four soft rising notes
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 2.4)) return false;
  const now = ac.currentTime; const out = outOf(audio, ac);
  [1568, 1976, 2349, 3136].forEach((f, i) => { for (const [m, v] of [[1, 1], [2.01, 0.15]]) { const o = ac.createOscillator(); const g = ac.createGain(); const at = now + i * 0.15; o.type = 'sine'; o.frequency.value = f * m * (1 + 0.01 * hash(k + i)); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.006 * v * gain + 0.0001, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.6); o.connect(g); g.connect(out); o.start(at); o.stop(at + 1.7); } });
  return true;
}
/** The two steady beds (the hearth's hush and the wind in the pines): looped noise through a filter and a gain, whose levels follow where she stands, eased slowly (never a switch) and held under capBeds. */
/** @param {import('../types/snowvilletales').AudioLike | null} audio */
function createBeds(audio) {
  const st = { hearth: /** @type {{ src: AudioBufferSourceNode, f: BiquadFilterNode, g: GainNode } | null} */ (null), pines: /** @type {{ src: AudioBufferSourceNode, f: BiquadFilterNode, g: GainNode } | null} */ (null), asks: [0, 0], made: false, level: [0, 0] };
  /** @param {AudioContext} ac @param {BiquadFilterType} type @param {number} freq @param {number} q */
  const make = (ac, type, freq, q) => { const src = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain(); src.buffer = noiseBuffer(ac); src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0.0001; src.connect(f); f.connect(g); g.connect(outOf(audio, ac)); src.start(); return { src, f, g }; };
  return {
    state: st,
    /** @param {number} t @param {import('../types/snowvilletales').BedWeights} w @param {number} gust @param {boolean} motion */
    update(t, w, gust, motion) {
      const ac = soundCtx(audio);
      if (ac && !st.made) { st.made = true; try { st.hearth = make(ac, 'bandpass', 950, 0.6); st.pines = make(ac, 'bandpass', 760, 1.1); } catch { st.hearth = st.pines = null; } } // (a partial audio object: no beds, nothing else changes)
      st.asks[0] = 0.011 * w.hearth; st.asks[1] = 0.012 * w.pines * (0.6 + 0.8 * gust); const a = capBeds(st.asks, BED_CAP, st.level);
      if (!st.hearth || !st.pines) return a;
      const now = ac?.currentTime ?? 0; const on = ac ? 1 : 0;
      st.hearth.g.gain.setTargetAtTime?.(0.0001 + on * a[0] * (motion ? 0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1) : 1), now, 1.8);
      st.pines.g.gain.setTargetAtTime?.(0.0001 + on * a[1], now, 2.4); st.pines.f.frequency.setTargetAtTime?.(720 + (motion ? 120 * Math.sin(t * 0.21) : 0) + 200 * gust, now, 1.5);
      return a;
    },
    hush() { const ac = soundCtx(audio); for (const b of [st.hearth, st.pines]) b?.g.gain.setTargetAtTime?.(0.0001, ac?.currentTime ?? 0, 0.5); },
    dispose() { for (const b of [st.hearth, st.pines]) { try { b?.src.stop(); } catch (e) { /* already stopped */ } try { b?.g.disconnect?.(); } catch (e) { /* gone */ } } st.hearth = st.pines = null; st.made = false; },
  };
}

// ---- the places ------------------------------------------------------------------------------------------------------------------------------------------
/** @param {number} x @param {number} z @param {number} toX @param {number} toZ */
const frame = (x, z, toX, toZ) => { const l = Math.hypot(toX - x, toZ - z) || 1; const fx = (toX - x) / l; const fz = (toZ - z) / l; return { fx, fz, rx: fz, rz: -fx }; };
const FR = frame(TALES.fort.x, TALES.fort.z, TALES.fort.toX, TALES.fort.toZ);
const BOARD_LOCAL = Object.freeze({ x: 1.19, y: 1.12, z: 0.1 }); // the mitten hangs from the board's right edge (the board stands at P.BOARD; its frame: x across, y up, z out)
const mittenAt = () => { const B = P.BOARD; const co = Math.cos(B.yaw); const si = Math.sin(B.yaw); const L = BOARD_LOCAL; return { x: B.x + L.x * co + L.z * si, z: B.z - L.x * si + L.z * co, y: P.snowY(B.x, B.z) + L.y }; };
export const MITTEN_AT = mittenAt();
const feederCot = () => /** @type {(typeof P.COTTAGES)[number]} */ (P.COTTAGES.find((c) => c.id === TALES.feeder.cottage));
/** @param {(typeof P.COTTAGES)[number]} c @param {number} lx @param {number} ly @param {number} lz */
const cotWorld = (c, lx, ly, lz) => { const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); return { x: c.x + lx * co + lz * s, y: P.snowY(c.x, c.z) - 0.08 + ly, z: c.z - lx * s + lz * co }; };
/** The fox's tracks: the prints in order (from the lane's west edge to the burrow), and the burrow's place and facing. Pure data. */
export function foxTrack(step = TALES.fox.stride) {
  const F = TALES.fox; const way = [[F.ax, F.az], ...F.via, [F.bx, F.bz]]; const seg = []; let total = 0;
  for (let i = 1; i < way.length; i++) { const l = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); seg.push(l); total += l; }
  const n = Math.floor(total / step); const prints = [];
  for (let i = 0; i < n; i++) {
    let d = i * step; let k = 0; while (k < seg.length - 1 && d > seg[k]) { d -= seg[k]; k++; }
    const a = way[k]; const b = way[k + 1]; const dx = (b[0] - a[0]) / seg[k]; const dz = (b[1] - a[1]) / seg[k]; const side = i % 2 ? 1 : -1; const off = 0.1 * side;
    prints.push({ x: a[0] + dx * d - dz * off, z: a[1] + dz * d + dx * off, u: i / (n - 1) });
  }
  const la = way[way.length - 2]; const lb = way[way.length - 1]; const ll = Math.hypot(lb[0] - la[0], lb[1] - la[1]); const dx = (lb[0] - la[0]) / ll; const dz = (lb[1] - la[1]) / ll;
  return { prints, burrow: { x: lb[0] + dx * 0.5, z: lb[1] + dz * 0.5, dx, dz }, dx, dz };
}
export const FOX = foxTrack();

/** The tales of one walk. `put(i, cell, x, y, z, rgb, a, size)` writes one slot of the night Points (counted from this plan's own start). */
/** @param {string} [rung] */
export function talesCount(rung = 'high') { return createTales({ put: () => {}, rung, dry: true }).count; }
/** @param {{ put: import('../types/snowvilletales').PutSlot, audio?: import('../types/snowvilletales').AudioLike | null, rung?: string, motion?: boolean, now?: Date | null, rich?: boolean, dry?: boolean }} opts */
export function createTales({ put, audio = null, rung = 'high', motion = true, now = null, rich = false, dry = false }) {
  const K = TALES.scale[/** @type {keyof typeof TALES.scale} */ (rung)]; const date = now ?? new Date(); const fortN = FORT_PIECES.length; const nBirds = K < 0.5 ? 2 : 4; const full = FOX.prints.length; const nPrints = K < 0.5 ? Math.ceil(full / 2) : full;
  /** @type {import('../types/snowvilletales').Offsets} */ const o = {}; let N = 0; const take = (/** @type {string} */ k, /** @type {number} */ c) => { o[k] = N; N += c; };
  take('fort', fortN); take('spark', 4); take('feeder', 4); take('birds', nBirds * 3); take('mitten', 6); take('fox', nPrints); take('burrow', 6); take('pool', 6); take('trail', K < 0.5 ? 8 : 14); take('star', 8);
  const st = { count: N, rare: rareNight(date, rich), visits: 0, armed: true, born: new Float32Array(fortN).fill(-1), sparkT: new Float32Array(4).fill(-9), sparkI: 0, mitten0: -1, drift: 0, light: 0, light0: -1, starAt: -1, stars: 0, nextTick: 2, ticks: 0, nextSign: 6, signs: 0, nextIce: 14, ices: 0, nextFar: 40, fars: 0, nextBird: 8, birds: 0, whooshes: 0, nextWhoosh: 0, wasD: [99, 99], wasD2: [99, 99], chimes: 0, shown: { birds: 0 }, w: /** @type {import('../types/snowvilletales').BedWeights} */ ({}), bedLevel: [0, 0], stage: 0 };
  FORT_PIECES.forEach((r, i) => { if (r[0] === 0) st.born[i] = -99; });
  if (dry) return { count: N, offsets: o, state: st };
  const beds = createBeds(audio); const fort = TALES.fort; const fy = P.snowY(fort.x, fort.z); const cot = feederCot(); const burrowY = P.snowY(FOX.burrow.x, FOX.burrow.z); const sparkAt = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const tmp = [0, 0, 0]; const rcol = (/** @type {number[]} */ out, /** @type {number[]} */ a, /** @type {number} */ g) => { out[0] = a[0] * g; out[1] = a[1] * g; out[2] = a[2] * Math.min(1, g * 1.06); return out; };
  const feedY = cot.h - 0.62; const feedX = cot.w / 2 - 0.35; const feedZ = cot.d / 2 + 0.5; const eaveY = cot.h + 0.34; const eaveZ = cot.d / 2 + 0.42; // (the birds sit on top of the roof's snow lip, in front of the white roof, never hidden under the overhang)
  /** @param {number} q */
  const birdSpot = (q) => cotWorld(cot, feedX - 0.3 - 0.56 * (q - 1), eaveY, eaveZ);

  /** @param {{ t: number, cat?: { x: number, z: number } | null, h: number, eve: number, night: number, fwd?: { x: number, z: number } | null, busy?: boolean, kind?: string | null, gust?: number, skaters?: { x: number, z: number }[] | null, skOn?: number }} frameIn */
  function step({ t, cat, h, eve, night, fwd = /** @type {{ x: number, z: number } | null} */ (null), busy = false, kind = /** @type {string | null} */ (null), gust = 0, skaters = /** @type {{ x: number, z: number }[] | null} */ (null), skOn = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const day = 1 - night; const tone = 1 - 0.28 * night; const w = bedWeights(cx, cz, st.w);
    // ---- the fort: a visit (she walks up to it) adds the next detail to the flag and its yard, up to the fourth
    const dF = Math.hypot(cx - fort.x, cz - fort.z);
    if (dF < fort.near && st.armed) {
      st.armed = false;
      if (st.visits < fort.maxVisits) {
        st.visits++; st.stage = st.visits; let first = true;
        FORT_PIECES.forEach((r, i) => { if (r[0] === st.visits) { st.born[i] = t; if (first && motion) { first = false; st.sparkT[st.sparkI] = t; const a = sparkAt[st.sparkI]; a[0] = fort.x + FR.rx * r[3] + FR.fx * r[5]; a[1] = fy + r[4]; a[2] = fort.z + FR.rz * r[3] + FR.fz * r[5]; st.sparkI = (st.sparkI + 1) % 4; } } });
        try { iceChime(audio, 40 + st.visits, 0.8); } catch { /* optional */ }
      }
    } else if (dF > fort.far) st.armed = true;
    for (let i = 0; i < fortN; i++) {
      const r = FORT_PIECES[i]; const b = st.born[i]; const a = b === -99 ? 1 : b < 0 ? 0 : (motion ? Math.min(1, (t - b) / 1.2) : 1); const sway = r[7] && motion ? 0.08 * Math.sin(T * 2.6 + r[3] * 3) : 0;
      const g = r[1] === BALL ? tone : 1; const c = rcol(tmp, r[6], g);
      put(o.fort + i, r[1], fort.x + FR.rx * r[3] + FR.fx * (r[5] + sway), fy + r[4] + (r[7] ? 0.03 * Math.sin(T * 3.3 + r[3]) * (motion ? 1 : 0) : 0), fort.z + FR.rz * r[3] + FR.fz * (r[5] + sway), c, r[1] === DOT && r[2] > 3 ? a * 0.42 : a, r[2]);
    }
    for (let j = 0; j < 4; j++) { const u = t - st.sparkT[j]; const a = u >= 0 && u < 1.1 && motion ? Math.sin((u / 1.1) * Math.PI) : 0; const v = a > 0 ? u : 0; const p = sparkAt[j]; put(o.spark + j, STAR, p[0] + 0.1 * Math.sin(j * 2 + v * 3), p[1] + 0.15 + 0.4 * v, p[2] + 0.1 * Math.cos(j * 2 + v * 3), SKS, a * 0.9, 0.28); }
    // ---- the feeder on the west cottage and the chickadees that queue (by day; they sleep at night)
    { const fp = cotWorld(cot, feedX, feedY, feedZ); const hang = cotWorld(cot, feedX, cot.h - 0.08, feedZ);
      put(o.feeder, BAR, hang.x, (hang.y + fp.y) / 2 + 0.3, hang.z, WOODC, 0.9, 0.75); put(o.feeder + 1, DOT, fp.x, fp.y + 0.39, fp.z, ROOFR, 1, 0.9); put(o.feeder + 2, DOT, fp.x, fp.y, fp.z, FEEDW, 1, 0.69); put(o.feeder + 3, DOT, fp.x, fp.y - 0.12, fp.z, SEED, 0.95, 0.3);
      const turn = TALES.feeder.turn; const n = motion ? Math.floor(T / turn) : 0; const u = motion ? (T / turn) - n : 0.5; const vis = day > 0.3 ? Math.min(1, (day - 0.3) / 0.3) : 0; let shown = 0;
      for (let j = 0; j < nBirds; j++) {
        const Q = queueAt(j, motion ? n : 0, motion ? u : 1, nBirds); const k = o.birds + j * 3; const a = birdSpot(Math.min(Q.from, 3)); const b2 = birdSpot(Math.min(Q.to, 3)); const feed = { x: fp.x, y: fp.y + 0.12, z: fp.z };
        const A = Q.from === 0 ? feed : a; const B2 = Q.to === 0 ? feed : b2; const kk = Q.k; const x = A.x + (B2.x - A.x) * kk; const z = A.z + (B2.z - A.z) * kk; const y = A.y + (B2.y - A.y) * kk + Q.arc * 0.35 + (Q.from === 0 && Q.to === 0 && motion ? 0.015 * Math.max(0, Math.sin(T * 9)) : 0);
        const aa = vis; if (aa > 0.01) shown++;
        put(k, DOT, x, y, z, BIRDB, aa, 0.54); put(k + 1, DOT, x, y + 0.2, z, COALC, aa, 0.33); put(k + 2, DOT, x, y + 0.12, z - 0.1, CHEEK, aa * 0.9, 0.2);
      }
      st.shown.birds = shown;
    }
    // ---- the child's mitten on the board's edge, with its little drift of snow (grows over a minute once she has come near)
    { const M = MITTEN_AT; const dM = Math.hypot(cx - M.x, cz - M.z); if (st.mitten0 < 0 && dM < TALES.mitten.near) st.mitten0 = t; const g = st.mitten0 < 0 && motion ? 0 : driftAt(motion ? t - st.mitten0 : 0, motion); st.drift = g;
      const sw = motion ? 0.02 * Math.sin(T * 1.7) : 0;
      put(o.mitten, DOT, M.x + sw, M.y, M.z, MITT, 1, 0.6); put(o.mitten + 1, DOT, M.x + 0.24 + sw, M.y - 0.075, M.z, MITT, 1, 0.285); put(o.mitten + 2, DOT, M.x + sw * 0.5, M.y + 0.3, M.z, CUFF, 1, 0.4);
      put(o.mitten + 3, BALL, M.x, M.y + 0.5 + 0.03 * g, M.z + 0.02, rcol(tmp, WH, tone), g > 0.02 ? 1 : 0, 0.05 + 0.24 * g);
      const gy = P.snowY(M.x, M.z); put(o.mitten + 4, BALL, M.x + 0.35, gy + 0.03 + 0.1 * g, M.z + 0.3, rcol(tmp, WH, tone), g > 0.02 ? 0.97 : 0, 0.08 + 0.55 * g); put(o.mitten + 5, BALL, M.x + 0.6, gy + 0.02 + 0.06 * g, M.z + 0.2, rcol(tmp, WH, tone), g > 0.02 ? 0.97 : 0, 0.05 + 0.36 * g); }
    // ---- the fox's tracks across the lane and the burrow where they end (its eyes shine there in the dark)
    for (let i = 0; i < nPrints; i++) { const p = FOX.prints[nPrints === full ? i : Math.min(full - 1, i * 2)]; put(o.fox + i, PAW, p.x, P.snowY(p.x, p.z) + 0.05, p.z, FOXP, 0.8 + 0.2 * p.u, nPrints === full ? 0.36 : 0.44); }
    { const B = FOX.burrow; const by = burrowY; const sh = rcol(tmp, WH, tone);
      put(o.burrow, BALL, B.x - B.dz * 0.3, by + 0.22, B.z + B.dx * 0.3, sh, 1, 1.1); put(o.burrow + 1, BALL, B.x + B.dz * 0.4, by + 0.18, B.z - B.dx * 0.4, sh, 1, 0.9); put(o.burrow + 2, DOT, B.x - B.dx * 0.15, by + 0.2, B.z - B.dz * 0.15, DEN, 0.95, 0.4);
      const eyes = Math.min(1, Math.max(0, night - 0.4) / 0.6) * (motion && Math.sin(T * 0.43) > 0.985 ? 0 : 1); const near2 = Math.hypot(cx - B.x, cz - B.z) < 14 ? 1 : 0.5;
      for (let e = 0; e < 2; e++) put(o.burrow + 3 + e, STAR, B.x - B.dx * 0.32 + B.dz * (e ? 0.07 : -0.07), by + 0.2, B.z - B.dz * 0.32 - B.dx * (e ? 0.07 : -0.07), EYE, eyes * near2 * 0.95, 0.1);
      put(o.burrow + 5, DOT, B.x, by + 0.05, B.z, SHADE, 0.3, 2.4); }
    // ---- a rare clear night: the pond's ice glows with blue skate-light; once, a shooting star
    const clear = !kind && !busy; if (st.light0 < 0 && st.rare && night > 0.85 && clear) st.light0 = t; if (!(st.rare && night > 0.85 && clear)) st.light0 = -1;
    st.light += (skateLightAt(night, st.rare, kind || busy, st.light0 < 0 ? 0 : t - st.light0, motion) - st.light) * (motion ? 0.06 : 1);
    const L = st.light; const R = P.POND; const nT = K < 0.5 ? 8 : 14;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + (motion ? T * 0.05 : 0); put(o.pool + i, POOL, R.x + Math.cos(a) * 4.2, P.snowY(R.x, R.z) + 0.08, R.z + Math.sin(a) * 3.0, SKL, 0.55 * L * (motion ? 0.75 + 0.25 * Math.sin(T * 0.7 + i * 1.3) : 0.85), 4.6); }
    for (let j = 0; j < nT; j++) { const ghost = j & 1; const idx = j >> 1; const a = (motion ? T * 0.33 : 0.4) * (ghost ? 1.07 : 1) + ghost * Math.PI - idx * 0.2; const x = R.x + Math.cos(a) * 4.6; const z = R.z + Math.sin(a) * 3.3; put(o.trail + j, STAR, x, P.snowY(x, z) + 0.1, z, SKS, L * (1 - idx / (nT / 2 + 1)), 0.75 - 0.06 * idx); }
    if (motion && st.stars === 0 && st.light0 >= 0 && L > 0.85 && t - st.light0 > TALES.rare.starFrom && t < TALES.rare.starLast) { st.stars = 1; st.starAt = t; try { wishChime(audio, 1, 1); } catch { /* optional */ } }
    const su = st.starAt >= 0 ? t - st.starAt : -1; const sp = starAt(su); const fx = fwd ? fwd.x : 0; const fz = fwd ? fwd.z : -1; const fl = Math.hypot(fx, fz) || 1; const ux = fx / fl; const uz = fz / fl; const dist = 24;
    for (let j = 0; j < 8; j++) { const hd = Math.max(0, sp.head - j * 0.045); const lat = -16 + 28 * hd; const hy = 9.8 - 5 * hd; const x = cx + ux * dist + uz * lat * -1; const z = cz + uz * dist - ux * lat * -1; const a = sp.a * (1 - j / 8) * (su >= 0 ? 1 : 0); put(o.star + j, STAR, x, P.snowY(cx, cz) + hy, z, STARC, a, (0.06 * dist) * (1 - 0.09 * j) * (j === 0 ? 1.15 : 0.8)); }
    // ---- sound
    const bl = beds.update(t, w, gust, motion); st.bedLevel[0] = bl[0]; st.bedLevel[1] = bl[1];
    if (motion) {
      if (t >= st.nextTick) { st.nextTick = t + 0.5 + 1.4 * hash(++st.ticks + 21); if (w.hearth > 0.1) { try { tick(audio, st.ticks, w.hearth); } catch { /* optional */ } } }
      if (t >= st.nextSign) { st.nextSign = t + (9 + 11 * hash(++st.signs + 31)) * (1 - 0.5 * Math.min(1, gust + (kind ? 0.5 : 0))); if (w.sign > 0.12) { try { signCreak(audio, st.signs, w.sign); } catch { /* optional */ } } }
      if (t >= st.nextIce) { st.nextIce = t + 24 + 22 * hash(++st.ices + 41); if (w.pond > 0.12) { try { iceSing(audio, st.ices, w.pond); } catch { /* optional */ } } }
      if (t >= st.nextFar) { st.nextFar = t + 55 + 40 * hash(++st.fars + 51); if (w.hill > 0.05) { try { sleighBells(audio, 70 + st.fars, 0.13 * (0.3 + 0.7 * w.hill)); } catch { /* optional */ } } }
      if (t >= st.nextBird) { st.nextBird = t + 14 + 16 * hash(++st.birds + 61); if (day > 0.5 && Math.hypot(cx - cot.x, cz - cot.z) < TALES.feeder.hear) { try { chickadee(audio, st.birds, 1); } catch { /* optional */ } } }
      if (skaters && skOn > 0.25 && w.pond > 0.05) for (let s = 0; s < skaters.length; s++) { // a skater has just swept past her (nearest approach, close enough to hear)
        const d = Math.hypot(skaters[s].x - cx, skaters[s].z - cz); if (st.wasD2[s] > st.wasD[s] && d > st.wasD[s] && st.wasD[s] < 13 && t >= st.nextWhoosh) { st.nextWhoosh = t + 4; st.whooshes++; try { skateWhoosh(audio, st.whooshes, 0.6 + 0.4 * near(st.wasD[s], 13)); } catch { /* optional */ } }
        st.wasD2[s] = st.wasD[s]; st.wasD[s] = d;
      }
    }
    return L * 0.12; // (the glow it asks of the night's budget)
  }
  return { step, state: st, count: N, offsets: o, beds, hush() { beds.hush(); }, dispose() { beds.dispose(); } };
}
