// THE LONG HILL: ROCK AND BARK (beauty pass). The texture of what stands there, painted on from the outside: ONE merged non-casting mesh of soft smudges and a bark sleeve laid over what already stands.
//   the red posts of the gates: a six-sided sleeve right round every post (black at the foot like the painted gates, dull and dark above it, faint uneven grain, ending in the post's own red)
//   the cedars: a ridged, slightly twisting bark sleeve (dark furrows, pale ridges, moss on the shaded side of the foot) round every trunk
//   the mossy rocks: a damp mossy skirt round each foot, so the pale stone sits in the hill
//   the tea house: tile courses and hip caps on the roof
// Why these: tall hill cedars (stringy, furrowed, slightly twisting bark), granite boulders with moss on the shaded side, and red lacquered timber that weathers from the foot up are what a real hill like this one carries.
// The shaded side is the side away from the sun (the sun stands north-west in the walk's rig), so moss goes on the +x +z faces. Every smudge fades into the colour under it (its rim is the surface's own colour), so none has a hard edge.
// Nothing new is solid: no collider, no light, no perch, no word, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. LOW keeps every other piece of each kind (half), LITE (bare,
// rung 7 or more) none. Part of the lazy stage (hillpathstageb.js wraps the life slot with addRockAndBark); nothing here runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

const RAISE = 0.012; // how far a smudge stands off the face under it (the material's polygon offset keeps it from flickering)
const SLATE = 0x4f5558, SLATE_LINE = 0x2f3639, HIP = 0x6b7375;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function rockBarkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const keep = (/** @type {string} */ level, /** @type {number} */ i) => level === 'high' || (level === 'low' && i % 2 === 0);

/** The pieces, as the plan's own lists: which gates, trees and rocks carry detail, and which tea-house roof pieces. LITE has none. */
export function rockBarkPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, gates: [], trees: [], rocks: [], tea: [] };
  /** @type {{ kind: string, n: number }[]} */ const tea = [];
  for (let n = 0; n < 12; n++) tea.push({ kind: 'course', n });
  for (let n = 0; n < 4; n++) tea.push({ kind: 'hip', n });
  return {
    level,
    gates: P.gates().filter((_, i) => keep(level, i)),
    trees: P.hillTrees().filter((_, i) => keep(level, i)),
    rocks: P.hillRocks().filter((_, i) => keep(level, i)),
    tea: tea.filter((t) => keep(level, t.kind === 'course' ? Math.floor(t.n / 4) + (t.n % 4) : t.n)), // LOW keeps every other tile course (a chequer over the four slopes and three rows), hip and moss patch
  };
}

const V = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.Vector3(x, y, z);

