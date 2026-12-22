// THE LONG HILL: THE WALLS (beauty pass, landmark and walls). The tea house at the foot is the biggest built surface on the hill, and its plaster walls, doors, deck and plinth were blank. ONE merged non-casting mesh of
// real build, laid a hair off the faces under it (the material's polygon offset keeps it from flickering):
//   the plaster walls: a dark timber frame (corner posts, sill and head rails) with a lattice window, its sill ledge and a rain stain below it; a damp splash zone at the foot of every wall
//   the sliding doors: a wooden lattice (three upright and three cross bars) on each, timber posts between them and rails over and under
//   the veranda deck: boards of uneven width and tone, with dark gaps between them
//   the veranda posts stand on small stone feet; two stepping stones lead up to the deck from the yard
//   the plinth: stone courses (a joint along the middle and uneven block joints, none above another) and a mossy foot
//   the work bell's post stands on a small stone foot
// Why these: a small hill tea house is a timber frame with lime plaster between the posts, lattice sliding doors, a board veranda on stone feet and a dry stone plinth that goes green at the foot; it is what a real one carries.
// Nothing new is solid: no collider, no light, no perch, no word, no rope, no paper, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. LOW keeps every other piece (half), LITE (bare, rung 7 or more)
// none. Part of the lazy stage (hillpathstageb.js wraps the life slot with addWalls); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';
import { rockBarkLevel } from './hillpathrock.js';
import { quadMesh } from './hillpathgate.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number[][], number | number[], number[]]} Quad */

export const wallsLevel = rockBarkLevel;

const PLASTER = 0xe3d8bf, DARK = 0x4a3426, LATTICE = 0x7d5d40, WOOD = 0x7a5a3c, STONE = P.LOOK.stone, JOINT = 0x77715f, MOSS = 0x6b8256, GLASS = 0x2a211b, STAIN = 0xb9ad92, SPLASH = 0x9b8c70;
const RISE = 0.012;
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const toned = (/** @type {number} */ hex, /** @type {number} */ d) => new THREE.Color(hex).offsetHSL(d * 0.01, 0, d * 0.045).getHex();

// The tea house's faces: where the plaster body stands (stage b: x - 1.2 +- 1.8, z +- 2.2, y 0.35 to 2.45).
const T = P.TEAHOUSE, BX0 = T.x - 3.0, BX1 = T.x + 0.6, BZ0 = T.z - 2.2, BZ1 = T.z + 2.2, Y0 = 0.35, Y1 = 2.45, PX1 = T.x + T.w / 2;

/** A face of the plaster: `axis` the one it is perpendicular to, `at` where it stands, `out` which way it looks. rect(a0, a1, y0, y1, hex, lift) is a flat rectangle on it. */
const face = (/** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {1 | -1} */ out) => (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number | number[]} */ hex, lift = RISE) => {
  const c = at + out * lift;
  const pt = (/** @type {number} */ a, /** @type {number} */ y) => (axis === 'z' ? [a, y, c] : [c, y, a]);
  return /** @type {Quad} */ ([[pt(a0, y0), pt(a1, y0), pt(a1, y1), pt(a0, y1)], hex, axis === 'z' ? [0, 0, out] : [out, 0, 0]]);
};

/** A small block with no underside (five faces), the faces' colours the same. */
function block(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ hex) {
  return /** @type {Quad[]} */ ([
    [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], mix(hex, 0xffffff, 0.08), [0, 1, 0]],
    [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], hex, [0, 0, 1]],
    [[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], hex, [0, 0, -1]],
    [[[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], hex, [1, 0, 0]],
    [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], mix(hex, 0x000000, 0.1), [-1, 0, 0]],
  ]);
}

