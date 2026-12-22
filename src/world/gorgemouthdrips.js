import * as THREE from 'three';
import { hash01 } from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { SHAPES, shapesGeometry, dropGeometry } from './gorgemouthshapes.js';

// Beauty GRG-4: water dripping from the lip of each cave mouth. One pooled Points: every mouth
// has two or three slots; a slot lets a bead fall from the arch's lip every few seconds, and where
// it lands the bead stays a moment on the ground as a fading glint (the ripple; no ring mesh, so the
// GRG-3 pool mesh and the area's triangle rows are untouched). Slots are placed with hash01 only, no
// random draws. Day-weighted like the pools; LOW has half the slots, LITE/bare none; reduced motion
// holds every bead at one fixed frame. No light, no collider, no words.

export const DRIPS = Object.freeze({ max: 12, low: 6, perMouth: 3, lip: 0.94, inset: 0.25, spread: 0.7, size: 0.07, fall: 0.55, glint: 0.9, still: 0.55 });
const SALT = 4417;

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
export function dripCap(q) {
  const t = /** @type {{ name?: string, rung?: number } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return DRIPS.max;
  if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? DRIPS.low : DRIPS.max;
}

/** @typedef {{ x: number, z: number, y: number, nx: number, nz: number, half: number, headroom?: number }} DripArch */
/** @typedef {{ x: number, z: number, y0: number, y1: number, nx: number, nz: number, period: number, phase: number }} DripSlot */

// The slots in a fixed order (first slot of every mouth, then the second, then the third), capped.
export function dripSlots(/** @type {readonly DripArch[]} */ arches, /** @type {(x: number, z: number) => number} */ groundY, /** @type {number} */ cap = DRIPS.max) {
  const out = /** @type {DripSlot[]} */ ([]);
  for (let slot = 0; slot < DRIPS.perMouth; slot++) {
    for (let k = 0; k < arches.length; k++) {
      const a = arches[k];
      if (slot === 2 && hash01(k, 9, SALT) < 0.5) continue; // two or three beads a mouth
      const u = (hash01(k, slot, SALT) * 2 - 1) * DRIPS.spread * a.half;
      const x = a.x - a.nz * u + a.nx * DRIPS.inset, z = a.z + a.nx * u + a.nz * DRIPS.inset;
      const g = groundY(x, z);
      out.push({ x, z, nx: a.nx, nz: a.nz, y0: Math.abs(g - a.y) < 0.1 ? g : a.y, y1: a.y + (a.headroom ?? 1.8) * DRIPS.lip, period: 3.2 + 2.4 * hash01(k, 20 + slot, SALT), phase: hash01(k, 30 + slot, SALT) * 6 });
    }
  }
  return out.slice(0, Math.min(cap, DRIPS.max));
}

// One bead at time t: its height and brightness (0 = hidden). Reduced motion ignores t and holds it mid-fall.
export function dripFrame(/** @type {DripSlot} */ s, /** @type {number} */ t, /** @type {boolean} */ reduced) {
  if (reduced) return { y: s.y1 + (s.y0 - s.y1) * DRIPS.still * DRIPS.still, k: 1 };
  const c = (t + s.phase) % s.period; // seconds into this slot's cycle
  if (c < DRIPS.fall) { const f = c / DRIPS.fall; return { y: s.y1 + (s.y0 - s.y1) * f * f, k: 1 }; }
  if (c < DRIPS.fall + DRIPS.glint) return { y: s.y0 + 0.02, k: 0.6 * (1 - (c - DRIPS.fall) / DRIPS.glint) };
  return { y: s.y0, k: 0 };
}

let _dot = /** @type {THREE.DataTexture | null} */ (null);
function dot() {
  if (_dot) return _dot;
  const n = 8, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), i = (y * n + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = r >= 1 ? 0 : Math.round(255 * (1 - r * r));
  }
  _dot = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); _dot.needsUpdate = true; return _dot;
}

