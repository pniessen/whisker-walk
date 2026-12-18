// SITTING DOWN AND GETTING UP (cat motion, 2026-12-09). Look only.
//
// The sit was a pose switched on in one frame. Now the change of pose takes SIT_MOVE.down / up seconds:
//   sitting down   the hind legs fold first, the rump drops while the chest stays up, each front paw takes a small
//                  adjusting step back under her, and the tail comes round the paws last;
//   getting up     the weight goes forward, the rump comes up, the tail lifts. She walks off at once: nothing waits.
//
// HOW. pose() and its fits write today's pose, as ever. This runs after them (cat/catlife.js bodyLook) and draws each
// part part-way from where it was DRAWN last frame toward where the pose has just put it, each group of parts on its
// own window of the move (SIT_MOVE.downAt / upAt). So the end poses are exactly today's (the layer then writes
// nothing), a move that turns back half way starts from what is on screen, and anything the pose itself moves (a
// walk's legs and bob) carries on underneath. The shapes that were swapped in one frame (the folding legs, the
// sitting chest, the neck's dip, a coat or a cape laid over the haunch, the wings' stand) are mixed the same way.
//
// It gets out of the way: any pose but a stand or a sit (a jump, a scare, a nap, a fight, the water), or her moving
// while the pose still says sit, drops the move in that same frame. A clock jump, or a pose changed twice at one
// time, switches as before.
//
// Her place, heading and speed are never read or written. The soft bumps against people (playermove.js) read her
// head and body: userData.drawnShift lets them read the pose's own, so they are exactly as they were.
// Cats with folds only (not Hagrid). Reduced motion: one short plain blend (SIT_MOVE.soft), no step, no weight shift.
// A record per cat (userData.sitMove) and a cape's blend cloth are made once; nothing is allocated per frame.

import * as THREE from 'three';
import { NECK, TAIL } from './torso.js';
import { placePaw } from './limbs.js';
import { stretchTail } from './taillay.js';
import { flutterWings, WING_FLUTTER } from './animator.js';
import { holdTail } from './taillife.js';
import { idleClock } from './idlelife.js';
import { OLD } from './oldcat.js';
import { oldCatOn } from '../oldcatflag.js';

// The groups of parts, each with its own window [from, to] of the move (shares of its time).
const HIND = 0, PITCH = 1, DROP = 2, CHEST = 3, HEAD = 4, FRONT_L = 5, FRONT_R = 6, TAIL_LIE = 7, TAIL_ROUND = 8;

export const SIT_MOVE = Object.freeze({
  down: 0.6, up: 0.45, soft: 0.18, // s
  upLeast: 0.6, // a move turned back early takes at least this share of `up`
  moving: 0.3, // m/s: faster than this while the pose still says sit, the move is dropped
  gap: 0.25, // s: a longer gap between frames switches, as before
  // [hind legs, the back's pitch, the body's height, chest and neck, head, front left, front right,
  //  the tail lowered or raised (its bends), the tail swung round (its turns)]
  downAt: Object.freeze([[0, 0.5], [0.12, 0.7], [0.18, 0.78], [0.14, 0.74], [0.2, 0.82], [0.4, 0.68], [0.56, 0.84], [0.08, 0.9], [0.38, 1]]),
  upAt: Object.freeze([[0.18, 0.84], [0, 0.66], [0.2, 0.84], [0.08, 0.74], [0, 0.6], [0, 0.5], [0.12, 0.62], [0, 1], [0, 0.92]]),
  lickDown: Object.freeze([0, 0.62]), // from the groom: the licking paw's own way down
  tailFloor: 0.03, // m: part-way, no link of the tail goes lower than this (its centre line)
  step: 0.6, // a front paw's lift as it steps (stride.js's bend, 0..1)
  weight: Object.freeze({ pitch: 0.11, head: Object.freeze([-0.025, -0.035]), at: Object.freeze([0, 0.9]) }), // getting up: nose down a touch, the head down and forward
  tailUp: 0.45, // getting up: the tail's root lifts (rad)
});

const SITS = new Set(['perch', 'requestPet']);
const STANDS = new Set(['follow', 'groom', 'sniff']);

