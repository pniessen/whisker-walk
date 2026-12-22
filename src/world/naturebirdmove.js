// =============================================================================
// THE NATURE KIT, BIRDS (movement): where a bird is and how it holds itself, as a function of the walk's clock and, for a bird that notices the cat, of her spot.
// No THREE, no Math.random, no Date.now. Plain state objects, written into every frame (no allocation per frame), read by naturebirds.js.
//
//  GROUND BIRDS (hop, walk) and SWIMMERS follow a wander schedule: each bird has its own round (6.5 to 10.5 s) of: stand and look round (the head snaps to a new
//  look every second or so), peck (three small pecks; a duck dips, tail up; a wader strikes once, slowly), turn, then a short hop, walk or paddle to its next point,
//  within `roam` metres of its home. Every bird's round and phase come from its own hash, so a group is never in step, and a push-apart keeps neighbours a
//  body's length away from each other.
//  THE CAT: within 6 m a bird's head comes up and it turns it to her, and goes about its round at a fifth of the pace; within 3 m it flies off, a short flutter of
//  3 to 6 m (a swimmer paddles hard and skims; its wake shows), the birds close by following a moment later, each at its own moment; it stands there, watching, and
//  comes back by flying, with a flare (wings wide, nose up, feet down), once she is 8 m off. Nothing is ever caught, chased or hurt.
//  SOARING BIRDS circle their home, banked into the turn, flapping in bursts and gliding in between; they take no notice of her.
//  `ok(x, z)` IS KEPT: every point of the round, and the straight line to it, is where `ok` allows (else it stands a round); a flutter lands only where `ok` allows,
//  and with nowhere to go the bird goes up, circles and comes back down on its own spot. A SWIMMER on its water floats with the water line a third of the way up
//  its belly (legs under water); with no water under it (land higher than `water`, or no `water`) it stands on its feet.
// =============================================================================
import { hash01 } from './hashmath.js';
import { floatLine } from './naturebirdshape.js';

export const NOTICE_R = 6; // m: head up
export const FLUSH_R = 3; // m: flutter away
export const SETTLE_R = 8; // m: it comes back once she is this far off
const TAU = Math.PI * 2;

/** @typedef {import('./naturebirdshape.js').Spec} Spec */
/** @typedef {{ i: number, seed: number, sp: Spec, hx: number, hz: number, y0: number, still: boolean, ph: number, per: number, m0: number, m1: number, tau: number, alert: number, mode: number, mt0: number, fx: number, fz: number, tx: number, tz: number, dur: number, lyaw: number, lt: number, px: number, pz: number, pyaw: number, mv: number, mprog: number, mdist: number, pk: number, look: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, fold: number, flap: number, tuck: number, step: number, hp: number, hy: number, wake: number, last: number, sc: number, wl: number, afloat: number, piv: number, wc: Float64Array, loop: number, la: number }} Bird */
/** @typedef {{ ground: ((x: number, z: number) => number) | null, water: number | null, ok: ((x: number, z: number) => boolean) | null }} Env */

const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hh = (/** @type {number} */ seed, /** @type {number} */ a, /** @type {number} */ b) => hash01(a * 1.7 + seed * 0.013, b * 3.1 + seed, 11);
const turnTo = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; d -= Math.round(d / TAU) * TAU; return a + d * k; };
const wrap = (/** @type {number} */ a) => a - Math.round(a / TAU) * TAU;

/**
 * A new bird's state. `place`: x, z, y (the height of the ground, or for a soaring bird how high it flies), yaw.
 * @param {Spec} sp @param {{ x: number, z: number, y?: number, yaw?: number, scale?: number }} place @param {number} seed @param {number} i @param {boolean} still
 * @returns {Bird}
 */
