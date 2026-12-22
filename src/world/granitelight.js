// =============================================================================
// GRANITE VALLEY, BEAUTY PASS: LIGHT AND COLOUR OF THE NEAR WORLD. A high-Sierra valley in the clear light of a late morning: the sun low and to the west-north-west (the game's sun, rig.js), so
//   every tree, boulder and the foot of the great wall wants a soft cool shade on the meadow beside it, and the open grass wants warm sunlit patches and, under the big incense-cedar-and-pine giants, dappled leaf light.
// Two parts, both from this file, neither one a collider, a light or a shadow map:
//   1. litShade(geo): the pine and giant crowns and trunks get their light BAKED into their vertex colours (brighter tops, deeper hollows underneath, warm sun side, cool shaded side). No triangle added, on every setting.
//   2. createGraniteLight(ctx): ONE merged mesh of soft decals lying on the flat meadow (one draw call): a cool shade under each crown, a darker touch where each trunk and boulder meets the ground, a shade along the wall's foot,
//      warm sun patches on the open grass, and dapples of light under the giants and on the path beside the pines. One tiny shared texture (computed, no canvas). Seeded by hash01 (no random number, no clock):
//      it is a still frame, so reduced motion holds it as it is. LOW draws about half, LITE (and bare) none. Part of the life stage (granitelive.js builds it); nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import * as P from './graniteplan.js';
import { hash01 } from './hashmath.js';

/** Which way the sun's light runs on the ground (rig.js: the sun stands at -x, -z; so shade falls towards +x, +z) and the unit vector towards the sun. */
const SUN = Object.freeze({ x: -36 / Math.hypot(36, 24), z: -24 / Math.hypot(36, 24) });
const B = P.GRANITE_BOUNDS;
const LIGHT_KINDS = ['sun', 'hollow', 'dapple'];
const LIFT = 0.11; // above the path ribbon's crown (0.08), so a decal never sinks into the path
/** The most decals one build may draw (a cap the contract pins). */
export const MAX_DECALS = 220;

/** Bakes light into a painted geometry's colours: dark at the foot to bright at the tip (`lo` to `hi`), warm on the side facing the sun and cool on the side away from it. Returns the same geometry. */
export function litShade(/** @type {THREE.BufferGeometry} */ geo, lo = 0.7, hi = 1.12, warm = 0.1) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color;
  if (!pos || !nor || !col) return geo;
  geo.computeBoundingBox();
  const y0 = geo.boundingBox?.min.y ?? 0, span = Math.max(1e-6, (geo.boundingBox?.max.y ?? 1) - y0);
  for (let i = 0; i < pos.count; i++) {
    const h = (pos.getY(i) - y0) / span;
    const w = Math.max(-1, Math.min(1, nor.getX(i) * SUN.x + nor.getZ(i) * SUN.z + 0.35 * nor.getY(i)));
    const f = lo + (hi - lo) * h;
    col.setXYZ(i, Math.min(1, col.getX(i) * f * (1 + warm * w)), Math.min(1, col.getY(i) * f * (1 + warm * 0.3 * w)), Math.min(1, col.getZ(i) * f * (1 - warm * w * 1.1)));
  }
  col.needsUpdate = true;
  return geo;
}

