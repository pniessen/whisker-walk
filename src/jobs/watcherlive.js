// The watcher's body and its faint view cone (THREE). The actor is any object with
// `group` and `lookAt(point)`; `act(name)` and `voice` are used when present.
import { THREE } from './tools.js';

/** @typedef {{ voice?: string, lookAt?: (p: XYZ) => void, faceTo?: (p: XYZ) => void, act?: (name: string) => void }} WatchActor */
/** @typedef {import('../types/jobs.js').XZ} XZ */
/** @typedef {import('../types/jobs.js').XYZ} XYZ */
/** @typedef {import('../types/jobs.js').JobKit} JobKit */
const NEAR = 8, FAN_ALPHA = 0.26, FADE_RATE = 6, HEAD_Y = 1, LOOK_AHEAD = 5, CHIN_LIFT = 1.2, TELL_RATE = 8;

const FAN_LIFT = 0.04; // metres above the ground the fan lies
const LIFTED = (/** @type {((x: number, z: number) => number) | null} */ groundY, /** @type {number} */ x, /** @type {number} */ z) => (groundY ? groundY(x, z) : 0) + FAN_LIFT;

export function createWatcherLive(/** @type {{ scene: import('three').Scene, watcher: ReturnType<typeof import('./watcher.js').createWatcher>, actor: WatchActor, reduced?: boolean, cues?: JobKit['cues'], groundY?: ((x: number, z: number) => number) | null }} */ { scene, watcher, actor, reduced = false, cues, groundY = null }) {
  const SEG = 14, r = watcher.depth, h = watcher.half;
  const pos = [0, 0, 0], idxs = [];
  for (let i = 0; i <= SEG; i++) {
    const a = -h + (2 * h * i) / SEG; // local +z is the facing; yaw rotates the mesh
    pos.push(Math.sin(a) * r, 0, Math.cos(a) * r);
    if (i > 0) idxs.push(0, i, i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idxs);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd166, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const cone = new THREE.Mesh(geo, mat);
  cone.castShadow = false; cone.receiveShadow = false;
  cone.userData.noMerge = true;
  const fanY = LIFTED(groundY, watcher.at.x, watcher.at.z); // the fan follows the ground under the watcher
  cone.position.set(watcher.at.x, fanY, watcher.at.z);
  cone.renderOrder = 2;
  scene.add(cone);

  let tellK = 0, latched = false, scaleK = 1;
  const out = { seen: false };
  const target = new THREE.Vector3();
  const cat = { x: 0, z: 0, high: false, stalking: false }; // scratch, reused every frame

  function update(/** @type {number} */ dt, /** @type {XZ} */ catPos, /** @type {{ high?: boolean, stalking?: boolean }} */ catState = {}) {
    const { yaw, telling } = watcher.tick(dt);
    // head: look along the current yaw; the chin lift is a raised look target (a pose when reduced)
    const goal = telling ? 1 : 0;
    tellK = reduced ? goal : tellK + (goal - tellK) * Math.min(1, TELL_RATE * dt);
    target.set(watcher.at.x + Math.sin(yaw) * LOOK_AHEAD, HEAD_Y + CHIN_LIFT * tellK, watcher.at.z + Math.cos(yaw) * LOOK_AHEAD);
    actor.lookAt?.(target);
    actor.faceTo?.(target); // the whole body turns to the cone's yaw
    cone.rotation.y = yaw;

    cat.x = catPos.x; cat.z = catPos.z; cat.high = !!catState.high; cat.stalking = !!catState.stalking;
    // the drawn fan is the real reach: it shrinks while the cat stalks, eased like the opacity
    const wantK = watcher.reach(cat) / watcher.depth;
    // grows at once (never smaller than the real reach), eases only the shrink
    scaleK = reduced || wantK >= scaleK ? wantK : scaleK + (wantK - scaleK) * Math.min(1, FADE_RATE * dt);
    if (Math.abs(scaleK - wantK) < 0.002) scaleK = wantK;
    cone.scale.set(scaleK, 1, scaleK);
    const near = Math.hypot(cat.x - watcher.at.x, cat.z - watcher.at.z) <= NEAR;
    const want = near && !watcher.hidden(cat) ? FAN_ALPHA : 0;
    mat.opacity = reduced ? want : mat.opacity + (want - mat.opacity) * Math.min(1, FADE_RATE * dt);
    if (Math.abs(mat.opacity - want) < 0.002) mat.opacity = want;
    cone.visible = mat.opacity > 0;
    const seen = watcher.sees(cat);
    if (!seen) latched = false; // a new sighting may play the reaction again
    out.seen = seen;
    return out;
  }

  function spotted() {
    if (latched) return; // once per sighting
    latched = true;
    if (actor.act) actor.act('shoo');
    cues?.play(actor.voice || 'call', { x: watcher.at.x, y: fanY, z: watcher.at.z });
  }

  function dispose() {
    scene.remove(cone);
    geo.dispose();
    mat.dispose();
  }

  return { update, spotted, cone, dispose };
}