/** Triangles with their own colour per corner, as one geometry: `tris` is [pointA, colourA, pointB, colourB, pointC, colourC] groups, each turned (if need be) to face `facing`. */
function paintTris(/** @type {[THREE.Vector3, THREE.Color][][]} */ tris, /** @type {THREE.Vector3} */ facing) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  for (const t of tris) {
    const [a, b, c] = t;
    const n = new THREE.Vector3().subVectors(b[0], a[0]).cross(new THREE.Vector3().subVectors(c[0], a[0]));
    const order = n.dot(facing) < 0 ? [a, c, b] : [a, b, c];
    for (const [p, k] of order) { pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

const shade = (/** @type {number} */ a) => Math.sin(a) + Math.cos(a); // how far a face turns from the sun: the shaded side has the highest value

// ---- the gates: a six-sided sleeve right round each post, wear as soft vertex colour (12 triangles a post) --------------------------------------------------------------------------------
/** Black at the foot (the base band of the painted gates), dull and dark above it, and the paint comes back to the post's own red where the sleeve ends. Each corner ends at its own height, so the wear climbs unevenly,
 *  in faint streaks like grain, and the top edge is never a straight line; it ends in the red under it, so nothing has a hard edge. The same sleeve on every gate. */
function gateParts(/** @type {ReturnType<typeof P.gates>[number]} */ g, /** @type {THREE.BufferGeometry[]} */ out) {
  const y0 = terrainY(g.x, g.z), yaw = Math.atan2(-g.dz, g.dx), off = P.POSTS.off, r = P.POSTS.r, h = g.h;
  const dim = 0.92 + hash01(g.x, g.z, 3) * 0.14, RED = new THREE.Color(P.LOOK.red).multiply(new THREE.Color(dim, dim * (1 + 0.8 * g.fade), dim * (1 + 1.1 * g.fade))), BLACK = new THREE.Color(0x14100e), foot = 0.12; // dim: the gate's own shade, as the stage gives it (hillpathstageb.js) // the foot stone is 0.12 m tall: the sleeve starts on top of it
  for (const sg of [-1, 1]) {
    const px = g.x + g.dx * off * sg, pz = g.z + g.dz * off * sg;
    const tris = /** @type {[THREE.Vector3, THREE.Color][][]} */ ([]);
    const at = (/** @type {number} */ k, /** @type {number} */ yc) => { // the post's corner k at height yc, a hair outside the post (it narrows 15% over its height)
      const a = yaw + k * (Math.PI / 3), rad = r * (1 - 0.15 * (yc / h)) + 0.012;
      return V(px + Math.sin(a) * rad, y0 + yc, pz + Math.cos(a) * rad);
    };
    const ring = (/** @type {number} */ k) => {
      const top = h * (0.3 + 0.1 * hash01(px + k, pz, 51)); // how high the wear climbs on this corner
      const grain = 1 - 0.05 * (k % 2) - 0.03 * hash01(px, pz + k, 52); // a faint streak: every other corner a shade deeper
      return { lo: /** @type {[THREE.Vector3, THREE.Color]} */ ([at(k, foot), BLACK]), hi: /** @type {[THREE.Vector3, THREE.Color]} */ ([at(k, top), RED.clone().multiplyScalar(grain).lerp(RED, 0.6)]) };
    };
    const rs = [0, 1, 2, 3, 4, 5].map(ring);
    for (let k = 0; k < 6; k++) {
      const a = rs[k], b = rs[(k + 1) % 6];
      tris.push([a.lo, b.lo, a.hi], [b.lo, b.hi, a.hi]);
    }
    const sleeve = paintTris(tris, V(0, 0, 0)); // wound as written: outward by the ring's turn
    const sp = sleeve.attributes.position, sn = sleeve.attributes.normal; // smooth round shading like the post under it (its normals run straight out from the axis), so the two shade alike
    for (let i = 0; i < sp.count; i++) { const dx = sp.getX(i) - px, dz = sp.getZ(i) - pz, l = Math.hypot(dx, dz) || 1; sn.setXYZ(i, dx / l, 0.1, dz / l); }
    out.push(sleeve);
  }
}

// ---- the cedars: a ridged, slightly twisting bark sleeve round the trunk, furrows dark and ridges pale, moss at the foot on the shaded side -----------------------------------------------
function treeParts(/** @type {ReturnType<typeof P.hillTrees>[number]} */ t, /** @type {THREE.BufferGeometry[]} */ out) {
  const y = terrainY(t.x, t.z), s = t.s, N = 8, H = 2.45 * s, j = hash01(t.x, t.z, 21) - 0.5;
  const rBot = 0.3 * s, rTop = 0.3 * s - 0.1 * s * (H / (2.6 * s)); // the trunk it wraps: 0.3 s at the foot to 0.2 s at 2.6 s (seven flat faces: its corners reach these radii)
  const twist = 0.35 * (hash01(t.x, t.z, 22) - 0.3);
  const ring = (/** @type {number} */ up, /** @type {number} */ k) => {
    const furrow = k % 2 === 0, rad = (up === 0 ? rBot : rTop) * (furrow ? 1.0 : 1.16) + 0.012 + (furrow ? 0 : 0.02 * s) + hash01(t.x + k, t.z, 23) * 0.012 * s;
    const ang = (k / N) * Math.PI * 2 + (up === 0 ? 0 : twist);
    return V(t.x + Math.sin(ang) * rad, y + up * H, t.z + Math.cos(ang) * rad);
  };
  const FURROW = [0x2c1d14, 0x4a3426], RIDGE = [0x6b4a36, 0x8a6347];
  const moss = new THREE.Color(0x3f5a2e), mossHigh = new THREE.Color(0x4f6a38);
  const tint = (/** @type {number} */ hex, /** @type {number} */ m, /** @type {THREE.Color} */ to) => { const c = new THREE.Color(hex).lerp(to, m); c.offsetHSL(j * 0.01, 0, j * 0.05); return c; };
  const tris = /** @type {[THREE.Vector3, THREE.Color][][]} */ ([]);
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N, ang = ((k + 0.5) / N) * Math.PI * 2, mossy = Math.max(0, shade(ang) - 0.2) / 1.2; // the shaded side carries moss
    const set = k % 2 === 0 ? FURROW : RIDGE, set2 = k2 % 2 === 0 ? FURROW : RIDGE;
    const a = [ring(0, k), tint(set[0], mossy * 0.8, moss)], b = [ring(0, k2), tint(set2[0], mossy * 0.8, moss)];
    const d = [ring(1, k), tint(set[1], mossy * 0.15, mossHigh)], c = [ring(1, k2), tint(set2[1], mossy * 0.15, mossHigh)];
    tris.push(/** @type {[THREE.Vector3, THREE.Color][]} */ ([a, b, d]), /** @type {[THREE.Vector3, THREE.Color][]} */ ([b, c, d]));
  }
  const g = paintTris(tris, V(0, 0, 0)); // wound as written (facing zero: no flip), outward by the ring's turn
  out.push(g);
}

// ---- the rocks --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function rockParts(/** @type {ReturnType<typeof P.hillRocks>[number]} */ k, /** @type {THREE.BufferGeometry[]} */ out) {
  const yk = terrainY(k.x, k.z), j = hash01(k.x, k.z, 31) - 0.5;
  // a damp, mossy skirt round the foot, so the pale stone sits in the hill and does not rest on it (a flat diamond, just inside the rock's collider ring)
  out.push(K.paint(K.place(new THREE.ConeGeometry(k.r * 1.04, 1, 6, 1, true).translate(0, 0.5, 0), k.x, yk + 0.02, k.z, { sy: k.r * 0.2, yaw: j * 6 }), 0x6b8256, j));
}

