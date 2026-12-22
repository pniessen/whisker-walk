// Rock Canyon: the land that is drawn. The rolling floor (one vertex-coloured heightfield over the floor chain), the carved stair and the terrace, and the two tilted wall ribbons
// that follow the walkable outline (canyonplan.js outline()). Every number is canyonplan.js's; nothing random (a seeded hash of the place), nothing walkable that the plan does not say.
import * as THREE from 'three';
import * as P from './canyonplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { soilColour, soilUv, createSoilMaterial } from './canyonsoil.js';

const _c = new THREE.Color();
/** A triangle soup from flat arrays, coloured per vertex (hex, with `tone` brightening it), uv-less, ready to merge. */
function soup(/** @type {number[]} */ pos, /** @type {number[]} */ hex, /** @type {number[]} */ tone, /** @type {number[] | null} */ normals = null, /** @type {number[] | null} */ uvs = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const col = new Float32Array(hex.length * 3);
  hex.forEach((h, i) => { _c.setHex(h); if (tone[i]) _c.offsetHSL(0, 0, tone[i]); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; });
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs ? new Float32Array(uvs) : new Float32Array(hex.length * 2), 2));
  if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}

/** The ground colour at (x, z): sand mottled by the height, the packed path where the plan's paths run. */
function groundColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) {
  const gap = P.pathGap(x, z);
  const onPath = gap <= -0.3 ? 1 : gap >= 0.5 ? 0 : (0.5 - gap) / 0.8;
  const mottle = 0.025 * Math.sin(x * 0.7 + Math.sin(z * 0.9)) + 0.02 * (hash01(Math.round(x * 2), Math.round(z * 2), 3) - 0.5);
  return { hex: onPath > 0.5 ? P.LOOK.path : P.LOOK.floor, tone: mottle + y * 0.06 - (onPath > 0.5 ? 0.02 : 0) };
}

/** The floor: 1 m cells over the chain (and one cell beyond, tucked under the walls), heights from the plan's roll. */
function drawFloor(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M) {
  const pos = /** @type {number[]} */ ([]), hex = /** @type {number[]} */ ([]), tone = /** @type {number[]} */ ([]), nrm = /** @type {number[]} */ ([]), uvs = /** @type {number[]} */ ([]);
  const B = P.CANYON_BOUNDS;
  const v = (/** @type {number} */ x, /** @type {number} */ z) => { const y = P.relief(x, z); pos.push(x, y, z); hex.push(soilColour(x, z, y)); tone.push(0); uvs.push(...soilUv(x, z)); const gx = (P.relief(x + 0.25, z) - P.relief(x - 0.25, z)) / 0.5, gz = (P.relief(x, z + 0.25) - P.relief(x, z - 0.25)) / 0.5, l = Math.hypot(gx, 1, gz); nrm.push(-gx / l, 1 / l, -gz / l); };
  for (let x = B.minX; x < B.maxX; x++) {
    for (let z = B.minZ; z < B.maxZ; z++) {
      if (![[0.5, 0.5], [-0.5, -0.5], [1.5, 1.5], [-0.5, 1.5], [1.5, -0.5]].some(([a, b]) => P.onFloor(x + a, z + b))) continue;
      v(x, z); v(x, z + 1); v(x + 1, z); // two triangles a cell, facing up
      v(x + 1, z); v(x, z + 1); v(x + 1, z + 1);
    }
  }
  kit.put('floor', createSoilMaterial(), soup(pos, hex, tone, nrm, uvs), { noCast: true }); // the floor's own material: the grain map and its bump (canyonsoil.js)
}

/** The carved stair: one block of stone whose top is the walked profile (a worn nose up each 0.2 m riser, then level), light on top, shaded on its sides. */
function drawStair(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M) {
  const R = P.STAIR_RECT;
  const shape = new THREE.Shape().moveTo(0, -0.4);
  for (let k = 0; k < P.STEPS; k++) shape.lineTo(k * P.STEP_PITCH, P.RISER * k).lineTo(k * P.STEP_PITCH + P.RAMP, P.RISER * (k + 1));
  shape.lineTo(P.STAIR_LEN, -0.4).closePath(); // the last nose ends at the terrace (STAIR_LEN, TERRACE_Y)
  const g = new THREE.ExtrudeGeometry(shape, { depth: R.maxX - R.minX, bevelEnabled: false });
  g.rotateY(Math.PI / 2).translate(R.minX, 0, P.STAIR.fromZ); // the shape's x runs north (-z), its depth east (+x)
  kit.put('stair', M.paint, tone(g, 0xd9b77f, 0xa9824f));
}

