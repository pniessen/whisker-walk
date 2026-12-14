// The clock tower's frame under its first ledge (owner, 2026-12-10: "Should the
// wall disappear?"). The tower's body fades when it stands between the camera
// and the cat (R7), and what stays has to read as built that way: a stout pier
// on each corner and a knee brace from each pier up to the ledge, on both faces.
// The braces keep to the corners, clear of the climb in the middle of a face,
// and nothing stands more than PROUD off the wall (she cannot walk in there:
// the tower is raised ground).
import * as THREE from 'three';

export const FRAME = Object.freeze({ pier: 0.4, proud: 0.06, reach: 1.1, foot: 0.15, brace: 0.16, color: 0x8f7352 });

/** @typedef {{ x: number, y: number, z: number }} Point */
/**
 * @param {(g: THREE.BufferGeometry, color: number) => unknown} put the kit's stone
 * @param {(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => THREE.BufferGeometry} box
 * @param {(a: Point, c: Point, width: number, thick: number) => THREE.BufferGeometry} beam
 * @param {{ x0: number, x1: number, z0: number, z1: number }} r the body
 * @param {number} y0 its foot
 * @param {number} y1 the ledge's underside
 */
export function towerFrame(put, box, beam, r, y0, y1) {
  const { pier, proud, reach, foot, brace, color } = FRAME;
  const out = proud - brace / 2; // a brace's middle line, off the wall
  for (const [x, sx] of [[r.x0, 1], [r.x1, -1]]) {
    for (const [z, sz] of [[r.z0, 1], [r.z1, -1]]) {
      const xs = [x - sx * proud, x + sx * (pier - proud)].sort((a, b) => a - b);
      const zs = [z - sz * proud, z + sz * (pier - proud)].sort((a, b) => a - b);
      put(box(xs[0], xs[1], y0, y1, zs[0], zs[1]), color);
      const lo = y0 + foot;
      const hi = y1 - brace / 2;
      const from = pier - proud;
      // along the face that runs in x, then the one that runs in z
      put(beam({ x: x + sx * from, y: lo, z: z - sz * out }, { x: x + sx * (from + reach), y: hi, z: z - sz * out }, brace, brace), color);
      put(beam({ x: x - sx * out, y: lo, z: z + sz * from }, { x: x - sx * out, y: hi, z: z + sz * (from + reach) }, brace, brace), color);
    }
  }
}
