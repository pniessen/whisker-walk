// GRANITE VALLEY, BIG PLANTS: the six giants of the grove (big, red-barked conifers of the Sierra's mid slopes, in the way of a giant sequoia: a thick fluted trunk, bare for half its height, a dark crown on top).
// The trunk (giantTrunk, drawn by granitestageb.js with the rest of the place) is a fluted, furrowed shaft that flares at the foot; the crown is the shared nature kit's conifer, placed and
// coloured and placed in granitegiantlife.js (loaded with the life stage, so the kit never joins the place alone). Seeded only (hash01), no collider and no light of its own: the trunks keep the grove's colliders (graniteplan.js).
import * as THREE from 'three';
import * as P from './graniteplan.js';
import { hash01 } from './hashmath.js';
import * as K from './hollowkit.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SIDES = 16; // flutes: every second one is a groove
const RIDGE = 0x9c5436, GROOVE = 0x47231a, CHAR = 0x3a2218, SUN = 0xae6642;
const _a = new THREE.Color(), _b = new THREE.Color();

/** The giant's trunk as one painted, non-indexed piece (position, normal, uv, colour: it merges with the kit's other painted geometry). Radius never passes 1.3 r (the foot is 1.24 r, plus a little jitter): the grove's collider is 1.3 r. */
export function giantTrunk(/** @type {{ x: number, z: number, r: number, h: number }} */ g) {
  const ys = [0, 3.2, g.h * 0.5, g.h * 0.78, g.h], ks = [1.24, 1.08, 1.0, 0.8, 0.62];
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const vert = (/** @type {number} */ ring, /** @type {number} */ jj) => {
    const j = jj % SIDES; // the last side closes on the first: same vertex, no seam
    const groove = j % 2 === 1, jit = (hash01(g.x + j, g.z + ring, 21) - 0.5) * 0.09, depth = (groove ? 0.15 : 0) * (1 - ring * 0.12);
    const a = (j / SIDES) * Math.PI * 2 + ring * 0.07 + Math.sin(j * 2.3 + g.x) * 0.05; // a slow twist, like the grain of a real trunk
    const r = g.r * ks[ring] * (1 - depth + jit);
    pos.push(g.x + Math.cos(a) * r, ys[ring], g.z + Math.sin(a) * r);
    _a.setHex(groove ? GROOVE : RIDGE);
    _a.lerp(_b.setHex(SUN), (ring / 4) * 0.5 * (groove ? 0.4 : 1)); // paler and warmer higher up, where the sun gets in
    if (ring === 0) _a.lerp(_b.setHex(CHAR), 0.4); // the scorched foot
    if (ring === 1) _a.lerp(_b.setHex(CHAR), 0.08);
    _a.offsetHSL((hash01(g.x, g.z, j + ring * 17) - 0.5) * 0.012, 0, (hash01(g.z, g.x, j * 3 + ring) - 0.5) * 0.06);
    col.push(_a.r, _a.g, _a.b);
  };
  const tri = (/** @type {number[][]} */ t) => t.forEach(([ring, j]) => vert(ring, j));
  for (let s = 0; s < 4; s++) {
    for (let j = 0; j < SIDES; j++) {
      tri([[s, j], [s + 1, j], [s, j + 1]]); // (a, c, b) and (b, c, d): outward
      tri([[s, j + 1], [s + 1, j], [s + 1, j + 1]]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** The kit's seed for the crowns, and which giants it leaves out on this setting (LOW keeps about half by the kit's own rule: hash01 of the place with seed + 91; LITE keeps none). Those keep the old three cones, so every giant has a crown everywhere. */
export const KIT_SEED = 2;
export function giantsWithoutKitCrown(/** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'high') return [];
  return P.GROVE.filter((g) => tier === 'lite' || !(hash01(g.x, g.z, KIT_SEED + 91) < 0.5));
}

/** The old crown (three stacked cones, painted) for the given giants, as one non-indexed painted piece; null when there are none. */
export function oldCrownGeometry(/** @type {{ x: number, z: number, h: number }[]} */ list) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  list.forEach((g, i) => {
    [[g.h - 1.5, 4.4, 8], [g.h + 3.2, 3.3, 7], [g.h + 7, 2.1, 6]].forEach(([y, r, h], k) => parts.push(K.paint(K.place(new THREE.ConeGeometry(r, h, 8, 1, true), g.x, y, g.z), 0x2d5a36, i * 0.2 + k * 0.15)));
  });
  return parts.length ? mergeGeometries(parts) : null;
}

/** One crown per giant, on the trunk's top half: { x, z, y, scale, yaw }. A crown is 5 m at scale 1, tiers from 0.9 m up, so the top lands a little above the trunk's. */
export function giantPlacements() {
  return P.GROVE.map((g) => ({ x: g.x, z: g.z, y: g.h * 0.47, scale: (g.h * 0.53 + 7) / 5 * (0.94 + hash01(g.x, g.z, 7) * 0.12), yaw: hash01(g.x, g.z, 8) * 6.283 }));
}
