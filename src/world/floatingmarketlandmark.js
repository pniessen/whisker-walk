// FLOATING MARKET: THE LANDMARK AND THE WALLS. The one thing this place is known for is the wooden bridge that arches over the canal, and the biggest built faces round it are the boats' grey roofs and the stilt houses' walls.
// The bridge gets what a plank footbridge really has: the deck laid as long planks in three tones with dark seams, cleats across the slope (a ramp needs them for a foot to grip), a thick fascia board along each side,
// a mid rail and a toe board between the posts, newel posts at both ends and the crown (faded red paint, a pyramid cap) and knee braces from the piers up to the beams. The scenery boats' roofs become lapped
// sheets in three tones, with a ridge pole and a hanging valance in a faded cloth colour (terracotta, sage or ochre). The stilt houses get a framed door, a window with a sill, lintel, two faded-paint shutters and a
// flower box, a ridge cap and a drip board under the eaves. Plain wood, tin and cloth of a warm wet-season riverbank (the design's kind of place); no stone, nothing sacred, no words. Look only: ONE merged
// non-casting mesh (one draw call), no collider, no light, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. LOW keeps every other piece (half), LITE (bare, rung 7 or
// more) none. Part of the lazy stage (floatingmarketstageb.js chains it after the bark pass); nothing here runs at start-up. Every piece lies on a surface that is already drawn (within 4 cm of it), so no path,
// collider, perch or door moves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './floatingmarketplan.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
export const LANDMARK = Object.freeze({ maxTriangles: 1500 });
const PX = 0, NX = 1, PY = 2, NY = 3, PZ = 4, NZ = 5; // BoxGeometry's face order
const PLANK = [0x8d6c48, 0xb08f66, 0x9a7a52]; // the deck's three tones
const SEAM = 0x4e3a26, RAIL = 0x6d5238, DARKW = 0x4a3524;
const RED = 0x9a4a38; // the newels' faded paint
const CLOTH = [0xc47a56, 0x7fae8c, 0xd9a441, 0xb86f6a]; // valances: terracotta, sage, ochre, rose
const SHUT = [0x6f9a8c, 0x8aa6b4, 0x9bb07a, 0xc08a5a]; // shutters' faded paint
const TIN = [0x797e82, 0x9aa0a3]; // roof sheets: darker, paler (the base is the plan's grey)

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function landmarkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** A box with only the listed faces (2 triangles each), centred at `local` in its own frame, painted `hex`, then pitched and moved like its frame. */
function part(/** @type {number[]} */ size, /** @type {number[]} */ faces, /** @type {V3} */ local, /** @type {number} */ hex, /** @type {V3} */ at, pitch = 0, yaw = 0) {
  const src = new THREE.BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  const pick = (/** @type {string} */ name, /** @type {number} */ n) => { const a = src.attributes[name].array, out = []; for (const f of faces) for (let i = f * 6 * n; i < (f + 1) * 6 * n; i++) out.push(a[i]); return new THREE.Float32BufferAttribute(out, n); };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pick('position', 3));
  g.setAttribute('normal', pick('normal', 3));
  g.setAttribute('uv', pick('uv', 2));
  src.dispose();
  g.translate(local[0], local[1], local[2]);
  return K.paint(K.place(g, at[0], at[1], at[2], { pitch, yaw }), hex, 0);
}

const SLOPE = Math.atan(P.BRIDGE.archPeak / P.CANAL.maxZ), RAMP = Math.hypot(P.CANAL.maxZ, P.BRIDGE.archPeak) - 0.06, TOP = 0.0095; // the ramp's tilt, its length along the slope, the deck's top in the ramp's own frame

