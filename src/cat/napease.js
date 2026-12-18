// THE NAP IS SETTLED INTO AND GOT UP FROM (cat motion, look only; installed with the cat's life, catlife.js).
// animator.js draws the 'nap' state as the whole loaf in one frame (torso.js NAP: the drop, the squash, the pitch, the hind legs
// out, the head laid on the paws, the tail round). This keeps one number per cat, how far into the loaf she is (p, 0 = the pose
// she came from, 1 = the loaf), moving toward 1 over 0.9 s while the state is 'nap' and back toward 0 over 0.5 s once it is not.
// Every joint is blended between the loaf's own written values and the other pose's by its own window of p, so the front end
// lowers first (front legs), the body and chest settle, the hind legs fold out, and the head comes down last with the tail laid
// round; the way up is the same run backwards, so the head lifts first, then the chest, then she stands. Both ends are exactly
// what the pose writes (p = 1: today's loaf; p = 0: the other pose), so nothing snaps, a flip of idle/nap/idle goes on from where
// it was, and the body's place, the cat group and the cached boxes are never touched. Whatever the other pose is (the stretch that
// follows a nap, a sit, a groom) is read from what it writes, never named. A cat whose first frame is a nap (a remote cat, a den
// loaf), Hagrid (no folds) and reduced motion keep today's one-frame switch.
// Runs after the pose and the stretch eases (napEase); the tail's root, which rides the body later, is eased by napRoot once it is
// carried (called from catlife.js bodyLook). Allocates only on a cat's first frame and in a leg's first blend.
import * as THREE from 'three';
import { FOLDS, placePaw } from './limbs.js';
import { stretchTail } from './taillay.js';
import { OLD } from './oldcat.js';
import { oldCatOn } from '../oldcatflag.js';

export const NAP_EASE = Object.freeze({
  inn: 0.9, out: 0.5, // seconds into the loaf, and out of it
  front: Object.freeze([0, 0.5]), body: Object.freeze([0.1, 0.7]), chest: Object.freeze([0.25, 0.75]),
  hind: Object.freeze([0.35, 0.85]), head: Object.freeze([0.3, 0.95]), tail: Object.freeze([0.4, 1]), // each joint's run, in p
});
const smooth = (/** @type {number} */ x) => { const c = x <= 0 ? 0 : x >= 1 ? 1 : x; return c * c * (3 - 2 * c); };
const win = (/** @type {number} */ p, /** @type {readonly number[]} */ w) => smooth((p - w[0]) / (w[1] - w[0]));
const SITS = new Set(['perch', 'requestPet']);

// The record's vector: body pos, rot, scale (0-8); head pos, rot (9-14); legs x4 pos, rot.x (15-30; front 15-22, hind 23-30);
// the chest's scale, drop, aside, neckUp (31-36); the tail's rot, stretch (37-40); each tail link's rot (41-).
const BODY = 0, HEAD = 9, LEGS = 15, HIND = 23, CHEST = 31, TAIL = 37;
/** @typedef {{ pos: Float32Array, nor: Float32Array, kids: Float32Array }} LegShape */
/** @typedef {{ bt: number, p: number, cur: Float64Array, other: Float64Array, loaf: Float64Array, out: Float64Array, kind: string[], rootO: number[], rootL: number[], legs: LegShape[], named: Float32Array[] }} NapRec */

/** @param {THREE.Object3D} cat @param {Float64Array} v */
function read(cat, v) {
  const { body, head, legs, underside, tail, tailPivots } = cat.userData.parts;
  body.position.toArray(v, BODY); v[BODY + 3] = body.rotation.x; v[BODY + 4] = body.rotation.y; v[BODY + 5] = body.rotation.z; body.scale.toArray(v, BODY + 6);
  head.position.toArray(v, HEAD); v[HEAD + 3] = head.rotation.x; v[HEAD + 4] = head.rotation.y; v[HEAD + 5] = head.rotation.z;
  for (let i = 0; i < 4; i++) { legs[i].position.toArray(v, LEGS + i * 4); v[LEGS + i * 4 + 3] = legs[i].rotation.x; }
  const ud = underside?.userData;
  if (underside) { underside.scale.toArray(v, CHEST); v[CHEST + 3] = ud.drop ?? 0; v[CHEST + 4] = ud.aside ?? 0; v[CHEST + 5] = ud.neckUp ?? 0; }
  v[TAIL] = tail.rotation.x; v[TAIL + 1] = tail.rotation.y; v[TAIL + 2] = tail.rotation.z; v[TAIL + 3] = tail.userData.stretch || 1;
  for (let i = 0; i < tailPivots.length; i++) { const r = tailPivots[i].rotation; v[TAIL + 4 + i * 3] = r.x; v[TAIL + 5 + i * 3] = r.y; v[TAIL + 6 + i * 3] = r.z; }
}