/** One wall of the plaster, seen from `out`: a timber frame, a damp foot, rain streaks hanging from the eave, and lattice windows each with a ledge and the stain below it. `a0` to `a1` is the wall along its face, `posts` and `windows` are where along it. */
function plasterWall(/** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {1 | -1} */ out, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number[]} */ posts, /** @type {number[]} */ windows, /** @type {Quad[][]} */ items) {
  const F = face(axis, at, out), hw = 0.5, wy0 = 1.0, wy1 = 2.0;
  items.push([F(a0, a1, Y0, 0.85, [SPLASH, SPLASH, PLASTER, PLASTER], 0.008)]); // the splash zone, damp earth fading up into the plaster
  for (const x of [a0 + 0.07, ...posts, a1 - 0.07]) items.push([F(x - 0.07, x + 0.07, Y0, Y1, DARK, 0.02)]); // the posts
  items.push([F(a0, a1, Y0, Y0 + 0.13, DARK, 0.02)]); // the sill rail
  items.push([F(a0, a1, Y1 - 0.13, Y1, DARK, 0.02)]); // the head rail
  for (const cx of windows) { // the lattice window: dark opening, frame, two bars, a ledge, the stain below
    items.push([F(cx - hw, cx + hw, wy0, wy1, GLASS, 0.014), F(cx - hw - 0.08, cx - hw, wy0 - 0.08, wy1 + 0.08, DARK, 0.026), F(cx + hw, cx + hw + 0.08, wy0 - 0.08, wy1 + 0.08, DARK, 0.026),
      F(cx - hw, cx + hw, wy1, wy1 + 0.08, DARK, 0.026), F(cx - hw, cx + hw, wy0 - 0.08, wy0, DARK, 0.026), F(cx - 0.17, cx - 0.13, wy0, wy1, LATTICE, 0.032), F(cx + 0.13, cx + 0.17, wy0, wy1, LATTICE, 0.032)]);
    const c0 = at, c1 = at + out * 0.13, w0 = cx - hw - 0.14, w1 = cx + hw + 0.14, lo = wy0 - 0.14, hi = wy0 - 0.08;
    items.push(block(axis === 'z' ? w0 : Math.min(c0, c1), axis === 'z' ? w1 : Math.max(c0, c1), axis === 'z' ? Math.min(c0, c1) : w0, axis === 'z' ? Math.max(c0, c1) : w1, lo, hi, mix(STONE, DARK, 0.3)));
    items.push([F(cx - 0.5, cx + 0.5, 0.45, lo, [PLASTER, PLASTER, STAIN, STAIN], 0.009)]);
  }
  for (let k = 0; k < 3; k++) { // rain streaks from the eave: soft, dark where the water leaves the roof and gone before the foot
    const x = a0 + 0.5 + (a1 - a0 - 1) * ((k + hash01(at, a0, 75 + k) * 0.7) / 3), len = 0.55 + hash01(x, at, 78) * 0.5;
    items.push([F(x - 0.09, x + 0.09, Y1 - 0.13 - len, Y1 - 0.13, [PLASTER, PLASTER, STAIN, STAIN], 0.009)]);
  }
}

