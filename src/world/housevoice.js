// =============================================================================
// THE OLD HOUSE ANSWERS HER (beauty pass 8, 2026-11-28): her voice and her moves set small things going. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay
// effect, no progress, no platform: ONE pooled THREE.Points (a soft canvas disc, NORMAL blend, so it never washes the pale floors to white) and, on the game's own audio object only, a few soft
// notes by optional calls. Each kind waits 1.5 s before it can come again. Never a bang, never dark.
//   * MEOW (the bus's tip:did 'call'): dust motes swirl round her; the two nearest of the music box (a gold glint and two bell notes), the hall clock (soft chime) and the old wardrobe
//     (dust sifts from its door and it creaks as it settles) answer; with none near, a floorboard creaks back from a little ahead of her, with its own small puff of dust.
//   * LAND / POUNCE (the bus's pounce:land, session.pounceTime): a puff of dust at her paws; on a rug it is bigger and the rug breathes out a haze; at an armchair or the settle the cushions
//     puff; by the piano one soft key rings with gold sparkles; near a lamp the shade shivers (glints round it, a tick); under a window the curtain shakes dust down.
//   * ZOOMIES (session.wasZooming): a wake of dust behind her.
// Pass 11 (housefest.js) adds FIXED slots at the end of the same pool (VX.fixed, drawn still: the festive evenings' tree, menorah, string lights and pumpkins, the sofa cat's shape); no new object.
// Reduced motion: the sounds only. Lite: fewer points. The bare rung hides Points in one place (render/baregate.js). No random number (a hash of a counter) and no clock of its own (summed dt).
// Where things are comes from the plan's own rows (houseplan.js): nothing is invented, nothing is drawn.
// Pass 12 (housewonder.js) adds a second run of FIXED slots (VX.wonder, `voice.wonder`) that its owner moves each frame: the wonder room's mobile, toys, ceiling stars and fairy lights, and the attic window's web and beam.
// Pass 13 (housenooks.js) adds a third run (VX.nooks, `voice.nooks`): the fish tank's fish and bubbles, the bath's soap bubbles, the library's bookworm, the hall's paper plane and the cellar's shy friend; pass 14 adds the bath's duck, the kitchen's ladybird, the solarium's butterfly, the cellar's firefly jar and the hall's rainbow; pass 15 adds the attic's bat, the cellar's drip, the pantry's snail, the stair's ball and the hall closet's marble. Pass 16 adds the solarium hummingbird, the bath frog, the kitchen pie and the hall dust bunny. Pass 17 adds the solarium bee, the bath paper boat and the hall red balloon, and gives the pie, snail and bunny more shape. Pass 18 adds the library owl, the attic's spinning top, the cellar cricket and the bedroom pinwheel.
// Pass 10 lends the pool out (emit, glints, puff, facing) to housenight.js (a mouse along the skirting) and houseseasons.js (a sparkle when a jigsaw piece goes in).
// =============================================================================
import * as THREE from 'three'; import { deco } from '../cues.js';
import { hash01 } from './builder.js';
import { bus } from '../events.js';
import { HOUSE_FURNITURE, HOUSE_LAMPS, HOUSE_WINDOWS, HOUSE_ROOMS } from './houseplan.js';

const TAU = Math.PI * 2;
export const VX = Object.freeze({ gap: 1.5, n: Object.freeze({ high: 56, low: 36, lite: 22 }), fixed: Object.freeze({ high: 90, low: 72, lite: 48 }), wonder: Object.freeze({ high: 96, low: 66, lite: 38 }), nooks: Object.freeze({ high: 391, low: 310, lite: 53 }), scale: Object.freeze({ high: 1, low: 0.7, lite: 0.5 }), reach: 13, seatR: 0.85 });
const SALT = 0x48a8;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const DUST = [0.93, 0.84, 0.68], HAZE = [0.95, 0.88, 0.72], GOLD = [1, 0.84, 0.46], PALE = [1, 0.95, 0.8], WOOD = [0.5, 0.38, 0.27];

