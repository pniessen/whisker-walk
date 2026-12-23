// THE OLD TREES (?trees=old, src/treesflag.js, and the LOW tier's own crowns are in treecrowns.js): the smooth two-lobe crowns and the birch's
// ringed trunk exactly as plants.js drew them before the leafy-crowns pass, moved here so plants.js could shrink. Nothing in this file changed but its
// frame: oldCanopyGeometry takes the kind's record (CANOPY_KINDS[kind]) instead of looking it up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './hashmath.js';
import { softenFoliageNormals } from './softnormals.js';
import { smoothstep } from './horizonmath.js';
import { PINE_TRUNK, PINE_CONE_SIDES, PINE_TIERS, PINE_FOLIAGE_COLOR, PINE_TRUNK_SIDES } from './pineconst.js';

// A low-frequency radial field over the unit sphere, the canopies' own copy
// of blobField's idea (read its header for why it is smooth waves over the
// vertex DIRECTION and never per-vertex noise: that renders as a crumpled,
// shattered ball). Returns roughly [-1, 1].
function canopyField(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const waves = /** @type {{ dx: number, dy: number, dz: number, freq: number, phase: number, weight: number }[]} */ ([]);
  for (let i = 0; i < 3; i++) {
    const s = salt + i * 5;
    const theta = hash01(x, z, s + 1) * Math.PI * 2;
    const phi = hash01(x, z, s + 2) * Math.PI;
    waves.push({
      dx: Math.sin(phi) * Math.cos(theta),
      dy: Math.cos(phi),
      dz: Math.sin(phi) * Math.sin(theta),
      freq: 1 + (i % 2),
      phase: hash01(x, z, s + 3) * Math.PI * 2,
      weight: 0.5 + 0.5 * hash01(x, z, s + 4),
    });
  }
  const wsum = waves.reduce((a, w) => a + w.weight, 0);
  return (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => {
    let sum = 0;
    for (const w of waves) sum += Math.sin((ux * w.dx + uy * w.dy + uz * w.dz) * Math.PI * w.freq + w.phase) * w.weight;
    return sum / wsum;
  };
}

// One lobe: an icosahedron of `radius` whose every vertex is moved along its
// own direction to radius * reach(direction). Non-indexed, so normals
// computed later are per facet.
function canopyLobe(/** @type {number} */ radius, /** @type {number} */ detail, /** @type {(x: number, y: number, z: number) => number} */ reach) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let v = 0; v < pos.count; v++) {
    const px = pos.getX(v), py = pos.getY(v), pz = pos.getZ(v);
    const len = Math.hypot(px, py, pz) || 1;
    const k = reach(px / len, py / len, pz / len);
    pos.setXYZ(v, px * k, py * k, pz * k);
  }
  return geo;
}

// The oak's cluster: how far from the centre, along unit direction u, the
// union of the spheres reaches (each { cx, cy, cz, s }, the first one a core
// round the centre so every direction hits something). Far intersection of
// the ray with each sphere, the largest wins: the creases where two lumps meet
// stay as creases, which is what reads as separate masses of leaves.
function lumpReach(/** @type {{ cx: number; cy: number; cz: number; s: number; }[]} */ spheres, /** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) {
  let best = 0;
  for (const { cx, cy, cz, s } of spheres) {
    const b = ux * cx + uy * cy + uz * cz;
    const disc = b * b - (cx * cx + cy * cy + cz * cz) + s * s;
    if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
  }
  return best;
}

// The oak's primary shell (unit radius; the caller scales): a core and 3-4
// lumps round the crown and one on top.
function oakSpheres(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt, /** @type {number} */ lumps) {
  const out = [{ cx: 0, cy: 0, cz: 0, s: 0.62 }];
  const a0 = hash01(x, z, salt) * Math.PI * 2;
  for (let i = 0; i < lumps; i++) {
    const a = a0 + (i / lumps) * Math.PI * 2 + (hash01(x, z, salt + 1 + i) - 0.5) * 0.7;
    const h = 0.4 + 0.1 * hash01(x, z, salt + 6 + i);
    out.push({
      cx: Math.cos(a) * h,
      cy: 0.02 + 0.22 * hash01(x, z, salt + 11 + i),
      cz: Math.sin(a) * h,
      s: 0.48 + 0.08 * hash01(x, z, salt + 16 + i),
    });
  }
  out.push({ cx: (hash01(x, z, salt + 21) - 0.5) * 0.2, cy: 0.34, cz: (hash01(x, z, salt + 22) - 0.5) * 0.2, s: 0.52 });
  return out;
}

