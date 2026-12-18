// =============================================================================
// THE OLD HOUSE: BEAUTY PASS 12 (2026-11-28), SOUND BEDS AND THE WONDER ROOM. No mesh, triangle, light, caster, Points object or texture of its own (the house mesh row stays 319): the sounds go through
// the game's own audio object by optional calls, and the looks are FIXED slots of pass 8's one pooled, normal-blend Points (housevoice.js `wonder`, moved here each frame), plus its `emit` for drifting motes.
//   * SOUND BEDS that follow where she stands (createHouseBeds): the hall clock's soft "tock" between its ticks, the kitchen's clink of spoon and cup, the living room's hearth crackle, the solarium's birds
//     (crickets once it is dark), the bathroom's drip, the bedroom's music box lullaby (very faint), and the wonder room's soft wind-chimes. Each bed fades in and out slowly (about 1.5 s) as she walks
//     from room to room, the loudness of all of them together is held to 1 (so two rooms never add up louder than one), and no more than one event starts every 0.45 s. Muted: silent.
//   * THE WONDER ROOM (createHouseWonder), only while she is in it: a mobile of five charms turns slowly over the rug; three toys on the rug rock when she passes (the gold one jingles); glow-in-the-dark
//     stars and a moon on the north and east walls twinkle (brighter as the evening comes); a tiny second string of fairy lights swags above the cat tree.
//   * THE ATTIC WINDOW: a spider-web in its round glass, glittering with dew in the morning (the hour comes from the walk's own clock); a friendly little spider now and then lowers on its thread, shows two
//     eyes and waves a leg, then goes back up (never near her face, never dark); and on about one day in four, the first time she settles in the attic, a slanting sunbeam full of drifting motes
//     comes through the window for a few seconds with one soft chime (a pale moonbeam at night).
// Reduced motion: everything stands still (the mobile and the stars at one pose, no wobble, no twinkle, no spider, no motes, the dew at one brightness): the same picture at every hour of the day; the
// sounds are the same. Lite: fewer slots. Bare rung: the pool's Points are hidden in one place (render/baregate.js) and the house life does not make this at all. Pure numbers from the date (hash01), no
// random draw, no clock read here (the walk's `now` and the summed dt come in). Nothing is allocated per frame and nothing grows; the slots are the voice's, disposed with it.
// =============================================================================
import { hash01 } from './builder.js';
import { bedWeight } from './housesound.js';
import { eveningOf } from './housefest.js';
import { HOUSE_LEVELS } from './houseplan.js';

/** @typedef {{ x: number, y: number, z: number }} WPt */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} WBox */
/** @typedef {{ freq: number, at: number, dur: number }} WNote */
/** @typedef {{ isMuted?: () => boolean, playTune?: (notes: readonly WNote[], v: number) => void }} WAudio */
/** @typedef {{ x: number, y: number, z: number, size: number, rgb: readonly number[], g: number, fl: number, fw: number, ph: number, on: number }} WFx */
/** @typedef {{ kind: string, k: number, bx: number, by: number, bz: number, size: number, rgb: readonly number[], g: number, fl: number, fw: number, f?: WFx }} WSlot */

const lvl = (/** @type {string} */ id) => HOUSE_LEVELS.find((/** @type {{ id: string, y: number }} */ l) => l.id === id).y;
const ATTIC = lvl('attic'), UP = lvl('upstairs');
const SALT = 0x7c21;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;

export const WONDER = Object.freeze({
  room: Object.freeze({ minX: 40.6, maxX: 52.4, minZ: -14.6, maxZ: -3.4 }), // the secret room, a little wider than its floor
  attic: Object.freeze({ minX: -24.6, maxX: -13.4, minZ: -16.6, maxZ: -5.4 }),
  window: Object.freeze({ x: -23.78, y: ATTIC + 1.7, z: -11, r: 0.5 }), // the attic's round west window (houseplan win 'attic' w at -11, sill 1.2 head 2.2)
  mobile: Object.freeze({ x: 44.6, y: ATTIC + 2.05, z: -9.4, r: 0.5 }),
  toys: Object.freeze([Object.freeze({ x: 45.0, z: -6.2, id: 'ball' }), Object.freeze({ x: 47.8, z: -7.6, id: 'mouse' }), Object.freeze({ x: 46.0, z: -7.9, id: 'bell' })]),
  near: 1.35, // the toys feel her within this
  beam: Object.freeze({ chance: 0.25, wait: 2.5, len: 18, fadeIn: 2.5, fadeOut: 4 }),
  spider: Object.freeze({ near: 4.2, wait: 2.5, len: 8, every: 70 }),
  fade: 1.6,
});
const inBox = (/** @type {WBox} */ b, /** @type {number} */ y0, /** @type {WPt | null | undefined} */ c) => !!c && Number.isFinite(c.y) && Math.abs(c.y - y0) < 1.6 && c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ;

