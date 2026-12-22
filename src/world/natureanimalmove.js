// =============================================================================
// THE NATURE KIT, ANIMALS (behaviour): what each animal is doing, from the walk's own clock and the cat's spot. Calm only:
//   its own round: look about (the head turns to a new look every second or two, the ears flick), nibble (head down, small bites), groom (head round to the
//   flank, or a sitter washing its face), sit up and look out (a marmot, a hare, a squirrel, an otter, a mouse), bask (a lizard, a frog, a turtle: still, now and
//   then a head-bob), and a few steps, hops or a scuttle to a new spot within `roam` of its home;
//   the cat: within `notice` metres it stops, turns its head to her and (a sitter) sits up; within `near` it goes a little way off at a trot or a few hops (a
//   marmot to its burrow's mouth), then turns and watches her; a turtle draws its head in, a hedgehog tucks its nose down. It comes back to its round once she
//   is well away. It is never frightened and never chased: nothing bolts, nothing leaves its home ground.
// Seeded (hash01 of the seed and the animal's own count of choices), no Math.random, no Date.now; plain state written each frame, nothing allocated.
// =============================================================================
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
/** Step cycles a second, at most: faster legs flicker at 60 frames a second and look like a bolt. */
export const MAX_STEPS = 8;
export const MODE = Object.freeze({ idle: 0, nibble: 1, groom: 2, move: 3, sit: 4, away: 5, watch: 6, bask: 7 });
/** How a kind behaves. `gait`: walk, hop, scurry (a lizard's wriggle), stalk (a heron's slow wade), side (a crab), waddle. `sitter` how often it sits up. `shy`: move (goes a little way off) or hide (head in). */
/** @typedef {{ gait: 'walk' | 'hop' | 'scurry' | 'stalk' | 'side' | 'waddle', speed: number, flee: number, roam: number, notice: number, near: number, sitter: number, nibble: number, groom: number, bask: number, shy: 'move' | 'hide', step: number, tail: 'sway' | 'flick' | 'still', bob: boolean, den: boolean }} Act */
/** @typedef {import('./natureanimalbody.js').Size} Size */
/** @typedef {import('./natureanimalpose.js').Pose} Pose */
/** @typedef {{ i: number, seed: number, act: Act, size: Size, form: string, hx: number, hz: number, dx: number, dz: number, x: number, z: number, yaw: number, mode: number, t0: number, dur: number, tx: number, tz: number, n: number, alert: number, sit: number, nib: number, groom: number, hide: number, phase: number, moving: number, hop: number, lookYaw: number, lookTo: number, lookAt: number, headYaw: number, headPitch: number, ear: number, flick: number, catD: number, catYaw: number, side: number, pose: Pose }} Animal */
/** @typedef {{ ground: ((x: number, z: number) => number) | null, ok: ((x: number, z: number) => boolean) | null }} Env */

