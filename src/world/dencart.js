// The Travelling Cart's den pieces (src/cart.js): small, low things (none over half a metre, so any spot is fine, the camera wedge
// included), each a few plain shapes from a table. A part is [shape, size, [x, y, z], colour, scale?]: 'cyl' [rTop, rBot, h] (and 'cylx', lying along x),
// 'box' [w, h, d], 'sph' [r] (scale squashes it), 'tor' [R, r]. The collider is a small round one, never a perch.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';

/** @type {Record<Shape, (s: number[]) => THREE.BufferGeometry>} */
const GEO = {
  cyl: ([a, b, h]) => new THREE.CylinderGeometry(a, b, h, 10),
  cylx: ([a, b, h]) => new THREE.CylinderGeometry(a, b, h, 10).rotateZ(Math.PI / 2), // lying along x
  cylz: ([a, b, h]) => new THREE.CylinderGeometry(a, b, h, 10).rotateX(Math.PI / 2), // lying along z (the Playroom's tunnels)
  box: ([w, h, d]) => new THREE.BoxGeometry(w, h, d),
  sph: ([r]) => new THREE.SphereGeometry(r, 9, 6),
  tor: ([R, r]) => new THREE.TorusGeometry(R, r, 6, 14).rotateX(Math.PI / 2),
};
/** @typedef {'cyl' | 'cylx' | 'cylz' | 'box' | 'sph' | 'tor'} Shape */
/** @param {Shape} shape @param {number[]} size @param {number[]} at @param {number} colour @param {number[]} [scale] */
const P = (shape, size, at, colour, scale) => ({ shape, size, at, colour, scale });