// ---- the sound beds -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Each { id, x, z, y, r } is one bed's heart (bedWeight: 1 at the heart, easing to 0 at r, on its own floor); the same shape housesound.js's pass 5 beds use.
export const BEDS12 = Object.freeze([
  Object.freeze({ id: 'clock', x: -2.9, z: 2.27, y: 0, r: 7 }),
  Object.freeze({ id: 'clatter', x: 9, z: -3, y: 0, r: 6.5 }),
  Object.freeze({ id: 'hearth', x: 17.5, z: 7, y: 0, r: 6.5 }),
  Object.freeze({ id: 'birds', x: 26, z: 7, y: 0, r: 7 }),
  Object.freeze({ id: 'drip', x: 41, z: -0.5, y: UP, r: 5.5 }),
  Object.freeze({ id: 'lullaby', x: -3, z: -11, y: UP, r: 7.5 }),
  Object.freeze({ id: 'chimes', x: 46.5, z: -9, y: ATTIC, r: 7.5 }),
]);
const T = (/** @type {readonly (readonly number[])[]} */ list, dur = 0.06) => Object.freeze(list.map(([freq, at]) => Object.freeze({ freq, at, dur })));
const CLINK = T([[2349, 0], [3136, 0.08]], 0.05), CLUNK = T([[196, 0]], 0.09), WHOOMF = T([[70, 0]], 0.45), TRILL = T([[2637, 0], [3136, 0.07], [2794, 0.14]]);
const DRIP = T([[1568, 0], [1046, 0.06]], 0.06), CHIMES = T([[1568, 0], [2093, 0.2], [1760, 0.45]], 0.5), JINGLE = T([[2349, 0], [3136, 0.07]], 0.06), HELLO = T([[1568, 0], [1976, 0.12]], 0.08);
export const LULLABY = T([[659, 0], [784, 0.55], [880, 1.1], [784, 1.65], [659, 2.2], [587, 2.75], [659, 3.3], [784, 3.85], [659, 4.4], [587, 4.95], [523, 5.5]], 0.5);
export const BEAM_TUNE = T([[1760, 0], [2349, 0.25], [2637, 0.5]], 0.5);
const GAPS = {
  clock: [2], clatter: [9, 13, 7.5, 16], hearth: [0.7, 1.9, 0.4, 2.6, 1.1], birds: [3.1, 5.4, 2.6, 6.8], drip: [3.7, 4.4, 3.1, 5.2], lullaby: [22, 29], chimes: [7, 11, 8.5],
};
export const SPACING = 0.45; // s between any two bed events
export const CROSSFADE = 0.7; // per second: about 1.5 s to fade a bed in or out

/**
 * createHouseBeds({ audio, rain, rhythm }) -> { out { gains, total, sounds }, update(dt, cat) }. `rhythm` houseglow.js's {day, lamp, fire}; `rain` true on a rainy day (the birds hush). Nothing allocated per frame.
 */
