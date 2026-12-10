// The picture of both cats: the shared camera on the middle of the two, widened until both fit, and the HUD's edge marks.
// Lifted out of start()'s frame (src/coop/index.js); `mid`, `one` and `two` are this frame's points, read from the cats there.
import * as THREE from 'three';
import { neededLevel, catPoints, easeLevel, offsetAt, inBox, SAFE_W, SAFE_H, CAT_TOP } from './framing.js';
import { edgeMarker } from './rules.js';
import { phrase } from '../clanphrases.js';
import { DEFAULT_PITCH } from '../player.js';
import { CAT_LOOK_Y } from '../cat/model.js';
import { MIN_CAMERA_Y, cameraPullScale, cameraClearFraction, CAM_CEIL_CLEAR, MIN_CAM_DIST, CAVE_VIEW } from '../camzoom.js';
import { underCeiling } from '../caves.js';
/** @typedef {import('../types/coop.js').CoopKit} CoopKit */

const TIGHT_PULL = 0.6; // the camera pulled in below this share: the tight-place rule
const LOOK_AHEAD = 0.3; // seconds of a cat's own pace the camera widens for
const MAX_AHEAD = 2; // metres

/** `p` moved a little along the way it is going (a copy-free nudge of the framing point, never of the cat). */
function ahead(/** @type {import('../types/coop.js').XZ} */ p, /** @type {THREE.Vector2} */ v) {
  const m = Math.hypot(v.x, v.y);
  const k = m > 1e-6 ? Math.min(LOOK_AHEAD, MAX_AHEAD / m) : 0;
  p.x += v.x * k; p.z += v.y * k;
}

export function createSharedView(/** @type {CoopKit} */ kit, /** @type {{ view: () => { w: number, h: number }, lens: import('../types/coop.js').Lens, vel: { a: THREE.Vector2, b: THREE.Vector2 }, scr: { x: number, y: number }[] }} */ { view, lens, vel, scr }) {
  const { ctx, state, w, hub, heading, hud, nameOne, nameTwo } = kit;
  const proj = new THREE.Vector3();
  const off = new THREE.Vector3();
  const look = new THREE.Vector3(), wish = new THREE.Vector3(); // the camera's look point and wanted spot, for the ground checks
  const soon1 = new THREE.Vector3();
  const soon2 = new THREE.Vector3();

  return function sharedView(/** @type {number} */ dt, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {boolean} */ split, /** @type {number} */ top, /** @type {THREE.Vector3} */ mid, /** @type {THREE.Vector3} */ one, /** @type {THREE.Vector3} */ two) {
    const cat = s.cat;
    const area = s.areaData;
    const body = /** @type {NonNullable<typeof w.mover>} */ (w.mover).body;
    if (!split) {
      const base = ctx.player.cameraZoomLevel ?? 1;
      // the widening looks a moment ahead, so cats running apart are not caught by the easing
      soon1.copy(one); soon2.copy(two);
      ahead(soon1, vel.a); ahead(soon2, vel.b);
      const need = neededLevel(catPoints(soon1, soon2), Math.min(base, top), mid, heading.yaw, lens, top);
      w.level = Math.min(top, easeLevel(Math.max(w.level, Math.min(base, top)), Math.max(need, Math.min(base, top)), dt, !!s.reducedMotion));
      state.level = w.level;
      offsetAt(w.level, heading.yaw, DEFAULT_PITCH, off);
      const dist = Math.hypot(off.x, off.z);
      let want = cameraPullScale(mid, off, dist, area.colliders, area.bounds);
      const gnd = area.cameraGround ?? s.ground;
      if (!gnd.flat) { // raised ground (the Gorge, the Old House): the camera keeps out of rock and under ceilings, and comes in close under a cave's roof, as cat one's own does (M5)
        look.set(mid.x, mid.y + CAT_LOOK_Y, mid.z);
        wish.set(mid.x + off.x, Math.max(MIN_CAMERA_Y, mid.y + off.y), mid.z + off.z);
        want = Math.min(want, cameraClearFraction(look, wish, gnd));
        if (underCeiling(s.ground, cat.position.x, cat.position.y, cat.position.z) || underCeiling(s.ground, body.position.x, body.position.y, body.position.z)) want = Math.min(want, CAVE_VIEW.dist / dist);
        want = Math.max(want, MIN_CAM_DIST / Math.hypot(off.x, off.y, off.z));
      }
      w.pull = want < w.pull ? w.pull + (want - w.pull) * (1 - Math.exp(-20 * dt)) : w.pull + (want - w.pull) * (1 - Math.exp(-2 * dt));
      if (s.reducedMotion) w.pull = want;
      ctx.camera.position.set(mid.x + off.x * w.pull, Math.max(MIN_CAMERA_Y, mid.y + off.y * w.pull), mid.z + off.z * w.pull);
      if (!gnd.flat) {
        const cp = ctx.camera.position;
        cp.y = Math.min(Math.max(cp.y, gnd.y(cp.x, cp.z) + MIN_CAMERA_Y), gnd.ceil(cp.x, cp.z) - CAM_CEIL_CLEAR);
      }
      ctx.camera.lookAt(mid.x, mid.y + CAT_LOOK_Y, mid.z);
      ctx.camera.updateMatrixWorld(true);
      w.tight = w.pull < TIGHT_PULL || !inBox(catPoints(one, two), ctx.camera); // a building has pulled the camera in, or a cat is out of the safe box
      state.tight = w.tight;
      /** @type {typeof state & { pull?: number }} */ (state).pull = w.pull;
    }
    if (hud && !split) {
      const { w: width, h } = view();
      const holds = hub.holds();
      const pts = [one, two];
      for (let i = 0; i < 2; i++) {
        proj.set(pts[i].x, pts[i].y + CAT_TOP, pts[i].z).project(ctx.camera);
        scr[i].x = (proj.x + 1) / 2 * width; scr[i].y = (1 - proj.y) / 2 * h;
        const outSafe = Math.abs(proj.x) > SAFE_W || Math.abs(proj.y) > SAFE_H || !(proj.z <= 1);
        hud.edge(i, edgeMarker(proj, width, h, undefined, w.pull < TIGHT_PULL && outSafe), phrase('coop.edge', i ? nameTwo() : nameOne()));
        hud.ring(i, holds[i], scr[i].x, scr[i].y);
      }
    }
  };
}
