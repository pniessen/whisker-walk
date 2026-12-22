// =============================================================================
// SUNREED, WIND AND MOTION. The village breathes in a slow river breeze: (1) the stall awnings and the shade cloth gain a striped, rippling skin and a hanging hem that swings in gusts travelling up the lane
// (one merged mesh, cloth only, the vertex shader does the moving; the colliders, the stalls and the posts are untouched), and (2) tall reed stands (feathery plumes, the nature kit's reeds) nod along the
// river bank above the old low clumps, which are thinned in sunreedparts.js to make room. The palms' crowns already sway (sunreedpalms.js). Reeds and Nile cloth belong together: a market on a reed-lined bank.
// Seeded only (hash01 of the place); no Math.random; the walk's time comes in through update(). 2 draws in all. LOW: half the reeds, a plainer hem; LITE: none (the base drawing is whole without it);
// reduced motion holds one pleasant still frame (a mid-breeze lean and a settled ripple) and draws nothing in mid-air.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';
import { createMesher, rgb, arc, byHeight } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
const STILL_T = 6.2;
const CLOTH = [0xc9553c, 0x3f7f8a, 0xd9a43a, 0x8a5a8c, 0x5a8f55, 0xc9553c]; // the stage's own awning colours (sunreedstageb.js)
const CREAM = 0xe0d2aa;

/** Where the tall reeds stand: seeded, along the bank, never across a jetty gap. Pure. @returns {{ x: number, z: number, scale: number, yaw: number }[]} */
export function reedPlaces() {
  const clear = (/** @type {number} */ z) => P.RAIL.gaps.some(([a, b]) => z > a - 2.2 && z < b + 2.2);
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  for (let z = P.REED_BANK.minZ + 1.5; z < P.REED_BANK.maxZ - 1; z += 4.0) {
    const zz = z + (hash01(z, 5, 201) - 0.5) * 1.6;
    if (clear(zz)) continue;
    out.push({ x: 21.6 + hash01(z, 6, 202) * 0.3, z: zz, scale: 1.35 + hash01(z, 7, 203) * 0.5, yaw: hash01(z, 8, 204) * 6.283 });
  }
  return out;
}

/** One stand of reeds at scale 1 (about 1.5 m): arching blades from one root and two feathery plumes on taller stems, in few triangles. @param {boolean} low */
function reedGeometry(low) {
  const m = createMesher(), green = 0x84a24e, blades = low ? 3 : 5;
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + 0.7, h = 1.0 + 0.1 * ((i * 5) % 4), lean = h * (0.16 + 0.07 * (i % 3)), dx = Math.cos(a), dz = Math.sin(a), r = 0.05 + 0.03 * (i % 2);
    m.ribbon(arc(h, lean, dx, dz, 3, dx * r, dz * r), (t) => 0.06 * (1 - t * t * 0.95) + 0.004, [-dz, dx], rgb(green, 0.55 + 0.04 * (i % 3)), rgb(green, 1.1), byHeight(1.5), 0.3);
  }
  for (let i = 0; i < (low ? 1 : 2); i++) { // the plumes: a thin stem and a feathery head, sand-coloured
    const a = i * 3.1 + 0.2, dx = Math.cos(a), dz = Math.sin(a), stem = arc(1.55 + 0.1 * i, 0.16, dx, dz, 3, dx * 0.04, dz * 0.04), top = stem[2];
    m.ribbon(stem, (t) => 0.016 - 0.008 * t, [-dz, dx], rgb(green, 0.75), rgb(green, 0.9), byHeight(1.5));
    m.ribbon([[top[0], top[1] - 0.12, top[2]], [top[0] + dx * 0.03, top[1] + 0.06, top[2] + dz * 0.03], [top[0] + dx * 0.07, top[1] + 0.2, top[2] + dz * 0.07]], (t) => 0.14 * Math.sin(Math.PI * (0.18 + 0.7 * t)) + 0.012, [-dz, dx], rgb(0x9a7c48), rgb(0xcdb783), byHeight(1.5), 0.2);
  }
  return m.build();
}

