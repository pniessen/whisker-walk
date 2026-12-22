// THE ZINC QUAYS: THE FAR ROW OF HOUSES (beauty pass, far view, round 2). The north skyline as separate tall town houses of uneven height: cream stone fronts in haze, rows of tall windows with a stone band at
// the balcony floors, a steep blue-grey zinc mansard with a shallow top and a row of chimneys, a lit front and a darker side. Far out of bounds (z -112 to -86), tall enough (17 to 26 m with the roof) to stand clear above the
// four hill rings, each turned to face the walk. One flat-shaded unlit geometry (vertex colours, no texture, no light), seeded by hash01 only, about 1,000 triangles. Part of the lazy stage (parisfar.js calls it).
import * as THREE from 'three';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

export const HOUSES = 12; // separate houses along the north, left to right
const HAZE = new THREE.Color(0xf3e0b8); // the horizon's own colour
const STONE = [0xe8d9b8, 0xd4c4a6, 0xe9decb, 0xd0c6b4, 0xdfc8a8, 0xe3d6bc], ZINC = [0x6c7d90, 0x62748a, 0x77889a, 0x6a7a8c], PANE = 0x6f7886, BAND = 0xc4b698, CHIM = 0xb09684;
const FLOOR = 3.3;
const _c = new THREE.Color();

/** Collects flat quads and triangles with their own colours; `quad` takes four corners in order round the face. */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {(a: number[], b: number[], c: number[], hex: number, haze: number, shade?: number) => void} */
  const tri = (a, b, c, hex, haze, shade = 1) => {
    _c.setHex(hex).multiplyScalar(shade).lerp(HAZE, haze);
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(_c.r, _c.g, _c.b); }
  };
  return { pos, col, tri, quad(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number} */ hex, /** @type {number} */ haze, shade = 1) { tri(a, b, c, hex, haze, shade); tri(a, c, d, hex, haze, shade); } };
}

