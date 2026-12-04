// What is seen of the Fairground story each frame: the rings and the run-up line, the star, the chalk marks and the
// rosette, the ribbons over their heads, and the camera for the star hop.
import * as THREE from 'three';
import * as L from './layout.js';
import { middleRadius } from './rules.js';

const FINIAL_R = 2.2; // m from the bandstand's middle: a camera this near looks past its finial

/**
 * @param {import('./types.js').Ctx} c @param {THREE.PerspectiveCamera | undefined} camera
 * @param {THREE.Object3D | undefined} roof the bandstand's
 */
export function createFairView(c, camera, roof) {
  const { host, session, fair, rival, cast } = c;
  const { props } = cast;
  const lookAt = new THREE.Vector3(), at = new THREE.Vector3(), view = new THREE.Vector3(), side = new THREE.Vector3();
  let clock = 0, camW = 0;
  const finial = roof?.getObjectByName('bandstandFinial');

  /** While a jump means "get off" and she is on the ride, the camera stands off to the star's side, so she sees it coming. */
  function frame(/** @type {number} */ dt) {
    const want = fair.sim.mgr.offOnly && fair.riding?.rideId === 'mgr' ? 1 : 0;
    camW += (want - camW) * Math.min(1, dt * 2.6);
    if (!want && camW < 0.002) camW = 0;
    if (!camera || !camW || session.cameraMode) return;
    // far enough that a horse two seconds out is in an upright phone's narrow picture
    const half = Math.tan(((camera.fov ?? 60) * Math.PI) / 360) * (camera.aspect || 1);
    const out = Math.max(9.5, Math.min(13, L.HORSE_R + 2.7 / half));
    camera.position.lerp(view.set(out, 3.1, 0), camW);
    at.copy(session.cat.position).setY(session.cat.position.y + 0.4).lerp(lookAt.set(2.5, 1.5, 0), camW);
    camera.lookAt(at);
  }

  /** A row of ribbons over a cat's head, facing the camera, and bigger the further off, so it reads on a phone. */
  function over(/** @type {THREE.Object3D} */ row, /** @type {{ x: number, y: number, z: number }} */ p, /** @type {number} */ high) {
    if (!row.visible) return;
    const size = camera ? Math.max(1, Math.min(2.6, Math.hypot(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z) / 4.5)) : 1;
    row.scale.setScalar(size);
    row.position.set(p.x, p.y + high + 0.1 * size, p.z);
    if (!camera) return;
    row.quaternion.copy(camera.quaternion);
    const shift = /** @type {THREE.Mesh} */ (row).geometry.userData.shift * size;
    row.position.addScaledVector(side.set(1, 0, 0).applyQuaternion(camera.quaternion), shift);
  }

  /** Up on the roof: it does not fade from under her, and its finial does not stand between her and a camera over the middle. */
  function onTop(/** @type {boolean} */ onRoof) {
    if (roof) roof.userData.fadeHold = onRoof;
    if (finial) finial.visible = !(onRoof && camera && Math.hypot(camera.position.x - L.BAND.x, camera.position.z - L.BAND.z) < FINIAL_R);
  }

  return {
    /** Everything of the Fair's that this changed, as it was. */
    restore() {
      if (roof) roof.userData.fadeHold = false;
      if (finial) finial.visible = true;
    },
    /**
     * @param {number} dt
     * @param {{ turn: 'his' | 'hers' | null, pad: boolean, open: boolean, need: number, helped: boolean, onRoof: boolean }} s
     *   turn: whose go at the pad; pad: its rings are up; open: the bandstand's marks and rosette; need: her run-up;
     *   helped: after three lost shows, the middle of the pad and the star are bigger
     */
    update(dt, { turn, pad, open, need, helped, onRoof }) {
      clock += dt;
      const beat = host.reducedMotion ? 0 : Math.sin(clock * 5);
      props.rings.userData.turn = turn;
      props.rings.visible = props.bull.visible = props.runup.visible = pad;
      const pulse = turn === 'hers' ? 1 + 0.05 * beat : 1;
      props.rings.scale.set(pulse, 1, pulse);
      // (grown, the middle's ring lies on the grass round the painted pad)
      const wide = (helped ? middleRadius(true) / middleRadius(false) : 1) * pulse;
      props.bull.scale.set(wide, 1, wide);
      props.bull.position.y = helped ? 0.035 : L.PAD_TOP + 0.012;
      props.runup.position.x = L.runStart(L.PAD, need).x;
      props.star.scale.setScalar((helped ? 1.4 : 1) * (fair.sim.mgr.offOnly ? 1.15 + 0.2 * beat : 1));
      props.chalk.visible = props.rosette.visible = open;
      props.rosette.rotation.z = host.reducedMotion ? 0 : Math.sin(clock * 3.3) * 0.18;
      frame(dt);
      onTop(onRoof);
      over(props.his, rival.position, 1.15);
      over(props.hers, session.cat.position, 1.05);
    },
  };
}