// where the house can answer (pure, from the plan's rows). `y` is the floor of the room it stands in.
const LEVEL_Y = Object.freeze(/** @type {Record<string, number>} */ ({ cellar: -1.8, ground: 0, upstairs: 2.4, attic: 4.2 }));
const roomOf = (/** @type {string} */ id) => HOUSE_ROOMS.find((/** @type {{ id: string }} */ r) => r.id === id);
const lvY = (/** @type {string} */ room) => LEVEL_Y[roomOf(room)?.level] ?? 0;
const furn = (/** @type {string} */ id) => HOUSE_FURNITURE.find((/** @type {{ id: string }} */ f) => f.id === id);
const at3 = (/** @type {{ x: number, z: number, room: string }} */ f, /** @type {number} */ up) => Object.freeze({ x: f.x, z: f.z, y: lvY(f.room) + up, tol: 1.8 });
export const SPOTS = Object.freeze({
  box: Object.freeze({ x: 10.5, z: 7.0, y: 0.66, tol: 1.8 }), // the music box on the parlour's side table (housestories.js SURPRISE_AT.box)
  clock: at3(furn('hall-clock'), 1.5), // the hall's grandfather clock, at its face
  wardrobe: Object.freeze({ ...at3(furn('bedroom-wardrobe'), 1.1), tol: 2.4 }), // the bedroom wardrobe's door (she may stand on its top)
  piano: Object.freeze({ x: 8.7, z: 11.2, y: 0.8, tol: 1.8, hx: 1.0, hz: 1.1 }), // the keys
  seats: Object.freeze(HOUSE_FURNITURE.filter((/** @type {{ kind: string }} */ f) => f.kind === 'armchair' || f.kind === 'bench').map((/** @type {{ x: number, z: number, room: string }} */ f) => at3(f, 0.7))),
  rugs: Object.freeze(HOUSE_FURNITURE.filter((/** @type {{ kind: string }} */ f) => f.kind === 'rug' || f.kind === 'runner').map((/** @type {{ x: number, z: number, w: number, d: number, room: string }} */ f) => Object.freeze({ x: f.x, z: f.z, hw: f.w / 2, hd: f.d / 2, y: lvY(f.room) }))),
  lamps: Object.freeze(HOUSE_LAMPS.map((/** @type {{ x: number, z: number, room: string, kind: string }} */ l) => Object.freeze({ x: l.x, z: l.z, y: lvY(l.room) + (l.kind === 'table' ? 0.9 : l.kind === 'lantern' ? 1.7 : 1.5), tol: 1.8 }))),
});
// a window's head, as a point just inside its wall (a curtain hangs from it): the same edges houseair.js reads
const SIDE = /** @type {Record<string, number[]>} */ ({ n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] });
export const WINDOWS = Object.freeze(HOUSE_WINDOWS.filter((/** @type {{ room: string }} */ w) => w.room && roomOf(w.room) && roomOf(w.room).level !== 'cellar').map((/** @type {{ room: string, side: string, at: number, head: number }} */ w) => {
  const r = roomOf(w.room); const [ix, iz] = SIDE[w.side] ?? [0, 1]; const e = w.side === 'n' ? r.minZ : w.side === 's' ? r.maxZ : w.side === 'w' ? r.minX : r.maxX;
  return Object.freeze(iz !== 0 ? { x: w.at, z: e + iz * 0.25, y: LEVEL_Y[r.level] + w.head, tol: 1.8 } : { x: e + ix * 0.25, z: w.at, y: LEVEL_Y[r.level] + w.head, tol: 1.8 });
}));
/** the nearest of `list` within `r` metres on her floor (|dy| < tol), or null. Pure. */
export function nearest(/** @type {readonly { x: number, y: number, z: number, tol?: number }[]} */ list, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r) {
  let best = /** @type {{ x: number, y: number, z: number, tol?: number } | null} */ (null); let bd = r;
  for (const s of list) { if (Math.abs(y - s.y) > (s.tol ?? 1.8) + 1.2) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
  return best ? { spot: best, d: bd } : null;
}
/** is she on a rug on her floor? Pure. */
export const onRug = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => SPOTS.rugs.some((/** @type {{ x: number, y: number, z: number, hw: number, hd: number }} */ r) => Math.abs(y - r.y) < 0.9 && Math.abs(x - r.x) <= r.hw && Math.abs(z - r.z) <= r.hd);
export const atPiano = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const p = SPOTS.piano; return Math.abs(y - 0) < 1.2 && Math.abs(x - p.x) <= p.hx && Math.abs(z - p.z) <= p.hz; };

