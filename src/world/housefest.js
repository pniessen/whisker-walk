// =============================================================================
// THE OLD HOUSE: BEAUTY PASS 11 (2026-11-28), FESTIVE EVENINGS AND COSY DETAILS. No mesh, triangle, light, caster, Points object or texture of its own (the house mesh row stays 319): the look is
// painted by the shader (housestories.js: stockings on the mantel, autumn pumpkins (soft blobs) by the front door and a harvest wreath on its inside, the grate's embers, the diary's lifting page; houseglow.js's uFest) and
// by 90 FIXED slots at the end of pass 8's pooled Points (housevoice.js `fixed`: soft normal-blend discs that stand still). This file chooses which slots show what, once, and the small life behind them.
//   * THE REAL HOLIDAY, by the game's own calendar (holidays.js activeHolidays and nightOf, the Settings choice 'holidayDecor' the walk hands in, `?holiday=` as everywhere; 'off' dresses nothing, harvest
//     included): CHRISTMAS a fir of green blobs with soft coloured lights and a gold star in the living room's corner, stockings on the mantel; HANUKKAH a menorah on the living room sill, one more light each
//     night; WINTER LIGHTS warm gold and ice-white lights only; in AUTUMN on any other day pumpkins and a harvest wreath by the front door. Every festival also strings small lights round the solarium.
//     The lights glow brighter as the evening comes. Under reduced motion they stand still and are the same at every hour.
//   * THE GRATE'S EMBERS glow on any cold evening (winter, autumn, or snow), holiday or not.
//   * COSY, HER DOING: sit by the fire (a few seconds, close) and it crackles louder; stand close to the sofa cat at night and it purrs, softly; a meow by the hall clock makes it tick faster for
//     a few seconds; and a draught turns the diary's page (shader). At most two of these sounds at once.
//   * A CALM SURPRISE: on about one evening in three-and-a-bit, the first time she is near the piano that evening, a few bars of music-box notes drift from it (one soft sound, once a walk).
// Pure numbers from the date (hash01), no random draw, no clock read here: the day's look (`part`), the date (`day`) and the Settings choice come in. Every audio call is optional-safe on the game's own
// audio object and silent while it is muted. Nothing is allocated per frame; the slots are the voice's, disposed with it.
// =============================================================================
import { hash01 } from './builder.js'; import { deco } from '../cues.js';
import { activeHolidays, nightOf } from '../holidays.js';
import { FIRE } from './houseglow.js';

export const FESTIVE = Object.freeze({
  tree: Object.freeze({ x: 15.15, z: 11.3 }), // the living room's south-west corner, in front of the window at x 16
  menorah: Object.freeze({ x: 20, y: 0.93, z: 11.6 }), // on the living room's second window sill
  sofaCat: Object.freeze({ x: 18.55, z: 3.05, r: 2.1 }),
  nightLight: Object.freeze({ x: 43.3, y: 2.9, z: 2.55 }), // the kids' room's night-light on its north wall (housestories.js)
  piano: Object.freeze({ x: 8.7, z: 11.2, r: 7 }),
  clock: Object.freeze({ x: -2.9, z: 2.27 }),
  sit: Object.freeze({ r: 2.8, still: 1.2, speed: 0.35 }), // within r of the grate and moving slower than this for this long
  purrGap: 8, carolChance: 0.3, carolWait: 5, maxSounds: 2,
  tickFaster: 3.2, tickFor: 5,
});
const SALT = 0x5f31;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const RED = [0.95, 0.15, 0.18], GOLD = [1, 0.82, 0.35], GREEN = [0.3, 0.9, 0.4], BLUE = [0.35, 0.6, 1], WHITE = [1, 0.97, 0.88], ICE = [0.8, 0.93, 1], AMBER = [1, 0.62, 0.2], ORANGE = [1, 0.5, 0.15];
const LIGHTS = { christmas: [RED, GOLD, GREEN, WHITE], hanukkah: [BLUE, WHITE, ICE, BLUE], winter: [GOLD, ICE, WHITE, GOLD], harvest: [AMBER, ORANGE, GOLD, AMBER], both: [RED, BLUE, GOLD, WHITE] };
/** a few bars of music-box notes, drifting; once a walk, on a rare evening, from the piano. Original, in a pentatonic row (it can never sound wrong). */
export const CAROL = Object.freeze([[1318.5, 0, 0.5], [1568, 0.5, 0.5], [1760, 1, 0.9], [1568, 1.7, 0.5], [1318.5, 2.2, 0.9], [1174.7, 3.1, 0.5], [1318.5, 3.6, 0.5], [1568, 4.1, 0.9], [1318.5, 4.8, 0.5], [1174.7, 5.3, 0.5], [1046.5, 5.8, 1.4]].map(([freq, at, dur]) => Object.freeze({ freq, at, dur })));