export function newBird(sp, place, seed, i, still) {
  const s = seed + i * 101, r = hh(s, 1, 1), swim = sp.move === 'swim';
  return {
    i, seed: s, sp, hx: place.x, hz: place.z, y0: place.y ?? 0, still,
    ph: still ? 0.08 + 0.18 * r : r, per: 6.5 + 4 * hh(s, 2, 2), m0: swim ? 0.4 : sp.move === 'walk' && sp.neck > 0.2 ? 0.5 : 0.55, m1: swim ? 0.9 : sp.move === 'walk' && sp.neck > 0.2 ? 0.92 : 0.78,
    tau: 0, alert: 0, mode: 0, mt0: -99, fx: 0, fz: 0, tx: 0, tz: 0, dur: 1, lyaw: place.yaw ?? 0, lt: 0, // (it starts facing as placed, and turns to its round in about half a second)
    px: place.x, pz: place.z, pyaw: place.yaw ?? 0, mv: 0, mprog: 0, mdist: 0, pk: 0, look: 0,
    x: place.x, y: 0, z: place.z, yaw: place.yaw ?? 0, pitch: 0, roll: 0, fold: 1, flap: 0, tuck: 0, step: 0, hp: 0, hy: 0, wake: 0, last: 0,
    sc: place.scale ?? 1, wl: swim ? floatLine(sp) : 0, afloat: 0, piv: 0, wc: new Float64Array([NaN, 0, 0, 0, NaN, 0, 0, 0, NaN, 0, 0, 0]), loop: 0, la: 0,
  };
}

// (a held frame under reduced motion stands exactly where it was placed: its round's first point is its home)
const wr = (/** @type {Bird} */ s, /** @type {number} */ n) => (s.still && n === 0 ? 0 : s.sp.roam * (0.25 + 0.75 * Math.sqrt(hh(s.seed, n, 2))));
const wx = (/** @type {Bird} */ s, /** @type {number} */ n) => s.hx + Math.cos(hh(s.seed, n, 1) * TAU) * wr(s, n);
const wz = (/** @type {Bird} */ s, /** @type {number} */ n) => s.hz + Math.sin(hh(s.seed, n, 1) * TAU) * wr(s, n);

