import * as THREE from 'three';

// The people half of createCritters (review F): posing a villager's people
// every frame, and the head-scratch touch. One poser per walk; its state (the
// cat's volumes, who may plan a way in this frame) lives in this closure.

// The head-scratch kneel lasts while she is within SCRATCH_STAY (m) and at
// least SCRATCH_MIN (s); they stand SCRATCH_UP (s) after she leaves.
export const SCRATCH_STAY = 2.5;
export const SCRATCH_MIN = 2.5;
export const SCRATCH_UP = 0.6;

const _top = new THREE.Vector3();

export function createPeoplePoser(kit, seeAll, reducedMotion) {
  // One pose spec and one gaze options object for every person, every frame:
  // nothing is made per frame.
  const poseSpec = { mode: 'stand', t: 0, walked: 0, reducedMotion };
  const gazeOpts = { target: null, reducedMotion, near: null, turnBody: false };
  // The head scratch's touch (Task 12): one options object, and her volumes
  // filled in place (made on first use), once a frame for every kneeler.
  // Planning a way in is the touch's one costly step (1-3 ms), so one person
  // a frame may plan: whoever has waited longest (frames turned away in a
  // row) goes first, so with several kneeling each has a turn.
  const scratchOpts = { headTop: /** @type {THREE.Vector3 | null} */ (null), volumes: null, mayPlan: true };
  let herVol = null;
  let herTopUp = 0;
  let frameNo = 0;
  let volFrame = -1;
  let planTaken = false;
  let waitLast = 0; // the longest any kneeler had waited to plan, last frame
  let waitNow = 0;

  // The touch, on a kneeling grown-up (after the pose and the look): her
  // head's top and her volumes from her own cat (a real one, with a head
  // and a body; else, or with no cat, the hand is held out).
  function stepTouch(c, p, dt, cat, herHead) {
    const parts = cat?.userData?.parts;
    scratchOpts.headTop = null;
    scratchOpts.volumes = null;
    if (herHead && parts?.head && parts.body) {
      if (volFrame !== frameNo) {
        volFrame = frameNo;
        herVol = kit.catVolumes(cat, herVol);
        herTopUp = kit.headTopOffset(cat);
      }
      scratchOpts.headTop = _top.copy(herHead);
      _top.y += herTopUp;
      scratchOpts.volumes = herVol;
    }
    const s = c.scratch;
    scratchOpts.mayPlan = !planTaken && s.waited >= waitLast;
    c.scratchState = kit.stepScratch(p, s.sc, dt, scratchOpts);
    if (s.sc.planned) planTaken = true;
    s.waited = s.sc.wantPlan ? s.waited + 1 : 0;
    if (s.waited > waitNow) waitNow = s.waited;
  }

  // One villager's people, posed by the priority (the head-scratch kneel,
  // the dismayed "oh!", the wave, standing), each change eased; then the
  // look, on top, at her head; then, kneeling, the touch (ruling R18: every
  // kneeling frame, stopped on the frame the pose changes). The child waves
  // when the grown-up waves (it never kneels: the scratch is the grown-up's)
  // and is near her exactly when the grown-up is (R27). Kneeling, the
  // grown-up turns to her above the hips (R25, R31). Only people in view are
  // posed; the choice is made for all.
  function posePeople(c, dt, t, waving, adultPos, catPos, herHead, cat) {
    const s = c.scratch;
    if (s) {
      s.t += dt;
      s.away = adultPos.distanceTo(catPos) <= SCRATCH_STAY ? 0 : s.away + dt;
      if (s.t >= SCRATCH_MIN && s.away >= SCRATCH_UP) c.scratch = null;
    }
    const mode = c.scratch ? 'kneel' : c.dismayT > 0 ? 'dismay' : waving ? 'wave' : 'stand';
    c.poseMode = mode;
    if (mode !== 'kneel') c.scratchState = null;
    c.childMode = mode === 'kneel' ? (waving ? 'wave' : 'stand') : mode;
    const people = c.people;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      if (!p.inView && !seeAll) continue;
      poseSpec.mode = i === 0 ? mode : c.childMode;
      poseSpec.t = t;
      kit.pose(p, poseSpec);
      kit.applyPose(p, dt);
      gazeOpts.target = i === 0 || c.gazes[0].near ? herHead : null;
      gazeOpts.near = i === 0 ? null : c.gazes[0].near;
      gazeOpts.turnBody = i === 0 && mode === 'kneel';
      kit.stepGaze(p, c.gazes[i], dt, t, gazeOpts);
      if (i === 0 && mode === 'kneel') stepTouch(c, p, dt, cat, herHead);
    }
  }

  // Once a frame, before any person is posed.
  function beginFrame() {
    frameNo++;
    planTaken = false;
    waitLast = waitNow;
    waitNow = 0;
  }
  return { posePeople, beginFrame };
}