// the festival the house wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', christmas, hanukkah, night } or null. The same rule as greenhousefeast.js festivalOf (kept here: that is another stage's chunk).
export function festivalOf(pick = 'auto', now = undefined, season = /** @type {number | null} */ (null)) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas');
  let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  if (season === 3) return { kind: 'harvest', christmas: false, hanukkah: false, night: 0 };
  return null;
}

/** the evening, 0 (day) .. 1 (night), from the day's look (houseglow.js dayPart: its lamp warmth is 0 by day and 1.6 deep in the night). Pure. */
export const eveningOf = (/** @type {{ lampK: number } | null | undefined} */ part) => (part ? sst((part.lampK - 0.1) / 0.9) : 0);

// ---- the slots: each { x, y, z, size, rgb, g, fl, fw, grp } (grp 0 stands always, 1 glows with the evening) -----------------------------------------------------------------------------------------
const lin = (/** @type {number[]} */ c) => c.map((/** @type {number} */ v) => v ** 2.2); // the points' vertex colours are linear: these are the colours as they are meant to look
const slot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ size, /** @type {number[]} */ rgb, /** @type {number} */ g, fl = 0, fw = 6, grp = 0) => ({ x, y, z, size, rgb: lin(rgb), g, fl, fw, grp });
/** the fir: a trunk, tiers of green blobs, soft lights and a star. Pure numbers. */
export function treeSlots() {
  const T = FESTIVE.tree, out = [];
  out.push(slot(T.x, 1.1, T.z, 2.6, [1, 0.8, 0.5], 0.2, 0.15, 3, 1)); // the glow it throws
  out.push(slot(T.x, 0.08, T.z, 0.3, [0.4, 0.25, 0.12], 1), slot(T.x, 0.24, T.z, 0.28, [0.45, 0.28, 0.14], 1));
  const tiers = [[0.5, 0.48, 6, 0.9], [0.95, 0.35, 5, 0.76], [1.35, 0.21, 4, 0.6]];
  tiers.forEach(([y, r, n, s], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.7; out.push(slot(T.x + Math.cos(a) * r, y, T.z + Math.sin(a) * r, s, k % 2 ? [0.1, 0.4, 0.2] : [0.14, 0.46, 0.22], 1)); } out.push(slot(T.x, y + 0.06, T.z, s * 0.95, [0.12, 0.43, 0.21], 1)); });
  out.push(slot(T.x, 1.68, T.z, 0.5, [0.13, 0.45, 0.22], 1));
  for (let i = 0; i < 12; i++) {
    const h = 0.4 + 1.2 * ((i * 0.618) % 1), r = (0.6 - 0.42 * (h / 1.7)) + 0.1, a = i * 2.4 + 0.5;
    out.push(slot(T.x + Math.cos(a) * r, h, T.z + Math.sin(a) * r, 0.2, LIGHTS.christmas[i % 4], 0.95, 0.4, 5 + (i % 5), 1));
  }
  out.push(slot(T.x, 1.98, T.z, 0.42, [1, 0.85, 0.3], 1, 0.25, 4, 1)); // the star
  return out;
}
/** pass 10's cat on the sofa, made to read from the play camera (the seat is hidden by its front): a curled orange shape of soft blobs, ears, a tail, a glow; and the kids' night-light's glow. All grp 2 (the night's). */
export function sofaCatSlots() {
  const S = FESTIVE.sofaCat, y = 0.7;
  const N = FESTIVE.nightLight;
  return [slot(N.x, N.y, N.z, 1.5, [1, 0.8, 0.4], 0.5, 0.12, 2.3, 2), slot(N.x, N.y, N.z, 0.22, [1, 0.9, 0.6], 1, 0, 6, 2), slot(S.x, 0.85, S.z, 1.3, [1, 0.7, 0.4], 0.2, 0.3, 1.7, 2), slot(S.x, y, S.z, 0.62, [0.85, 0.45, 0.17], 1, 0, 6, 2), slot(S.x + 0.05, y + 0.1, S.z - 0.05, 0.42, [0.97, 0.66, 0.35], 1, 0, 6, 2),
    slot(S.x - 0.3, y + 0.05, S.z + 0.12, 0.36, [0.88, 0.48, 0.2], 1, 0, 6, 2), slot(S.x - 0.4, y + 0.2, S.z + 0.04, 0.1, [0.6, 0.3, 0.12], 1, 0, 6, 2), slot(S.x - 0.27, y + 0.2, S.z + 0.2, 0.1, [0.6, 0.3, 0.12], 1, 0, 6, 2),
    slot(S.x + 0.32, y - 0.02, S.z + 0.2, 0.3, [0.8, 0.4, 0.15], 1, 0, 6, 2), slot(S.x + 0.1, y + 0.04, S.z + 0.26, 0.22, [0.75, 0.37, 0.14], 1, 0, 6, 2)];
}
/** the autumn pumpkins by the front door: each a plump orange blob, a lighter shine and a green stem (3 pumpkins, 9 slots). */
export function pumpkinSlots() {
  const out = [];
  for (const [x, z, k] of [[-1.5, 11.4, 1.5], [-2.1, 11.2, 1.05], [1.3, 11.5, 1.3]]) out.push(slot(x, 0.2 * k, z, 0.52 * k, [0.95, 0.42, 0.06], 1), slot(x - 0.04 * k, 0.26 * k, z - 0.04 * k, 0.26 * k, [1, 0.62, 0.25], 0.9), slot(x, 0.42 * k, z, 0.1 * k, [0.3, 0.5, 0.15], 1));
  return out;
}
/** the menorah: nine candles (the middle one, the shamash, higher), flames lit left to right by the night's count, and the glow they make. */
export function menorahSlots(/** @type {number | undefined} */ night) {
  const M = FESTIVE.menorah, out = [];
  const lit = Math.max(1, Math.min(8, night || 1));
  const flames = [], bodies = [];
  for (let k = 0; k < 9; k++) {
    const x = M.x + (k - 4) * 0.15, up = k === 4 ? 0.1 : 0, idx = k < 4 ? k : k - 1;
    bodies.push(slot(x, M.y + 0.1 + up, M.z, 0.3, [0.96, 0.97, 1], 1)); // pass 12: bigger candles and flames, and a wider, brighter glow, so the menorah reads from the play camera
    flames.push(slot(x, M.y + 0.3 + up, M.z, 0.78, [1, 0.8, 0.3], k === 4 || idx >= 8 - lit ? 1 : 0, 0.3, 9 + k, 1));
  }
  out.push(slot(M.x, M.y + 0.3, M.z, 2.0 + 0.22 * lit, [1, 0.72, 0.3], 0.42 + 0.03 * lit, 0.2, 5, 1), ...bodies, ...flames);
  return out;
}
/** the solarium's string of small lights, swagged along its two long glass walls and the east one (22 bulbs). Pure numbers. */
export function stringSlots(/** @type {string} */ kind) {
  const out = /** @type {ReturnType<typeof slot>[]} */ ([]), pal = /** @type {Record<string, number[][]>} */ (LIGHTS)[kind] ?? LIGHTS.winter;
  const run = (/** @type {number} */ n, /** @type {(t: number) => number[]} */ at) => { for (let i = 0; i < n; i++) { const u = (i % 4) / 3, [x, z] = at(i / (n - 1)); out.push(slot(x, 2.62 - 0.2 * Math.sin(Math.PI * u), z, 0.5, pal[out.length % pal.length], 1, 0.3, 4 + (out.length % 4), 1)); } };
  run(8, (/** @type {number} */ t) => [22.5 + 7 * t, 2.28]); run(8, (/** @type {number} */ t) => [22.5 + 7 * t, 11.72]); run(6, (/** @type {number} */ t) => [29.72, 2.6 + 8.8 * t]);
  return out;
}

