/** @import { StyleRow } from '../types/catmodel.js' */
import * as THREE from 'three';
import { ball } from './catball.js';

export const INNER_EAR = 0xe8a0a8;
export const EYE_COLORS = { siamese: 0x68a8d8, black: 0xd8b830, zeetoo: 0x4e9440, robbie: 0xb8b040, d2: 0xa8b040, digit: 0xa0a048, ribbonkit: 0x7ab8e0 };
// -----------------------------------------------------------------------------
// THE CAT FROM BEHIND (polish 1a, Task 5, 2026-11-02). The walk camera sees the
// cat from behind ~90% of the time, where it read as a plain lump.

// The whiskers' outer ends, out from the head's midline (head space).
export const WHISKER_REACH = 0.22;
// Where the pupil and the eye shine sit (head-space z): on the eye, not in
// front of it, so neither pokes out of the head's outline from the side.
export const EYE_PUPIL_Z = -0.183;
export const EYE_SHINE_Z = -0.183;
// A BLACK CAT'S FACE (polish-faces, 2026-11-06). Head, muzzle and cheeks were
// all one near-black matte (0x2a2a30 / 0x3a3a42 at roughness 0.9), so from the
// front the face was a flat silhouette with two eyes in it. A real black cat's
// face is read from the light ON the fur: a soft sheen on the muzzle and the
// whisker pads, glossy curves on the cheeks and the brow, and bright eyes with
// a catchlight. So, for a dark face only:
//   * muzzle and cheeks take a cool sheen tone, the belly lifted MUZZLE_LIFT of
//     the way to SHEEN_TINT, and a lower roughness, so the key light rolls a
//     highlight over the whisker pads. It stays a black cat's muzzle: the
//     catfaces test pins its luminance under STILL_BLACK.
//   * the skull is glossier (SKULL_ROUGH): the cheeks and the brow catch a rim
//     of the light, which gives the head its shape from the front.
//   * the eyes glow a little in their own colour (EYE_GLOW, a real cat's eyes
//     shine back at you) and are glassy; the catchlight is bigger and lit, so
//     it shows even at dusk.
// Material and colour only: no mesh, geometry or object is added, so the
// draw count and the build's Math.random draws are unchanged.
export const DARK_FACE = Object.freeze({
  MUZZLE_LIFT: 0.12, SHEEN_TINT: 0x9a9aac, MUZZLE_ROUGH: 0.6, SKULL_ROUGH: 0.74,
  EYE_GLOW: 0.32, EYE_ROUGH: 0.3, SHINE_SCALE: 1.35, SHINE_GLOW: 0.8,
});
// Near-black: the relative luminance (linear) under which a head counts as dark.
export const DARK_LUM = 0.06;
export const linLum = (/** @type {THREE.ColorRepresentation} */ hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
export const darkFace = (/** @type {StyleRow} */ s) => s.faceSheen ?? (linLum(s.points ? s.accent : s.base) < DARK_LUM && linLum(s.belly) < DARK_LUM);
// How dark the back of an ear is, as a share of its front (vertex colour on
// the ear's own colour): from behind, the ears read as ears, not as two more
// bumps of the same fur.
export const EAR_BACK_SHADE = 0.7;
// The ear cone (4 sides, as before), its back shaded by EAR_BACK_SHADE: a
// vertex-colour multiplier, so the material keeps the ear's own colour.
// cat-beauty B1: the ear is a THIN, broad-based shell with a flat face to the
// front. The 4-sided cone pointed a corner forward, so from the front each ear
// was a diamond pyramid with a ridge down its middle and the pink inner cone
// peeping out of one facet. Turned 45° it shows a face; EAR_SHAPE.depth thins
// it front to back and .width broadens its base, as a cat's ear is: a cupped
// triangle, not a horn. Same 4 sides, same triangles.
export const EAR_SHAPE = Object.freeze({ width: 1.12, depth: 0.55, innerDepth: 0.35, innerZ: -0.017 });
export function earGeometry(/** @type {number} */ r, /** @type {number} */ h) {
  const geo = new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4).scale(EAR_SHAPE.width, 1, EAR_SHAPE.depth);
  const n = geo.attributes.normal, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const t = Math.min(1, Math.max(0, (n.getZ(i) + 0.1) / 0.8));
    const k = 1 - (1 - EAR_BACK_SHADE) * t * t * (3 - 2 * t);
    col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
// -----------------------------------------------------------------------------
// COAT GENETICS ON THE FACE (cat-beauty, Tier A: colour only).
//
// Nose leather follows the coat: a seal point's seal, a brown tabby's brick
// red, a ginger's salmon pink, a blue's blue-grey; white, cream, silver and
// calico cats keep the pink, and so does a black (dark-faced) cat. The family
// cats keep the pink they were drawn with from their photos (FAMILY_NOSE).
// How far along the first tail link a pointed cat's root has eased from the
// rump's colour into the point colour (a share of the link; any other coat: 1).
export const TAIL_ROOT_EASE = Object.freeze({ points: 0.6 });
export const FAMILY_NOSE = new Set(['zeetoo', 'robbie', 'd2', 'digit']);
// realism 3/A2 (2026-11-15): pointMix 0.7 -> 0.42 and pointRough: a seal
// point's nose was nearly the colour of its mask and did not show.
export const NOSE = Object.freeze({ brick: 0xb0605a, salmon: 0xe2907e, blue: 0x7c6a74, pointMix: 0.42, pointRough: 0.5 });
// The mouth line (A1): the muzzle's own colour taken most of the way to a dark ink.
export const MOUTH = Object.freeze({ ink: 0x1c1214, mix: 0.72 });
/** @param {StyleRow} s @param {string | null} breed */ export function noseHex(s, breed) {
  if (s.nose != null) return s.nose;
  if (/** @type {Set<string | null>} */ (FAMILY_NOSE).has(breed)) return INNER_EAR; // breed is null for a style or look row
  // A black (dark-faced or dark-coated) cat keeps the pink nose (owner's
  // choice, 2026-11-11): a black nose on a black face is real, but it fails
  // the nose-contrast check (1.46 of 3) and makes the face harder to read. A
  // builder's black cat with Pointed marks keeps it too: the point-coloured
  // nose fell under that check where the pink one passed.
  if (darkFace(s) || linLum(s.base) < DARK_LUM) return INNER_EAR;
  if (s.points) return new THREE.Color(INNER_EAR).lerp(new THREE.Color(s.accent), NOSE.pointMix).getHex();
  const hsl = new THREE.Color(s.base).getHSL({ h: 0, s: 0, l: 0 });
  if (s.stripes) return hsl.h < 0.075 && hsl.s > 0.5 ? NOSE.salmon : NOSE.brick;
  if (hsl.s < 0.15 && hsl.l > 0.25 && hsl.l < 0.55) return NOSE.blue;
  return INNER_EAR;
}
// A pointed cat (Siamese, a builder's "Pointed") wears its colour as a MASK:
// over the muzzle, the whisker pads and round the eyes, connected to the dark
// ears, while the crown and the back of the head shade toward the body colour.
// It used to be the reverse (a dark hood round a pale snout), which reads as a
// bicolour, not a Siamese. The muzzle and cheeks take the point colour lifted a
// little toward the body (so the pads keep their shape in the light); the
// skull is vertex-painted from the mask at the face to POINT_MASK.back of the
// way to the body colour behind. Colour only: same meshes, same triangles.
export const POINT_MASK = Object.freeze({ face: 0.18, back: 0.55, from: -0.25, to: 0.75 });
export const faceHex = (/** @type {StyleRow} */ s) => (s.points ? new THREE.Color(s.accent).lerp(new THREE.Color(s.base), POINT_MASK.face).getHex() : s.belly);
// The mask's colour at a point of the skull's own geometry (radius r, before
// the skull's scale).
/** @param {StyleRow} s @param {number} x @param {number} y @param {number} z @param {number} r @param {THREE.Color} out */ export function pointMaskAt(s, x, y, z, r, out,
  back = new THREE.Color(s.accent).lerp(new THREE.Color(s.base), POINT_MASK.back), mask = new THREE.Color(s.accent)) {
  // -z is the face; the mask also runs low round the cheeks (y < 0)
  const front = -z / r, low = -y / r;
  const k = Math.min(1, Math.max(0, (Math.max(front, 0.6 * low + 0.2) - POINT_MASK.from) / (POINT_MASK.to - POINT_MASK.from)));
  return out.lerpColors(back, mask, k * k * (3 - 2 * k));
}
/** @param {ReturnType<typeof ball>} skull @param {StyleRow} s */ export function paintPointMask(skull, s) {
  const geo = skull.geometry, p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const mask = new THREE.Color(s.accent), back = new THREE.Color(s.accent).lerp(new THREE.Color(s.base), POINT_MASK.back), c = new THREE.Color();
  const r = geo.parameters.radius;
  for (let i = 0; i < p.count; i++) {
    // a snout vertex (realism 3/A2, appended to the sphere) takes the mask's shade of the skull under it
    const k = r / (Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || r);
    pointMaskAt(s, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k, r, c, back, mask);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  skull.material.color.setHex(0xffffff);
  skull.material.vertexColors = true;
}

// The full build's muzzle (cat-beauty B2), head space: the whisker pads (the
// cheek balls, r 0.065), the chin (the muzzle ball, r 0.09) and the nose leather
// (r 0.024), a little shield sat where the pads meet.
export const CAT_MUZZLE = Object.freeze({
  padAt: [0.046, -0.066, -0.178], padScale: [0.86, 0.8, 0.82],
  chinAt: [0, -0.085, -0.15], chinScale: [0.95, 0.62, 0.85],
  noseAt: [0, -0.022, -0.232], noseScale: [1.15, 0.72, 0.7],
});