/** @param {number} x */
const clamp01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
/** @param {number} x */
const smooth = (x) => x * x * (3 - 2 * x);
/** @param {readonly number[]} w @param {number} u */
const part = (w, u) => smooth(clamp01((u - w[0]) / (w[1] - w[0])));
/** warp elapsed time to include a held pause @param {number} el @param {number} dur */
function warpElapsed(el, dur) {
  const pauseStart = dur * OLD.pauseAt;
  const pauseDuration = dur * OLD.pauseShare;
  if (el < pauseStart) return el;
  if (el < pauseStart + pauseDuration) return pauseStart;
  const after = el - pauseStart - pauseDuration;
  return pauseStart + (after / (dur - pauseStart - pauseDuration)) * (dur - pauseStart);
}

/** @typedef {import('three').Object3D} Obj */
/** @typedef {{ t: number, sit: boolean, family: boolean, on: boolean, el: number, dur: number, plain: boolean, from: Float64Array, drawn: Float64Array, to: Float64Array,
 *   group: Uint8Array, items: Obj[], kids: number, amt: number[], amt0: number[], shift: (k: number) => void }} SitRecord */

// The amounts mixed in the shapes: the hind legs' sit fold, the chest and neck, the back's pitch, the licking paw.
const A_HIND = 0, A_CHEST = 1, A_PITCH = 2, A_LICK = 3;
/** @param {number[]} out @param {string} state */
function targets(out, state) {
  const sit = SITS.has(state) ? 1 : 0;
  out[A_HIND] = sit; out[A_CHEST] = sit; out[A_PITCH] = sit; out[A_LICK] = state === 'groom' ? 1 : 0;
}

// ---- the channels: every number of the pose the move draws part-way ----
const _inv = new THREE.Matrix4(), _v = new THREE.Vector3();
const FIXED = 15 + 6 + 4 * 6 + 11 + 3 + 1; // body 9, head 6, underside 6, legs 24, tail's turns 11, tail's root 3, its links' length 1

/** @param {Obj} cat @returns {number[]} the group of each channel */
function groupsOf(cat) {
  const g = [DROP, DROP, DROP, PITCH, PITCH, PITCH, PITCH, PITCH, PITCH]; // body position; rotation and scale
  g.push(HEAD, HEAD, HEAD, HEAD, HEAD, HEAD);
  for (let i = 0; i < 6; i++) g.push(CHEST);
  for (const leg of [FRONT_L, FRONT_R, HIND, HIND]) for (let i = 0; i < 6; i++) g.push(leg);
  g.push(TAIL_LIE); // the tail: its root's lift, then each link's bend and turn
  for (let i = 0; i < 5; i++) g.push(TAIL_LIE, TAIL_ROUND);
  g.push(DROP, DROP, DROP); // the root rides the rump
  g.push(TAIL_ROUND); // the links' length: a tail wrapped round the paws is longer (tailwrap.js)
  for (let i = 0; i < itemsOf(cat).length; i++) g.push(DROP);
  return g;
}
// What else hangs on the cat itself and drops with a crouch (animator.js fitLongLegs). Balloons float on their own.
/** @param {Obj} cat */
function itemsOf(cat) {
  const { body, head, tail, legs } = cat.userData.parts;
  return cat.children.filter((c) => c !== body && c !== head && c !== tail && !legs.includes(c) && c.userData.liftY !== undefined && !c.userData.float);
}

/** @param {Float64Array} a @param {number} n @param {THREE.Vector3 | THREE.Euler} v */
function get3(a, n, v) { a[n] = v.x; a[n + 1] = v.y; a[n + 2] = v.z; return n + 3; }

/** @param {Obj} cat @param {SitRecord} r @param {Float64Array} a */
function read(cat, r, a) {
  const { body, head, tail, tailPivots, legs, underside } = cat.userData.parts;
  let n = get3(a, 0, body.position);
  n = get3(a, n, body.rotation); n = get3(a, n, body.scale);
  n = get3(a, n, head.position); n = get3(a, n, head.rotation);
  if (underside) { n = get3(a, n, underside.position); n = get3(a, n, underside.scale); } else n += 6;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i];
    n = get3(a, n, leg.position);
    a[n++] = leg.rotation.x; a[n++] = leg.rotation.z; a[n++] = leg.scale.y;
  }
  a[n++] = tail.rotation.x;
  for (let i = 0; i < 5; i++) { a[n++] = tailPivots[i].rotation.x; a[n++] = tailPivots[i].rotation.y; }
  body.updateMatrix(); // the tail's root, in the body's own frame
  n = get3(a, n, _v.copy(tail.position).applyMatrix4(_inv.copy(body.matrix).invert()));
  a[n++] = tail.userData.stretch || 1;
  for (let i = 0; i < r.items.length; i++) a[n++] = r.items[i].position.y;
}