const hh = (/** @type {number} */ seed, /** @type {number} */ a, /** @type {number} */ b) => hash01(a * 1.37 + seed * 0.0173, b * 2.71 + seed * 0.31, 29);
const ease = (/** @type {number} */ k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
const wrap = (/** @type {number} */ a) => a - Math.round(a / TAU) * TAU;
const toward = (/** @type {number} */ v, /** @type {number} */ goal, /** @type {number} */ rate) => v + (goal - v) * Math.min(1, rate);

/**
 * A new animal's state at its place. Under `still` (reduced motion) it holds its first pose: a sitter sitting up, the others looking a little aside.
 * @param {Act} act @param {Size} size @param {string} form @param {{ x: number, z: number, yaw?: number, den?: readonly number[] }} place @param {number} seed @param {number} i @param {boolean} still @param {Pose} pose
 * @returns {Animal}
 */
export function newAnimal(act, size, form, place, seed, i, still, pose) {
  const s = seed * 7 + i * 131, sits = act.sitter >= 0.25 && (still ? i % 2 === 0 : hh(s, 0, 1) < act.sitter);
  return {
    i, seed: s, act, size, form, hx: place.x, hz: place.z, dx: place.den?.[0] ?? place.x, dz: place.den?.[1] ?? place.z, x: place.x, z: place.z, yaw: place.yaw ?? 0,
    mode: sits ? MODE.sit : act.bask > 0.4 ? MODE.bask : act.nibble > 0.3 && i % 2 === 1 ? MODE.nibble : MODE.idle, t0: 0, dur: 2 + 3 * hh(s, 0, 2), tx: place.x, tz: place.z, n: 0,
    alert: 0, sit: sits ? 1 : 0, nib: 0, groom: 0, hide: 0, phase: hh(s, 0, 3), moving: 0, hop: 0,
    lookYaw: 0.45 * (i % 2 ? -1 : 1), lookTo: 0.45 * (i % 2 ? -1 : 1), lookAt: 0, headYaw: 0.45 * (i % 2 ? -1 : 1), headPitch: 0, ear: 0.15, flick: 0, catD: Infinity, catYaw: 0, side: 1, pose,
  };
}

/** Choose the next thing to do from the kind's own mix (seeded by the animal's count of choices). */
function choose(/** @type {Animal} */ a, /** @type {number} */ t, /** @type {Env} */ env) {
  const A = a.act, r = hh(a.seed, ++a.n, 4);
  const w = [0.3, A.nibble, A.groom, 0.32, A.sitter * 0.6, A.bask];
  const sum = w.reduce((x, y) => x + y, 0);
  let k = r * sum, m = 0;
  while (m < w.length - 1 && k > w[m]) { k -= w[m]; m++; }
  const modes = [MODE.idle, MODE.nibble, MODE.groom, MODE.move, MODE.sit, MODE.bask];
  a.mode = modes[m]; a.t0 = t;
  a.dur = a.mode === MODE.bask ? 5 + 6 * hh(a.seed, a.n, 5) : a.mode === MODE.sit ? 3.5 + 4 * hh(a.seed, a.n, 5) : 2.2 + 3 * hh(a.seed, a.n, 5);
  if (a.mode === MODE.move) {
    for (let tries = 0; tries < 4; tries++) {
      const ang = hh(a.seed, a.n, 6 + tries) * TAU, dist = A.roam * (0.3 + 0.7 * Math.sqrt(hh(a.seed, a.n, 10 + tries)));
      const tx = a.hx + Math.sin(ang) * dist, tz = a.hz + Math.cos(ang) * dist;
      if (!env.ok || env.ok(tx, tz)) { a.tx = tx; a.tz = tz; a.dur = 30; return; }
    }
    a.mode = MODE.idle;
  }
}

/** Where to go when she comes too near: a little way straight off from her (a den-keeper to its home), somewhere the world allows, never far from home. */
function awayFrom(/** @type {Animal} */ a, /** @type {{ x: number, z: number }} */ cat, /** @type {Env} */ env) {
  const A = a.act;
  if (A.den && Math.hypot(a.dx - a.x, a.dz - a.z) > 0.25 && Math.hypot(a.dx - cat.x, a.dz - cat.z) > Math.min(A.near * 0.6, Math.hypot(a.x - cat.x, a.z - cat.z))) { a.tx = a.dx; a.tz = a.dz; return; }
  const base = Math.atan2(a.x - cat.x, a.z - cat.z), dist = Math.max(1.2, A.near * 0.9);
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
    let tx = a.x + Math.sin(base + turn) * dist, tz = a.z + Math.cos(base + turn) * dist;
    const far = Math.hypot(tx - a.hx, tz - a.hz), lim = A.roam * 1.8 + 1;
    if (far > lim) { tx = a.hx + ((tx - a.hx) * lim) / far; tz = a.hz + ((tz - a.hz) * lim) / far; }
    if ((!env.ok || env.ok(tx, tz)) && Math.hypot(tx - cat.x, tz - cat.z) > A.near) { a.tx = tx; a.tz = tz; return; }
  }
  a.tx = a.x; a.tz = a.z;
}

/**
 * One step of every animal: `t` the walk's clock (seconds), `dt` since the last, `cat` her spot or null.
 * @param {Animal[]} all @param {number} t @param {number} dt @param {{ x: number, z: number } | null} cat @param {Env} env
 */
