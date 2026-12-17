// =============================================================================
// THE LAUNCH COMPLEX ON A WALK: the stateless parts of world/moonlaunchlive.js (the numbers, the prompts, the pictures drawn each frame from a launch pose).
// Nothing here keeps state of its own; moonlaunchlive.js owns the walk's state and passes what each helper reads.
// =============================================================================

import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import * as P from './moonplan.js';
import * as M from './moonmission.js';
import * as L from './moonlaunch.js';
import { shimmerPuffs } from './moonlaunchscorch.js';

/** @typedef {{ t0: number, real: boolean, demo: boolean, second: boolean, reduced: boolean, cd: ReturnType<typeof L.createCountdown> }} LaunchFlight */
/** @typedef {{ x: number, y: number, z: number }} Vec3 */
/** @typedef {{ clock: number, disposed: boolean, target: { kind: string, line: string } | null, carryingCard: number, second: { stage: number, onDone: (() => void) | null | undefined } | null, flight: LaunchFlight | null, lastLaunchAt: number | null, reply: { t0: number } | null, demoCycle: number, sirenCycle: number, toldWait: boolean, countedThisWalk: boolean, sceneHold: { x: number, y: number, z: number, yaw: number } | null, later: { at: number, fn: () => void }[], lastSession: { cat?: import('three').Object3D } | null }} LaunchWalk */
/** @typedef {{ rocket: import('three').Object3D | null, arm: import('three').Object3D | null, plume: import('three').Mesh | null, smoke: import('three').Points | null, puffs: number, board: { sprite: import('three').Sprite, show: (n: number) => void }, standY: number, baseY: number, reducedMotion: boolean }} LaunchParts */

