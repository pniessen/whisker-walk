// =============================================================================
// The Fairground's people, posed (split out of src/fairshow.js): each visitor
// where the simulation has them, their soft bumps, their poses and gaze, and the
// juggler with his three balls. See fairshow.js for the whole picture.
// =============================================================================
import * as THREE from 'three';
import { GAME } from './fairgames.js';
import { SHOW } from './fairshowconst.js';
import { armIndex, watching, watchKind, bob, ease as easeWatch } from './fairwatch.js';

// his hands: the juggle pose's upper arm and forearm pitch (src/people/pose.js
// juggling), the hand's middle along it (in hand lengths), how far out from
// the shoulder and ahead of him a hand is, how far up and down it may follow
// a ball from its place, how far under the ball it stays, and its ease (1/s)
const JUGGLE_UA = 0.35;
const JUGGLE_FA = 1.25;
const HAND_MID = 0.46;
const HAND_OUT = 0.03;
const HAND_AHEAD = 0.36;
const HAND_UP = 0.16;
const HAND_DOWN = 0.06;
const HAND_GAP = 0.03;
const HAND_EASE = 12;
// a child walks while it moves faster than this (m/s); anyone keeps their
// stride this long after they stop (s)
const WALK_MIN = 0.05;
const WALK_HOLD = 0.25;
// a hello that comes mid-stride: the feet come together (standing) this long
// first, so the wave or the kneel starts from a stand (s)
const STRIDE_STOP = 0.3;