/** @param {THREE.Object3D} cat @param {Float64Array} v */
function put(cat, v) {
  const { body, head, legs, underside, tail, tailPivots } = cat.userData.parts;
  body.position.fromArray(v, BODY); body.rotation.set(v[BODY + 3], v[BODY + 4], v[BODY + 5]); body.scale.fromArray(v, BODY + 6);
  head.position.fromArray(v, HEAD); head.rotation.set(v[HEAD + 3], v[HEAD + 4], v[HEAD + 5]);
  for (let i = 0; i < 4; i++) { legs[i].position.fromArray(v, LEGS + i * 4); legs[i].rotation.x = v[LEGS + i * 4 + 3]; }
  if (underside) { underside.scale.fromArray(v, CHEST); underside.userData.drop = v[CHEST + 3]; underside.userData.aside = v[CHEST + 4]; underside.userData.neckUp = v[CHEST + 5]; }
  tail.rotation.set(v[TAIL], v[TAIL + 1], v[TAIL + 2]);
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.set(v[TAIL + 4 + i * 3], v[TAIL + 5 + i * 3], v[TAIL + 6 + i * 3]);
  stretchTail(tail, tailPivots, v[TAIL + 3]);
}

/** @param {Float64Array} out @param {Float64Array} a @param {Float64Array} b @param {number} from @param {number} to @param {number} s */
function mix(out, a, b, from, to, s) { for (let i = from; i < to; i++) out[i] = a[i] + (b[i] - a[i]) * s; }

/** @param {THREE.Object3D} leg @param {Float32Array} out */
function grab(leg, out) {
  for (let j = 0; j < leg.children.length; j++) { const c = leg.children[j]; c.position.toArray(out, j * 7); out[j * 7 + 3] = c.rotation.x; c.scale.toArray(out, j * 7 + 4); }
}
const _mv = new THREE.Vector3();

// A leg part-way between its two named folds (the other pose's, and the loaf): its limb's own vertices and its paw's parts, as
// stretchease.js blendLeg writes one. The pose already wrote one side (the live one, a fold or the stretch's own mid-blend);
// the other is a named fold, put in and read back. applyFold writes the whole fold again next frame (the fold is 'ease' here).
/** @param {THREE.Object3D} leg @param {NapRec} rec @param {number} i @param {boolean} napping @param {number} s */
function blendLeg(leg, rec, i, napping, s) {
  const ud = leg.userData, folds = ud.folds, geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  const P = geo.attributes.position, N = geo.attributes.normal, f = folds[napping ? rec.kind[i] : 'loaf'] ?? folds.stand;
  const live = rec.legs[i] ??= { pos: new Float32Array(P.array.length), nor: new Float32Array(N.array.length), kids: new Float32Array(leg.children.length * 7) };
  const named = rec.named[i] ??= new Float32Array(leg.children.length * 7);
  live.pos.set(P.array); live.nor.set(N.array); grab(leg, live.kids);
  placePaw(leg, _mv.subVectors(f.paw, folds.stand.paw), f.pawRotX, !!f.lie); grab(leg, named);
  const aPos = napping ? f.pos : live.pos, bPos = napping ? live.pos : f.pos, aNor = napping ? f.nor : live.nor, bNor = napping ? live.nor : f.nor;
  const aKid = napping ? named : live.kids, bKid = napping ? live.kids : named;
  for (let k = 0; k < P.array.length; k++) P.array[k] = aPos[k] + (bPos[k] - aPos[k]) * s;
  for (let k = 0; k < N.array.length; k += 3) {
    const x = aNor[k] + (bNor[k] - aNor[k]) * s, y = aNor[k + 1] + (bNor[k + 1] - aNor[k + 1]) * s, z = aNor[k + 2] + (bNor[k + 2] - aNor[k + 2]) * s, L = Math.hypot(x, y, z) || 1;
    N.array[k] = x / L; N.array[k + 1] = y / L; N.array[k + 2] = z / L;
  }
  P.needsUpdate = N.needsUpdate = true;
  /** @type {THREE.Box3} */ (geo.boundingBox).union(f.box);
  for (let j = 0; j < leg.children.length; j++) {
    const c = leg.children[j], o = j * 7, m = (/** @type {number} */ q) => aKid[o + q] + (bKid[o + q] - aKid[o + q]) * s;
    c.position.set(m(0), m(1), m(2)); c.rotation.x = m(3); c.scale.set(m(4), m(5), m(6));
  }
  ud.fold = 'ease';
  if (ud.stride) ud.stride.w = 0;
}

