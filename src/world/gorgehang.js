import * as THREE from 'three';
import { mulberry32, seedFromCode } from '../rng.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';

// Hanging ferns and trailing vines on the Gorge's rock walls (beauty GRG-2).
// One noCast InstancedMesh, one small template: a fan of three drooping
// fronds with a thin vine strand hanging from the same crevice. Still, whatever
// the motion setting (no sway to switch off), no collider, and nothing in the
// walking ground. Each spot is seeded by its own stream (never Math.random;
// every candidate draws all its numbers whether it is kept or not), then
// snapped onto the drawn rock face by a short horizontal ray, so a plant never
// floats off a recess. The low tier keeps only the first LOW_COUNT.

export const HANG = Object.freeze({ tries: 260, high: 90, low: 45, yLo: 1.3, yHi: 3.0, pathClear: 1.2, standOff: 0.03 });
const GREENS = [0x4f8a3e, 0x62a04c];

// the template: +z is out of the wall, y up; the anchor is at the origin
function template() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ka, /** @type {number[]} */ kb, /** @type {number[]} */ kc) => {
    for (const [p, k] of [[a, ka], [b, kb], [c, kc]]) { pos.push(...p); col.push(...k); }
  };
  const dark = [0.55, 0.55, 0.55], mid = [0.9, 0.9, 0.9], light = [1.2, 1.2, 1.2];
  // three fronds fanned across the wall, each out, over and down
  for (let k = 0; k < 3; k++) {
    const a = (k - 1) * 0.7, sx = Math.sin(a), cz = Math.cos(a);
    const h = 0.16 + 0.06 * (k % 2), w = 0.075;
    const mx = sx * 0.22, mz = cz * 0.22 + 0.05, tx = sx * 0.42, tz = cz * 0.42 + 0.12;
    tri([-w, 0, 0], [w, 0, 0], [mx + w, -h, mz], dark, dark, mid);
    tri([-w, 0, 0], [mx + w, -h, mz], [mx - w, -h, mz], dark, mid, mid);
    tri([mx - w, -h, mz], [mx + w, -h, mz], [tx, -h - 0.42 + 0.08 * (k % 2), tz], mid, mid, light);
  }
  // the vine: a thin strand, tapering, swaying a little off true
  const seg = [[0, 0, 0.02], [0.03, -0.35, 0.05], [-0.03, -0.7, 0.06], [0.04, -1.0, 0.06]];
  for (let i = 0; i < 3; i++) {
    const [x0, y0, z0] = seg[i], [x1, y1, z1] = seg[i + 1], w0 = 0.022 * (1 - i / 3.5), w1 = 0.022 * (1 - (i + 1) / 3.5);
    tri([x0 - w0, y0, z0], [x0 + w0, y0, z0], [x1 + w1, y1, z1], dark, dark, mid);
    tri([x0 - w0, y0, z0], [x1 + w1, y1, z1], [x1 - w1, y1, z1], dark, mid, light);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0, 0.3, 0.95][i % 3]), 3));
  return geo;
}

// Each spot: where it is on the wall line, how high, its scale and green, from
// the stream; then snapped to the rock. Pure of the scene except the face it is snapped to.
// args: { walls: [[x1, z1, x2, z2, nx, nz]], ok(x, z) -> bool (clear of paths, finds, caves, dens), low }
export function hangingFernSpots(/** @type {THREE.Object3D} */ rock, /** @type {{ walls: number[][], ok: (x: number, z: number) => boolean, low?: boolean }} */ { walls, ok, low = false }) {
  const rng = mulberry32(seedFromCode('gorge-hanging-ferns'));
  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), dir = new THREE.Vector3();
  const out = [], cap = low ? HANG.low : HANG.high;
  for (let i = 0; i < HANG.tries && out.length < cap; i++) {
    const uw = rng(), ut = rng(), uy = rng(), us = rng(), un = rng();
    const [x1, z1, x2, z2, nx, nz] = walls[Math.floor(uw * walls.length) % walls.length];
    const x = x1 + (x2 - x1) * ut, z = z1 + (z2 - z1) * ut, y = HANG.yLo + (HANG.yHi - HANG.yLo) * uy;
    if (un < 0.2 || !ok(x, z)) continue;
    ray.set(from.set(x + nx * 0.8, y, z + nz * 0.8), dir.set(-nx, 0, -nz));
    const hit = ray.intersectObject(rock, true)[0];
    // a wall face, upright, near the line; not a ledge or an overhang
    if (!hit || hit.distance > 2.2 || !hit.face || Math.abs(hit.face.normal.y) > 0.5) continue;
    const px = hit.point.x + nx * HANG.standOff, pz = hit.point.z + nz * HANG.standOff;
    if (!ok(px, pz)) continue;
    out.push({ x: px, y, z: pz, rot: Math.atan2(nx, nz), s: 0.9 + 0.35 * us, c: GREENS[out.length % GREENS.length] });
  }
  return out;
}

export function addHangingFerns(/** @type {THREE.Scene} */ scene, /** @type {THREE.Object3D} */ rock, /** @type {Parameters<typeof hangingFernSpots>[1]} */ args) {
  const spots = hangingFernSpots(rock, args);
  const mesh = withLocalUuids('gorge-uuids-hang', () => {
    const mat = litMaterial(0xffffff, { vertexColors: true, ...surfaceProps('grass') });
    mat.side = THREE.DoubleSide;
    const m = new THREE.InstancedMesh(template(), mat, spots.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    spots.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.rot, 0); o.scale.setScalar(s.s); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(s.c));
    });
    return m;
  });
  mesh.name = 'gorgeHang';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  scene.add(mesh);
  return mesh;
}