/**
 * The cloth's geometry: per stall a striped skin over the awning and a hem hanging from its lane edge; one skin and one hem on the shade cloth. HIGH: 6 stripes and a 2-row hem; LOW: 3 and 1 row.
 * @param {boolean} low
 */
export function clothGeometry(low) {
  const cols = low ? 3 : 6, hemRows = 1;
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  /** One piece of cloth in the awning's own frame (flat in x and z at y 0), then moved by `place`. @param {number} w @param {number} d @param {(v: THREE.Vector3) => void} place @param {number} hex */
  const skin = (w, d, place, hex) => {
    const rows = low ? 1 : 2, v = new THREE.Vector3();
    /** @type {number[][]} */ const grid = [];
    for (let r = 0; r <= rows; r++) for (let k = 0; k <= cols; k++) grid.push([(k / cols - 0.5) * w, 0, (r / rows - 0.5) * d, Math.sin((k / cols) * Math.PI) * Math.sin((r / rows) * Math.PI)]);
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), mov = /** @type {number[]} */ ([]), c = new THREE.Color();
    const at = (/** @type {number} */ r, /** @type {number} */ k) => grid[r * (cols + 1) + k];
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      c.setHex(k % 2 ? CREAM : hex);
      for (const [rr, kk] of [[r, k], [r + 1, k], [r + 1, k + 1], [r, k], [r + 1, k + 1], [r, k + 1]]) {
        const q = at(rr, kk);
        v.set(q[0], 0.05, q[2]); place(v);
        pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); mov.push(0.1 * q[3], q[3]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aMove', new THREE.Float32BufferAttribute(mov, 2));
    parts.push(geo);
  };
  /** A hem hanging straight down from the point (x, y, z), `w` wide along `axis` ('z' or 'x'), 0.26 m long. */
  const hem = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {'x' | 'z'} */ axis, /** @type {number} */ hex) => {
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), mov = /** @type {number[]} */ ([]), c = new THREE.Color();
    const len = 0.26;
    for (let r = 0; r < hemRows; r++) for (let k = 0; k < cols; k++) {
      c.setHex(k % 2 ? CREAM : hex);
      const u0 = (k / cols - 0.5) * w, u1 = ((k + 1) / cols - 0.5) * w, y0 = y - (r / hemRows) * len, y1 = y - ((r + 1) / hemRows) * len;
      const P3 = (/** @type {number} */ u, /** @type {number} */ yy) => (axis === 'z' ? [x, yy, z + u] : [x + u, yy, z]);
      for (const [u, yy] of [[u0, y0], [u0, y1], [u1, y1], [u0, y0], [u1, y1], [u1, y0]]) {
        const p = P3(u, yy);
        pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); mov.push(0.25 + 0.75 * ((y - yy) / len), 0);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aMove', new THREE.Float32BufferAttribute(mov, 2));
    parts.push(geo);
  };
  P.STALLS.forEach((s, i) => {
    const face = s.x < P.MARKET.x ? 1 : -1, roll = -face * 0.12, cr = Math.cos(roll), sr = Math.sin(roll);
    skin(1.5, 1.5, (v) => { const x = v.x * cr - v.y * sr, y = v.x * sr + v.y * cr; v.set(x + s.x, y + 2.02, v.z + s.z); }, CLOTH[i]);
    const ex = face * 0.75, ey = 0.03; // the lane edge of the awning, after its tilt
    hem(s.x + ex * cr - ey * sr, 2.02 + ex * sr + ey * cr, s.z, 1.5, 'z', CLOTH[i]);
  });
  const S = P.SHADE, sy = P.sandY(S.x), cz = S.z + S.d / 4, sr = Math.sin(0.1), cr = Math.cos(0.1), sp = Math.sin(0.08), cp = Math.cos(0.08);
  skin(S.w, S.d, (v) => { // the shade cloth's own tilt: roll 0.1 about z, pitch 0.08 about x, as sunreedstageb.js lays it
    const x1 = v.x * cr - v.y * sr, y1 = v.x * sr + v.y * cr, y2 = y1 * cp - v.z * sp, z2 = y1 * sp + v.z * cp;
    v.set(x1 + S.x, y2 + sy + 2.0, z2 + cz);
  }, 0xc08a52);
  // the hem on the shade cloth's low (west) long edge: its edge is at local x = -w/2, rolled 0.1
  const lx = -S.w / 2, ly = 0.03;
  hem(S.x + lx * cr - ly * sr, sy + 2.0 + (lx * sr + ly * cr) * cp, cz, S.d, 'z', 0xc9a06a);
  const merged = new THREE.BufferGeometry();
  const n = parts.reduce((a, p) => a + p.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mov = new Float32Array(n * 2);
  let o = 0;
  for (const p of parts) {
    pos.set(/** @type {Float32Array} */ (p.attributes.position.array), o * 3);
    col.set(/** @type {Float32Array} */ (p.attributes.color.array), o * 3);
    mov.set(/** @type {Float32Array} */ (p.attributes.aMove.array), o * 2);
    o += p.attributes.position.count;
    p.dispose();
  }
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  merged.setAttribute('aMove', new THREE.BufferAttribute(mov, 2));
  merged.computeVertexNormals();
  return merged;
}

