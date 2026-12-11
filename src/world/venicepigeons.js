// Venice's pigeons (stage b, part of the place's life): a flock on the square that pecks about and flutters up out of the way when the cat comes close, then lands somewhere
// else. They are only scenery: not critters, nothing to hunt, catch or press, and nothing is saved. Three instanced meshes (bodies, left wings, right wings), so the whole
// flock costs three draws. No Math.random and no clock of its own. Reduced motion: no pecking or wing beats; they glide low out of the way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { paint, box } from './venicekit.js';

const BACK = 0x7f8794, WING = 0x9aa3b0, DARK = 0x474d58, NECK = 0x4f8576, FOOT = 0xd8756a, BEAK = 0x3a3c40;
export const SCARE = 2.4; // metres: the cat this close and a pigeon goes up
const FLY = 1.7; // seconds in the air
const FOLDED = Math.PI / 2; // a resting wing is turned back along the body and stood on its side

function bodyShape() {
  const parts = [
    paint(new THREE.SphereGeometry(0.11, 7, 4).scale(0.85, 0.85, 1.35).translate(0, 0.14, 0), BACK),
    paint(new THREE.SphereGeometry(0.058, 6, 4).translate(0, 0.27, 0.11), DARK),
    paint(new THREE.CylinderGeometry(0.045, 0.062, 0.09, 5, 1, true).rotateX(0.5).translate(0, 0.21, 0.09), NECK),
    paint(new THREE.ConeGeometry(0.02, 0.06, 4).rotateX(Math.PI / 2).translate(0, 0.265, 0.185), BEAK),
    paint(box(0.09, 0.025, 0.14).translate(0, 0.14, -0.18), DARK),
  ];
  for (const s of [-1, 1]) parts.push(paint(new THREE.ConeGeometry(0.016, 0.1, 3, 1, true).rotateX(Math.PI).translate(s * 0.04, 0.05, 0.01), FOOT));
  return mergeGeometries(parts);
}
/** One wing, its shoulder at the origin, reaching out toward `side`. */
function wingShape(/** @type {number} */ side) {
  return mergeGeometries([
    paint(box(0.2, 0.015, 0.13).translate(side * 0.1, 0, -0.01), WING),
    paint(box(0.08, 0.016, 0.08).translate(side * 0.23, 0, -0.03), DARK),
  ]);
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean }} ctx */
export function createPigeons({ scene, reducedMotion = false }) {
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 });
  const n = P.PIGEONS.length;
  const meshes = [bodyShape(), wingShape(-1), wingShape(1)].map((g, i) => {
    const m = new THREE.InstancedMesh(g, mat, n);
    m.name = `venice:pigeons-${['body', 'left', 'right'][i]}`;
    m.frustumCulled = false; // they move about the square
    m.castShadow = false; // small, and the shadow pass is not free on an iPad
    Object.assign(m.userData, { noContactShadow: true, noMerge: true });
    scene.add(m);
    return m;
  });
  const birds = P.PIGEONS.map((p, i) => ({ x: p.x, z: p.z, y: 0, yaw: hash01(p.x, p.z, 5) * Math.PI * 2, from: p, to: p, air: -1 }));
  let clock = 0, flights = 0;

  const bird = new THREE.Object3D(), wing = new THREE.Object3D(), m4 = new THREE.Matrix4();
  function draw() {
    for (const [i, b] of birds.entries()) {
      const flying = b.air >= 0;
      const peck = flying || reducedMotion ? 0 : Math.max(0, Math.sin(clock * 3 + i * 2.3)) ** 6 * 0.55;
      bird.position.set(b.x, b.y, b.z);
      bird.rotation.set(peck, b.yaw, 0, 'YXZ');
      bird.updateMatrix();
      meshes[0].setMatrixAt(i, bird.matrix);
      const beat = reducedMotion ? 0.1 : Math.sin(clock * 24 + i) * 0.9;
      for (const [k, side] of [-1, 1].entries()) {
        wing.position.set(side * (flying ? 0.085 : 0.095), flying ? 0.18 : 0.15, flying ? 0 : 0.06);
        if (flying) wing.rotation.set(0, 0, side * beat);
        else wing.rotation.set(FOLDED, side * FOLDED, 0, 'YXZ');
        wing.scale.setScalar(flying ? 1.25 : 0.82);
        wing.updateMatrix();
        meshes[k + 1].setMatrixAt(i, m4.multiplyMatrices(bird.matrix, wing.matrix));
      }
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  }

  /** A landing place well away from the cat that no other pigeon is already at or bound for. */
  function landing(/** @type {{ x: number, z: number }} */ cat, /** @type {number} */ i) {
    const L = P.PIGEON_LANDS;
    for (let k = 0; k < L.length * 3; k++) {
      const at = L[(flights * 5 + k) % L.length];
      const spot = { x: at.x + (hash01(i, flights, 6) - 0.5) * 2.2, z: at.z + (hash01(flights, i, 7) - 0.5) * 2.2 };
      if (Math.hypot(spot.x - cat.x, spot.z - cat.z) > SCARE * 2 && birds.every((o) => Math.hypot(o.to.x - spot.x, o.to.z - spot.z) > 0.45)) return spot;
    }
    return P.PIGEONS[i];
  }

  draw();
  return {
    birds,
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number } | null | undefined} */ cat) {
      const d = dt > 0 ? Math.min(dt, 0.1) : 0;
      clock += d;
      for (const [i, b] of birds.entries()) {
        if (b.air < 0) {
          if (cat && cat.y < 1.8 && Math.hypot(b.x - cat.x, b.z - cat.z) < SCARE) {
            flights++;
            b.from = { x: b.x, z: b.z };
            b.to = landing(cat, i);
            b.yaw = Math.atan2(b.to.x - b.x, b.to.z - b.z);
            b.air = 0;
          }
          continue;
        }
        b.air += d / (FLY * (0.85 + hash01(i, 1, 8) * 0.35));
        const k = Math.min(1, b.air), e = k * k * (3 - 2 * k);
        b.x = b.from.x + (b.to.x - b.from.x) * e;
        b.z = b.from.z + (b.to.z - b.from.z) * e;
        b.y = Math.sin(Math.PI * k) * (reducedMotion ? 0.5 : 1.3 + hash01(i, 2, 9));
        if (k >= 1) { b.air = -1; b.y = 0; }
      }
      draw();
    },
    dispose() {
      for (const m of meshes) {
        scene.remove(m);
        m.geometry.dispose();
        m.dispose();
      }
      mat.dispose();
    },
  };
}
