import * as THREE from 'three';
import { hash01 } from './builder.js';
import { waterGap } from './water.js';
import { segDist } from '../segdist.js';
import { withLocalUuids } from './localuuids.js';
import { softDot } from './woodsfireflies.js';

// Woods beauty pass: dew-hung spider webs. One pooled THREE.Points (no mesh, no light, no collider, no shadow, 0 triangles):
// six small round webs (three on the low tier, none on lite or bare), each strung upright between a bramble thicket and the
// nearest fern, drawn as faint silver dots along its spokes and rings, with a few bright dew dots that glint slowly. Placement
// is hash01 of the thicket's position (no random draws), clear of every collider, path, water and the clearing. Three.js names
// the Points with Math.random uuids, so it is made under withLocalUuids. Under reduced motion the dew holds one fixed glint.

const MAX = 6;
const LOW = 3;
const SALT = 0x7eb5;
const SPOKES = 8;
const RINGS = [0.3, 0.6, 1];
const SILVER = [0.5, 0.56, 0.62];

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
export function webCount(q) {
  const t = /** @type {{ name?: string, rung?: number } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return MAX;
  if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? LOW : MAX;
}

/**
 * The webs: each centre sits on the line from a bramble thicket toward its nearest fern, about a metre out.
 * @param {{ x: number, z: number }[]} brambles @param {{ x: number, z: number }[]} ferns @param {{ x: number, z: number, r: number }[]} colliders
 * @param {readonly (readonly number[])[]} paths @param {{ x: number, z: number, r: number }} clearing @param {readonly Parameters<typeof waterGap>[0][]} waters
 */
export function webSpots(brambles, ferns, colliders, paths, clearing, waters, n = MAX) {
  /** @type {{ x: number, y: number, z: number, ux: number, uz: number, r: number, ph: number }[]} */
  const out = [];
  if (!ferns.length) return out;
  const ranked = brambles.map((p, i) => ({ p, i, h: hash01(p.x, p.z, SALT) })).sort((a, b) => b.h - a.h || a.i - b.i);
  for (const { p, i } of ranked) {
    if (out.length >= n) break;
    let f = ferns[0]; let d = Infinity;
    for (const q of ferns) { const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; f = q; } }
    if (d < 1.4 || d > 4.5) continue;
    const ux = (f.x - p.x) / d; const uz = (f.z - p.z) / d; const reach = Math.min(1.1, d / 2);
    const x = Math.round((p.x + ux * reach) * 100) / 100; const z = Math.round((p.z + uz * reach) * 100) / 100;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1)) continue;
    if (paths.some((s) => segDist(x, z, s[0], s[1], s[2], s[3]) < 2.5)) continue;
    if (waters.some((w) => waterGap(w, x, z) < 2)) continue;
    if (Math.hypot(x - clearing.x, z - clearing.z) < clearing.r + 1) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 4)) continue;
    out.push({ x, z, ux, uz, y: 0.5 + 0.1 * hash01(i, 1, SALT), r: 0.3 + 0.1 * hash01(i, 2, SALT), ph: hash01(i, 3, SALT) * Math.PI * 2 });
  }
  return out;
}

/**
 * Adds the web Points to the scene and returns it, or null when the tier has none.
 * @param {THREE.Object3D} scene
 * @param {{ brambles: { x: number, z: number }[], ferns: { x: number, z: number }[], colliders: { x: number, z: number, r: number }[], paths: readonly (readonly number[])[], clearing: { x: number, z: number, r: number }, waters: readonly Parameters<typeof waterGap>[0][], quality?: unknown, reducedMotion?: boolean }} o
 */
export function addWebs(scene, { brambles, ferns, colliders, paths, clearing, waters, quality = 'high', reducedMotion = false }) {
  const n = webCount(quality);
  if (!n) return null;
  const spots = webSpots(brambles, ferns, colliders, paths, clearing, waters, n);
  if (!spots.length) return null;
  /** @type {number[]} */
  const pts = [];
  /** @type {boolean[]} */
  const dew = [];
  for (const w of spots) {
    const at = (/** @type {number} */ a, /** @type {number} */ rho, /** @type {boolean} */ d) => {
      pts.push(w.x + w.ux * Math.cos(a) * w.r * rho, w.y + Math.sin(a) * w.r * rho, w.z + w.uz * Math.cos(a) * w.r * rho); dew.push(d);
    };
    for (let s = 0; s < SPOKES; s++) for (let k = 1; k <= 4; k++) at(s * Math.PI / 4 + 0.2, k / 4, false);
    RINGS.forEach((rho, ri) => { for (let k = 0; k < 12; k++) at(k * Math.PI / 6 + 0.2 + ri * 0.13, rho, (k * 5 + ri * 3 + Math.round(w.ph * 4)) % 5 === 0); });
  }
  const count = dew.length;
  const pos = new Float32Array(pts); const col = new Float32Array(count * 3);
  const phase = dew.map((_, i) => hash01(i, 9, SALT) * Math.PI * 2);
  return withLocalUuids('woods-webs', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      map: softDot(), alphaTest: 0.02, size: 0.07, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    points.name = 'woods:webs'; points.frustumCulled = false; points.renderOrder = 4;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
    const update = (/** @type {number} */ t) => {
      for (let i = 0; i < count; i++) {
        const k = dew[i] ? (reducedMotion ? 0.8 : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(0.7 * t + phase[i])) ** 3) * 1.6 : 0.55;
        const c = dew[i] ? [1, 1, 1] : SILVER;
        col[i * 3] = c[0] * k; col[i * 3 + 1] = c[1] * k; col[i * 3 + 2] = c[2] * k;
      }
      geo.attributes.color.needsUpdate = true;
    };
    update(0);
    if (!reducedMotion) points.onBeforeRender = () => update(performance.now() / 1000);
    Object.assign(points.userData, { webs: { spots, dots: count, update } });
    scene.add(points);
    return points;
  });
}
