// =============================================================================
// CENOTE PUEBLO, BEAUTY PASS "WIND AND MOTION": the place is alive when nothing is happening. Lazy (part of the village's stage, cenotestageb.js); nothing here runs at start-up.
//   WHAT MOVES (a breeze, never a storm; one slow gust wave travels across the hill along the grass's own wind direction, so the crowns, the grass and the cloth lean in turn, not all at once):
//   * the fig and tamarind crowns lean and flutter (a small vertex sway in the shader: the trunks stay rigid, so what is seen still matches the colliders), the bougainvillea and geranium blooms nod,
//     the roots hanging over the cenote's inner face swing from their tops, and the tufts of dry bunch grass bend at the tip (roots stay put). Nothing here moves a collider, a perch or a point of interest.
//   * washing: six lines of cloth (towels and sheets, 0.4 to 0.75 m wide, about a metre long) on cords that run from a hook in a lane-side wall to a slim post on the verge, as villages in warm lowlands really hang them; they face the lane and billow to and fro.
//   * a few real leaves (a fig leaf is about 14 cm) let go of the crowns near the lane and tumble down on the breeze, then lie where they fall (one instanced mesh, the shader flies them from the clock).
//   WHY THESE: the design's made-up composite of a karst village in the warm lowlands (no real place): bunch grass, fig and tamarind, bougainvillea and geraniums in pots, and a wash line are all true neighbours. No person, sign, word or ritual thing.
// HOW: the sway patches clones of the materials the stage already draws with (no extra draw call: the shader only gets a per-vertex weight). The cloth is ONE small mesh, the leaves ONE instanced mesh: two new draw calls and
// under 500 triangles. Seeded (hash01 only), no random number, clock-driven through the life's own update (no per-frame garbage). LOW draws about half of what is added, LITE none of it (and no sway); reduced motion holds
// the crowns, grass and cloth at one mid-breeze frame and hides the leaves (nothing hangs in mid-air).
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/winddir.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

export const WIND = Object.freeze({ maxTriangles: 500, drawCalls: 2, leaves: 14, clothHouses: 6, leafLength: 0.14, amp: 0.18, still: 7.3 });
/** The one shared clock and wind of every patched material (the life's update sets the time; held at WIND.still under reduced motion). */
const SHARED = { uTime: { value: /** @type {number} */ (WIND.still) }, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) } };
const hy = P.hillY;
const solids = P.cenoteColliders();