const TINT = [0.62, 0.8, 1];

// addMouthDrips(scene, arches, ground, quality) -> { points, slots, set(day, t, reduced) }, or null on LITE/bare.
export function addMouthDrips(/** @type {THREE.Object3D} */ scene, /** @type {readonly DripArch[]} */ arches, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {unknown} */ quality = 'high') {
  const slots = dripSlots(arches, (x, z) => ground.y(x, z), dripCap(quality));
  if (!slots.length) return null;
  const pos = new Float32Array(slots.length * 3), col = new Float32Array(slots.length * 3);
  return withLocalUuids('gorge-uuids-mouthdrips', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot(), alphaTest: 0.02, size: DRIPS.size, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
    points.name = 'gorge:mouthDrips'; points.frustumCulled = false; points.renderOrder = 3;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
    // The real shapes: stalactites, wet streaks and puddles (one static mesh), a teardrop per slot and a ring per slot.
    const noShadow = { noCast: true, noContactShadow: true, noMerge: true };
    const still = new THREE.Mesh(shapesGeometry(slots, (i) => hash01(i, 5, SALT)), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    still.name = 'gorge:mouthDripShapes'; still.castShadow = false; still.receiveShadow = false; still.frustumCulled = false; Object.assign(still.userData, noShadow);
    const drops = new THREE.InstancedMesh(dropGeometry(), new THREE.MeshStandardMaterial({ color: 0xcfeaff, emissive: 0x3d6f99, emissiveIntensity: 0.6, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.92 }), slots.length);
    drops.name = 'gorge:mouthDropBeads'; drops.castShadow = false; drops.frustumCulled = false; Object.assign(drops.userData, noShadow);
    const ringGeo = new THREE.RingGeometry(0.72, 1, 20); ringGeo.rotateX(-Math.PI / 2);
    const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: true }), slots.length);
    rings.name = 'gorge:mouthDripRings'; rings.castShadow = false; rings.frustumCulled = false; rings.renderOrder = 3; Object.assign(rings.userData, noShadow);
    const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c3 = new THREE.Color();
    const set = (/** @type {number} */ day, /** @type {number} */ t, /** @type {boolean} */ reduced) => {
      points.visible = drops.visible = rings.visible = day > 0;
      slots.forEach((s, i) => {
        const f = dripFrame(s, t, reduced), k = f.k * Math.min(1, day + 0.3), falling = f.k === 1;
        pos[i * 3] = s.x; pos[i * 3 + 1] = f.y; pos[i * 3 + 2] = s.z;
        col[i * 3] = TINT[0] * k * 0.5; col[i * 3 + 1] = TINT[1] * k * 0.5; col[i * 3 + 2] = TINT[2] * k * 0.5;
        // the teardrop, stretched the longer it has fallen; hidden once it lands
        const stretch = falling ? 1 + 1.4 * (1 - (f.y - s.y0) / Math.max(0.01, s.y1 - s.y0)) : 0, r = SHAPES.dropR * (falling ? 1 : 0);
        m4.compose(v.set(s.x, f.y, s.z), q0, sc.set(r, r * 0.9 * stretch, r)); drops.setMatrixAt(i, m4);
        // the ring: grows and fades on the puddle after the landing
        const p = falling ? 1 : 1 - f.k / 0.6, rr = falling || f.k <= 0 ? 0 : SHAPES.ringR * (0.25 + 0.75 * p);
        m4.compose(v.set(s.x, s.y0 + 0.02, s.z), q0, sc.set(rr, 1, rr)); rings.setMatrixAt(i, m4);
        rings.setColorAt(i, c3.setRGB(0.7 * k, 0.88 * k, 1 * k));
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      drops.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
      if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
    };
    set(1, 0, true);
    scene.add(still, drops, rings, points);
    return { points, slots, set, still, drops, rings };
  });
}
