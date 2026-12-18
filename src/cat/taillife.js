// THE TAIL'S MOOD (tail and head life, round 1, 2026-12-08). Look only: it turns the tail's own root and links,
// on top of the pose animateCat just wrote (pose() resets them next frame), and nothing else.
//
//   walking      the pose's own high question mark (animator.js TAIL_S), as before
//   trot / run   from there to level and streaming behind (STREAM), a small wave running down it
//   greeting     standing and looking at a cat or a person (cat/headlife.js): straight up, the tip hooked (GREET)
//   approaching  walking up to a friend (cat/headlife.js userData.approach): the same carriage, and near them the
//                tip quivers (not with reduced motion)
//   stalking     the pose's own low carriage, plus now and then a quick extra flick of the tip
//   sitting      a slow lazy swish of the outer links, away from the body and back, flat over the ground
//   lying        the same, slower and smaller, the last two links only
//   watching     standing or sitting, her glance on a critter: the tip swings slowly (cat/watchtip.js)
//   landing      a short damped counter-swing and dip as the paws come down (turns: cat/turn.js, as before)
//
// NO SNAPPING. When the pose changes (or a crowd cat's speed jumps), the drawn tail is not moved there (nor lengthened
// to lie round to the nose) in one frame:
// the difference from where it was is kept and let go over BLEND.time on an ease that starts at rest. Fast motion in
// the new pose (a lash, a twitch) is untouched, since only that difference fades.
//
// Cats with folds only (Hagrid keeps his feathers). The fights, the shake and any unlisted state are left alone.
// Reduced motion: the carriages (still shapes) stay, every movement is at `soft` of its size and the stalk's extra flick is off.
// A record per cat (userData.tailLife), made once; nothing is allocated after that and nothing is random (the
// idle life's seeded slots).

import * as THREE from 'three';
import { trotShare } from './gait.js';
import { TURN } from './turn.js';
import { stretchTail } from './taillay.js';
import { slotEvent, eventValues, drift, idleClock } from './idlelife.js';
import { watchStep, watchStop, watchTip, watchLay } from './watchtip.js';
import { SALTS } from './salts.js';
import { RUB } from './flankrub.js';

export const TAIL_LIFE = Object.freeze({
  // each link's lift above level (rad), root to tip
  stream: Object.freeze([0.3, 0.2, 0.13, 0.13, 0.22]),
  greet: Object.freeze([1.1, 1.35, 1.36, 1.0, 0.35]),
  hookKeep: 0.45, // of the walk's sideways hook and sway, left while streaming
  hookKeepSoft: 0.15, // and with reduced motion
  // and a gentle sweep to the walk hook's side: a tail straight back at the walk camera reads as a stub
  streamSweep: Object.freeze([0, -0.1, -0.16, -0.16, -0.12]),
  wave: Object.freeze({ amp: 0.07, freq: 6.5, lag: 0.8 }),
  greetHook: Object.freeze([0, 0, -0.05, -0.12, -0.2]), // the greeting tip's hook (rotation.y, to the walk's side)
  ease: 0.22, // s: how fast the trot and greeting carriages come and go
  // the approach's quiver (rotation.y, rad) from `from` m off, growing over `rise` s and gone in `fall` s
  quiver: Object.freeze({ amp: 0.06, share: Object.freeze([0, 0, 0.2, 0.6, 1]), freq: 7, from: 1.5, rise: 0.5, fall: 0.1 }),
  swish: Object.freeze({
    sit: Object.freeze({ share: Object.freeze([0, 0.06, 0.12, 0.18, 0.24]), freq: 1.15 }),
    lie: Object.freeze({ share: Object.freeze([0, 0, 0, 0.05, 0.12]), freq: 0.7 }),
  }),
  stalk: Object.freeze({ every: 2.1, p: 0.55, dur: Object.freeze([0.25, 0.45]), amp: 0.24 }),
  land: Object.freeze({ amp: 0.26, dip: 0.12, freq: 13, decay: 0.22, last: 0.8, share: Object.freeze([0.5, 0.7, 0.9, 1, 1]) }),
  soft: 0.35,
});
// quick: into the jump and its landing, whose own tail is over in a third of a second and must show
export const BLEND = Object.freeze({ time: 0.12, quick: 0.05, done: 1, speedJump: 0.9 });