export function createHouseBeds({ audio = null, rain = false, rhythm = null } = /** @type {any} */ ({})) {
  const n = BEDS12.length;
  const gain = new Float64Array(n), timer = new Float64Array(n), count = new Int32Array(n);
  for (let i = 0; i < n; i++) timer[i] = 0.8 + 1.7 * i;
  const out = { gains: gain, total: 0, sounds: 0, ids: BEDS12.map((b) => b.id) };
  let clock = 0, lastAt = -9;
  const play = (/** @type {readonly WNote[]} */ notes, /** @type {number} */ v) => { try { if (audio && !audio.isMuted?.() && v > 0.004) audio.playTune?.(notes, Math.min(1, v)); } catch { /* the walk's audio only, and optional */ } };
  const tick = (/** @type {number} */ v) => { try { if (audio && !audio.isMuted?.() && v > 0.004) audio.tick?.(Math.min(1, v)); } catch { /* optional */ } };
  const peep = (/** @type {number} */ v) => { try { if (audio && !audio.isMuted?.() && v > 0.004) audio.peep?.(Math.min(1, v)); } catch { /* optional */ } };
  function fire(/** @type {number} */ i, /** @type {number} */ v) {
    const id = BEDS12[i].id, k = count[i]++;
    if (id === 'clock') tick(0.12 * v); // a softer second tick between the clock's own: tick, tock (a tick, so the hour's strike stays the only tune there)
    else if (id === 'clatter') { play(CLINK, 0.14 * v); if (k % 3 === 2) play(CLUNK, 0.12 * v); }
    else if (id === 'hearth') { tick(0.14 * v * (rhythm ? rhythm.fire : 1)); if (k % 9 === 8) play(WHOOMF, 0.22 * v); }
    else if (id === 'birds') {
      if (rain) tick(0.1 * v);
      else if (!rhythm || rhythm.day > 0.3) { peep(0.4 * v * (rhythm ? rhythm.day : 1)); if (k % 3 === 2) play(TRILL, 0.16 * v); }
      else tick(0.12 * v); // crickets, once it is dark
    } else if (id === 'drip') play(DRIP, 0.22 * v);
    else if (id === 'lullaby') play(LULLABY, 0.14 * v);
    else play(CHIMES, 0.12 * v);
  }
  return {
    out,
    update(/** @type {number} */ dt, /** @type {WPt} */ cat) {
      if (!(dt > 0) || !cat) return out;
      clock += dt;
      const y = Number.isFinite(cat.y) ? cat.y : 0;
      let total = 0;
      for (let i = 0; i < n; i++) { gain[i] += (bedWeight(BEDS12[i], cat.x, y, cat.z) - gain[i]) * Math.min(1, dt * CROSSFADE); total += gain[i]; }
      out.total = total;
      if (!audio || audio.isMuted?.()) return out;
      const cap = total > 1 ? 1 / total : 1; // however many rooms are mixed, the beds together are never louder than one
      for (let i = 0; i < n; i++) {
        const v = gain[i] * cap;
        if (v <= 0.03) continue;
        timer[i] -= dt;
        if (timer[i] > 0) continue;
        if (clock - lastAt < SPACING) { timer[i] = 0.1 + 0.05 * i; continue; } // at most one event every SPACING seconds across all beds
        lastAt = clock;
        const g = GAPS[BEDS12[i].id];
        timer[i] += g[count[i] % g.length];
        fire(i, v);
        out.sounds++;
      }
      return out;
    },
  };
}

// ---- the wonder room and the attic window --------------------------------------------------------------------------------------------------------------------------------------------------
const lin = (/** @type {readonly number[]} */ c) => c.map((/** @type {number} */ v) => v ** 2.2); // the points' vertex colours are linear
const MINT = lin([0.4, 1, 0.55]), CREAM = lin([1, 0.93, 0.62]), SILK = lin([0.88, 0.92, 0.97]), SUN = lin([1, 0.9, 0.55]), MOON = lin([0.62, 0.76, 1]), BROWN = lin([0.42, 0.27, 0.18]), WHITE = lin([1, 1, 1]);
const CHARM = [lin([1, 0.78, 0.18]), lin([1, 0.35, 0.42]), lin([0.92, 0.96, 1]), lin([0.3, 0.7, 1]), lin([0.72, 0.4, 1])];
const FAIRY = [lin([1, 0.8, 0.4]), lin([1, 0.55, 0.6]), lin([0.6, 1, 0.75]), lin([1, 0.9, 0.6])];
const TOYC = { ball: lin([0.95, 0.22, 0.2]), mouse: lin([0.7, 0.66, 0.62]), bell: lin([1, 0.82, 0.25]) };
const COUNTS = { stars: [22, 12, 6], fairy: [12, 8, 4], spokes: [6, 6, 4], dew: [6, 3, 0], beam: [8, 5, 3], spider: [1, 1, 0] };

