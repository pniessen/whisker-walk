import * as THREE from 'three';
import { CAT_LOOK_Y } from './cat/model.js';
import { cameraOffset } from './catcam.js';
import {
  DEFAULT_ZOOM_STEP, ZOOM_STEPS, MIN_CAMERA_Y, cameraPullScale, cameraClearFraction, CAM_CEIL_CLEAR, MIN_CAM_DIST, clampZoomStep, easeZoomLevel, zoomView, caveView, CAVE_VIEW,
} from './camzoom.js';
import { FLAT_GROUND } from './ground.js';
import { underCeiling } from './caves.js';

// The player's chase camera, lifted out of createPlayer (review F, src/player.js): the zoom step and its ease, the
// safety pull-in, the rock pull and the cave view. createCameraRig(camera) owns all of that state; the player hands
// it the cat, the ground and the yaw and pitch each frame (update) and tells it when a walk starts (resetForAvatar).

// Camera pull-in tuning (see stepPull in createCameraRig).
const PULL_IN_SPEED = 12; // metres per second, at most
const PULL_OUT_SPEED = 6; // metres per second, at most: letting go is gentler
const PULL_HOLD = 0.3; // seconds
// Gorge part 1 (R8): on raised ground the camera always looks at least this
// far ahead of itself horizontally, so a camera pressed right over her head
// at a cliff foot never looks straight down (see placeCameraOnGround).
const MIN_LOOK_RUN = 0.1; // metres
// The Reef's float (milestone R1): the camera sits at `dist` metres (default step) and follows `follow` of the float height.
// Floor clamp: the camera never lower than the seabed + MIN_CAMERA_Y (0.5, above the plan's 0.4).
const FLOAT_CAM = Object.freeze({ dist: 4.0, follow: 0.6 });
// Gorge part 3 (C4): how fast the cave view eases in under a ceiling and back
// out once she is out, as a linear rate of the 0..1 blend per second. Going
// out waits PULL_HOLD first, so stepping back and forth over a mouth does not
// pump the camera; and the blend is slowed further so the view moves at no
// more than PULL_IN_SPEED metres a second going in and PULL_OUT_SPEED coming
// out (rulings C-F6, C-F7).
const CAVE_IN_RATE = 3;
const CAVE_OUT_RATE = 1.5;