const STATES = new Set(['follow', 'stalk', 'perch', 'requestPet', 'nap', 'groom', 'sniff', 'land', 'pounce', 'stretch', 'scared', 'wade', 'swim']);
const N = 5, ROOT = 0, PX = 1, PY = PX + N, STRETCH = PY + N, LEN = STRETCH + 1; // the channels: the root's lift, each link's bend and turn, the links' length (taillay.js)
const WATCHES = new Set(['follow', 'perch', 'requestPet']); // where she may watch: standing still, or sitting

/** @typedef {import('./watchtip.js').Tip & { t: number, key: string, speed: number, stream: number, greet: number, quiver: number, since: number, landAt: number, last: Float64Array, off: Float64Array, cur: Float64Array }} TailRecord */

/** @param {number} v @param {number} m */
const clamp = (v, m) => (v < -m ? -m : v > m ? m : v);

/** @param {import('three').Object3D} cat @param {Float64Array} out */
function read(cat, out) {
  const { tail, tailPivots } = cat.userData.parts;
  out[ROOT] = tail.rotation.x;
  out[STRETCH] = tail.userData.stretch || 1;
  for (let i = 0; i < N; i++) { out[PX + i] = tailPivots[i].rotation.x; out[PY + i] = tailPivots[i].rotation.y; }
}
/** @param {import('three').Object3D} cat @param {Float64Array} v */
function write(cat, v) {
  const { tail, tailPivots } = cat.userData.parts;
  tail.rotation.x = v[ROOT];
  stretchTail(tail, tailPivots, v[STRETCH]);
  for (let i = 0; i < N; i++) { tailPivots[i].rotation.x = v[PX + i]; tailPivots[i].rotation.y = v[PY + i]; }
}

// Blend the links' bends toward a carriage given as each link's lift above level (a link's lift is minus the sum of
// the bends from the root to it).
/** @param {Float64Array} v @param {readonly number[]} lift @param {number} w */
function carriage(v, lift, w) {
  let below = -v[ROOT];
  for (let i = 0; i < N; i++) {
    v[PX + i] += (below - lift[i] - v[PX + i]) * w;
    below = lift[i];
  }
}

/** The turn's own counterweight on link i (cat/turn.js bend), which the streaming carriage must not damp. @param {import('three').Object3D} cat @param {number} i @param {boolean} reducedMotion */
function turnSwing(cat, i, reducedMotion) {
  const r = cat.userData.turn;
  return r?.on ? clamp(r.tail, TURN.tailMax) * (reducedMotion ? TURN.soft : 1) * (TURN.tailShare[i] ?? 0) : 0;
}

