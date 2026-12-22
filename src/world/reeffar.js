// =============================================================================
// THE REEF: THE FAR VIEW AND THE AIR (beauty pass 8). Made by the walk's life (after the caster sweep), so none of it is swept, merged or counted as a caster.
// Past the 96 x 84 m seabed the water used to be one flat teal. Now it has distance, as the real sea does:
//   * THREE RINGS OF SOFT REEF RIDGES (one merged mesh, one draw): long rounded sand-and-coral rises, a low near ring, a taller middle one, the tallest and palest at the back.
//     Each ring fades at its foot into the water's own horizon colour, and each is hazier than the one before it (the same pale-in-layers rule the real sea follows).
//     Smooth sums of sines for the crest, no spikes, no slabs, no hard ends: the ring closes on itself. The rings sit 24 m and more outside the seabed, clear of every path, job and collider.
//   * TWELVE FAR LIGHT SHAFTS (a second mesh, one more draw): slanting beams from the surface, seen through the haze at 50 to 100 m, additive and faint, which breathe a little.
// Fog is off on both (the fog is gone at 40 m): the haze is baked into the vertex colours, from the sky's own two colours (reefplan WATER_LOOK), so they agree with the sky.
// Seeded (reefhash), no random number, no clock read. Reduced motion: the shafts stand still at their middle. Low rung: two rings, half the segments; lite and bare: not made.
// =============================================================================

import * as THREE from 'three';
import * as P from './reefplan.js';
import { hash01 } from './reefhash.js';
import { plain, smooth } from './reefkit.js';

const SALT = 0x66617238;
const TAU = Math.PI * 2;
export const FAR = Object.freeze({ margin: 30, scale: [1, 1.3, 1.7], height: [16, 26, 38], haze: [0.3, 0.62, 0.95], segs: { high: 72, low: 36 }, shafts: { high: 12, low: 6 }, floor: -2 });
// The ridge's cross-section: [distance outward as a share of the ring's radius, height share]. Foot, shoulder, crest, back slope, foot.
const PROFILE = Object.freeze([[0, 0], [0.06, 0.16], [0.13, 0.48], [0.2, 0.82], [0.28, 1], [0.45, 0]]);

/** @param {string} rung */ const layersFor = (rung) => (rung === 'low' ? [0, 2] : [0, 1, 2]);
/** @param {string} rung */ export const farSegs = (rung) => (rung === 'low' ? FAR.segs.low : FAR.segs.high);
/** Triangles of the whole far view on a rung: the ridges plus the shafts (0 on the lite and bare rungs). @param {string} rung */
export function farTriangles(rung) {
  if (rung === 'lite' || rung === 'bare') return 0;
  return layersFor(rung).length * farSegs(rung) * (PROFILE.length - 1) * 2 + (rung === 'low' ? FAR.shafts.low : FAR.shafts.high) * 8;
}

/** Where the ring sits at a bearing: a rounded rectangle just outside the seabed (a squarish circle: the world is wider than deep). @param {number} a */
export function ringRadius(a) {
  const hx = (P.REEF_BOUNDS.maxX - P.REEF_BOUNDS.minX) / 2 + FAR.margin; const hz = (P.REEF_BOUNDS.maxZ - P.REEF_BOUNDS.minZ) / 2 + FAR.margin;
  const c = Math.abs(Math.cos(a)); const s = Math.abs(Math.sin(a));
  return 1 / Math.pow(Math.pow(c / hx, 4) + Math.pow(s / hz, 4), 0.25);
}

/** How tall the ridge of ring k stands at bearing a, 0.3 to 1 of its full height: three slow sines of whole cycles (so it closes), never a spike. @param {number} k @param {number} a */
export function crest(k, a) {
  const p1 = hash01(k, SALT) * TAU; const p2 = hash01(k + 7, SALT) * TAU; const p3 = hash01(k + 13, SALT) * TAU;
  const s = Math.sin(a * 3 + p1) + 0.55 * Math.sin(a * 5 + p2) + 0.3 * Math.sin(a * 9 + p3);
  return 0.3 + 0.7 * smooth((s + 1.85) / 3.7);
}

const hex = (/** @type {number} */ h) => new THREE.Color(h);

