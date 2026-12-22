// ALPINE VILLAGE, beauty pass "wind and motion": the place is alive when nothing is happening. A slow breeze with gusts that travel across the slope (a front moves from the south-west to the north-east
// over about a quarter of a minute) leans what already stands there, all in the vertex shader (one `aSway` weight a vertex, 0 where it is fixed, no triangle, no draw): the young spruces' tops, the hedge's
// crests, the window-box flowers and the ground's tufts. And it adds a little that moves of its own: a blanket or a striped cloth aired over the balcony rail of most chalets, a string of small pennants between
// the two middle chalets' balconies, and a few clumps of long grass (a blade 0.7 to 1.2 m tall) that bow in the gust. One new mesh, one draw, about 450 triangles on HIGH.
// Nothing here is a collider, a light, a perch or a hint: the cloth and pennants hang on the balcony rails (2.4 m up), the grass stands where the ground's dressing stands (off every path, wall and trunk).
// Seeded only (hash01 of the place). The breeze reads the life's own clock, so reduced motion (no clock) holds the still, hanging frame and the amount stays 0. LOW draws about half of what it adds, LITE none.
// A breeze, never a storm: at the strongest the top of a spruce moves a hand's width, a pennant's tip a forearm. Part of the lazy stage (alpinestageb.js wraps the life slot with withWind).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { tierName } from './natureplantbase.js';
import * as P from './alpineplan.js';
import { slopeY } from './alpinevillageplan.js';
import { alpineDressingPlacements } from './alpineground.js';

const COLLIDERS = P.ALPINE_COLLIDERS();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const AMP = 0.3; // metres a weight of 1 moves in the strongest gust (the breeze is gentle; the weights below are the real size of each thing's motion)
const GRASS_CLUMPS = 38, BLADES = 9;
const CLOTHS = [[0x3d5f8a, 0xf0e6d2], [0xb8862e, 0xf0e6d2], [0x8a3a2e, 0xe9dfc9], [0x4f7a58, 0xf0e6d2]]; // blue, ochre, brick and green with cream: never a flag
const BUNTING = [0xc9553d, 0xe9c25a, 0x4a78a8, 0xf0e6d2, 0x6a9a5a];
const GRASS = [[0x3f5a24, 0x8aa042], [0x4d6428, 0xb3a850], [0x58662a, 0xc2a556]]; // foot, tip: green, and the gold of the dry slope

/** @typedef {{ pos: number[], col: number[], sway: number[] }} Acc */
/** @typedef {number[]} V3 */

/** The gust, 0..1, at walk second t at the place (x, z): a slow swell that travels downwind, so the grass and the cloth do not all bow at once. Pure; the shader uses the same sum. */
export function gustAt(/** @type {number} */ t, /** @type {number} */ x, /** @type {number} */ z) { return clamp01(0.55 + 0.45 * Math.sin(t * 0.5 - (x * 0.09 + z * 0.06))); }

/** How freely a vertex of the named existing mesh moves (its height `h` over the ground; metres of lean at AMP 1). Pure: 0 for anything that is not a free tip. */
export function swayWeight(/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const h = y - slopeY(x, z);
  if (kind === 'spruce') return 0.9 * clamp01((h - 1.2) / 5.5) ** 1.3; // a tree leans from its top, the trunk's foot holds
  if (kind === 'hedge') return 0.25 * clamp01((h - 0.55) / 0.8); // the crest of the clipped hedge
  if (kind === 'flower') return 0.12 * clamp01((h - 0.03) / 0.18); // heads nod, stalk feet hold
  if (kind === 'tuft') return h > 0.2 ? 0.4 * clamp01((h - 0.2) / 0.3) : 0; // the ground's grass tufts; the half-sunk stones and pebbles stay lower than 0.2 and do not move
  return 0;
}

/** @param {Acc} a @param {V3} p @param {number} hex @param {number} w */
const vert = (a, p, hex, w) => { const c = new THREE.Color(hex); a.pos.push(p[0], p[1], p[2]); a.col.push(c.r, c.g, c.b); a.sway.push(w); };
/** @param {Acc} a @param {V3} p @param {V3} q @param {V3} r @param {number[]} hex @param {number[]} w */
const tri = (a, p, q, r, hex, w) => { vert(a, p, hex[0], w[0]); vert(a, q, hex[1], w[1]); vert(a, r, hex[2], w[2]); };