export function stepAnimals(all, t, dt, cat, env) {
  for (const a of all) {
    const A = a.act;
    a.catD = cat ? Math.hypot(cat.x - a.x, cat.z - a.z) : Infinity;
    if (cat) a.catYaw = Math.atan2(cat.x - a.x, cat.z - a.z);
    const sees = a.catD < A.notice || (a.alert > 0.5 && a.catD < A.notice + 1.5);
    a.alert = toward(a.alert, sees ? 1 : 0, dt * 2.5);
    if (A.shy === 'hide') a.hide = toward(a.hide, a.catD < A.near ? 1 : a.catD > A.near + 1.2 ? 0 : a.hide, dt * (a.catD < A.near ? 2.2 : 0.5));
    // her: too near, a little way off; near, stop and look; gone, back to the round
    const home = A.den && Math.hypot(a.dx - a.x, a.dz - a.z) < 0.3; // a den-keeper at its burrow stays there and watches
    if (cat && A.shy === 'move' && a.catD < A.near && !home && a.mode !== MODE.away && !(a.mode === MODE.watch && a.catD > A.near * 0.7)) { a.mode = MODE.away; a.t0 = t; awayFrom(a, cat, env); }
    else if (a.mode === MODE.away && (Math.hypot(a.tx - a.x, a.tz - a.z) < 0.12 || t - a.t0 > 5)) { a.mode = MODE.watch; a.t0 = t; }
    else if (a.mode === MODE.watch && !sees) choose(a, t, env);
    else if (sees && a.mode !== MODE.away && a.mode !== MODE.watch) { a.mode = MODE.watch; a.t0 = t; }
    else if (a.mode !== MODE.away && a.mode !== MODE.watch && t - a.t0 > a.dur) choose(a, t, env);
    const going = a.mode === MODE.move || a.mode === MODE.away;
    if (a.mode === MODE.move && Math.hypot(a.tx - a.x, a.tz - a.z) < 0.08) choose(a, t, env);
    // moving: turn toward the target, then step, hop or scuttle (a crab keeps its side to the way it goes)
    // the way one full step cycle covers: twice the swing of the leg, there and back (a splayed leg swings its whole reach); small legs never go faster than MAX_STEPS
    const stride = A.gait === 'hop' ? a.size.len * 1.6 : Math.max(0.02, 4 * Math.max((a.size.legLen + a.size.hindLen) * 0.5, a.size.splay) * Math.sin(A.step) * (A.gait === 'scurry' ? 2.2 : 1)); // a scurrier's wriggling back and bound lengthen its step
    const wish = a.mode === MODE.away ? A.flee : A.speed, spd = A.gait === 'hop' ? wish : Math.min(wish, stride * MAX_STEPS);
    let want = 0;
    if (going) {
      const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz), head = Math.atan2(dx, dz);
      if (A.gait === 'side') { const s = wrap(head - a.yaw) > 0 ? 1 : -1; a.side = s; a.yaw += wrap(head - s * Math.PI / 2 - a.yaw) * Math.min(1, dt * 1.5); }
      else a.yaw += wrap(head - a.yaw) * Math.min(1, dt * (A.gait === 'hop' ? 4 : 2.6));
      const facing = A.gait === 'side' ? 1 : Math.max(0, Math.cos(wrap(head - a.yaw)));
      want = dist > 0.05 ? Math.min(1, dist / 0.25) * (0.25 + 0.75 * facing) : 0;
    }
    a.moving = toward(a.moving, want, dt * 4);
    if (a.mode === MODE.watch && cat && a.moving < 0.1 && A.gait !== 'side') a.yaw += wrap(a.catYaw - a.yaw) * Math.min(1, dt * 1.2); // settled: turn round to face her
    const freq = A.gait === 'hop' ? Math.max(0.9, spd / stride) : spd / stride;
    if (going || a.moving > 0.02 || (A.gait === 'hop' && a.hop > 0)) a.phase += dt * freq * (A.gait === 'hop' ? 1 : a.moving);
    let v = spd * a.moving;
    if (A.gait === 'hop') {
      const f = a.phase % 1, fly = f < 0.42;
      if (!going && !fly) a.phase = Math.ceil(a.phase - 1e-6); // between hops: wait on the ground with the feet down
      a.hop = going || fly ? (fly ? Math.sin((Math.PI * f) / 0.42) : 0) : 0;
      v = fly && (going || a.moving > 0.05) ? (stride / 0.42) * freq * Math.max(0.35, a.moving) : 0;
      if (!going && !fly) a.moving = 0;
    }
    if (v > 0) {
      const dirYaw = A.gait === 'side' ? a.yaw + a.side * Math.PI / 2 : a.yaw;
      let nx = a.x + Math.sin(dirYaw) * v * dt, nz = a.z + Math.cos(dirYaw) * v * dt;
      for (const b of all) { // a body's length apart
        if (b === a) continue;
        const ox = nx - b.x, oz = nz - b.z, d = Math.hypot(ox, oz), min = (a.size.len + b.size.len) * 0.45;
        if (d < min && d > 1e-6) { nx += (ox / d) * (min - d) * 0.5; nz += (oz / d) * (min - d) * 0.5; }
      }
      if (!env.ok || env.ok(nx, nz)) { a.x = nx; a.z = nz; } else if (a.mode === MODE.move) choose(a, t, env);
    }
    // the head's look: snaps to a new one every second or two; at her when she is near
    if (t >= a.lookAt) { a.lookAt = t + 1 + 1.8 * hh(a.seed, Math.floor(t * 3), 7); a.lookTo = (hh(a.seed, Math.floor(t * 3), 8) - 0.5) * 1.5; }
    const atCat = a.alert > 0.3 && cat ? Math.max(-1.3, Math.min(1.3, wrap(a.catYaw - a.yaw))) : a.lookTo;
    a.headYaw = toward(a.headYaw, going && a.mode !== MODE.away ? 0 : atCat, dt * (a.form === 'bird' || a.form === 'lizard' ? 9 : 4));
    if (t >= a.flick) { a.flick = t + 1.5 + 3 * hh(a.seed, Math.floor(t * 2), 9); a.ear = 0.5; }
    a.ear = toward(a.ear, a.alert > 0.5 ? -0.1 : 0.15, dt * 3);
    // what the round asks of the body, eased
    const sitGoal = A.sitter > 0 && (a.mode === MODE.sit || (a.mode === MODE.watch && a.alert > 0.5)) ? 1 : 0;
    a.sit = toward(a.sit, sitGoal, dt * 2.2);
    a.nib = toward(a.nib, a.mode === MODE.nibble && a.alert < 0.3 ? 1 : 0, dt * 2.5);
    a.groom = toward(a.groom, a.mode === MODE.groom && a.alert < 0.3 ? 1 : 0, dt * 2.5);
  }
}