/** the slots of the room and the window, in the order they are cut to the rung's room: { kind, k, bx, by, bz, size, rgb, g, fl, fw }. Pure. */
export function wonderPlan(rung = 0) {
  const out = /** @type {WSlot[]} */ ([]);
  const add = (/** @type {string} */ kind, /** @type {number} */ k, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ size, /** @type {readonly number[]} */ rgb, /** @type {number} */ g, fl = 0, fw = 6) => out.push({ kind, k, bx, by, bz, size, rgb, g, fl, fw });
  const M = WONDER.mobile;
  add('mobile', 0, M.x, M.y + 0.05, M.z, 1.3, lin([1, 0.85, 0.55]), 0.12, 0.1, 1.2); add('mobile', 1, M.x, M.y + 0.02, M.z, 0.2, lin([0.9, 0.75, 0.3]), 1);
  for (let i = 0; i < 3; i++) add('string', i, M.x, M.y + 0.2 + 0.16 * i, M.z, 0.1, lin([0.8, 0.65, 0.3]), 0.9);
  for (let i = 0; i < 5; i++) add('charm', i, M.x, M.y - 0.2, M.z, 0.95, CHARM[i], 1, 0.15, 3 + i); // pass 13: charms bigger, so the mobile reads from the play camera
  WONDER.toys.forEach((t, i) => { add('toy', i, t.x, ATTIC + 0.1, t.z, 0.85, TOYC[t.id], 1); add('shine', i, t.x, ATTIC + 0.18, t.z, 0.3, WHITE, 0.85); });
  const ns = COUNTS.stars[rung];
  for (let i = 0; i < ns; i++) {
    const north = i % 3 !== 2, u = hash01(i, 1, SALT), v = hash01(i, 2, SALT);
    const x = north ? 41.8 + 9.6 * ((i * 0.381966 + 0.5 * u) % 1) : 51.72, z = north ? -13.9 : -13.2 + 8.2 * ((i * 0.618 + 0.4 * u) % 1);
    add('star', i, x, ATTIC + 1.45 + 0.9 * v, z, 0.62 + 0.4 * u, MINT, 1, 0.55, 2 + 4 * hash01(i, 3, SALT));
  }
  add('moon', 0, 49.4, ATTIC + 2.0, -13.9, 1.8, CREAM, 0.34, 0.1, 1.5); add('moon', 1, 49.4, ATTIC + 2.0, -13.9, 0.85, CREAM, 1); add('moon', 2, 49.3, ATTIC + 2.04, -13.9, 0.3, lin([1, 1, 0.9]), 0.9);
  const nf = COUNTS.fairy[rung];
  for (let i = 0; i < nf; i++) add('fairy', i, 0, 0, 0, 0.5, FAIRY[i % 4], 1, 0.4, 4 + (i % 5));
  const W = WONDER.window, sp = COUNTS.spokes[rung];
  add('hub', 0, W.x, W.y, W.z, 0.16, SILK, 0.7);
  for (let s = 0; s < sp; s++) for (let r = 1; r <= 2 + (rung === 0 ? 1 : 0); r++) {
    const a = (s / sp) * TAU + 0.26, rr = r * (W.r * 0.95 / (rung === 0 ? 3 : 2));
    add('web', s * 3 + r, W.x, W.y + Math.sin(a) * rr, W.z + Math.cos(a) * rr, 0.12, SILK, 0.5);
  }
  if (COUNTS.spider[rung]) { add('body', 0, W.x, W.y, W.z, 0.8, BROWN, 1); add('eye', 0, W.x, W.y, W.z, 0.24, WHITE, 1); add('eye', 1, W.x, W.y, W.z, 0.24, WHITE, 1); add('leg', 0, W.x, W.y, W.z, 0.16, BROWN, 1); add('leg', 1, W.x, W.y, W.z, 0.16, BROWN, 1); add('thread', 0, W.x, W.y, W.z, 0.07, SILK, 0.8); add('thread', 1, W.x, W.y, W.z, 0.07, SILK, 0.8); }
  for (let i = 0; i < COUNTS.beam[rung]; i++) add('beam', i, W.x, W.y, W.z, 1.3, SUN, 0.14);
  for (let i = 0; i < COUNTS.dew[rung]; i++) add('dew', i, W.x, W.y, W.z, 0.26, WHITE, 0.9, 0.8, 7 + 1.7 * i);
  return out;
}

