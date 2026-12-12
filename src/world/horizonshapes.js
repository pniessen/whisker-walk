// The hand-built low-poly solids of the ground's edge (see horizonedge.js): mounds, cones, crowns, walls, the beach hut.
import * as THREE from 'three';

// A geometry's vertex colours from fn(vertexIndex, x, y, z) -> THREE.Color.
export function paintGeo(/** @type {THREE.BufferGeometry} */ g, /** @type {(v: number, x: number, y: number, z: number) => THREE.Color} */ fn) {
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let v = 0; v < p.count; v++) {
    const col = fn(v, p.getX(v), p.getY(v), p.getZ(v));
    c[v * 3] = col.r;
    c[v * 3 + 1] = col.g;
    c[v * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// A hex nudged in lightness by f (1 = as is), as a linear THREE.Color.
export function shade(/** @type {THREE.ColorRepresentation} */ hex, /** @type {number} */ f) {
  return new THREE.Color(hex).multiplyScalar(f);
}

// The edge mesh merges non-indexed position + colour only (normals are
// computed once on the merged geometry; flat shading needs no uv).
export function edgePart(/** @type {THREE.BufferGeometry} */ g) {
  let out = g;
  if (g.index) {
    out = g.toNonIndexed();
    g.dispose();
  }
  out.deleteAttribute('normal');
  out.deleteAttribute('uv');
  out.clearGroups();
  return out;
}

// A list of triangles [[a, b, c], ...] (points [x, y, z]) as a non-indexed
// geometry, coloured per face by faceColor(faceIndex). Each face is wound to
// face away from `centre`, so a hand-built convex clump never shows a back
// face whichever order its corners were listed in.
export function facetGeo(/** @type {number[][][]} */ tris, /** @type {import('../types/builder.js').FaceColor} */ faceColor, /** @type {number[]} */ centre) {
  const pos = new Float32Array(tris.length * 9);
  const col = new Float32Array(tris.length * 9);
  tris.forEach(([a, b, c], f) => {
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
    const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const ox = (a[0] + b[0] + c[0]) / 3 - centre[0];
    const oy = (a[1] + b[1] + c[1]) / 3 - centre[1];
    const oz = (a[2] + b[2] + c[2]) / 3 - centre[2];
    const [p, q, r] = nx * ox + ny * oy + nz * oz < 0 ? [a, c, b] : [a, b, c];
    pos.set([...p, ...q, ...r], f * 9);
    const k = faceColor(f);
    for (let i = 0; i < 3; i++) col.set([k.r, k.g, k.b], f * 9 + i * 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// A ring of n points at height y, radius r, starting at angle a0, each radius
// nudged by `wob` (a hash per point, so the outline is not a regular polygon).
function ringPts(/** @type {number} */ n, /** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ a0, /** @type {(i: number) => number} */ wob = () => 1) {
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * Math.PI * 2;
    const rr = r * wob(i);
    return [Math.cos(a) * rr, y, Math.sin(a) * rr];
  });
}

// A low mound (scrub, gorse): a hexagon at the ground narrowing to a lifted
// triangle on top — 9 side faces and a top, 10 triangles (an icosahedron
// dome was 15). Its base is at local y 0, which place() sinks into the band.
// h(i) is the piece's own hash.
export function mound(/** @type {number} */ r, /** @type {number} */ ht, /** @type {import('../types/builder.js').FaceColor} */ faceColor, /** @type {import('../types/builder.js').Hasher} */ h) {
  const base = ringPts(6, r, 0, h(0) * Math.PI, (/** @type {number} */ i) => 0.85 + 0.3 * h(1 + i));
  // polish-shrubs: the top ring narrower (0.6r -> 0.5r) and lower, under a
  // lifted crown point (below), so the outline is a dome, not a cut prism
  const top = ringPts(3, 0.5 * r, 0, h(0) * Math.PI + 0.3, () => 1)
    .map((p, j) => [p[0] + (h(7) - 0.5) * 0.2 * r, ht * (0.66 + 0.16 * h(8 + j)), p[2] + (h(11) - 0.5) * 0.2 * r]);
  const tris = [];
  for (let j = 0; j < 3; j++) {
    const b0 = base[2 * j];
    const b1 = base[2 * j + 1];
    const b2 = base[(2 * j + 2) % 6];
    tris.push([b0, b1, top[j]], [b1, b2, top[(j + 1) % 3]], [b1, top[(j + 1) % 3], top[j]]);
  }
  // polish-shrubs: the flat top triangle becomes three round a crown point
  // at the mound's full height, so its top domes instead of reading as a cut
  // prism (+2 triangles a mound).
  const cy = ht * (0.97 + 0.06 * h(12));
  const c = [(top[0][0] + top[1][0] + top[2][0]) / 3, cy, (top[0][2] + top[1][2] + top[2][2]) / 3];
  tris.push([top[0], top[1], c], [top[1], top[2], c], [top[2], top[0], c]);
  return facetGeo(tris, faceColor, [0, ht * 0.3, 0]);
}

// An open cone (a sapling, a pine's tier): n side faces, its
// apex leaning by (lx, lz). Base ring at local y `y0`.
export function cone(/** @type {number} */ r, /** @type {number} */ ht, /** @type {number} */ n, /** @type {import('../types/builder.js').FaceColor} */ faceColor, /** @type {{ y0?: number, lx?: number, lz?: number, a0?: number }} */ { y0 = 0, lx = 0, lz = 0, a0 = 0 } = {}) {
  const base = ringPts(n, r, y0, a0);
  const apex = [lx, y0 + ht, lz];
  const tris = base.map((p, i) => [p, base[(i + 1) % n], apex]);
  return facetGeo(tris, faceColor, [0, y0 + ht * 0.25, 0]);
}

// A closed tree crown centred on local (0, cy, 0): a pentagon bottom point,
// two staggered pentagon rings and a top point — 20 triangles (the round-1
// crown was two icosahedra, 35).
export function crown(/** @type {number} */ r, /** @type {number} */ ry, /** @type {number} */ cy, /** @type {import('../types/builder.js').FaceColor} */ faceColor, /** @type {import('../types/builder.js').Hasher} */ h) {
  const lo = ringPts(5, 0.85 * r, cy - 0.3 * ry, h(0) * 2, (/** @type {number} */ i) => 0.9 + 0.2 * h(1 + i));
  const hi = ringPts(5, 0.9 * r, cy + 0.25 * ry, h(0) * 2 + Math.PI / 5, (/** @type {number} */ i) => 0.9 + 0.2 * h(6 + i));
  const bottom = [0, cy - 0.85 * ry, 0];
  const topP = [(h(11) - 0.5) * 0.3 * r, cy + ry, (h(12) - 0.5) * 0.3 * r];
  const tris = [];
  for (let i = 0; i < 5; i++) {
    const i1 = (i + 1) % 5;
    tris.push([lo[i], lo[i1], bottom], [lo[i], lo[i1], hi[i]], [lo[i1], hi[i1], hi[i]], [hi[i], hi[i1], topP]);
  }
  return facetGeo(tris, faceColor, [0, cy, 0]);
}

// A trunk: an open three-sided prism from below the ground to `top`.
export function trunk(/** @type {number} */ r, /** @type {number} */ top, /** @type {THREE.Color} */ col) {
  const lo = ringPts(3, r, -0.3, 0.4);
  const hi = ringPts(3, r * 0.7, top, 0.4);
  const tris = [];
  for (let i = 0; i < 3; i++) {
    const i1 = (i + 1) % 3;
    tris.push([lo[i], lo[i1], hi[i]], [lo[i1], hi[i1], hi[i]]);
  }
  return facetGeo(tris, () => col, [0, top / 2, 0]);
}

// One dry-stone block along local x, length L, depth d0 at the foot battered
// to d1 at the top: each end its own height (hMid +- 0.1) and each top
// corner nudged +- 0.04 more (hashes), so a run of blocks has a ragged,
// stepped top; a course line across each face
// (at a hashed height, sloping a little) splits it into two courses in two
// greys, with paler capstones on top. 14 triangles: two courses a side, the
// top, the two ends (no bottom).
export function wallBlock(/** @type {number} */ L, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {number} */ hMid, /** @type {number} */ greyLo, /** @type {number} */ greyHi, /** @type {THREE.ColorRepresentation} */ cap, /** @type {import('../types/builder.js').Hasher} */ h) {
  const corner = (/** @type {number} */ e, /** @type {number} */ q) => {
    const i = (e > 0 ? 2 : 0) + (q > 0 ? 1 : 0);
    const b = [e * L / 2, 0, q * d0 / 2];
    const t = [e * L / 2, hMid + (h(e > 0 ? 18 : 19) - 0.5) * 0.2 + (h(i) - 0.5) * 0.08, q * d1 / 2 + (h(4 + i) - 0.5) * 0.06];
    const s = 0.4 + 0.2 * h(e > 0 ? 8 : 9);
    const m = [b[0] + (t[0] - b[0]) * s, b[1] + (t[1] - b[1]) * s, b[2] + (t[2] - b[2]) * s];
    return { b, t, m };
  };
  const c = { '-1-1': corner(-1, -1), '-11': corner(-1, 1), '1-1': corner(1, -1), '11': corner(1, 1) };
  const C = (/** @type {number} */ e, /** @type {number} */ q) => c[/** @type {'-1-1' | '-11' | '1-1' | '11'} */ (`${e}${q}`)];
  const tris = /** @type {number[][][]} */ ([]);
  const tone = /** @type {number[]} */ ([]);
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ cc, /** @type {number[]} */ d, /** @type {number} */ t) => {
    tris.push([a, b, cc], [a, cc, d]);
    tone.push(t, t);
  };
  for (const q of [-1, 1]) {
    quad(C(-1, q).b, C(1, q).b, C(1, q).m, C(-1, q).m, 0);
    quad(C(-1, q).m, C(1, q).m, C(1, q).t, C(-1, q).t, 1);
  }
  quad(C(-1, -1).t, C(1, -1).t, C(1, 1).t, C(-1, 1).t, 2);
  for (const e of [-1, 1]) quad(C(e, -1).b, C(e, 1).b, C(e, 1).t, C(e, -1).t, 0);
  const greys = [greyLo, greyHi, cap];
  return facetGeo(tris, (/** @type {number} */ f) => shade(greys[tone[f]], 0.9 + 0.16 * h(12 + (f % 6))), [0, hMid / 2, 0]);
}

// A square beam of width w from point a to point b (local [x, y, z]), its
// four sides and a cap at b (the foot end is sunk or out of sight): 10
// triangles in one colour, wound out from its own middle.
export function beam(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ w, /** @type {THREE.Color} */ col, /** @type {{ capA?: boolean }} */ { capA = false } = {}) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const up = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(w / 2);
  const v = new THREE.Vector3().crossVectors(d, u).normalize().multiplyScalar(w / 2);
  const ring = (/** @type {number[]} */ p) => [[1, 1], [-1, 1], [-1, -1], [1, -1]]
    .map(([i, j]) => [p[0] + u.x * i + v.x * j, p[1] + u.y * i + v.y * j, p[2] + u.z * i + v.z * j]);
  const A = ring(a);
  const B = ring(b);
  const tris = [];
  for (let i = 0; i < 4; i++) {
    const i1 = (i + 1) % 4;
    tris.push([A[i], A[i1], B[i1]], [A[i], B[i1], B[i]]);
  }
  tris.push([B[0], B[1], B[2]], [B[0], B[2], B[3]]);
  if (capA) tris.push([A[0], A[1], A[2]], [A[0], A[2], A[3]]);
  return facetGeo(tris, () => col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
}

// A closed box (12 triangles) centred on c with sizes s, coloured per face by
// faceColor(f).
export function slab(/** @type {number[]} */ c, /** @type {number[]} */ s, /** @type {import('../types/builder.js').FaceColor} */ faceColor) {
  const P = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ k) => [c[0] + i * s[0] / 2, c[1] + j * s[1] / 2, c[2] + k * s[2] / 2];
  const tris = /** @type {number[][][]} */ ([]);
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b2, /** @type {number[]} */ c2, /** @type {number[]} */ d) => tris.push([a, b2, c2], [a, c2, d]);
  for (const e of [-1, 1]) {
    quad(P(e, -1, -1), P(e, 1, -1), P(e, 1, 1), P(e, -1, 1));
    quad(P(-1, e, -1), P(1, e, -1), P(1, e, 1), P(-1, e, 1));
    quad(P(-1, -1, e), P(1, -1, e), P(1, 1, e), P(-1, 1, e));
  }
  return facetGeo(tris, faceColor, c);
}

// A beach hut (the Seaside's dune edge), front door facing local +z: walls
// in vertical stripes of its pastel and white, a pastel door, white gables
// and a pitched roof in the deeper pastel, a timber step at the door.
// 2.2m wide, 1.9m deep, 2.6m to the ridge. ~58 triangles, as two parts.
export function beachHut(/** @type {[number, number]} */ [pastel, deep], /** @type {THREE.ColorRepresentation} */ trim, /** @type {import('../types/builder.js').Hasher} */ h) {
  const W = 2.2;
  const D = 1.9;
  const Hw = 1.85;
  const ridge = 2.58;
  const o = 0.14;
  const tris = [];
  const cols = /** @type {THREE.Color[]} */ ([]);
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b2, /** @type {number[]} */ c2, /** @type {number[]} */ d, /** @type {THREE.Color} */ col) => {
    tris.push([a, b2, c2], [a, c2, d]);
    cols.push(col, col);
  };
  const tone = (/** @type {THREE.ColorRepresentation} */ col, /** @type {number} */ j) => shade(col, 0.94 + 0.1 * h(50 + j));
  // Stripes across a wall from p0 to p1 (bottom corners), n strips.
  const stripes = (/** @type {number[]} */ p0, /** @type {number[]} */ p1, /** @type {number} */ n, /** @type {number} */ j) => {
    for (let i = 0; i < n; i++) {
      const a = i / n;
      const b2 = (i + 1) / n;
      const lerp = (/** @type {number} */ t) => [p0[0] + (p1[0] - p0[0]) * t, 0, p0[2] + (p1[2] - p0[2]) * t];
      const l = lerp(a);
      const r = lerp(b2);
      quad(l, r, [r[0], Hw, r[2]], [l[0], Hw, l[2]], tone(i % 2 ? trim : pastel, j));
    }
  };
  stripes([-W / 2, 0, D / 2], [W / 2, 0, D / 2], 5, 0);
  stripes([W / 2, 0, D / 2], [W / 2, 0, -D / 2], 4, 1);
  stripes([W / 2, 0, -D / 2], [-W / 2, 0, -D / 2], 4, 2);
  stripes([-W / 2, 0, -D / 2], [-W / 2, 0, D / 2], 4, 3);
  // The door, just proud of the front stripes.
  const dz = D / 2 + 0.015;
  quad([-0.34, 0.05, dz], [0.34, 0.05, dz], [0.34, 1.5, dz], [-0.34, 1.5, dz], tone(deep, 4));
  for (const e of [-1, 1]) {
    tris.push([[-W / 2, Hw, e * D / 2], [W / 2, Hw, e * D / 2], [0, ridge, e * D / 2]]);
    cols.push(tone(trim, 5));
  }
  for (const s of [-1, 1]) {
    quad([s * (W / 2 + o), Hw - 0.1, -(D / 2 + o)], [s * (W / 2 + o), Hw - 0.1, D / 2 + o],
      [0, ridge + 0.04, D / 2 + o], [0, ridge + 0.04, -(D / 2 + o)], tone(deep, 6 + (s > 0 ? 1 : 0)));
  }
  const hut = facetGeo(tris, (/** @type {number} */ f) => cols[f], [0, Hw * 0.55, 0]);
  const wood = shade(0x9a7a55, 0.92 + 0.12 * h(58));
  const step = slab([0, 0.06, D / 2 + 0.24], [1.0, 0.16, 0.44], () => wood);
  return [hut, step];
}

