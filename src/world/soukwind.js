// MARRAKECH SOUK, BEAUTY PASS: WIND AND MOTION. A breeze comes down the lane and across the courtyard in slow gusts, and the things that really hang or stand in it move, each in its own way:
//   - the ORANGE CROWNS (the four trees' leaf blobs, already standing) lean and ripple, more at the tips than at the trunk,
//   - the hung WOOL on the roof's lines, the stair's AWNING (its edges lift) and the shop LAMPS on their wires sway, all in the vertex shader of the meshes that already draw them (no new draw call for those),
//   - twelve lengths of dyed CLOTH hang from the lane's beams and the courtyard's north arcade (new, one merged mesh, a real 0.7 to 1 m wide and 1.2 to 1.8 m long each, a hem, a stripe and folds) and swell and settle with the same gusts,
//   - a few orange LEAVES (13 to 15 cm, one folded leaf of four triangles) let go of the crowns, tumble down on the breeze and lie on the courtyard's paving a while (one more mesh, moved in its shader by the clock).
// A gust travels: its phase follows the position along the lane, so the cloth at the gate moves a moment before the cloth at the courtyard. It is a breeze, never a storm (the biggest sway is 22 cm at a cloth's hem).
// Nothing solid moves: no collider, perch, job or hint is touched, no light is added. Seeded placement only (hash01); no random number and no clock read here (the life hands us its own dt). LOW sways at half strength and draws
// half of what this adds, LITE none of it (the meshes are left as they were). Reduced motion holds one still, pleasant lean: the cloth hangs gently, the leaves already lie on the ground (nothing hangs in mid-air).
// Part of the lazy stage (soukstageb.js wraps the life slot with addSoukWind); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './soukplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const TRI_CAP = 500; // this pass's own addition (cloth and leaves), at most
export const STILL_T = 3, STILL_AMP = 0.5; // reduced motion: one fixed, gentle lean
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
/** The gust at the walk's second t: 0.25 (a light air) .. 1 (the strongest puff). Pure. */
export function gust(/** @type {number} */ t) { return 0.62 + 0.23 * Math.sin(t * 0.31) + 0.15 * Math.sin(t * 0.83 + 1.7); }

// ---- the hung cloth ---------------------------------------------------------------------------------------------------------------
const DYES = [0x2f6f9f, 0xb8402a, 0xe0a21c, 0x6f8f3a, 0x8a3f6a, 0xd9792b]; // indigo, madder, saffron, green, mulberry, orange
const CREAM = 0xefd9b0, HEM = 0x5a3a20;
const COLS = 3, ROWS = 5, CLOTH_W = 0.8, CLOTH_L = 1.4;
/** The lane's beams cross at these z (soukstageb.js: 25.2 down in fours, 3.7 m up); the lamps on their wires hang beside the lamp shop. */
const BEAM_ZS = Array.from({ length: 9 }, (_, k) => 25.2 - k * 4);
const LAMP_SHOP = P.SHOPS.filter((s) => s.goods === 'brass lamps').map((s) => ({ z: s.z, x: (/** @type {string} */ (s.side) === "W" ? -1 : 1) * 2.75 }));

/** The courtyard's north arcade: the beam on its posts (3 m apart), 3.4 m up; a length of cloth hangs between two posts. */
const ARCADE_XS = [-7.5, -4.5, 1.5, 4.5, 7.5];
/** The lengths of cloth: `{ x, z, top, w, len, dye, stripe }`: seven hung from the lane's beams (the side alternates, off the lamps), five from the courtyard's north arcade. `level` low keeps every other one. */
export function clothSites(level = 'high') {
  if (level === 'lite') return [];
  /** @type {{ x: number, z: number, top: number, w: number, len: number, dye: number, stripe: number }[]} */ const out = [];
  const put = (/** @type {number} */ n, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ top) => {
    if (level === 'low' && out.length % 2) return;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, top, w: CLOTH_W * (0.85 + hash01(n, 3, 5) * 0.3), len: CLOTH_L * (0.85 + hash01(n, 4, 5) * 0.35), dye: DYES[Math.floor(hash01(n, 5, 5) * DYES.length) % DYES.length], stripe: hash01(n, 6, 5) > 0.4 ? CREAM : DYES[(n + 2) % DYES.length] });
  };
  for (let k = 1; k <= 7; k++) {
    const side = (k + (hash01(k, 1, 5) > 0.7 ? 1 : 0)) % 2 ? 1 : -1;
    const x = side * (2.35 + hash01(k, 2, 5) * 0.35), z = BEAM_ZS[k] - 0.16; // against the wall, a little way in from it
    if (LAMP_SHOP.some((l) => Math.sign(l.x) === side && Math.abs(l.z - z) < 1.6)) continue; // clear of the brass lamps
    put(k, x, z, 3.58);
  }
  ARCADE_XS.forEach((x, i) => put(20 + i, x, -28.05, 3.42));
  return out;
}