/** The pieces: each is a little list of quads (never more than 14 triangles), in an order that keeps LOW (every other one) even over the whole house. Plain data, the same every time. */
export function wallsItems() {
  /** @type {Quad[][]} */ const items = [];
  const cx = (BX0 + BX1) / 2, cz = (BZ0 + BZ1) / 2;
  plasterWall('z', BZ1, 1, BX0, BX1, [cx - 1.0, cx + 1.0], [cx], items);
  plasterWall('z', BZ0, -1, BX0, BX1, [cx - 1.0, cx + 1.0], [cx], items);
  plasterWall('x', BX0, -1, BZ0, BZ1, [cz], [cz - 1.1, cz + 1.1], items); // the back wall, too: nothing is left blank
  const E = face('x', BX1, 1);
  const zs = [-1.7, 0, 1.7].map((d) => T.z + d);
  for (const z of zs) { // the sliding doors: a lattice of three uprights and three cross bars on each
    const fx = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ y0, /** @type {number} */ y1) => E(a0, a1, y0, y1, LATTICE, 0.04);
    items.push([-0.4, 0, 0.4].map((d) => fx(z + d - 0.02, z + d + 0.02, 0.5, 2.0)).concat([0.95, 1.4, 1.85].map((y) => fx(z - 0.6, z + 0.6, y - 0.02, y + 0.02))));
  }
  for (const z of [T.z - 0.85, T.z + 0.85]) items.push([E(z - 0.06, z + 0.06, Y0, Y1, DARK, 0.034)]); // the posts between the doors
  items.push([E(BZ0, BZ1, 2.0, Y1, DARK, 0.034)]); // the rail over them
  items.push([E(BZ0, BZ1, Y0, 0.5, DARK, 0.034)]); // and the rail under
  items.push([E(BZ0, BZ1, Y0, 0.9, [SPLASH, SPLASH, PLASTER, PLASTER], 0.008)]);
  // the veranda deck: boards of uneven width and tone, running east and west, with the deck's own colour left as the gap
  const dx0 = T.x + 0.62, dx1 = T.x + 2.98, dz0 = T.z - 2.28, dz1 = T.z + 2.28;
  for (let z = dz0, i = 0; z < dz1 - 0.1; i++) {
    const w = Math.min(0.24 + hash01(T.x, z, 71) * 0.2, dz1 - z), tone = (hash01(T.x + i, T.z, 72) - 0.5) * 2.4;
    const b = z + 0.015, e = z + w - 0.015;
    items.push([/** @type {Quad} */ ([[[dx0, 0.436, b], [dx1, 0.436, b], [dx1, 0.436, e], [dx0, 0.436, e]], toned(mix(WOOD, 0xc9a37a, 0.28), tone), [0, 1, 0]])]);
    z += w;
  }
  for (const dz of [-2.1, -0.7, 0.7, 2.1]) items.push(block(T.x + 2.9 - 0.16, T.x + 2.9 + 0.16, T.z + dz - 0.16, T.z + dz + 0.16, 0.43, 0.57, STONE)); // stone feet under the veranda posts
  items.push(block(PX1 - 0.01, PX1 + 0.5, T.z - 0.95, T.z + 0.95, 0, 0.2, toned(STONE, 0.6))); // the stepping stones up to the deck
  items.push(block(PX1 + 0.5, PX1 + 0.98, T.z - 0.6, T.z + 0.6, 0, 0.1, toned(STONE, -0.6)));
  // the plinth: two courses, the joints never one above another, and a green foot
  const faces = [{ f: face('x', PX1, 1), a0: T.z - T.d / 2, a1: T.z + T.d / 2, salt: 1 }, { f: face('z', T.z + T.d / 2, 1), a0: T.x - T.w / 2, a1: T.x + T.w / 2, salt: 2 }, { f: face('z', T.z - T.d / 2, -1), a0: T.x - T.w / 2, a1: T.x + T.w / 2, salt: 3 }];
  for (const { f, a0, a1, salt } of faces) {
    items.push([f(a0, a1, 0, 0.12, [MOSS, MOSS, STONE, STONE], 0.006)]);
    items.push([f(a0, a1, 0.168, 0.182, JOINT, 0.012)]);
    for (const [row, y0, y1] of /** @type {[number, number, number][]} */ ([[0, 0, 0.168], [1, 0.182, 0.35]])) {
      for (let a = a0 + 0.6 + hash01(salt, row, 73) * 0.7; a < a1 - 0.4; a += 0.9 + hash01(a, salt + row, 74) * 0.7) items.push([f(a - 0.008, a + 0.008, y0, y1, JOINT, 0.012)]);
    }
  }
  const bell = P.WORKBELL, by = terrainY(bell.x, bell.z);
  items.push(block(bell.x - 0.22, bell.x + 0.22, bell.z - 0.22, bell.z + 0.22, by, by + 0.2, STONE)); // the work bell's post stands on a stone foot
  return items;
}

const keep = (/** @type {string} */ level, /** @type {number} */ i) => level === 'high' || (level === 'low' && i % 2 === 0);

/** The pieces for a level: HIGH all, LOW every other, LITE none. */
export function wallsPlan(/** @type {string} */ level = 'high') {
  return { level, items: level === 'lite' ? [] : wallsItems().filter((_, i) => keep(level, i)) };
}

/** The merged geometry of the plan (vertex colours, one mesh). */
export function wallsGeometry(/** @type {ReturnType<typeof wallsPlan>} */ plan) {
  const q = quadMesh();
  for (const item of plan.items) for (const [c, hex, out] of item) q.quad(c, hex, out);
  return q.geometry();
}

/** Adds the walls to a life object (hillpathlife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addWalls(/** @type {{ group: THREE.Group, dispose: () => void }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const plan = wallsPlan(wallsLevel(ctx?.tier));
  if (!life.group || !plan.items.length) return life;
  const geo = wallsGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hillpath:walls';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    walls: mesh,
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
