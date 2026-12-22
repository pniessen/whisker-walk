// ANDEAN TERRACES: THE CONDOR'S WHITE MARKS (a beauty pass). The nature kit's soarer has four colour zones and no mark colour, so the Andean condor's two white signs are this world's own small shapes: the white ruff round the base of the neck, and the white bar across the
// inner wing (above and below). They are not placed by guesswork: each mark's corners are the kit's own wing and neck vertices, read from the condor's mesh after every update and lifted a hand's breadth off the surface along its own normal, so the marks bank, flap and
// turn exactly with the bird and never float. One extra draw call, 64 triangles, nothing see-through, no light, no collider, no shadow. LITE and reduced motion: the kit's bird is none or still, and so are these (they follow the same frame).
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, Mesh, Color, DoubleSide } from 'three';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { birdSpec, birdPieces } from './naturebirdshape.js';

export const MARK_WHITE = 0xf1eee4;
const LIFT = 0.016, RUFF_SIDES = 8;

/**
 * The marks as lists of vertex numbers in the kit's group buffer (pure: the same bird, the same numbers).
 * @param {string} kind @param {import('./naturebirdshape.js').Look} look @param {boolean} low
 */
export function condorMarkPlan(kind, look, low) {
  const tpl = birdPieces(birdSpec(kind, look), { low });
  const count = (/** @type {number} */ k) => tpl.pieces[k].pos.length / 3;
  const head0 = count(0), wing0 = [head0 + count(1), head0 + count(1) + count(2)];
  const J = low ? 3 : 4, under = 6 * J;
  /** @type {{ at: number[], up: number }[]} the corner vertices of every quad, and which way is out (+1 up, -1 down) */
  const quads = [];
  for (const w0 of wing0) {
    for (const [layer, up] of /** @type {const} */ ([[0, 1], [under, -1]])) {
      for (let i = 1; i < 3; i++) for (let j = 1; j + 1 < J; j++) { const k = w0 + layer + i * J + j; quads.push({ at: [k, k + 1, k + J, k + J + 1], up }); }
    }
  }
  return { quads, neck: { start: head0, sides: low ? 6 : 8 } };
}

/**
 * The marks for one condor group. `group` is the makeBirds result for ONE soarer: `object.children[0]` is its mesh.
 * @param {{ group: { object: import('three').Object3D }, kind?: string, look?: import('./naturebirdshape.js').Look, low?: boolean, name?: string }} o
 */
export function makeCondorMarks({ group, kind = 'soarer', look = {}, low = false, name = 'terraces:condor-marks' }) {
  const kit = /** @type {import('three').Mesh} */ (group.object.children[0]);
  if (!kit?.geometry) return { object: null, update() {}, dispose() {}, info: Object.freeze({ triangles: 0, drawCalls: 0 }) };
  const kp = kit.geometry.attributes.position, kn = kit.geometry.attributes.normal;
  const plan = condorMarkPlan(kind, look, low);
  /** @type {number[]} */ const src = [];
  /** @type {number[]} */ const side = [];
  /** @type {number[]} */ const index = [];
  const vert = (/** @type {number} */ v, /** @type {number} */ out) => { src.push(v); side.push(out); return src.length - 1; };
  for (const q of plan.quads) {
    const base = src.length;
    for (const v of q.at) vert(v, q.up);
    index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  // the ruff: three rings round the neck's base, from the kit's first neck rings (bottom flares out and down, the middle is the fullest, the top draws in to the neck)
  const { start, sides } = plan.neck, ring = (/** @type {number} */ k) => Array.from({ length: sides }, (_, i) => start + k * sides + i);
  const rings = [ring(0), ring(0), ring(1)], flare = [2.3, 2.0, 1.15], drop = [-0.17, 0.02, 0.03];
  const ruff0 = src.length;
  rings.forEach((r) => r.forEach((v) => vert(v, 0)));
  for (let k = 0; k < 2; k++) for (let i = 0; i < sides; i++) {
    const a = ruff0 + k * sides + i, b = ruff0 + k * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
    index.push(a, b, c, b, d, c);
  }
  const n = src.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new Color(MARK_WHITE);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('normal', new BufferAttribute(nor, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setIndex(index);
  const mesh = withLocalUuids(`terraces-condor-marks-${name}`, () => new Mesh(geo, litMaterial(0xffffff, { vertexColors: true, side: DoubleSide })));
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  const sign = new Float32Array(n);
  let sy = 0; // which way is out for the wing: the sign that makes the kit's own normal point the wanted way at the first frame
  function update() {
    for (let i = 0; i < ruff0; i++) {
      const v = src[i], o = i * 3, nx = kn.getX(v), ny = kn.getY(v), nz = kn.getZ(v);
      if (!sy) sign[i] = ny * side[i] >= 0 ? 1 : -1;
      pos[o] = kp.getX(v) + nx * LIFT * sign[i]; pos[o + 1] = kp.getY(v) + ny * LIFT * sign[i]; pos[o + 2] = kp.getZ(v) + nz * LIFT * sign[i];
      const lift = side[i] < 0 ? 0.9 : 0; // (the underside is lit as if it faced a little up: the sky and the pale ground light it, the plain sun cannot)
      nor[o] = nx * sign[i]; nor[o + 1] = ny * sign[i] + lift; nor[o + 2] = nz * sign[i];
    }
    // the ruff: each ring about its own middle, pushed out by its flare (a ring of the kit's neck, so it turns with the neck)
    for (let k = 0; k < 3; k++) {
      let mx = 0, my = 0, mz = 0;
      for (let i = 0; i < sides; i++) { const v = rings[k][i]; mx += kp.getX(v); my += kp.getY(v); mz += kp.getZ(v); }
      mx /= sides; my /= sides; mz /= sides;
      for (let i = 0; i < sides; i++) {
        const v = rings[k][i], o = (ruff0 + k * sides + i) * 3, x = kp.getX(v), y = kp.getY(v), z = kp.getZ(v);
        pos[o] = mx + (x - mx) * flare[k]; pos[o + 1] = my + (y - my) * flare[k] + drop[k]; pos[o + 2] = mz + (z - mz) * flare[k];
        const l = Math.hypot(x - mx, z - mz) || 1; nor[o] = (x - mx) / l; nor[o + 1] = k === 0 ? -0.15 : 0.1; nor[o + 2] = (z - mz) / l;
      }
    }
    sy = 1;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  }
  update();
  // every wing quad faces the way it is meant to (outward), whichever way the kit wound its own: swap a triangle that points the other way
  for (let t = 0; t < ruff0 / 4 * 6; t += 3) {
    const a = index[t], b = index[t + 1], d = index[t + 2];
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[d * 3] - pos[a * 3], vy = pos[d * 3 + 1] - pos[a * 3 + 1], vz = pos[d * 3 + 2] - pos[a * 3 + 2];
    if ((uy * vz - uz * vy) * nor[a * 3] + (uz * vx - ux * vz) * nor[a * 3 + 1] + (ux * vy - uy * vx) * nor[a * 3 + 2] < 0) { index[t + 1] = d; index[t + 2] = b; }
  }
  geo.setIndex(index);
  return {
    object: mesh, update,
    dispose() { mesh.removeFromParent(); geo.dispose(); /** @type {import('three').Material} */ (mesh.material).dispose(); },
    info: Object.freeze({ triangles: index.length / 3, drawCalls: 1 }),
  };
}
