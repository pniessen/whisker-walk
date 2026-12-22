// LAKE AND FEN AT DUSK: THE CAMP, REBUILT (landmark and walls pass). The things the camp is made of, drawn again with the build of a real one, in the same places and about the same size:
//   * a ridge tent of canvas panels: damp, dirty hem fading up to a sun-faded ridge, a recessed door with a dark inside, a ridge beam, two poles;
//   * Marn's blanket as cloth that hangs and folds on its line (both sides, a ragged hem, stitched patches);
//   * the log seats' plain shape (only where the rock-and-bark pass, lakefenbark.js, is not drawn: LITE): a pale cut end, a darker damp underside and a worn, paler top.
// Plain vertex-coloured triangles, merged into the stage's existing buckets (no new draw call). They are the same on every setting (LOW and LITE keep them: they replace shapes that were
// there before). The extra detail that is tier-gated is lakefenlandmark.js. No random draw, no clock.
import * as THREE from 'three';
import * as K from './lakefenkit.js';
import { hash01 } from './hashmath.js';

const _c = new THREE.Color();
/** A non-indexed, vertex-coloured triangle list that merges with the kit's pieces (position, normal, uv, colour). */
export function triBuilder() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const lin = (/** @type {THREE.ColorRepresentation} */ c) => _c.set(c).toArray();
  const api = {
    /** A triangle; `hint` (x, y, z) is the way its face must look (the winding is flipped to match). Colours are hex numbers or Color objects, one per corner. */
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {THREE.ColorRepresentation[]} */ cols, /** @type {number[]} */ hint) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const d = (uy * vz - uz * vy) * hint[0] + (uz * vx - ux * vz) * hint[1] + (ux * vy - uy * vx) * hint[2];
      const [p, q, ci, cj] = d < 0 ? [c, b, cols[2], cols[1]] : [b, c, cols[1], cols[2]];
      pos.push(...a, ...p, ...q);
      col.push(...lin(cols[0]), ...lin(ci), ...lin(cj));
    },
    quad(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {THREE.ColorRepresentation[]} */ cols, /** @type {number[]} */ hint) {
      api.tri(a, b, c, [cols[0], cols[1], cols[2]], hint);
      api.tri(a, c, d, [cols[0], cols[2], cols[3]], hint);
    },
    get triangles() { return pos.length / 9; },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    },
  };
  return api;
}

/** Multiplies every vertex colour by f(y, x, z) of its own position (a gradient painted into the corners). */
export function shade(/** @type {THREE.BufferGeometry} */ g, /** @type {(y: number, x: number, z: number) => number} */ f) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const k = f(p.getY(i), p.getX(i), p.getZ(i)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  return g;
}

/** A thin round line from a to b (an open four-sided tube): rope, guy line, pole. */
export function line(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r, /** @type {number} */ hex, sides = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, sides, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return K.paint(g, hex);
}

export const TENT = Object.freeze({ W: 1.3, L: 1.3, H: 2.25, DOOR: 0.78, DOOR_H: 1.35, DEPTH: 1.0 });
const MUD = 0x3a2e24, ROOM = 0x2a2230;

/** The tent's body in its own frame (the door on +z, the ridge along z), painted. */
export function tentBody(/** @type {number} */ colour) {
  const { W, L, H, DOOR, DOOR_H, DEPTH } = TENT, tb = triBuilder();
  const base = new THREE.Color(colour);
  const at = (/** @type {number} */ t) => { // the canvas tone at a fraction t of the way up the slope: damp and dirty at the hem, fading up to the ridge
    if (t < 0.18) return base.clone().lerp(_c.set(MUD), 0.5 - t * 1.6);
    if (t < 0.55) return base.clone().lerp(_c.set(MUD), 0.2 - (t - 0.18) * 0.5);
    return base.clone().lerp(_c.set(0xffe6c8), (t - 0.55) * 0.3);
  };
  const rows = [0, 0.18, 0.55, 1];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y0 = rows[i] * H, y1 = rows[i + 1] * H;
      tb.quad([s * W * (1 - rows[i]), y0, -L], [s * W * (1 - rows[i]), y0, L], [s * W * (1 - rows[i + 1]), y1, L], [s * W * (1 - rows[i + 1]), y1, -L], [at(rows[i]), at(rows[i]), at(rows[i + 1]), at(rows[i + 1])], [s, 1, 0]);
    }
  }
  // the back wall (closed), the front frame round the door, the dark inside (a recess with a floor)
  tb.tri([-W, 0, -L], [W, 0, -L], [0, H, -L], [at(0), at(0), at(0.9)], [0, 0, -1]);
  for (const s of [-1, 1]) {
    tb.quad([s * W, 0, L], [s * DOOR, 0, L], [0, DOOR_H, L], [0, H, L], [at(0), at(0), at(0.4), at(0.95)], [0, 0, 1]);
    tb.quad([s * DOOR, 0, L], [0, DOOR_H, L], [0, DOOR_H, L - DEPTH], [s * DOOR, 0, L - DEPTH], [ROOM, ROOM, ROOM, ROOM], [-s * 0.39, -0.22, 0]);
  }
  tb.tri([-DOOR, 0, L - DEPTH], [DOOR, 0, L - DEPTH], [0, DOOR_H, L - DEPTH], [0x1c1620, 0x1c1620, 0x1c1620], [0, 0, 1]);
  tb.quad([-DOOR, 0.02, L - DEPTH], [DOOR, 0.02, L - DEPTH], [DOOR, 0.02, L], [-DOOR, 0.02, L], [0x2e2634, 0x2e2634, 0x3a3040, 0x3a3040], [0, 1, 0]);
  return tb.geo();
}

