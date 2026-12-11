import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';

// The deep caves' crystal clusters (re-exported by caveroom.js).

export const CLUSTER_SPREAD = 0.32; // a crystal cluster's half-width along its wall
export const CLUSTER_REACH = CLUSTER_SPREAD + 0.1; // every crystal vertex, across the ground, from its spot

// --- crystal clusters (Task 6) -----------------------------------------------------
// Each spot { x, y, z, nx, nz } is a point on the cave's floor in front of a
// wall, (nx, nz) the wall's normal into the room. A spot grows 4-7 hexagonal
// prisms with pointed tips: the tallest in the middle (0.62-0.75 m × size),
// the rest shorter toward either side (0.25-0.6 m × size), 0.06-0.14 m × size
// in radius, each leaning out from the wall 10-35° (the middle least) and
// fanning a little to its side. Every vertex stays within CLUSTER_REACH of its
// spot across the ground (a prism that would reach further leans less), and
// each prism's foot sits flat on the floor. One merged, emissive, flat-shaded
// mesh, out of the shadow pass, the same every time for one seed.
const DEG = Math.PI / 180;
const BACK_KEEP = 0.07;
// polish-gorgefloor: the clusters glowed their whole colour (emissive = the
// colour at 0.9), which washed every facet to one flat cream. The glow is now
// a deeper, richer shade of the cave's colour (an amber in the Glitter Cave,
// a deeper ice blue in the Echo Cave), and the lit colour carries the pale
// one: feet darker, tips bright, so the facets that catch the light read as
// lit edges over the tinted body. Colour only.
export const CRYSTAL_LOOK = Object.freeze({
  glowSat: 1.45, glowSatAdd: 0.12, glowLight: 0.5, // the glow: HSL saturation x / +, lightness x
  warmHue: 0.2, warmHueMul: 0.55, // a warm hue (under warmHue) leans this much toward orange: gold to amber
  foot: Object.freeze([0.42, 0.42, 0.42]), tone: Object.freeze([0.85, 0.85, 0.85]), tip: Object.freeze([1.25, 1.25, 1.25]),
});
const _glowHsl = { h: 0, s: 0, l: 0 };
export function crystalGlow(/** @type {number} */ color) {
  const c = new THREE.Color(color);
  c.getHSL(_glowHsl);
  const L = CRYSTAL_LOOK;
  const h = _glowHsl.h < L.warmHue ? _glowHsl.h * L.warmHueMul : _glowHsl.h;
  return c.setHSL(h, Math.min(1, _glowHsl.s * L.glowSat + L.glowSatAdd), _glowHsl.l * L.glowLight).getHex();
}
export function crystalClusters(/** @type {{ x: number, y: number, z: number, nx: number, nz: number }[]} */ spots, /** @type {number} */ seed, /** @type {{ color?: number, size?: number, id?: string }} */ { color = 0x9fc7d8, size = 1, id = 'cave' } = {}) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  // vertex colours shade the material's own colour: darker at the foot
  const foot = new THREE.Color(...CRYSTAL_LOOK.foot), tone = new THREE.Color(...CRYSTAL_LOOK.tone), tip = new THREE.Color(...CRYSTAL_LOOK.tip);
  const vert = (/** @type {THREE.Vector3} */ v, /** @type {import('../types/worldparts.js').Rgb} */ c) => { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const a = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const o = new THREE.Vector3(), q = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  spots.forEach((sp, si) => {
    const rng = mulberry32((seed + Math.imul(si + 1, 0x9e3779b1)) >>> 0);
    const n = 4 + Math.floor(rng() * 4);
    const maxRank = Math.ceil((n - 1) / 2);
    const tx = -sp.nz, tz = sp.nx; // along the wall
    for (let i = 0; i < n; i++) {
      const hr = rng(), hu = rng(), hh = rng(), hl = rng(), hv = rng(), hp = rng();
      const rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1, f = rank / maxRank;
      const rad = (rank === 0 ? 0.11 + 0.03 * hr : 0.06 + 0.06 * hr * (1 - 0.5 * f)) * size;
      let u = rank === 0 ? (hu - 0.5) * 0.06 : side * f * (0.7 + 0.3 * hu) * Math.max(0.02, CLUSTER_SPREAD - rad);
      // out from the spot enough that its foot never reaches back more than
      // BACK_KEEP behind it (a spot stands 0.1 m and more off the wall line)
      // (a leaning prism's foot reaches back rad / cos(lean))
      const v0 = 0.02 + 0.05 * hv;
      const H = size * (rank === 0 ? 0.62 + 0.13 * hh : 0.25 + 0.35 * (1 - rank / (maxRank + 1)) * (0.75 + 0.25 * hh));
      let lean = rank === 0 ? (10 + 5 * hl) * DEG : (10 + 25 * f * (0.6 + 0.4 * hl)) * DEG;
      const fan = rank === 0 ? 0 : side * 0.5 * f;
      const ring = [], cap = [];
      let tipV = /** @type {THREE.Vector3 | null} */ (null);
      // build it, and lean it less (then draw it in) until it fits its reach
      for (let k = 0; k < 40; k++) {
        let dx = sp.nx + tx * fan, dz = sp.nz + tz * fan;
        const dl = Math.hypot(dx, dz);
        dx /= dl; dz /= dl;
        a.set(Math.sin(lean) * dx, Math.cos(lean), Math.sin(lean) * dz);
        e1.crossVectors(X, a).normalize();
        e2.crossVectors(a, e1);
        const v = Math.max(v0, rad / Math.cos(lean) - BACK_KEEP);
        const bx = sp.x + tx * u + sp.nx * v, bz = sp.z + tz * u + sp.nz * v;
        const shoulder = H - rad * 1.6;
        ring.length = 0; cap.length = 0;
        let far = 0;
        for (let j = 0; j < 6; j++) {
          const phi = hp * Math.PI + (j / 6) * Math.PI * 2;
          o.copy(e1).multiplyScalar(Math.cos(phi) * rad).addScaledVector(e2, Math.sin(phi) * rad);
          // the foot: straight down the axis onto the floor
          const t0 = -o.y / a.y;
          q.set(bx, sp.y, bz).add(o).addScaledVector(a, t0);
          ring.push(q.clone());
          q.set(bx, sp.y, bz).add(o).addScaledVector(a, shoulder);
          cap.push(q.clone());
        }
        tipV = new THREE.Vector3(bx, sp.y, bz).addScaledVector(a, H);
        for (const p of [...ring, ...cap, tipV]) far = Math.max(far, Math.hypot(p.x - sp.x, p.z - sp.z));
        if (far <= CLUSTER_REACH - 0.005) break;
        if (lean > 4 * DEG) lean *= 0.85;
        else u *= 0.9;
      }
      const r0 = ring.map((p) => vert(p, foot));
      const r1 = cap.map((p) => vert(p, tone));
      const t = vert(/** @type {THREE.Vector3} */ (tipV), tip);
      for (let j = 0; j < 6; j++) {
        const jn = (j + 1) % 6;
        idx.push(r0[j], r0[jn], r1[jn], r0[j], r1[jn], r1[j]);
        idx.push(r1[j], r1[jn], t);
      }
    }
  });
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  // flat facets: a crystal's faces catch the light one by one
  const flat = geo.toNonIndexed();
  geo.dispose();
  geo = flat;
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, litMaterial(color, { emissive: crystalGlow(color), emissiveIntensity: 0.9, vertexColors: true }));
  mesh.name = `caveCrystals:${id}`;
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  return mesh;
}