/** The ridges as one geometry: position and colour, indexed, closed round the bearing. @param {string} rung */
export function ridgeGeometry(rung) {
  const layers = layersFor(rung); const n = farSegs(rung); const rows = PROFILE.length;
  const horizon = hex(P.WATER_LOOK.horizon); const pale = horizon.clone().multiplyScalar(1.12); const deep = hex(0x23708f); // the ridge's own colour, up close: a blue shade of the water, never grey
  const pos = []; const col = []; const idx = [];
  const tmp = new THREE.Color();
  for (const k of layers) {
    const base = pos.length / 3;
    const body = deep.clone().lerp(pale, FAR.haze[k]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU; const r0 = ringRadius(a) * FAR.scale[k]; const hgt = FAR.height[k] * crest(k, a);
      const tone = 1 + 0.05 * Math.sin(a * 6 + k * 2) + 0.03 * (hash01(i + k * 131, SALT) - 0.5); // a little light and dark along the ridge
      for (const [out, up] of PROFILE) {
        const r = r0 * (1 + out); const y = FAR.floor + up * hgt + (up === 0 ? 0 : 0.0);
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
        tmp.copy(horizon).lerp(body, smooth(up * 1.7)).multiplyScalar(up === 0 ? 1 : tone);
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let q = 0; q < rows - 1; q++) {
        const a0 = base + i * rows + q; const b0 = base + j * rows + q;
        idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The far shafts: for each, a bearing, a distance and a lean, all seeded. @param {number} count */
export function shaftSpots(count) {
  return Array.from({ length: count }, (_, i) => {
    const a = ((i + 0.15 + 0.7 * hash01(i, SALT + 1)) / count) * TAU;
    const d = ringRadius(a) * (0.8 + 0.6 * hash01(i, SALT + 2)); // between the near and the middle ring, always out in the haze
    return { x: Math.cos(a) * d, z: Math.sin(a) * d, lean: 5 + 6 * hash01(i, SALT + 3), width: 7 + 7 * hash01(i, SALT + 4), turn: a + 1.2 + hash01(i, SALT + 5) };
  });
}

/** The shafts as one geometry: three rows each (foot, middle, surface), colour as the additive light. @param {number} count */
export function shaftGeometry(count) {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]);
  const tint = hex(0x9fe6e2);
  shaftSpots(count).forEach((s, i) => {
    const ux = Math.cos(s.turn); const uz = Math.sin(s.turn); // the beam's flat width runs along this direction
    const dx = Math.cos(s.turn - Math.PI / 2) * s.lean; const dz = Math.sin(s.turn - Math.PI / 2) * s.lean; // and it leans this way as it rises
    const rows = [[0, 0.25, 0], [0.55, 0.9, 0.55], [1, 1.5, 0.1]]; // [height share, half-width share, light]
    const top = P.SURFACE_Y + 0.4; const base = pos.length / 3;
    for (const [h, w, light] of rows) {
      for (const side of [-1, 0, 1]) { // the two edges carry no light and the middle all of it: a soft beam, no hard side
        pos.push(s.x + dx * h + ux * side * s.width * w * 0.5, FAR.floor + (top - FAR.floor) * h, s.z + dz * h + uz * side * s.width * w * 0.5);
        const l = side === 0 ? light * 0.2 : 0; col.push(tint.r * l, tint.g * l, tint.b * l);
      }
    }
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const a = base + r * 3 + c; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    void i;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/**
 * createReefFar({ scene, reducedMotion, rung }) -> { ridges, shafts, triangles, update(dt, t), dispose() } or null on the lite and bare rungs.
 * @param {{ scene: { add: (o: THREE.Object3D) => void, remove: (o: THREE.Object3D) => void }, reducedMotion?: boolean, rung?: string }} opts
 */
export function createReefFar({ scene, reducedMotion = false, rung = 'high' }) {
  if (rung === 'lite' || rung === 'bare') return null;
  const ridgeMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const ridges = plain(new THREE.Mesh(ridgeGeometry(rung), ridgeMat));
  ridges.name = 'reef:far-ridges';
  ridges.frustumCulled = false;
  const shaftMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const shafts = plain(new THREE.Mesh(shaftGeometry(rung === 'low' ? FAR.shafts.low : FAR.shafts.high), shaftMat));
  shafts.name = 'reef:far-shafts';
  shafts.frustumCulled = false;
  scene.add(ridges); scene.add(shafts);
  const still = () => { shafts.rotation.y = 0; shaftMat.opacity = 0.9; };
  still();
  return {
    ridges,
    shafts,
    triangles: farTriangles(rung),
    update(/** @type {number} */ dt, /** @type {number} */ t) {
      if (reducedMotion) return;
      void dt;
      shafts.rotation.y = 0.02 * Math.sin(t * 0.05); // two metres of drift at most, over a few minutes
      shaftMat.opacity = 0.8 + 0.2 * Math.sin(t * 0.21);
    },
    dispose() {
      scene.remove(ridges); scene.remove(shafts);
      ridges.geometry.dispose(); shafts.geometry.dispose(); ridgeMat.dispose(); shaftMat.dispose();
    },
  };
}