/** Draws one tent into the kit (same footprint, same door side as before). */
export function drawTent(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number, yaw: number, colour: number }} */ t) {
  const { H, L } = TENT;
  kit.put('canvas', M.paint, K.place(tentBody(t.colour), t.x, 0, t.z, { yaw: t.yaw }));
  const ridge = new THREE.BoxGeometry(0.09, 0.09, L * 2 + 0.34); // the ridge beam, standing proud of the canvas at both ends
  kit.put('wood', M.paint, K.paint(K.place(ridge, t.x, H + 0.02, t.z, { yaw: t.yaw }), 0x6a4c36));
  for (const dz of [L + 0.06, -L - 0.06]) { // an upright at each end, leaning a little in
    const s = Math.sin(t.yaw), c = Math.cos(t.yaw);
    kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.04, 0.055, H + 0.2, 5), t.x + s * dz, (H + 0.2) / 2, t.z + c * dz), 0x6a4c36));
  }
}

const SQUARES = [0xb45a64, 0x5f7fb4, 0xd2a85a, 0x6c9a6a, 0x8a6ab0, 0xd8d0bc];
export const BLANKET = Object.freeze({ cols: 5, rows: 3, cw: 0.62, ch: 0.43, top: 1.88, split: 2 });
/** Marn's blanket as cloth (both faces): it hangs from the line, folds in waves, and each patch has its own tone and a ragged hem. */
export function blanketGeometry(/** @type {{ x: number, z: number, half: number }} */ B) {
  const { cols, rows, cw, ch, top, split } = BLANKET, tb = triBuilder(), nx = cols * split;
  const X = (/** @type {number} */ i) => B.x - (cols * cw) / 2 + (i / split) * cw;
  const wave = (/** @type {number} */ x, /** @type {number} */ v) => B.z + (0.045 + 0.05 * v) * Math.sin(x * 5.4 + 0.7) + 0.02 * Math.sin(x * 13.1) * v;
  const Y = (/** @type {number} */ i, /** @type {number} */ j) => {
    const v = j / rows, hem = j === rows ? -0.045 * hash01(i, 3, 41) - 0.02 * Math.abs(Math.sin(i * 1.7)) : 0; // a ragged hem
    return top - v * rows * ch + hem - 0.025 * Math.sin((i / nx) * Math.PI) * v; // it sags a little between the posts
  };
  const pt = (/** @type {number} */ i, /** @type {number} */ j) => [X(i), Y(i, j), wave(X(i), j / rows)];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < nx; i++) {
      const cell = SQUARES[(Math.floor(i / split) + j * 2) % SQUARES.length];
      const t = (/** @type {number} */ jj, /** @type {number} */ ii) => new THREE.Color(cell).multiplyScalar((0.82 + 0.2 * hash01(i, jj, 43) + (jj === 0 ? 0.08 : 0)) * (ii % split === 0 ? 0.74 : 1.06)); // stitched edges sit darker than the puffed middle; the top is drier and brighter than the hem
      const tones = [t(j, i), t(j, i + 1), t(j + 1, i + 1), t(j + 1, i)], back = tones.map((c) => c.clone().multiplyScalar(0.78));
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      tb.quad(a, b, c, d, tones, [0, 0, 1]);
      tb.quad(a, b, c, d, back, [0, 0, -1]);
    }
  }
  return tb.geo();
}

const LOG = 0x6a4c36;
/** A log seat: bark sides (damp and dark below, worn and pale on top) and a pale cut end with its growth ring. `place` is K.place's frame. */
export function drawLog(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number, yaw: number }} */ l) {
  const R = 0.27, len = 1.9, frame = { roll: Math.PI / 2, yaw: l.yaw };
  const tone = (/** @type {THREE.BufferGeometry} */ g) => shade(g, (y) => 0.6 + 0.62 * Math.min(1, Math.max(0, y / 0.54)));
  kit.put('wood', M.paint, tone(K.paint(K.place(new THREE.CylinderGeometry(R, R, len, 10, 1, true), l.x, R, l.z, frame), LOG, hash01(l.x, l.z, 5) * 1.6 - 0.8)));
  for (const s of [-1, 1]) {
    const disc = (/** @type {number} */ r, /** @type {number} */ out, /** @type {number} */ hex) => {
      const g = new THREE.CircleGeometry(r, 10);
      g.rotateX(s * -Math.PI / 2); // faces up (top end) or down (bottom end) before the roll lays the log down
      g.translate(0, s * (len / 2 + out), 0);
      return K.paint(K.place(g, l.x, R, l.z, frame), hex);
    };
    kit.put('wood', M.paint, tone(disc(R * 0.985, 0.002, 0xcfae80))); // the cut face
    kit.put('wood', M.paint, disc(R * 0.5, 0.006, 0xa98258)); // the heartwood
  }
}
