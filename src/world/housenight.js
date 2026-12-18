// =============================================================================
// THE OLD HOUSE: BEAUTY PASS 10 (2026-11-28), THE HOUSE AT NIGHT. No mesh, triangle, light, caster, Points object or texture of its own: the look is in the house's shader (houseglow.js,
// housestories.js: the deeper night grade and the lamps' wider pools, the panes' night sky with a moon, stars and the season's dark hills, a sleeping cat on the living room's sofa, the kids' night-light
// with its stars on the floor and the high walls) and this file is the small amount of life behind it: two numbers for the shader and a few soft sounds and sparkles.
//   * night  0 by day .. 1 deep in the night, eased from the real clock's day-part (dayPart's lamp warmth); the shader's uNight. A dusk walk (the picture page's `dusk`) has none.
//   * star   -1, or 0..1 across the solarium's sky: on about one night in five, the first time she is in the solarium for a few seconds, a shooting star crosses its glass, with three soft rising notes
//            (once per walk; under reduced motion the streak is held still for the same few seconds)
//   * the hall clock strikes the hour by the REAL clock (the count of the hour, 1-12, soft, nearer louder); its tick is housesound.js's
//   * the old icebox in the pantry hums, and its motor clicks now and then, while she is in the kitchen at night
//   * one stair step in the main stair creaks twice, low, when she crosses it at night, with a puff of dust from the pooled Points (housevoice.js lends them)
//   * a mouse scampers along a skirting board now and then at night: a few hops, up to six points of the same pool (body, back, pink ears, a pink tail and nose; pass 12 made it bigger and lighter), a small squeak; none under reduced motion or on the bare rung
// Seeded by the date (no random draw); the clock is `now()` (the walk's own, so the picture page and tests choose the hour), polled every two seconds, and the sum of dt. Every audio call is optional-safe on
// the game's own audio object and silent while it is muted. Nothing is allocated per frame and nothing grows.
// =============================================================================
import { hash01 } from './builder.js';
/** @typedef {{ x: number, y: number, z: number }} CatAt */
/** @typedef {{ playTune?: (notes: readonly object[], vol: number) => void, tick?: (v: number) => void, creak?: (v: number) => void, peep?: (v: number) => void }} NightAudio */

export const NIGHT = Object.freeze({
  poll: 2, // s between looks at the clock
  clock: Object.freeze({ x: -2.9, z: 2.27 }), // the hall's grandfather clock (houseplan.js hall-clock)
  icebox: Object.freeze({ x: 13.65, z: -1.6, y: 0, r: 7.5 }), // the pantry
  humEvery: 1.9, clickEvery: 9,
  step: Object.freeze({ at: 0.42, gap: 5, second: 0.17 }), // the creaky step: how far down the main stair (0 top of it .. 1), s before it can creak again, s between its two creaks
  mouse: Object.freeze({ first: 22, every: 85, hop: 0.9, speed: 2.8, hops: 4, rest: 0.5, off: 0.14, near: 1.5, far: 8 }),
  star: Object.freeze({ chance: 0.2, wait: 4, len: 2.4, box: Object.freeze({ minX: 22, maxX: 30, minZ: 2, maxZ: 12, maxY: 1.2 }) }),
});
const SALT = 0x6e17;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const lerpTo = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * (k > 1 ? 1 : k);
// the strike for each hour, 1..12: a soft low bell, 0.95 s apart
export const STRIKES = Object.freeze(Array.from({ length: 13 }, (_, n) => Object.freeze(Array.from({ length: n }, (_, i) => Object.freeze({ freq: 261.6, at: i * 0.95, dur: 1.3 })))));
export const STAR_TUNE = Object.freeze([[1318.5, 0], [1568, 0.2], [2093, 0.4]].map(([freq, at]) => Object.freeze({ freq, at, dur: 0.6 })));
const HUM = Object.freeze([Object.freeze({ freq: 98, at: 0, dur: 2.1 })]);
const PINK = Object.freeze([0.85, 0.42, 0.48]), MOUSE = Object.freeze([0.3, 0.25, 0.21]), SHADE = Object.freeze([0.04, 0.03, 0.02]), EARS = Object.freeze([0.62, 0.34, 0.34]), NOSE = Object.freeze([1, 0.55, 0.6]), BACK = Object.freeze([0.5, 0.43, 0.36]), WOOD = Object.freeze([0.5, 0.38, 0.27]);