/** A cloth aired over a balcony's rail board: 4 columns by 2 rows of cream and coloured stripes, hung from its top edge (fixed there), the hem free. 16 triangles. */
function cloth(/** @type {Acc} */ a, /** @type {{ x: number, z: number }} */ ch, /** @type {number} */ i) {
  const floor = slopeY(ch.x, ch.z) + 0.3, zf = ch.z + 5.0 / 2 + 1.08 + 0.07, top = floor + 3.0, w = 2.3, hgt = 1.0, pal = CLOTHS[i % CLOTHS.length];
  const x0 = ch.x - w / 2 + (hash01(ch.x, ch.z, 91) - 0.5) * 1.2;
  for (let c = 0; c < 4; c++) {
    const hex = pal[c % 2];
    for (let r = 0; r < 2; r++) {
      const xa = x0 + (c / 4) * w, xb = x0 + ((c + 1) / 4) * w, ya = top - (r / 2) * hgt, yb = top - ((r + 1) / 2) * hgt;
      const wa = r === 0 ? 0.04 : 0.45, wb = r === 0 ? 0.45 : 1; // the hem moves most
      tri(a, [xa, ya, zf], [xa, yb, zf], [xb, yb, zf], [hex, hex, hex], [wa, wb, wb]);
      tri(a, [xa, ya, zf], [xb, yb, zf], [xb, ya, zf], [hex, hex, hex], [wa, wb, wa]);
    }
  }
}

/** The string of pennants between the balcony rails of the two middle chalets (6.2 m, 3.3 m over the lawn, sagging 35 cm): a thin ribbon and 11 small triangles of cloth hung from it. 11 + 20 triangles. */
function bunting(/** @type {Acc} */ a, /** @type {boolean} */ low) {
  const [c0, c1] = [P.CHALETS[4], P.CHALETS[5]], z = c0.z + 5.0 / 2 + 1.08 + 0.1, xa = c0.x + 2.9, xb = c1.x - 2.9, ya = slopeY(c0.x, c0.z) + 0.3 + 3.0, n = 10;
  const at = (/** @type {number} */ s) => /** @type {V3} */ ([xa + (xb - xa) * s, ya - 0.35 * Math.sin(Math.PI * s), z]);
  for (let k = 0; k < n; k++) {
    const p = at(k / n), q = at((k + 1) / n), mid = Math.sin(Math.PI * ((k + 0.5) / n));
    tri(a, p, [q[0], q[1] + 0.02, z], [p[0], p[1] - 0.02, z], [0x6b5a44, 0x6b5a44, 0x6b5a44], [0.05 * mid, 0.05 * mid, 0.05 * mid]);
    tri(a, [q[0], q[1] + 0.02, z], [q[0], q[1] - 0.02, z], [p[0], p[1] - 0.02, z], [0x6b5a44, 0x6b5a44, 0x6b5a44], [0.05 * mid, 0.05 * mid, 0.05 * mid]);
  }
  for (let k = 0; k <= n; k++) {
    if (low && k % 2) continue;
    const s = at(k / n), hex = BUNTING[k % BUNTING.length], m = Math.sin(Math.PI * (k / n)) * 0.1;
    tri(a, [s[0] - 0.19, s[1], z], [s[0] + 0.19, s[1], z], [s[0], s[1] - 0.5, z], [hex, hex, hex], [0.02 + m, 0.02 + m, 0.6 + m]);
  }
}

/** Clumps of long grass: 7 blades a clump, each one tapering triangle leaning out from the root, the foot dark green, the tip pale, a few gold. 7 triangles a clump. */
function grass(/** @type {Acc} */ a, /** @type {boolean} */ low) {
  const spots = alpineDressingPlacements({ seed: 53, tufts: GRASS_CLUMPS + 12, stones: 0, pebbles: 0 }).filter((p) => p.kind === 'tuft' && P.pathGap(p.x, p.z) > 0.9 && COLLIDERS.every((k) => Math.hypot(p.x - k.x, p.z - k.z) > k.r + 0.6)).slice(0, GRASS_CLUMPS); // a blade leans up to 0.45 m: its clump keeps that far from a path and a collider
  spots.forEach((p, i) => {
    if (low && i % 2) return;
    const pal = GRASS[Math.floor(hash01(p.x, p.z, 7) * GRASS.length) % GRASS.length], y0 = slopeY(p.x, p.z) - 0.02;
    for (let b = 0; b < BLADES; b++) {
      const ang = hash01(p.x, p.z, 10 + b) * 6.283, off = 0.04 + 0.14 * hash01(p.x, p.z, 20 + b), len = 0.7 + 0.5 * hash01(p.x, p.z, 30 + b), lean = 0.14 + 0.22 * hash01(p.x, p.z, 40 + b);
      const bx = p.x + Math.cos(ang) * off, bz = p.z + Math.sin(ang) * off, wd = 0.04, sx = -Math.sin(ang) * wd, sz = Math.cos(ang) * wd;
      tri(a, [bx - sx, y0, bz - sz], [bx + sx, y0, bz + sz], [bx + Math.cos(ang) * lean * len, y0 + len, bz + Math.sin(ang) * lean * len], [pal[0], pal[0], pal[1]], [0, 0, 0.85]);
    }
  });
}