/** The quality as 'high' | 'low' | 'lite' (a name or the walk's tier object). @param {unknown} tier @returns {'high' | 'low' | 'lite'} */
export function windRung(tier) {
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  const t = /** @type {{ name?: string, bare?: boolean, shadows?: boolean, rung?: number } | null | undefined} */ (tier);
  if (!t) return 'high';
  if (t.bare === true || t.shadows === false || t.name === 'lite' || (t.rung ?? 0) >= 5) return 'lite';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Open ground: in the bounds, off every path, collider and point of interest, and outside the water and its apron. @param {number} x @param {number} z @param {number} pad */
export function openGround(x, z, pad = 1) {
  const B = Q.CENOTEPUEBLO_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (Q.pathGap(x, z) < pad * 0.5) return false;
  if (Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) < Q.CENOTE.r + 3) return false;
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return false;
  for (const p of P.CENOTE_POIS) if (Math.hypot(x - p.x, z - p.z) < 2.5) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------- the shader (one program for foliage and grass, one switch for cloth)
/** Patches a clone-able material: `cloth` swings the weighted vertices outward along their normal (never back into the wall), otherwise they lean downwind. @param {THREE.MeshStandardMaterial} base @param {boolean} cloth */
function swayMaterial(base, cloth) {
  const m = base.clone();
  const uAmp = { value: cloth ? 0.3 : WIND.amp }, uCloth = { value: cloth ? 1 : 0 };
  m.onBeforeCompile = (/** @type {{ uniforms: Record<string, { value: unknown }>, vertexShader: string }} */ shader) => {
    Object.assign(shader.uniforms, SHARED, { uAmp, uCloth });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; uniform float uAmp; uniform float uCloth; attribute float aSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float ph = dot(wp.xz, uWind) * 0.17 - uTime * 1.35;
  float swell = 0.78 + 0.22 * sin(dot(wp.xz, vec2(-uWind.y, uWind.x)) * 0.06 - uTime * 0.37 + 1.1);
  float gust = 0.6 + 0.4 * sin(ph) + 0.18 * sin(ph * 2.3 + 1.7);
  float fl = sin(uTime * 2.6 + wp.x * 1.7 + wp.z * 1.3 + wp.y * 2.1);
  float w = aSway;
  if (uCloth > 0.5) {
    vec3 out3 = normalize(vec3(normal.x, 0.0, normal.z) + vec3(0.0001));
    float g = clamp(0.5 + 0.5 * sin(ph), 0.0, 1.0) * swell;
    float push = (g - 0.3) * uAmp * w;
    transformed += out3 * push + vec3(-out3.z, 0.0, out3.x) * fl * 0.04 * w;
    transformed.y -= push * 0.22;
  } else {
    vec2 off = uWind * (gust * swell * uAmp * w) + vec2(-uWind.y, uWind.x) * (fl * uAmp * 0.2 * w);
    transformed.xz += off;
    transformed.y -= length(off) * 0.2;
  }
}`);
  };
  m.customProgramCacheKey = () => (cloth ? 'cenotewind-cloth' : 'cenotewind-sway');
  m.userData.cenoteWind = true;
  return m;
}

const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let rootVerts = 0; // one hanging root's vertex count, as the stage draws it; counted on first use (a geometry built on import draws random numbers, test/areaimport)
const countRootVerts = () => rootVerts || (rootVerts = new THREE.CylinderGeometry(0.04, 0.07, 1, 5).toNonIndexed().attributes.position.count);

/**
 * The per-vertex sway weight (0 stays put, 1 moves most) of a mesh by its name. Crowns: from 2 m above the ground to the top. Blooms: a small nod. Roots: from their tops down. Grass: only the narrow tall
 * triangles (a blade is far taller than its base is wide; a cobble or a leaf on the ground is not), root to tip. Pure: the same geometry, the same weights.
 * @param {string} name @param {THREE.BufferGeometry} geo @returns {Float32Array}
 */
export function swayWeights(name, geo) {
  const p = geo.attributes.position, n = p.count, out = new Float32Array(n);
  if (name === 'cenoteb:leaves') for (let i = 0; i < n; i++) out[i] = sstep(2.0, 5.5, p.getY(i) - hy(p.getZ(i)));
  else if (name === 'cenoteb:bloom') for (let i = 0; i < n; i++) out[i] = 0.4 * sstep(0.45, 1.5, p.getY(i) - hy(p.getZ(i)));
  else if (name === 'cenoteb:roots') {
    const ROOT_VERTS = countRootVerts();
    for (let s = 0; s + ROOT_VERTS <= n; s += ROOT_VERTS) {
      let lo = 1e9, hi = -1e9;
      for (let i = s; i < s + ROOT_VERTS; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
      for (let i = s; i < s + ROOT_VERTS; i++) { const t = (hi - p.getY(i)) / Math.max(1e-3, hi - lo); out[i] = 0.3 * t * t; }
    }
  } else if (name === 'cenoteground:bits') {
    for (let i = 0; i + 2 < n; i += 3) {
      const v = [i, i + 1, i + 2].sort((a, b) => p.getY(a) - p.getY(b)), lo = p.getY(v[0]), tall = p.getY(v[2]) - (lo + p.getY(v[1])) / 2;
      const base = Math.hypot(p.getX(v[0]) - p.getX(v[1]), p.getZ(v[0]) - p.getZ(v[1]));
      if (tall > 0.18 && tall > 1.6 * base) for (const k of v) out[k] = 0.55 * Math.min(1, Math.max(0, (p.getY(k) - lo) / tall));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------- the washing
/** Which houses may hang washing: indices into the plan's list (the first WIND.clothHouses that have open ground beside the lane-side wall are used). */
const CLOTH_HOUSES = Object.freeze([0, 3, 4, 5, 6, 9, 2, 7]);
const CLOTH_HEX = Object.freeze([0x41609a, 0xd8a23a, 0xb4533c, 0x2f7a78, 0xc9788a, 0x5b84a8]); // indigo, turmeric, madder, teal, rose, a pale indigo: dyes a village really uses, and none that vanishes against whitewash
/** @typedef {{ hookX: number, poleX: number, face: number, y: number, yTop: number, z: number, reach: number, cloths: { u: number, w: number, h: number, hex: number }[] }} Line */
/**
 * The washing lines: each runs out from a hook in a lane-side wall (beside the door, never over it) to a slim post 1.1 to 2 m out on open ground, with one or two cloths hanging from it. The line runs across the
 * walker's view, so the cloth faces the lane. Pure and seeded; a house with no open ground there hangs none. Ordered from the south to the north.
 * @returns {Line[]}
 */
export function clothPlan() {
  const out = /** @type {Line[]} */ ([]);
  for (const i of CLOTH_HOUSES) {
    if (out.length >= WIND.clothHouses) break;
    const h = Q.HOUSES[i], face = h.x < 0 ? 1 : -1, wallX = h.x + face * (h.w / 2), z = h.z - 1.6; // 1.6 m along from the door (the shutter is on the other side)
    const reach = [2.0, 1.7, 1.4, 1.1].find((r) => openGround(wallX + face * r, z, 0.8));
    if (!reach) continue;
    const n = reach >= 1.6 ? 2 : 1, w = Math.min(0.75, (reach - 0.3 - 0.15 * n) / n), cloths = /** @type {Line['cloths']} */ ([]);
    for (let k = 0; k < n; k++) cloths.push({ u: 0.22 + k * (w + 0.15), w: w * (0.88 + 0.12 * hash01(h.x, h.z, 70 + k)), h: 0.85 + 0.3 * hash01(h.z, h.x, 80 + k), hex: CLOTH_HEX[Math.floor(hash01(h.x + k, h.z, 90 + i) * CLOTH_HEX.length)] });
    out.push({ hookX: wallX + face * 0.03, poleX: wallX + face * reach, face, y: hy(z) + 2.55, yTop: hy(z) + 2.72, z, reach, cloths });
  }
  return out.sort((a, b) => b.z - a.z);
}

/** A flat run of triangles with a colour and a sway weight at every corner. */
class Soup {
  /** @type {number[]} */ p = [];
  /** @type {number[]} */ n = [];
  /** @type {number[]} */ c = [];
  /** @type {number[]} */ w = [];
  tris = 0;
  /** @param {number[]} a @param {number[]} b @param {number[]} d @param {number[]} nrm @param {number} hex @param {number[]} wt */
  tri(a, b, d, nrm, hex, wt) {
    const col = new THREE.Color(hex);
    [a, b, d].forEach((v, k) => { this.p.push(v[0], v[1], v[2]); this.n.push(nrm[0], nrm[1], nrm[2]); this.c.push(col.r, col.g, col.b); this.w.push(wt[k]); });
    this.tris++;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.w, 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** The cloth geometry for a rung: per line a cord, a post and the cloths (a 4 by 2 grid each, a scalloped top and a drooping hem). `lines` is how many lines it draws (every nth of the plan's, so they stay spread). @param {number} lines */
export function buildCloth(lines) {
  const S = new Soup(), plan = clothPlan(), step = plan.length > lines ? Math.ceil(plan.length / Math.max(1, lines)) : 1, still = [0, 0, 0], CORD = 0x6a5a48, POST = 0x6b5440;
  plan.filter((_, i) => i % step === 0).slice(0, lines).forEach((L) => {
    const dir = L.face, z = L.z, cordY = (/** @type {number} */ x) => L.y + (L.yTop - 0.03 - L.y) * Math.abs((x - L.hookX) / (L.poleX - L.hookX)), t = 0.0075;
    // the cord: a 1.5 cm strip, upright and flat (two crossed strips, so it reads from the lane and from above)
    S.tri([L.hookX, L.y - t, z], [L.poleX, cordY(L.poleX) - t, z], [L.poleX, cordY(L.poleX) + t, z], [0, 0, 1], CORD, still); S.tri([L.hookX, L.y - t, z], [L.poleX, cordY(L.poleX) + t, z], [L.hookX, L.y + t, z], [0, 0, 1], CORD, still);
    S.tri([L.hookX, L.y, z - t], [L.poleX, cordY(L.poleX), z + t], [L.poleX, cordY(L.poleX), z - t], [0, 1, 0], CORD, still); S.tri([L.hookX, L.y, z - t], [L.hookX, L.y, z + t], [L.poleX, cordY(L.poleX), z + t], [0, 1, 0], CORD, still);
    // the post: 7 cm square, from the ground to a hand above the cord (four sides; nobody sees its top)
    const p = 0.035, y0 = hy(z) - 0.05, corners = [[-p, -p], [p, -p], [p, p], [-p, p]];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k], [bx, bz] = corners[(k + 1) % 4], nx = (ax + bx) / 2 / p, nz = (az + bz) / 2 / p;
      S.tri([L.poleX + ax, y0, z + az], [L.poleX + bx, y0, z + bz], [L.poleX + bx, L.yTop, z + bz], [nx, 0, nz], POST, still); S.tri([L.poleX + ax, y0, z + az], [L.poleX + bx, L.yTop, z + bz], [L.poleX + ax, L.yTop, z + az], [nx, 0, nz], POST, still);
    }
    for (const C of L.cloths) {
      const cols = 4, rows = 2, v = (/** @type {number} */ i, /** @type {number} */ j) => {
        const u = i / cols, r = j / rows, x = L.hookX + dir * (C.u + C.w * u), scallop = j === 0 ? -0.03 * Math.sin(u * Math.PI * 2) ** 2 : 0, droop = j === rows ? 0.05 * Math.sin(u * Math.PI * 3.0 + C.u * 9) : 0.015 * Math.sin(u * Math.PI);
        return [x, j === 0 ? cordY(x) : cordY(x) - 0.015 - C.h * r + scallop + droop, z]; // the top row lies exactly on the cord (weight 0: it never moves)
      }, wt = (/** @type {number} */ j) => (j / rows) ** 1.3;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        S.tri(v(i, j), v(i + 1, j), v(i + 1, j + 1), [0, 0, 1], C.hex, [wt(j), wt(j), wt(j + 1)]);
        S.tri(v(i, j), v(i + 1, j + 1), v(i, j + 1), [0, 0, 1], C.hex, [wt(j), wt(j + 1), wt(j + 1)]);
      }
    }
  });
  return { geometry: S.build(), tris: S.tris };
}

// ---------------------------------------------------------------------------------------------- the falling leaves
/** The leaves to fly: where each lets go (a crown near the lane), how far the breeze carries it, how far it falls (to ground that is open), and its own pace. Pure, seeded. */
export function leafPlan() {
  const crowns = [...Q.figTamarindRows().map((t) => ({ x: t.x, z: t.z, s: t.s, hex: t.colour })), ...P.PLAZA_TREES.map((t) => ({ x: t.x, z: t.z, s: 1.5, hex: 0x6f8f56 }))]
    .filter((t) => Q.pathGap(t.x, t.z) < 24).sort((a, b) => Q.pathGap(a.x, a.z) - Q.pathGap(b.x, b.z));
  const out = /** @type {{ x: number, y: number, z: number, drift: number, fall: number, period: number, phase: number, yaw: number, hex: number, landing: { x: number, z: number } }[]} */ ([]);
  for (let k = 0; k < 200 && out.length < WIND.leaves; k++) {
    const c = crowns[k % Math.min(crowns.length, 8)], a = hash01(k, 5, 102) * 6.283, r = (0.3 + 0.7 * hash01(k, 7, 103)) * 1.0 * c.s;
    const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = hy(z) + (2.7 + 0.6 * hash01(k, 9, 104)) * c.s;
    const drift = 6 + 7 * hash01(k, 11, 105), lx = x + WIND_DIR[0] * drift, lz = z + WIND_DIR[1] * drift;
    if (!openGround(lx, lz, 1) || !openGround(x, z, 0)) continue;
    const green = 0.6 > hash01(k, 13, 106);
    // leaves: fig green, or gone yellow-brown (dark enough to read against the straw lawn)
    out.push({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(z * 100) / 100, drift, fall: y - (hy(lz) + 0.03), period: 17 + 9 * hash01(k, 15, 107), phase: hash01(k, 17, 108), yaw: hash01(k, 19, 109) * 6.283, hex: green ? (hash01(k, 21, 110) < 0.5 ? 0x4f7a2e : 0x65862f) : (hash01(k, 23, 111) < 0.5 ? 0xb8872c : 0x9a6a28),  landing: { x: lx, z: lz } });
  }
  return out;
}

/** A fig leaf lying flat, pointing along +x, 14 cm by 5 cm, folded along its midrib (four triangles). */
function leafGeometry() {
  const L = WIND.leafLength / 2, W = 0.033, g = new THREE.BufferGeometry();
  const base = [-L, 0, 0], tip = [L, 0, 0.004], lf = [-0.012, 0.004, -W], rt = [-0.012, 0.004, W], mid = [0.01, 0.012, 0];
  const tris = [[base, lf, mid], [mid, lf, tip], [base, mid, rt], [mid, tip, rt]], col = /** @type {number[]} */ ([]);
  for (const t of tris) for (const v of t) { const k = v === mid ? 1.18 : v === tip ? 0.9 : 1; col.push(k, k, k); } // the midrib a shade lighter, the tip a shade deeper
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Makes the falling leaves: one instanced mesh, flown entirely by the shader from the shared clock. `rung`: 'high' | 'low' | 'lite' (lite: nothing). @param {'high' | 'low' | 'lite'} rung */
export function createLeaves(rung) {
  const plan = rung === 'lite' ? [] : leafPlan().filter((_, i) => rung === 'high' || i % 2 === 0), n = plan.length;
  const geo = leafGeometry(), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  mat.customProgramCacheKey = () => 'cenotewind-leaves';
  mat.onBeforeCompile = (/** @type {{ uniforms: Record<string, { value: unknown }>, vertexShader: string }} */ shader) => {
    Object.assign(shader.uniforms, SHARED);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; attribute vec4 aSeed; attribute vec2 aLook;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float f = fract(uTime / aSeed.y + aSeed.x);
  float g = min(f / 0.85, 1.0);
  float sc = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.94, 1.0, f));
  vec3 p = transformed * sc;
  float flap = sin(g * 21.0 + aSeed.x * 30.0) * 0.95 * (1.0 - g) + 0.15 * (1.0 - g);
  float cf = cos(flap), sf = sin(flap);
  p = vec3(p.x, p.y * cf - p.z * sf, p.y * sf + p.z * cf);
  float yaw = aLook.x + g * (2.2 + aSeed.x * 3.0), cy = cos(yaw), sy = sin(yaw);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  vec2 perp = vec2(-uWind.y, uWind.x);
  float sw = sin(g * 7.5 + aSeed.x * 20.0) * 0.45 * sin(3.14159 * g) * (1.0 + aLook.y);
  vec2 xz = uWind * (aSeed.w * g) + perp * sw;
  float bob = sin(g * 17.0 + aSeed.x * 11.0) * 0.07 * (1.0 - g);
  transformed = p + vec3(xz.x, -aSeed.z * g + bob, xz.y);
}`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  mesh.count = n;
  const seed = new Float32Array(n * 4), look = new Float32Array(n * 2), m4 = new THREE.Matrix4(), c = new THREE.Color();
  plan.forEach((L, i) => {
    mesh.setMatrixAt(i, m4.makeTranslation(L.x, L.y, L.z)); mesh.setColorAt(i, c.setHex(L.hex));
    seed.set([L.phase, L.period, L.fall, L.drift], i * 4); look.set([L.yaw, hash01(L.x, L.z, 115)], i * 2);
  });
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); geo.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 2));
  mesh.name = 'cenote:wind-leaves'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  return { mesh, count: n, trianglesEach: 4, plan };
}