/** @param {Obj} cat @param {SitRecord} r @param {Float64Array} a */
function write(cat, r, a) {
  const { body, head, tail, tailPivots, legs, underside } = cat.userData.parts;
  body.position.set(a[0], a[1], a[2]); body.rotation.set(a[3], a[4], a[5]); body.scale.set(a[6], a[7], a[8]);
  head.position.set(a[9], a[10], a[11]); head.rotation.set(a[12], a[13], a[14]);
  let n = 15;
  if (underside) { underside.position.set(a[n], a[n + 1], a[n + 2]); underside.scale.set(a[n + 3], a[n + 4], a[n + 5]); }
  n += 6;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i];
    leg.position.set(a[n], a[n + 1], a[n + 2]);
    leg.rotation.x = a[n + 3]; leg.rotation.z = a[n + 4]; leg.scale.y = a[n + 5];
    n += 6;
  }
  tail.rotation.x = a[n++];
  for (let i = 0; i < 5; i++) { tailPivots[i].rotation.x = a[n++]; tailPivots[i].rotation.y = a[n++]; }
  body.updateMatrix();
  tail.position.copy(_v.set(a[n], a[n + 1], a[n + 2]).applyMatrix4(body.matrix));
  n += 3;
  stretchTail(tail, tailPivots, a[n++]);
  for (let i = 0; i < r.items.length; i++) r.items[i].position.y = a[n++];
}

// Part-way between two lying and raised curves a link can dip under the ground: each such link is tipped up, root
// first, about the level axis across it, until its far end is back on the floor.
const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _lift = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
/** @param {Obj} cat */
function overGround(cat) {
  const { tail, tailPivots } = cat.userData.parts;
  const floor = SIT_MOVE.tailFloor + 0.02 * (cat.userData.base.tailPlume ?? 0); // a plume is fatter
  tail.updateMatrix();
  _m.copy(tail.matrix);
  for (let i = 0; i < 5; i++) {
    const p = tailPivots[i];
    p.updateMatrix();
    _a.setFromMatrixPosition(p.matrix).applyMatrix4(_m); // the link's near end, cat frame
    _b.set(0, 0, TAIL.LINK * (tail.userData.stretch || 1)).applyMatrix4(p.matrix).applyMatrix4(_m); // and its far end
    const low = floor - _b.y;
    if (low > 0) {
      _b.sub(_a);
      const len = _b.length(), level = Math.hypot(_b.x, _b.z);
      if (level > 1e-6) {
        const turn = Math.asin(Math.min(1, (_b.y + low) / len)) - Math.asin(Math.max(-1, _b.y / len));
        _m.decompose(_s, _q, _a);
        _s.set(-_b.z / level, 0, _b.x / level).applyQuaternion(_qi.copy(_q).invert()); // the level axis, in the parent's frame
        p.quaternion.premultiply(_lift.setFromAxisAngle(_s, turn));
        p.updateMatrix();
      }
    }
    _m.multiply(p.matrix);
  }
}

// ---- the shapes ----
/** @param {THREE.BufferAttribute | THREE.InterleavedBufferAttribute} attr */
const arr = (attr) => /** @type {Float32Array} */ (attr.array);

// out[at ..] = a + (b - a) k, each end exactly its own.
/** @param {ArrayLike<number>} a @param {ArrayLike<number>} b @param {number} k @param {Float32Array} out @param {number} [at] */
function mix(a, b, k, out, at = 0) {
  if (k <= 0) { out.set(a, at); return; }
  if (k >= 1) { out.set(b, at); return; }
  for (let i = 0; i < a.length; i++) out[at + i] = a[i] + (b[i] - a[i]) * k;
}
/** @param {Float32Array} n */
function unit(n) {
  for (let i = 0; i < n.length; i += 3) {
    const L = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= L; n[i + 1] /= L; n[i + 2] /= L;
  }
}