/** One length of cloth as a grid of triangles (non-indexed, painted a colour a face): a hem, the dye, a stripe below the hem; it bellies a little toward the walker. aSway is its metres of swing at that vertex. */
function clothGeometry(/** @type {ReturnType<typeof clothSites>} */ sites) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), sw = /** @type {number[]} */ ([]), c = new THREE.Color();
  for (const s of sites) {
    const vert = (/** @type {number} */ i, /** @type {number} */ r) => { // the grid point (column i, row r) in the world
      const u = i / COLS - 0.5, v = r / ROWS;
      const pleat = (i % 2 ? 0.035 : -0.035) * v; // folds run down the cloth, deeper toward the hem
      return [s.x + u * s.w, s.top - v * s.len * (1 + (i % 2 ? -0.04 : 0.03) * v), s.z + pleat + Math.sin((u + 0.5) * Math.PI) * 0.04 * v, v ** 1.25 * 0.22];
    };
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
      c.setHex(r === 0 ? HEM : r === 2 ? s.stripe : s.dye);
      if (r === ROWS - 1) c.multiplyScalar(0.8); // the hem is turned over: a shade darker
      c.multiplyScalar(i % 2 ? 0.93 : 1.04); // each fold takes the light a little differently
      const a = vert(i, r), b = vert(i + 1, r), d = vert(i, r + 1), e = vert(i + 1, r + 1);
      for (const q of [a, d, b, b, d, e]) { pos.push(q[0], q[1], q[2]); col.push(c.r, c.g, c.b); sw.push(q[3]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sw, 1));
  g.computeVertexNormals();
  return g;
}

// ---- the leaves ---------------------------------------------------------------------------------------------------------------------
const LEAVES_PER_TREE = 3, FALL = 0.78, LIE_END = 0.96;
/** The solid circles the leaves keep off when they land: [x, z, r]. */
const solids = () => P.marrakechSoukColliders().filter((c) => c.z < -9 && c.z > -29 && Math.abs(c.x) < 12).map((c) => [c.x, c.z, c.r]);
/** May a leaf lie at (x, z)? On the courtyard's open paving, off every path and every solid. */
export function leafOk(/** @type {number} */ x, /** @type {number} */ z) {
  return x > -9 && x < 9 && z > -27 && z < -11 && P.pathGap(x, z) > 0.3 && !solids().some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.4);
}
/** The leaves: `{ x, y, z, lx, lz, ph, len, hex }` (where it lets go, where it lies, its phase in the round and its length in metres). `level` low keeps half. Seeded; the landing is found by trying the breeze's own drift. */
export function leafSites(level = 'high') {
  if (level === 'lite') return [];
  /** @type {{ x: number, y: number, z: number, lx: number, lz: number, ph: number, len: number, hex: number }[]} */ const out = [];
  P.orangeTrees().forEach((t, i) => {
    for (let k = 0; k < LEAVES_PER_TREE; k++) {
      if (level === 'low' && (i + k) % 2) continue;
      const a = hash01(t.x, t.z, 80 + k) * 6.283, x = t.x + Math.cos(a) * 0.7 * t.s, z = t.z + Math.sin(a) * 0.7 * t.s, y = (1.7 + hash01(t.z, t.x, 90 + k) * 0.7) * t.s;
      let lx = x, lz = z;
      for (let n = 0; n < 40; n++) { // the breeze takes it east and a little north, a metre and a half to three metres, a little off line each try
        const d = 1.5 + hash01(x, z, 100 + n) * 1.8, b = (hash01(z, x, 110 + n) - 0.5) * 2.2;
        lx = x + Math.cos(b) * d; lz = z + Math.sin(b) * d * 0.6;
        if (leafOk(lx, lz)) break;
      }
      out.push({ x, y, z, lx, lz, ph: ((i * LEAVES_PER_TREE + k) * 0.37 + hash01(i, k, 7) * 0.2) % 1, len: 0.13 + hash01(k, i, 8) * 0.02, hex: [0x4f8a3c, 0x5c9440, 0x7a9a3a, 0x9aa33c][(i + k) % 4] });
    }
  });
  return out;
}

