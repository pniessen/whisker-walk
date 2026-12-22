// The Long Hill, wild animals: THE BODIES. Three small animals drawn as rounded, painted bodies (vertex colours only: no texture, no light, nothing glowing), each ONE merged geometry
// that the driver (hillpathwild.js) instances. All face +z, stand on y 0, in metres at life size; the driver scales them up a little. Plain geometry: no clock, no random number (the warts and
// mottling come from a hash of the position). About 400 triangles for the toad, 220 for the skink and 270 for the mouse.
//   toad  (Bufo japonicus):        squat, warty, brown, the broad head with the golden horizontal-pupilled eyes and the long glands behind them, cream belly, folded hind legs.
//   skink (Plestiodon japonicus):  a long smooth lizard, the pale lines down a dark back, the young one's blue tail, four small legs.
//   mouse (Apodemus speciosus):    the large Japanese field mouse: warm brown, cream belly, big round ears, bright dark eyes, a pink nose, a long tail.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = new THREE.Color(), C2 = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A blend of two colours (hex), `t` 0 to 1. Returns a shared colour: read it at once. */
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => C.setHex(a).lerp(C2.setHex(b), clamp01(t));
/** A steady 0..1 noise of a position: the mottling and the warts (no random number). */
const noise = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.Color} Tint */

/** Paints a placed geometry per vertex (a colour from where the vertex is and which way it faces) and darkens it toward the ground, so the animal sits down into the grass. */
function paintWith(/** @type {THREE.BufferGeometry} */ geo, /** @type {Tint} */ tint) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = tint(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i)), ao = 0.7 + 0.3 * clamp01(pos.getY(i) / 0.03);
    col[i * 3] = c.r * ao; col[i * 3 + 1] = c.g * ao; col[i * 3 + 2] = c.b * ao;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** An ellipsoid of radius r, scaled (sx, sy, sz), turned (yaw about y after pitch/roll), centred at (x, y, z), painted by `tint`. */
function blob(/** @type {number} */ r, /** @type {number} */ ws, /** @type {number} */ hs, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ [sx, sy, sz], /** @type {Tint} */ tint, { yaw = 0, pitch = 0, roll = 0 } = {}) {
  const g = new THREE.SphereGeometry(r, ws, hs);
  g.scale(sx, sy, sz);
  if (roll) g.rotateZ(roll);
  if (pitch) g.rotateX(pitch);
  if (yaw) g.rotateY(yaw);
  g.translate(x, y, z);
  return paintWith(g, tint);
}
const flat = (/** @type {number} */ hex) => /** @type {Tint} */ (() => C.setHex(hex));
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };

/** A tube along z through rings [z, radius, x, y] with `sides` sides, flattened by `flatten` (height / width), painted by `tint(angle from the top, ring index, ring count)`. Closed at both ends by the tiny end rings. */
function loft(/** @type {number[][]} */ rings, /** @type {number} */ sides, /** @type {number} */ flatten, /** @type {(a: number, k: number, n: number) => THREE.Color} */ tint) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  rings.forEach(([z, r, cx, cy], k) => {
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2; // 0 = the top, going round
      pos.push(cx + Math.sin(a) * r, cy + Math.cos(a) * r * flatten, z);
      const c = tint(a, k, rings.length);
      col.push(c.r, c.g, c.b);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < sides; j++) {
    const a = k * sides + j, b = k * sides + ((j + 1) % sides), c = (k + 1) * sides + j, d = (k + 1) * sides + ((j + 1) % sides);
    idx.push(a, b, c, b, d, c); // (the rings run from +z to -z here, so this winding faces outward)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

// ---- the Japanese toad ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const TOAD = Object.freeze({ back: 0x7c6a48, flank: 0x94805a, dark: 0x4b3d2a, belly: 0xd9cca6, gland: 0x8a6a48, gold: 0xcfa83a, pupil: 0x16120c, wart: 0x58462f, foot: 0x8c7a56 });
export function toadGeometry() {
  /** @type {Tint} */
  const skin = (x, y, z, nx, ny) => {
    const belly = clamp01((-ny - 0.2) / 0.3), top = mix(TOAD.flank, TOAD.back, clamp01((ny + 0.1) / 0.6)).clone();
    const blotch = clamp01((noise(Math.round(x * 40), Math.round(y * 40), Math.round(z * 40)) - 0.5) * 4) * clamp01(ny + 0.2);
    top.lerp(C2.setHex(TOAD.dark), blotch * 0.95);
    return C.copy(top).lerp(C2.setHex(TOAD.belly), belly);
  };
  /** @type {Tint} */
  const eye = (x, y, z, nx, ny, nz) => (ny > 0.5 ? C.setHex(TOAD.back) : nz > 0.5 && Math.abs(ny) < 0.3 ? C.setHex(TOAD.pupil) : C.setHex(TOAD.gold));
  /** @type {Tint} */
  const lip = (x, y, z, nx, ny) => C.setHex(0x3a2f22).lerp(C2.setHex(TOAD.belly), clamp01((-ny - 0.3) * 1.5));
  const parts = [
    blob(0.1, 9, 6, 0, 0.075, 0, [1, 0.72, 1.25], skin), // the squat body
    blob(0.07, 8, 5, 0, 0.108, 0.118, [1.25, 0.7, 0.95], skin), // the broad head, its chin pale
    blob(0.03, 5, 3, 0, 0.094, 0.126, [2.3, 0.11, 2.1], lip), // the wide mouth: a dark seam round the front of the head
  ];
  for (const sx of [-1, 1]) {
    parts.push(blob(0.026, 5, 4, sx * 0.046, 0.152, 0.118, [1, 1, 1], eye)); // a bulging golden eye with a flat dark pupil, its lid brown
    parts.push(blob(0.027, 4, 3, sx * 0.064, 0.134, 0.035, [0.55, 0.5, 1.7], skin, { yaw: sx * 0.25 })); // the long gland behind it
    parts.push(blob(0.055, 5, 4, sx * 0.09, 0.055, -0.045, [0.7, 0.95, 1.4], skin)); // a folded hind thigh
    parts.push(blob(0.03, 5, 4, sx * 0.105, 0.014, 0.02, [1.0, 0.65, 1.7], skin)); // the long hind foot
    parts.push(blob(0.017, 4, 3, sx * 0.052, 0.035, 0.112, [0.8, 2.1, 0.8], skin)); // a front leg, propped
    parts.push(blob(0.02, 5, 3, sx * 0.054, 0.01, 0.128, [1.2, 0.75, 1.4], skin)); // its foot
  }
  return merged(parts);
}

// ---- the Japanese five-lined skink ---------------------------------------------------------------------------------------------------------------------------------------------------
const SKINK = Object.freeze({ dark: 0x3d2f22, stripe: 0xcdb97a, top: 0xb59a60, belly: 0xe6dcb8, blue: 0x3b78c4, blueBelly: 0x86b4de, bead: 0x120d0a, foot: 0x7a6446 });
export function skinkGeometry() {
  // [z, radius, x (an S-curve: a lizard at rest is never straight), y]: nose, head, neck, shoulders, body, hips, tail ...
  const prof = [[0.125, 0.006], [0.11, 0.016], [0.085, 0.02], [0.06, 0.017], [0.03, 0.026], [-0.005, 0.033], [-0.05, 0.033], [-0.095, 0.025], [-0.16, 0.014], [-0.26, 0.003]];
  const rings = prof.map(([z, r]) => [z, r, 0.02 * Math.sin((z + 0.12) * 17) * clamp01((0.1 - z) * 6), r * 0.8]);
  const LINE = [SKINK.top, SKINK.dark, SKINK.stripe, 0x5a4630, SKINK.belly, 0x5a4630, SKINK.stripe, SKINK.dark]; // round the ring from the top: the pale back line, dark, the pale side line, brown, the belly
  const body = loft(rings, 8, 0.8, (a, k) => {
    const j = Math.round((a / (Math.PI * 2)) * 8) % 8, tail = clamp01((k - 5.6) / 2.2); // from the hips back: the young one's blue tail
    return C.setHex(LINE[j]).lerp(C2.setHex(j === 4 ? SKINK.blueBelly : SKINK.blue), tail);
  });
  const parts = [body];
  for (const sx of [-1, 1]) {
    parts.push(blob(0.0055, 4, 3, sx * 0.0135, 0.0235, 0.093, [1, 1, 1], flat(SKINK.bead))); // a bright bead of an eye
    for (const [z, k] of [[0.03, 1], [-0.07, 1.15]]) { // four small legs, each bent out and down to a foot
      const up = new THREE.CylinderGeometry(0.0065, 0.008, 0.032, 4, 1, true);
      up.rotateZ(sx * 1.15); up.translate(sx * 0.036, 0.016, z * k);
      const lo = new THREE.CylinderGeometry(0.0035, 0.005, 0.028, 4, 1, true);
      lo.rotateX(1.0); lo.translate(sx * 0.052, 0.008, z * k + 0.012);
      parts.push(paintWith(up, flat(SKINK.foot)), paintWith(lo, flat(SKINK.foot)));
    }
  }
  return merged(parts);
}

// ---- the large Japanese field mouse ----------------------------------------------------------------------------------------------------------------------------------------------------
const MOUSE = Object.freeze({ back: 0x8f633b, stripe: 0x6d4a2c, flank: 0xb88a58, belly: 0xe9dec2, ear: 0xc99884, nose: 0xd9a08c, pink: 0xe0b6a4, bead: 0x120d0a, tail: 0xb08a68 });
export function mouseGeometry() {
  /** @type {Tint} */
  const fur = (x, y, z, nx, ny) => {
    const belly = clamp01((-ny - 0.05) / 0.35), stripe = clamp01((ny - 0.75) / 0.2);
    C.setHex(MOUSE.flank).lerp(C2.setHex(MOUSE.back), clamp01((ny + 0.1) / 0.6)).lerp(C2.setHex(MOUSE.stripe), stripe * 0.6);
    return C.lerp(C2.setHex(MOUSE.belly), belly);
  };
  /** @type {Tint} */
  const ear = (x, y, z, nx, ny, nz) => C.setHex(MOUSE.ear).lerp(C2.setHex(MOUSE.back), clamp01((ny - 0.6) * 1.2) * (nz < 0 ? 1 : 0));
  /** @type {Tint} */
  const face = (x, y, z, nx, ny) => C.setHex(MOUSE.flank).lerp(C2.setHex(MOUSE.back), clamp01(ny * 1.4)).lerp(C2.setHex(MOUSE.belly), clamp01((-ny - 0.1) / 0.4));
  const parts = [
    blob(0.055, 8, 5, 0, 0.052, 0.05, [0.95, 0.9, 1.35], fur), // the rounded body
    blob(0.04, 5, 3, 0, 0.042, 0.0, [1.15, 1, 1.1], fur), // the haunch
    blob(0.032, 6, 4, 0, 0.074, 0.118, [0.9, 0.9, 1.15], face), // the head
  ];
  const snout = new THREE.ConeGeometry(0.019, 0.034, 5);
  snout.rotateX(Math.PI / 2); snout.translate(0, 0.07, 0.15);
  parts.push(paintWith(snout, flat(MOUSE.flank)), blob(0.0075, 4, 3, 0, 0.07, 0.171, [1, 1, 1], flat(MOUSE.nose))); // a short snout and its pink nose
  for (const sx of [-1, 1]) {
    parts.push(blob(0.0052, 4, 3, sx * 0.021, 0.085, 0.138, [1, 1, 1], flat(MOUSE.bead))); // a bright dark eye
    parts.push(blob(0.021, 4, 3, sx * 0.026, 0.101, 0.098, [1, 1.2, 0.3], ear, { roll: -sx * 0.35 })); // a big round ear
    parts.push(blob(0.011, 4, 3, sx * 0.022, 0.011, 0.105, [1, 0.8, 1.3], flat(MOUSE.pink))); // a front paw
    parts.push(blob(0.013, 4, 3, sx * 0.027, 0.008, 0.012, [0.9, 0.55, 2], flat(MOUSE.pink))); // a hind foot
  }
  // a long thin tail, trailing back and curling up at the tip
  const tail = [[-0.03, 0.011, 0, 0.02], [-0.08, 0.009, 0.006, 0.01], [-0.13, 0.0065, -0.008, 0.012], [-0.18, 0.0045, 0.004, 0.026], [-0.215, 0.002, 0.004, 0.05]];
  parts.push(loft(tail, 4, 1, () => C.setHex(MOUSE.tail)));
  return merged(parts);
}

export const BODIES = Object.freeze({ toad: toadGeometry, skink: skinkGeometry, mouse: mouseGeometry });