/** The mood's own changes to the tail, on v (the pose's tail). @param {import('three').Object3D} cat @param {TailRecord} r @param {string} state @param {number} t @param {boolean} reducedMotion */
function mood(cat, r, state, t, reducedMotion) {
  const v = r.cur, T = TAIL_LIFE, k = reducedMotion ? T.soft : 1;
  const seed = cat.userData.idleSeed ?? 0, bt = idleClock(cat, t);
  if (state === 'follow' && r.stream > 1e-3) {
    const w = r.stream;
    carriage(v, T.stream, w);
    for (let i = 0; i < N; i++) {
      const turn = turnSwing(cat, i, reducedMotion);
      v[PY + i] = turn + (v[PY + i] - turn) * (1 - (1 - (reducedMotion ? T.hookKeepSoft : T.hookKeep)) * w) + T.streamSweep[i] * w + T.wave.amp * k * w * (i / (N - 1)) * Math.sin(bt * T.wave.freq - i * T.wave.lag);
    }
  }
  if (state === 'follow' && r.greet > 1e-3) {
    const w = r.greet;
    carriage(v, T.greet, w);
    for (let i = 0; i < N; i++) v[PY + i] += (T.greetHook[i] - v[PY + i]) * w;
    if (r.quiver > 0 && !reducedMotion) {
      const Q = T.quiver, s = Q.amp * w * r.quiver * Math.sin(2 * Math.PI * Q.freq * bt);
      for (let i = 0; i < N; i++) v[PY + i] += s * Q.share[i];
    }
  }
  if (state === 'stalk' && !reducedMotion) {
    const S = T.stalk, u = slotEvent(seed, SALTS.tailFlick, S.every, S.p, /** @type {number[]} */ (S.dur), t);
    if (u >= 0) {
      const s = S.amp * Math.sin(Math.PI * u) * Math.sin(Math.PI * 4 * u) * (eventValues()[0] < 0.5 ? -1 : 1);
      v[PY + N - 1] += s;
      v[PY + N - 2] += 0.4 * s;
    }
  }
  if (state === 'follow') watchTip(r, v, PY + N - 1, seed, t); // standing; the sit states swing after the write (watchLay)
  const since = t - r.landAt;
  if (since >= 0 && since < T.land.last) {
    const L = T.land, s = k * Math.exp(-since / L.decay) * Math.sin(since * L.freq) * Math.min(1, (L.last - since) / 0.2);
    for (let i = 0; i < N; i++) v[PY + i] += L.amp * s * L.share[i];
    v[PX] += L.dip * s;
  }
  const rub = cat.userData.flankRub; // the flank rub's curl round a friend (cat/flankrub.js; its share already holds reduced motion)
  if (rub?.tail > 0 && (state === 'follow' || state === 'perch')) {
    v[ROOT] -= RUB.tail.lift * rub.tail;
    for (let i = 0; i < N; i++) v[PY + i] -= rub.side * RUB.tail.curl[i] * rub.tail;
  }
}

// The lazy swish of a sitting or lying tail. Each link turns about the UPRIGHT (not its own tilted axis, which would
// dip the lying tail into the ground), so every point keeps the height the pose gave it; outward only (uncurling from
// round the paws, never into the body), a slow rise and fall that never repeats exactly.
const _q = new THREE.Quaternion(), _turn = new THREE.Quaternion(), _up = new THREE.Vector3();
/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion @param {number} w */
function swish(cat, state, t, reducedMotion, w) {
  const T = TAIL_LIFE, S = state === 'nap' ? T.swish.lie : state === 'perch' || state === 'requestPet' ? T.swish.sit : null;
  if (!S) return;
  const { tail, tailPivots } = cat.userData.parts;
  const bt = idleClock(cat, t);
  const size = w * (reducedMotion ? T.soft : 1) * (0.75 + 0.25 * drift(cat.userData.idleSeed ?? 0, SALTS.tailSwish, 7.3, t));
  _q.copy(tail.quaternion);
  for (let i = 0; i < N; i++) {
    const p = tailPivots[i], a = S.share[i] * size * (0.5 - 0.5 * Math.cos(bt * S.freq - i * 0.45));
    if (a) p.quaternion.premultiply(_turn.setFromAxisAngle(_up.set(0, 1, 0).applyQuaternion(_turn.copy(_q).invert()), a));
    _q.multiply(p.quaternion);
  }
}

/** While sitting down or getting up (cat/sitdown.js) the tail is drawn there: nothing of its own to fade, the swish eases in after. @param {import('three').Object3D} cat */
export function holdTail(cat) {
  const r = /** @type {TailRecord | undefined} */ (cat.userData.tailLife);
  if (!r) return;
  r.off.fill(0);
  r.since = 0;
  read(cat, r.last);
}

/** The tail was drawn again over the mood (cat/tailwrap.js): a change of pose is carried on from there. @param {import('three').Object3D} cat */
export function drawnTail(cat) {
  const r = /** @type {TailRecord | undefined} */ (cat.userData.tailLife);
  if (r) read(cat, r.last);
}