/** One folded leaf of four triangles, `len` long, laid along z with its rib raised (a leaf's own scale: 13 to 15 cm). */
function leafGeometry(/** @type {ReturnType<typeof leafSites>} */ sites) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), org = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), ph = /** @type {number[]} */ ([]), c = new THREE.Color();
  for (const s of sites) {
    const L = s.len, w = L * 0.42;
    /** @type {(a: number, b: number, c: number) => [number, number, number]} */ const v3 = (a, b, c) => [a, b, c];
    const B = v3(0, 0, -L / 2), T = v3(0, 0.004, L / 2), M = v3(0, 0.014, 0), Lf = v3(-w / 2, 0, -L * 0.05), Rt = v3(w / 2, 0, -L * 0.05);
    for (const [i, j, k, shade] of /** @type {[[number, number, number], [number, number, number], [number, number, number], number][]} */ ([[B, Lf, M, 1], [Lf, T, M, 0.92], [B, M, Rt, 0.9], [M, T, Rt, 0.82]])) {
      c.setHex(s.hex).multiplyScalar(/** @type {number} */ (shade));
      for (const q of [i, j, k]) { pos.push(q[0], q[1], q[2]); col.push(c.r, c.g, c.b); org.push(s.x, s.y, s.z); land.push(s.lx - s.x, s.lz - s.z, s.ph); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aOrigin', new THREE.Float32BufferAttribute(org, 3));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 3));
  g.computeVertexNormals();
  return g;
}

// ---- the weights on what already stands ------------------------------------------------------------------------------------------------
/** How far (metres) the vertex (x, y, z) of the named kit mesh may swing in a full gust: 0 where it is fixed. 'souk:trees' crowns, 'souk:goods' wool, awning and lamps. Pure. */
export function swayWeight(/** @type {string} */ mesh, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (mesh === 'souk:trees') {
    for (const t of P.orangeTrees()) {
      if (Math.abs(x - t.x) < 1.25 * t.s && Math.abs(z - t.z) < 1.25 * t.s && y > 1.3 * t.s) return clamp01((y - 1.4 * t.s) / (1.6 * t.s)) * 0.16;
    }
    return 0;
  }
  if (mesh !== 'souk:goods') return 0;
  for (const p of P.woolLines()) { // a hung length of wool: fixed at its top edge
    const h = 0.7 + hash01(p.x, p.z, 3) * 0.3, cy = P.ROOF.up + 1.3;
    if (Math.abs(x - p.x) <= (0.5 + p.s) / 2 + 0.01 && Math.abs(z - p.z) <= 0.04 && y >= cy - h / 2 - 0.01 && y <= cy + h / 2 + 0.01) return clamp01((cy + h / 2 - y) / h) ** 1.2 * 0.16;
  }
  const aw = P.CLIMB[2]; // the stair's awning: its two edges (front and back) lift
  if (Math.abs(x + 12.6) < 1.2 && y > 2.78 && y < 3.0 && Math.abs(z - aw.z) < 0.9) return clamp01(Math.abs(z - aw.z) / 0.8) ** 1.5 * 0.08;
  for (const l of LAMP_SHOP) { // a brass lamp and its wire, fixed at the slats (3.6 m)
    for (let k = 0; k < 4; k++) if (Math.abs(x - l.x) < 0.2 && Math.abs(z - (l.z - 0.65 + k * 0.43)) < 0.2 && y > 2.4 && y < 3.62) return clamp01((3.6 - y) / 1.2) ** 1.2 * 0.1;
  }
  return 0;
}

// ---- the shaders ---------------------------------------------------------------------------------------------------------------------
const SWAY = `
{
  float env = 0.55 + 0.45 * sin(uWindT * 0.37 - transformed.z * 0.12 + transformed.x * 0.05);
  float ph = uWindT * 1.15 + transformed.z * 0.27 + transformed.x * 0.13;
  float rip = sin(ph) + 0.3 * sin(ph * 2.1 + transformed.x * 0.8);
  float k = aSway * uWindAmp * env;
  transformed.x += rip * k;
  transformed.z += sin(ph * 0.8 + 1.3) * k * 0.7;
  transformed.y -= abs(rip) * k * 0.25;
}`;
const LEAF = `
{
  float u = uStill > 0.5 ? 0.9 : fract(uWindT / 15.0 + aLand.z);
  float f = clamp(u / ${FALL}, 0.0, 1.0);
  float fe = f * f * (3.0 - 2.0 * f) * 0.35 + f * 0.65;
  float live = smoothstep(0.0, 0.015, u) * (1.0 - smoothstep(${LIE_END}, 1.0, u));
  float s1 = sin(f * 14.0 + aLand.z * 40.0), s2 = cos(f * 11.0 + aLand.z * 23.0);
  float flutter = (1.0 - step(1.0, f)) * 0.9;
  float ay = f * 6.0 + aLand.z * 6.28, ax = s1 * flutter, cz = s2 * flutter * 0.6;
  vec3 p = transformed;
  p = vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
  p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
  p = vec3(p.x * cos(cz) - p.y * sin(cz), p.x * sin(cz) + p.y * cos(cz), p.z);
  vec3 o = aOrigin;
  float sway = (1.0 - step(1.0, f)) * sin(f * 9.0 + aLand.z * 30.0) * 0.28 * sin(f * 3.14159);
  transformed = p * live + vec3(o.x + aLand.x * fe + sway, mix(o.y, 0.06, f), o.z + aLand.y * fe + sway * 0.5);
}`;

/** @param {THREE.Material} base @param {string} key @param {{ uWindT: { value: number }, uWindAmp: { value: number } } & Record<string, { value: number }>} uni @param {string} decl @param {string} body */
function patched(base, key, uni, decl, body) {
  const mat = base.clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uni);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${decl}\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uStill;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return mat;
}

/** Wraps a built life with the breeze. Returns it unchanged on LITE. Adds `wind` ({ enable(on), still, info }) for the pictures and the tests. */
export function addSoukWind(/** @type {ReturnType<typeof import('./souklife.js').createSoukLife>} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = windLevel(ctx?.tier);
  if (level === 'lite' || !ctx?.scene) return life;
  const scale = level === 'low' ? 0.5 : 1, still = !!ctx.reducedMotion, scene = ctx.scene;
  const uni = { uWindT: { value: STILL_T }, uWindAmp: { value: STILL_AMP * scale }, uStill: { value: still ? 1 : 0 } };
  /** @type {{ mesh: THREE.Mesh, was: THREE.Material | THREE.Material[], mine: THREE.Material }[]} */ const swapped = [];
  for (const name of ['souk:trees', 'souk:goods']) { // the meshes that already draw the crowns, the wool, the awning and the lamps
    const mesh = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name));
    if (!mesh || Array.isArray(mesh.material)) continue;
    const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
    let any = false;
    for (let i = 0; i < pos.count; i++) { w[i] = swayWeight(name, pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) any = true; }
    if (!any) continue; // nothing in this mesh to sway (the orange crowns are the plant pass's own, soukplants.js: they carry the kit's wind)
    mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
    const mine = patched(mesh.material, `souk-sway-${name}`, uni, 'attribute float aSway;', SWAY);
    swapped.push({ mesh, was: mesh.material, mine });
    mesh.material = mine;
  }
  const cloth = clothSites(level), leaves = leafSites(level);
  /** @type {THREE.Mesh[]} */ const added = [];
  /** @type {THREE.Material[]} */ const mats = [];
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  const addMesh = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    life.group.add(m); added.push(m); mats.push(mat); geos.push(geo);
    return m;
  };
  const base = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x4a382a });
  if (cloth.length) addMesh('souk:wind:cloth', clothGeometry(cloth), patched(base, 'souk-sway-cloth', uni, 'attribute float aSway;', SWAY));
  if (leaves.length) addMesh('souk:wind:leaves', leafGeometry(leaves), patched(base, 'souk-leaves', uni, 'attribute vec3 aOrigin;\nattribute vec3 aLand;', LEAF));
  base.dispose();
  let T = STILL_T, on = true, done = false;
  const drive = () => { uni.uWindT.value = on && !still ? T : STILL_T; uni.uWindAmp.value = on ? (still ? STILL_AMP : 0.3 + 0.7 * gust(T)) * scale : 0; for (const m of added) m.visible = on; };
  drive();
  const tris = added.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (!still) { T += Math.min(dt, 0.1); drive(); }
    },
    wind: {
      enable(/** @type {boolean} */ v) { on = v; drive(); },
      uniforms: uni, level, still,
      info: Object.freeze({ triangles: tris, drawCalls: added.length, cloth: cloth.length, leaves: leaves.length }),
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const s of swapped) { s.mesh.material = /** @type {THREE.Material} */ (s.was); s.mine.dispose(); s.mesh.geometry.deleteAttribute('aSway'); }
      for (const m of added) life.group.remove(m);
      for (const m of mats) m.dispose();
      for (const g of geos) g.dispose();
    },
  };
}
