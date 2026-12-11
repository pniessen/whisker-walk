// THE LIP-LICK (cat motion round 10, build 3; look only). After a real meal (1.5 s or more at the food, not a drink) she stays
// a moment, about 3 times in 4: a small pink tongue tip comes out of the mouth line, sweeps once across the muzzle and nose
// and goes back, and her throat gives one small swell. 1.6 s, from the first frame she stands still after the meal and never
// later than 1.0 s after it; at least 60 s between licks. restlook.js's markRest sets ud.restKind / restT every frame, and
// lickNote reads them (before idleLife's state gate: at the dish her state is 'sniff'). One record per cat (ud.lipLick), one
// tongue mesh made on the first lick (a 24-triangle wedge: the cat triangle caps are full) and hidden outside a lick.
// A lick that is dropped (she moves, her head looks at something) is not resumed.
import * as THREE from 'three';
import { turnHeadInPlace } from './turn.js';

export const LICK = Object.freeze({
  meal: 1.5, p: 0.75, cool: 60, late: 1.0, gap: 0.12, dur: 1.6, dip: 0.12, follow: 0.03, soften: 0.5, swell: 0.07,
  mouth: Object.freeze([0, -0.09, -0.235]), out: 0.03, across: 0.035, yaw: 0.9, rise: 0.05, size: Object.freeze([0.01, 0.004, 0.0225]),
});
/** @typedef {{ n: number, ate: number, eating: boolean, due: number, at: number, last: number, prev: number, open: number, mesh: THREE.Mesh | null }} LickRecord */
/** @param {number} x */
const smooth = (x) => { const k = x < 0 ? 0 : x > 1 ? 1 : x; return k * k * (3 - 2 * k); };

/**
 * Note the meal's end, every frame, before the state gate. `roll(cat, n)` is the cat's n-th coin (0..1).
 * @param {THREE.Object3D} cat @param {number} t @param {(cat: THREE.Object3D, n: number) => number} roll
 */
export function lickNote(cat, t, roll) {
  const ud = cat.userData;
  /** @type {LickRecord} */
  const r = (ud.lipLick ??= { n: 0, ate: 0, eating: false, due: -1e9, at: -1e9, last: -1e9, prev: -1e9, open: 1, mesh: null });
  const kind = ud.restKind;
  if (kind && kind !== 'drink') { r.eating = true; r.ate = ud.restT ?? 0; }
  else {
    if (r.eating && r.ate >= LICK.meal && t - r.prev >= LICK.cool && roll(cat, ++r.n) < LICK.p) { r.due = t; r.at = -1; r.prev = t; }
    r.eating = false;
  }
  if (r.mesh?.visible && Math.abs(t - r.last) > LICK.gap) r.mesh.visible = false;
}

/** The throat's extra swell (0..LICK.swell) at t: one bell in 1.15..1.45 s of a lick that is running.
 * @param {THREE.Object3D['userData']} ud @param {number} t */
export function lickSwell(ud, t) {
  const r = /** @type {LickRecord | undefined} */ (ud.lipLick);
  if (!r || r.at < 0 || Math.abs(t - r.last) > LICK.gap) return 0;
  const u = (t - r.at - 1.15) / 0.3;
  return u > 0 && u < 1 ? LICK.swell * Math.sin(Math.PI * u) ** 2 : 0;
}

/**
 * Run the lick for this frame (idleLife's guards have passed). Returns true while it is on; ud.lipLick.open then says how far
 * her lids are to be eased (1 open .. 0.5).
 * @param {THREE.Object3D} cat @param {THREE.Object3D} head @param {number} t @param {number} w the stillness weight
 */
export function lick(cat, head, t, w) {
  const r = /** @type {LickRecord} */ (cat.userData.lipLick);
  if (r.due < 0 || w <= 0) return false;
  if (r.at < 0) { if (t - r.due > LICK.late) { r.due = -1e9; return false; } r.at = t; } // starts now, if still in time
  else if (Math.abs(t - r.last) > LICK.gap) { r.due = -1e9; r.at = -1; return false; } // dropped: not resumed
  const q = t - r.at;
  r.last = t;
  if (q >= LICK.dur) { r.due = -1e9; r.at = -1; if (r.mesh) r.mesh.visible = false; return false; }
  const K = LICK;
  const hd = smooth(q / 0.15) * smooth((1.15 - q) / 0.15); // the head lowers a hair, and lifts back
  const s = Math.min(1, Math.max(0, (q - 0.35) / 0.65)), sweep = Math.sin(2 * Math.PI * s) * (r.n & 1 ? -1 : 1);
  turnHeadInPlace(cat, head, K.dip * hd * w, K.follow * sweep * w, 0);
  r.open = 1 - K.soften * w * smooth(q / 0.15) * smooth((1.6 - q) / 0.15);
  const ext = smooth((q - 0.15) / 0.2) * smooth((1.15 - q) / 0.15) * w;
  const m = (r.mesh ??= tongue(head));
  m.visible = ext > 0.02;
  if (!m.visible) return true;
  m.position.set(K.mouth[0] + K.across * sweep, K.mouth[1] + K.rise * smooth((s - 0.66) / 0.34), K.mouth[2] - K.out * ext);
  m.rotation.y = -K.yaw * sweep;
  return true;
}

// The tongue: a flat pink wedge (a 6 x 3 ellipsoid, 24 triangles), a child of the head.
/** @param {THREE.Object3D} head */
function tongue(head) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 3), new THREE.MeshStandardMaterial({ color: 0xf08a96, roughness: 0.55 }));
  m.name = 'tongue';
  m.scale.set(LICK.size[0], LICK.size[1], LICK.size[2]);
  m.visible = false;
  head.add(m);
  return m;
}
