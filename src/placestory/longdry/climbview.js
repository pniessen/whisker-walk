// The Gorge chapter's camera. The climb is cut into tall rock: with the crag, the east wall or the next leg behind her, the walk's
// camera (game side: src/player.js) is pulled in against her (a screen full of fur) or stops just inside the drawn rock's bumps (a
// flat brown wall). There, this puts the camera higher over her instead, on the SAME heading, so the stick still steers as it did.
// Called after player.update, every frame the chapter is shown. Where the walk's camera has a clear view it is left alone.
import { Vector3 } from 'three';
import { underCeiling } from '../../caves.js';
import { zoomView, DEFAULT_ZOOM_STEP } from '../../camzoom.js';
import { CAT_LOOK_Y } from '../../cat/model.js';

/** @typedef {{ y(x: number, z: number): number, ceil(x: number, z: number): number }} Ground */
/** @typedef {{ viewYaw?: () => number, cameraZoomLevel?: number, climbOffset?: Vector3 }} Player */
/** @typedef {{ position: Vector3, lookAt?: (target: Vector3) => void }} Camera */

export const NEAR = 3; // metres: the walk's camera nearer than this is pressed against her
const NEAR_OUT = 3.3; // and it is let go again only past this
const OVER = 0.35; // metres the line of sight keeps over the ground (and over her head)
const OVER_FAR = 0.8; // and farther out, over the lips' stones, which stand higher than the ground says
const BUMP = 0.5; // metres the drawn rock may stand out of the ground's own walls
const PITCH = 0.18; // the walk camera's usual pitch (catcam.js)
const MIN_R = 4.2, MAX_R = 6;
const SHORT = 3.5; // metres: the nearer distance tried at each height
const STEEPEST = 1.75; // radians: a little past straight over her, to see her over a wall at her back
const RUN = 1; // metres the camera is always behind what it looks at, so the picture never rolls over
const STEPS = 16;

// Whether nothing solid stands between her and a camera at `c`, the drawn rock's bumps included.
export function clearView(/** @type {Ground} */ ground, /** @type {Vector3} */ look, /** @type {Vector3} */ c) {
  const dx = c.x - look.x, dy = c.y - look.y, dz = c.z - look.z;
  const flat = Math.hypot(dx, dz);
  const ux = flat > 1e-6 ? dx / flat : 0, uz = flat > 1e-6 ? dz / flat : 0;
  const open = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, over = OVER) => y > ground.y(x, z) + over && y < ground.ceil(x, z) - OVER;
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS;
    const x = look.x + dx * t, y = look.y + dy * t, z = look.z + dz * t;
    const over = flat * t > 1 ? OVER_FAR : OVER;
    if (!open(x, y, z, over)) return false;
    if (flat * t > BUMP && !open(x + ux * BUMP, y, z + uz * BUMP, over)) return false;
    const r = BUMP / 2; // nor close past an edge beside the line
    if (!open(x + r, y, z, 0) || !open(x - r, y, z, 0) || !open(x, y, z + r, 0) || !open(x, y, z - r, 0)) return false;
  }
  // room round the camera too (two reaches: a lip is narrower than one of them)
  return [BUMP / 2, BUMP].every((r) => open(c.x + r, c.y, c.z) && open(c.x - r, c.y, c.z) && open(c.x, c.y, c.z + r) && open(c.x, c.y, c.z - r));
}

/** @param {{ ground: Ground, camera?: Camera, player?: Player }} walk */
export function createClimbView({ ground, camera, player }) {
  const look = new Vector3(), at = new Vector3(), want = new Vector3();
  const view = { dist: 0, height: 0 };
  let held = false;

  // At each height from the walk's own upward: its distance, else a little nearer (so she still sees far from the ledge's edge).
  function best(/** @type {number} */ yaw) {
    zoomView(player?.cameraZoomLevel ?? DEFAULT_ZOOM_STEP, view);
    const back = view.dist * Math.cos(PITCH), up = view.height + view.dist * Math.sin(PITCH) * 0.9 - CAT_LOOK_Y;
    const r = Math.min(MAX_R, Math.max(MIN_R, Math.hypot(back, up)));
    for (let e = Math.atan2(up, back); e < STEEPEST; e += 0.08) {
      for (const d of [r, SHORT]) {
        const h = d * Math.cos(e);
        at.set(look.x + Math.sin(yaw) * h, look.y + d * Math.sin(e), look.z + Math.cos(yaw) * h);
        if (clearView(ground, look, at)) return want.copy(at);
      }
    }
    return want.set(look.x, look.y + r, look.z); // straight over her: nothing overhangs the climb
  }

  // a camera offset as (how far behind on her heading, how high), and back again
  const polar = (/** @type {Vector3} */ from, /** @type {number} */ yaw) => {
    const x = from.x - look.x, y = from.y - look.y, z = from.z - look.z;
    const h = x * Math.sin(yaw) + z * Math.cos(yaw);
    return { d: Math.hypot(h, y), e: Math.atan2(y, h) };
  };
  const place = (/** @type {{ d: number, e: number }} */ p, /** @type {number} */ yaw) =>
    at.set(look.x + Math.sin(yaw) * p.d * Math.cos(p.e), look.y + p.d * Math.sin(p.e), look.z + Math.cos(yaw) * p.d * Math.cos(p.e));
  const now = { d: 0, e: 0 };

  return {
    /** @param {Vector3} cat @param {number} dt (0: go there at once) */
    update(cat, dt) {
      if (!camera?.position?.isVector3 || underCeiling(ground, cat.x, cat.y, cat.z)) { held = false; return; }
      look.copy(cat);
      if (player?.climbOffset?.isVector3) look.add(player.climbOffset);
      look.y += CAT_LOOK_Y;
      const heading = player?.viewYaw?.();
      const yaw = Number.isFinite(heading) ? Number(heading) : 0;
      const jammed = camera.position.distanceTo(look) < (held ? NEAR_OUT : NEAR) || !clearView(ground, look, camera.position);
      if (!jammed && !held) return;
      if (!held) Object.assign(now, polar(camera.position, yaw));
      const to = polar(jammed ? best(yaw) : camera.position, yaw);
      const k = dt > 0 ? 1 - Math.exp(-6 * dt) : 1;
      now.d += (to.d - now.d) * k;
      now.e += (to.e - now.e) * k;
      // never through the rock on the way: up only as far as it takes, else straight to the clear one
      let rise = 0;
      while (rise < 24 && !clearView(ground, look, place(now, yaw))) { now.e = Math.min(STEEPEST, now.e + 0.06); rise++; }
      if (rise === 24) Object.assign(now, to);
      held = jammed || Math.abs(to.d - now.d) > 0.05 || Math.abs(to.e - now.e) > 0.02;
      camera.position.copy(place(now, yaw));
      // looks a little past her when nearly overhead, so the picture never rolls over
      const short = Math.max(0, RUN - now.d * Math.cos(now.e));
      camera.lookAt?.(at.set(look.x - Math.sin(yaw) * short, look.y, look.z - Math.cos(yaw) * short));
    },
  };
}
