// The Wattle Creek story's own small things, drawn plain (primitives, one unlit material each; the host frees them when the walk ends): Dusty's bubble (an ear, a paw, a water drop), the silver thread that runs down the creek,
// and the two flat discs of water that grow over the rock pool and the billabong. Nothing here casts a shadow.
import * as THREE from 'three';
import { measure, along } from './beats.js';

const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
const mark = (/** @type {THREE.Object3D} */ o) => { o.userData.noCast = true; o.castShadow = false; return o; };
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Group} */ g) => {
  const m = mark(new THREE.Mesh(geo, mat));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};

/** Dusty's bubble: a pale ball with a small picture inside it (an ear, a paw, a drop of water), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'wattle-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.82), 0, 0, 0, g);
  const ear = new THREE.Group(), paw = new THREE.Group(), drop = new THREE.Group();
  for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.085, 0.38, 6), glow(0xb5482a), sx * 0.1, 0, 0, ear).rotation.z = -sx * 0.25;
  mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.2, 0.9, 1), glow(0x8a5a3c), 0, -0.05, 0, paw);
  for (const x of [-0.12, 0, 0.12]) mesh(new THREE.SphereGeometry(0.045, 8, 6), glow(0x8a5a3c), x, 0.08 + (x === 0 ? 0.04 : 0), 0, paw);
  mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(0x3f8fc4), 0, -0.04, 0, drop);
  mesh(new THREE.ConeGeometry(0.1, 0.17, 10), glow(0x3f8fc4), 0, 0.1, 0, drop);
  const pics = { ear, paw, drop };
  for (const p of Object.values(pics)) g.add(p);
  g.scale.setScalar(1.6); // (seen from across the plain)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, p] of Object.entries(pics)) p.visible = k === name; },
  };
}

const STEP = 0.5; // metres between two samples of the thread
/** The silver thread: a thin flat ribbon laid along a route; `reach(s)` shows it from the start to `s` metres (a draw range, so it costs nothing to run). */
export function threadRibbon(/** @type {readonly { x: number, z: number }[]} */ route, /** @type {(x: number, z: number) => number} */ gy) {
  const n = Math.ceil(measure(route).length / STEP) + 1, pos = new Float32Array(n * 2 * 3), idx = [];
  for (let i = 0; i < n; i++) {
    const a = along(route, i * STEP), b = along(route, i * STEP + 0.01), yaw = Math.atan2(b.x - a.x, b.z - a.z) || a.yaw;
    const nx = Math.cos(yaw) * 0.28, nz = -Math.sin(yaw) * 0.28, y = gy(a.x, a.z) + 0.07;
    pos.set([a.x - nx, y, a.z - nz, a.x + nx, y, a.z + nz], i * 6);
    if (i) idx.push((i - 1) * 2, (i - 1) * 2 + 1, i * 2, (i - 1) * 2 + 1, i * 2 + 1, i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.setDrawRange(0, 0);
  const m = mark(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xcfeaf4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })));
  m.name = 'wattle-story:thread';
  m.frustumCulled = false;
  return { mesh: m, reach(/** @type {number} */ s) { geo.setDrawRange(0, Math.max(0, Math.min(n - 1, Math.floor(s / STEP))) * 6); } };
}

/** A flat disc of cool water over a pool: an ellipse `rx` by `rz` that grows from its middle; `fill(k)` sets how full it is (0 hides it). */
export function waterDisc(/** @type {{ x: number, z: number, rx: number, rz: number }} */ at, /** @type {number} */ y, /** @type {string} */ name) {
  const m = mark(new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8cc4cc, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })));
  m.name = `wattle-story:${name}`;
  m.position.set(at.x, y, at.z);
  m.visible = false;
  return { mesh: m, fill(/** @type {number} */ k) { m.visible = k > 0; m.scale.set(Math.max(0.01, at.rx * k), 1, Math.max(0.01, at.rz * k)); } };
}