export const REACH_L = Object.freeze({ desk: P.MESSAGE_DESK.reach, rocket: P.ROCKET.reach, button: P.LAUNCH_DESK.reach, level: 1.4 });
export const FAR_ROCKET = 60; // m: beyond this the rocket casts no shadow (the shadow pass is a draw call)
export const FAR_ARM = 90; // m: the gantry's arm swings only for a cat this near (it is a speck beyond, and a draw call)
export const FAR_IDLE = 92; // m: a rocket standing on its pad is drawn only within this of it (a flying one is always drawn)
export const NEAR_SMOKE = 100; // m: the smoke is updated and drawn only within this of the pad
export const REPLY_SEQ = Object.freeze({ blink: 1.3, blinks: 3, steady: 0.7, pay: 3.4, badge: 4.6 }); // seconds after the reply begins
/** @type {Record<string, () => string>} */
const SAY = {
  'moon.desk.prompt': () => phrase('moon.desk.prompt'),
  'moon.rocket.prompt': () => phrase('moon.rocket.prompt'),
  'moon.launch.prompt': () => phrase('moon.launch.prompt'),
  'moon.binoc.prompt': () => phrase('moon.binoc.prompt'),
};
export const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: false });
export const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (/** @type {number} */ k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
export const lineOf = (/** @type {string} */ key) => SAY[key]?.() ?? ''; // (every id is a literal phrase('...') in SAY, where the phrase table's scan reads it)

/** Earth's answer on the sky: what the sky shows now, from the stamp, the story and the reply that is playing (or null).
 * @param {{ setReply?: (stamp: number, level: number) => void } | null | undefined} sky
 * @param {Parameters<typeof M.stampOf>[0]} rec
 * @param {{ t0: number } | null} reply
 * @param {number} clock
 * @param {boolean} reducedMotion */
export function paintReply(sky, rec, reply, clock, reducedMotion) {
  if (!sky?.setReply) return;
  const s = M.stampOf(rec);
  if (!M.storyDone(rec) || s < 0) { if (!reply) sky.setReply(0, 0); return; }
  if (reply) {
    const k = clock - reply.t0;
    const seq = REPLY_SEQ;
    let level;
    if (reducedMotion) level = 1;
    else if (k < seq.blink * seq.blinks) level = 0.5 + 0.5 * Math.sin((k / seq.blink) * Math.PI * 2 - Math.PI / 2); // three slow blinks, one every 1.3 s
    else level = 0.6 + 0.4 * smooth(1 - (k - seq.blink * seq.blinks) / 2);
    sky.setReply(s, level);
  } else sky.setReply(s, 0.6); // from now on Earth carries her stamp
}

/** What the action button would do where the cat stands: { kind, line } or null. `w` is the walk's state and `g` its fixed geometry.
 * @param {Vec3} catPos
 * @param {LaunchWalk} w
 * @param {{ rec: () => Parameters<typeof M.stampOf>[0], ground: { y: (x: number, z: number) => number }, baseY: number, ledgeTop: number, reducedMotion: boolean }} g */
export function decideTarget(catPos, w, g) {
  const { second, flight, clock, carryingCard } = w;
  const step = M.normalize(g.rec()).step;
  const again = second && step >= M.STEP.replied; // the second rocket
  const level = (/** @type {number} */ y) => Math.abs(catPos.y - y) < REACH_L.level;
  if (dist(catPos, P.MESSAGE_DESK) < REACH_L.desk && level(g.ground.y(P.MESSAGE_DESK.x, P.MESSAGE_DESK.z)) && ((step >= M.STEP.awake && step < M.STEP.loaded) || (again && second.stage === 0))) return { kind: 'desk', line: lineOf('moon.desk.prompt') };
  if (carryingCard >= 0 && (step === M.STEP.aimed || (again && second.stage === 1)) && dist(catPos, P.ROCKET) < REACH_L.rocket && level(g.baseY)) return { kind: 'rocket', line: lineOf('moon.rocket.prompt') };
  const inCount = flight && flight.demo && (clock - flight.t0) < L.countOf(g.reducedMotion);
  if ((!flight || inCount) && dist(catPos, P.LAUNCH_DESK) < REACH_L.button && level(g.ground.y(P.LAUNCH_DESK.x, P.LAUNCH_DESK.z))) return { kind: 'button', line: lineOf('moon.launch.prompt') };
  if (dist(catPos, P.BINOCULARS) < P.BINOCULARS.reach && Math.abs(catPos.y - g.ledgeTop) < P.BINOCULARS.level) return { kind: 'binoc', line: lineOf('moon.binoc.prompt') };
  return null;
}

/** The rocket, the gantry's arm, the plume, the smoke and the countdown board for this frame's pose (null = nothing flying). `v` holds the scene's parts.
 * @param {LaunchParts} v
 * @param {ReturnType<typeof L.launchPose> | null} pose
 * @param {Vec3 | null} catPos
 * @param {import('three').Camera | null} camera
 * @param {LaunchWalk} w
 * @param {boolean} near */
export function paintFlight(v, pose, catPos, camera, w, near) {
  const { rocket, arm, plume, smoke, puffs, board, standY, baseY, reducedMotion } = v;
  const flying = !!pose;
  if (rocket) {
    const p = pose ?? L.launchPose(-1, reducedMotion);
    rocket.visible = p.rocketOn && (flying || !catPos || dist(catPos, P.PAD) < FAR_IDLE); // a standing rocket past 90 m is a speck: not drawn (a draw call); a flying one always
    rocket.position.y = standY + p.rocketY;
    rocket.scale.setScalar(Math.max(0.001, p.rocketScale));
    rocket.castShadow = !!catPos && dist(catPos, P.PAD) < FAR_ROCKET && p.rocketY < 20;
  }
  if (arm) {
    arm.visible = near || (flying && !!catPos && dist(catPos, P.PAD) < FAR_ARM);
    arm.rotation.y = P.GANTRY.swing * (pose ? pose.gantry : 0);
  }
  if (plume) {
    const on = !!pose && pose.plume > 0.002;
    plume.visible = on;
    if (on && pose) {
      plume.position.set(P.ROCKET.x, standY + pose.plumeY - 0.15, P.ROCKET.z);
      /** @type {import('three').Material} */ (plume.material).opacity = pose.plume;
      // out of the picture the glow is the fading dot: grown with the distance so it still reads as a spark in the sky (it dims as it goes)
      const far = camera ? Math.hypot(camera.position.x - P.ROCKET.x, camera.position.y - (standY + pose.plumeY), camera.position.z - P.ROCKET.z) : 0;
      const s = pose.rocketOn ? 1 : Math.min(6, Math.max(1, far / 45));
      plume.scale.set(s, s * (0.7 + 0.3 * pose.plume), s);
      if (camera) plume.rotation.y = Math.atan2(camera.position.x - P.ROCKET.x, camera.position.z - P.ROCKET.z);
    }
  }
  if (smoke && puffs > 0) {
    const on = !!pose && pose.smoke && !!catPos && dist(catPos, P.PAD) < NEAR_SMOKE;
    smoke.visible = on;
    if (on) {
      const pos = smoke.geometry.attributes.position;
      const col = smoke.geometry.attributes.color;
      const e = w.clock - /** @type {NonNullable<typeof w.flight>} */ (w.flight).t0;
      for (let i = 0; i < puffs; i++) {
        const s = L.smokePuff(i, puffs, e, false);
        pos.setXYZ(i, P.PAD.x + s.x, baseY + s.y, P.PAD.z + s.z);
        const a = s.alive ? s.alpha : 0;
        col.setXYZ(i, 0.82 * a, 0.83 * a, 0.86 * a);
      }
      shimmerPuffs(pos, col, puffs, pose?.phase, e, baseY); // (beauty MON-4) the heat over the pad while the engine burns
      pos.needsUpdate = true; col.needsUpdate = true;
    }
  }
  // the countdown board: while a count is on, within sight
  const counting = !!pose && pose.phase === 'count';
  board.sprite.visible = counting && (!catPos || dist(catPos, P.PAD) < 130);
  if (counting && pose) board.show(pose.count);
}

/** Put the pad's scenery back as it was made (the walk is over).
 * @param {LaunchParts} v */
export function restoreScenery(v) {
  const { rocket, arm, plume, smoke, standY } = v;
  if (rocket) { rocket.visible = true; rocket.position.y = standY; rocket.scale.setScalar(1); rocket.castShadow = true; }
  if (arm) { arm.visible = true; arm.rotation.y = 0; }
  if (plume) plume.visible = false;
  if (smoke) smoke.visible = false;
}
