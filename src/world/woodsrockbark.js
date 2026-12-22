import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { canopyKind } from './plants.js';
import { segDist } from '../segdist.js';
import { withLocalUuids } from './localuuids.js';

// The Woods beauty pass: rock and bark. The TEXTURE of what stands there, in two merged meshes (bark, stone), no collider,
// no light, no motion (so reduced motion is the same still frame), made under withLocalUuids (no Math.random draw).
//   * Trunks (the biggest thing of this theme): the Great Oak and the oaks nearest the paths each get their own skin, one round
//     tube a hair outside the plain trunk: ridges and furrows that wander as they climb, a flared foot that sinks into the
//     ground, a damp mossy north foot, grey-green and orange lichen on the sunny ridges, and a painted bark map of broken
//     fissures. Oaks such as these really wear it; the plain trunk stays under it (the wind sways that one, ~5 cm at the top).
//   * Stone: the two mossy boulders and the Lookout Rock get a stone skin one hand's breadth over the old faces: layered
//     bedding (sandstone-grey ledges), cracks, lichen on the sunny tops and moss on the shaded, damp north foot.
// Seeded only (hash01 of the spot). Every piece sits on a trunk or stone that already has its collider.
// LOW keeps about half, LITE (and bare) none.

export const RB = Object.freeze({ trees: 14, near: 16, around: 12, bark: 'woods-rb:bark', stone: 'woods-rb:stone', mossy: 0.5, boulderDetail: 1 });
/** The trunk's rings, in the plain trunk's own unscaled height (the plain trunk runs 0 to 2). */
const H = [-0.08, 0.1, 0.35, 0.75, 1.2, 1.6, 1.95];

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
export function rockBarkLevel(q) {
  const t = /** @type {{ name?: string, rung?: number, bare?: boolean, shadows?: boolean } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return 1;
  if (t.bare === true || t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 7) return 0;
  return t.name === 'low' || t.shadows === false || (t.rung ?? 0) >= 3 ? 0.5 : 1;
}

/** @param {Uint8Array} d @param {number} i @param {number} v @param {number} r @param {number} g @param {number} b */
const put = (d, i, v, r, g, b) => { d[i] = Math.round(255 * Math.min(1, v * r)); d[i + 1] = Math.round(255 * Math.min(1, v * g)); d[i + 2] = Math.round(255 * Math.min(1, v * b)); d[i + 3] = 255; };

/** @param {Uint8Array} d @param {number} W @param {number} Ht */
function wrap(d, W, Ht) {
  const W2 = W * 2, H2 = Ht * 2, o = new Uint8Array(W2 * H2 * 4); // doubled with a soft (bilinear, wrapping) blow-up, so a crack's edge is not a hard square
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const fx = (x - 0.5) / 2, fy = (y - 0.5) / 2, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    for (let k = 0; k < 4; k++) {
      const at = (/** @type {number} */ xx, /** @type {number} */ yy) => d[(((yy + Ht) % Ht) * W + ((xx + W) % W)) * 4 + k];
      o[(y * W2 + x) * 4 + k] = Math.round((at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty);
    }
  }
  const tex = new THREE.DataTexture(o, W2, H2, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** The bark map (64 x 128, tiling): long fissures that wander, break and restart, paler plates between, a little grain. From numbers only. */
function barkTexture() {
  const W = 64, Ht = 128, d = new Uint8Array(W * Ht * 4);
  for (let y = 0; y < Ht; y++) for (let x = 0; x < W; x++) {
    const col = Math.floor(x / 8), within = x % 8, seg = Math.floor((y + hash01(col, 1, 501) * 40) / 32) % 4;
    const live = hash01(col, seg, 502) > 0.25;
    const wob = Math.round((hash01(col, Math.floor(y / 6) % 21, 503) - 0.5) * 2);
    const crack = live && Math.abs(within - 3 - wob) <= (hash01(col, seg, 504) > 0.5 ? 1 : 0);
    let v = 0.82 + 0.2 * (hash01(col, seg, 505) - 0.5) + 0.12 * (hash01(x, y, 506) - 0.5);
    if (crack) v = 0.45 + 0.1 * hash01(x, y, 507);
    else if (within === 2 || within === 4) v *= 0.82;
    put(d, (y * W + x) * 4, v, 1, 0.95, 0.88);
  }
  return wrap(d, W, Ht);
}

/** The stone map (64 x 64, tiling): bedding ledges with a dark seam under each, short cracks across them, grains. */
function stoneTexture() {
  const W = 64, Ht = 64, d = new Uint8Array(W * Ht * 4);
  for (let y = 0; y < Ht; y++) for (let x = 0; x < W; x++) {
    const band = Math.floor((y + 3) / 16), within = (y + 3) % 16;
    let v = 0.98 + 0.16 * (hash01(band, 1, 511) - 0.5) + 0.1 * (hash01(x, y, 512) - 0.5);
    if (within === 0) v *= 0.68; // the seam between two beds
    else if (within === 1) v *= 0.8;
    else if (within === 15) v *= 1.05; // the lit lip of the bed
    const cx = Math.floor(x / 11), crackAt = 3 + Math.floor(hash01(cx, band, 513) * 5);
    if (hash01(cx, band, 514) > 0.62 && x % 11 === crackAt && within > 1) v *= 0.5; // a crack that stops at the next bed
    put(d, (y * W + x) * 4, v, 1, 1, 0.97);
  }
  return wrap(d, W, Ht);
}

const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const FURROW = col(0x4e3420), RIDGE = col(0xa87850), MOSS = col(0x56772c), DAMP = col(0x2e2418), GREY = col(0xa4ad94), ORANGE = col(0xc89a3a);
const BOULDER = col(0x7f8a6c);
const STONES = [col(0x8e8c88), col(0x86847f), col(0x96938c)], STONE_MOSS = col(0x5f7d38), STONE_DARK = col(0x4a4a46), STONE_WARM = col(0xa0927a);

/** Smooth value noise in 3-D from hash01 (cell lattice, smoothstep blend). */
function noise3(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const s = (/** @type {number} */ t) => t * t * (3 - 2 * t);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(a + b * 57, c, salt);
  const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return lerp(
    lerp(lerp(h(ix, iy, iz), h(ix + 1, iy, iz), s(fx)), lerp(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), s(fx)), s(fy)),
    lerp(lerp(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), s(fx)), lerp(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), s(fx)), s(fy)),
    s(fz),
  );
}

