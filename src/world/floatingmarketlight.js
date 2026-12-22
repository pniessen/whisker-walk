// FLOATING MARKET: LIGHT AND COLOUR (how the sun sits on the near world). The sun here is low in the north-west, so every upright thing leans its soft shade to the south-east. This pass lays ONE layer of soft, round,
// faint decals (a single quad each, one shared radial texture, no hard edge): a deeper green under every palm's crown and a dark touch at its foot, under each far tree, under each stilt house's floor, a cool dark
// halo on the water round every hull and under the bridge's arch, a warm-brown shade on the planks just inside the near rail (what its posts and bar hold back), and warm sun patches on the grass between the palms.
// Each shade keeps its own colour (a darker green, a darker water-green, a darker plank brown; never grey) and is at most 10% darker at its middle, fading to nothing at its rim. Plain light of a warm wet-season
// riverbank morning. Look only: ONE merged non-casting see-through mesh (one draw call, small quads, no big sheet), no collider, no light, no words, no random draw (hash01 of the place), nothing moves, so reduced
// motion shows the same frame. LOW keeps every other quad (half), LITE (bare, rung 7 or more) none. Part of the lazy stage (floatingmarketstageb.js chains it after the landmark pass); nothing here runs at start-up.
// Every quad lies flat 1 to 2 cm above a surface that is already drawn, off the colliders' feet, so no path, collider, perch or door moves.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './floatingmarketplan.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const LIGHT = Object.freeze({ maxTriangles: 500 });
const SUN = Object.freeze({ x: 0.83, z: 0.55 }); // the way shade leans (rig.js's sun at -36, 15, -24 shines towards +x, +z)
// the shades: each its ground's own colour at about 0.6 (at 0.26 opacity that is at most 10% darker at the middle), a touch cooler
const GRASS_SHADE = 0x3f6a3c, WATER_SHADE = 0x35574a, PLANK_SHADE = 0x6a4a30, GRASS_SUN = 0xe6f08c;
const A = Object.freeze({ grass: 0.14, water: 0.26, plank: 0.26, sun: 0.22 }); // opacity at the middle: (1 - colour / ground) x this is at most 10%

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function lightLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** @typedef {{ x: number, z: number, w: number, d: number, y: number, hex: number, a: number, yaw?: number }} Quad */

