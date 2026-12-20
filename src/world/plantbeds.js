import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { softenFoliageNormals } from './softnormals.js';
import { withLocalUuids } from './localuuids.js';
import { makeRustleMaterial } from '../render/rustle.js';
import { bothSidesLit, smoothstep } from './dressing.js';
import { hash01 } from './hashmath.js';
import { mergedNoCast, surfNoMap } from './meshkit.js';

// Clumps of reeds at `spots`, one merged mesh. Blades are thin leaning boxes,
// at most 1.0 m before the lean (the budget is 1.1 m). A bed is wide and low,
// so it opts out of the caster sweep like the stones do.
const REED_BLADES = 5;
// A reed blade's 4 cm square top is never seen and its bottom is buried: leave
// both faces out of the index (BoxGeometry's groups run +x, -x, +y, -y, +z,
// -z), in place, so no new geometry object is made (each draws on Math.random).
function dropEnds(/** @type {THREE.BufferGeometry} */ g) {
  const idx = Array.from(/** @type {THREE.BufferAttribute} */ (g.index).array).filter((_, i) => i < g.groups[2].start || i >= g.groups[4].start);
  g.setIndex(idx);
  g.clearGroups();
  return g;
}
export function reedBed(/** @type {{ x: number; z: number; }[]} */ spots, /** @type {number} */ seed) {
  const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);
  spots.forEach((/** @type {{ x: number; z: number; }} */ sp, /** @type {number} */ i) => {
    for (let k = 0; k < REED_BLADES; k++) {
      const h = 0.6 + 0.4 * hash01(sp.x + k, sp.z + i, seed + 1);
      const blade = dropEnds(new THREE.BoxGeometry(0.04, h, 0.04));
      blade.translate(0, h / 2, 0);
      blade.rotateX((hash01(sp.x, sp.z + k, seed + 2) - 0.5) * 0.3);
      blade.rotateZ((hash01(sp.x + k, sp.z, seed + 3) - 0.5) * 0.3);
      blade.translate(
        sp.x + (hash01(k, i, seed + 4) - 0.5) * 0.5,
        0,
        sp.z + (hash01(i, k, seed + 5) - 0.5) * 0.5,
      );
      geoms.push(blade);
    }
  });
  const geo = geoms.length === 0 ? new THREE.BufferGeometry()
    : geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
  if (geoms.length > 1) for (const p of geoms) p.dispose();
  const m = new THREE.Mesh(geo, surfNoMap(0x8aa05a, 'foliage'));
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// Ferns, a clump at each spot, one mesh: FERN_FRONDS fronds arching out from
// the middle, under 0.6 m tall, so they dress the floor of a wood without
// hiding a cat or a path. Low and wide like the reeds, so they opt out of the
// caster sweep the same way.
//
// Each frond is a rachis of FERN_SEGS segments that leaves the ground steeply
// (50-70 degrees) and droops more with each segment, so it rises, arcs over and
// ends with its tip about 0.4 of its length off the ground. Every segment
// carries a long, narrow leaflet on each side — one triangle from the rachis
// out to a tip set sideways and swept forward past the segment's end, barely
// drooping — and one small triangle closes the tip: 13 triangles a frond, a
// comb rather than a paddle. The colour runs dark root -> rich mid -> slightly
// lighter tip, toned per clump. Thin and open, so it
// is double-sided and lit by its built (upward-leaning) normals on both faces.
const FERN_FRONDS = 7;
const FERN_SEGS = 6;
// dark, rich greens (darker than the ~0x5a8f45 grass): root -> mid -> tip,
// the tip only a little lighter than the middle
const FERN_ROOT = 0x1e3a17;
const FERN_MID = 0x2f5a24;
const FERN_TIP = 0x4f7f2f;
// leaflet half-width per segment, in units of clump size: widest at the
// second and third segments, narrowing to 0.03 at the tip
const FERN_LEAF = [0.12, 0.16, 0.16, 0.115, 0.07, 0.03];