/** The trunks that get a skin: the Great Oak first, then the oaks nearest the paths (never a birch, never one the path would touch). */
export function chosenTrunks(/** @type {{ x: number, z: number, scale: number, old?: boolean, great?: boolean }[]} */ trees, /** @type {readonly (readonly number[])[]} */ paths) {
  const gap = (/** @type {{ x: number, z: number }} */ t) => Math.min(...paths.map((s) => segDist(t.x, t.z, s[0], s[1], s[2], s[3])));
  const ok = trees
    .filter((t) => t.great || ((t.old || canopyKind(t.x, t.z) !== 'birch') && gap(t) > 2.0 + 0.45 * t.scale && gap(t) < RB.near))
    .map((t) => ({ ...t, g: t.great ? -9 : gap(t) - 2 * (t.scale - 1) }))
    .sort((a, b) => a.g - b.g);
  return ok.slice(0, RB.trees);
}

/** A growing set of vertices, colours, uvs and triangles, merged into one indexed geometry. */
class Soup {
  constructor() { this.pos = /** @type {number[]} */ ([]); this.col = /** @type {number[]} */ ([]); this.uv = /** @type {number[]} */ ([]); this.idx = /** @type {number[]} */ ([]); this.nrm = /** @type {number[]} */ ([]); }
  get n() { return this.pos.length / 3; }
  geometry(/** @type {boolean} */ keepNormals = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    if (keepNormals) g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3)); else g.computeVertexNormals();
    return g;
  }
}