// createFolk({ built, kit, games, A, gy, bumps, reducedMotion, camera }) → the per-frame people poses.
export function createFolk({ built, kit, games, A, gy, bumps, reducedMotion, camera }) {
  // ---- the people --------------------------------------------------------------------------
  // One pose spec and one gaze options object for everyone, every frame.
  const spec = { mode: 'stand', t: 0, walked: 0, reducedMotion };
  const gazeOpts = { target: null, reducedMotion, near: null, turnBody: false };
  const seeAll = !camera; // (no camera, in a test: everyone counts as in view)
  const HER = new THREE.Vector3();
  // The held-out hand of a kneel or a bow (ruling R41): the head scratch's
  // held state and its guard (src/people/reach.js stepScratch), with no head
  // to reach for (no touch at the Fairground: the hand is held out low and
  // still), kept clear of her volumes and drawn back, rising, when she comes
  // close. One options object; her volumes filled in place once a frame.
  const scratchOpts = { headTop: null, volumes: null, mayPlan: false };
  let herVol = null;

  // Each person where the simulation has them (a pair's child at its own
  // spot, facing its own way), and whether they are walking: a grown-up while
  // the simulation moves it, a child while it moves faster than WALK_MIN (its
  // own metres walked counted here). WALK_HOLD keeps a stop-start stroll in
  // its stride rather than flicking to standing for a frame.
  function placeFigures(dt) {
    const figs = built.figures;
    for (let i = 0; i < figs.length; i++) {
      const f = figs[i];
      if (f.juggler) continue;
      const v = f.v;
      let x, z, yaw, moved;
      if (f.child) {
        x = v.childX; z = v.childZ; yaw = v.childYaw;
        const step = Math.hypot(x - f.lastX, z - f.lastZ);
        f.walked += step;
        f.lastX = x; f.lastZ = z;
        moved = dt > 0 && step > WALK_MIN * dt;
      } else {
        x = v.x; z = v.z; yaw = v.yaw;
        f.walked = v.walked;
        moved = v.moving;
      }
      f.walkFor = moved ? WALK_HOLD : Math.max(0, f.walkFor - dt);
      f.group.position.set(x, gy(x, z), z);
      f.group.rotation.y = yaw + Math.PI;
      f.group.updateWorldMatrix(false, false);
    }
  }

  // The soft bumps: each person's circles (figure frame) turned and moved by
  // where they stand. In place: the same objects every frame.
  function placeBumps() {
    const figs = built.figures;
    for (let i = 0; i < figs.length; i++) {
      const f = figs[i];
      const g = f.group;
      const c = Math.cos(g.rotation.y);
      const sn = Math.sin(g.rotation.y);
      for (let k = 0; k < f.circles.length; k++) {
        const b = f.circles[k];
        const o = bumps[f.at + k];
        o.x = g.position.x + b.x * c + b.z * sn;
        o.z = g.position.z - b.x * sn + b.z * c;
      }
    }
  }

  // What each visitor does, by the priority: a hello (a wave, or a kneel on
  // one knee: an older person bows, as pose() has it), walking, standing. A
  // child walks while it moves, waves when its grown-up waves, else stands. A
  // grown-up looks at her only when stopped, watching a ride or saying hello;
  // its child looks when it does and is not walking (and is near exactly when
  // the grown-up is: R27). Only people in view are posed; the choice is made
  // for all.
  function poseFigures(t, dt, cat) {
    const parts = cat?.userData?.parts;
    const head = parts?.head;
    const her = head ? head.getWorldPosition(HER) : null;
    let volsDone = false;
    const figs = built.figures;
    let adult = /** @type {(typeof figs)[number] | null} */ (null); // the last grown-up: a child follows its own
    let adultLooks = false;
    for (let i = 0; i < figs.length; i++) {
      const f = figs[i];
      if (f.juggler) continue;
      const v = f.v;
      const walking = f.walkFor > 0;
      let mode;
      let looks;
      if (!f.child) {
        const hello = v.hello > 0;
        // a hello that comes mid-stride stops the stride first (STRIDE_STOP standing)
        if (hello && f.mode === 'walk') f.stopFor = STRIDE_STOP;
        if (f.stopFor > 0) f.stopFor = hello ? f.stopFor - dt : 0;
        mode = hello ? (f.stopFor > 0 ? 'stand' : v.helloKind === 'wave' ? 'wave' : 'kneel') : walking ? 'walk' : 'stand';
        if (mode === 'kneel' && f.person.look.kind === 'older') mode = 'bow';
        looks = !!her && mode !== 'walk' && (hello || v.mode === 'watch');
        adult = f;
        adultLooks = looks;
      } else {
        // (it waves when its grown-up does: after the grown-up's stride has stopped)
        mode = walking ? 'walk' : /** @type {NonNullable<typeof adult>} */ (adult).mode === 'wave' ? 'wave' : 'stand';
        looks = adultLooks && mode !== 'walk';
      }
      f.mode = mode;
      const holding = mode === 'kneel' || mode === 'bow';
      if (!holding) f.sc = null;
      else if (!f.sc) f.sc = kit.createScratch(); // a fresh one each hello (R18)
      if (!seeAll && !f.person.inView) continue;
      spec.mode = mode;
      spec.t = t;
      spec.walked = f.walked;
      kit.pose(f.person, spec);
      // at a ride: a grown-up shades their eyes or points, and a balloon bobs (src/fairwatch.js)
      const look = f.person.look;
      f.ix ??= armIndex(f.person);
      f.watchW = easeWatch(f.watchW, !f.child && mode === 'stand' && v.mode === 'watch' && !(v.hello > 0), dt);
      watching(f.person.target.rot, f.ix, f.watchW, watchKind(look.seed), look.carry ? 'L' : 'R', t, reducedMotion);
      if (look.carry?.kind === 'balloon') bob(f.person.target.rot, f.ix, look.seed, t, reducedMotion);
      kit.applyPose(f.person, dt);
      gazeOpts.target = looks ? her : null;
      gazeOpts.near = f.child && looks ? /** @type {NonNullable<typeof adult>} */ (adult).gaze.near : null;
      gazeOpts.turnBody = mode === 'kneel';
      kit.stepGaze(f.person, f.gaze, dt, t, gazeOpts);
      if (holding) {
        if (!volsDone && head && parts.body) herVol = kit.catVolumes(cat, herVol);
        volsDone = true;
        scratchOpts.volumes = head && parts.body ? herVol : null;
        kit.stepScratch(f.person, f.sc, dt, scratchOpts);
      }
    }
  }

  // The juggler: the juggle's forearms forward, each hand's height following
  // the nearest ball (eased, within a hand's reach of its place), by the
  // upper arm's pitch about the shoulder; his eyes blink, and his head keeps
  // to the juggle's own (it looks at no one: the gaze is given no target).
  const BALL_AT = new THREE.Vector3();
  function poseJugglerFigure(t, dt) {
    const f = built.jugFig;
    const p = f.person;
    const d = p.look.dims;
    if (!f.handRest) {
      f.handReach = d.forearm + HAND_MID * d.hand;
      f.handRest = d.shoulderY - (d.upperArm * Math.cos(JUGGLE_UA) + f.handReach * Math.cos(JUGGLE_UA + JUGGLE_FA));
      f.hands[0] = f.handRest;
      f.hands[1] = f.handRest;
    }
    const g = f.group;
    const c = Math.cos(g.rotation.y);
    const sn = Math.sin(g.rotation.y);
    const n = games.ball.out ? 2 : 3; // the ball she bats away is not in the cascade
    for (let h = 0; h < 2; h++) {
      const sd = h === 0 ? -1 : 1; // the figure's left, then its right
      const hx = sd * (d.shoulderX + HAND_OUT);
      let best = Infinity;
      let want = f.hands[h];
      for (let i = 0; i < n; i++) {
        // the ball in his own frame (the figure faces -z)
        const b = built.balls[i].position;
        const dx = b.x - g.position.x;
        const dz = b.z - g.position.z;
        BALL_AT.set(dx * c - dz * sn, b.y - g.position.y, dx * sn + dz * c);
        const dd = (BALL_AT.x - hx) ** 2 + (BALL_AT.y - f.hands[h]) ** 2 + (BALL_AT.z + HAND_AHEAD) ** 2;
        if (dd < best) { best = dd; want = BALL_AT.y - GAME.BALL_R - HAND_GAP; }
      }
      want = Math.min(f.handRest + HAND_UP, Math.max(f.handRest - HAND_DOWN, want));
      f.hands[h] += (want - f.hands[h]) * Math.min(1, dt * HAND_EASE);
    }
    f.mode = 'juggle';
    if (!seeAll && !p.inView) return;
    spec.mode = 'juggle';
    spec.t = t;
    spec.walked = 0;
    kit.pose(p, spec);
    // the upper arm's pitch that puts the hand at its height (a few Newton steps)
    const r = p.target.rot;
    for (let h = 0; h < 2; h++) {
      let th = JUGGLE_UA;
      for (let k = 0; k < 4; k++) {
        const y = d.shoulderY - d.upperArm * Math.cos(th) - f.handReach * Math.cos(th + JUGGLE_FA);
        const dy = d.upperArm * Math.sin(th) + f.handReach * Math.sin(th + JUGGLE_FA);
        th = Math.min(1.1, Math.max(0, th - (y - f.hands[h]) / Math.max(0.05, dy)));
      }
      r[f.upper[h]] = th;
    }
    kit.applyPose(p, dt);
    gazeOpts.target = null;
    gazeOpts.near = null;
    gazeOpts.turnBody = false;
    kit.stepGaze(p, f.gaze, dt, t, gazeOpts);
  }

  function poseJuggler(t, dt) {
    const out = games.ball.out;
    const jy = built.juggler.position.y;
    const yaw = built.juggler.rotation.y - Math.PI;
    const rx = Math.cos(yaw);   // his own right, on the ground
    const rz = -Math.sin(yaw);
    const fx = Math.sin(yaw);   // and the way he faces
    const fz = Math.cos(yaw);
    const n = out ? 2 : 3;
    for (let i = 0; i < 3; i++) {
      const b = built.balls[i];
      if (out && i === 2) {
        const ball = games.ball;
        b.position.set(ball.x, gy(ball.x, ball.z) + ball.y, ball.z);
        b.rotation.x = ball.spin;
        continue;
      }
      // a cascade: side to side between his hands, up and over
      const p = (reducedMotion ? 0.6 : t * SHOW.JUGGLE) + (i * Math.PI * 2) / n;
      const side = Math.sin(p) * 0.24;
      const up = 1.22 + Math.abs(Math.cos(p)) * 0.5;
      b.position.set(A.juggler.x + rx * side + fx * 0.3, jy + up, A.juggler.z + rz * side + fz * 0.3);
    }
    poseJugglerFigure(t, dt);
  }

  return { placeFigures, placeBumps, poseFigures, poseJuggler };
}
