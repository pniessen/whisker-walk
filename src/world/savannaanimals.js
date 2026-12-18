// SUNSET SAVANNA (slice 2a): THE ANIMALS' SHAPES. Two drawings of each herd species, both one geometry shared by every animal of that species (an InstancedMesh draws them all):
//   near: a flat-shaded 3-D body (body, neck, head, four legs, tail and one thing that says the species), about 90 to 125 triangles, painted in vertex colours;
//   mid:  a flat side-view cut-out of 8 triangles (body, neck and head, two legs), turned to face the camera by the life (savannalife.js).
// No canvas, no Math.random. The animals face +z at yaw 0; a cut-out faces +x in its own plane. Shapes are in metres at full size.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from './hollowkit.js';

/** Each species' size and colours: body length, shoulder height, coat, belly/legs, head, and the mark that names it. */
export const LOOKS = Object.freeze({
  wildebeest: Object.freeze({ len: 1.7, h: 1.3, coat: 0x5a4d44, legs: 0x3a322c, head: 0x2e2824, mark: 0xd8cfc0 }),
  zebra: Object.freeze({ len: 1.8, h: 1.25, coat: 0xe6dfcf, legs: 0xcfc6b2, head: 0x6b6256, mark: 0x2a2622, midCoat: 0xa8a294, midLegs: 0x6e695f }), // (far off the stripes run together: the cut-out is the grey they average to)
  gazelle: Object.freeze({ len: 1.1, h: 0.85, coat: 0xc99a5c, legs: 0xe9d9bb, head: 0x9a6c3c, mark: 0x3a2a1c }),
});
/** The one 3-D body part: a box from its size and centre, painted. */
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ l, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, opts = {}) => paint(place(new THREE.BoxGeometry(w, h, l), x, y, z, opts), hex);
const horn = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ roll, /** @type {number} */ len) =>
  paint(place(new THREE.ConeGeometry(0.035, len, 3, 1), x, y, z, { roll, pitch: -0.5 }), hex);

/** The 3-D body of a species, standing on y = 0, facing +z, merged into one geometry (every part has position, normal, uv and colour). */
export function nearGeometry(/** @type {keyof typeof LOOKS} */ name) {
  const L = LOOKS[name], w = L.h * 0.34, legH = L.h * 0.5, bodyY = legH + L.h * 0.2;
  /** @type {THREE.BufferGeometry[]} */ const parts = [
    box(w, L.h * 0.42, L.len * 0.62, 0, bodyY, 0, L.coat), // the body
    box(w * 0.55, L.h * 0.4, L.len * 0.22, 0, bodyY + L.h * 0.2, L.len * 0.36, L.coat, { pitch: -0.5 }), // the neck, rising forward
    box(w * 0.6, L.h * 0.22, L.len * 0.3, 0, bodyY + L.h * 0.34, L.len * 0.52, L.head, { pitch: 0.28 }), // the head, dropped a little
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.1, legH + 0.04, 0.1, sx * w * 0.32, (legH + 0.04) / 2, sz * L.len * 0.22, L.legs)); // four legs
  parts.push(box(0.05, L.h * 0.3, 0.06, 0, bodyY - 0.02, -L.len * 0.33, L.head, { pitch: 0.2 })); // the tail
  if (name === 'wildebeest') {
    parts.push(box(w * 0.7, L.h * 0.16, L.len * 0.2, 0, bodyY - L.h * 0.1, L.len * 0.34, L.mark)); // the pale beard
    for (const s of [-1, 1]) parts.push(horn(s * 0.12, bodyY + L.h * 0.52, L.len * 0.5, L.mark, -s * 0.9, 0.3)); // the curved horns
  } else if (name === 'zebra') {
    for (const k of [-0.16, 0.16]) parts.push(box(w + 0.03, L.h * 0.43, 0.09, 0, bodyY, L.len * k, L.mark)); // the stripes
  } else {
    for (const s of [-1, 1]) parts.push(horn(s * 0.07, bodyY + L.h * 0.56, L.len * 0.5, L.mark, -s * 0.18, 0.34)); // the long horns
    parts.push(box(w * 0.9, 0.05, L.len * 0.6, 0, bodyY - L.h * 0.2, 0, L.legs)); // the pale belly
  }
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/** A flat triangle list into one geometry with colours: `tris` is [x, y, hex] corners, three to a triangle. */
function flat(/** @type {readonly (readonly [number, number, number])[]} */ tris) {
  const pos = new Float32Array(tris.length * 3), col = new Float32Array(tris.length * 3), c = new THREE.Color();
  tris.forEach(([x, y, hex], i) => { pos.set([x, y, 0], i * 3); c.setHex(hex); col.set([c.r, c.g, c.b], i * 3); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris.length * 2), 2));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tris.flatMap(() => [0, 0, 1])), 3));
  return g;
}
const quad = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ hex) => /** @type {[number, number, number][]} */ ([
  [x0, y0, hex], [x1, y0, hex], [x1, y1, hex], [x0, y0, hex], [x1, y1, hex], [x0, y1, hex]]);

/** The mid cut-out of a species: 8 triangles in the x-y plane, facing +x, at full size (a side view: body, neck and head, a front leg and a hind leg). */
export function midGeometry(/** @type {keyof typeof LOOKS} */ name) {
  const L = LOOKS[name], k = L.len, h = L.h, legTop = h * 0.5, legW = 0.11, coat = /** @type {{ midCoat?: number }} */ (L).midCoat ?? L.coat, legs = /** @type {{ midLegs?: number }} */ (L).midLegs ?? L.legs;
  const tris = /** @type {[number, number, number][]} */ ([
    ...quad(-k * 0.34, legTop - 0.05, k * 0.3, h * 0.86, coat), // the body
    [k * 0.2, h * 0.7, coat], [k * 0.34, h * 0.7, coat], [k * 0.46, h * 1.05, L.head], // the neck and the head
    [k * 0.34, h * 0.7, coat], [k * 0.58, h * 0.92, L.head], [k * 0.46, h * 1.05, L.head],
    ...quad(k * 0.18, 0, k * 0.18 + legW, legTop, legs), // the front leg
    ...quad(-k * 0.3, 0, -k * 0.3 + legW, legTop, legs), // the hind leg
  ]);
  return flat(tris);
}

/** A lone calf is the wildebeest's near body at this size. */
export const CALF_SCALE = 0.55;