/** The tail's mood, after pose() and its fits. @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function tailLife(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds || !(parts.tailPivots?.length >= N)) return;
  let r = /** @type {TailRecord | undefined} */ (ud.tailLife);
  const key = state === 'follow' && moveSpeed > 0.1 ? 'walk' : state;
  if (!r) {
    // the first frame is the pose's own (a freshly built cat measured or posed once looks as it always did)
    r = ud.tailLife = { t, key, speed: moveSpeed, stream: 0, greet: 0, quiver: 0, since: BLEND.done, landAt: -1e9, p: 0, watch: 0, slot: NaN, at: 0, play: false, side: 1, freq: 0, last: new Float64Array(LEN), off: new Float64Array(LEN), cur: new Float64Array(LEN) };
    read(cat, r.last);
    return;
  }
  const dt = t - r.t;
  const jumped = !(dt >= 0 && dt <= 0.25); // a clock jump (a new place, a cat back in view): nothing to carry over
  const streamTo = state === 'follow' ? trotShare(moveSpeed) : 0;
  const to = ud.approach ?? 0; // the friend she is walking up to: how far off (cat/headlife.js)
  const greetTo = state === 'follow' && (to > 0 || (moveSpeed <= 0.1 && ud.greeting)) ? 1 : 0;
  const near = state === 'follow' && moveSpeed > 0.1 && to > 0 && to <= TAIL_LIFE.quiver.from;
  const changed = !jumped && (key !== r.key || Math.abs(moveSpeed - r.speed) > BLEND.speedJump);
  if (jumped) { r.stream = streamTo; r.greet = greetTo; r.quiver = 0; r.since = BLEND.done; r.landAt = -1e9; }
  else {
    const e = 1 - Math.exp(-dt / TAIL_LIFE.ease);
    r.stream += (streamTo - r.stream) * e;
    r.greet += (greetTo - r.greet) * e;
    r.since += dt;
    r.quiver = near ? Math.min(1, r.quiver + dt / TAIL_LIFE.quiver.rise) : Math.max(0, r.quiver - dt / TAIL_LIFE.quiver.fall);
    if (state === 'land' && r.key !== 'land') r.landAt = t;
  }
  // a carriage belongs to the follow: leaving it, the blend below carries the tail on from where it was drawn
  if (state !== 'follow') { r.stream = 0; r.greet = 0; r.quiver = 0; }
  if (jumped || reducedMotion || !WATCHES.has(state) || moveSpeed > 0.1 || ud.tailWrap?.p > 0) watchStop(r); // (nor while her tail lies over her paws: tailwrap.js)
  else watchStep(r, ud.watching, ud.idleSeed ?? 0, t, dt);
  r.t = t;
  r.key = key;
  r.speed = moveSpeed;
  if (!STATES.has(state)) { r.since = BLEND.done; read(cat, r.last); return; }
  read(cat, r.cur);
  mood(cat, r, state, t, reducedMotion);
  if (changed) {
    for (let i = 0; i < LEN; i++) r.off[i] = r.last[i] - r.cur[i];
    r.since = 0;
  }
  if (r.since < BLEND.done) {
    const x = r.since / (state === 'pounce' || state === 'land' ? BLEND.quick : BLEND.time), f = (1 + x) * Math.exp(-x);
    for (let i = 0; i < LEN; i++) r.cur[i] += r.off[i] * f;
  }
  write(cat, r.cur);
  swish(cat, state, t, reducedMotion, Math.min(1, r.since / BLEND.done) * (1 - r.watch)); // eases in after a change of pose; the watching tip takes its place
  if (state === 'perch' || state === 'requestPet') watchLay(r, parts.tail, parts.tailPivots, ud.idleSeed ?? 0, t, Math.min(1, r.since / BLEND.done));
  read(cat, r.last);
}
