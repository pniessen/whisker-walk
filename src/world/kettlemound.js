// GEYSER BASIN: THE BIG GEYSER'S MOUND (the beauty pass, round 3). A smooth, round sinter cone of six low terraces, turned as ONE surface (a lathe, so every ring is shut all the way round and there are no plates or
// seams), its outline gently wavy (smooth sines of the angle, no random number). The colour is painted per vertex in soft bands that run into each other all the way round: pale grey sinter outside, cream, then ochre
// and a little rust near the vent, darker and bluer where the water falls back (wet), the band edges wandering with the angle. It stands where the plan's cone stands (the one collider circle holds it); it is merged
// into the stage's shadow-casting bucket, so it costs no draw call of its own. A pure drawing: nothing here moves.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';

/** The crater's water level over the ground, metres: where the plume (kettleplume.js) begins. */
export const CRATER_Y = 2.3;
const SEG = 48;

/** @typedef {{ put: (part: string, mat: THREE.Material, geo: THREE.BufferGeometry, o?: { noCast?: boolean }) => void }} Kit */

/** The terraces, outside in: [outer radius (fraction of the foot), top y]. */
const TIERS = [[1.0, 0.34], [0.84, 0.74], [0.68, 1.12], [0.53, 1.55], [0.39, 1.95], [0.27, CRATER_Y]];
/** The colour stops from the rim of the foot (0) to the vent (1): pale grey sinter, cream, ochre, a little rust, wet dark ochre. */
const STOPS = /** @type {[number, number][]} */ ([[0, 0xc4c3b8], [0.2, 0xd2cfc0], [0.36, 0xeadfc2], [0.52, 0xe3c88e], [0.66, 0xd6a45c], [0.78, 0xbc7440], [0.88, 0xa98354], [1, 0x7f8a76]]);
const _a = new THREE.Color(), _b = new THREE.Color();

/** The soft band colour at `s` (0 outside .. 1 at the vent), shifted by `w` (a smooth wander, so the bands are never rings of one width), into `out`. */
function band(/** @type {number} */ s, /** @type {number} */ w, /** @type {THREE.Color} */ out) {
  const u = Math.min(1, Math.max(0, s + w));
  let i = 0;
  while (i < STOPS.length - 2 && u > STOPS[i + 1][0]) i++;
  const [u0, h0] = STOPS[i], [u1, h1] = STOPS[i + 1], t = (u - u0) / (u1 - u0), e = t * t * (3 - 2 * t);
  return out.copy(_a.setHex(h0)).lerp(_b.setHex(h1), e);
}

/** The big geyser's mound at (x, z), half-width `rx` and half-depth `rz` at the foot, put into the stage's kit. */
export function drawMound(/** @type {Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz) {
  const put = (/** @type {THREE.BufferGeometry} */ g, noCast = false) => kit.put(noCast ? 'f' : 'b', M.paint, K.place(g, x, 0, z), { noCast });
  // the profile (radius fraction, y): a gentle apron, then for each terrace a leaning wall, a rounded shoulder and a tread running in to the next wall
  /** @type {THREE.Vector2[]} */
  const pts = [new THREE.Vector2(1.1, 0), new THREE.Vector2(1.03, 0.1)];
  let y0 = 0.1;
  TIERS.forEach(([f, y1], i) => {
    const nf = TIERS[i + 1]?.[0] ?? 0.2;
    pts.push(new THREE.Vector2(f * 0.995, y0 + (y1 - y0) * 0.5), new THREE.Vector2(f * 0.96, y1 - 0.03), new THREE.Vector2(f * 0.9, y1));
    pts.push(new THREE.Vector2(Math.max(nf * 1.03, nf + 0.02), y1 + 0.005));
    y0 = y1;
  });
  pts.push(new THREE.Vector2(0.17, CRATER_Y - 0.04), new THREE.Vector2(0.06, CRATER_Y - 0.08), new THREE.Vector2(0, CRATER_Y - 0.09));
  const lathe = new THREE.LatheGeometry(pts, SEG);
  lathe.deleteAttribute('normal');
  lathe.deleteAttribute('uv');
  const g = mergeVertices(lathe, 1e-4);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let v = 0; v < p.count; v++) {
    const px = p.getX(v), pz = p.getZ(v), py = p.getY(v), a = Math.atan2(pz, px), rr = Math.hypot(px, pz);
    // a smooth, low wander of the outline (the same sines at every height, drifting a little with it, so no ring ever breaks)
    const k = 1 + 0.035 * Math.sin(2 * a + py * 0.9) + 0.022 * Math.sin(3 * a - py * 1.4 + 1.3);
    p.setXYZ(v, px * k, py, pz * k);
    // soft bands: the position along the profile from the foot (0) to the vent (1), wandering with the angle
    const s = 0.5 * (1 - Math.min(1, rr / 1.1)) + 0.5 * Math.min(1, py / CRATER_Y), wander = 0.05 * Math.sin(3 * a + 2.1 + py * 1.1) + 0.035 * Math.sin(5 * a - py * 2.3) + 0.03 * Math.sin(a + 0.7);
    band(s, wander, c);
    // wet and a little bluer where the water falls back (near the crater and at the foot of each wall), a touch of light on the treads
    const wet = Math.max(0, (py - 1.9) / 0.4) * 0.35 + Math.max(0, 0.3 - py) * 0.9;
    c.multiplyScalar(1 - 0.22 * Math.min(1, wet)).lerp(_a.setHex(0x6f9aa0), 0.16 * Math.min(1, wet));
    col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.scale(rx, 1, rz);
  const painted = K.paint(g, 0xffffff, 0);
  // K.paint stamps one colour: put the bands back (it copied the positions in the same order)
  painted.setAttribute('color', g.index ? paintedColours(g) : g.attributes.color);
  put(painted);
  // the crater: a teal pool and a pale heart, and the dark throat under the plume
  const crater = (/** @type {number} */ s, /** @type {number} */ y, /** @type {number} */ hex) => put(K.paint(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2).scale(rx * 0.17 * s, 1, rz * 0.17 * s).translate(0, y, 0), hex, 0));
  crater(1, CRATER_Y + 0.02, 0x4f9a96);
  crater(0.62, CRATER_Y + 0.04, 0xb7e6dc);
  crater(0.3, CRATER_Y + 0.06, 0xf4fbf6);
}

/** The per-vertex colours of an indexed geometry, spread out to its non-indexed corner order. */
function paintedColours(/** @type {THREE.BufferGeometry} */ g) {
  const idx = /** @type {THREE.BufferAttribute} */ (g.index), src = g.attributes.color, out = new Float32Array(idx.count * 3);
  for (let i = 0; i < idx.count; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = src.getComponent(idx.getX(i), k);
  return new THREE.BufferAttribute(out, 3);
}