// ---------------------------------------------------------------------------------------------- joining the stage and the life
/**
 * Called by the stage's draw, after the village and the ground are in the scene: gives the crowns, blooms, roots and grass their sway (clones of their materials) and hangs the cloth. LITE: nothing at all.
 * @param {THREE.Scene} scene @param {unknown} tier a quality name or the walk's tier @returns {THREE.Mesh[]} the meshes it added (the cloth)
 */
export function addWind(scene, tier) {
  const rung = windRung(tier), added = /** @type {THREE.Mesh[]} */ ([]);
  if (rung === 'lite') return added;
  const clones = new Map();
  for (const mesh of /** @type {THREE.Mesh[]} */ (scene.children.filter((o) => /** @type {THREE.Mesh} */ (o).isMesh))) {
    if (!['cenoteb:leaves', 'cenoteb:bloom', 'cenoteb:roots', 'cenoteground:bits'].includes(mesh.name)) continue;
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    if (g !== mesh.geometry) { mesh.geometry.dispose(); mesh.geometry = g; }
    g.setAttribute('aSway', new THREE.BufferAttribute(swayWeights(mesh.name, g), 1));
    const base = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
    if (!clones.has(base)) clones.set(base, swayMaterial(base, false));
    mesh.material = clones.get(base);
  }
  const { geometry } = buildCloth(rung === 'high' ? WIND.clothHouses : 2);
  const mesh = new THREE.Mesh(geometry, swayMaterial(litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), true));
  mesh.name = 'cenote:wind-cloth'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noContactShadow: true });
  scene.add(mesh); added.push(mesh);
  return added;
}