export const CART_DEN_LOOKS = Object.freeze({
  mossbed: { r: 0.55, parts: [P('tor', [0.46, 0.18], [0, 0.17, 0], 0x6aa04e), P('cyl', [0.42, 0.42, 0.1], [0, 0.07, 0], 0x4f7a3c), P('sph', [0.1], [0.2, 0.34, 0.1], 0xe8f2b8)] },
  pondbowl: { r: 0.5, parts: [P('cyl', [0.45, 0.4, 0.2], [0, 0.1, 0], 0xb8a890), P('cyl', [0.38, 0.38, 0.02], [0, 0.19, 0], 0x6ab8d8), P('cyl', [0.12, 0.12, 0.02], [0.1, 0.205, 0.05], 0x4f9a4a), P('sph', [0.05], [0.12, 0.23, 0.04], 0xf2a0c0)] },
  featherrug: { r: 0.6, parts: [P('cyl', [0.6, 0.6, 0.03], [0, 0.015, 0], 0xe8d8b8), P('cyl', [0.4, 0.4, 0.035], [0, 0.02, 0], 0xd8603a), P('cyl', [0.2, 0.2, 0.04], [0, 0.025, 0], 0x3f9e8a)] },
  catnippot: { r: 0.3, parts: [P('cyl', [0.2, 0.15, 0.22], [0, 0.11, 0], 0xc8683a), P('sph', [0.22], [0, 0.32, 0], 0x5faa4a, [1, 0.7, 1]), P('sph', [0.12], [0.12, 0.38, 0.06], 0x7acc5a)] },
  paperlantern: { r: 0.3, parts: [P('cyl', [0.15, 0.2, 0.04], [0, 0.02, 0], 0x4a3a2a), P('cyl', [0.24, 0.24, 0.34], [0, 0.22, 0], 0xf6c860), P('cyl', [0.26, 0.26, 0.03], [0, 0.4, 0], 0xc83a2a)] },
  boxfort: { r: 0.55, parts: [P('box', [0.9, 0.46, 0.7], [0, 0.23, 0], 0xc8a068), P('box', [0.34, 0.3, 0.04], [0, 0.17, -0.355], 0x3a2a1a), P('box', [0.5, 0.04, 0.04], [0.1, 0.47, 0.2], 0xe0c088)] },
  boatbed: { r: 0.6, parts: [P('box', [1.0, 0.2, 0.55], [0, 0.1, 0], 0x8a5a32), P('box', [0.86, 0.1, 0.4], [0, 0.22, 0], 0xf0e4c8), P('box', [0.2, 0.36, 0.5], [0.5, 0.18, 0], 0x6a4222), P('box', [0.04, 0.36, 0.04], [-0.3, 0.3, 0], 0x4a3a2a)] },
  yarnheap: { r: 0.4, parts: [P('sph', [0.22], [0, 0.2, 0], 0xd8506a), P('sph', [0.17], [0.28, 0.15, 0.1], 0xf2c14e), P('sph', [0.15], [-0.2, 0.13, 0.2], 0x4fa8c8)] },
  sunstool: { r: 0.35, parts: [P('cyl', [0.3, 0.3, 0.08], [0, 0.34, 0], 0xf2c14e), P('cyl', [0.05, 0.05, 0.3], [0.2, 0.15, 0], 0x7a5230), P('cyl', [0.05, 0.05, 0.3], [-0.2, 0.15, 0], 0x7a5230), P('cyl', [0.05, 0.05, 0.3], [0, 0.15, 0.2], 0x7a5230), P('cyl', [0.05, 0.05, 0.3], [0, 0.15, -0.2], 0x7a5230)] },
  pawmat: { r: 0.5, parts: [P('box', [0.9, 0.03, 0.6], [0, 0.015, 0], 0x7a6aa8), P('sph', [0.1], [0, 0.04, 0.08], 0xf0e8f8, [1, 0.3, 1]), ...[-0.17, -0.06, 0.06, 0.17].map((x) => P('sph', [0.045], [x, 0.04, -0.1], 0xf0e8f8, [1, 0.3, 1]))] },
  shellbox: { r: 0.35, parts: [P('box', [0.5, 0.2, 0.34], [0, 0.1, 0], 0xf0d8c0), P('sph', [0.26], [0, 0.2, 0], 0xf6b8a0, [1, 0.45, 0.7]), P('sph', [0.05], [0, 0.34, -0.02], 0xfff4e0)] },
  starpillow: { r: 0.4, parts: [P('box', [0.55, 0.14, 0.55], [0, 0.07, 0], 0x2a3a78), ...[0, 1, 2, 3].map((i) => P('sph', [0.07], [Math.cos(i * 1.6) * 0.15, 0.16, Math.sin(i * 1.6) * 0.15], 0xffe27a, [1, 0.5, 1]))] },
  acornbasket: { r: 0.4, parts: [P('cyl', [0.34, 0.26, 0.26], [0, 0.13, 0], 0xb88a4a), P('sph', [0.08], [-0.12, 0.3, 0], 0x8a5a2a), P('sph', [0.08], [0.1, 0.31, 0.06], 0xa8743a), P('sph', [0.08], [0, 0.3, -0.12], 0x8a5a2a)] },
  hollowlog: { r: 0.6, parts: [P('cylx', [0.24, 0.24, 0.95], [0, 0.24, 0], 0x8a5a32), P('cylx', [0.16, 0.16, 0.97], [0, 0.24, 0], 0x2a1a10), P('cylx', [0.245, 0.245, 0.02], [-0.47, 0.24, 0], 0xc8a068)] },
  mushroomseat: { r: 0.4, parts: [P('cyl', [0.12, 0.16, 0.22], [0, 0.11, 0], 0xf0e8d0), P('sph', [0.36], [0, 0.26, 0], 0xd8403a, [1, 0.55, 1]), P('sph', [0.05], [0.14, 0.43, 0.08], 0xfff4e0), P('sph', [0.05], [-0.12, 0.42, -0.12], 0xfff4e0)] },
  hammockbed: { r: 0.6, parts: [P('box', [1.0, 0.04, 0.55], [0, 0.26, 0], 0x4fa8a0), P('cyl', [0.04, 0.04, 0.5], [-0.55, 0.25, 0], 0x7a5230), P('cyl', [0.04, 0.04, 0.5], [0.55, 0.25, 0], 0x7a5230), P('box', [0.5, 0.08, 0.35], [0, 0.32, 0], 0xf0e4c8)] },
});
export const CART_DEN_PARTS = Object.freeze(Object.fromEntries(Object.entries(CART_DEN_LOOKS).map(([id, l]) => [id, l.parts.length])));

/** One piece from a look table row ({ r, parts }, the format above; the Playroom's pieces use it too), stood at a spot. */
/** @param {{ r: number, parts: ReturnType<typeof P>[], perch?: number }} look @param {{ x: number, z: number }} spot */
export function buildLook(look, spot) {
  const g = new THREE.Group();
  for (const p of look.parts) {
    const m = new THREE.Mesh(GEO[p.shape](p.size), litMaterial(p.colour));
    m.position.set(p.at[0], p.at[1], p.at[2]);
    if (p.scale) m.scale.set(p.scale[0], p.scale[1], p.scale[2]);
    g.add(m);
  }
  g.position.set(spot.x, 0, spot.z);
  return { mesh: g, collider: { x: spot.x, z: spot.z, r: look.r } };
}
/** The builder for one cart piece, for world/den.js's BUILDERS. @param {string} id */
const make = (id) => (/** @type {{ x: number, z: number }} */ spot) => buildLook(/** @type {Record<string, { r: number, parts: ReturnType<typeof P>[] }>} */ (CART_DEN_LOOKS)[id], spot);
export { P as lookPart };
export const CART_DEN_BUILDERS = Object.freeze(Object.fromEntries(Object.keys(CART_DEN_LOOKS).map((/** @type {string} */ id) => [id, make(id)])));
