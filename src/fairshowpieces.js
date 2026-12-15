// =============================================================================
// The Fairground's game pieces, posed (split out of src/fairshow.js): the tins,
// the ducks, the bell's marker, the runaway balloon, the wisp of candyfloss and
// the picture in the crystal ball. See fairshow.js for the whole picture.
// =============================================================================
import * as THREE from 'three';
import { SHOW } from './fairshowconst.js';
import { placeInMouth, leaveMouth } from './carrylook.js';

const ease = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => from + (to - from) * Math.min(1, Math.max(0, k));
const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

// createPieces({ area, games, built, simCat, A, gy, camera, portrait, reducedMotion, disposable })
//   → the pose functions of the game pieces, and what the show's events set going.
export function createPieces(/** @type {import('./types/fairpieces').FairPiecesDeps} */ { area, games, built, simCat, A, gy, camera, portrait, reducedMotion, disposable }) {
  // ---- the game pieces world/fair.js built ---------------------------------------------
  const tinMeshes = area.rides.tinCans ?? [];
  const duckMeshes = area.rides.ducks ?? [];
  const marker = area.rides.bell?.marker ?? null;
  const markerFrom = area.rides.bell?.from ?? 0;
  const markerTo = area.rides.bell?.to ?? 0;
  const duckY = duckMeshes[0]?.position.y ?? 0.1;
  // the shelf's own directions: along it, and out behind it (away from the counter)
  const shelf = (() => {
    const a = tinMeshes[0]?.userData.home ?? { x: 0, y: 0, z: 0 };
    const b = tinMeshes[2]?.userData.home ?? { x: 1, y: 0, z: 0 };
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const ax = (b.x - a.x) / len;
    const az = (b.z - a.z) / len;
    const mid = tinMeshes[1]?.userData.home ?? a;
    let bx = -az;
    let bz = ax;
    if ((A.tinCanCounter.x - mid.x) * bx + (A.tinCanCounter.z - mid.z) * bz > 0) { bx = -bx; bz = -bz; }
    return { ax, az, bx, bz, y: a.y, mid };
  })();
  // where each tin lies once it is down: along the shelf, either side of the middle
  const TIN_REST = Object.freeze([-0.62, 0.48, 0.66, -0.4, 0.3, -0.16]);
  const tins = tinMeshes.map((mesh) => ({ mesh, k: 0, to: 0 })); // k: 0 on the stack, 1 lying down
  let tinsMoving = false;
  // the bell's marker: how far up (0..1), and the pounce that sent it
  const mark = /** @type {{ level: number, t: number, shown: number, hits: number, from?: number }} */ ({ level: 0, t: -1, shown: 0, hits: 0 });

  let faceTried = false;
  let faceShown = 0;
  let wispOn = /** @type {THREE.Object3D | null} */ (null); // the head the wisp hangs on
  let pff = -1;      // seconds since the balloon was caught

  function poseTins(/** @type {number} */ dt) {
    if (!tinsMoving) return;
    tinsMoving = false;
    for (let i = 0; i < tins.length; i++) {
      const t = tins[i];
      const want = games.tins[i].down ? 1 : 0;
      if (t.k === want) continue;
      t.k = want > t.k ? Math.min(1, t.k + dt / SHOW.TIN_FALL) : Math.max(0, t.k - dt / SHOW.TIN_BACK);
      if (t.k !== want) tinsMoving = true;
      const home = t.mesh.userData.home;
      const k = smooth(t.k);
      const side = TIN_REST[i % TIN_REST.length];
      // off the stack: along the shelf to its place, a little back, up and over on the way
      const x = home.x + (shelf.mid.x + shelf.ax * side - home.x) * k + shelf.bx * 0.08 * k;
      const z = home.z + (shelf.mid.z + shelf.az * side - home.z) * k + shelf.bz * 0.08 * k;
      const lie = shelf.y + 0.09;
      const y = home.y + (lie - home.y) * k + Math.sin(Math.PI * t.k) * 0.32;
      t.mesh.position.set(x, y, z);
      t.mesh.rotation.set(0, 0, 0);
      // tumbling over to lie on its side, along the shelf
      t.mesh.rotateOnWorldAxis(AXIS.set(shelf.bx, 0, shelf.bz), (side < 0 ? 1 : -1) * (Math.PI / 2) * k + Math.sin(Math.PI * t.k) * 2.2);
    }
  }
  const AXIS = new THREE.Vector3();

  function poseDucks(/** @type {number} */ t, /** @type {THREE.Object3D} */ cat) {
    for (let i = 0; i < duckMeshes.length; i++) {
      const d = games.ducks[i];
      const m = duckMeshes[i];
      if (d.held) {
        placeInMouth(m, cat);
      } else {
        leaveMouth(m);
        const bob = reducedMotion ? 0 : Math.sin(t * 1.7 + i * 1.3) * 0.012;
        m.position.set(d.x, duckY + bob, d.z);
        m.rotation.set(0, d.yaw, reducedMotion ? 0 : Math.sin(t * 1.3 + i) * 0.06);
      }
    }
  }

  function poseMarker(/** @type {number} */ dt) {
    if (!marker) return;
    if (mark.hits !== games.bell.hits) { mark.hits = games.bell.hits; mark.t = 0; mark.level = games.bell.level; mark.from = mark.shown; }
    if (mark.t < 0) return;
    mark.t += dt;
    const hold = games.bell.rung ? SHOW.MARKER_HOLD * 1.6 : SHOW.MARKER_HOLD;
    if (mark.t < SHOW.MARKER_UP) {
      const k = mark.t / SHOW.MARKER_UP;
      mark.shown = ease(mark.from ?? 0, mark.level, 1 - (1 - k) * (1 - k)); // fast off the pad, slowing to its top
    } else if (mark.t < SHOW.MARKER_UP + hold) {
      mark.shown = mark.level;
    } else {
      const k = (mark.t - SHOW.MARKER_UP - hold) / SHOW.MARKER_DOWN;
      mark.shown = ease(mark.level, 0, smooth(k));
      if (k >= 1) { mark.t = -1; mark.shown = 0; }
    }
    marker.position.y = markerFrom + (markerTo - markerFrom) * mark.shown;
  }

  function poseBalloon(/** @type {number} */ t, /** @type {number} */ dt) {
    const s = games.balloon;
    const m = built.balloon;
    if (s.state === 'caught') {
      if (pff < 0) { m.visible = false; return; }
      // pff: it goes down small and soft, and is gone
      pff += dt;
      const k = Math.min(1, pff / SHOW.PFF);
      m.scale.setScalar(1 - 0.85 * smooth(k));
      m.position.y = gy(s.x, s.z) + SHOW.BALLOON_Y * (1 - smooth(k)) + 0.1;
      m.rotation.z = Math.sin(pff * 14) * 0.25 * (1 - k);
      if (k >= 1) { m.visible = false; pff = -1; }
      return;
    }
    const bob = reducedMotion ? 0 : Math.sin(t * 1.4) * 0.09;
    m.position.set(s.x, gy(s.x, s.z) + SHOW.BALLOON_Y + bob, s.z);
    m.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.08 + (s.shy ? 0.12 : 0);
  }

  function poseWisp(/** @type {THREE.Object3D} */ cat) {
    const want = games.wisp.t > 0;
    const head = cat.userData?.parts?.head ?? null;
    if (want && head && wispOn !== head) {
      // on her whiskers: beside her nose (the head's own frame; front is -z)
      built.wisp.position.set(0.075, -0.035, -0.19);
      head.add(built.wisp);
      wispOn = head;
    }
    built.wisp.visible = want && !!wispOn;
  }

  const TO_CAM = new THREE.Vector3();
  function poseFace(/** @type {number} */ dt) {
    const ball = area.rides.crystalBall;
    if (!ball) return;
    const want = games.fortune.showing ? 1 : 0;
    if (want && !faceTried) {
      // her own picture, taken once, the first time she looks in
      faceTried = true;
      let url = /** @type {string | null} */ (null);
      try { url = portrait(); } catch { url = null; }
      if (url && typeof THREE.TextureLoader === 'function' && typeof Image !== 'undefined') {
        const tex = new THREE.TextureLoader().load(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        built.faceMat.map = tex;
        built.faceMat.color.set(0xffffff);
        built.faceMat.needsUpdate = true;
        disposable.push(tex);
      }
    }
    faceShown += (want - faceShown) * Math.min(1, dt * 3);
    if (faceShown < 0.01 && !want) { built.face.visible = false; built.faceMat.opacity = 0; return; }
    built.face.visible = true;
    built.faceMat.opacity = faceShown * (built.faceMat.map ? 0.95 : 0.7);
    // on the ball's near side, whichever way it is looked at
    ball.getWorldPosition(built.face.position);
    if (camera) {
      TO_CAM.copy(camera.position).sub(built.face.position).normalize();
      built.face.position.addScaledVector(TO_CAM, 0.26);
    }
  }

  return {
    poseTins, poseDucks, poseMarker, poseBalloon, poseWisp, poseFace,
    tinsMoved() { tinsMoving = true; },
    balloonCaught() { pff = 0; },
    // the tins back on their shelf, the ducks and the marker as they were built
    reset() {
      for (const t of tins) { const h = t.mesh.userData.home; t.mesh.position.set(h.x, h.y, h.z); t.mesh.rotation.set(0, 0, 0); t.k = 0; }
      if (marker) marker.position.y = markerFrom;
    },
  };
}