const NOTES = Object.freeze([1046.5, 1174.7, 1318.5, 1568, 1760]); // a pentatonic row: a piano key never sounds wrong
const CLOCK_TUNE = Object.freeze([[392, 0], [330, 0.75]].map(([freq, at]) => Object.freeze({ freq, at, dur: 0.9 })));

export function createHouseVoice({ scene = null, audio = null, reducedMotion = false, lite = false, low = false } = /** @type {any} */ ({})) {
  const rung = lite ? 'lite' : low ? 'low' : 'high'; const K = VX.scale[rung]; const N = VX.n[rung]; const motion = !reducedMotion;
  // beauty pass 11: F more slots at the end of the same pool stand still for the festive evenings (housefest.js fills them once; they are never taken by the rotating head)
  const F = VX.fixed[rung]; const W = VX.wonder[rung]; const NK = VX.nooks[rung]; const NT = N + F + W + NK;
  const fixed = Array.from({ length: F }, () => ({ on: 0, g: 0, x: 0, y: 0, z: 0, size: 0.1, rgb: PALE, fl: 0, fw: 6, ph: 0 }));
  const wonder = Array.from({ length: W }, () => ({ on: 0, g: 0, x: 0, y: 0, z: 0, size: 0.1, rgb: PALE, fl: 0, fw: 6, ph: 0 })); // pass 12: moved each frame by housewonder.js
  const nooks = Array.from({ length: NK }, () => ({ on: 0, g: 0, x: 0, y: 0, z: 0, size: 0.1, rgb: PALE, fl: 0, fw: 6, ph: 0, hard: 0 })); // pass 13: moved each frame by housenooks.js
  const pos = new Float32Array(NT * 3); const col = new Float32Array(NT * 4); const size = new Float32Array(NT);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const dot = (() => { // four cells side by side (a canvas; none where there is no canvas, as in the headless tests): a soft disc; a crisp round one (a point whose size is stored negative); a crisp bevelled square and a crisp five-point star (pass 22: sizes stored negative with 10 or 20 added)
    const c = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!c) return null;
    c.width = 128; c.height = 32; const x = c.getContext?.('2d'); if (typeof x?.createRadialGradient !== 'function') return null;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    const h = x.createRadialGradient(48, 16, 0, 48, 16, 16); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(0.84, 'rgba(255,255,255,1)'); h.addColorStop(0.94, 'rgba(255,255,255,0.45)'); h.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = h; x.fillRect(32, 0, 32, 32);
    x.fillStyle = 'rgba(150,150,150,1)'; x.fillRect(65, 1, 30, 30); x.fillStyle = 'rgba(255,255,255,1)'; x.fillRect(69, 5, 22, 22); // the square: a darker rim round a light face
    x.fillStyle = 'rgba(255,255,255,1)'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6.5 : 15, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(112 + r * Math.cos(a), 17 + r * Math.sin(a)); } x.closePath(); x.fill();
    return new THREE.CanvasTexture(c);
  })();
  const mat = new THREE.PointsMaterial({ size: 1, map: dot, vertexColors: true, transparent: true, depthWrite: false, fog: false, sizeAttenuation: true, blending: THREE.NormalBlending });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSize;\nvarying float vHard;').replace('gl_PointSize = size;', 'float aAbs = abs(aSize); float aSh = floor(aAbs / 10.0); vHard = aSize < 0.0 ? 1.0 + aSh : 0.0; gl_PointSize = size * (aAbs - 10.0 * aSh);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHard;').replace('#include <map_particle_fragment>', '#ifdef USE_MAP\n vec2 uvH = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy; uvH.x = uvH.x * 0.25 + 0.25 * vHard; diffuseColor *= texture2D( map, uvH );\n#endif');
  };
  mat.customProgramCacheKey = () => 'house-voice-v2';
  const points = new THREE.Points(geo, mat);
  points.name = 'house:voice'; points.frustumCulled = false; points.renderOrder = 3; points.visible = false; points.castShadow = false;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene?.add(points);

  const ps = Array.from({ length: N }, () => /** @type {any} */ ({ t0: -1, life: 0 }));
  const c = { x: 0, y: 0, z: 0, fx: 0, fz: 1, hx: 0, hz: 1 };
  const st = { meowed: false, landed: false, prevPounce: 0, zoomOn: false, zoomT: 0, nextTrail: 0, last: /** @type {{ x: number, z: number } | null} */ (null), counts: { meow: 0, land: 0, zoom: 0 }, answered: /** @type {string[] | null} */ (null) };
  const cool = /** @type {Record<string, number>} */ ({}); const queue = /** @type {{ at: number, fn: string }[]} */ ([]);
  let clock = 0, head = 0, seq = 1, disposed = false;
  const h = (/** @type {number} */ k) => hash01(seq, k, SALT);
  const n = (/** @type {number} */ full) => Math.max(1, Math.round(full * K));
  const ready = (/** @type {'meow' | 'land' | 'zoom'} */ kind) => { if (clock < (cool[kind] ?? -1)) return false; cool[kind] = clock + VX.gap; st.counts[kind]++; return true; };
  const take = (/** @type {number} */ life, /** @type {object} */ o) => { const p = ps[head]; head = (head + 1) % N; seq++; return Object.assign(p, { t0: clock, life, mode: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ay: 0, floor: -99, fade: 0.5, size: 0.14, rgb: DUST, g: 0.8, fl: 0, fw: 9, ph: h(1) * TAU, delay: 0, a0: 0, spin: 0, r0: 0, r1: 0, y0: 0, y1: 0, dur: 1, bob: 0, hold: 0 }, o); };
  const say = (/** @type {number} */ at, /** @type {string} */ fn) => { queue.push({ at: clock + at, fn }); };
  const live = () => { let k = 0; for (const p of ps) { const a = clock - p.t0 - (p.delay || 0); if (p.t0 >= 0 && a >= 0 && a <= p.life) k++; } return k; };

  // sound: the game's own audio object only, every call optional (the tests' stubs lack them), none while it is muted
  const sound = {
    note: (/** @type {number} */ f, v = 0.5) => { try { if (audio && !audio.isMuted?.()) { if (audio.musicBoxNote) audio.musicBoxNote(f, v); else audio.playTune?.([{ freq: f, at: 0, dur: 0.5 }], v * 0.5); } } catch { /* optional */ } },
    chime: () => { try { if (audio && !audio.isMuted?.()) audio.playTune?.(CLOCK_TUNE, 0.4); } catch { /* optional */ } },
    creak: (v = 0.7) => { try { if (audio && !audio.isMuted?.()) audio.creak?.(v); } catch { /* optional */ } },
    tick: (v = 0.8) => { try { if (audio && !audio.isMuted?.()) audio.tick?.(v); } catch { /* optional */ } },
  };
  const run = { bell1: () => sound.note(1318.5, 0.5), bell2: () => sound.note(1568, 0.4), chime: sound.chime, creak: () => sound.creak(0.7), creakLow: () => sound.creak(0.45), tick: () => sound.tick(), key: () => sound.note(NOTES[st.counts.land % NOTES.length], 0.7) };

  const puff = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ cnt, /** @type {number} */ v, rgb = DUST, life = 0.9) => { // a puff of dust on a floor
    for (let i = 0; i < cnt; i++) { const a = h(10 + i) * TAU; const s = (0.5 + 1.0 * h(11 + i)) * v; take(life + 0.3 * h(12 + i), { x: x + Math.cos(a) * 0.2, y: y + 0.1, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (0.9 + 0.9 * h(13 + i)) * v, ay: -4.5, floor: y + 0.03, size: 0.6 + 0.3 * h(14 + i), rgb, g: 0.9, fade: 0.55 }); }
  };
  const rise = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ cnt, /** @type {number[]} */ rgb, life = 2.4, spread = 0.35) => { // a haze that lifts and thins
    for (let i = 0; i < cnt; i++) { const a = h(20 + i) * TAU; take(life, { x: x + Math.cos(a) * spread * h(21 + i), y: y + 0.1, z: z + Math.sin(a) * spread * h(22 + i), vx: 0.08 * Math.cos(a), vz: 0.08 * Math.sin(a), vy: 0.3 + 0.25 * h(23 + i), size: 0.8, rgb, g: 0.5, fade: life * 0.6, delay: 0.04 * i }); }
  };
  const speck = deco(GOLD, [0.95, 0.97, 1]); // (picked once: a default parameter would ask the switch on every call)
  const glints = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ cnt, life = 1.8, rgb = speck, r = 0.35) => { // gold specks that hover and flicker
    for (let i = 0; i < cnt; i++) { const a = (i / cnt) * TAU + h(30); take(life, { x: x + Math.cos(a) * r, y: y + 0.1 * Math.sin(i * 2), z: z + Math.sin(a) * r, vy: 0.22 + 0.1 * h(31 + i), size: 0.5, rgb, g: 1, fl: 0.55, fw: 10 + i, fade: life * 0.5, delay: 0.1 * i }); }
  };
  const fall = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ cnt, rgb = HAZE) => { // dust shaken down from a height
    for (let i = 0; i < cnt; i++) take(2.2, { x: x + (h(40 + i) - 0.5) * 0.9, y, z: z + (h(41 + i) - 0.5) * 0.5, vx: 0.05 * Math.sin(i), vy: -0.35 - 0.15 * h(42 + i), floor: y - 1.7, size: 0.4, rgb, g: 0.85, fl: 0.25, fw: 5, fade: 0.8, delay: 0.06 * i });
  };

  function meow() {
    if (motion) for (let i = 0; i < n(7); i++) take(3.2, { mode: 1, a0: h(50 + i) * TAU + i, spin: (i % 2 ? 1.6 : -1.3), r0: 0.5, r1: 1.3 + 0.2 * h(51 + i), y0: c.y + 0.2 + 0.1 * i, y1: c.y + 0.9 + 0.12 * i, dur: 2.4, size: 0.32, rgb: PALE, g: 0.9, fl: 0.4, fw: 6 + i, fade: 1.2, delay: 0.05 * i });
    const ask = /** @type {[string, any][]} */ ([['box', SPOTS.box], ['clock', SPOTS.clock], ['wardrobe', SPOTS.wardrobe]]).map(([id, s]) => ({ id, s, d: Math.abs(c.y - s.y) <= s.tol + 0.9 ? Math.hypot(s.x - c.x, s.z - c.z) : 1e9 })).filter((o) => o.d < VX.reach).sort((a, b) => a.d - b.d).slice(0, 2);
    st.answered = ask.map((o) => o.id);
    for (const o of ask) {
      if (o.id === 'box') { if (motion) glints(o.s.x, o.s.y + 0.15, o.s.z, n(4), 2.2); say(0.5, 'bell1'); say(0.95, 'bell2'); }
      else if (o.id === 'clock') { if (motion) glints(o.s.x, o.s.y, o.s.z + 0.3, n(4), 1.8, PALE, 0.3); say(0.6, 'chime'); }
      else { if (motion) { fall(o.s.x, o.s.y + 0.4, o.s.z + 0.5, n(6)); puff(o.s.x, o.s.y - 1.0, o.s.z + 0.8, n(3), 0.5, HAZE); } say(1.3, 'creakLow'); }
    }
    if (!ask.length) { // no thing near to answer: a floorboard creaks back from a little ahead of her
      if (motion) puff(c.x + c.fx * 1.8, c.y, c.z + c.fz * 1.8, n(4), 0.4, WOOD, 0.8);
      say(0.8, 'creak');
    }
  }
  function land(/** @type {boolean} */ big) {
    const v = big ? 1 : 0.75;
    const rug = onRug(c.x, c.y, c.z); const seat = nearest(SPOTS.seats, c.x, c.y, c.z, VX.seatR + 0.6);
    if (motion) {
      puff(c.x, c.y, c.z, n(rug || seat ? 8 : 6), v, DUST);
      if (rug) rise(c.x, c.y, c.z, n(5), HAZE, 2.4, 0.8); // the rug breathes out a haze
      if (seat) rise(seat.spot.x, seat.spot.y, seat.spot.z, n(6), HAZE, 2.6, 0.4); // the cushions puff
    }
    if (atPiano(c.x, c.y, c.z)) { if (motion) glints(SPOTS.piano.x + (h(60) - 0.5) * 1.0, c.y + 0.3, SPOTS.piano.z, n(4), 1.8); say(0.05, 'key'); }
    const lamp = nearest(SPOTS.lamps, c.x, c.y, c.z, 4.5);
    if (lamp) { if (motion) glints(lamp.spot.x, lamp.spot.y, lamp.spot.z, n(5), 1.6, PALE, 0.28); say(0.15, 'tick'); }
    const win = nearest(WINDOWS, c.x, c.y, c.z, 4);
    if (win && motion) fall(win.spot.x, win.spot.y, win.spot.z, n(7));
  }
  function trail() { const bx = c.x - c.hx * 0.5; const bz = c.z - c.hz * 0.5; puff(bx, c.y, bz, n(2), 0.5, DUST, 0.7); }

  /** One frame. cat { x, y, z } | null, session (pounceTime, wasZooming) | null, fwd the camera's ground direction { x, z } or null. */
  function step(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number } | null} */ cat, /** @type {{ pounceTime?: number, wasZooming?: boolean } | null | undefined} */ session, fwd = /** @type {{ x: number, z: number } | null} */ (null)) {
    if (disposed || !cat) return;
    clock += dt > 0 ? dt : 0;
    if (fwd && (fwd.x || fwd.z)) { const l = Math.hypot(fwd.x, fwd.z); c.fx = fwd.x / l; c.fz = fwd.z / l; }
    c.x = cat.x; c.z = cat.z; c.y = Number.isFinite(cat.y) ? cat.y : 0;
    if (st.last && dt > 0) { const dx = c.x - st.last.x; const dz = c.z - st.last.z; const l = Math.hypot(dx, dz); if (l > 0.02) { c.hx = dx / l; c.hz = dz / l; } } else { c.hx = c.fx; c.hz = c.fz; }
    st.last = { x: c.x, z: c.z };
    while (queue.length && queue[0].at <= clock) { const q = /** @type {{ at: number, fn: string }} */ (queue.shift()); try { /** @type {Record<string, (() => void) | undefined>} */ (run)[q.fn]?.(); } catch { /* the walk's audio only, and optional */ } }
    if (st.meowed) { st.meowed = false; if (ready('meow')) meow(); }
    if (st.landed) { st.landed = false; if (ready('land')) land(true); }
    if (session) {
      const pt = +(session.pounceTime ?? 0) || 0; if (pt > 0 && st.prevPounce <= 0 && ready('land')) land(false); st.prevPounce = pt;
      const z = !!session.wasZooming;
      if (z && !st.zoomOn && ready('zoom')) { st.zoomOn = true; st.zoomT = 0; st.nextTrail = clock; }
      if (!z) st.zoomOn = false;
      if (st.zoomOn) { st.zoomT += dt > 0 ? dt : 0; if (st.zoomT > 4) st.zoomOn = false; else if (clock >= st.nextTrail && motion) { trail(); st.nextTrail = clock + 0.14; } }
    }
  }
  /** One point at time `clock`: fills out { x, y, z, a, size, rgb } or a = 0. Pure over the pool. */
  function at(/** @type {number} */ i, /** @type {{ x: number, y: number, z: number, a: number, size: number, rgb: number[] }} */ out) {
    const p = ps[i]; const age = clock - p.t0 - (p.delay || 0); out.a = 0;
    if (p.t0 < 0 || age < 0 || age > p.life) return out;
    if (p.mode === 0) { const ag = p.hold > 0 && age > p.hold ? p.hold : age; out.x = p.x + p.vx * ag; out.z = p.z + p.vz * ag; out.y = Math.max(p.floor, p.y + p.vy * age + 0.5 * p.ay * age * age); }
    else { const u = sst(age / p.dur); const r = p.r0 + (p.r1 - p.r0) * u; const a = p.a0 + p.spin * age; out.x = c.x + Math.cos(a) * r; out.z = c.z + Math.sin(a) * r; out.y = p.y0 + (p.y1 - p.y0) * u; }
    const env = Math.min(1, age / 0.12) * Math.min(1, (p.life - age) / p.fade);
    out.a = Math.max(0, p.g * env * (1 - p.fl + p.fl * (0.5 + 0.5 * Math.sin(age * p.fw + p.ph)))); out.size = p.size; out.rgb = p.rgb;
    return out;
  }
  const _o = { x: 0, y: 0, z: 0, a: 0, size: 0, rgb: DUST };
  const fixedAt = (/** @type {{ on: number, g: number, x: number, y: number, z: number, size: number, rgb: number[], fl: number, fw: number, ph: number }} */ f, /** @type {{ x: number, y: number, z: number, a: number, size: number, rgb: number[] }} */ out) => { out.a = 0; if (!(f.on > 0) || !(f.g > 0)) return out; out.x = f.x; out.y = f.y; out.z = f.z; out.size = f.size; out.rgb = f.rgb; out.a = f.g * f.on * (1 - f.fl + f.fl * (0.5 + 0.5 * Math.sin(clock * f.fw + f.ph))); return out; };
  const _dir = new THREE.Vector3();
  const offs = [bus.on('tip:did', (/** @type {{ id?: string } | null | undefined} */ e) => { if (e && e.id === 'call') st.meowed = true; }), bus.on('pounce:land', () => { st.landed = true; })];
  function update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number } | null} */ cat, /** @type {{ getWorldDirection?: (v: import('three').Vector3) => unknown } | null | undefined} */ camera, /** @type {{ pounceTime?: number, wasZooming?: boolean } | null | undefined} */ session) {
    if (disposed) return;
    let fwd = /** @type {import('three').Vector3 | null} */ (null); if (camera?.getWorldDirection) { camera.getWorldDirection(_dir); fwd = _dir; }
    step(dt, cat, session, fwd);
    let any = false;
    for (let i = 0; i < NT; i++) {
      if (i < N) at(i, _o); else fixedAt(i < N + F ? fixed[i - N] : i < N + F + W ? wonder[i - N - F] : nooks[i - N - F - W], _o);
      const a = _o.a > 0.004;
      if (a) { any = true; pos[i * 3] = _o.x; pos[i * 3 + 1] = _o.y; pos[i * 3 + 2] = _o.z; col[i * 4] = _o.rgb[0]; col[i * 4 + 1] = _o.rgb[1]; col[i * 4 + 2] = _o.rgb[2]; col[i * 4 + 3] = _o.a; }
      size[i] = a ? (i >= N + F + W && nooks[i - N - F - W].hard ? -(_o.size + 10 * (nooks[i - N - F - W].hard - 1)) : _o.size) : 0;
    }
    points.visible = any;
    if (any) for (const k of ['position', 'color', 'aSize']) geo.attributes[k].needsUpdate = true;
  }
  function dispose() { if (disposed) return; disposed = true; offs.forEach((o) => o?.()); scene?.remove(points); geo.dispose(); mat.dispose(); dot?.dispose?.(); }
  // beauty pass 10 (housenight.js, housetales): the same pool lends a few points to the night's small life (a mouse, a sparkle at the jigsaw). `emit(life, o)` takes one point (`hold`: s after which it stops moving); nothing is allocated.
  const emit = (/** @type {number} */ life, /** @type {object} */ o) => { if (disposed) return null; return take(life, o); };
  return { update, dispose, step, at, live, ps, queue, fixed, wonder, nooks, state: st, points, emit, glints, puff, get facing() { return c; }, meow() { st.meowed = true; }, land() { st.landed = true; }, get size() { return N; } };
}