/** Every decal of the place, in a fixed order (a LOW tier keeps the odd ones). */
export function lightQuads() {
  /** @type {Quad[]} */
  const q = [];
  const G = 0.02, W = 0.15, PL = 0.071; // heights over the grass, the water and the planks
  for (const t of P.palms()) { // a palm: a leaning trunk and a crown of fronds about 1.7 m wide round the top
    const lean = (hash01(t.x, t.z, 17) - 0.5) * 0.2, cx = t.x + Math.sin(lean) * 3.6 * t.s * 0.8, r = 2.2 * t.s;
    q.push({ x: cx + SUN.x * 0.7 * t.s, z: t.z + SUN.z * 0.7 * t.s, w: r * 2.1, d: r * 1.8, y: G, hex: GRASS_SHADE, a: A.grass, yaw: 0.5 });
    q.push({ x: t.x + SUN.x * 0.25, z: t.z + SUN.z * 0.25, w: 1.5 * t.s, d: 1.2 * t.s, y: G + 0.003, hex: GRASS_SHADE, a: A.grass, yaw: 0.5 }); // its foot
  }
  for (const t of P.farTrees()) { // the far trees (crown about 1.5 m high-scale wide)
    const r = 3.0 * t.s;
    q.push({ x: t.x + SUN.x * 0.8 * t.s, z: t.z + SUN.z * 0.8 * t.s, w: r * 2, d: r * 1.7, y: G, hex: GRASS_SHADE, a: A.grass, yaw: 0.5 });
    q.push({ x: t.x + SUN.x * 0.3, z: t.z + SUN.z * 0.3, w: 1.9 * t.s, d: 1.5 * t.s, y: G + 0.003, hex: GRASS_SHADE, a: A.grass, yaw: 0.5 });
  }
  for (const h of P.stiltHouses()) q.push({ x: h.x + SUN.x * 0.5 * h.s, z: h.z + SUN.z * 0.5 * h.s, w: 4.6 * h.s, d: 4.0 * h.s, y: G, hex: GRASS_SHADE, a: A.grass }); // the dark under a raised floor
  /** @type {{ x: number, z: number, w: number, d: number }[]} */
  const boats = [...P.routeBoats().map((p) => ({ ...p, w: P.BOAT.w, d: P.BOAT.d })), ...P.SIDE_BOATS.map((p) => ({ x: p.x, z: p.z, w: P.BOAT.w, d: P.BOAT.d })), ...P.sceneryBoats()];
  for (const b of boats) q.push({ x: b.x + 0.2, z: b.z + 0.15, w: b.w + 2.0, d: b.d + 1.7, y: W, hex: WATER_SHADE, a: A.water }); // the cool dark where a hull meets the water
  q.push({ x: P.BRIDGE.x + 2.4, z: 0.8, w: 3.6, d: 12, y: W + 0.004, hex: WATER_SHADE, a: A.water, yaw: 0 }); // what the arch holds back from the water
  for (let x = P.CANAL.minX + 2; x < P.CANAL.maxX - 1; x += 3.2) { // the rail's posts and bar, on the planks just inside it
    if (Math.abs(x - P.BRIDGE.x) < P.BRIDGE.w / 2 + 2.2) continue;
    q.push({ x: x + 0.6, z: P.RAIL.nearZ + 0.55, w: 3.4, d: 0.9, y: PL, hex: PLANK_SHADE, a: A.plank });
  }
  const palms = P.palms();
  for (let i = 0; i < 60 && q.length < 400; i++) { // sun patches on the lawn, in the gaps between the crowns
    const x = -33 + hash01(i, 1, 211) * 66, z = 14.2 + hash01(i, 2, 211) * 8.6, w = 4 + hash01(i, 3, 211) * 3, d = 2.4 + hash01(i, 4, 211) * 1.4;
    if (P.pathGap(x, z) < d / 2 + 0.3 || palms.some((p) => Math.hypot(x - p.x, z - p.z) < 3.2 * p.s + w / 2)) continue;
    if (q.filter((k) => k.hex === GRASS_SUN).length >= 26) break;
    q.push({ x, z, w, d, y: G + 0.001, hex: GRASS_SUN, a: A.sun, yaw: -0.55 });
  }
  return q;
}

/** All the decals as one geometry (a flat quad each, vertex colours, uvs for the radial texture). */
export function lightGeometry(/** @type {'high' | 'low' | 'lite'} */ level = 'high') {
  const g = new THREE.BufferGeometry();
  if (level === 'lite') return g;
  const quads = lightQuads().filter((_, i) => level !== 'low' || i % 2 === 1);
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  for (const k of quads) {
    const cs = Math.cos(k.yaw ?? 0), sn = Math.sin(k.yaw ?? 0);
    const corner = (/** @type {number} */ u, /** @type {number} */ v) => { const lx = (u - 0.5) * k.w, lz = (v - 0.5) * k.d; return [k.x + lx * cs - lz * sn, k.y, k.z + lx * sn + lz * cs]; };
    const a = corner(0, 0), b = corner(1, 0), d = corner(1, 1), e = corner(0, 1);
    c.setHex(k.hex);
    for (const [p, u, v] of /** @type {[number[], number, number][]} */ ([[a, 0, 0], [e, 0, 1], [b, 1, 0], [b, 1, 0], [e, 0, 1], [d, 1, 1]])) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b, k.a); uv.push(u, v); nor.push(0, 1, 0); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** The one shared soft round falloff (white, alpha 1 in the middle to 0 at the rim), 48 by 48. */
function softTexture() {
  const n = 48, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2, t = Math.min(1, Math.max(0, (1 - r) / 0.6)), a = t * t * (3 - 2 * t); // a flat middle, then a smoothstep to the rim
    data.set([255, 255, 255, Math.round(a * 255)], (j * n + i) * 4);
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Adds the light to a life object (floatingmarketlife.js's) by chaining dispose onto it. LITE adds nothing. */
export function addLight(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = lightLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const geo = lightGeometry(level), tex = softTexture();
  const mat = litMaterial(0xffffff, { vertexColors: true, map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'floatingmarket:light';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    light: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      tex.dispose();
      mat.dispose();
    },
  };
}
