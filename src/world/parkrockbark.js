import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';

// City Park beauty pass: rock and bark. The TEXTURE of what stands there, painted into the surfaces the park already draws (no new mesh, no
// collider, no light, nothing moves, so reduced motion is the same still frame):
//   * the big trees' trunks (not the birches, which already carry their marks) trade the smooth tapered tube for a furrowed one: bark ridges and
//     furrows that wind a little, a root flare at the foot, a damp dark foot, moss on the shaded (south-east) side and a few lichen crusts;
//   * the four seat-wall stones (the Sure Claws trial's steps) trade the bare box for courses of dressed stone: uneven blocks in a running bond,
//     a shadowed joint under each, warm and cool beds, chipped corners, moss at the foot and lichen. Their tops stay flat and exactly where they
//     were (the perches), and each stone's footprint is the same square (to the centimetre);
//   * the fountain's basin and spire keep their lathes and gain a stone's colouring: mottle, rain streaks under the lips, a green waterline and
//     damp foot, lichen on the rim (vertex colours only: no triangle).
// Seeded only (hash01), drawn in withLocalUuids: the same stones every walk and no Math.random draw moves. Tiers: LOW keeps about half of the
// new shape (fewer sides and courses), LITE (bare) changes nothing at all.

export const RB = Object.freeze({ trunkRings: 6, trunkSides: 12, trianglesMax: 2500, sink: 0.05 });
/** The seat wall's four stones, [x, z]: their platforms in park.js (the perches stay exactly there). */
export const WALL_STONES = Object.freeze([[4.7, 25], [6.4, 26], [6.5, 27.9], [9.65, 27.9]]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise in 0..1 over hash01's lattice. */
function noise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(ix + a, iz + c, (iy + b) * 7 + 3);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 0, 1), h(1, 0, 1), fx), fz), l(l(h(0, 1, 0), h(1, 1, 0), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fz), fy);
}

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier || typeof tier !== 'object') return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

const MOSS = new THREE.Color(0x587a3a), LICHEN = new THREE.Color(0xb8bc9a), LICHEN_GREY = new THREE.Color(0xaeb39a), ALGAE = new THREE.Color(0x4d6a34);
const SHADE = Object.freeze({ x: 0.83, z: 0.55 }); // away from the sun (the sun stands in the north-west, render/rig.js SUN_POSITION): these faces stay damp
const _c = new THREE.Color();
const mixTo = (/** @type {THREE.Color} */ c, /** @type {THREE.Color} */ to, /** @type {number} */ k) => { if (k > 0) c.lerp(to, clamp01(k)); };