// Progressive droop: segment s loses D * (s / (FERN_SEGS - 1))^2 * (FERN_SEGS - 1)
// of pitch, small at the base and larger toward the tip, so a frond rises,
// arcs over and comes down. D is solved (bisection, no randomness) so the
// tip sits FERN_TIP_RISE * len above the root.
const FERN_TIP_RISE = 0.4;
const fernBend = (/** @type {number} */ s) => ((s / (FERN_SEGS - 1)) ** 2) * (FERN_SEGS - 1);
function fernDroop(/** @type {number} */ lift) {
  const tipRise = (/** @type {number} */ d) => {
    let s = 0;
    for (let i = 0; i < FERN_SEGS; i++) s += Math.sin(lift - d * fernBend(i));
    return s / FERN_SEGS;
  };
  let lo = 0;
  let hi = 1.5;
  for (let it = 0; it < 30; it++) {
    const mid = (lo + hi) / 2;
    if (tipRise(mid) > FERN_TIP_RISE) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// uuid parity: the box fronds made one BufferGeometry per frond plus the merged
// one (just the empty one for no spots), and every Three geometry draws 4
// Math.random numbers for its uuid. The flat trace and the per-area draw-count
// pins (test/waterlooks.test.js) hang on that count, so the single geometry
// built here is topped up with throwaways to the old number.
function fernUuidParity(/** @type {number} */ n) {
  const oldGeomCount = n === 0 ? 1 : n === 1 ? 1 : n + 1;
  for (let k = 0; k < oldGeomCount - 1; k++) new THREE.BufferGeometry().dispose();
}

export function fernBed(/** @type {{ x: number; z: number; }[]} */ spots, /** @type {number} */ seed) {
  const n = spots.length * FERN_FRONDS;
  const tris = FERN_SEGS * 2 + 1;
  const pos = new Float32Array(n * tris * 9);
  const nor = new Float32Array(n * tris * 9);
  const col = new Float32Array(n * tris * 9);
  const root = new THREE.Color().setHex(FERN_ROOT);
  const midC = new THREE.Color().setHex(FERN_MID);
  const tip = new THREE.Color().setHex(FERN_TIP);
  const c = new THREE.Color();
  const a = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  let v = 0;
  // one triangle; `ts` are the three vertices' distances along the frond (0-1)
  const tri = (/** @type {THREE.Vector3Like} */ p0, /** @type {THREE.Vector3Like} */ p1, /** @type {THREE.Vector3Like} */ p2, /** @type {number} */ t0, /** @type {number} */ t1, /** @type {number} */ t2, /** @type {number} */ tone) => {
    e1.subVectors(p1, p0);
    e2.subVectors(p2, p0);
    a.crossVectors(e1, e2).normalize();
    if (a.y < 0) a.negate();
    // 30% of the way toward +Y: leaning up enough to read lit, not so much
    // that every leaflet faces the sun and washes out
    a.multiplyScalar(0.7);
    a.y += 0.3;
    a.normalize();
    for (const [p, t] of /** @type {[THREE.Vector3Like, number][]} */ ([[p0, t0], [p1, t1], [p2, t2]])) {
      const o = v * 3;
      pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z;
      nor[o] = a.x; nor[o + 1] = a.y; nor[o + 2] = a.z;
      if (t < 0.5) c.copy(root).lerp(midC, t * 2); else c.copy(midC).lerp(tip, t * 2 - 1);
      c.multiplyScalar(tone);
      col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      v++;
    }
  };
  const rach = Array.from({ length: FERN_SEGS + 1 }, () => new THREE.Vector3());
  const fwd = new THREE.Vector3();
  const side = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const lt = new THREE.Vector3();
  const rt = new THREE.Vector3();
  const tl = new THREE.Vector3();
  const tr = new THREE.Vector3();
  const apex = new THREE.Vector3();
  spots.forEach((/** @type {{ x: number; z: number; }} */ sp, i) => {
    const turn = hash01(sp.x, sp.z, seed + 1) * Math.PI * 2;
    const size = 0.8 + 0.4 * hash01(sp.z, sp.x, seed + 2);
    const tone = 0.88 + 0.2 * hash01(sp.x, sp.z, seed + 6);
    for (let k = 0; k < FERN_FRONDS; k++) {
      const len = 1.2 * (0.5 + 0.2 * hash01(i, k, seed + 3)) * size;
      // lifted 50-70 degrees off the ground (the box fronds' lift hash plus
      // 0.35 rad, so the arch still stands knee-high to a cat), then turned to
      // its place in the ring
      const lift = 0.52 + 0.35 * hash01(k, i, seed + 4) + 0.35;
      const yaw = turn + (k / FERN_FRONDS) * Math.PI * 2 + (hash01(k, i, seed + 5) - 0.5) * 0.5;
      const droop = fernDroop(lift);
      const seg = len / FERN_SEGS;
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      side.set(cy, 0, -sy);
      const tipLen = 0.06 * size;
      const total = len + tipLen;
      rach[0].set(sp.x, 0, sp.z);
      for (let s = 0; s < FERN_SEGS; s++) {
        const pitch = lift - droop * fernBend(s);
        fwd.set(sy * Math.cos(pitch), Math.sin(pitch), cy * Math.cos(pitch));
        rach[s + 1].copy(rach[s]).addScaledVector(fwd, seg);
        const f = s / (FERN_SEGS - 1);
        // long, narrow, swept forward: the leaflet tip sits out sideways past
        // the END of its segment, drooping only a little
        const half = FERN_LEAF[s] * size;
        const below = 0.01 + 0.01 * f;
        mid.copy(rach[s + 1]).addScaledVector(fwd, 0.35 * seg);
        mid.y -= below;
        lt.copy(mid).addScaledVector(side, -half);
        rt.copy(mid).addScaledVector(side, half);
        lt.y = Math.max(lt.y, 0.01);
        rt.y = Math.max(rt.y, 0.01);
        const t0 = (s * seg) / total;
        const t1 = ((s + 1) * seg) / total;
        const tm = Math.min((s + 1.35) * seg, total) / total;
        tri(rach[s], lt, rach[s + 1], t0, tm, t1, tone);
        tri(rach[s], rach[s + 1], rt, t0, t1, tm, tone);
      }
      // the closing tip: a small spear on along the last segment's heading
      const end = rach[FERN_SEGS];
      tl.copy(end).addScaledVector(side, -0.015);
      tr.copy(end).addScaledVector(side, 0.015);
      apex.copy(end).addScaledVector(fwd, tipLen);
      apex.y = Math.max(apex.y, 0.01);
      tri(tl, apex, tr, len / total, 1, len / total, tone);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  fernUuidParity(n);
  // Lambert, not the 'foliage' standard material: thin leaflets are seen
  // edge-on from every angle, and the standard material's grazing-angle
  // specular (mostly the grey RoomEnvironment reflection) washed whole fronds
  // out to pale khaki on the phone. A fern has no gloss worth keeping.
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
  bothSidesLit(material);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// Bramble thickets, one merged mesh: each spot is three or four squashed
// low-poly lobes huddled together, under a metre tall. No collider, like a
// bush: a cat pushes through. Low and wide, so out of the caster sweep too.
//
// polish-foliage: at walk height these read as green faceted rocks (survey 8,
// broken #2), so each lobe, with its triangles unchanged (20), is made to read
// as leaves: its corners are nudged in and out a little (hashed off the corner
// itself, so the copies of one corner move together and no crack opens), its
// normals are pulled most of the way to the lobe's own round (out from its
// centre), and it carries vertex colours: a dark core low down, a lighter,
// yellower top, one shade per lobe and a per-facet mottle, round the old
// flat bramble green. Same geometries made in
// the same order (the Woods' pinned uuid draws).
// polish-shrubs: 0.65 -> 0.85, and the mottle below is mostly per CORNER
// (keyed on the corner, so the copies of a corner match and the colour runs
// smooth across a facet) with only a faint per-facet step: a whole-facet
// shade was what kept the facets reading as stone.
const BRAMBLE_SOFT = 0.85;
// the old flat 0x3b5e2e sits between these; THREE.Color takes the sRGB hex to
// the linear values a vertex colour holds (the material is white)
const BRAMBLE_LOW = new THREE.Color(0x22391f).toArray();
const BRAMBLE_TOP = new THREE.Color(0x5e8540).toArray();
// polish-shrubs: a lobe is still a blob from the path, so each one wears a
// fringe of BRAMBLE_LEAVES leaf cards (a diamond, two triangles) on its upper
// half: rooted just inside the surface, tipped out and up past it, so the
// silhouette breaks into leaves. Their normals point out from the lobe's
// centre, so they light with it; they are a little lighter and yellower than
// the lobe's top. Appended to the lobe's own attributes (no new geometry, so
// the Woods' uuid draws hold). +14 triangles a lobe.
const BRAMBLE_LEAVES = 7;
const BRAMBLE_LEAF = new THREE.Color(0x52783a).toArray();
// gorse wears the same fringe as narrow dark spines (see gorseBed)
const GORSE_SPINE = new THREE.Color(0x3a5530).toArray();
function brambleLeaves(/** @type {THREE.BufferGeometry} */ lobe, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ k, /** @type {number} */ seed, { leaf = BRAMBLE_LEAF, width = 0.4 } = /** @type {{ leaf?: number[], width?: number }} */ ({})) {
  const names = ['position', 'normal', 'uv', 'color'];
  const add = /** @type {Record<string, number[]>} */ ({ position: [], normal: [], uv: [], color: [] });
  const H = (/** @type {number} */ n, /** @type {number} */ m) => hash01(i * 13 + n, k * 7 + m, seed + 40);
  for (let q = 0; q < BRAMBLE_LEAVES; q++) {
    const az = (q / BRAMBLE_LEAVES) * Math.PI * 2 + (H(q, 1) - 0.5) * 0.7;
    const el = 0.05 + 0.85 * H(q, 2); // upper half of the lobe
    const dx = Math.cos(az) * Math.cos(el), dy = Math.sin(el), dz = Math.sin(az) * Math.cos(el);
    // the root sits just under the squashed surface
    const root = [dx * r * 0.82, dy * r * 0.62 * 0.82, dz * r * 0.82];
    // the leaf points out and a little up, 0.16-0.35 m long
    const len = r * (0.36 + 0.14 * H(q, 3));
    const ux0 = dx, uy0 = dy * 0.62 + 0.12, uz0 = dz;
    const ul = Math.hypot(ux0, uy0, uz0);
    const ux = ux0 / ul, uy = uy0 / ul, uz = uz0 / ul;
    // across: horizontal, perpendicular to the leaf's heading, a little twisted
    const tw = (H(q, 4) - 0.5) * 0.8;
    let sx = -dz, sy = tw, sz = dx;
    const sl = Math.hypot(sx, sy, sz) || 1;
    const w = len * width;
    sx = sx / sl * w / 2; sy = sy / sl * w / 2; sz = sz / sl * w / 2;
    const tip = [root[0] + ux * len, root[1] + uy * len, root[2] + uz * len];
    const midT = 0.45;
    const m = [root[0] + ux * len * midT, root[1] + uy * len * midT, root[2] + uz * len * midT];
    const L = [m[0] - sx, m[1] - sy, m[2] - sz], R = [m[0] + sx, m[1] + sy, m[2] + sz];
    const nl = Math.hypot(dx, dy, dz);
    const n = [dx / nl, (dy + 0.2) / nl, dz / nl];
    const nn = Math.hypot(...n);
    const shade = 0.82 + 0.3 * H(q, 5);
    for (const v of [root, R, tip, root, tip, L]) {
      add.position.push(...v);
      add.normal.push(n[0] / nn, n[1] / nn, n[2] / nn);
      add.uv.push(0, 0);
      // root a shade darker than the tip
      const f = v === root ? 0.7 : v === tip ? 1.05 : 0.92;
      for (let c = 0; c < 3; c++) add.color.push(leaf[c] * shade * f);
    }
  }
  for (const name of names) {
    const a = lobe.attributes[name];
    const out = new Float32Array(a.array.length + add[name].length);
    out.set(a.array);
    out.set(add[name], a.array.length);
    lobe.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
}
// polish-bushes (Pass 10): the Woods' bramble lobes were the "green rocks"
// at walk height (survey 10 broken #2; the POI shots it names show brambles,
// not bush()): seven thin cards could not hide a 20-face lobe's big flat
// facets. So a bramble lobe now wears BRAMBLE_SHINGLES broad leaf cards laid
// up along its skin like shingles, tipped out from it, from just under its
// waist to near its top, in two greens with a dark root and a lit tip. They
// clothe the facets and break the outline. Normals as brambleLeaves (out of
// the lobe, a little up). Gorse keeps brambleLeaves' spines.
// +14 triangles a lobe over the old fringe (7 -> 14 cards).
const BRAMBLE_SHINGLES = 14;
const BRAMBLE_DEEP = new THREE.Color(0x4a7236).toArray();
function brambleShingles(/** @type {THREE.BufferGeometry} */ lobe, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ k, /** @type {number} */ seed) {
  const names = ['position', 'normal', 'uv', 'color'];
  const add = /** @type {Record<string, number[]>} */ ({ position: [], normal: [], uv: [], color: [] });
  const H = (/** @type {number} */ n, /** @type {number} */ m) => hash01(i * 13 + n, k * 7 + m, seed + 40);
  const SQ = 0.62;
  for (let q = 0; q < BRAMBLE_SHINGLES; q++) {
    const az = (q / BRAMBLE_SHINGLES) * Math.PI * 2 + (H(q, 1) - 0.5) * 0.5;
    const el = -0.3 + 1.4 * ((q * 0.618 + 0.5 * H(q, 2)) % 1);
    const ce = Math.cos(el), se = Math.sin(el);
    const dx = Math.cos(az) * ce, dy = se, dz = Math.sin(az) * ce;
    // on the squashed lobe's skin, a hair inside
    const root = [dx * r * 0.88, dy * r * SQ * 0.88, dz * r * 0.88];
    // up along the skin (the squashed sphere's tangent toward the top), tipped out
    let tx = -dx * dy * SQ, ty = ce * ce, tz = -dz * dy * SQ;
    const tl = Math.hypot(tx, ty, tz) || 1;
    let ux = 0.4 * dx + 0.92 * tx / tl, uy = 0.4 * dy + 0.92 * ty / tl, uz = 0.4 * dz + 0.92 * tz / tl;
    const ul = Math.hypot(ux, uy, uz);
    ux /= ul; uy /= ul; uz /= ul;
    const len = r * (0.42 + 0.16 * H(q, 3));
    const w = len * 0.95;
    const tw = (H(q, 4) - 0.5) * 0.5;
    let sx = -Math.sin(az), sy = tw, sz = Math.cos(az);
    const sl = Math.hypot(sx, sy, sz);
    sx = sx / sl * w / 2; sy = sy / sl * w / 2; sz = sz / sl * w / 2;
    const tip = [root[0] + ux * len, root[1] + uy * len, root[2] + uz * len];
    const m = [root[0] + ux * len * 0.42, root[1] + uy * len * 0.42, root[2] + uz * len * 0.42];
    const L = [m[0] - sx, m[1] - sy, m[2] - sz], R = [m[0] + sx, m[1] + sy, m[2] + sz];
    let nx = dx, ny = dy + 0.35, nz = dz;
    const nl = Math.hypot(nx, ny, nz);
    nx /= nl; ny /= nl; nz /= nl;
    // two greens, darker low on the lobe
    const leaf = H(q, 6) < 0.5 ? BRAMBLE_DEEP : BRAMBLE_LEAF;
    const shade = (0.85 + 0.25 * H(q, 5)) * (0.8 + 0.25 * smoothstep(-0.3, 1, se));
    for (const v of [root, R, tip, root, tip, L]) {
      add.position.push(...v);
      add.normal.push(nx, ny, nz);
      add.uv.push(0, 0);
      const f = v === root ? 0.7 : v === tip ? 1.2 : 1.0;
      for (let c = 0; c < 3; c++) add.color.push(leaf[c] * shade * f);
    }
  }
  for (const name of names) {
    const a = lobe.attributes[name];
    const out = new Float32Array(a.array.length + add[name].length);
    out.set(a.array);
    out.set(add[name], a.array.length);
    lobe.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
}
export function brambleBed(/** @type {{ x: number; z: number; }[]} */ spots, /** @type {number} */ seed) {
  const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);
  spots.forEach((/** @type {{ x: number; z: number; }} */ sp, /** @type {number} */ i) => {
    const lobes = 3 + Math.floor(hash01(sp.x, sp.z, seed + 1) * 2);
    for (let k = 0; k < lobes; k++) {
      const r = 0.45 + 0.25 * hash01(i, k, seed + 2);
      const lobe = new THREE.IcosahedronGeometry(r, 0);
      // corners in and out by up to 12% (keyed on the corner, so it stays closed)
      const pos = lobe.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v), py = pos.getY(v), pz = pos.getZ(v);
        const j = 0.9 + 0.22 * hash01(Math.round(px * 1000) + i * 7, Math.round(pz * 1000) + Math.round(py * 1000) * 3, seed + 11 + k);
        pos.setXYZ(v, px * j, py * j, pz * j);
      }
      lobe.scale(1, 0.62, 1);
      lobe.computeVertexNormals();
      softenFoliageNormals(lobe, BRAMBLE_SOFT, 1);
      // colour: low dark, high light, a shade per lobe
      const shade = 0.88 + 0.24 * hash01(i, k, seed + 6);
      const top = r * 0.62;
      const col = new Float32Array(pos.count * 3);
      for (let v = 0; v < pos.count; v++) {
        const t = smoothstep(-top * 0.7, top * 0.9, pos.getY(v));
        // a mottle, one per facet and a little per corner, so the light
        // breaks up like leaves rather than running smooth like stone
        const f = Math.floor(v / 3);
        const mottle = (0.96 + 0.08 * hash01(i * 31 + f, k, seed + 7))
          * (0.8 + 0.34 * hash01(Math.round(pos.getX(v) * 1000) + i * 7, Math.round(pos.getZ(v) * 1000) + Math.round(pos.getY(v) * 1000) * 3, seed + 8 + k));
        for (let c = 0; c < 3; c++) col[v * 3 + c] = (BRAMBLE_LOW[c] + (BRAMBLE_TOP[c] - BRAMBLE_LOW[c]) * t) * shade * mottle;
      }
      lobe.setAttribute('color', new THREE.BufferAttribute(col, 3));
      brambleShingles(lobe, r, i, k, seed);
      const a = hash01(k, i, seed + 3) * Math.PI * 2;
      const d = k === 0 ? 0 : 0.45 + 0.35 * hash01(i + k, k, seed + 4);
      lobe.rotateY(hash01(k, i, seed + 5) * Math.PI);
      lobe.translate(sp.x + Math.cos(a) * d, r * 0.62 * 0.8, sp.z + Math.sin(a) * d);
      geoms.push(lobe);
    }
  });
  const m = mergedNoCast(geoms, 0xffffff, 'foliage');
  m.material.vertexColors = true;
  // the leaf cards are seen from both sides (the closed lobes never are)
  m.material.side = THREE.DoubleSide;
  // polish-bushes: and lit by their built normals on both, so a card seen
  // from behind doesn't go black (dressing.js bothSidesLit)
  bothSidesLit(m.material);
  return m;
}

// Heather: a Group of two merged meshes. Each spot is two low dark-green
// cushions (the second shoved 0.3-0.5 m to one side) bristling with pink
// flower spikes that lean away from a cat walking through (render/rustle.js).
// Under half a metre, no collider (a cat pushes through, as through any bed),
// and out of the caster sweep like the other beds.
//
// It used to be the cushions alone, in purple, and from the path they looked
// exactly like pink rocks a cat could walk through. The cushions are still
// made on the real Math.random, one geometry each in the same order, so the
// Moor's pinned build draw count and the flat trace do not move; the spikes,
// their material and the Group are made under withLocalUuids.
export const HEATHER_BASE = 0x3f4a2e;
const HEATHER_STEM = 0x46532f;
const HEATHER_SPIKE_ROOT = 0x8e4f8e;
const HEATHER_SPIKE_TIP = 0xe39ad6;
const HEATHER_SPIKES_PER_CUSHION = 6;
// A cushion sits on the ground, so the faces that point down into it are never
// seen: keep only faces whose normal is not clearly downward. Swaps the
// attributes on the same geometry (BufferAttribute has no uuid).
function dropDownFaces(/** @type {THREE.BufferGeometry} */ g) {
  const keep = [];
  const ny = g.attributes.normal;
  for (let f = 0; f < ny.count; f += 3) {
    if ((ny.getY(f) + ny.getY(f + 1) + ny.getY(f + 2)) / 3 >= -0.3) keep.push(f);
  }
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name];
    if (!a) continue;
    const out = new Float32Array(keep.length * 3 * a.itemSize);
    let o = 0;
    for (const f of keep) for (let v = 0; v < 3; v++) for (let c = 0; c < a.itemSize; c++) out[o++] = a.array[(f + v) * a.itemSize + c];
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
  g.boundingBox = null;
  g.boundingSphere = null;
}
export function heatherBed(/** @type {{ x: number; z: number; }[]} */ spots, /** @type {number} */ seed) {
  const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);
  const cushions = /** @type {{ i: number, k: number, r: number, top: number, cx: number, cz: number }[]} */ ([]);
  spots.forEach((/** @type {{ x: number; z: number; }} */ sp, i) => {
    for (let k = 0; k < 2; k++) {
      const r = 0.35 + 0.2 * hash01(i, k, seed + 1);
      const cushion = new THREE.IcosahedronGeometry(r, 0);
      cushion.scale(1, 0.22, 1);
      cushion.computeBoundingBox();
      // sat on the ground: its lowest point at y 0
      const top = /** @type {THREE.Box3} */ (cushion.boundingBox).max.y - /** @type {THREE.Box3} */ (cushion.boundingBox).min.y;
      cushion.translate(0, -/** @type {THREE.Box3} */ (cushion.boundingBox).min.y, 0);
      dropDownFaces(cushion);
      const a = hash01(k, i, seed + 2) * Math.PI * 2;
      const d = k === 0 ? 0 : 0.3 + 0.2 * hash01(i, k, seed + 3);
      const cx = sp.x + Math.cos(a) * d;
      const cz = sp.z + Math.sin(a) * d;
      cushion.translate(cx, 0, cz);
      geoms.push(cushion);
      cushions.push({ i, k, r, top, cx, cz });
    }
  });
  const base = mergedNoCast(geoms, HEATHER_BASE, 'foliage');
  base.name = 'heatherBase';
  return withLocalUuids(`heather-uuids-${seed}`, () => {
    const spikes = heatherSpikes(cushions, seed);
    const g = new THREE.Group();
    g.add(base, spikes);
    return g;
  });
}

function heatherSpikes(/** @type {{ i: number, k: number, r: number, top: number, cx: number, cz: number }[]} */ cushions, /** @type {number} */ seed) {
  const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);
  const stem = new THREE.Color(HEATHER_STEM);
  const root = new THREE.Color(HEATHER_SPIKE_ROOT);
  const tip = new THREE.Color(HEATHER_SPIKE_TIP);
  const c = new THREE.Color();
  for (const { i, k, r, top, cx, cz } of cushions) {
    for (let s = 0; s < HEATHER_SPIKES_PER_CUSHION; s++) {
      const h = 0.22 + 0.14 * hash01(i * 7 + s, k, seed + 11);
      const a = hash01(s, i * 3 + k, seed + 12) * Math.PI * 2;
      const dr = 0.8 * r * Math.sqrt(hash01(i + s, k * 5 + s, seed + 13));
      // Rooted a little inside the cushion's dome, so no stalk floats.
      const y0 = 0.7 * top * (1 - (dr / r) ** 2);
      const cone = new THREE.ConeGeometry(0.08, h, 3, 1, true);
      cone.translate(0, h / 2, 0);
      const lean = new Float32Array(cone.attributes.position.count);
      const col = new Float32Array(cone.attributes.position.count * 3);
      const shade = 0.85 + 0.3 * hash01(s, i, seed + 14);
      for (let v = 0; v < lean.length; v++) {
        const f = cone.attributes.position.getY(v) / h;
        lean[v] = f;
        // a green stem for the bottom third, then the flowers, purple to pink
        if (f < 0.3) c.copy(stem);
        else c.copy(root).lerp(tip, (f - 0.3) / 0.7).multiplyScalar(shade);
        col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
      }
      cone.setAttribute('aLean', new THREE.BufferAttribute(lean, 1));
      cone.setAttribute('color', new THREE.BufferAttribute(col, 3));
      // splayed outward a little, like a real clump
      cone.rotateZ((hash01(i, s, seed + 15) - 0.5) * 0.5);
      cone.rotateY(a);
      cone.translate(cx + Math.cos(a) * dr, y0, cz + Math.sin(a) * dr);
      geoms.push(cone);
    }
  }
  const geo = geoms.length === 0 ? new THREE.BufferGeometry() : mergeGeometries(geoms, false);
  for (const g of geoms) g.dispose();
  if (!geo.attributes.aLean) geo.setAttribute('aLean', new THREE.BufferAttribute(new Float32Array(0), 1));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const rustle = makeRustleMaterial(mat);
  const m = new THREE.Mesh(geo, mat);
  m.name = 'heatherBloom';
  m.castShadow = false;
  m.userData.noCast = true;
  m.userData.rustle = rustle;
  return m;
}

// Gorse: brambleBed's huddle of squashed lobes, plus a second merged mesh of
// yellow flowers on the upper half of each lobe. Two meshes because the
// flowers want their own (brighter, matte) material. A bed a cat pushes
// through (no collider), under 0.95 m, out of the caster sweep.
//
// polish-shrubs: the lobes were flat-shaded icosahedra in one flat green and
// the flowers yellow icosahedron "crystals", so a bed read as green rocks
// set with gems. Now each lobe takes brambleBed's recipe (corners nudged in
// and out, keyed on the corner so the lobe stays closed; normals pulled most
// of the way round; vertex colours from a dark foot to a lit top, with a
// mottle) in gorse's darker, bluer green, and the flowers are many small
// pale-butter three-sided pyramids (3 triangles each, no base) instead of 20-
// triangle gems: GORSE_FLOWERS a lobe, in the same TWO geometries a lobe as
// before, so the Moor's uuid draws (and its pinned build count) do not move.
const GORSE_SOFT = 0.85;
const GORSE_LOW = new THREE.Color(0x283d27).toArray();
const GORSE_TOP = new THREE.Color(0x4f6a3a).toArray();
const GORSE_BLOOM = 0xf2d65a;
const GORSE_FLOWER_R = 0.05;
const GORSE_FLOWERS = 8; // per lobe, split over its two flower geometries
export function gorseBed(/** @type {{ x: number; z: number; }[]} */ spots, /** @type {number} */ seed) {
  const lobes = /** @type {THREE.BufferGeometry[]} */ ([]);
  const flecks = /** @type {THREE.BufferGeometry[]} */ ([]);
  const bloomLow = new THREE.Color(0xd9b84a);
  const bloomTop = new THREE.Color(GORSE_BLOOM);
  const fc = new THREE.Color();
  spots.forEach((/** @type {{ x: number; z: number; }} */ sp, /** @type {number} */ i) => {
    const count = 3 + Math.floor(hash01(sp.x, sp.z, seed + 1) * 2);
    for (let k = 0; k < count; k++) {
      const r = 0.4 + 0.2 * hash01(i, k, seed + 2);
      const a = hash01(k, i, seed + 3) * Math.PI * 2;
      const d = k === 0 ? 0 : 0.4 + 0.3 * hash01(i + k, k, seed + 4);
      const cx = sp.x + Math.cos(a) * d;
      const cy = r * 0.62 * 0.8;
      const cz = sp.z + Math.sin(a) * d;
      const lobe = new THREE.IcosahedronGeometry(r, 0);
      // corners in and out by up to 11% (keyed on the corner: the copies of
      // one corner move together, so no crack opens)
      const pos = lobe.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v), py = pos.getY(v), pz = pos.getZ(v);
        const j = 0.9 + 0.2 * hash01(Math.round(px * 1000) + i * 7, Math.round(pz * 1000) + Math.round(py * 1000) * 3, seed + 21 + k);
        pos.setXYZ(v, px * j, py * j, pz * j);
      }
      lobe.scale(1, 0.62, 1);
      lobe.computeVertexNormals();
      softenFoliageNormals(lobe, GORSE_SOFT, 1);
      const shade = 0.88 + 0.22 * hash01(i, k, seed + 26);
      const top = r * 0.62;
      const col = new Float32Array(pos.count * 3);
      for (let v = 0; v < pos.count; v++) {
        const t = smoothstep(-top * 0.7, top * 0.9, pos.getY(v));
        const f = Math.floor(v / 3);
        // mostly per corner (keyed on it, so the colour runs smooth across a
        // facet), a faint step per facet
        const mottle = (0.96 + 0.08 * hash01(i * 31 + f, k, seed + 27))
          * (0.8 + 0.34 * hash01(Math.round(pos.getX(v) * 1000) + i * 7, Math.round(pos.getZ(v) * 1000) + Math.round(pos.getY(v) * 1000) * 3, seed + 28 + k));
        for (let c = 0; c < 3; c++) col[v * 3 + c] = (GORSE_LOW[c] + (GORSE_TOP[c] - GORSE_LOW[c]) * t) * shade * mottle;
      }
      lobe.setAttribute('color', new THREE.BufferAttribute(col, 3));
      // a fringe of narrow spines breaks the lobe's outline (+14 triangles)
      brambleLeaves(lobe, r, i, k, seed + 50, { leaf: GORSE_SPINE, width: 0.22 });
      lobe.rotateY(hash01(k, i, seed + 5) * Math.PI);
      lobe.translate(cx, cy, cz);
      lobes.push(lobe);
      // the flowers: two geometries a lobe (as the two flecks were), each
      // holding half the lobe's pyramids, sat just proud of its upper half
      for (let f = 0; f < 2; f++) {
        const fpos = [], fcol = [];
        for (let q = 0; q < GORSE_FLOWERS / 2; q++) {
          const u = f * GORSE_FLOWERS + q * 2;
          const fa = hash01(k + u, i, seed + 6 + f) * Math.PI * 2;
          const el = 0.6 + 0.7 * hash01(i, k + u, seed + 8 + f); // upper half only
          const rr = GORSE_FLOWER_R * (0.75 + 0.5 * hash01(i + u, k, seed + 30));
          const ox = cx + Math.cos(fa) * Math.cos(el) * r * 0.97;
          const oy = cy + Math.sin(el) * r * 0.62 * 0.97;
          const oz = cz + Math.sin(fa) * Math.cos(el) * r * 0.97;
          // a tiny three-sided pyramid pointing out of the lobe
          const nx = Math.cos(fa) * Math.cos(el), ny = Math.sin(el) * 1.6, nz = Math.sin(fa) * Math.cos(el);
          const nl = Math.hypot(nx, ny, nz);
          const apex = [ox + nx / nl * rr * 1.3, oy + ny / nl * rr * 1.3, oz + nz / nl * rr * 1.3];
          const spin = hash01(u, i * 3 + k, seed + 31) * Math.PI * 2;
          const base = [0, 1, 2].map((m) => {
            const b = spin + (m / 3) * Math.PI * 2;
            return [ox + Math.cos(b) * rr, oy - 0.3 * rr, oz + Math.sin(b) * rr];
          });
          fc.copy(bloomLow).lerp(bloomTop, 0.5 + 0.5 * hash01(u, k, seed + 32 + i));
          for (let m = 0; m < 3; m++) {
            const b0 = base[m], b1 = base[(m + 1) % 3];
            fpos.push(...b0, ...b1, ...apex);
            // the base a shade deeper than the tip
            fcol.push(fc.r * 0.85, fc.g * 0.85, fc.b * 0.85, fc.r * 0.85, fc.g * 0.85, fc.b * 0.85, fc.r, fc.g, fc.b);
          }
        }
        const fleck = new THREE.BufferGeometry();
        fleck.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
        fleck.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3));
        fleck.computeVertexNormals();
        flecks.push(fleck);
      }
    }
  });
  const g = new THREE.Group();
  const gorse = mergedNoCast(lobes, 0xffffff, 'foliage');
  gorse.material.vertexColors = true;
  gorse.material.side = THREE.DoubleSide; // the spines, from both sides
  gorse.name = 'gorse';
  const bloom = mergedNoCast(flecks, 0xffffff, 'foliage');
  bloom.material.vertexColors = true;
  // matte, so a low sun never blooms the flowers into a white blob
  bloom.material.roughness = 1;
  bloom.name = 'gorseBloom';
  g.add(gorse, bloom);
  return g;
}
