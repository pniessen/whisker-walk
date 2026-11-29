// The watcher's body and its faint view cone (THREE). The actor is any object with
// `group` and `lookAt(point)`; `act(name)` and `voice` are used when present.
import * as THREE from 'three';

const NEAR = 8, FAN_ALPHA = 0.18, FADE_RATE = 6, HEAD_Y = 1, LOOK_AHEAD = 5, CHIN_LIFT = 1.2, TELL_RATE = 8;

export function createWatcherLive({ scene, watcher, actor, reduced = false, cues }) {
  const SEG = 14, r = watcher.depth, h = watcher.half;
  const pos = [0, 0, 0], idxs = [];
  for (let i = 0; i <= SEG; i++) {
    const a = -h + (2 * h * i) / SEG; // local +z is the facing; yaw rotates the mesh
    pos.push(Math.sin(a) * r, 0, Math.cos(a) * r);
    if (i > 0) idxs.push(0, i, i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idxs);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd166, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const cone = new THREE.Mesh(geo, mat);
  cone.castShadow = false; cone.receiveShadow = false;
  cone.userData.noMerge = true;
  cone.position.set(watcher.at.x, 0.04, watcher.at.z);
  cone.renderOrder = 2;
  scene.add(cone);

  let tellK = 0, spotCue = false;
  const target = new THREE.Vector3();

  function update(dt, catPos, catState = {}) {
    const { yaw, telling } = watcher.tick(dt);
    // head: look along the current yaw; the chin lift is a raised look target (a pose when reduced)
    const goal = telling ? 1 : 0;
    tellK = reduced ? goal : tellK + (goal - tellK) * Math.min(1, TELL_RATE * dt);
    target.set(watcher.at.x + Math.sin(yaw) * LOOK_AHEAD, HEAD_Y + CHIN_LIFT * tellK, watcher.at.z + Math.cos(yaw) * LOOK_AHEAD);
    actor.lookAt?.(target);
    cone.rotation.y = yaw;

    const cat = { x: catPos.x, z: catPos.z, high: !!catState.high, stalking: !!catState.stalking };
    const near = Math.hypot(cat.x - watcher.at.x, cat.z - watcher.at.z) <= NEAR;
    const want = near && !watcher.hidden(cat) ? FAN_ALPHA : 0;
    mat.opacity = reduced ? want : mat.opacity + (want - mat.opacity) * Math.min(1, FADE_RATE * dt);
    if (Math.abs(mat.opacity - want) < 0.002) mat.opacity = want;
    cone.visible = mat.opacity > 0;
    return { seen: watcher.sees(cat) };
  }

  function spotted() {
    if (actor.act) actor.act('shoo');
    cues?.play(actor.voice || 'call');
  }

  function dispose() {
    scene.remove(cone);
    geo.dispose();
    mat.dispose();
  }

  return { update, spotted, cone, dispose };
}