// A leg's limb: standing, plus `bend` of its stride's swing shape (stride.js), plus `k` of its fold `kind`. The paw
// and whatever is hung after it move with both. The stride's cache is cleared, so its next frame writes afresh.
const _move = new THREE.Vector3(), _fold = new THREE.Vector3();
/** @param {Obj} leg @param {number} bend @param {string | null} kind @param {number} k */
function writeLeg(leg, bend, kind, k) {
  const ud = leg.userData, st = ud.folds.stand, s = ud.stride, f = (kind && ud.folds[kind]) || st;
  const geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  const P = arr(geo.attributes.position), N = arr(geo.attributes.normal);
  for (let i = 0; i < P.length; i++) {
    P[i] = st.pos[i] + (s.pos[i] - st.pos[i]) * bend + (f.pos[i] - st.pos[i]) * k;
    N[i] = st.nor[i] + (s.nor[i] - st.nor[i]) * bend + (f.nor[i] - st.nor[i]) * k;
  }
  unit(N);
  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  geo.boundingBox?.copy(st.box).union(f.box).union(s.box);
  _move.subVectors(s.paw, st.paw).multiplyScalar(bend).add(_fold.subVectors(f.paw, st.paw).multiplyScalar(k));
  placePaw(leg, _move, s.pawRotX * bend + f.pawRotX * k, false);
  if (f.col && st.col) { mix(st.col, f.col, k, arr(geo.attributes.color)); geo.attributes.color.needsUpdate = true; ud.col = null; }
  s.w = NaN;
}
// The leg as its pose has it. A standing leg's points were rewritten by stride.js this frame (writeLeg cleared its
// cache); a folded one is written only when its fold changes, so it is put back here.
/** @param {Obj} leg */
function settleLeg(leg) {
  const ud = leg.userData, st = ud.folds.stand, f = ud.folds[ud.fold] ?? st;
  const geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  if (ud.fold !== 'stand' && ud.fold !== 'ease') { // 'ease': this frame's blend (cat/napease.js, stretchease.js) stays
    arr(geo.attributes.position).set(f.pos); arr(geo.attributes.normal).set(f.nor);
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    geo.boundingBox?.copy(f.box);
    placePaw(leg, _move.subVectors(f.paw, st.paw), f.pawRotX, !!f.lie);
  }
  const col = f.col ?? st.col;
  if (col && col !== ud.col) { arr(geo.attributes.color).set(col); geo.attributes.color.needsUpdate = true; ud.col = col; }
}

// The sitting chest's own points (animator.js sinkChest keeps both shapes the first time a cat sits).
/** @param {Obj} cat @param {number} k */
function chest(cat, k) {
  const { underside } = cat.userData.parts;
  const kept = underside?.userData.sit;
  if (!kept) return;
  const geo = /** @type {THREE.Mesh} */ (underside).geometry;
  const { position, normal, color } = geo.attributes;
  const { spans, rest, sat } = kept;
  for (let s = 0; s < spans.length; s++) {
    const at = spans[s][0] * 3;
    mix(rest[s].pos, sat[s].pos, k, arr(position), at);
    mix(rest[s].nor, sat[s].nor, k, arr(normal), at);
    mix(rest[s].col, sat[s].col, k, arr(color), at);
  }
  position.needsUpdate = true; normal.needsUpdate = true; color.needsUpdate = true;
  geo.userData.resend = true; // the neck's own write must not narrow this one (neck.js layNeck)
}

// A cape's cloth changes geometry for the sit: part-way it wears a cloth of its own, made once, freed with the cat's.
/** @param {THREE.Mesh} piece */
function blendCloth(piece) {
  let g = /** @type {THREE.BufferGeometry | undefined} */ (piece.userData.sitBlend);
  if (g) return g;
  const stand = /** @type {THREE.BufferGeometry} */ (piece.userData.capeGeo.stand);
  const made = (g = piece.userData.sitBlend = stand.clone());
  made.boundingSphere = null;
  let gone = false;
  const both = () => { if (gone) return; gone = true; made.dispose(); stand.dispose(); };
  made.addEventListener('dispose', both);
  stand.addEventListener('dispose', both);
  return made;
}