// SOFT FACETS (polish-foliage). A canopy keeps its low-poly silhouette (the
// positions never move) but each vertex's normal is pulled part of the way
// from its facet's flat normal toward a "rounded" normal: the smooth normal
// of the lobe it sits on (the facet normals round that corner, averaged)
// mixed with the direction out from the crown's centre. So the light rolls
// round the crown instead of stepping a whole shade per facet: from 15 m the
// facets still read (the flat share and the per-facet shade below keep
// them), and up close at 2 m they no longer read as panels bigger than the
// cat's head. Pure in the geometry: same positions in, same normals out.
const CANOPY_SOFT = 0.6; // share of the rounded normal (0 = flat facets, 1 = smooth)
const CANOPY_RADIAL = 0.35; // share of "out from the centre" in the rounded normal

// Vertex colour: a height term (0.62 under the crown up to 1.0 over its top
// quarter) times one shade per facet (0.86-1.0, hashed off the facet's centre
// direction), so the hollows underneath go dark and the small facets read.
// polish-foliage: the per-facet shade narrows to 0.9-1.0 (with soft normals
// the full spread read as a patchwork up close), and a little underside AO,
// from the facet's own normal, darkens the faces that look down by up to 12%.
function shadeCanopy(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ z) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  let minY = Infinity, maxY = -Infinity;
  for (let v = 0; v < pos.count; v++) {
    const y = pos.getY(v);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const top = minY + 0.75 * (maxY - minY);
  const c = new Float32Array(pos.count * 3);
  for (let f = 0; f < pos.count; f += 3) {
    const cx = pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2);
    const cy = pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2);
    const cz = pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2);
    const len = Math.hypot(cx, cy, cz) || 1;
    const shade = 0.9 + 0.1 * hash01(x + (cx / len) * 31.7, z + (cz / len) * 31.7, 60 + (cy / len) * 17.3);
    for (let v = f; v < f + 3; v++) {
      const ao = 1 - 0.12 * Math.max(0, -nrm.getY(v));
      const k = (0.62 + 0.38 * smoothstep(minY, top, pos.getY(v))) * shade * ao;
      c[v * 3] = c[v * 3 + 1] = c[v * 3 + 2] = k;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

// oldCanopyGeometry(x, z, kind, K) — the old canopy tree() hung at CANOPY_KINDS[kind].y,
// in its own frame (centre at the origin). Non-indexed, with position, normal,
// uv and color. Pure in (x, z, kind). Its largest horizontal radius rides along
// as geometry.userData.r (tree() hands it to userData.canopy).
export function oldCanopyGeometry(/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ kind, /** @type {{ r: number }} */ K) {
  const R = K.r;
  let a, b2;
  if (kind === 'oak' || kind === 'old') {
    const old = kind === 'old';
    const spheres = oakSpheres(x, z, 100, old ? 4 : 3 + (hash01(x, z, 99) < 0.5 ? 0 : 1));
    const f = canopyField(x, z, 130);
    a = canopyLobe(R, 2, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => lumpReach(spheres, ux, uy, uz) * (1 + f(ux, uy, uz) * 0.06));
    a.scale(1, 0.8, 1);
    // the low side lump, between two of the crown's
    const f2 = canopyField(x, z, 150);
    b2 = canopyLobe(R * (0.34 + 0.06 * hash01(x, z, 141)), old ? 1 : 0, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f2(ux, uy, uz) * 0.2);
    const ang = hash01(x, z, 100) * Math.PI * 2 + Math.PI / (old ? 4 : 3);
    const off = R * (0.42 + 0.08 * hash01(x, z, 142));
    b2.translate(Math.cos(ang) * off, -R * (0.14 + 0.08 * hash01(x, z, 143)), Math.sin(ang) * off);
  } else if (kind === 'birch') {
    const f = canopyField(x, z, 200);
    a = canopyLobe(R * 0.9, 1, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f(ux, uy, uz) * 0.14);
    a.scale(1, 1.6, 1);
    const f2 = canopyField(x, z, 220);
    b2 = canopyLobe(R * (0.36 + 0.06 * hash01(x, z, 211)), 0, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f2(ux, uy, uz) * 0.2);
    const ang = hash01(x, z, 212) * Math.PI * 2;
    const off = R * (0.5 + 0.1 * hash01(x, z, 213));
    b2.translate(Math.cos(ang) * off, R * (0.55 + 0.25 * hash01(x, z, 214)), Math.sin(ang) * off);
  } else {
    const f = canopyField(x, z, 300);
    a = canopyLobe(R * 0.88, 1, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f(ux, uy, uz) * 0.22);
    const f2 = canopyField(x, z, 320);
    b2 = canopyLobe(R * (0.36 + 0.1 * hash01(x, z, 311)), 1, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f2(ux, uy, uz) * 0.2);
    const ang = hash01(x, z, 312) * Math.PI * 2;
    const off = R * (0.45 + 0.15 * hash01(x, z, 313));
    b2.translate(Math.cos(ang) * off, (hash01(x, z, 314) - 0.5) * R * 0.35, Math.sin(ang) * off);
  }
  const geo = mergeGeometries([a, b2], false);
  a.dispose();
  b2.dispose();
  // per-tree drift, +-10% per axis, so no two crowns are one object stamped
  geo.scale(
    1 + (hash01(x, z, 51) - 0.5) * 0.2,
    1 + (hash01(x, z, 52) - 0.5) * 0.2,
    1 + (hash01(x, z, 53) - 0.5) * 0.2,
  );
  geo.computeVertexNormals(); // non-indexed: one flat normal per facet
  softenFoliageNormals(geo, CANOPY_SOFT, CANOPY_RADIAL);
  shadeCanopy(geo, x, z);
  const pos = geo.attributes.position;
  let r = 0;
  for (let v = 0; v < pos.count; v++) r = Math.max(r, Math.hypot(pos.getX(v), pos.getZ(v)));
  geo.userData.r = Math.round(r * 100) / 100;
  geo.computeBoundingSphere();
  return geo;
}

// The birch's trunk: thinner, open-ended (the foot is in the ground and the
// top inside the crown), 6 sides and 6 rings (72 triangles: the Woods' budget
// has no room for more). The rings are moved so a pale-dark-pale-dark-pale run
// sits at a hashed height round a cat's eye; each dark ring carries a few dark
// vertices on opposite sides, which the vertex colours spread into short
// staggered horizontal dashes, and the foot darkens up into the last ring
// like old bark.
const BIRCH_SIDES = 6;
const BIRCH_PALE = [0.56, 0.54, 0.48];
export function birchTrunkGeometry(/** @type {number} */ x, /** @type {number} */ z) {
  const top = 0.16, bottom = 0.24;
  const geo = new THREE.CylinderGeometry(top, bottom, 2, BIRCH_SIDES, 6, true);
  const a = -0.1 + 0.6 * hash01(x, z, 230);
  const rows = [1, a + 0.09, a, a - 0.09, a - 0.18, a - 0.27, -1];
  const pos = geo.attributes.position;
  const c = new Float32Array(pos.count * 3);
  const cols = BIRCH_SIDES + 1;
  const c0 = Math.floor(hash01(x, z, 232) * BIRCH_SIDES);
  const marks = /** @type {Record<number, Set<number>>} */ ({ 2: new Set([c0]), 4: new Set([(c0 + 3) % BIRCH_SIDES]) });
  if (hash01(x, z, 233) < 0.6) marks[2].add((c0 + 1) % BIRCH_SIDES);
  if (hash01(x, z, 234) < 0.5) marks[4].add((c0 + 4) % BIRCH_SIDES);
  for (let v = 0; v < pos.count; v++) {
    const row = Math.floor(v / cols);
    const col = (v % cols) % BIRCH_SIDES; // the seam column repeats column 0
    const y = rows[row];
    const r0 = Math.hypot(pos.getX(v), pos.getZ(v)) || 1;
    const r = top + ((1 - y) / 2) * (bottom - top);
    pos.setXYZ(v, (pos.getX(v) * r) / r0, y, (pos.getZ(v) * r) / r0);
    // The bark colour (0xe6e1d4) is multiplied by these in linear light. Plain
    // 1 left the trunk the brightest thing in a dusk wood, so the pale runs
    // sit at BIRCH_PALE (a warm grey-white, a touch more red than blue) and
    // the dashes are near-black; the foot keeps its half-dark.
    const k = marks[row]?.has(col) ? 0.09 : row === 6 ? 0.5 : 1;
    const pale = k === 0.09 ? [1, 1, 1] : BIRCH_PALE;
    c[v * 3] = k * pale[0]; c[v * 3 + 1] = k * pale[1]; c[v * 3 + 2] = k * pale[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

// One pine's unplaced geometry: the trunk and the bough tiers packed into
// three "cones" (tiers 0+1, 2+3, 4), built in one place for `pine` and
// `pineStand`. Hand-built and indexed with a `color` attribute (a multiplier
// on the material's colour), like beachClumpGeometry, so it is EXACTLY four
// BufferGeometries and nothing else uuid-bearing (the area builds' Math.random
// draws are pinned, test/waterlooks.test.js). Every pine has the same vertex
// and index counts whatever its hash: a stand's fade (src/treefade.js) cuts
// its index into one equal range per tree. All drift comes from hash01 of the
// tree's (x, z): a small lean (a shear, so nothing dips under the ground; the
// tip moves at most 0.1, inside test/pines.test.js's pine solid), a tint, the
// tiers' size and twist, and each facet's shade.
export function oldPineParts(x = 0, z = 0) {
  const H = (/** @type {number} */ s) => hash01(x, z, s);
  const part = () => {
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
    return {
      v(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number[]} */ [cr, cg, cb]) {
        pos.push(px, py, pz);
        col.push(cr, cg, cb);
        return pos.length / 3 - 1;
      },
      tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ d) { idx.push(a, b, d); },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      },
    };
  };
  // the lean: the tip moves 0.05-0.1 m one way, growing with height squared
  const leanA = H(2101) * Math.PI * 2;
  const lean = 0.05 + 0.05 * H(2102);
  const lx = Math.cos(leanA) * lean, lz = Math.sin(leanA) * lean;
  const TOP = PINE_TIERS[PINE_TIERS.length - 1].apexY;
  const at = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz) => {
    const k = (py / TOP) * (py / TOP);
    return /** @type {[number, number, number]} */ ([px + lx * k, py, pz + lz * k]);
  };
  // the tint: hue +-4 degrees and lightness +-0.04 on the material's green,
  // carried as a multiplier so a stand's one material serves every tree
  const base = new THREE.Color(PINE_FOLIAGE_COLOR);
  const tinted = base.clone().offsetHSL((H(2103) - 0.5) * (8 / 360), 0, (H(2104) - 0.5) * 0.08);
  const tint = [tinted.r / base.r, tinted.g / base.g, tinted.b / base.b];
  const shade = (/** @type {number} */ s, [r, g, b] = /** @type {number[]} */ ([1, 1, 1])) => [s * r * tint[0], s * g * tint[1], s * b * tint[2]];
  // tips go a little yellow-green
  const TIP = [1.1, 1.0, 0.72];

  // The trunk: four rings of PINE_TRUNK_SIDES, the bottom one a root flare.
  // The fight camera's PINE_OCCLUDER holds the trunk as one rBottom-wide
  // cylinder, and test/fightcam.test.js wants every vertex inside it, so the
  // flare is made by a slimmer stem rather than wider roots: alternate roots
  // reach rBottom and 0.9 x it at the ground, the stem is 0.77 x rBottom by
  // 0.3 m (1.3 x thinner than the foot) and rTop at the trunk's top. Darker
  // at the foot. No caps: the foot is in the ground and the top in the boughs.
  const T = part();
  const S = PINE_TRUNK_SIDES;
  const top = PINE_TRUNK.y + PINE_TRUNK.h / 2;
  const stem = PINE_TRUNK.rBottom / 1.3;
  const rings = [
    { y: 0, r: (/** @type {number} */ i) => PINE_TRUNK.rBottom * (i % 2 === 0 ? 1 : 0.9), s: 0.62 },
    { y: 0.12, r: (/** @type {number} */ i) => stem * (i % 2 === 0 ? 1.1 : 1.04), s: 0.74 },
    { y: 0.3, r: () => stem, s: 0.86 },
    { y: top, r: () => PINE_TRUNK.rTop, s: 1.06 },
  ];
  const turn = H(2105) * Math.PI * 2;
  rings.forEach((ring, k) => {
    for (let i = 0; i < S; i++) {
      const a = turn + (i / S) * Math.PI * 2;
      const r = ring.r(i);
      const s = ring.s * (0.93 + 0.14 * H(2110 + k * 13 + i));
      T.v(...at(Math.cos(a) * r, ring.y, Math.sin(a) * r), [s, s, s]);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < S; i++) {
      const j = (i + 1) % S;
      const a = k * S + i, b = k * S + j, c = (k + 1) * S + i, d = (k + 1) * S + j;
      T.tri(a, c, b);
      T.tri(b, c, d);
    }
  }

  // The boughs. Each tier is a skirt from its apex out to a hem whose points
  // alternate long and low (the drooping bough tips, lit and yellow-green)
  // with short raised notches, so the outline is ragged; under it a shallow
  // dark underside up to the axis, so each tier shows a shadowed shelf over
  // the one below. Every facet has its own vertices (flat, each its own
  // shade), like the broadleaf canopies.
  const groups = [part(), part(), part()];
  const packing = [0, 0, 1, 1, 2];
  const size = 0.94 + 0.06 * H(2106);
  PINE_TIERS.forEach((tier, k) => {
    const P = groups[packing[k]];
    const M = PINE_CONE_SIDES[k];
    const twist = H(2120 + k) * Math.PI * 2;
    const lift = 0.9 + 0.04 * k; // lower tiers sit in more shade
    const r = tier.r * size;
    const rise = 0.16 + 0.06 * (r / 1.22);
    const hem = [];
    for (let i = 0; i < M; i++) {
      const a = twist + ((i + 0.3 * (H(2130 + k * 17 + i) - 0.5)) / M) * Math.PI * 2;
      const long = i % 2 === 0;
      const rr = r * (long ? 0.93 + 0.07 * H(2140 + k * 17 + i) : 0.62 + 0.1 * H(2150 + k * 17 + i));
      const yy = tier.hemY + (long ? 0.04 * H(2160 + k * 17 + i) : rise);
      hem.push({ x: Math.cos(a) * rr, y: yy, z: Math.sin(a) * rr, long });
    }
    const apex = at(0, tier.apexY, 0);
    const underY = tier.hemY + rise + 0.09 * (tier.apexY - tier.hemY);
    const under = at(0, underY, 0);
    for (let i = 0; i < M; i++) {
      const p = hem[i], q = hem[(i + 1) % M];
      const pp = at(p.x, p.y, p.z), qq = at(q.x, q.y, q.z);
      const f = lift * (0.92 + 0.16 * H(2170 + k * 17 + i));
      const hemCol = (/** @type {{ long: boolean }} */ h) => (h.long ? shade(1.18 * f, TIP) : shade(0.8 * f));
      // top facet: apex, then the hem walked so it faces out and up
      P.tri(P.v(...apex, shade(0.52 * f)), P.v(...qq, hemCol(q)), P.v(...pp, hemCol(p)));
      // underside facet, facing down
      const g = 0.9 + 0.2 * H(2180 + k * 17 + i);
      P.tri(P.v(...under, shade(0.36 * g)), P.v(...pp, shade((p.long ? 0.52 : 0.46) * g)), P.v(...qq, shade((q.long ? 0.52 : 0.46) * g)));
    }
  });
  return { trunk: T.geo(), cones: groups.map((P) => P.geo()) };
}

// The old willow's curtain: 18 plain box strands round the rim, merged (a geometry each and the merge: 19).
const WILLOW_STRANDS = 18;
export function oldWillowCurtain(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ curtainFloor) {
  const strands = [];
  for (let i = 0; i < WILLOW_STRANDS; i++) {
    // evenly spaced round the rim, each nudged so the ring is not a fence
    const a = ((i + hash01(x, z, 50 + i) * 0.8) / WILLOW_STRANDS) * Math.PI * 2;
    const rad = 1.35 + 0.2 * hash01(z, x, 70 + i);
    const top = 2.9;
    const bottom = Math.min(top - 0.1, Math.max(curtainFloor, top - (0.9 + 1.0 * hash01(x + i, z, 90))));
    const len = top - bottom;
    const strand = new THREE.BoxGeometry(0.06, len, 0.06);
    strand.translate(Math.cos(a) * rad, bottom + len / 2, Math.sin(a) * rad);
    strands.push(strand);
  }
  const merged = mergeGeometries(strands, false);
  for (const p of strands) p.dispose();
  return merged;
}