/** The cloth's material: vertex colours, both faces, and the gust in the vertex shader. Returns the material and its uniforms. */
function clothMaterial() {
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const uniforms = { uWT: { value: STILL_T }, uWAmp: { value: 1 }, uWDir: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aMove;\nuniform float uWT;\nuniform float uWAmp;\nuniform vec2 uWDir;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float ph = dot(transformed.xz, uWDir) * 0.21 - uWT * 1.5;
  float gust = 0.55 + 0.45 * sin(ph) + 0.18 * sin(ph * 2.3 + 1.7);
  float rip = 0.5 + 0.5 * sin(ph * 1.9 + transformed.x * 2.4 + transformed.z * 1.7);
  transformed.xz += uWDir * (gust * aMove.x * 0.12 * uWAmp);
  transformed.y += aMove.y * rip * 0.045 * uWAmp - aMove.x * 0.02 * uWAmp * gust;
}`);
  };
  material.customProgramCacheKey = () => 'sunreed-cloth-v1';
  return { material, uniforms };
}

/**
 * The breeze: the awnings, the shade cloth and the tall reeds. LITE draws nothing; LOW half the reeds and a plainer cloth; reduced motion holds one frame.
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: TierLike }} ctx
 */
export function createSunreedWind(ctx) {
  const tier = tierName(ctx.tier), still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'sunreed:wind';
  const draws = { cloth: 0, reeds: 0 };
  /** @type {ReturnType<typeof clothMaterial> | null} */ let cloth = null;
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {ReturnType<typeof assemble> | null} */ let reeds = null;
  let triangles = 0;
  if (tier !== 'lite') {
    const geo = clothGeometry(tier === 'low');
    cloth = clothMaterial();
    cloth.uniforms.uWAmp.value = tier === 'low' ? 0.6 : 1;
    mesh = new THREE.Mesh(geo, cloth.material);
    mesh.name = 'sunreed:cloth';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    group.add(mesh);
    draws.cloth = 1;
    triangles += geo.attributes.position.count / 3;
    const places = reedPlaces();
    reeds = assemble({ placements: places.map((p) => ({ ...p })), tier: ctx.tier, reducedMotion: still, seed: 21, kind: 'sunreed-reeds', geometry: reedGeometry(tier === 'low'), amp: 0.3, push: 0, reach: 0 });
    if (reeds.stats.count > 0) { group.add(...reeds.object.children); draws.reeds = 1; triangles += reeds.stats.trianglesEach * reeds.stats.count; }
  }
  ctx.scene.add(group);
  return {
    group,
    /** The walk's time in seconds (reduced motion keeps its frame). */
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (cloth && !still) cloth.uniforms.uWT.value = t;
      reeds?.update(still ? 0 : t, cat);
    },
    /** What is drawn (a test reads it). */
    info: () => ({ triangles, drawCalls: draws.cloth + draws.reeds, reeds: reeds?.stats.count ?? 0 }),
    dispose() {
      ctx.scene.remove(group);
      mesh?.geometry.dispose();
      cloth?.material.dispose();
      reeds?.dispose();
      group.clear();
    },
  };
}