/** night 0..1 from dayPart's result (its lamp warmth is 0 by day and 1.6 deep in the night). Pure. */
export const nightOf = (/** @type {{ lampK: number } | null | undefined} */ part) => (part ? sst((part.lampK - 0.7) / 0.8) : 0);
/** whether this date's night has a shooting star in it (about one in five). Pure. */
export const starNight = (/** @type {number} */ dayKey) => hash01(dayKey, 11, SALT) < NIGHT.star.chance;
/** the hour's strike count: 1..12. Pure. */
export const strikeCount = (/** @type {number} */ hour) => (hour % 12 === 0 ? 12 : hour % 12);
export const inSolarium = (/** @type {CatAt | null | undefined} */ cat) => { const b = NIGHT.star.box; return !!cat && cat.y < b.maxY && cat.x >= b.minX && cat.x <= b.maxX && cat.z >= b.minZ && cat.z <= b.maxZ; };

/**
 * The wall of her room to run the mouse along: of the four skirting boards, the one best ahead of her (`fx`, `fz`: her way, or the camera's) that is not too near or too far.
 * Writes { x, z, dx, dz } into `out`: where its run starts and the way it goes (a unit step along the wall). `room` is a plan room { minX, maxX, minZ, maxZ }. Pure.
 */
export function skirtRun(/** @type {import('../types/houseplan.js').Rect} */ room, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ fx, /** @type {number} */ fz, /** @type {boolean} */ flip, out = { x: 0, z: 0, dx: 0, dz: 0 }) {
  const M = NIGHT.mouse, len = M.hops * M.hop, o = M.off;
  let best = -9, bx = 0, bz = 0, bdx = 1, bdz = 0, lo = 0, hi = 0;
  for (let w = 0; w < 4; w++) {
    const alongX = w < 2;
    const fixed = w === 0 ? room.minZ + o : w === 1 ? room.maxZ - o : w === 2 ? room.minX + o : room.maxX - o;
    const a0 = (alongX ? room.minX : room.minZ) + 0.4, a1 = (alongX ? room.maxX : room.maxZ) - 0.4;
    if (a1 - a0 < len) continue;
    const foot = Math.min(a1, Math.max(a0, alongX ? cx : cz));
    const d = Math.hypot(alongX ? foot - cx : fixed - cx, alongX ? fixed - cz : foot - cz);
    const ux = alongX ? 0 : fixed - cx, uz = alongX ? fixed - cz : 0;
    const dot = d > 1e-3 ? (ux * fx + uz * fz) / d : 0;
    const score = (d >= M.near && d <= M.far ? 1 : 0) + dot * 0.6 - d * 0.02;
    if (score > best) { best = score; bdx = alongX ? 1 : 0; bdz = alongX ? 0 : 1; bx = alongX ? foot : fixed; bz = alongX ? fixed : foot; lo = a0; hi = a1; }
  }
  const s = flip ? -1 : 1;
  const along = bdx ? bx : bz;
  let start = along - s * len * 0.5;
  const end = start + s * len;
  if (Math.min(start, end) < lo) start += lo - Math.min(start, end);
  if (Math.max(start, end) > hi) start -= Math.max(start, end) - hi;
  out.x = bdx ? start : bx; out.z = bdx ? bz : start; out.dx = bdx * s; out.dz = bdz * s;
  return out;
}

/**
 * createHouseNight({ audio, reducedMotion, low, bare, dayKey, now, part, voice, rooms, levels, stairs }) -> { out { night, star }, update(dt, cat), state }.
 * `part` the day's live look (houseglow.js dayPart; the house life refreshes it), `now` the walk's clock, `voice` housevoice.js's (the pooled points it lends: emit, puff), `rooms`/`levels`/`stairs` the plan's rows.
 */