/** the dew's brightness for an hour: 0 at night, building through the early morning, 0.1 by afternoon. Pure. */
export const dewOf = (/** @type {number} */ hour) => (hour >= 5.5 && hour <= 11 ? 0.25 + 0.75 * Math.sin(Math.PI * (hour - 5.5) / 5.5) : 0.12);

/** whether this date has the sunbeam in it (about one in four). Pure. */
export const beamDay = (/** @type {number} */ dayKey) => hash01(dayKey, 21, SALT) < WONDER.beam.chance;

/**
 * createHouseWonder({ voice, audio, reducedMotion, low, lite, part, dayKey, now }) -> { out, update(dt, cat), state, slots, force(kind) }.
 * `voice` housevoice.js's (its `wonder` slots and `emit`), `part` the day's live look (houseglow.js dayPart), `now` the walk's clock (a function giving a Date), polled every two seconds.
 */
export function createHouseWonder({ voice = null, audio = null, reducedMotion = false, low = false, lite = false, part = null, dayKey = 0, now = null } = /** @type {any} */ ({})) {
  const rung = lite ? 2 : low ? 1 : 0, motion = !reducedMotion;
  const out = { room: 0, attic: 0, beam: 0, spider: 0, dew: 0, stars: 0 };
  const st = { clock: 0, t: 0, roomIn: 0, atticIn: 0, hour: -1, poll: 0, beamAge: -1, beamDone: false, beamNear: 0, motes: 0, spiderAge: -1, spiderNear: 0, spiderIn: 0, jingles: 0, spiders: 0, wobbles: 0, placed: 0, jingleAt: -9, moteIn: 0 };
  const slots = wonderPlan(rung).slice(0, voice?.wonder?.length ?? 0);
  const fx = voice?.wonder ?? [];
  const toys = WONDER.toys.map((t) => ({ ox: 0, oz: 0, vx: 0, vz: 0, hop: 0, id: t.id, bx: t.x, bz: t.z }));
  slots.forEach((s, i) => { const f = fx[i]; Object.assign(f, { x: s.bx, y: s.by, z: s.bz, size: s.size, rgb: s.rgb, g: 0, fl: motion ? s.fl : 0, fw: s.fw, ph: i * 1.7, on: 0 }); s.f = f; });
  st.placed = slots.length;
  const say = (/** @type {(a: WAudio) => void} */ fn) => { try { if (audio && !audio.isMuted?.()) fn(audio); } catch { /* the walk's audio only, and optional */ } };
  const by = (/** @type {string} */ kind) => slots.filter((s) => s.kind === kind);
  const nStars = by('star').length, nFairy = by('fairy').length, nDew = by('dew').length, nBeam = by('beam').length, webs = by('web'), hasSpider = by('body').length > 0;
  const W = WONDER.window, M = WONDER.mobile;
  const dew = () => (motion ? dewOf(st.hour < 0 ? 12 : st.hour) : 0.7);

  function place(/** @type {WSlot} */ s, /** @type {number} */ on, /** @type {number} */ g, x = s.bx, y = s.by, z = s.bz) { const f = /** @type {WFx} */ (s.f); f.on = on; f.g = on > 0 ? g : 0; f.x = x; f.y = y; f.z = z; }

  function room(/** @type {number} */ dt, /** @type {WPt} */ cat) {
    const eve = motion ? eveningOf(part) : 1; // the same at every hour under reduced motion
    const glow = 0.55 + 0.45 * eve;
    const t = st.t, on = out.room;
    let nt = 0;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      switch (s.kind) {
        case 'mobile': place(s, on, s.k === 0 ? 0.12 * glow + 0.04 : 1); break;
        case 'string': place(s, on, 0.9); break;
        case 'charm': { const a = (s.k / 5) * TAU + t * 0.25; place(s, on, 1, M.x + Math.cos(a) * M.r, M.y - 0.22 + 0.04 * Math.sin(t * 1.1 + s.k * 1.3), M.z + Math.sin(a) * M.r); break; }
        case 'toy': { const q = toys[s.k]; place(s, on, 1, q.bx + q.ox, ATTIC + 0.1 + q.hop, q.bz + q.oz); break; }
        case 'shine': { const q = toys[s.k]; place(s, on, 0.8, q.bx + q.ox - 0.04, ATTIC + 0.2 + q.hop, q.bz + q.oz - 0.04); break; }
        case 'star': place(s, on, 0.6 + 0.4 * glow); break;
        case 'moon': place(s, on, s.k === 0 ? 0.28 * glow : 0.95); break;
        case 'fairy': { const u = nt++ / Math.max(1, nFairy - 1), sw = Math.floor(u * 2.999), v = u * 3 - sw; place(s, on, 0.95, 42.2 + 8.4 * u, ATTIC + 2.3 - 0.4 * Math.sin(Math.PI * v), -12.2); break; }
        default: break;
      }
    }
  }
  function attic(/** @type {number} */ dt, /** @type {WPt} */ cat) {
    const on = out.attic, d = dew();
    out.dew = d;
    const e = out.beam, moon = eveningOf(part) > 0.6;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      switch (s.kind) {
        case 'hub': place(s, on, 0.7); break;
        case 'web': place(s, on, 0.5); break;
        case 'dew': { const w = webs[(s.k * 3 + 1) % Math.max(1, webs.length)]; if (w) place(s, on, 0.9 * d, w.bx, w.by, w.bz + 0.02); else place(s, 0, 0); break; }
        case 'beam': { const u = (s.k + 0.5) / nBeam; place(s, e > 0 ? on : 0, 0.15 * e * (1 - 0.3 * u), W.x + 0.25 + 3.3 * u, W.y - (W.y - ATTIC - 0.1) * u * u * 0.95 - 0.1 * u, W.z); const f = /** @type {WFx} */ (s.f); f.size = 1.1 + 1.0 * u; f.rgb = moon ? MOON : SUN; break; }
        default: break;
      }
    }
    // the spider
    const a = st.spiderAge, p = a >= 0 ? sst(a / 1.2) * sst((WONDER.spider.len - a) / 1.2) : 0;
    out.spider = p;
    const top = W.y + W.r * 0.9, bodyY = top - 0.62 * p - 0.05;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i], k = s.k;
      if (s.kind === 'body') place(s, p > 0.02 ? on : 0, 1, W.x + 0.05, bodyY, W.z + 0.05);
      else if (s.kind === 'eye') place(s, p > 0.02 ? on : 0, 1, W.x + 0.1, bodyY + 0.03, W.z + 0.05 + (k ? 0.045 : -0.045));
      else if (s.kind === 'leg') place(s, p > 0.5 ? on : 0, 1, W.x + 0.08, bodyY + (k ? 0.06 : 0.14 + 0.05 * Math.sin(a * 7)), W.z + 0.05 - (k ? 0.09 : 0.14));
      else if (s.kind === 'thread') place(s, p > 0.02 ? on : 0, 0.8, W.x + 0.04, top - (top - bodyY) * (k ? 0.35 : 0.7), W.z + 0.05);
    }
  }

  function toysStep(/** @type {number} */ dt, /** @type {WPt} */ cat) {
    for (let i = 0; i < toys.length; i++) {
      const q = toys[i];
      const dx = q.bx + q.ox - cat.x, dz = q.bz + q.oz - cat.z, d = Math.hypot(dx, dz);
      if (d < WONDER.near && d > 1e-3) {
        const k = 1 - d / WONDER.near; // she passes: it is nudged away and rocks
        if (motion) { q.vx += (dx / d) * 5.5 * k * dt; q.vz += (dz / d) * 5.5 * k * dt; }
        if (i === 2 && st.clock - st.jingleAt > 3 && k > 0.35) { st.jingleAt = st.clock; st.jingles++; say((/** @type {WAudio} */ a) => a.playTune?.(JINGLE, 0.14)); }
        if (k > 0.3) st.wobbles++;
      }
      if (!motion) { q.ox = q.oz = q.vx = q.vz = q.hop = 0; continue; }
      q.vx += (-28 * q.ox - 3.2 * q.vx) * dt; q.vz += (-28 * q.oz - 3.2 * q.vz) * dt;
      q.ox = Math.max(-0.3, Math.min(0.3, q.ox + q.vx * dt)); q.oz = Math.max(-0.3, Math.min(0.3, q.oz + q.vz * dt));
      q.hop = Math.min(0.12, 0.7 * Math.hypot(q.ox, q.oz));
    }
  }

  function windowStep(/** @type {number} */ dt, /** @type {WPt} */ cat) {
    const nearWin = out.attic > 0.5 && Math.hypot(cat.x - W.x, cat.z - W.z) < WONDER.spider.near;
    // the beam: the first time she settles in the attic on a day that has it
    if (st.beamAge >= 0) {
      st.beamAge += dt;
      const B = WONDER.beam;
      out.beam = motion ? sst(st.beamAge / B.fadeIn) * sst((B.len - st.beamAge) / B.fadeOut) : 0;
      if (motion && out.beam > 0.05) { st.moteIn -= dt; if (st.moteIn <= 0 && voice?.emit) { st.moteIn += 0.32; st.motes++; const u = hash01(st.motes, 4, SALT), v = hash01(st.motes, 5, SALT); voice.emit(5, { x: W.x + 0.3 + 3 * u, y: W.y - (W.y - ATTIC - 0.2) * u * u * 0.9 + 0.2 * (v - 0.5), z: W.z + 0.5 * (v - 0.5), vx: 0.05 * (v - 0.5), vy: 0.03, vz: 0.04 * (u - 0.5), size: 0.2, rgb: eveningOf(part) > 0.6 ? MOON : lin([1, 0.95, 0.75]), g: 0.85 * out.beam, fade: 1.6, fl: 0.4, fw: 4 + 5 * v, ph: 6.28 * u }); } }
      if (st.beamAge >= B.len) { st.beamAge = -1; out.beam = 0; }
    } else {
      out.beam = 0;
      st.beamNear = out.attic > 0.5 ? st.beamNear + dt : 0;
      if (!st.beamDone && beamDay(dayKey) && st.beamNear >= WONDER.beam.wait) startBeam();
    }
    // the spider
    if (st.spiderAge >= 0) { st.spiderAge += dt; if (st.spiderAge >= WONDER.spider.len) { st.spiderAge = -1; st.spiderIn = WONDER.spider.every; } }
    else {
      st.spiderIn = Math.max(0, st.spiderIn - dt);
      st.spiderNear = nearWin ? st.spiderNear + dt : 0;
      if (motion && nearWin && st.spiderNear >= WONDER.spider.wait && st.spiderIn <= 0 && hasSpider) { st.spiderAge = 0; st.spiders++; say((/** @type {WAudio} */ a) => a.playTune?.(HELLO, 0.1)); }
    }
  }
  function startBeam() { st.beamDone = true; st.beamAge = 0; say((/** @type {WAudio} */ a) => a.playTune?.(BEAM_TUNE, 0.18)); }

  return {
    out,
    state: st,
    slots,
    toys,
    /** the picture page's and tests' hand: 'beam' starts the sunbeam now, `age` s in; 'spider' sends the spider out now, `age` s in. */
    force(/** @type {string} */ kind, age = 0) { if (kind === 'beam') { st.beamDone = true; st.beamAge = age; say((/** @type {WAudio} */ a) => a.playTune?.(BEAM_TUNE, 0.18)); } else if (kind === 'spider' && motion) { st.spiderAge = age; st.spiders++; } },
    update(/** @type {number} */ dt, /** @type {WPt} */ cat) {
      if (!voice || !(dt >= 0)) return out;
      if (!cat || !Number.isFinite(cat.y)) return out;
      if (dt > 0) { st.clock += dt; if (motion) st.t += dt; }
      st.poll -= dt;
      if (st.poll <= 0 && now) { st.poll = 2; const d = now(); st.hour = d.getHours() + d.getMinutes() / 60; }
      const inRoom = inBox(WONDER.room, ATTIC, cat), inAttic = inBox(WONDER.attic, ATTIC, cat);
      const k = !motion || dt <= 0 ? 1 : Math.min(1, dt * WONDER.fade);
      out.room += ((inRoom ? 1 : 0) - out.room) * k; if (out.room < 0.003) out.room = 0;
      out.attic += ((inAttic ? 1 : 0) - out.attic) * k; if (out.attic < 0.003) out.attic = 0;
      if (dt > 0 && inRoom) toysStep(dt, cat);
      room(dt, cat);
      if (dt > 0) windowStep(dt, cat);
      attic(dt, cat);
      return out;
    },
    counts: { stars: nStars, fairy: nFairy, dew: nDew, beam: nBeam },
  };
}