/**
 * One trunk's skin, into the soup. Ridges and furrows are a cosine round the trunk whose phase wanders with height, so the
 * fissures fork and drift instead of running as ruled lines; the foot flares into rounded buttresses that sink into the grass.
 */
function trunkSkin(/** @type {Soup} */ S, /** @type {{ x: number, z: number, scale: number, old?: boolean, great?: boolean }} */ t) {
  const { x, z, scale: s } = t, around = RB.around, top = t.old ? 0.3 : 0.25;
  const lobes = 4 + Math.floor(hash01(x, z, 11) * 2), lobeAt = hash01(x, z, 12) * Math.PI * 2, base = hash01(x, z, 13) * Math.PI * 2;
  const ph = hash01(x, z, 14) * 6, c = new THREE.Color();
  const first = S.n;
  for (let r = 0; r < H.length; r++) {
    const h = H[r], hu = Math.max(h, 0);
    const rb = 0.35 - (0.35 - top) * Math.min(hu, 2) / 2;
    for (let i = 0; i <= around; i++) {
      const th = base + (i / around) * Math.PI * 2, wrapI = i % around;
      const lobe = Math.pow(Math.max(0, Math.cos(lobes * 0.5 * (th - lobeAt))), 2);
      const flare = 1 + 0.55 * lobe * Math.exp(-hu / 0.22) + 0.12 * Math.exp(-hu / 0.12);
      const wave = Math.cos(4 * th + ph + 1.6 * Math.sin(hu * 3.1 + ph) + 0.9 * Math.sin(hu * 7.3 + 2 * ph));
      const grain = hash01(wrapI, r, Math.round(x * 3 + z * 7)) - 0.5;
      const k = r === H.length - 1 ? 1.01 : r === 0 ? 1.0 : 1.09 + 0.065 * wave + 0.02 * grain;
      const R = rb * flare * k * s;
      S.pos.push(x + Math.sin(th) * R, h * s, z + Math.cos(th) * R);
      const furrow = r === 0 ? 0.3 : Math.max(0, Math.min(1, 0.5 - wave * 0.9));
      c.copy(RIDGE).lerp(FURROW, furrow * 0.7).multiplyScalar(0.9 + 0.2 * hash01(wrapI, r, 17));
      const north = Math.max(0, -Math.cos(th)), low = Math.max(0, 1 - hu / 0.8);
      c.lerp(DAMP, 0.35 * low);
      c.lerp(MOSS, Math.min(0.9, (north * north * low * 1.2 + 0.25 * north * north * Math.max(0, 1 - hu / 1.5)) * (0.7 + 0.5 * hash01(wrapI, r, 18))));
      const lich = noise3(x * 2 + Math.cos(th) * 3, hu * 3.5, z * 2 + Math.sin(th) * 3, 19);
      if (north < 0.5 && hu > 0.3 && hu < 1.6 && lich > 0.66 && furrow < 0.6) c.lerp(hash01(Math.round(lich * 40), r, 20) < 0.7 ? GREY : ORANGE, Math.min(0.7, (lich - 0.66) * 4));
      if (r === H.length - 1) c.copy(RIDGE).multiplyScalar(0.92); // the top ring is the plain trunk's own colour: it melts into the plain trunk under the crown
      S.col.push(c.r, c.g, c.b);
      S.uv.push((i / around) * 3, h * 1.6);
      const a = Math.atan2(Math.sin(th), Math.cos(th));
      S.nrm.push(Math.sin(a), 0.1, Math.cos(a));
    }
  }
  const W = around + 1;
  for (let r = 0; r < H.length - 1; r++) for (let i = 0; i < around; i++) {
    const a = first + r * W + i, b = a + 1, d = a + W, e = d + 1;
    S.idx.push(a, b, d, b, e, d);
  }
}

/** The face planes of the boulder's polyhedron (unit normals and the distance from the middle), from its own geometry. */
function planesOf(/** @type {THREE.BufferGeometry} */ g) {
  const p = g.attributes.position, out = /** @type {{ n: THREE.Vector3, d: number }[]} */ ([]);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const d = n.dot(a);
    if (!out.some((o) => o.n.dot(n) > 0.999)) out.push({ n, d });
  }
  return out;
}