export function createHouseNight({ audio = null, reducedMotion = false, low = false, bare = false, dayKey = 0, now = null, part = null, voice = null, rooms = [], levels = [], stairs = [] } = /** @type {any} */ ({})) {
  const out = { night: 0, star: -1 };
  const st = /** @type {{ seen: boolean, hour: number, poll: number, humIn: number, hums: number, mouseIn: number, runs: number, hops: number, hopIn: number, restIn: number, starIn: number, starAge: number, starDone: boolean, creakAge: number, creakAt: number, stepP: number, chimes: number, squeaks: number, chime?: number, vol?: number }} */ ({ seen: false, hour: -1, poll: 0, humIn: 0.5, hums: 0, mouseIn: NIGHT.mouse.first * (0.6 + 0.8 * hash01(dayKey, 12, SALT)), runs: 0, hops: 0, hopIn: 0, restIn: 0, starIn: 0, starAge: -1, starDone: false, creakAge: -1, creakAt: -9, stepP: -1, chimes: 0, squeaks: 0 });
  const run = { x: 0, z: 0, dx: 0, dz: 0, y: 0 };
  const levelY = new Map(levels.map((/** @type {{ id: string, y: number }} */ l) => [l.id, l.y]));
  const main = stairs.find((/** @type {import('../types/houseplan.js').Stair} */ s) => s.id === 'main') ?? null;
  const rect = main && (() => { const hw = main.width / 2; return Math.abs(main.z1 - main.z0) >= Math.abs(main.x1 - main.x0) ? { x0: main.x0 - hw, x1: main.x0 + hw, z0: Math.min(main.z0, main.z1), z1: Math.max(main.z0, main.z1), alongZ: true } : null; })();
  let clock = 0;
  const say = (/** @type {(a: NightAudio) => void} */ fn) => { try { if (audio && !audio.isMuted?.()) fn(audio); } catch { /* the walk's audio only, and optional */ } };
  const roomAt = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    let best = /** @type {typeof rooms[number] | null} */ (null), bd = 1.8;
    for (let i = 0; i < rooms.length; i++) { const r = rooms[i]; if (r.level === 'cellar' || x < r.minX || x > r.maxX || z < r.minZ || z > r.maxZ) continue; const d = Math.abs(y - (levelY.get(r.level) ?? 0)); if (d < bd) { bd = d; best = r; } }
    return best;
  };

  function hour(/** @type {number} */ dt) { // the real clock's hour, looked at every few seconds; it strikes when the hour turns (never on the first look)
    st.poll -= dt;
    if (st.poll > 0 || !now) return;
    st.poll = NIGHT.poll;
    const h = now().getHours();
    if (st.hour >= 0 && h !== st.hour) { st.chimes++; const n = strikeCount(h); st.chime = n; say((a) => a.playTune?.(STRIKES[n], st.vol ?? 0.25)); }
    st.hour = h;
  }
  function icebox(/** @type {number} */ dt, /** @type {CatAt} */ cat, /** @type {number} */ night) {
    const I = NIGHT.icebox;
    if (night < 0.5 || Math.abs(cat.y - I.y) > 2.2) { st.humIn = 0.3; return; }
    const w = 1 - Math.min(1, Math.hypot(cat.x - I.x, cat.z - I.z) / I.r);
    if (w <= 0.02) return;
    st.humIn -= dt;
    if (st.humIn <= 0) { st.humIn += NIGHT.humEvery; st.hums++; const k = w * w * (3 - 2 * w); say((a) => { a.playTune?.(HUM, 0.32 * k); if (st.hums % NIGHT.clickEvery === 0) a.tick?.(0.5 * k); }); }
  }
  function step(/** @type {number} */ dt, /** @type {CatAt} */ cat, /** @type {number} */ night) { // the creaky step of the main stair
    st.creakAge = st.creakAge >= 0 ? st.creakAge + dt : -1;
    if (st.creakAge >= NIGHT.step.second) { st.creakAge = -1; say((a) => a.creak?.(0.7)); }
    if (!rect || night < 0.5) { st.stepP = -1; return; }
    if (cat.x < rect.x0 || cat.x > rect.x1 || cat.z < rect.z0 || cat.z > rect.z1) { st.stepP = -1; return; }
    const p = (cat.z - main.z0) / (main.z1 - main.z0);
    const q = st.stepP;
    st.stepP = p;
    if (q >= 0 && (q - NIGHT.step.at) * (p - NIGHT.step.at) <= 0 && clock - st.creakAt > NIGHT.step.gap) {
      st.creakAt = clock; st.creakAge = 0; say((a) => a.creak?.(1));
      voice?.puff?.(cat.x, cat.y, cat.z, 3, 0.4, WOOD, 0.8);
    }
  }
  function mouse(/** @type {number} */ dt, /** @type {CatAt} */ cat, /** @type {number} */ night) {
    const M = NIGHT.mouse;
    if (reducedMotion || bare || !voice?.emit) return;
    if (st.hops > 0) {
      st.hopIn -= dt;
      if (st.hopIn <= 0) { hop(); st.hops--; st.hopIn += M.hop / M.speed + M.rest; }
      return;
    }
    if (night < 0.7) return;
    st.mouseIn -= dt;
    if (st.mouseIn > 0) return;
    const room = roomAt(cat.x, cat.y, cat.z);
    if (!room) { st.mouseIn = 5; return; }
    const f = voice.facing ?? { fx: 0, fz: 1 };
    st.runs++;
    skirtRun(room, cat.x, cat.z, f.fx, f.fz, hash01(dayKey, 20 + st.runs, SALT) < 0.5, run);
    run.y = (levelY.get(room.level) ?? 0) + 0.06;
    st.hops = M.hops; st.hopIn = 0;
    st.mouseIn = M.every * (0.8 + 0.4 * hash01(dayKey, 40 + st.runs, SALT));
    say((a) => { a.peep?.(0.3); st.squeaks++; });
  }
  function hop() {
    const M = NIGHT.mouse, v = M.speed, life = M.hop / v + M.rest + 0.05, hold = M.hop / v;
    const px = run.x, pz = run.z, dx = run.dx, dz = run.dz, y = run.y + 0.1; // the points stand a little up, so the floor does not cut the lower half of them (the colours are linear: darker than they look)
    if (!low) voice.emit(life, { x: px, y: y - 0.1, z: pz, vx: dx * v, vz: dz * v, hold, size: 1.4, rgb: SHADE, g: 0.55, fade: 0.12 }); // a soft shadow under it, so a grey mouse reads on a pale floor
    voice.emit(life, { x: px, y, z: pz, vx: dx * v, vz: dz * v, hold, size: 1.05, rgb: MOUSE, g: 1, fade: 0.12 });
    if (!low) voice.emit(life, { x: px, y: y + 0.04, z: pz, vx: dx * v, vz: dz * v, hold, size: 0.55, rgb: BACK, g: 0.9, fade: 0.12 }); // pass 12: a lighter back
    voice.emit(life, { x: px + dx * 0.2, y: y + 0.02, z: pz + dz * 0.2, vx: dx * v, vz: dz * v, hold, size: 0.7, rgb: EARS, g: 1, fade: 0.12 });
    voice.emit(life, { x: px - dx * 0.26, y, z: pz - dz * 0.26, vx: dx * v, vz: dz * v, hold, size: 0.4, rgb: PINK, g: 0.95, fade: 0.12 });
    if (!low) voice.emit(life, { x: px + dx * 0.34, y, z: pz + dz * 0.34, vx: dx * v, vz: dz * v, hold, size: 0.2, rgb: NOSE, g: 1, fade: 0.12 });
    run.x += dx * M.hop; run.z += dz * M.hop;
    say((a) => a.tick?.(0.25));
  }
  function star(/** @type {number} */ dt, /** @type {CatAt} */ cat, /** @type {number} */ night) {
    const S = NIGHT.star;
    if (st.starAge >= 0) {
      st.starAge += dt;
      if (st.starAge >= S.len) { st.starAge = -1; out.star = -1; } else out.star = reducedMotion ? 0.5 : st.starAge / S.len;
      return;
    }
    out.star = -1;
    if (st.starDone || night < 0.9 || !starNight(dayKey)) return;
    st.starIn = inSolarium(cat) ? st.starIn + dt : 0;
    if (st.starIn >= S.wait) { st.starDone = true; st.starAge = 0; out.star = reducedMotion ? 0.5 : 0; say((a) => a.playTune?.(STAR_TUNE, 0.3)); }
  }

  return {
    out,
    state: st,
    /** the picture page's and tests' hand: 'star' puts the shooting star on its way, `age` seconds in; 'mouse' sends the mouse out at the next look. */
    force(/** @type {string} */ kind, age = 0) { if (kind === 'star') { st.starDone = true; st.starAge = age; out.star = reducedMotion ? 0.5 : age / NIGHT.star.len; } else if (kind === 'mouse') st.mouseIn = 0; },
    /** One frame (the first call snaps the night to the clock). cat { x, y, z }. */
    update(/** @type {number} */ dt, /** @type {CatAt | null | undefined} */ cat) {
      const target = nightOf(part);
      if (!st.seen || reducedMotion || low || !(dt > 0)) out.night = target; else out.night = lerpTo(out.night, target, dt * 0.5);
      st.seen = true;
      if (!(dt > 0) || !cat) return out;
      clock += dt;
      if (cat && Number.isFinite(cat.y)) {
        const dc = Math.hypot(cat.x - NIGHT.clock.x, cat.z - NIGHT.clock.z);
        st.vol = 0.12 + 0.2 * (1 - Math.min(1, dc / 24));
        hour(dt);
        icebox(dt, cat, out.night);
        step(dt, cat, out.night);
        mouse(dt, cat, out.night);
        star(dt, cat, out.night);
      }
      return out;
    },
  };
}