/** @param {THREE.Object3D} cat @param {boolean} nap @param {number} bt @returns {NapRec} */
function makeRec(cat, nap, bt) {
  const n = TAIL + 4 + 3 * cat.userData.parts.tailPivots.length, v = () => new Float64Array(n);
  return { bt, p: nap ? 1 : 0, cur: v(), other: v(), loaf: v(), out: v(), kind: ['stand', 'stand', 'stand', 'stand'], rootO: [NaN, NaN], rootL: [NaN, NaN], legs: [], named: [] };
}

/** @param {THREE.Object3D} cat @param {string} state @param {number} bt the cat's own clock @param {boolean} reducedMotion */
export function napEase(cat, state, bt, reducedMotion) {
  const { legs } = cat.userData.parts;
  if (!legs[0].userData.folds) return;
  const nap = state === 'nap', rec = cat.userData.napRec ??= makeRec(cat, nap, bt);
  const dt = bt - rec.bt;
  rec.bt = bt;
  const elder = cat.userData.elder === true && oldCatOn();
  const innRate = reducedMotion ? NAP_EASE.inn : elder ? OLD.napInn : NAP_EASE.inn;
  const outRate = reducedMotion ? NAP_EASE.out : (elder && SITS.has(state) ? OLD.napOut : NAP_EASE.out);
  if (reducedMotion) rec.p = nap ? 1 : 0;
  else if (nap) rec.p = Math.min(1, rec.p + (dt > 0 ? dt : 0) / innRate);
  else rec.p = Math.max(0, rec.p - (dt > 0 ? dt : 0) / outRate);
  const { cur, other, loaf, out, p } = rec;
  read(cat, cur);
  if (nap) loaf.set(cur);
  else {
    other.set(cur);
    for (let i = 0; i < 4; i++) if (legs[i].userData.fold !== 'ease') rec.kind[i] = legs[i].userData.fold;
  }
  cat.userData.napCrouch = 0;
  if (nap ? p >= 1 : p <= 0) return; // at rest: the pose is exactly what was written
  const a = nap ? other : cur, b = nap ? cur : loaf;
  const front = win(p, NAP_EASE.front), hind = win(p, NAP_EASE.hind), sb = win(p, NAP_EASE.body), sh = win(p, NAP_EASE.head);
  mix(out, a, b, BODY, HEAD, sb);
  mix(out, a, b, HEAD, LEGS, sh);
  // The long-leg fit (animator.js fitLongLegs) lowers the body and head by the leg lift while a folded leg says 'crouch'. Her legs
  // are mid-blend ('ease') here, so it takes napCrouch instead: the loaf's crouch fades in with the body (the other pose's own stays),
  // and the head, which comes down later than the body, is given back what the fit takes off it early.
  const L = cat.userData.base.legLift ?? 0, fo = rec.kind.some((/** @type {string} */ k) => /** @type {Record<string, { crouch?: boolean } | undefined>} */ (FOLDS)[k]?.crouch) ? 1 : 0;
  cat.userData.napCrouch = fo + (1 - fo) * sb;
  out[HEAD + 1] += L * (1 - fo) * (sb - sh);
  mix(out, a, b, LEGS, HIND, front);
  mix(out, a, b, HIND, CHEST, hind);
  mix(out, a, b, CHEST, TAIL, win(p, NAP_EASE.chest));
  mix(out, a, b, TAIL, out.length, win(p, NAP_EASE.tail));
  put(cat, out);
  for (let i = 0; i < 4; i++) blendLeg(legs[i], rec, i, nap, i < 2 ? front : hind); // all four, so none says 'crouch' before its time
}

// The tail's root, once the body has carried it (the nap's rump anchor, the stretch's pitched rump): eased between the other
// pose's and the loaf's by the tail's run. Only y and z, as the ride writes them.
/** @param {THREE.Object3D} cat @param {string} state */
export function napRoot(cat, state) {
  const rec = /** @type {NapRec | undefined} */ (cat.userData.napRec);
  if (!rec || !cat.userData.parts.legs[0].userData.folds) return;
  const at = cat.userData.parts.tail.position, nap = state === 'nap', mine = nap ? rec.rootL : rec.rootO, theirs = nap ? rec.rootO : rec.rootL;
  mine[0] = at.y; mine[1] = at.z;
  if (nap ? rec.p >= 1 : rec.p <= 0) return;
  const s = win(rec.p, NAP_EASE.body), a = nap ? theirs : mine, b = nap ? mine : theirs;
  if (a[0] !== a[0] || b[0] !== b[0]) return; // a root not yet seen
  at.y = a[0] + (b[0] - a[0]) * s;
  at.z = a[1] + (b[1] - a[1]) * s;
}