const TEX_W = 64, TEX_H = 32;
/** The one shared picture: the left half a soft round spot, the right half a dapple (four overlapping small spots, like light through needles). Alpha only; the colour comes from each decal. */
function makeTexture() {
  const data = new Uint8Array(TEX_W * TEX_H * 4).fill(255);
  const spots = [[0.3, 0.32, 0.2], [0.68, 0.4, 0.17], [0.42, 0.72, 0.19], [0.74, 0.76, 0.14], [0.18, 0.7, 0.12]];
  for (let y = 0; y < TEX_H; y++) {
    for (let x = 0; x < TEX_W; x++) {
      let a;
      if (x < 32) {
        const d = Math.hypot((x + 0.5) / 32 - 0.5, (y + 0.5) / TEX_H - 0.5) * 2; // 0 in the middle, 1 on the edge
        a = d >= 1 ? 0 : (1 - d * d) ** 2;
      } else {
        const u = (x - 32 + 0.5) / 32, v = (y + 0.5) / TEX_H;
        a = 0;
        for (const [sx, sy, sr] of spots) { const d = Math.hypot(u - sx, v - sy) / sr; if (d < 1) a = Math.max(a, (1 - d * d) ** 2); }
        const edge = Math.hypot(u - 0.5, v - 0.5) * 2;
        a *= edge >= 1 ? 0 : 1 - edge * edge * 0.4;
      }
      data[(y * TEX_W + x) * 4 + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(data, TEX_W, TEX_H, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** @typedef {{ kind: 'shade' | 'contact' | 'wall' | 'sun' | 'hollow' | 'dapple' | 'pathsun' | 'pathshade', x: number, z: number, r: number, ry: number, yaw: number, rgb: number, a: number, dapple: boolean }} Decal */

/** True where a flat decal of radius r sits on level ground: the centre and four points round it are on the meadow's own plane. */
function levelAt(/** @type {(x: number, z: number) => number} */ gy, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(gy(x + dx, z + dz)) < 0.02);
}

/** Every decal of the full set, in order: pines, giants, boulders, the wall's foot, sun patches, path dapples. The same every time. `gy` is the walk's ground height. */
export function planGraniteLight(/** @type {(x: number, z: number) => number} */ gy) {
  /** @type {Decal[]} */ const out = [];
  const solids = P.graniteColliders(); // light patches keep off every collider (a patch of light is never a thing to walk round)
  const add = (/** @type {Decal} */ d) => { if (out.length < MAX_DECALS && (!LIGHT_KINDS.includes(d.kind) || !solids.some((c) => Math.hypot(d.x - c.x, d.z - c.z) < c.r + 0.3)) && d.x > B.minX + 0.5 && d.x < B.maxX - 0.5 && d.z > B.minZ + 0.5 && d.z < B.maxZ - 0.5 && levelAt(gy, d.x, d.z, Math.min(d.r, d.ry) * 0.6)) out.push(d); };
  const SHADE = 0x1c3b3c, DEEP = 0x12262a, WARM = 0xffd978, LEAF = 0xfff0b8, HOLLOW = 0x2a6a58;
  const tilt = Math.atan2(SUN.x, -SUN.z); // so a decal's long side lies along the line of the sun
  const trees = P.pines().map((t) => ({ t, gap: P.pathGap(t.x, t.z) })).sort((p, q) => p.gap - q.gap).slice(0, 40).map((e) => e.t); // the 40 pines nearest a path: the ones a child walks by
  for (const t of trees) {
    add({ kind: 'shade', x: t.x - SUN.x * 0.9 * t.s, z: t.z - SUN.z * 0.9 * t.s, r: 2.6 * t.s, ry: 3.4 * t.s, yaw: tilt, rgb: SHADE, a: 0.5, dapple: false });
    add({ kind: 'contact', x: t.x - SUN.x * 0.25 * t.s, z: t.z - SUN.z * 0.25 * t.s, r: 1.0 * t.s, ry: 1.0 * t.s, yaw: 0, rgb: DEEP, a: 0.7, dapple: false });
  }
  P.GROVE.forEach((g, i) => {
    add({ kind: 'shade', x: g.x - SUN.x * 2.6, z: g.z - SUN.z * 2.6, r: 6.8, ry: 9, yaw: tilt, rgb: SHADE, a: 0.5, dapple: false });
    add({ kind: 'contact', x: g.x - SUN.x * 0.6, z: g.z - SUN.z * 0.6, r: g.r * 2.6, ry: g.r * 2.6, yaw: 0, rgb: DEEP, a: 0.72, dapple: false });
    for (let k = 0; k < 4; k++) { // light through the needles, lying in the shade
      const a = hash01(i, k, 311) * Math.PI * 2, d = 2.6 + hash01(i, k, 312) * 4.4, s = 1.5 + hash01(i, k, 313) * 1.1;
      add({ kind: 'dapple', x: g.x - SUN.x * 2.4 + Math.cos(a) * d, z: g.z - SUN.z * 2.4 + Math.sin(a) * d, r: s * 1.6, ry: s * 1.3, yaw: a, rgb: LEAF, a: 0.6, dapple: true });
    }
  });
  P.boulders().forEach((b) => { if (b.r >= 0.8) add({ kind: 'contact', x: b.x - SUN.x * 0.35 * b.r, z: b.z - SUN.z * 0.35 * b.r, r: b.r * 2.1, ry: b.r * 2.1, yaw: tilt, rgb: DEEP, a: 0.6, dapple: false }); });
  for (let x = B.minX; x <= B.maxX; x += 7) { // the wall's foot: a long shade that lies on the ground along its face (not over the pool or the river)
    const z = P.WALL.face + 2.6;
    if (Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r + 2 || P.riverGap(x, z) < 1.5) continue;
    add({ kind: 'wall', x, z, r: 5.2, ry: 4.8, yaw: 0, rgb: DEEP, a: 0.5, dapple: false });
  }
  const open = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ clear) => P.riverGap(x, z) > 3 && Math.hypot(x - P.POOL.x, z - P.POOL.z) > P.POOL.r + 3 && !P.pines().some((t) => Math.hypot(x - t.x, z - t.z) < clear * t.s) && !P.GROVE.some((g) => Math.hypot(x - g.x, z - g.z) < 9);
  const patches = (/** @type {Decal['kind']} */ kind, /** @type {number} */ want, /** @type {number} */ salt, /** @type {number} */ z0, /** @type {number} */ zSpan, /** @type {number} */ rgb, /** @type {number} */ a, /** @type {number} */ size) => {
    let got = 0;
    for (let i = 0; i < 60 && got < want; i++) {
      const x = B.minX + 6 + hash01(i, 1, salt) * (B.maxX - B.minX - 12), z = z0 + hash01(i, 2, salt + 1) * zSpan;
      if (!open(x, z, kind === 'sun' ? 5 : 3.5)) continue;
      const s = size * (0.8 + hash01(i, 3, salt + 2) * 0.7);
      add({ kind, x, z, r: s, ry: s * 0.76, yaw: tilt + (hash01(i, 4, salt + 3) - 0.5) * 0.5, rgb, a, dapple: false });
      got++;
    }
  };
  patches('sun', 12, 331, -6, 36, WARM, 0.4, 5.2); // sun on the open meadow
  patches('hollow', 9, 351, -20, 50, HOLLOW, 0.34, 5.6); // the cool, deeper green of the hollows between
  const segs = P.PATHS.flatMap((g) => g.segs.map(([ax, az, bx, bz]) => ({ ax, az, bx, bz, w: g.w })));
  for (let i = 0; i < 12; i++) { // sun lying on the path (a warm patch on the sand, an ellipse along the way)
    const sg = segs[Math.floor(hash01(i, 6, 361) * segs.length)], t = 0.15 + hash01(i, 7, 362) * 0.7;
    add({ kind: 'pathsun', x: sg.ax + (sg.bx - sg.ax) * t, z: sg.az + (sg.bz - sg.az) * t, r: sg.w * 1.1, ry: sg.w * 1.1, yaw: Math.atan2(sg.bx - sg.ax, -(sg.bz - sg.az)), rgb: WARM, a: 0.34, dapple: false });
  }
  const near = P.pines().map((t) => ({ t, gap: P.pathGap(t.x, t.z) })).filter((e) => e.gap < 5.5).sort((p, q) => p.gap - q.gap).slice(0, 8);
  near.forEach(({ t }) => { // a pine's shade falling across the path beside it
    let bx = 0, bz = 0, best = Infinity;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, d = (1.6 + (k % 3)) * t.s, px = t.x + Math.cos(a) * d, pz = t.z + Math.sin(a) * d, g = P.pathGap(px, pz);
      if (g < best) { best = g; bx = px; bz = pz; }
    }
    if (best < 2.2) add({ kind: 'pathshade', x: bx, z: bz, r: 2.4 * t.s, ry: 1.8 * t.s, yaw: tilt, rgb: SHADE, a: 0.34, dapple: false });
  });
  return out;
}

/** The decals as one geometry: a quad each (position, uv, rgba colour). `keep` picks which of the plan's decals to draw. */
function decalGeometry(/** @type {Decal[]} */ list, /** @type {(x: number, z: number) => number} */ gy) {
  const n = list.length;
  const pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), col = new Float32Array(n * 16), idx = new Uint16Array(n * 6);
  const c = new THREE.Color();
  list.forEach((d, i) => {
    const cs = Math.cos(d.yaw), sn = Math.sin(d.yaw), y = gy(d.x, d.z) + LIFT;
    c.setHex(d.rgb);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([qx, qz], k) => {
      const lx = qx * d.r, lz = qz * d.ry, o = i * 4 + k;
      pos.set([d.x + lx * cs - lz * sn, y, d.z + lx * sn + lz * cs], o * 3);
      const u = (qx + 1) / 2, v = (qz + 1) / 2;
      uv.set([d.dapple ? 0.5 + u * 0.5 : u * 0.5, v], o * 2);
      col.set([c.r, c.g, c.b, d.a], o * 4);
    });
    idx.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** Which of the plan's decals a quality rung draws: all; about half on LOW (every second tree's pair, the wall, the giants; no sun, no dapple); none on LITE and bare. */
export function lightForRung(/** @type {Decal[]} */ full, /** @type {'full' | 'low' | 'none'} */ quality) {
  if (quality === 'none') return [];
  if (quality === 'full') return full;
  let pine = 0;
  return full.filter((d) => {
    if (d.kind === 'shade' && d.r < 4) return pine++ % 2 === 0; // the pines' crowns: every second one
    return d.kind === 'wall' || (d.kind === 'shade'); // the giants' shade and the wall's foot; no contact touches, sun or dapple
  });
}

/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null, ground: (x: number, z: number) => number }} ctx */
export function createGraniteLight(ctx) {
  const rung = ctx.tier?.bare ? 7 : (ctx.tier?.rung ?? (ctx.tier && (ctx.tier.name === 'low' || ctx.tier.shadows === false) ? 3 : 0));
  const quality = rung >= 7 ? 'none' : rung >= 3 ? 'low' : 'full';
  const list = lightForRung(planGraniteLight(ctx.ground), quality);
  const info = { decals: list.length, triangles: list.length * 2, draws: list.length ? 1 : 0, sites: list.map((d) => ({ kind: d.kind, x: d.x, z: d.z, r: d.r })) };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {THREE.DataTexture | null} */ let tex = null;
  if (list.length) {
    tex = makeTexture();
    const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mesh = new THREE.Mesh(decalGeometry(list, ctx.ground), mat);
    mesh.name = 'granite:light';
    mesh.renderOrder = 2;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
    ctx.scene.add(mesh);
  }
  return {
    info,
    mesh,
    update() {}, // a still frame by design: the light of one hour of the day; reduced motion has nothing to hold
    dispose() {
      if (mesh) { ctx.scene.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; }
      tex?.dispose(); tex = null;
    },
  };
}