/** The pose of each animal from its state at clock `t` (natureanimalpose.js bends the body with it; the group sets x, y, z, pitch and roll from the ground). */
export function poseAnimal(/** @type {Animal} */ a, /** @type {number} */ t) {
  const p = a.pose, A = a.act, S = a.size, m = a.moving, ph = a.phase * TAU, st = A.step;
  p.x = a.x; p.z = a.z; p.yaw = a.yaw;
  p.rise = 0; p.hindPitch = 0; p.hindDy = 0; p.frontPitch = 0; p.frontYaw = 0; p.frontDy = 0; p.headIn = 0;
  p.t1Yaw = 0; p.t1Pitch = 0; p.t2Yaw = 0; p.t2Pitch = 0;
  for (let l = 0; l < 4; l++) { p.leg[l] = 0; p.fold[l] = 1; }
  const breathe = Math.sin(t * 2.1 + a.seed) * 0.012;
  p.frontPitch = breathe * 0.5;
  // the gait
  if (A.gait === 'hop') {
    const f = a.phase % 1, fly = f < 0.42 ? f / 0.42 : -1, h = a.hop;
    p.rise = h * S.len * 0.32;
    if (fly >= 0) { p.leg[2] = p.leg[3] = 0.25 + 0.9 * Math.sin(Math.PI * Math.min(1, fly * 1.4)) * (1 - fly); p.leg[0] = p.leg[1] = -0.7 * Math.sin(Math.PI * fly); p.frontPitch += -0.28 * Math.cos(Math.PI * fly) * h; }
  } else if (A.gait === 'side') {
    for (let l = 0; l < 4; l++) p.leg[l] = Math.sin(ph + (l === 0 || l === 3 ? 0 : Math.PI)) * st * m;
    p.rise = Math.abs(Math.sin(ph)) * 0.004 * m;
  } else {
    const s0 = Math.sin(ph) * st * m, s1 = Math.sin(ph + Math.PI) * st * m;
    p.leg[0] = s0; p.leg[3] = s0; p.leg[1] = s1; p.leg[2] = s1;
    if (a.form === 'bird') { p.leg[2] = s0; p.leg[3] = s1; p.fold[2] = 1 - 0.18 * m * Math.max(0, Math.cos(ph)); p.fold[3] = 1 - 0.18 * m * Math.max(0, -Math.cos(ph)); p.headPitch = 0; }
    else for (let l = 0; l < 4; l++) p.fold[l] = 1 - 0.12 * m * Math.max(0, -Math.cos(ph + (l === 0 || l === 3 ? 0 : Math.PI)));
    p.rise = Math.abs(Math.cos(ph)) * 0.01 * S.legLen * m;
    if (A.gait === 'scurry') { p.frontYaw = Math.sin(ph) * 0.22 * m; p.t1Yaw = -Math.sin(ph) * 0.3 * m; p.t2Yaw = -Math.sin(ph - 1) * 0.45 * m; }
  }
  // the head: its look, a nibble, a groom; the neck of a heron dips to strike
  const nibDown = Math.atan2(S.headY * 0.9, S.len * 0.5 + 0.05);
  let hp = -0.05 * a.alert + a.nib * (nibDown + 0.12 * Math.max(0, Math.sin(t * 7 + a.seed)));
  let hy = a.headYaw * (1 - a.nib * 0.7);
  if (a.groom > 0) { hy = hy * (1 - a.groom) + (a.i % 2 ? 1.25 : -1.25) * a.groom * (A.sitter > 0 && a.sit > 0.5 ? 0 : 1); hp += a.groom * (0.45 + 0.08 * Math.sin(t * 9)); }
  // sitting up: the rump down, the front reared, the head level again; the hind feet forward, the forepaws held at the chest
  if (a.sit > 0.001) {
    const s = ease(a.sit), ang = 1.15;
    p.hindDy = -s * Math.max(0, S.hipY - S.hindLen * 0.25) * 0.55;
    p.frontPitch += -s * ang;
    const keep = Math.max(0.35, 1 + p.hindDy / Math.max(0.01, S.hipY)); // the hind legs fold by as much as the rump drops, so the feet stay flat on the ground
    p.leg[2] += -s * 0.3; p.leg[3] += -s * 0.3; p.fold[2] *= keep; p.fold[3] *= keep;
    const lf = Math.min(1, S.legLen / Math.max(0.01, S.chestY - S.legLen)), arm = s * (ang * (0.3 + 0.25 * lf) + (a.groom > 0.3 ? -0.6 : 0)); // short forelegs (a marmot's) stay out, held before the chest
    p.leg[0] += arm; p.leg[1] += arm; p.fold[0] *= 1 - 0.45 * s * lf; p.fold[1] *= 1 - 0.45 * s * lf;
    hp += s * ang * 0.85;
    if (a.groom > 0.3) hp += 0.35 * a.groom;
  }
  // a turtle's head goes in; a hedgehog tucks its nose
  if (a.hide > 0.001) {
    const h = ease(a.hide);
    if (a.form === 'turtle') { p.headIn = h * S.len * 0.35; for (let l = 0; l < 4; l++) p.fold[l] *= 1 - 0.45 * h; }
    else { hp += 0.7 * h; p.headIn = h * S.len * 0.08; p.frontPitch += 0.2 * h; p.hindDy = -h * S.legLen * 0.6; }
  }
  // a lizard basking does push-ups now and then; a crab raises its claws when she is near
  if (A.bob && a.mode !== MODE.move && a.mode !== MODE.away) { const b = Math.max(0, Math.sin(t * 5.5)) * (Math.sin(t * 0.7 + a.seed) > 0.4 ? 1 : 0); p.leg[0] -= 0.0; p.frontDy = b * S.legLen * 0.9; p.fold[0] = 1 + b * 0.5; p.fold[1] = 1 + b * 0.5; }
  if (a.form === 'crab') hp = -0.55 * a.alert - 0.1 * Math.max(0, Math.sin(t * 1.3 + a.seed));
  p.headYaw = hy; p.headPitch = hp;
  // the tail: a sway, a flick, held still
  if (A.tail === 'sway') { p.t1Yaw += Math.sin(t * 0.8 + a.seed) * 0.14; p.t2Yaw += Math.sin(t * 0.8 + a.seed - 0.9) * 0.22; }
  else if (A.tail === 'flick') { const f = Math.max(0, Math.sin(t * 2.3 + a.seed)) ** 6; p.t1Pitch -= f * 0.35; p.t2Pitch -= f * 0.5; }
  p.ear[0] = a.ear + 0.25 * Math.max(0, Math.sin(t * 1.7 + a.seed)) ** 12; p.ear[1] = a.ear;
}