/** True when `ok` allows every point of the straight line from (ax, az) to (bx, bz), half a metre apart. */
export function clearLine(/** @type {Env['ok']} */ ok, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
  if (!ok) return true;
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
  for (let k = 1; k <= n; k++) if (!ok(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
  return true;
}
const WAY_TURN = [0, 0.9, -0.9, 1.8, -1.8, Math.PI];
/** Point n of the round, kept in a three-slot chain (n - 1, n, n + 1; the clock only runs forward): where `ok` allows and reached by a clear line from point n - 1;
 *  with no such point it stays where it is for that round. Without `ok` it is the plain hashed point. Returns the slot's offset in s.wc ([n, x, z, heading]). */
function way(/** @type {Bird} */ s, /** @type {number} */ n, /** @type {Env['ok']} */ ok) {
  const c = s.wc, k = (((n % 3) + 3) % 3) * 4;
  if (c[k] === n) return k;
  const kp = ((((n - 1) % 3) + 3) % 3) * 4, chain = c[kp] === n - 1;
  const fx = chain ? c[kp + 1] : s.hx, fz = chain ? c[kp + 2] : s.hz, fh = chain ? c[kp + 3] : s.lyaw;
  let x = wx(s, n), z = wz(s, n);
  if (ok && !(s.still && n === 0) && !clearLine(ok, fx, fz, x, z)) {
    x = fx; z = fz;
    const a0 = hh(s.seed, n, 1) * TAU, r = wr(s, n);
    for (let j = 1; j < 12; j++) {
      const a = a0 + WAY_TURN[j % 6], rr = r * (j < 6 ? 1 : 0.5), cx = s.hx + Math.cos(a) * rr, cz = s.hz + Math.sin(a) * rr;
      if (clearLine(ok, fx, fz, cx, cz)) { x = cx; z = cz; break; }
    }
  }
  c[k] = n; c[k + 1] = x; c[k + 2] = z; c[k + 3] = Math.hypot(x - fx, z - fz) > 1e-4 ? Math.atan2(x - fx, z - fz) : fh;
  return k;
}

/** The bird's round at its own time `tau`: the planned spot and heading (px, pz, pyaw) and what it is doing (mv, mprog, pk, look). */
function schedule(/** @type {Bird} */ s, /** @type {number} */ tau, /** @type {Env['ok']} */ ok) {
  const c = tau / s.per + s.ph, n = Math.floor(c), u = c - n, m0 = s.m0, m1 = s.m1, W = s.wc;
  way(s, n - 1, ok);
  const ka = way(s, n, ok), kb = way(s, n + 1, ok);
  const ax = W[ka + 1], az = W[ka + 2], bx = W[kb + 1], bz = W[kb + 2];
  s.pyaw = turnTo(W[ka + 3], W[kb + 3], ss(m0 - 0.15, m0 - 0.01, u));
  const k = Math.min(1, Math.max(0, (u - m0) / (m1 - m0))), m = 0.45 * k + 0.55 * k * k * (3 - 2 * k);
  s.px = ax + (bx - ax) * m; s.pz = az + (bz - az) * m;
  s.mv = u > m0 && u < m1 ? 1 : 0; s.mprog = m; s.mdist = Math.hypot(bx - ax, bz - az);
  // the pecks come just before it moves off
  const p = (u - (m0 - 0.25)) / 0.23, np = s.sp.move === 'swim' ? 2 : s.sp.neck > 0.2 ? 1 : 3;
  s.pk = p > 0 && p < 1 ? Math.sin(Math.PI * ((p * np) % 1)) ** 2 : 0;
  // the head snaps to a new look every second or so
  const q = tau / 1.3 + s.ph * 9, qn = Math.floor(q);
  s.look = (hh(s.seed, qn - 1, 5) - 0.5) * 1.6 + ((hh(s.seed, qn, 5) - 0.5) * 1.6 - (hh(s.seed, qn - 1, 5) - 0.5) * 1.6) * ss(0, 0.22, q - qn);
}

/** The pose of a bird that stands, hops, walks or floats: from the plan, her notice, and where it is. */
function groundPose(/** @type {Bird} */ s, /** @type {number} */ tau, /** @type {number} */ gy) {
  const sp = s.sp, swim = sp.move === 'swim' && s.afloat > 0, al = s.alert; // (a swimmer ashore walks)
  s.fold = 1; s.flap = 0; s.tuck = 0; s.step = 0; s.roll = 0; s.wake = 0;
  s.y = gy; s.pitch = 0; s.yaw = s.pyaw;
  const pk = s.pk * (1 - al);
  if (s.mv) {
    if (swim) { s.wake = Math.min(1, 0.5 + s.mdist * 0.2) * ss(0, 0.15, s.mprog) * (1 - ss(0.85, 1, s.mprog)); s.pitch = -0.04; } else if (sp.move === 'hop') {
      const nh = Math.max(1, Math.round(s.mdist / (sp.len * 1.3))), h = Math.abs(Math.sin(s.mprog * nh * Math.PI));
      s.y += h * sp.len * 0.6; s.tuck = 0.9 * h; s.pitch = -0.3 * h; s.fold = 1 - 0.2 * h; s.flap = 0.25 * h;
    } else {
      s.step = Math.sin((s.mprog * s.mdist / (sp.len * 0.7)) * TAU) * 0.5; s.y += 0.008 * Math.abs(s.step);
      s.hp = -0.06 + 0.12 * Math.sin((s.mprog * s.mdist / (sp.len * 0.7)) * TAU - 1);
    }
  }
  s.hp = (s.mv && !swim && sp.move === 'walk' ? s.hp : 0.04 * Math.sin(tau * 1.7 + s.ph * 9)) * (1 - al);
  if (swim) { s.y += 0.004 * Math.sin(tau * 1.3 + s.ph * 7); s.pitch += 0.95 * pk; s.hp += 0.35 * pk; } else { s.hp += 1.05 * pk * sp.peck; s.pitch += 0.16 * pk; }
  s.hp -= 0.22 * al; // head up
  s.hy = s.look * (1 - al);
}

/** Her notice: the head comes round to her. */
function noticeHead(/** @type {Bird} */ s, /** @type {{ x: number, z: number }} */ cat) {
  const al = s.alert;
  if (al < 0.01) return;
  const ya = wrap(Math.atan2(cat.x - s.x, cat.z - s.z) - s.yaw);
  s.hy = Math.max(-1.15, Math.min(1.15, ya)) * al + s.hy * (1 - al);
}

function startFlight(/** @type {Bird} */ s, /** @type {number} */ t, /** @type {number} */ tx, /** @type {number} */ tz, /** @type {number} */ mode) {
  s.mode = mode; s.mt0 = t; s.fx = s.x; s.fz = s.z; s.tx = tx; s.tz = tz; s.loop = 0;
  s.dur = Math.min(2.6, Math.max(1, Math.hypot(tx - s.x, tz - s.z) / 4.2 + 0.75));
  s.yaw = Math.atan2(tx - s.x, tz - s.z);
}

/** Up, along an arc, and down with a flare; mode 1 (flushed) and mode 3 (coming back, aiming at the bird's plan, which moves on). */
function flyPose(/** @type {Bird} */ s, /** @type {number} */ t, /** @type {Env} */ env) {
  const sp = s.sp, dur = s.dur, u = Math.min(1, (t - s.mt0) / dur);
  if (s.mode === 3) { s.tx = s.px; s.tz = s.pz; }
  const e = u * u * (3 - 2 * u), dx = s.tx - s.fx, dz = s.tz - s.fz;
  let dist = Math.hypot(dx, dz);
  if (s.loop) { // nowhere it may land: a circle away from her and back down on its own spot
    const R = 1.1 + sp.len * 2, sg = hh(s.seed, 5, 5) < 0.5 ? -1 : 1, f = s.la + sg * TAU * e;
    s.x = s.fx + R * (Math.sin(s.la) - Math.sin(f)); s.z = s.fz + R * (Math.cos(s.la) - Math.cos(f));
    s.yaw = turnTo(s.yaw, Math.atan2(-sg * Math.cos(f), sg * Math.sin(f)), 0.3);
    dist = 2 * R;
  } else {
    s.x = s.fx + dx * e; s.z = s.fz + dz * e;
    if (dist > 0.2) s.yaw = turnTo(s.yaw, Math.atan2(dx, dz), 0.3);
  }
  const fl = floorAt(s, env, s.x, s.z), swim = s.afloat > 0;
  const H = Math.min(1.3, 0.25 + 0.12 * dist) * (0.6 + 0.8 * Math.min(1, sp.len / 0.4)) * (swim && !s.loop ? 0.3 : 1);
  s.y = fl + H * Math.sin(Math.PI * u) ** 1.2;
  const flare = ss(0.7, 0.88, u) * (1 - ss(0.93, 1, u));
  s.pitch = Math.atan(sp.lean) - 0.38 * (1 - ss(0, 0.3, u)) - 0.75 * flare; // (level in the air whatever its stance on the ground)
  s.fold = 1 - ss(0, 0.1, u) + ss(0.93, 1, u);
  if (sp.len < 0.2 && u > 0.12 && u < 0.7) s.fold = Math.max(s.fold, 0.7 * (1 - ss(-0.2, 0.3, Math.sin((t - s.mt0) * sp.rate * 0.23)))); // a songbird closes its wings between bursts
  s.tuck = ss(0.05, 0.25, u) * (1 - ss(0.68, 0.88, u));
  const rate = sp.rate * (1 - 0.45 * ss(0.7, 0.9, u));
  s.flap = (0.15 + (0.85 - 0.25 * ss(0.5, 0.7, u) + 0.3 * flare) * Math.sin((t - s.mt0) * rate)) * (1 - ss(0.93, 1, u));
  s.roll = s.loop ? (hh(s.seed, 5, 5) < 0.5 ? 0.35 : -0.35) * ss(0.05, 0.25, u) * (1 - ss(0.75, 0.95, u)) : 0.14 * Math.sin(u * TAU + s.ph * 6);
  s.step = 0; s.hp = 0.1; s.hy = 0;
  s.wake = swim ? 1 - ss(0.08, 0.3, u) + ss(0.8, 0.97, u) : 0;
  return u;
}

/** A soaring bird: round its home, banked into the turn, flapping in bursts and gliding between. */
function soarPose(/** @type {Bird} */ s, /** @type {number} */ t, /** @type {Env} */ env) {
  const sp = s.sp, R = sp.roam * (0.75 + 0.5 * hh(s.seed, 3, 3)), dir = hh(s.seed, 4, 4) < 0.5 ? -1 : 1, a = (dir * sp.speed / R) * t + s.ph * TAU;
  s.x = s.hx + R * Math.cos(a); s.z = s.hz + R * Math.sin(a);
  s.yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
  s.y = (env.ground ? env.ground(s.x, s.z) : 0) + s.y0 + 0.6 * Math.sin(0.35 * t + s.ph * 6);
  s.fold = 0; s.tuck = 1; s.step = 0; s.wake = 0; s.hp = 0.05; s.hy = 0.15 * Math.sin(t * 0.4 + s.ph * 5);
  s.roll = dir * (0.3 + 0.06 * Math.sin(t * 0.5 + s.ph * 3)); s.pitch = Math.atan(sp.lean) + 0.04 + 0.05 * Math.sin(t * 0.3 + s.ph * 4);
  const beating = ss(0.2, 0.5, Math.sin(t * 0.23 + s.ph * 9));
  s.flap = 0.08 * Math.sin(t * 0.9 + s.ph * 5) + beating * 0.6 * Math.sin(t * sp.rate);
}

/**
 * One frame for the whole group at the walk's time `t` (seconds), `dt` since the last frame, the cat's spot or null. Writes every bird's pose.
 * @param {Bird[]} birds @param {number} t @param {number} dt @param {{ x: number, z: number } | null} cat @param {Env} env
 */
export function stepBirds(birds, t, dt, cat, env) {
  for (let i = 0; i < birds.length; i++) {
    const s = birds[i], sp = s.sp;
    if (sp.move === 'soar') { soarPose(s, t, env); continue; }
    const d = cat ? Math.hypot(cat.x - s.x, cat.z - s.z) : 1e9;
    s.alert += ((d < NOTICE_R && s.mode !== 1 && s.mode !== 3 ? 1 : 0) - s.alert) * Math.min(1, dt * 5);
    s.tau += dt * (s.mode === 0 ? 1 - 0.8 * s.alert : 1);
    schedule(s, s.tau, env.ok);
    if (s.mode === 0) {
      s.x = s.px; s.z = s.pz;
      groundPose(s, s.tau, floorAt(s, env, s.x, s.z));
      s.yaw = turnTo(s.lyaw, s.pyaw, ss(0, 0.6, t - s.lt));
      // her, or a neighbour already off the ground a moment ago, sends it off
      let go = d < FLUSH_R;
      if (!go) {
        for (let j = 0; j < birds.length && !go; j++) {
          const o = birds[j];
          go = j !== i && o.mode === 1 && t - o.mt0 > 0.1 + 0.3 * hh(s.seed, 8, 8) && t - o.mt0 < 0.9 && Math.hypot(o.x - s.x, o.z - s.z) < 4.5;
        }
      }
      if (go) flush(s, t, cat, env);
      else if (cat) noticeHead(s, cat);
    } else if (s.mode === 2) {
      s.x = s.tx; s.z = s.tz;
      const yaw = s.yaw;
      s.mv = 0; // (it stands here: no hopping on the spot)
      groundPose(s, s.tau, floorAt(s, env, s.x, s.z));
      s.yaw = yaw;
      if (cat) noticeHead(s, cat);
      if (cat && d < FLUSH_R && t - s.mt0 > 1.2) flush(s, t, cat, env);
      else if ((!cat || d > SETTLE_R) && t - s.mt0 > 3 + 2 * hh(s.seed, 9, 9)) startFlight(s, t, s.px, s.pz, 3);
    }
    if (s.mode === 1 || s.mode === 3) {
      const u = flyPose(s, t, env);
      if (u >= 1) {
        s.x = s.tx; s.z = s.tz;
        if (s.mode === 3) { s.mode = 0; s.lyaw = s.yaw; s.lt = t; } else { s.mode = 2; s.mt0 = t; }
      }
    }
    s.piv = s.afloat ? s.wl * s.sc : 0; // (afloat, it tips about its water line, not its feet)
  }
  apart(birds, env.ok);
}

/** The cat is near: off it goes, away from her, a few metres, to a spot `ok` allows (three lengths along three headings); none: up, round and back to its own spot. */
function flush(/** @type {Bird} */ s, /** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat, /** @type {Env} */ env) {
  const sp = s.sp, swim = sp.move === 'swim', n = Math.floor(t * 3);
  const away = cat ? Math.atan2(s.x - cat.x, s.z - cat.z) : hh(s.seed, n, 6) * TAU;
  const far = (swim ? 3 : 4.6) * (0.75 + 0.5 * hh(s.seed, n, 7)), a0 = away + (hh(s.seed, n, 7) - 0.5) * 1.0;
  for (let k = 0; k < 9; k++) {
    const a = a0 + WAY_TURN[Math.floor(k / 3)], f = far * 0.55 ** (k % 3);
    let tx = s.x + Math.sin(a) * f, tz = s.z + Math.cos(a) * f;
    if (swim) { // a swimmer stays on its water
      const lim = sp.roam * 2.2, off = Math.hypot(tx - s.hx, tz - s.hz);
      if (off > lim) { tx = s.hx + ((tx - s.hx) * lim) / off; tz = s.hz + ((tz - s.hz) * lim) / off; }
    }
    if (!env.ok || env.ok(tx, tz)) { startFlight(s, t, tx, tz, 1); return; }
  }
  startFlight(s, t, s.x, s.z, 1);
  s.loop = 1; s.la = a0; s.dur = 3.4; s.yaw = a0 + Math.PI / 2;
}

/** The height of what the bird stands or floats on at (x, z); a swimmer on water (`water` set, no ground above it) floats sunk to its water line. */
function floorAt(/** @type {Bird} */ s, /** @type {Env} */ env, /** @type {number} */ x, /** @type {number} */ z) {
  const gy = env.ground ? env.ground(x, z) : s.y0;
  s.afloat = s.sp.move === 'swim' && env.water != null && !(env.ground && gy > env.water) ? 1 : 0;
  return s.afloat && env.water != null ? env.water - s.wl * s.sc : gy;
}

/** Neighbours keep a body's length apart (never pushed onto a spot `ok` refuses). */
function apart(/** @type {Bird[]} */ birds, /** @type {Env['ok']} */ ok) {
  for (let i = 0; i < birds.length; i++) {
    const a = birds[i];
    if (a.sp.move === 'soar' || a.mode === 1 || a.mode === 3) continue;
    for (let j = i + 1; j < birds.length; j++) {
      const b = birds[j];
      if (b.sp.move === 'soar' || b.mode === 1 || b.mode === 3) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = (a.sp.len + b.sp.len) * 0.75;
      if (d < min) {
        const k = (min - d) * 0.5 / (d || 1), ux = d ? dx * k : k, uz = d ? dz * k : 0;
        if (!ok || ok(a.x - ux, a.z - uz)) { a.x -= ux; a.z -= uz; }
        if (!ok || ok(b.x + ux, b.z + uz)) { b.x += ux; b.z += uz; }
      }
    }
  }
}
