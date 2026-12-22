import * as THREE from 'three';

// Beauty GRG-4, the shapes of a dripping cave mouth (drawn by gorgemouthdrips.js): real stalactites hanging
// from the arch's lip, a dark wet streak down the rock under each, a puddle on the floor where the water
// lands, a teardrop that falls, and a ring that spreads on the puddle. Merged into one static mesh plus two
// small instanced meshes. Casts no shadow, no light, no collider.

/** @typedef {{ x: number, z: number, y0: number, y1: number, nx: number, nz: number }} ShapeSlot */

export const SHAPES = Object.freeze({ stalLen: 0.6, stalR: 0.17, streakW: 0.1, streakLen: 0.9, puddleR: 0.34, dropR: 0.08, ringR: 0.4 });

/** @param {number[]} pos @param {number[]} col @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} ca @param {number[]} cb @param {number[]} cc */
function tri(pos, col, a, b, c, ca, cb, cc) { pos.push(...a, ...b, ...c); col.push(...ca, ...cb, ...cc); }

/** @param {readonly ShapeSlot[]} slots @param {(i: number) => number} h hash 0..1 per slot, for sizes */
export function shapesGeometry(slots, h) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const rock = [0.1, 0.055, 0.03], tip = [0.2, 0.12, 0.07], pud = [0.07, 0.11, 0.15]; // linear colours: dark, wet rock; a puddle darker than the sand
  slots.forEach((s, i) => {
    const L = SHAPES.stalLen * (0.7 + 0.8 * h(i)), R = SHAPES.stalR * (0.8 + 0.5 * h(i + 50)), N = 7;
    const top = s.y1 + 0.08; // the top sits just inside the rock
    // stalactite: a cone, apex down, a little off-centre at the tip so it hangs crooked like rock
    const tx = s.x + s.nz * 0.02, tz = s.z - s.nx * 0.02;
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
      tri(pos, col, [s.x + Math.cos(a0) * R, top, s.z + Math.sin(a0) * R], [s.x + Math.cos(a1) * R, top, s.z + Math.sin(a1) * R], [tx, top - L - 0.08, tz], rock, rock, tip);
    }
    // a second, smaller one beside it
    const x2 = s.x - s.nz * R * 1.5, z2 = s.z + s.nx * R * 1.5, R2 = R * 0.55, L2 = L * 0.55;
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * Math.PI * 2, a1 = ((k + 1) / 5) * Math.PI * 2;
      tri(pos, col, [x2 + Math.cos(a0) * R2, top, z2 + Math.sin(a0) * R2], [x2 + Math.cos(a1) * R2, top, z2 + Math.sin(a1) * R2], [x2, top - L2 - 0.08, z2], rock, rock, tip);
    }
    // the puddle on the floor: a flat fan
    const P = 10, pr = SHAPES.puddleR * (0.8 + 0.5 * h(i + 30)), py = s.y0 + 0.012;
    for (let k = 0; k < P; k++) {
      const a0 = (k / P) * Math.PI * 2, a1 = ((k + 1) / P) * Math.PI * 2, e = 1 + 0.18 * Math.sin(a0 * 3 + i);
      tri(pos, col, [s.x, py, s.z], [s.x + Math.cos(a1) * pr * 1.2, py, s.z + Math.sin(a1) * pr], [s.x + Math.cos(a0) * pr * 1.2 * e, py, s.z + Math.sin(a0) * pr * e], pud, pud, pud);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

// A teardrop, point up, 1 wide and 4 tall: the unit of the falling bead.
export function dropGeometry() {
  const prof = [[0, 0], [0.3, 0.08], [0.5, 0.4], [0.5, 0.85], [0.38, 1.5], [0.15, 2.4], [0, 3.2]].map(([r, y]) => new THREE.Vector2(r, y - 1.0));
  return new THREE.LatheGeometry(prof, 8);
}