/** Stone colour for a point: beds of grey and warm grey, dark in the seams, lichen on the sunny upper faces, moss low and on the shaded north. */
function stoneColour(/** @type {THREE.Color} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ ny, /** @type {number} */ nz, /** @type {number} */ rel, /** @type {number} */ salt) {
  const bed = Math.floor((y + 0.2 * x) * 3);
  c.copy(STONES[Math.floor(hash01(bed, salt, 31) * 3) % 3]).lerp(STONE_WARM, 0.35 * hash01(bed, salt, 32));
  if (salt < 10) c.lerp(BOULDER, 0.6); // the two chain boulders were always the greener, mossier stone
  c.multiplyScalar(0.9 + 0.24 * noise3(x * 2.4, y * 2.4, z * 2.4, salt));
  const seam = Math.abs(((y + 0.2 * x) * 3) % 1 - 0.5) > 0.45 ? 0.25 : 0;
  c.lerp(STONE_DARK, seam + 0.25 * Math.max(0, 0.5 - rel)); // a dark line between beds, and the foot a little darker
  const sun = Math.max(0, ny);
  const lich = noise3(x * 3.1, y * 3.1, z * 3.1, salt + 5);
  if (lich > 0.6 && sun > 0.15) c.lerp(hash01(Math.round(lich * 30), salt, 33) < 0.6 ? GREY : ORANGE, Math.min(0.75, (lich - 0.6) * 4.5));
  const north = Math.max(0, -nz), damp = Math.max(0, 1 - rel * 1.4);
  const moss = Math.min(0.9, (north * 0.9 + sun * 0.35) * (0.4 + 0.9 * damp) * (0.5 + noise3(x * 4, y * 4, z * 4, salt + 9)) * 0.9);
  c.lerp(STONE_MOSS, moss);
}

/**
 * A boulder's skin: an icosphere pushed out to the polyhedron's own faces (the old silhouette, so nothing moves), then 2-5 cm of
 * layered ledges and bumps over it. Centre (cx, cy, cz), local coordinates of the old boulder.
 */
function boulderSkin(/** @type {Soup} */ S, /** @type {THREE.BufferGeometry} */ old, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ detail, /** @type {number} */ salt) {
  const planes = planesOf(old), ico = new THREE.IcosahedronGeometry(1, detail), p = ico.attributes.position, c = new THREE.Color(), v = new THREE.Vector3();
  const topY = Math.max(...planes.map((q) => q.d)), seen = new Map();
  const keyOf = (/** @type {number} */ i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  const remap = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = keyOf(i);
    if (seen.has(k)) { remap.set(i, seen.get(k)); continue; }
    v.fromBufferAttribute(p, i).normalize();
    let m = 0; for (const q of planes) m = Math.max(m, q.n.dot(v));
    const R = planes[0].d / m, local = R * v.y;
    const bump = 0.018 + 0.03 * noise3(v.x * 3 + salt, v.y * 3, v.z * 3, salt) + 0.02 * (Math.abs(((cy + local) * 3) % 1 - 0.5) < 0.25 ? 1 : 0); // ledges every 33 cm
    const rr = R + bump * (v.y < -0.4 ? 0.3 : 1);
    const px = v.x * rr, py = v.y * rr, pz = v.z * rr;
    const id = S.n;
    S.pos.push(cx + px, cy + py, cz + pz);
    const ny = v.y * 0.7 + 0.3, nz = v.z;
    stoneColour(c, px, cy + py, pz, v.x, ny, nz, Math.max(0, Math.min(1, (py + topY) / (2 * topY))), salt);
    S.col.push(c.r, c.g, c.b);
    S.uv.push((px + pz * 0.6) * 1.2 + salt, (cy + py) * 0.9);
    seen.set(k, id); remap.set(i, id);
  }
  for (let i = 0; i < p.count; i++) S.idx.push(remap.get(i)); // the icosphere is non-indexed: its corners, three to a face
}

