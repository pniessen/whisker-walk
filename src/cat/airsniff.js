// THE AIR SNIFF (cat motion, round 10; look only; called from idleLife, idlelife.js, for a still cat standing or sitting).
// Now and then she lifts her chin and tastes the breeze: the nose twitches, her head turns a little one way and then the
// other, and comes down, 3.4 s in all. idlelife.js picks the moment on its own seeded slot; the sizes are IDLE.airSniff.
// Her own cat only (userData.walkOf), and never while something is hers to attend to: the glance (headlife.js), a
// stall's or a job's look (headaim.js), anything busy.js names. If one of those comes up part way, she eases out of it
// in EASE seconds and does not take it up again; nor does she join one part way, after a walk.
// It writes the head (turnHeadInPlace: it stays where it was on the ground), refits the neck to it, tips the ears
// forward (after idlelife's ears(), which sets them outright) and swells the nose, which restNose puts back.

import { turnHeadInPlace } from './turn.js';
import { refitNeck } from './animator.js';
import { busy } from './busy.js';

const RISE = 0.7, LOWER = 0.6; // s: the chin up, and down again
const JOIN = 0.25; // s: how far into one she may still begin it
const EASE = 0.2; // s: out of it, when something comes up
const TWITCH = 3; // twitches a second
const EARS = 0.1; // rad forward

/**
 * @typedef {{ t: number, w: number, live: boolean, nose: import('three').Object3D | null, rest: import('three').Vector3 | null, swollen: boolean }} SniffRecord
 */
/** @param {number} x */
const smooth = (x) => x * x * (3 - 2 * x);

/** Put the nose back as it was built (idlelife.js, before anything else each frame). @param {import('three').Object3D['userData']} ud */
export function restNose(ud) {
  const r = /** @type {SniffRecord | undefined} */ (ud.airSniff);
  if (r?.swollen && r.nose && r.rest) { r.nose.scale.copy(r.rest); r.swollen = false; }
}

/** @param {import('three').Object3D} cat */
function free(cat) {
  const ud = cat.userData;
  if (ud.headLife?.w > 0.01 || ud.headAim?.w > 0 || ud.noticeAim?.w > 0) return false;
  const s = ud.walkOf?.();
  return !!s && !busy(s);
}

/**
 * @param {import('three').Object3D} cat
 * @param {import('three').Object3D['userData']} parts
 * @param {number} q seconds into the sniff, or -1 when none is on
 * @param {number} side which way she looks first, -1 or 1
 * @param {number} t
 * @param {number} w the idle life's weight
 * @param {boolean} sit
 * @param {{ dur: number, up: number, upSit: number, yaw: number, nose: number }} row IDLE.airSniff
 */
export function airSniff(cat, parts, q, side, t, w, sit, row) {
  let r = /** @type {SniffRecord | undefined} */ (cat.userData.airSniff);
  if (q < 0) { if (r) r.live = false; return; }
  if (!r) {
    const nose = parts.head.children.find((/** @type {import('three').Object3D} */ c) => c.userData.nose) ?? null;
    r = cat.userData.airSniff = { t, w: 0, live: false, nose, rest: nose?.scale.clone() ?? null, swollen: false };
  }
  const dt = t - r.t;
  r.t = t;
  if (!(dt >= 0 && dt <= 0.25)) r.live = false; // she was away (walking), or the clock jumped
  const may = free(cat);
  if (!r.live) {
    if (!may || q >= JOIN) return;
    r.live = true; r.w = 1;
  } else if (!may || r.w < 1) r.w = Math.max(0, r.w - dt / EASE); // once on the way out, all the way
  if (!(r.w > 0)) return;
  const env = q < RISE ? smooth(q / RISE) : q > row.dur - LOWER ? smooth(Math.max(0, row.dur - q) / LOWER) : 1;
  const out = w * smooth(r.w), e = env * out;
  const turn = q > RISE && q < row.dur - LOWER ? Math.sin(2 * Math.PI * (q - RISE) / (row.dur - LOWER - RISE)) : 0;
  turnHeadInPlace(cat, parts.head, (sit ? row.upSit : row.up) * e, side * row.yaw * turn * out, 0); // + x: chin up
  refitNeck(cat, sit ? 'requestPet' : 'follow', false);
  parts.earL.rotation.x -= EARS * e;
  parts.earR.rotation.x -= EARS * e;
  if (r.nose && r.rest) {
    r.nose.scale.copy(r.rest).multiplyScalar(1 + row.nose * e * (0.5 - 0.5 * Math.cos(2 * Math.PI * TWITCH * q)));
    r.swollen = true;
  }
}