// Coats and capes between standing and laid over the sitting haunch (drape.js; animator.js wearClothes).
/** @param {Obj} body @param {number} k */
function cloth(body, k) {
  for (let i = 0; i < body.children.length; i++) {
    const piece = /** @type {THREE.Mesh} */ (body.children[i]), ud = piece.userData, d = ud.drape, pair = ud.capeGeo;
    if (!d && !pair) continue;
    const fit = d?.fit('sit');
    if (pair) {
      const g = blendCloth(piece), a = pair.stand.attributes, b = pair.sit.attributes;
      mix(a.position.array, fit ? fit.pos : b.position.array, k, arr(g.attributes.position));
      mix(a.normal.array, fit ? fit.nor : b.normal.array, k, arr(g.attributes.normal));
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
      g.computeBoundingSphere();
      piece.geometry = g;
    } else if (fit && d.worn !== 'loaf') {
      // a nap's fit is worked out from the cloth as built, once: do that now, never from a cloth left part-way
      if (!ud.sitReady) { ud.sitReady = true; layMix(fit, 0); d.fit('loaf'); }
      layMix(fit, k);
    }
  }
}
/** @param {{ geo: THREE.BufferGeometry, pos: Float32Array, nor: Float32Array, rest: { pos: Float32Array, nor: Float32Array } }} fit @param {number} k */
function layMix(fit, k) {
  const { position, normal } = fit.geo.attributes;
  mix(fit.rest.pos, fit.pos, k, arr(position));
  mix(fit.rest.nor, fit.nor, k, arr(normal));
  position.needsUpdate = true; normal.needsUpdate = true;
}

// The wings stand against the back's pitch as it is now (animator.js flutterWings; its sit lift eased in with it).
/** @param {Obj} cat @param {number} t @param {boolean} reducedMotion @param {number} k */
function wings(cat, t, reducedMotion, k) {
  const { body } = cat.userData.parts;
  flutterWings(body, idleClock(cat, t), reducedMotion, k > 0);
  if (!(k > 0)) return;
  for (let i = 0; i < body.children.length; i++) {
    const pivot = body.children[i];
    if (pivot.userData.wingPivot && body.rotation.x) pivot.children[0].position.y -= (1 - k) * WING_FLUTTER.sitLift;
  }
}

// Everything back as the pose has it (the move is over, or something else has taken over this frame).
/** @param {Obj} cat @param {SitRecord} r */
function end(cat, r) {
  if (!r.on) return;
  r.on = false;
  const { body, legs, underside } = cat.userData.parts;
  for (let i = 0; i < 4; i++) settleLeg(legs[i]);
  if (underside?.userData.sit) chest(cat, underside.userData.sunk ? 1 : 0);
  for (let i = 0; i < body.children.length; i++) {
    const ud = body.children[i].userData, d = ud.drape;
    if (!d || ud.capeGeo || d.worn === 'loaf') continue;
    const fit = d.fit('sit');
    if (fit) layMix(fit, d.worn === 'sit' ? 1 : 0);
  }
  cat.userData.sitDip = null;
  cat.userData.drawnShift = null;
}

// The move at share u of its time: every channel, then the shapes.
/** @param {Obj} cat @param {SitRecord} r @param {number} u @param {number} t @param {boolean} reducedMotion */
function draw(cat, r, u, t, reducedMotion) {
  const at = r.sit ? SIT_MOVE.downAt : SIT_MOVE.upAt;
  const plain = r.plain, whole = smooth(clamp01(u));
  read(cat, r, r.to);
  const { from, to, drawn, group } = r;
  for (let i = 0; i < drawn.length; i++) drawn[i] = to[i] + (from[i] - to[i]) * (1 - (plain ? whole : part(at[group[i]], u)));
  if (!r.sit && !plain) {
    const W = SIT_MOVE.weight;
    const lean = r.amt0[A_PITCH] * Math.sin(Math.PI * part(W.at, u));
    drawn[3] -= W.pitch * lean; // nose down: the weight goes forward and the rump comes up
    drawn[10] += W.head[0] * lean;
    drawn[11] += W.head[1] * lean;
    drawn[45] -= SIT_MOVE.tailUp * lean; // the tail's root lifts
  }
  write(cat, r, drawn);
  overGround(cat);
  const a = r.amt, a0 = r.amt0, goal = r.sit ? 1 : 0;
  a[A_HIND] = a0[A_HIND] + (goal - a0[A_HIND]) * (plain ? whole : part(at[HIND], u));
  a[A_CHEST] = a0[A_CHEST] + (goal - a0[A_CHEST]) * (plain ? whole : part(at[CHEST], u));
  a[A_PITCH] = a0[A_PITCH] + (goal - a0[A_PITCH]) * (plain ? whole : part(at[PITCH], u));
  a[A_LICK] = a0[A_LICK] * (1 - (plain ? whole : part(SIT_MOVE.lickDown, u)));
  const { legs, body } = cat.userData.parts;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], ud = leg.userData;
    const walk = ud.fold === 'stand' ? ud.stride.w || 0 : 0; // the walk's own bend this frame (stride.js)
    if (i >= 2) { writeLeg(leg, walk, 'sit', a[A_HIND]); continue; }
    const s = r.sit && !plain ? part(at[FRONT_L + i], u) : 0; // the front paws' adjusting step, left then right
    writeLeg(leg, Math.min(1, walk + SIT_MOVE.step * Math.sin(Math.PI * s)), i === 1 ? 'lick' : null, i === 1 ? a[A_LICK] : 0);
  }
  chest(cat, a[A_CHEST]);
  cloth(body, a[A_HIND]); // laid over the haunch as the haunch comes
  wings(cat, t, reducedMotion, a[A_PITCH]);
  cat.userData.sitDip = NECK.SIT_DIP * a[A_CHEST];
  holdTail(cat);
  cat.userData.drawnShift = r.shift;
}