/** One house, facing +z, centred on x 0, foot at y 0: eaves height h, width w, depth d. Windows sit a hand off the front, so they never z-fight. */
function house(/** @type {ReturnType<typeof sink>} */ s, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ haze) {
  const d = w * 0.55, x0 = -w / 2, x1 = w / 2, z1 = d / 2, z0 = -d / 2, stone = STONE[(i * 5 + 1) % STONE.length], zinc = ZINC[(i + 1) % ZINC.length];
  const m = Math.max(4, Math.round(h * 0.3)), top = h + m, inset = m * 0.55, deck = 1.2; // the mansard: steep sides, then a shallow top
  s.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], stone, haze); // the front
  s.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], stone, haze, 0.84); // the side toward the next house
  s.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], stone, haze, 0.84);
  s.quad([x0 - 0.3, h, z1 + 0.3], [x1 + 0.3, h, z1 + 0.3], [x1 - inset, top, z1 - inset], [x0 + inset, top, z1 - inset], zinc, haze * 0.8); // the mansard: front, then two cheeks
  s.tri([x1 + 0.3, h, z1 + 0.3], [x1 - inset, top, z1 - inset], [x1 - inset, top, z0 + inset], zinc, haze * 0.8, 0.8);
  s.tri([x1 + 0.3, h, z1 + 0.3], [x1 - inset, top, z0 + inset], [x1 + 0.3, h, z0 - 0.3], zinc, haze * 0.8, 0.8);
  s.tri([x0 - 0.3, h, z1 + 0.3], [x0 + inset, top, z0 + inset], [x0 + inset, top, z1 - inset], zinc, haze * 0.8, 0.8);
  s.tri([x0 - 0.3, h, z1 + 0.3], [x0 - 0.3, h, z0 - 0.3], [x0 + inset, top, z0 + inset], zinc, haze * 0.8, 0.8);
  s.quad([x0 + inset, top, z1 - inset], [x1 - inset, top, z1 - inset], [x1 - inset, top + deck, z0 + d * 0.3], [x0 + inset, top + deck, z0 + d * 0.3], zinc, haze * 0.8, 1.1); // the shallow top, tilted back
  const floors = Math.max(4, Math.floor((h - 1) / FLOOR)), cols = Math.max(3, Math.round((w - 3) / 3.7)), pitch = (w - 3) / cols;
  for (let f = 1; f < floors; f++) { // rows of tall windows; the 2nd and the 5th floor carry a stone band under them
    const y = f * FLOOR + 0.5, tall = f === 2 || f === 5 ? FLOOR * 0.62 : FLOOR * 0.55;
    if (f === 2 || f === 5) s.quad([x0, y - 0.45, z1 + 0.06], [x1, y - 0.45, z1 + 0.06], [x1, y + 0.1, z1 + 0.06], [x0, y + 0.1, z1 + 0.06], BAND, haze);
    for (let c = 0; c < cols; c++) {
      const cx = x0 + 1.5 + pitch * (c + 0.5), hw = 0.62;
      s.quad([cx - hw, y, z1 + 0.12], [cx + hw, y, z1 + 0.12], [cx + hw, y + tall, z1 + 0.12], [cx - hw, y + tall, z1 + 0.12], PANE, haze * 0.9);
    }
  }
  const dc = Math.max(2, cols - 1); // dormers in the steep roof, one row
  for (let c = 0; c < dc; c++) {
    const cx = x0 + 1.5 + ((w - 3) / dc) * (c + 0.5), y = h + m * 0.32, k = (y - h) / m, zf = z1 + 0.3 - (0.3 + inset) * k + 0.1;
    s.quad([cx - 0.7, y, zf], [cx + 0.7, y, zf], [cx + 0.7, y + 1.7, zf - 0.15], [cx - 0.7, y + 1.7, zf - 0.15], PANE, haze * 0.9);
  }
  const chims = 3 + (i % 3); // the chimney row along the ridge
  for (let c = 0; c < chims; c++) {
    const cx = x0 + inset + 1 + ((w - 2 * inset - 2) / Math.max(1, chims - 1)) * c, cz = z0 + d * 0.35, ch = top + deck + 2.6 + hash01(i, c, 96) * 1.4, cw = 0.9;
    s.quad([cx - cw, top + deck * 0.6, cz + cw], [cx + cw, top + deck * 0.6, cz + cw], [cx + cw, ch, cz + cw], [cx - cw, ch, cz + cw], CHIM, haze);
    s.quad([cx + cw, top + deck * 0.6, cz + cw], [cx + cw, top + deck * 0.6, cz - cw], [cx + cw, ch, cz - cw], [cx + cw, ch, cz + cw], CHIM, haze, 0.8);
    s.quad([cx - cw - 0.2, ch, cz + cw + 0.2], [cx + cw + 0.2, ch, cz + cw + 0.2], [cx + cw + 0.2, ch + 0.5, cz + cw + 0.2], [cx - cw - 0.2, ch + 0.5, cz + cw + 0.2], 0x8a7a70, haze);
  }
}

/** The whole row as one geometry (position, normal, uv, colour: the kit's own layout), every house turned to face the walk. */
export function houseRow() {
  const S = P.HORIZON.skyline;
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (let i = 0; i < HOUSES; i++) {
    const x = -100 + i * (200 / (HOUSES - 1)) + (hash01(i, 1, 90) - 0.5) * 5, z = S.minZ + 28 + hash01(i, 2, 91) * 26;
    const w = 12 + hash01(i, 3, 92) * 5, h = 13 + hash01(i, 4, 93) * 6 + (i % 3 === 0 ? 3 : 0), haze = 0.14 + 0.14 * (-z - 86) / 26 + hash01(i, 5, 94) * 0.05;
    const s = sink();
    house(s, i, w, h, haze);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
    parts.push(K.place(g, x, -1, z, { yaw: Math.atan2(-x, -z) })); // facing the origin; the foot sunk a metre
  }
  return parts;
}