// A lifeguard chair (the Seaside's dune edge), facing local +z: four white
// splayed legs with two ladder rungs at the front, a white platform, a red
// seat back and a red sun canopy on two posts. 2.5m tall. ~112 triangles.
export function lifeguardChair(/** @type {THREE.ColorRepresentation} */ white, /** @type {THREE.ColorRepresentation} */ red, /** @type {import('../types/builder.js').Hasher} */ h) {
  const w = (/** @type {number} */ j) => shade(white, 0.94 + 0.08 * h(60 + j));
  const r = (/** @type {number} */ j) => shade(red, 0.92 + 0.1 * h(66 + j));
  const parts = [];
  const legAt = (/** @type {number} */ sx, /** @type {number} */ sz, /** @type {number} */ y) => {
    const t = (y + 0.2) / 1.75;
    return [sx * (0.78 - 0.26 * t), y, sz * (0.68 - 0.22 * t)];
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) parts.push(beam(legAt(sx, sz, -0.2), legAt(sx, sz, 1.55), 0.1, w(sx + sz + 2)));
  }
  for (const y of [0.5, 1.02]) parts.push(beam(legAt(-1, 1, y), legAt(1, 1, y), 0.07, w(5), { capA: true }));
  parts.push(slab([0, 1.6, 0], [1.2, 0.09, 1.08], () => w(0)));
  parts.push(slab([0, 1.98, -0.46], [1.04, 0.68, 0.07], () => r(0)));
  for (const sx of [-1, 1]) parts.push(beam([sx * 0.5, 1.6, -0.52], [sx * 0.5, 2.42, -0.52], 0.06, w(1)));
  // The canopy tips down toward the front a little, its top red, its
  // underside and rim white.
  const can = slab([0, 2.46, -0.2], [1.3, 0.06, 1.15], (/** @type {number} */ f) => (f === 8 || f === 9 ? r(1) : w(2)));
  can.rotateX(0.1);
  parts.push(can);
  return parts;
}

// A box standing on the ground never shows its underside: leave its bottom
// face out (BoxGeometry's groups run +x, -x, +y, -y, +z, -z).
export function dropBottom(/** @type {THREE.BufferGeometry} */ g) {
  const bottom = g.groups[3];
  const idx = Array.from(/** @type {THREE.BufferAttribute} */ (g.index).array).filter((_, i) => i < bottom.start || i >= bottom.start + bottom.count);
  g.setIndex(idx);
  g.clearGroups();
  return g;
}