// The head and body moved by k times what the move added to the pose (-1: back to the pose's own; 1: drawn again).
/** @param {Obj} cat @param {SitRecord} r @param {number} k */
function shift(cat, r, k) {
  const { body, head } = cat.userData.parts;
  add(body.position, r, 0, k); add(body.rotation, r, 3, k); add(body.scale, r, 6, k); add(head.position, r, 9, k); add(head.rotation, r, 12, k);
}
/** @param {THREE.Vector3 | THREE.Euler} v @param {SitRecord} r @param {number} i @param {number} k */
function add(v, r, i, k) {
  const d = r.drawn, p = r.to;
  v.set(v.x + k * (d[i] - p[i]), v.y + k * (d[i + 1] - p[i + 1]), v.z + k * (d[i + 2] - p[i + 2]));
}

/** @param {Obj} cat @param {number} t @returns {SitRecord} */
function record(cat, t) {
  const items = itemsOf(cat), n = FIXED + items.length;
  const r = /** @type {SitRecord} */ ({
    t, sit: false, family: false, on: false, el: 0, dur: 1, plain: false, from: new Float64Array(n), drawn: new Float64Array(n), to: new Float64Array(n),
    group: Uint8Array.from(groupsOf(cat)), items, kids: cat.children.length, amt: [0, 0, 0, 0], amt0: [0, 0, 0, 0],
  });
  r.shift = (k) => shift(cat, r, k);
  return (cat.userData.sitMove = r);
}

/** Sitting down and getting up, after pose(), its fits and the tail's mood. @param {Obj} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function sitMove(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds || !(parts.tailPivots?.length >= 5)) return;
  const sit = SITS.has(state), family = sit || STANDS.has(state);
  let r = /** @type {SitRecord | undefined} */ (ud.sitMove);
  if (r && r.kids !== cat.children.length) { end(cat, r); r = undefined; } // something put on or taken off her
  const first = !r;
  if (!r) r = record(cat, t);
  const dt = t - r.t;
  r.t = t;
  const free = family && !first && dt >= 0 && dt <= SIT_MOVE.gap && !(sit && moveSpeed > SIT_MOVE.moving);
  if (!free) end(cat, r);
  else if (sit !== r.sit && r.family) {
    if (dt > 0) {
      r.from.set(r.drawn);
      for (let i = 0; i < r.amt.length; i++) r.amt0[i] = r.amt[i];
      r.on = true;
      r.el = 0;
      r.plain = reducedMotion;
      const elder = ud.elder === true && oldCatOn();
      r.dur = reducedMotion ? SIT_MOVE.soft : sit ? (elder ? OLD.sitDown : SIT_MOVE.down) : (elder && r.amt[A_PITCH] > 0 ? OLD.sitUp : SIT_MOVE.up * Math.max(SIT_MOVE.upLeast, r.amt[A_PITCH]));
    } else end(cat, r);
  }
  r.sit = sit;
  r.family = family;
  if (r.on) {
    r.el += dt;
    if (r.el < r.dur) {
      const elder = ud.elder === true && oldCatOn() && !r.plain;
      const warpedEl = elder ? warpElapsed(r.el, r.dur) : r.el;
      draw(cat, r, warpedEl / r.dur, t, reducedMotion);
      return;
    }
    end(cat, r);
  }
  targets(r.amt, state);
  if (family) read(cat, r, r.drawn); // what she shows now: where the next move starts
}