/** The bridge, one ramp at a time (the plan's own straight ramps, bank to crown). `keep(i)` says which repeated pieces a LOW tier keeps. */
function bridge(/** @type {THREE.BufferGeometry[]} */ out, /** @type {(i: number) => boolean} */ keep, full = true) {
  const B = P.BRIDGE, hw = B.w / 2, h = P.CANAL.maxZ;
  let n = 0;
  for (const sg of [1, -1]) {
    const at = /** @type {V3} */ ([B.x, B.archPeak / 2, sg * h / 2]), pitch = sg * SLOPE;
    for (let k = 0; k < 8; k++) { // planks laid along the ramp, three tones, with a dark seam between them
      const x = -hw + 0.2 + k * 0.325 + 0.1625, tone = PLANK[(k + (sg > 0 ? 0 : 1)) % 3];
      if (k % 3 !== 1) out.push(part([0.3, 0.004, RAMP], [PY], [x, TOP + 0.0015, 0], tone, at, pitch));
    }
    if (full) for (let k = 0; k < 9; k++) out.push(part([0.026, 0.004, RAMP], [PY], [-hw + 0.2 + k * 0.325 - 0.0, TOP + 0.002, 0], SEAM, at, pitch));
    for (let c = 0; c < 17; c++) { // cleats across the slope, a hand-width apart, worn pale on top
      if (!keep(n++)) continue;
      const lz = -RAMP / 2 + 0.3 + c * 0.55 + (hash01(c, sg, 201) - 0.5) * 0.04;
      out.push(part([B.w - 0.22 - hash01(c, sg, 203) * 0.1, 0.034, 0.075], [PY, PZ, NZ], [(hash01(c, sg, 205) - 0.5) * 0.06, TOP + 0.017, lz], c % 4 === 0 ? 0x6e5236 : 0x866640, at, pitch));
    }
    for (const sx of [-1, 1]) {
      out.push(part([0.05, 0.34, RAMP], [PX + (sx < 0 ? 1 : 0), PY, NY], [sx * (hw + 0.07), -0.16, 0], DARKW, at, pitch)); // the fascia board down the deck's side
      if (full) out.push(part([0.05, 0.05, RAMP], [PY, PX, NX], [sx * hw, TOP + 0.45, 0], RAIL, at, pitch)); // the mid rail
      if (full) out.push(part([0.04, 0.12, RAMP], [PY, PX, NX], [sx * hw, TOP + 0.07, 0], 0x5e4630, at, pitch)); // the toe board
    }
  }
  for (const [z, y] of /** @type {[number, number][]} */ ([[-h, 0], [0, B.archPeak], [h, 0]])) for (const sx of [-1, 1]) { // newel posts: faded red, a pyramid cap
    if (!keep(n++)) continue;
    const x = B.x + sx * hw, c = /** @type {V3} */ ([x, y, z]);
    out.push(part([0.17, 1.3, 0.17], [PX, NX, PY, PZ, NZ], [0, 0.65, 0], RED, c));
    const cap = new THREE.ConeGeometry(0.13, 0.15, 4, 1, true); cap.rotateY(Math.PI / 4); cap.translate(0, 1.375, 0);
    out.push(K.paint(K.place(cap, x, y, z), 0x6d5238, 0));
  }
  const top = (/** @type {number} */ z) => P.bridgeY(z) - 0.2;
  for (const z of [-5.5, 5.5]) for (const sx of [-1, 1]) for (const d of [-1, 1]) { // knee braces from each pier up to the beam, towards the crown and the bank
    if (!keep(n++)) continue;
    const x = B.x + sx * (hw - 0.2), z2 = z + d * 1.1, dy = P.bridgeY(z2) - 0.36 - (top(z) - 0.5), len = Math.hypot(dy, 1.1 * d) ;
    out.push(part([0.09, 0.09, len], [PX, NX, PY, NY], [0, 0, 0], DARKW, /** @type {V3} */ ([x, (top(z) - 0.5 + P.bridgeY(z2) - 0.36) / 2, z + d * 0.55]), -Math.atan2(dy, 1.1 * d) * (d > 0 ? 1 : 1)));
  }
}

/** A scenery boat's roof (the stage's: two slopes of w - 0.1 by d / 2 + 0.15, 0.2 rad each way, 1.2 m over the deck): lapped sheets, a ridge pole and a hanging valance. */
function roof(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, w: number, d: number }} */ b, /** @type {number} */ i) {
  const top = P.BOAT.deck, W = b.w - 0.1, L = b.d / 2 + 0.15, cloth = CLOTH[i % CLOTH.length];
  for (const s of [-1, 1]) {
    const at = /** @type {V3} */ ([b.x, top + 1.2, b.z + s * b.d / 4]), pitch = s * 0.22, n = Math.floor(W / 0.55), sw = W / n;
    for (let k = 0; k < n; k++) if (k % 3 !== 1) out.push(part([sw - 0.02, 0.008, L - 0.04], [PY], [-W / 2 + (k + 0.5) * sw, 0.0285, 0], TIN[k % 3 === 0 ? 0 : 1], at, pitch));
    out.push(part([W + 0.04, 0.2, 0.025], [s > 0 ? PZ : NZ, NY], [0, -0.09, s * (L / 2 + 0.008)], cloth, at, pitch)); // the valance hangs from the eave
  }
  out.push(part([b.w - 0.04, 0.07, 0.1], [PY, PZ, NZ], [0, 0, 0], 0x5a4630, /** @type {V3} */ ([b.x, top + 1.2 + L / 2 * Math.sin(0.22) + 0.03, b.z]))); // the ridge pole
}