/** Colours a box-like geometry by facing: faces looking up in `top`, the rest in `side`. */
export function tone(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ top, /** @type {number} */ side) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.normal, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) { _c.setHex(n.getY(i) > 0.5 ? top : side); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.count * 2), 2));
  return g;
}

/** The terrace: a flat paved slab with the packed path across it, one metre cells. */
function drawTerrace(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M) {
  const T = P.TERRACE, y = P.TERRACE_Y;
  const pos = /** @type {number[]} */ ([]), hex = /** @type {number[]} */ ([]), tone_ = /** @type {number[]} */ ([]);
  const v = (/** @type {number} */ x, /** @type {number} */ z) => { const c = groundColour(x, z, 0); pos.push(x, y, z); hex.push(c.hex); tone_.push(c.tone + 0.02); };
  for (let x = T.minX; x < T.maxX; x++) for (let z = T.minZ; z < T.maxZ; z++) { v(x, z); v(x, z + 1); v(x + 1, z); v(x + 1, z); v(x, z + 1); v(x + 1, z + 1); }
  kit.put('terrace', M.paint, soup(pos, hex, tone_), { noCast: true });
  const slab = K.place(new THREE.BoxGeometry(T.maxX - T.minX, y + 0.5 - 0.02, T.maxZ - T.minZ), (T.minX + T.maxX) / 2, (y - 0.5 - 0.02) / 2, (T.minZ + T.maxZ) / 2);
  kit.put('stair', M.paint, tone(slab, 0xd9b77f, 0xa9824f)); // its sides, so the stair's last riser has a face
}

// ---- the walls ------------------------------------------------------------------------------------------------------------------------------
const ROWS = 4; // bands up the wall (each its own strata colour)
const STRATA = [P.LOOK.rockShade, P.LOOK.rock, 0xb98a55, P.LOOK.rock];
/** The miter of two edge normals: the offset that keeps both walls' tops in one plane at a corner. */
const miter = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; };

/** Two tilted ribbons in effect: one closed ribbon round the walkable outline, leaning back in a V, in strata bands, foot sunk below the ground it meets. */
function drawWalls(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M) {
  const loop = P.outline();
  const pos = /** @type {number[]} */ ([]), hex = /** @type {number[]} */ ([]), tn = /** @type {number[]} */ ([]);
  const foot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ nz) => {
    const y = P.canyonY(x - nx * 0.06, z - nz * 0.06); // the walk's own height just inside the edge
    return (y >= P.WALL_Y ? 0 : y) - 0.5;
  };
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length], p = loop[(i + loop.length - 1) % loop.length];
    const n = [a.nx, a.nz], ma = miter([p.nx, p.nz], n), mb = miter(n, [b.nx, b.nz]);
    const len = Math.hypot(b.x - a.x, b.z - a.z), pieces = Math.max(1, Math.ceil(len / 2));
    const at = (/** @type {number} */ u, /** @type {number} */ t) => { // the wall's point at u along the edge and t up it (0 foot, 1 top)
      const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
      const y0 = foot(x, z, a.nx, a.nz);
      const mx = ma[0] + (mb[0] - ma[0]) * u, mz = ma[1] + (mb[1] - ma[1]) * u;
      const lean = P.WALL_LEAN * t * (0.85 + 0.15 * t);
      return [x + mx * lean, y0 + (P.WALL_TOP - y0) * t, z + mz * lean];
    };
    for (let k = 0; k < pieces; k++) {
      const over = 0.01 / len; // each edge runs a centimetre past its corners: its own piece, overlapping the next, never a crack
      const u0 = k / pieces - (k === 0 ? over : 0), u1 = (k + 1) / pieces + (k === pieces - 1 ? over : 0);
      for (let r = 0; r < ROWS; r++) {
        const t0 = r / ROWS, t1 = (r + 1) / ROWS;
        const salt = hash01(Math.round(a.x + k), Math.round(a.z), r * 7 + 1);
        const tone_ = (salt - 0.5) * 0.06 + t0 * 0.04;
        const [p0, p1, p2, p3] = [at(u0, t0), at(u1, t0), at(u1, t1), at(u0, t1)];
        for (const v of [p0, p1, p2, p0, p2, p3]) { pos.push(v[0], v[1], v[2]); hex.push(STRATA[r]); tn.push(tone_); }
      }
    }
  });
  kit.put('walls', M.paint, soup(pos, hex, tn), { noCast: true });
}

export function drawLand(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M) {
  drawFloor(kit, M);
  drawStair(kit, M);
  drawTerrace(kit, M);
  drawWalls(kit, M);
}