/** The new mesh's geometry: cloths, pennants and long grass, in one non-indexed buffer with its colours and `aSway`. LOW: half the cloths, pennants and clumps. */
export function windGeometry(/** @type {boolean} */ low) {
  /** @type {Acc} */ const a = { pos: [], col: [], sway: [] };
  P.CHALETS.forEach((ch, i) => { if (!(low && i % 2)) cloth(a, ch, i); });
  bunting(a, low);
  grass(a, low);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(a.sway, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Patches `mat` (its own copy of a material) with the breeze: the same travelling gust as `gustAt`, a lean downwind (to the north-east) and a flutter on it. */
function patch(/** @type {THREE.Material} */ mat, /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } }} */ U) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (shader, r) => {
    prev?.call(mat, shader, r);
    Object.assign(shader.uniforms, U);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float gust = 0.55 + 0.45 * sin(uWindT * 0.5 - (transformed.x * 0.09 + transformed.z * 0.06));
  float ph = uWindT * 1.7 - transformed.x * 0.35 - transformed.z * 0.25;
  float a = aSway * uWindAmp * gust;
  transformed.x += (0.6 + 0.4 * sin(ph)) * a * 0.8;
  transformed.z += (0.45 + 0.3 * sin(ph * 0.9 + 1.3)) * a * 0.6;
  transformed.y -= (0.3 + 0.2 * sin(ph)) * a * 0.15;
}`);
  };
  mat.customProgramCacheKey = () => `${prevKey()}|alpine-wind`;
  mat.needsUpdate = true;
}

/** @template {{ dispose: () => void }} L @param {L} life @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: import('./natureplantbase.js').TierLike }} ctx */
export function withWind(life, ctx) {
  const tier = tierName(ctx.tier);
  if (tier === 'lite' || /** @type {{ shadows?: boolean } | undefined} */ (ctx.tier)?.shadows === false) return life; // LITE: nothing
  const still = !!ctx.reducedMotion, U = { uWindT: { value: 0 }, uWindAmp: { value: 0 } };
  /** @type {{ mesh: THREE.Mesh, was: THREE.Material | THREE.Material[], own: THREE.Material }[]} */ const swayed = [];
  for (const [name, kind] of /** @type {const} */ ([['alpine:pine', 'spruce'], ['alpine:hedge', 'hedge'], ['alpine:flower', 'flower'], ['alpine:stalk', 'flower'], ['natureground:dressing', 'tuft']])) {
    const mesh = /** @type {THREE.Mesh | undefined} */ (ctx.scene.getObjectByName(name));
    if (!mesh || !mesh.isMesh || Array.isArray(mesh.material)) continue;
    const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) w[i] = swayWeight(kind, pos.getX(i), pos.getY(i), pos.getZ(i));
    mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
    const own = mesh.material.clone();
    own.onBeforeCompile = mesh.material.onBeforeCompile;
    patch(own, U);
    swayed.push({ mesh, was: mesh.material, own });
    mesh.material = own;
  }
  const geo = windGeometry(tier === 'low'), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  patch(mat, U);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:wind';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  ctx.scene.add(mesh);
  const inner = /** @type {{ update?: (dt: number, t: number, cat: unknown) => void }} */ (/** @type {unknown} */ (life));
  let T = 0;
  return /** @type {L} */ (/** @type {unknown} */ ({
    ...life,
    wind: { mesh, uniforms: U, swayed: swayed.map((s) => s.mesh) },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) {
      inner.update?.(dt, t, cat);
      if (still) return; // held still: the clock never runs and the amount stays 0
      T += Math.min(dt, 0.1);
      U.uWindT.value = T;
      U.uWindAmp.value = AMP;
    },
    dispose() {
      ctx.scene.remove(mesh);
      geo.dispose(); mat.dispose();
      for (const s of swayed) { s.mesh.material = s.was; s.mesh.geometry.deleteAttribute('aSway'); s.own.dispose(); }
      life.dispose();
    },
  }));
}