// ---- the trunks ---------------------------------------------------------------------------------------------------------------------------------------
/** A furrowed trunk in the old one's own frame (a 2-unit tube centred at y 0, foot -1): same radii, so the collider and the fork math are untouched. */
export function trunkGeometry(/** @type {number} */ rTop, /** @type {number} */ rBottom, /** @type {number} */ barkHex, /** @type {number} */ seed, /** @type {number} */ level) {
  const sides = level >= 1 ? RB.trunkSides : 8;
  const ys = level >= 1 ? [-1.04, -0.8, -0.5, -0.1, 0.45, 1] : [-1.04, -0.55, 0.1, 1];
  const base = new THREE.Color(barkHex);
  const lobe0 = hash01(seed, 1, 5) * Math.PI * 2;
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  ys.forEach((y, j) => {
    const h = Math.max(0, y + 1); // height above the ground
    for (let i = 0; i < sides; i++) {
      const th = (i / sides) * Math.PI * 2 + 0.14 * h + (hash01(i, j, seed) - 0.5) * 0.12; // the ridges wind a little going up
      const ridge = i % 2 === 0;
      const drift = 0.6 + 0.4 * hash01(i, Math.floor(h * 1.3), seed + 2);
      const lobe = Math.max(0, Math.cos(3 * (th - lobe0))) ** 2; // three root buttresses
      const taper = rBottom + (rTop - rBottom) * clamp01((y + 1) / 2);
      const r = taper * (1 + (ridge ? 0.11 : -0.11) * drift + 0.03 * (hash01(i, j, seed + 3) - 0.5) + 0.12 * lobe * Math.exp(-h / 0.3) + 0.03 * Math.exp(-h / 0.2));
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      // colour: ridges pale, furrows dark; a damp dark foot; moss on the shade side, lichen crusts higher up; a little darker under the crown
      _c.copy(base).multiplyScalar((ridge ? 1.22 : 0.58) * (0.92 + 0.16 * hash01(i, j, seed + 4)) * (0.78 + 0.22 * clamp01(h / 0.5)) * (1 - 0.25 * clamp01((h - 1.5) / 0.5)));
      const facing = Math.cos(th) * SHADE.x + Math.sin(th) * SHADE.z, n = noise(th * 2.2 + seed, h * 2.5, seed);
      mixTo(_c, MOSS, clamp01((facing + 0.1) / 0.8) * clamp01(1 - h / (0.45 + 0.5 * n)) * (0.3 + 0.3 * n) * (ridge ? 0.8 : 1));
      mixTo(_c, LICHEN_GREY, clamp01((noise(th * 1.7 + 3, h * 2.1, seed + 9) - 0.72) / 0.14) * (ridge ? 0.16 : 0.06) * clamp01((h - 0.4) / 0.4));
      col.push(_c.r / base.r, _c.g / base.g, _c.b / base.b); // the colour is the material's own, times this: the render is the baked colour
    }
    if (j > 0) {
      const a = (j - 1) * sides, b = j * sides;
      for (let i = 0; i < sides; i++) { const i1 = (i + 1) % sides; idx.push(a + i, b + i, a + i1, a + i1, b + i, b + i1); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed(); // faceted, like the crowns above it: every ridge and furrow catches its own light
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}

// ---- the seat-wall stones ---------------------------------------------------------------------------------------------------------------------------------
/**
 * A dressed-stone pillar in the box's own frame (centred, footprint size x size, top at +h/2 exactly and flat): courses of uneven blocks,
 * the vertical joints staggered, every ring shared by the course below and above so nothing can open between them.
 */
export function stoneGeometry(/** @type {number} */ size, /** @type {number} */ h, /** @type {number} */ hex, /** @type {number} */ seed, /** @type {number} */ level) {
  const s = size / 2, base = new THREE.Color(hex);
  const nCourses = Math.max(2, Math.round(h / (level >= 1 ? 0.3 : 0.58)));
  const w = Array.from({ length: nCourses }, (_, c) => 0.75 + 0.5 * hash01(c, seed, 11));
  const wSum = w.reduce((a, b) => a + b, 0), y0 = -h / 2 - RB.sink, span = h + RB.sink;
  const ys = [y0];
  w.forEach((v) => ys.push(ys[ys.length - 1] + (v / wSum) * span));
  ys[nCourses] = h / 2;
  const cutsOf = (/** @type {number} */ c) => { // the u positions (0..4 round the footprint, a corner at each whole number) where a joint stands in course c
    const out = [0, 1, 2, 3, 4];
    for (let f = 0; f < 4; f++) {
      const nb = level >= 1 ? 2 + ((c + f + seed) % 2) : 2;
      for (let k = 1; k < nb; k++) out.push(f + k / nb + (hash01(c, f * 5 + k, seed + 12) - 0.5) * 0.3 / nb);
    }
    return out.sort((a, b) => a - b);
  };
  const courseCuts = Array.from({ length: nCourses }, (_, c) => cutsOf(c));
  const corners = [[-s, -s], [s, -s], [s, s], [-s, s], [-s, -s]], normals = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const ring = (/** @type {number} */ j) => {
    const us = new Set([...(j > 0 ? courseCuts[j - 1] : []), ...(j < nCourses ? courseCuts[j] : [])].map((u) => Math.round(u * 1e4) / 1e4));
    return [...us].sort((a, b) => a - b);
  };
  /** @param {number} j @param {number} u */
  const point = (j, u) => {
    const f = Math.min(3, Math.floor(u + 1e-6)), t = u - f, [ax, az] = corners[f], [bx, bz] = corners[f + 1], [nx, nz] = normals[f];
    let x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const key = Math.round(u * 1e3) % 4000, top = j === nCourses;
    let off = (hash01(key, j, seed + 13) - 0.5) * 0.03; // the face is never dead flat
    if (j === 0) off += 0.012;
    if (top) off = -Math.abs(off) * 0.8;
    if (Math.abs(u - Math.round(u)) < 1e-6) { // a corner: chipped back along its diagonal
      const chip = (0.006 + 0.034 * hash01(key, j, seed + 14) * hash01(j, key, seed + 15)) * (top ? 1.4 : 1);
      const sx = Math.sign(x), sz = Math.sign(z);
      x -= sx * chip; z -= sz * chip; off = 0;
    }
    return [x + nx * off, z + nz * off, f];
  };
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const rings = Array.from({ length: nCourses + 1 }, (_, j) => ring(j).map((u) => ({ u, p: point(j, u) })));
  const tri = (/** @type {number[][]} */ v, /** @type {THREE.Color[]} */ c, /** @type {boolean} */ up) => { // an outward (or upward) facing triangle, wound by its own normal
    const [a, b, d] = v, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const out = up ? ny > 0 : nx * (a[0] + b[0] + d[0]) + nz * (a[2] + b[2] + d[2]) > 0;
    const o = out ? [0, 1, 2] : [0, 2, 1];
    for (const k of o) { pos.push(v[k][0], v[k][1], v[k][2]); col.push(c[k].r / base.r, c[k].g / base.g, c[k].b / base.b); }
  };
  const tone = (/** @type {number} */ c, /** @type {number} */ b, /** @type {number} */ face, /** @type {number} */ yy, /** @type {number} */ v) => { // one vertex's colour: bed, joint shade, damp and moss at the foot, lichen
    const bed = hash01(c, seed, 21), above = yy + h / 2;
    _c.copy(base);
    mixTo(_c, new THREE.Color(bed < 0.5 ? 0xa8967c : 0x8d98a0), 0.1 + 0.14 * hash01(c, seed, 22)); // warm and cool beds
    _c.multiplyScalar((0.94 + 0.14 * hash01(b, c, seed + 23)) * 1.03 * (v === 0 ? 0.7 : 1.1));
    const shade = clamp01((normals[face][0] * SHADE.x + normals[face][1] * SHADE.z + 0.35) / 1.3), foot = clamp01(1 - above / 0.9);
    _c.multiplyScalar(1 - 0.22 * foot * (0.6 + 0.4 * noise(b, above * 2, seed)));
    mixTo(_c, MOSS, (shade * 0.7 + 0.15) * foot * (0.5 + 0.5 * noise(b * 0.7 + 4, above * 3, seed + 1)) * 0.75);
    if (hash01(b, c, seed + 24) < 0.14) mixTo(_c, LICHEN, v === 1 ? 0.4 : 0.15);
    else if (hash01(b, c, seed + 25) < 0.22 && v === 1) _c.multiplyScalar(0.84); // rain stain under the lip of the course above
    return _c.clone();
  };
  for (let c = 0; c < nCourses; c++) {
    const cuts = courseCuts[c], lo = rings[c], hi = rings[c + 1];
    for (let bk = 0; bk < cuts.length - 1; bk++) {
      const ua = cuts[bk], ub = cuts[bk + 1], face = Math.min(3, Math.floor((ua + ub) / 2));
      const inside = (/** @type {{ u: number }} */ r) => r.u >= Math.round(ua * 1e4) / 1e4 - 1e-6 && r.u <= Math.round(ub * 1e4) / 1e4 + 1e-6;
      const B = lo.filter(inside), T = hi.filter(inside);
      const vert = (/** @type {{ u: number, p: number[] }} */ r, /** @type {number} */ y, /** @type {number} */ v) => ({ xyz: [r.p[0], y, r.p[1]], c: tone(c, bk, face, y, v) });
      let i = 0, j = 0;
      while (i < B.length - 1 || j < T.length - 1) {
        const advB = j >= T.length - 1 || (i < B.length - 1 && B[i + 1].u <= T[j + 1].u);
        const p0 = vert(B[i], ys[c], 0), q0 = vert(T[j], ys[c + 1], 1);
        const nxt = advB ? vert(B[i + 1], ys[c], 0) : vert(T[j + 1], ys[c + 1], 1);
        tri([p0.xyz, q0.xyz, nxt.xyz], [p0.c, q0.c, nxt.c], false);
        if (advB) i++; else j++;
      }
    }
  }
  const topRing = rings[nCourses].filter((r) => r.u < 4 - 1e-6);
  const mid = _c.clone().copy(base).multiplyScalar(1.05);
  for (let k = 0; k < topRing.length; k++) { // the flat top: a fan to the middle, lichen and dark stain in patches
    const a = topRing[k], b = topRing[(k + 1) % topRing.length];
    const edge = (/** @type {{ u: number, p: number[] }} */ r) => { const e = mid.clone().multiplyScalar(0.96 + 0.1 * hash01(Math.round(r.u * 100), seed, 31)); mixTo(e, LICHEN, clamp01((noise(r.p[0] * 3 + seed, 1, r.p[1] * 3) - 0.62) / 0.2) * 0.5); mixTo(e, MOSS, clamp01(0.7 - (h / 2) / 0.9) * 0.3); return e; };
    tri([[a.p[0], h / 2, a.p[1]], [b.p[0], h / 2, b.p[1]], [0, h / 2, 0]], [edge(a), edge(b), mid], true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ---- the fountain ------------------------------------------------------------------------------------------------------------------------------------------
/** Paints a lathe's vertex colours (the geometry stays: same triangles). `wet` is the water line's height in the fountain's frame. */
export function paintFountain(/** @type {THREE.Mesh} */ mesh, /** @type {number} */ hex, /** @type {number} */ seed) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, base = new THREE.Color(hex), wet = 0.62;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), th = Math.atan2(z, x), r = Math.hypot(x, z), side = Math.abs(nor.getY(i)) < 0.6, up = nor.getY(i) > 0.6;
    const n1 = noise(th * 2.4 + seed, y * 3, seed), n2 = noise(th * 7 + 9, y * 5, seed + 3);
    _c.copy(base).multiplyScalar(0.8 + 0.4 * n1 + 0.14 * (n2 - 0.5));
    const facing = Math.cos(th) * SHADE.x + Math.sin(th) * SHADE.z; // which way this part of the bowl looks
    const damp = clamp01((wet - y + 0.1) / 0.45);
    const inner = side && nor.getX(i) * x + nor.getZ(i) * z < 0; // the bowl's inside wall, down into the water
    if (y < 0.5 || inner) { _c.multiplyScalar(1 - 0.24 * damp); mixTo(_c, ALGAE, damp * (inner ? 0.75 : 0.6) * (0.55 + 0.45 * n2)); } // a green waterline
    else if (r > 0.5) mixTo(_c, MOSS, clamp01(facing * 0.5 + 0.15) * clamp01((0.34 - y) / 0.2) * (0.3 + 0.4 * n1) * (y < 0.3 ? 1 : 0)); // moss at the plinth, shaded side
    if (side && !inner) { const streak = clamp01((noise(th * 9 + seed, 0.3, 4) - 0.48) / 0.25); _c.multiplyScalar(1 - 0.4 * streak * clamp01((y - 0.3) / 0.3 + 0.2)); } // rain runs down from the lip
    if (up) { mixTo(_c, LICHEN, clamp01((noise(th * 3.2 + 2, y * 4, r * 2) - 0.64) / 0.16) * 0.5); _c.multiplyScalar(1.03); } // lichen crusts on the lip's top
    col[i * 3] = _c.r / base.r; col[i * 3 + 1] = _c.g / base.g; col[i * 3 + 2] = _c.b / base.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
  m.vertexColors = true; m.needsUpdate = true;
}

// ---- placing it -----------------------------------------------------------------------------------------------------------------------------------------------
const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
/** Swaps a mesh's geometry for a vertex-coloured one and its material to white (the colours carry the hex). Returns the triangles gained. */
function swap(/** @type {THREE.Mesh} */ mesh, /** @type {THREE.BufferGeometry} */ g) {
  const was = tris(mesh.geometry);
  mesh.geometry.dispose();
  mesh.geometry = g;
  const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
  m.vertexColors = true; m.needsUpdate = true;
  return tris(g) - was;
}

/**
 * Called once from park.js's build(), after the trees, the seat wall and the fountain stand. `tier` is the walk's quality record (undefined in a bare
 * build: the high look); LITE returns at once with nothing changed. Returns the triangles it added (the tests read it).
 */
export function addParkRockBark(/** @type {THREE.Scene} */ scene, /** @type {{ name?: string, bare?: boolean, rung?: number, shadows?: boolean } | string | undefined} */ tier) {
  const level = tierLevel(typeof tier === 'object' ? tier : undefined);
  if (level <= 0) return 0;
  let added = 0;
  withLocalUuids('park-rock-and-bark', () => {
    for (const o of scene.children ?? []) {
      const trunk = /** @type {THREE.Mesh | undefined} */ (o.userData?.canopyKind && o.userData.canopyKind !== 'birch' ? o.children[0] : undefined);
      const prm = /** @type {{ radiusTop?: number, radiusBottom?: number } | undefined} */ (/** @type {THREE.CylinderGeometry | undefined} */ (trunk?.geometry)?.parameters);
      if (trunk && prm?.radiusTop !== undefined && prm.radiusBottom !== undefined) {
        const hex = /** @type {THREE.MeshStandardMaterial} */ (trunk.material).color.getHex();
        added += swap(trunk, trunkGeometry(prm.radiusTop, prm.radiusBottom, hex, Math.round(o.position.x * 3 + o.position.z * 7) + 1, level));
        const limb = /** @type {THREE.Mesh | undefined} */ (o.getObjectByName('oakLimb')); // the golden mouse's limb takes the trunk's layout so the two still merge into one draw
        if (limb) {
          const g = limb.geometry.toNonIndexed(), n = g.attributes.position.count;
          g.deleteAttribute('uv');
          g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => 0.92 + 0.16 * hash01(Math.floor(i / 9), 3, 41)), 3));
          limb.geometry.dispose(); limb.geometry = g;
          /** @type {THREE.MeshStandardMaterial} */ (limb.material).vertexColors = true;
          /** @type {THREE.MeshStandardMaterial} */ (limb.material).needsUpdate = true;
        }
      }
      if (o.isMesh && WALL_STONES.some(([x, z]) => Math.abs(o.position.x - x) < 1e-6 && Math.abs(o.position.z - z) < 1e-6)) {
        const mesh = /** @type {THREE.Mesh} */ (o), bb = new THREE.Box3().setFromObject(mesh), size = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
        const hex = /** @type {THREE.MeshStandardMaterial} */ (mesh.material).color.getHex();
        added += swap(mesh, stoneGeometry(size, h, hex, Math.round(o.position.x * 5 + o.position.z * 3), level));
      }
      if (/** @type {THREE.Group} */ (o).isGroup && o.getObjectByName('fountainBasin')) {
        for (const [name, seed] of /** @type {const} */ ([['fountainBasin', 3], ['fountainSpire', 8]])) {
          const m = /** @type {THREE.Mesh} */ (o.getObjectByName(name));
          paintFountain(m, /** @type {THREE.MeshStandardMaterial} */ (m.material).color.getHex(), seed);
        }
      }
    }
  });
  if (scene.userData) scene.userData.rockBarkTris = added; // a tier's share, for the tests that compare tiers
  return added;
}
