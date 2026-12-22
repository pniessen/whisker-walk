// =============================================================================
// THE REEF: NATURE CORNERS, MORE SHAPES (beauty pass 8): the drift log with its oyster shelves, and the sponge rock with its purple tube sponges.
// Same way as reefcornerparts.js: a smooth body displaced and painted per vertex, nothing loose. No clock, no Math.random.
// =============================================================================

import * as THREE from 'three';
import { paint } from './reefparts.js';
import { body, noise3 } from './reefcornerparts.js';

const TAU = Math.PI * 2;
const sm = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** @param {number} hex @returns {number[]} */ const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const seg = (/** @type {number} */ n, /** @type {number} */ lod, min = 5) => Math.max(min, Math.round(n * lod * 0.72));

export const LOG_LEN = 2.2;
/** The log's radius at a spot along it (u 0..1) and round it (phi): the oyster shelves read it to sit on the real surface. */
export function logRadius(/** @type {number} */ u, /** @type {number} */ phi) {
  const taper = 0.24 * (1 - 0.3 * u);
  return taper * (1 + 0.16 * (noise3(u * 7, Math.cos(phi) * 1.6, Math.sin(phi) * 1.6, 31) - 0.5));
}
/** The log lies along x, its middle at the origin, its axis a little over the sand; the top is +y. */
export function driftLog(/** @type {number} */ lod) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, seg(14, lod, 7), seg(18, lod, 9), false);
  const bark = rgb(0x8c7456); const dark = rgb(0x4e3d2c); const algae = rgb(0x5f9a58); const crust = rgb(0xd88aa0); const wood = rgb(0xe3cfa6);
  return body(geo, (x, y, z) => {
    const u = y + 0.5; const phi = Math.atan2(z, x); const rr = Math.hypot(x, z);
    const cap = rr < 0.97 && (u < 0.001 || u > 0.999); // the flat ends
    const r = logRadius(u, phi) * (u > 0.9 ? 1 - 0.55 * sm((u - 0.9) / 0.1) : 1) * (cap ? Math.max(rr, 0.0001) : 1); // the far end is rounded off, the near one cut flat
    const up = Math.sin(phi);
    let c = mix(dark, bark, 0.3 + 0.7 * noise3(phi * 2.2, u * 3, 0, 32));
    c = mix(c, algae, 0.85 * sm((up - 0.05) * 2.4) * (0.45 + 0.55 * noise3(u * 9, phi, 0, 33)));
    c = mix(c, crust, 0.5 * sm((noise3(u * 11, phi * 2, 3, 34) - 0.66) * 7));
    if (cap && u < 0.5) c = mix(wood, dark, sm(1 - rr * 1.6) * 0.8); // pale cut wood with a dark heart
    const sag = 0.06 * Math.sin(u * 3.1);
    return { p: [(u - 0.5) * LOG_LEN, sag + z * r, x * r], c };
  });
}
/** An oyster: a ridged half-disc (a fan, both faces) to stand on its edge against the log. */
export function oyster(/** @type {number} */ sc, /** @type {number} */ hex, /** @type {number} */ hex2) {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]); const A = new THREE.Color(hex); const B = new THREE.Color(hex2);
  const N = 7;
  const pt = (/** @type {number} */ i) => { const a = (Math.PI * i) / N; const r = sc * (0.86 + 0.14 * Math.abs(Math.sin(i * 2.7))); return [Math.cos(a) * r, Math.sin(a) * r, 0.2 * sc * Math.sin(a)]; };
  for (let i = 0; i < N; i++) {
    const p = pt(i); const q = pt(i + 1); const c = i % 2 ? A : B;
    pos.push(0, 0, 0, ...p, ...q, 0, 0, 0, ...q, ...p);
    for (let k = 0; k < 2; k++) col.push(B.r * 0.7, B.g * 0.7, B.b * 0.7, c.r, c.g, c.b, c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** The sponge rock: a boulder with its algae painted in. Its crown is about 0.37 m over the sand at the middle. */
export function spongeRock(/** @type {number} */ lod) {
  const geo = new THREE.SphereGeometry(1, seg(18, lod, 8), seg(8, lod, 4), 0, TAU, 0, Math.PI / 2);
  const grey = rgb(0x55706c); const blue = rgb(0x43606e); const alg = rgb(0x4f9a50); const pale = rgb(0xe8dfd0);
  return body(geo, (x, y, z) => {
    const k = 1 + 0.28 * (noise3(x * 1.7, y * 1.7, z * 1.7, 41) - 0.5) + 0.1 * sm(1 - y * 5);
    let c = mix(grey, blue, noise3(x * 2, y * 2, z * 2, 42));
    c = mix(c, alg, 0.8 * sm((y - 0.25) * 2.5) * noise3(x * 3, y * 3, z * 3, 43));
    c = mix(c, pale, 0.6 * sm((noise3(x * 5, y * 5, z * 5, 44) - 0.68) * 8));
    return { p: [x * 0.72 * k, y * 0.42 * k - 0.05, z * 0.58 * k], c };
  });
}
/** One tube sponge from its foot: a tapering open tube with a dark throat and a paler lip. */
export function spongeTube(/** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ lip) {
  const c0 = rgb(hex); const c1 = rgb(lip);
  const tube = body(new THREE.CylinderGeometry(r * 0.85, r * 1.15, h, 9, 3, true), (x, y, z) => { const w = 1 + 0.1 * Math.sin(y * 9); return { p: [x * w, y + h / 2, z * w], c: mix(c0, c1, sm(((y + h / 2) / h - 0.7) * 3)) }; });
  const throat = paint(new THREE.CircleGeometry(r * 0.78, 9).rotateX(-Math.PI / 2).translate(0, h - 0.02, 0), 0x3a1f4a);
  return [tube, throat];
}