/** The Lookout Rock's skin: its own faces pushed out 2-5 cm along the smoothed normals (the flat top left alone), recoloured in beds. */
function lookoutSkin(/** @type {Soup} */ S, /** @type {THREE.Mesh} */ rock) {
  const g = rock.geometry, p = g.attributes.position, nr = g.attributes.normal, cx = rock.position.x, cz = rock.position.z, c = new THREE.Color();
  const avg = new Map(), keyOf = (/** @type {number} */ i) => `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`;
  for (let i = 0; i < p.count; i++) {
    const k = keyOf(i), a = avg.get(k) ?? new THREE.Vector3();
    a.add(new THREE.Vector3(nr.getX(i), nr.getY(i), nr.getZ(i))); avg.set(k, a);
  }
  for (const a of avg.values()) a.normalize();
  const top = rock.geometry.boundingBox?.max.y ?? 1.9, b0 = S.n;
  for (let i = 0; i < p.count; i++) {
    const n = avg.get(keyOf(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const flat = y > top - 0.12 && n.y > 0.5; // the standing top stays where it is
    const bump = flat ? 0.004 : 0.02 + 0.045 * noise3(x * 2.2, y * 2.2, z * 2.2, 41) + 0.02 * (Math.abs(((y + 0.2 * x) * 3) % 1 - 0.5) < 0.25 ? 1 : 0);
    S.pos.push(cx + x + n.x * bump, y + n.y * bump - (flat ? 0 : 0.01), cz + z + n.z * bump);
    stoneColour(c, x, y, z, n.x, n.y, n.z, Math.min(1, y / top), 41);
    S.col.push(c.r, c.g, c.b);
    S.uv.push((x + z * 0.6) * 1.2, y * 0.9);
    S.idx.push(b0 + i);
  }
}

/** @param {THREE.BufferGeometry} g @param {THREE.Material} m @param {string} name */
function mesh(g, m, name) {
  const o = new THREE.Mesh(g, m);
  o.name = name; o.castShadow = false; o.receiveShadow = true; o.userData.noCast = true;
  return o;
}

/**
 * Adds the bark and stone skins to the scene (after the trees, boulders and the lookout rock are in it).
 * @param {THREE.Scene} scene
 * @param {{ trees: { x: number, z: number, scale: number, old?: boolean, great?: boolean }[], paths: readonly (readonly number[])[], quality?: unknown }} o
 */
export function addRockBark(scene, { trees, paths, quality }) {
  const level = rockBarkLevel(quality);
  if (level <= 0) return [];
  return withLocalUuids('woods-rock-bark-uuids', () => {
    const made = /** @type {THREE.Mesh[]} */ ([]);
    const B = new Soup();
    chosenTrunks(trees, paths).forEach((t, i) => { if (level >= 1 || i % 2 === 0) trunkSkin(B, t); });
    if (B.n) {
      const bm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.98, metalness: 0, vertexColors: true, map: barkTexture() });
      made.push(mesh(B.geometry(true), bm, RB.bark));
    }
    const S = new Soup();
    const detail = level >= 1 ? RB.boulderDetail : 1;
    const boulder = new THREE.DodecahedronGeometry(0.5, 0);
    for (const o of scene.children ?? []) {
      if (o.name === 'lookoutRock') lookoutSkin(S, /** @type {THREE.Mesh} */ (o));
    }
    const rocks = (scene.children ?? []).filter((o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.DodecahedronGeometry && Math.abs(o.position.y - 0.3) < 1e-6);
    rocks.forEach((o, i) => boulderSkin(S, boulder, o.position.x, o.position.y, o.position.z, detail, 3 + i));
    boulder.dispose();
    if (S.n) {
      const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, vertexColors: true, map: stoneTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      made.push(mesh(S.geometry(), sm, RB.stone));
    }
    for (const m of made) scene.add(m);
    return made;
  });
}