export function createCameraRig(/** @type {THREE.Camera} */ camera) {
  // The cat and the ground of the frame being placed (update sets them first); camGround is what the camera keeps out of.
  let avatar = /** @type {THREE.Object3D} */ (/** @type {unknown} */ (null));
  let ground = FLAT_GROUND;
  let camGround = FLAT_GROUND;
  let reducedMotion = false;
  let camLift = 0; // the part of the float the camera follows this frame
  // Camera zoom (src/camzoom.js). camTarget is the whole step the player
  // chose; camLevel is the float the camera is actually at while it eases
  // there. camPull is the safety pull-in (camzoom.js's cameraPullScale),
  // eased too so walking past a house does not make the camera jump. Not
  // reset by setAvatar: walk.js sets the step at every walk start.
  let camTarget = DEFAULT_ZOOM_STEP;
  let camLevel = DEFAULT_ZOOM_STEP;
  let camPull = 1;
  let snapPull = true; // next update sets camPull outright instead of easing
  let pullHold = 0; // seconds the camera has wanted to move back OUT
  // Reused every frame so the camera path allocates nothing.
  const camView = { dist: 0, height: 0 };
  const camOff = new THREE.Vector3();
  // Moves the eased pull-in toward this frame's target.
  //  - In (a wall is in the way): eased quickly, but never faster than
  //    PULL_IN_SPEED metres of camera travel per second, so even a sudden
  //    change of target cannot make the camera jump.
  //  - Out: only after the target has wanted out for PULL_HOLD seconds in a
  //    row, then eased gently and capped at PULL_OUT_SPEED. Grazing the edge of a footprint therefore
  //    does not make the camera pump in and out.
  // reducedMotion and walk start (snapPull) take the target as-is.
  // The pull is a fraction: it never leaves [0, 1], and the caps divide by a
  // distance of at least MIN_CAM_DIST (both are no-ops for every legal view).
  /** @param {number} cur @param {number} target @param {number} dt @param {number} dist */
  function stepPull(cur, target, dt, dist) {
    if (reducedMotion || snapPull) {
      snapPull = false;
      pullHold = 0;
      return target;
    }
    const d = Math.max(dist, MIN_CAM_DIST);
    let next = cur;
    if (target >= cur) {
      pullHold += dt;
      if (pullHold >= PULL_HOLD) {
        const out = (target - cur) * (1 - Math.exp(-5 * dt));
        next = cur + Math.min(out, (PULL_OUT_SPEED * dt) / d);
      }
    } else {
      pullHold = 0;
      const eased = (target - cur) * (1 - Math.exp(-20 * dt));
      const cap = (PULL_IN_SPEED * dt) / d;
      next = cur + Math.max(eased, -cap);
    }
    return Math.min(1, Math.max(0, next));
  }
  // Gorge part 1 (R8): the rock pull, raised ground only. rockFrac is the
  // eased fraction of the look-to-camera segment the camera may use
  // (camzoom.js's cameraClearFraction). It snaps IN on the same frame (a camera
  // that lags is a camera seen through rock) and eases back OUT with the same
  // PULL_HOLD / PULL_OUT_SPEED rule as stepPull, in its own state. Reset by
  // setAvatar and wherever snapPull is set.
  let rockFrac = 1;
  let rockHold = 0;
  let snapRock = true;
  const rockLook = new THREE.Vector3();
  const rockWant = new THREE.Vector3();
  const rockTarget = new THREE.Vector3();
  /** @param {number} cur @param {number} target @param {number} dt @param {number} dist */
  function stepRock(cur, target, dt, dist) {
    if (reducedMotion || snapRock) {
      snapRock = false;
      rockHold = 0;
      return target;
    }
    if (target < cur) {
      rockHold = 0;
      return target;
    }
    rockHold += dt;
    if (rockHold < PULL_HOLD) return cur;
    const out = (target - cur) * (1 - Math.exp(-5 * dt));
    return cur + Math.min(out, (PULL_OUT_SPEED * dt) / dist);
  }
  // Runs after the flat camera lines, only when !ground.flat: puts the camera
  // on the look-to-wanted segment at the rock fraction, then keeps it
  // MIN_CAMERA_Y above the ground under it and CAM_CEIL_CLEAR below any
  // ceiling (validateGround keeps those two from crossing). Allocates nothing.
  /** @param {number} dt */
  function placeCameraOnGround(dt) {
    rockLook.copy(/** @type {THREE.Object3D} */ (avatar).position);
    rockLook.y += CAT_LOOK_Y + camLift;
    rockWant.copy(/** @type {THREE.Object3D} */ (avatar).position).add(camOff);
    const len = rockLook.distanceTo(rockWant);
    const f = cameraClearFraction(rockLook, rockWant, camGround);
    rockFrac = stepRock(rockFrac, f, dt, Math.max(len, 1e-6));
    camera.position.copy(rockWant).sub(rockLook).multiplyScalar(rockFrac).add(rockLook);
    // Never nearer than MIN_CAM_DIST to the look point. Where the rock is
    // nearer than that behind her (backed right up to a cliff foot), the
    // camera keeps the clear point's x, z and rises (or drops, if it was
    // below the look point) until it is MIN_CAM_DIST away. Going on along
    // the segment instead would put it inside the rock, and lifting it out
    // from there would be a jump onto the rock above; this is continuous with
    // the clear point at exactly MIN_CAM_DIST.
    if (rockFrac * len < MIN_CAM_DIST && len > MIN_CAM_DIST) {
      const hx = camera.position.x - rockLook.x;
      const hz = camera.position.z - rockLook.z;
      const v = Math.sqrt(Math.max(0, MIN_CAM_DIST * MIN_CAM_DIST - hx * hx - hz * hz));
      camera.position.y = rockLook.y + (camera.position.y < rockLook.y ? -v : v);
    }
    // Where the camera looks. Backed right up to a rim the clear point can sit
    // straight above the look point, and looking straight down is degenerate
    // (eye - target parallel to up): the picture would roll 180 degrees and
    // stop following the yaw. So the target slides forward (away from the
    // camera's side) just enough that the camera is always at least
    // MIN_LOOK_RUN behind it horizontally. Elsewhere the target is the look
    // point itself, so this joins on continuously.
    rockTarget.copy(rockLook);
    const ol = Math.sqrt(camOff.x * camOff.x + camOff.z * camOff.z);
    if (ol > 1e-9) {
      const bx = camOff.x / ol;
      const bz = camOff.z / ol;
      const run = (camera.position.x - rockLook.x) * bx + (camera.position.z - rockLook.z) * bz;
      if (run < MIN_LOOK_RUN) {
        rockTarget.x -= (MIN_LOOK_RUN - run) * bx;
        rockTarget.z -= (MIN_LOOK_RUN - run) * bz;
      }
    }
    const cx = camera.position.x;
    const cz = camera.position.z;
    const lo = camGround.y(cx, cz) + MIN_CAMERA_Y;
    if (camera.position.y < lo) camera.position.y = lo;
    const hi = camGround.ceil(cx, cz) - CAM_CEIL_CLEAR;
    if (camera.position.y > hi) camera.position.y = hi;
  }
  // Gorge part 3 (C4): 0 in the open, 1 under a ceiling; the zoom view eases
  // toward camzoom.js's CAVE_VIEW by it, and the view shown is exactly
  // caveView(zoom view, caveBlend), so it is never nearer than the cave view
  // itself (final review C1). Raised ground only. setAvatar resets it, and it
  // snaps (rather than eases) wherever snapPull is set.
  //  - caveHold: seconds she has been out while the blend is still up; the
  //    blend only eases out after PULL_HOLD of them in a row.
  //  - The blend's rate is CAVE_IN_RATE / CAVE_OUT_RATE, slowed further so
  //    the view moves at most PULL_IN_SPEED m/s going in and PULL_OUT_SPEED
  //    coming out (`full` is how far the whole blend moves the view), so even
  //    the far step glides. Under a ceiling a zoom press changes only the
  //    remembered step; it shows once she is out.
  let caveBlend = 0;
  let caveHold = 0;
  let snapCave = true;
  /** @param {number} dt @param {number} full */
  function stepCaveBlend(dt, full) {
    const p = /** @type {THREE.Object3D} */ (avatar).position;
    const target = underCeiling(ground, p.x, p.y, p.z) ? 1 : 0;
    if (reducedMotion || snapCave) {
      snapCave = false;
      caveHold = 0;
      return target;
    }
    if (target >= caveBlend) {
      caveHold = 0;
      const rate = full > 0 ? Math.min(CAVE_IN_RATE, PULL_IN_SPEED / full) : CAVE_IN_RATE;
      return Math.min(target, caveBlend + rate * dt);
    }
    caveHold += dt;
    if (caveHold < PULL_HOLD) return caveBlend;
    const rate = full > 0 ? Math.min(CAVE_OUT_RATE, PULL_OUT_SPEED / full) : CAVE_OUT_RATE;
    return Math.max(target, caveBlend - rate * dt);
  }
  // Writes the cave view into camView (raised ground only).
  /** @param {number} dt */
  function applyCaveView(dt) {
    const d = camView.dist;
    const h = camView.height;
    const full = Math.hypot(d - Math.min(d, CAVE_VIEW.dist), h - Math.min(h, CAVE_VIEW.height));
    caveBlend = stepCaveBlend(dt, full);
    caveView(camView, caveBlend, camView);
  }

  const rig = {
    // The walk's ground is also the camera's, until the area hands it its own (setCameraGround, which holds only until the next setGround or reset).
    setGround(/** @type {typeof FLAT_GROUND} */ g) {
      camGround = g;
    },
    setCameraGround(/** @type {typeof FLAT_GROUND | null | undefined} */ g, /** @type {typeof FLAT_GROUND} */ walkGround) {
      camGround = g || walkGround;
    },
    // A new walk: the camera's ground, the rock pull and the cave view go back to their starts. The zoom step stays (walk.js sets it at every walk start).
    resetForAvatar() {
      camGround = FLAT_GROUND;
      rockFrac = 1;
      rockHold = 0;
      snapRock = true;
      caveBlend = 0;
      caveHold = 0;
      snapCave = true;
    },
    // The camera's members of the player's API (src/player.js adds them to it).
    api: {
      // Camera zoom step (camzoom.js). `instant` skips the ease — walk start
      // uses it so a walk never opens with the camera gliding out. Under
      // reducedMotion every change is instant.
      setCameraZoom(/** @type {number} */ step, /** @type {{ instant?: boolean }} */ { instant = false } = {}) {
        camTarget = clampZoomStep(step);
        if (instant || reducedMotion) {
          camLevel = camTarget;
          snapPull = true;
          snapRock = true;
          snapCave = true;
        }
      },
      setReducedMotion(/** @type {unknown} */ v) {
        reducedMotion = !!v;
      },
      // The step the camera is easing toward, and where it is now. Read by
      // tests; nothing in the game needs them.
      get cameraZoomStep() {
        return camTarget;
      },
      get cameraZoomLevel() {
        return camLevel;
      },
      // 0 in the open, 1 under a ceiling (C4); read by tests.
      get cameraCaveBlend() {
        return caveBlend;
      },
      // The eased safety pull-in, 0..1 (1 = no pull); read by tests.
      get cameraPull() {
        return camPull;
      },
    },
    // The camera's half of the player's frame: eases the zoom, pulls the camera in off walls, follows the float and the drawn cat,
    // and (raised ground) clears rock and ceilings. `floatCfg`/`floatLift` are the Reef's float; `climbOff` is the climb arc's render offset.
    /** @param {THREE.Object3D} av @param {typeof FLAT_GROUND} gr @param {number} dt @param {number} yaw @param {number} pitch @param {unknown} floatCfg @param {number} floatLift @param {import('./types/render.js').XZ & { y: number }} climbOff @param {import('./types/render.js').Disc[]} colliders @param {import('./types/render.js').Bounds | null} bounds */
    update(av, gr, dt, yaw, pitch, floatCfg, floatLift, climbOff, colliders, bounds) {
      avatar = av;
      ground = gr;
      camLevel = easeZoomLevel(camLevel, camTarget, dt, reducedMotion);
      zoomView(camLevel, camView);
      if (floatCfg) camView.dist *= FLOAT_CAM.dist / ZOOM_STEPS[DEFAULT_ZOOM_STEP].dist; // under the sea the camera sits a little nearer (4.0 m at the default step)
      camLift = floatLift * FLOAT_CAM.follow; // the camera follows 60 percent of the float; the rest of a kick shows as the cat leaving the middle of the picture
      if (!ground.flat) applyCaveView(Math.max(dt, 0));
      cameraOffset(yaw, pitch, camView.dist, camView.height, camOff);
      // At or inside the default distance this is exactly 1, so the shipped
      // camera is untouched; beyond it the camera is kept out of buildings
      // and off the far side of the map edge (camzoom.js).
      const pull = cameraPullScale(avatar.position, camOff, camView.dist, colliders, bounds);
      camPull = stepPull(camPull, pull, Math.max(dt, 0), camView.dist);
      camOff.multiplyScalar(camPull);
      camOff.y += camLift; // the Reef: the camera rises with the float (0 everywhere else)
      camera.position.copy(avatar.position).add(camOff);
      camera.position.x += climbOff.x; camera.position.y += climbOff.y; camera.position.z += climbOff.z; // follow the DRAWN cat
      if (camera.position.y < MIN_CAMERA_Y) camera.position.y = MIN_CAMERA_Y;
      if (!ground.flat) placeCameraOnGround(Math.max(dt, 0));
      camera.lookAt(avatar.position.x + climbOff.x, avatar.position.y + climbOff.y + camLift + CAT_LOOK_Y, avatar.position.z + climbOff.z);
      if (!ground.flat) camera.lookAt(rockTarget);
    },
  };
  return rig;
}
