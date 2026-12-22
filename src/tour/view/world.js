// The stop's own world seen from the basket (?balloonview=1): while the walk draws, the game's camera is put in the basket for
// the draw only. The walk's scene calls onBeforeRender just before each draw and onAfterRender just after, so the camera is moved
// there and put back at once: nothing of the walk (the follow camera, the shadows' fit, a job's glimpse) ever sees it moved. The
// world's fog reaches further for the draw (by the basket's height), so a misty world is not a grey wall from the air.
// Her cat and the balloon on the ground are hidden for the draw (she is in the basket), and the walk's own buttons and cards
// stay hidden until the basket is down (or, going home, for good: the walk ends in the cloud). The grass, a patch laid round the
// camera for a cat's eye, is hidden while the basket is high (from up there its near tufts are great green blades).
import { Vector3, Quaternion } from 'three';

/** @typedef {{ dx: number, dy: number, dz: number, yaw: number, pitch: number }} WorldPose */
const HIGH = 5; // metres above the ground: higher than this the grass is not drawn

/**
 * `camera`: the game's; without it, the perspective camera that draws the walk's scene (the game's own: the corner map and the
 * mirrors draw scenes of their own).
 * @param {{ scene: import('three').Scene, camera?: import('three').PerspectiveCamera | null, spot: { x: number, y: number, z: number },
 *   hide?: (import('three').Object3D | null | undefined)[] }} o
 */
export function worldView({ scene, camera = null, spot, hide = [] }) {
  /** @type {WorldPose | null} */ let pose = null;
  let fov = 60, look = { yaw: 0, pitch: 0 }, held = false;
  const keep = { pos: new Vector3(), quat: new Quaternion(), fov: 60, order: /** @type {import('three').EulerOrder} */ ('XYZ') };
  /** @type {import('three').PerspectiveCamera | null} */ let cam = null;
  const shown = /** @type {boolean[]} */ ([]);
  const grass = scene.getObjectByName?.('grass') ?? null; let grassWas = false;
  /** @type {{ near?: number, far?: number, density?: number }} */ const keepFog = {};
  const before = scene.onBeforeRender, after = scene.onAfterRender;
  const mine = (/** @type {Parameters<typeof scene.onBeforeRender>} */ ...a) => {
    before.apply(scene, a);
    const c = /** @type {import('three').PerspectiveCamera} */ (a[2]);
    if (!pose || held || !(camera ? c === camera : c?.isPerspectiveCamera)) return;
    held = true;
    cam = c;
    keep.pos.copy(c.position); keep.quat.copy(c.quaternion); keep.fov = c.fov; keep.order = c.rotation.order;
    c.position.set(spot.x + pose.dx, spot.y + pose.dy, spot.z + pose.dz);
    c.rotation.set(pose.pitch + look.pitch, pose.yaw + look.yaw, 0, 'YXZ');
    if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    hide.forEach((o, i) => { shown[i] = !!o?.visible; if (o) o.visible = false; });
    grassWas = !!grass?.visible; if (grass && pose.dy > HIGH) grass.visible = false;
    const fog = /** @type {{ near?: number, far?: number, density?: number } | null} */ (scene.fog);
    if (fog) { // (the world's mist is set for a cat on the ground: from the basket it reaches as far again as she is high)
      keepFog.near = fog.near; keepFog.far = fog.far; keepFog.density = fog.density;
      const up = Math.max(0, pose.dy);
      if (fog.far !== undefined && fog.near !== undefined) { fog.near += up * 2; fog.far += up * 4; }
      if (fog.density !== undefined) fog.density *= 20 / (20 + up * 3);
    }
  };
  const mineAfter = (/** @type {Parameters<typeof scene.onAfterRender>} */ ...a) => {
    after.apply(scene, a);
    if (!held || a[2] !== cam || !cam) return;
    held = false;
    const c = cam;
    c.position.copy(keep.pos); c.rotation.order = keep.order; c.quaternion.copy(keep.quat);
    if (c.fov !== keep.fov) { c.fov = keep.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    hide.forEach((o, i) => { if (o) o.visible = shown[i]; });
    if (grass) grass.visible = grassWas;
    const fog = /** @type {{ near?: number, far?: number, density?: number } | null} */ (scene.fog);
    if (fog) { if (keepFog.near !== undefined) fog.near = keepFog.near; if (keepFog.far !== undefined) fog.far = keepFog.far; if (keepFog.density !== undefined) fog.density = keepFog.density; }
  };
  scene.onBeforeRender = mine;
  scene.onAfterRender = mineAfter;
  return {
    /** The pose for the next draws (null: the walk's own camera), her look round, the view's vertical field. */
    set(/** @type {WorldPose | null} */ p, /** @type {{ yaw: number, pitch: number }} */ l, /** @type {number} */ f) { pose = p; look = l; fov = f; },
    release() {
      pose = null;
      if (scene.onBeforeRender === mine) scene.onBeforeRender = before; // (anything that wrapped us since keeps its wrap, and we do nothing)
      if (scene.onAfterRender === mineAfter) scene.onAfterRender = after;
    },
  };
}

/** Hide the walk's buttons and cards (the HUD, the Ready card, the toasts) while the basket is in the air; the returned call shows them again. */
export function hideWalkScreen(/** @type {Document} */ doc) {
  const els = ['hud', 'overlay', 'cloud-toasts'].map((id) => doc.getElementById(id)).filter((e) => !!e);
  const was = els.map((e) => e.style.visibility);
  for (const e of els) e.style.visibility = 'hidden';
  let back = false;
  return () => { if (back) return; back = true; els.forEach((e, i) => { e.style.visibility = was[i]; }); };
}
