// Throwaway sketch geometry for the Kwanzaa mock-ups (docs/superpowers/specs/2026-12-10-kwanzaa-design.md). Shared by mockups.html and
// render.mjs. Not game code: a build would merge these into holidaydecor.js's one solid and one glow mesh.
import * as THREE from 'three';

export const RED = 0xb53227, BLACK = 0x1d1a19, GREEN = 0x2f7a46, FLAME = 0xffc247;
// black in the middle, three red on its left, three green on its right; night n lights the black first, then red and green in turn (verify)
export const ORDER = [3, 2, 4, 1, 5, 0, 6];
export const candleColour = (i) => (i === 3 ? BLACK : i < 3 ? RED : GREEN);
export const lit = (night) => new Set(ORDER.slice(0, night));

export function table(night, { mat = true } = {}) {
  const g = new THREE.Group(); let tris = 0;
  const add = (geo, c, x, y, z, glow = false) => {
    const m = new THREE.Mesh(geo, glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    m.position.set(x, y, z); m.castShadow = !glow; m.receiveShadow = true; g.add(m);
    tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; return m;
  };
  const box = (w, h, d, x, y, z, c) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z);
  const H = 0.62;
  box(1.8, 0.06, 0.8, 0, H - 0.03, 0, 0x8a5c34);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.08, H - 0.06, 0.08, sx * 0.8, (H - 0.06) / 2, sz * 0.32, 0x5c3d22);
  if (mat) for (let i = 0; i < 12; i++) box(0.12, 0.012, 0.68, -0.66 + i * 0.12, H + 0.006, 0, i % 2 ? 0xc9a368 : 0x9a7440);
  const base = H + 0.012;
  box(0.9, 0.07, 0.14, 0, base + 0.035, -0.18, 0x6e4526);
  const on = lit(night);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.125, h = i === 3 ? 0.27 : 0.22;
    add(new THREE.CylinderGeometry(0.028, 0.028, h, 7), candleColour(i), x, base + 0.07 + h / 2, -0.18);
    if (on.has(i)) add(new THREE.ConeGeometry(0.022, 0.075, 5), FLAME, x, base + 0.07 + h + 0.045, -0.18, true);
  }
  add(new THREE.CylinderGeometry(0.17, 0.11, 0.08, 9), 0x7a4a2c, -0.5, base + 0.04, 0.12);
  for (const [x, y, z, c] of [[0, 0.1, 0, 0xe08a2a], [-0.09, 0.09, 0.03, 0xc0392b], [0.09, 0.09, 0.02, 0xd9b13b], [0.02, 0.09, -0.08, 0x6b9a3a]]) add(new THREE.OctahedronGeometry(0.065, 1), c, -0.5 + x, base + y, 0.12 + z);
  for (const [x, z, a] of [[0.38, 0.14, 0.25], [0.55, -0.02, -0.2], [0.55, 0.26, 0.5]]) {
    const ear = add(new THREE.CylinderGeometry(0.025, 0.048, 0.26, 7), 0xf0c24a, x, base + 0.048, z); ear.rotation.set(0, a, Math.PI / 2);
    for (const s of [-1, 1]) { const leaf = add(new THREE.ConeGeometry(0.035, 0.2, 4), 0x9bb05a, x + 0.12 * Math.cos(a), base + 0.03, z - 0.12 * Math.sin(a) + s * 0.04); leaf.rotation.set(0, a + s * 0.4, -Math.PI / 2); }
  }
  add(new THREE.CylinderGeometry(0.075, 0.05, 0.11, 9), 0x6e4526, 0.02, base + 0.055, 0.2);
  g.userData.tris = Math.round(tris);
  return g;
}

// Where the sketch puts it: open paving in the Market, the parlour floor of the Old House.
export const SPOTS = { market: { x: 4.5, z: 6.5, yaw: 0, s: 1.4 }, house: { x: 7, z: 5.6, yaw: 0, s: 1 } };