// ---- the tea house ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function teaParts(/** @type {{ kind: string, n: number }[]} */ items, /** @type {THREE.BufferGeometry[]} */ out) {
  if (!items.length) return;
  const T = P.TEAHOUSE, cone = K.place(new THREE.ConeGeometry(1, 1.5, 4, 1), T.x, 2.6 + 0.75, T.z, { sx: (T.w + 0.9) / 1.414, sz: (T.d + 0.9) / 1.414, yaw: Math.PI / 4 }); // the roof, as the stage draws it
  const pos = cone.attributes.position, seen = new Map();
  for (let i = 0; i < pos.count; i++) seen.set(`${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`, V(pos.getX(i), pos.getY(i), pos.getZ(i)));
  cone.dispose();
  const all = [...seen.values()], apex = all.reduce((m, p) => (p.y > m.y ? p : m));
  const base = all.filter((p) => p.y < 3 && Math.hypot(p.x - T.x, p.z - T.z) > 0.5).sort((p, q) => Math.atan2(p.z - T.z, p.x - T.x) - Math.atan2(q.z - T.z, q.x - T.x));
  const centre = V(T.x, 2.6, T.z);
  const lerp = (/** @type {THREE.Vector3} */ b, /** @type {number} */ f) => b.clone().lerp(apex, f);
  const faceOf = (/** @type {number} */ i) => { // the slope between base[i] and base[i+1]: its corners and its outward normal
    const b0 = base[i % 4], b1 = base[(i + 1) % 4];
    const nrm = new THREE.Vector3().subVectors(b1, b0).cross(new THREE.Vector3().subVectors(apex, b0)).normalize();
    if (nrm.dot(b0.clone().add(b1).multiplyScalar(0.5).sub(centre)) < 0) nrm.negate();
    return { b0, b1, nrm };
  };
  const faces = [0, 1, 2, 3].map(faceOf).sort((p, q) => shade(Math.atan2(q.nrm.x, q.nrm.z)) - shade(Math.atan2(p.nrm.x, p.nrm.z))); // the shadiest slope first
  const line = (/** @type {THREE.Vector3[]} */ pts, /** @type {THREE.Vector3} */ nrm, /** @type {number} */ hex, /** @type {number} */ hexTop = hex) => {
    const lo = new THREE.Color(hex), hi = new THREE.Color(hexTop), o = nrm.clone().multiplyScalar(RAISE * 1.5);
    const p = pts.map((q) => q.clone().add(o));
    return paintTris([[[p[0], lo], [p[1], lo], [p[2], hi]], [[p[0], lo], [p[2], hi], [p[3], hi]]], nrm);
  };
  for (const it of items) {
    if (it.kind === 'course') {
      const f = faces[it.n % 4], row = Math.floor(it.n / 4), f0 = 0.2 + row * 0.25;
      out.push(line([lerp(f.b0, f0), lerp(f.b1, f0), lerp(f.b1, f0 + 0.045), lerp(f.b0, f0 + 0.045)], f.nrm, SLATE_LINE));
    } else if (it.kind === 'hip') {
      const b = base[it.n % 4], dir = V(apex.x - b.x, 0, apex.z - b.z).normalize(), sd = V(-dir.z, 0, dir.x).multiplyScalar(0.13);
      const up = V(0, 1, 0).add(V(b.x - centre.x, 0, b.z - centre.z).normalize().multiplyScalar(0.5));
      out.push(line([b.clone().add(sd), b.clone().sub(sd), lerp(b, 0.96).sub(sd.clone().multiplyScalar(0.25)), lerp(b, 0.96).add(sd.clone().multiplyScalar(0.25))], up, HIP, 0x5d6567));
    }
  }
}

/** The merged geometry of every smudge, sleeve and stone (vertex colours, one mesh). */
export function rockBarkGeometry(/** @type {ReturnType<typeof rockBarkPlan>} */ plan) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const g of plan.gates) gateParts(g, parts);
  for (const t of plan.trees) treeParts(t, parts);
  for (const k of plan.rocks) rockParts(k, parts);
  teaParts(plan.tea, parts);
  if (!parts.length) return new THREE.BufferGeometry();
  const prepared = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const out = mergeGeometries(prepared) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  for (const p of prepared) p.dispose();
  return out;
}

/** Adds the patches to a life object (hillpathlife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addRockAndBark(/** @type {{ group: THREE.Group, dispose: () => void }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const plan = rockBarkPlan(rockBarkLevel(ctx?.tier));
  if (!life.group || (!plan.gates.length && !plan.trees.length && !plan.rocks.length && !plan.tea.length)) return life;
  const geo = rockBarkGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hillpath:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    rockbark: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