/** A stilt house's front (towards the canal, +z) and roof. */
function house(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ i) {
  const { x, z, s } = t, up = 1.3 * s, y0 = up + 0.06, zf = z + 0.9 * s + 0.03, frame = [0x7b4a3a, 0x5a4630, 0x8b6a45][i % 3], shut = SHUT[i % SHUT.length];
  const at = /** @type {V3} */ ([x, 0, zf]);
  const dx = -0.5 * s, dw = 0.55 * s, dh = 1.0 * s, wx = 0.6 * s, wy = y0 + 0.95 * s, ww = 0.55 * s, wh = 0.4 * s;
  for (const sg of [-1, 1]) out.push(part([0.07, dh + 0.05, 0.06], [PZ, sg > 0 ? NX : PX], [dx + sg * (dw / 2 + 0.035), y0 + dh / 2, 0], frame, at)); // the door's jambs
  out.push(part([dw + 0.18, 0.08, 0.07], [PZ, PY], [dx, y0 + dh + 0.06, 0.005], frame, at)); // its lintel
  out.push(part([ww + 0.2, 0.05, 0.12], [PZ, PY, NY], [wx, wy - wh / 2 - 0.03, 0.02], frame, at)); // the window's sill
  out.push(part([ww + 0.12, 0.06, 0.06], [PZ, PY], [wx, wy + wh / 2 + 0.04, 0], frame, at)); // its lintel
  for (const sg of [-1, 1]) {
    out.push(part([0.24 * s, wh + 0.04, 0.03], [PZ, sg > 0 ? PX : NX], [wx + sg * (ww / 2 + 0.17 * s), wy, 0.0], shut, at)); // the shutters, folded back flat on the wall
  }
  out.push(part([ww + 0.1, 0.12, 0.13], [PZ, PX, NX, PY], [wx, wy - wh / 2 - 0.12, 0.05], 0x6a4a30, at)); // a flower box under the sill
  out.push(part([ww + 0.06, 0.02, 0.1], [PY], [wx, wy - wh / 2 - 0.054, 0.05], hash01(i, 1, 207) < 0.5 ? 0x6d9a45 : 0x5f8f52, at)); // its leaves
  const base = up + 0.06 + 1.5 * s + 0.35 * s;
  out.push(part([2.9 * s, 0.09, 0.2], [PY, PZ, NZ], [0, 0, 0], 0x4a3524, /** @type {V3} */ ([x, base + 0.353 * s + 0.015, z]))); // the ridge cap
  for (const sg of [-1, 1]) out.push(part([2.8 * s, 0.12, 0.03], [sg > 0 ? PZ : NZ, NY], [0, -0.04, sg * 0.625 * s], 0x4a3524, /** @type {V3} */ ([x, base, z + sg * 0.5 * s]), sg * 0.6)); // the drip board under each eave
}

/** All the pieces, merged into one geometry (vertex colours). */
export function landmarkGeometry(/** @type {'high' | 'low' | 'lite'} */ level = 'high') {
  if (level === 'lite') return new THREE.BufferGeometry();
  const keep = level === 'low' ? (/** @type {number} */ i) => i % 2 === 1 : () => true;
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  bridge(parts, keep, level !== 'low');
  P.sceneryBoats().forEach((b, i) => { if (keep(i)) roof(parts, b, i); });
  P.stiltHouses().forEach((h, i) => { if (keep(i)) house(parts, h, i); });
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/** Adds the landmark and the walls to a life object by chaining dispose onto it. LITE adds nothing. */
export function addLandmark(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = landmarkLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const geo = landmarkGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'floatingmarket:landmark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    landmark: mesh,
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