/** The leaves as the life's own layer: `ctx` is the life's { scene, reducedMotion, tier }. Reduced motion hides them and holds the sway at one frame. @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createCenoteWind(ctx) {
  const still = !!ctx.reducedMotion, rung = windRung(ctx.tier), leaves = createLeaves(rung);
  leaves.mesh.visible = !still && leaves.count > 0;
  if (leaves.count > 0) ctx.scene.add(leaves.mesh);
  let S = 3.1, disposed = false;
  SHARED.uTime.value = still ? WIND.still : S;
  return {
    leaves,
    /** Sets the clock (the picture page and the tests use it). */
    time(/** @type {number} */ s) { S = s; if (!still) SHARED.uTime.value = s; },
    update(/** @type {number} */ dt) {
      if (disposed || still) return;
      S += Math.min(dt, 0.1);
      SHARED.uTime.value = S;
    },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(leaves.mesh); leaves.mesh.geometry.dispose(); /** @type {THREE.Material} */ (leaves.mesh.material).dispose(); leaves.mesh.dispose(); },
  };
}

/** Joins the layer to the village's own life: one update, one dispose. @param {typeof import("./cenotelife.js").createCenoteLife} createLife */
export function withWind(createLife) {
  return (/** @type {Parameters<typeof import("./cenotelife.js").createCenoteLife>[0]} */ ctx) => {
    const life = createLife(ctx), wind = createCenoteWind(ctx);
    return { ...life, wind, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); wind.update(dt); }, dispose() { wind.dispose(); life.dispose(); } };
  };
}