/**
 * createHouseFest({ voice, audio, reducedMotion, low, lite, fest, season, part, mood, dayKey, cosy }) -> { out { xmas, harvest, cold }, update(dt, cat), state, force(kind) }.
 * `voice` housevoice.js's (the fixed slots it lends and its meow's answers), `fest` festivalOf's answer (or null), `season` 0 winter .. 3 autumn, `part` the day's live look, `mood` housemood's out (snow),
 * `night` housenight.js's live out (the sofa cat shows, and purrs, by it), `cosy` the object housesound.js reads ({ fire, tick }, both 1 at rest).
 */
export function createHouseFest({ voice = null, audio = null, reducedMotion = false, low = false, lite = false, fest = null, season = 0, part = null, mood = null, dayKey = 0, cosy = null, night = null } = /** @type {any} */ ({})) {
  const out = { xmas: fest && fest.christmas ? 1 : 0, harvest: fest && fest.kind === 'harvest' ? 1 : 0, cold: 0 };
  const st = { eve: -1, seated: 0, px: 0, pz: 0, seen: false, purrAt: -99, carolIn: -1, carolDone: false, carols: 0, purrs: 0, tickT: -1, meows: 0, popIn: 3, clock: 0, sounds: /** @type {number[]} */ ([]), placed: 0, kind: fest?.kind ?? null, lit: 0 };
  const coldSeason = season === 0 || season === 3;
  const carolDay = hash01(dayKey, 9, SALT) < FESTIVE.carolChance + (fest && (fest.christmas || fest.kind === 'winter') ? 0.2 : 0);
  const say = (/** @type {(a: import('../types/festivalfinds.js').FestivalSounds) => void} */ fn, /** @type {number} */ hold) => { // one sound at a time of at most two, none while muted
    try {
      if (!audio || audio.isMuted?.()) return false;
      const live = st.sounds.filter((t) => t > st.clock);
      if (live.length >= FESTIVE.maxSounds) return false;
      st.sounds = [...live, st.clock + hold]; fn(audio); return true;
    } catch { return false; }
  };
  // the slots, chosen once: the main piece first (it is never cut), then the string of lights (every other bulb on the lower rungs)
  const fx = voice?.fixed ?? [];
  const rung = lite ? 2 : low ? 1 : 0;
  const plan = sofaCatSlots(); // the sleeping sofa cat, as a plump little shape of soft blobs and a warm glow, as the night comes (pass 10's painted one lies under it)
  if (fest) {
    if (fest.christmas) plan.push(...treeSlots());
    if (fest.hanukkah) plan.push(...menorahSlots(fest.night));
    if (fest.kind === 'harvest') plan.push(...pumpkinSlots());
    const str = stringSlots(fest.kind);
    plan.push(...(rung ? str.filter((_, i) => i % 2 === 0 || rung === 1) : str));
  }
  const slots = plan.slice(0, fx.length);
  slots.forEach((s, i) => {
    const f = fx[i];
    Object.assign(f, { x: s.x, y: s.y, z: s.z, size: s.size, rgb: s.rgb, g: s.g, fl: reducedMotion ? 0 : s.fl, fw: s.fw, ph: i * 1.7, on: 0 });
    f.grp = s.grp;
  });
  st.placed = slots.length;
  const put = () => { for (let i = 0; i < slots.length; i++) fx[i].on = fx[i].grp === 2 ? night?.night ?? 0 : fx[i].grp ? 0.5 + 0.5 * st.eve : 1; };

  function eveStep(/** @type {number} */ dt) {
    const target = reducedMotion ? 1 : eveningOf(part); // still, and the same at every hour, under reduced motion
    if (st.eve < 0 || reducedMotion || low || !(dt > 0)) st.eve = target; else st.eve += (target - st.eve) * Math.min(1, dt * 0.5);
  }
  function sitting(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ cat) {
    const near = Math.abs(cat.y) < 1.2 && Math.hypot(cat.x - FIRE.x, cat.z - FIRE.z) < FESTIVE.sit.r;
    const sp = st.seen && dt > 0 ? Math.hypot(cat.x - st.px, cat.z - st.pz) / dt : 9;
    st.px = cat.x; st.pz = cat.z; st.seen = true;
    st.seated = near && sp < FESTIVE.sit.speed ? st.seated + dt : 0;
    const want = st.seated >= FESTIVE.sit.still ? 2.1 : 1;
    if (cosy) cosy.fire += (want - cosy.fire) * Math.min(1, dt * 1.5);
    if (st.seated >= FESTIVE.sit.still && !reducedMotion && voice?.glints) { st.popIn -= dt; if (st.popIn <= 0) { st.popIn = 3.2; voice.glints(FIRE.x - 0.15, 0.5, FIRE.z, 3, 1.6, [1, 0.7, 0.35], 0.25); } }
  }
  function clockMeow(/** @type {number} */ dt) {
    const v = voice?.state;
    if (v && v.counts.meow !== st.meows) { st.meows = v.counts.meow; if (v.answered?.includes('clock')) st.tickT = 0; }
    if (st.tickT >= 0) { st.tickT += dt; if (cosy) cosy.tick = st.tickT < FESTIVE.tickFor ? FESTIVE.tickFaster : 1 + (FESTIVE.tickFaster - 1) * Math.max(0, 1 - (st.tickT - FESTIVE.tickFor) / 2); if (st.tickT >= FESTIVE.tickFor + 2) { st.tickT = -1; if (cosy) cosy.tick = 1; } }
  }
  function purr(/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {number} */ night) {
    const S = FESTIVE.sofaCat;
    if (night < 0.5 || Math.abs(cat.y) > 1.2 || Math.hypot(cat.x - S.x, cat.z - S.z) > S.r || st.clock - st.purrAt < FESTIVE.purrGap) return;
    st.purrAt = st.clock; st.purrs++;
    say((a) => a.purr?.(1.4), 1.6);
  }
  function carol(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ cat) {
    const eve = eveningOf(part); // the real evening, even under reduced motion (a sound only)
    if (st.carolDone || !carolDay || eve < 0.6 || Math.abs(cat.y) > 1.2) { if (!(eve >= 0.6)) st.carolIn = -1; return; }
    const P = FESTIVE.piano;
    if (Math.hypot(cat.x - P.x, cat.z - P.z) > P.r) { st.carolIn = -1; return; }
    st.carolIn = st.carolIn < 0 ? 0 : st.carolIn + dt;
    if (st.carolIn >= FESTIVE.carolWait) {
      st.carolDone = true; st.carols++;
      say((a) => a.playTune?.(CAROL, 0.3), 7.5);
      if (!reducedMotion) voice?.glints?.(P.x, 0.95, P.z, 5, 2.4, deco([1, 0.88, 0.5], [1, 0.9, 1]), 0.7);
    }
  }

  const upd = {
    out,
    state: st,
    slots,
    /** the picture page's and tests' hand: 'carol' plays the carol now. */
    force(/** @type {string} */ kind) { if (kind === 'carol') { st.carolDone = true; st.carols++; say((a) => a.playTune?.(CAROL, 0.3), 7.5); if (!reducedMotion) voice?.glints?.(FESTIVE.piano.x, 0.95, FESTIVE.piano.z, 5, 2.4, deco([1, 0.88, 0.5], [1, 0.9, 1]), 0.7); } },
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number } | null | undefined} */ cat) {
      if (!(dt >= 0)) return out;
      st.clock += dt;
      eveStep(dt);
      put();
      const snowy = (mood?.snow ?? 0) > 0.3;
      out.cold = coldSeason || snowy ? (reducedMotion ? 0.7 : 0.7 * st.eve) : 0;
      if (!cat || !Number.isFinite(cat.y) || !(dt > 0)) return out;
      sitting(dt, cat); clockMeow(dt); purr(cat, night?.night ?? 0); carol(dt, cat);
      return out;
    },
  };
  return upd;
}
