// =============================================================================
// THE NIGHT MARKET'S LIGHT AND COLOUR (beauty pass). The place keeps its evening mood and gains depth, not brightness: a soft cool-dark shade where every wall meets its lane (a gradient up the wall's foot and out across the
// stones, deepest in the corner), and a round soft shade where each stall, the lantern tree and the gate's posts meet the ground, so they sit instead of float. All of it is shade (dark, cool, alpha-faded to nothing at its rim):
// nothing is added to the glow, no light, no collider, no shadow map. ONE merged vertex-coloured mesh (one draw call, about 500 triangles), laid a hair above faces that already stand, only where a lane looks at the wall and
// never on a path. The plan is pure (hash01 and the plan's own numbers, no random number, no clock), so reduced motion is the same still frame. `shadeTier` hides it for LITE and draws the first half for LOW.
// =============================================================================
import * as THREE from 'three';
import * as P from './nightmarketplan.js';
import { hash01 } from './hashmath.js';

/** The triangle ceiling for the whole mesh (a test holds it). */
export const SHADE_MAX_TRIS = 500;
const COOL = [0.006, 0.004, 0.016]; // the shade's colour: a deep blue-violet near black (vertex colours are linear: this is a dark that does not lighten the wall)
const WALL_A = 0.3, FLOOR_A = 0.28, DISC_A = 0.45; // the deepest alpha of the wall's foot, the stones beside it, and a disc's middle
const WARM = [1, 0.4, 0.1], GLOW_A = 0.42, GLOW_FROM = 1.5; // the lanterns' light on a wall: warm orange (linear), its deepest alpha (at the eaves), and the height it starts to climb from
const WALL_UP = 2.4, FLOOR_OUT = 1.3; // how far up the wall and out across the floor the shade reaches
const LOOK = 6; // how far from a lane (m) a wall still counts as looked at (the square is wide)
const SIDES = 12; // every disc is round (12 sides)
const B = P.NIGHTMARKET_BOUNDS;
const R2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** @typedef {{ kind: string, rank: number, x: number, y: number, z: number, pos: number[], rgba: number[] }} Piece */

const inBlock = (/** @type {number} */ x, /** @type {number} */ z) => P.BLOCKS.some((b) => x > b.x0 + 0.01 && x < b.x1 - 0.01 && z > b.z0 + 0.01 && z < b.z1 - 0.01);
/** True where a lane looks at this spot (as the rock and bark pass decides it). */
const lookedAt = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && !inBlock(x, z) && (P.pathGap(x, z) <= LOOK || (x > P.TEMPLE_RAMP.x0 - 1 && x < P.TEMPLE.xMax && z > -28.6 && z < P.TEMPLE.zMax));
const gy = (/** @type {number} */ x, /** @type {number} */ z) => P.NIGHTMARKET_GROUND.y(x, z);

/** A piece with its colour per vertex as rgba. */
function piece(/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Piece[]} */ out) {
  /** @type {Piece} */
  const p = { kind, rank: hash01(x * 7.3, z * 3.1, y * 11 + 5), x: R2(x), y: R2(y), z: R2(z), pos: [], rgba: [] };
  out.push(p);
  return p;
}
const vert = (/** @type {Piece} */ p, /** @type {number[]} */ at, /** @type {number} */ a, /** @type {number[]} */ c = COOL) => { p.pos.push(...at); p.rgba.push(c[0], c[1], c[2], a); };

/** One flat quad from four corners (counter-clockwise seen from the side it faces), each with its own alpha. */
function quad(/** @type {Piece} */ p, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number[]} */ al, /** @type {number[]} */ col = COOL) {
  vert(p, a, al[0], col); vert(p, b, al[1], col); vert(p, c, al[2], col);
  vert(p, a, al[0], col); vert(p, c, al[2], col); vert(p, d, al[3], col);
}

/** A round soft disc lying on the ground: `rx` across, `rz` deep, `yaw` turned, deepest in the middle, nothing at the rim. 12 triangles. */
function disc(/** @type {Piece[]} */ out, /** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ a) {
  const y = gy(x, z) + 0.035, p = piece(kind, x, y, z, out), c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < SIDES; i++) {
    const t0 = (i / SIDES) * Math.PI * 2, t1 = ((i + 1) / SIDES) * Math.PI * 2;
    const at = (/** @type {number} */ t) => { const u = Math.cos(t) * rx, v = Math.sin(t) * rz; return [x + u * c + v * s, y, z - u * s + v * c]; };
    const [m, q0, q1] = [[x, y, z], at(t0), at(t1)];
    vert(p, m, a); vert(p, q1, 0); vert(p, q0, 0); // (facing up: the rim turns the other way round)
  }
}

/** The wall faces of every block: start corner, outward normal, length, height (the rock and bark pass's frames). */
function faces() {
  /** @type {{ id: string, sx: number, sz: number, nx: number, nz: number, L: number, h: number }[]} */
  const out = [];
  for (const b of P.BLOCKS) {
    const h = b.h ?? 4.2;
    out.push({ id: b.id, sx: b.x1, sz: b.z0, nx: 0, nz: -1, L: b.x1 - b.x0, h }, { id: b.id, sx: b.x0, sz: b.z1, nx: 0, nz: 1, L: b.x1 - b.x0, h });
    out.push({ id: b.id, sx: b.x0, sz: b.z0, nx: -1, nz: 0, L: b.z1 - b.z0, h }, { id: b.id, sx: b.x1, sz: b.z1, nx: 1, nz: 0, L: b.z1 - b.z0, h });
  }
  return out;
}

/** Every piece of the pass, in draw order (by seeded rank). Pure: the same every time. */
export function shadePieces() {
  /** @type {Piece[]} */
  const out = [];
  const strings = P.lanternStrings();
  for (const f of faces()) {
    const tx = f.nz, tz = -f.nx, hidden = f.id === 'temple-back' && f.nz > 0; // (the temple's own wall stands in front of its back wall's face from x 22 on)
    const at = (/** @type {number} */ u, /** @type {number} */ off) => /** @type {[number, number]} */ ([f.sx + tx * u + f.nx * off, f.sz + tz * u + f.nz * off]);
    const flat = (/** @type {number} */ u) => Math.abs(gy(...at(u + 0.5, 0.6)) - gy(...at(u, 0.6))) < 0.02 && Math.abs(gy(...at(u, FLOOR_OUT)) - gy(...at(u, 0))) < 0.02 && Math.abs(gy(...at(u + 0.5, FLOOR_OUT)) - gy(...at(u, FLOOR_OUT))) < 0.02; // (a ramp or stair gets no strip: it would lie on a slope)
    const ok = (/** @type {number} */ u) => { const [x, z] = at(u, 0.4); return flat(u) && u > 0.15 && u < f.L - 0.15 && !(hidden && x > P.TEMPLE.xMin - 0.3) && !P.onPath(...at(u, 0.05)) && !P.onPath(x, z) && lookedAt(...at(u, 1.2)); };
    const top = Math.min(WALL_UP, f.h * 0.9), wa = WALL_A * (1 - top / WALL_UP);
    // runs of wall a lane looks at, in pieces of at most 8 m
    for (let u = 0; u < f.L;) {
      if (!ok(u + 0.05)) { u += 0.5; continue; }
      let u1 = u;
      while (u1 < f.L && u1 - u < 30 && ok(u1 + 0.05)) u1 += 0.5;
      if (u1 - u < 3) { u = u1 + 0.5; continue; }
      // the columns along the run: a run that stops mid-wall (at a lane's mouth) fades out over 0.8 m, one that meets a corner stays full
      const tp = Math.min(0.8, (u1 - u) / 3), cols = [[u, u > 0.6 ? 0 : 1]];
      if (u > 0.6) cols.push([u + tp, 1]);
      if (u1 < f.L - 0.6) cols.push([u1 - tp, 1], [u1, 0]); else cols.push([u1, 1]);
      const mid = at((u + u1) / 2, 0), near = Math.min(...strings.map((st) => Math.hypot(st.x - mid[0], st.z - mid[1]))), glowK = Math.min(1, Math.max(0.35, 1.25 - near / 10)); // (a run near a lantern string is warmer)
      const e = 0.035, wall = (/** @type {number} */ q) => at(q, 0.115), floor = (/** @type {number} */ q) => at(q, FLOOR_OUT), foot = (/** @type {number} */ q) => at(q, 0);
      const [xa, za] = foot(cols[0][0]), [xb, zb] = foot(cols[cols.length - 1][0]), p = piece('wallfoot', (xa + xb) / 2, gy(xa, za), (za + zb) / 2, out);
      // the wall's foot: up the face (deepest at the floor, nothing at `top`); the floor beside it (deepest at the wall, nothing at 1.3 m out). Both wind to face the lane.
      for (let i = 0; i + 1 < cols.length; i++) {
        const [q0, k0] = cols[i], [q1, k1] = cols[i + 1], [wx0, wz0] = wall(q0), [wx1, wz1] = wall(q1), [x0, z0] = foot(q0), [x1, z1] = foot(q1), [fx0, fz0] = floor(q0), [fx1, fz1] = floor(q1);
        const y0 = gy(x0, z0), y1 = gy(x1, z1);
        quad(p, [wx0, y0, wz0], [wx1, y1, wz1], [wx1, y1 + top, wz1], [wx0, y0 + top, wz0], [WALL_A * k0, WALL_A * k1, wa * k1, wa * k0]);
        if (f.h > 4) { const [qx0, qz0] = at(q0, 0.125), [qx1, qz1] = at(q1, 0.125), g = GLOW_A * glowK; quad(p, [qx0, y0 + GLOW_FROM, qz0], [qx1, y1 + GLOW_FROM, qz1], [qx1, y1 + f.h, qz1], [qx0, y0 + f.h, qz0], [0, 0, g * k1, g * k0], WARM); } // the lanterns' light climbing the wall, strongest under the eaves
        quad(p, [x0, y0 + e, z0], [fx0, gy(fx0, fz0) + e, fz0], [fx1, gy(fx1, fz1) + e, fz1], [x1, y1 + e, z1], [FLOOR_A * k0, 0, 0, FLOOR_A * k1]);
      }
      u = u1 + 0.5;
    }
  }
  for (const s of P.STALLS) { // each stall: a round soft shade, a little toward its lane
    const [fx, fz] = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[/** @type {'N' | 'S' | 'W' | 'E'} */ (s.side)];
    disc(out, 'stall', s.x + fx * 0.15, s.z + fz * 0.15, 1.5, 1.2, Math.atan2(fx, fz), DISC_A);
  }
  disc(out, 'tree', P.LANTERN_TREE.x, P.LANTERN_TREE.z, 1.6, 1.6, 0, DISC_A); // the lantern tree's plinth
  for (const s of [-1, 1]) disc(out, 'gate', P.GATE.x + s * (P.GATE.wide / 2), P.GATE.z, 0.7, 0.7, 0, DISC_A); // the gate's two posts
  return out.sort((a, c) => a.rank - c.rank);
}

/** The triangles in a list of pieces. */
export const triCount = (/** @type {Piece[]} */ pieces) => pieces.reduce((n, p) => n + p.pos.length / 9, 0);

/** The one mesh: merged, vertex-coloured with alpha, non-casting, one draw. `userData.shade` holds the vertex counts of all of it and of its first half. */
export function addShade(/** @type {THREE.Scene} */ scene) {
  const pieces = shadePieces(), pos = [], rgba = [];
  let all = 0, half = 0, run = 0;
  for (const p of pieces) { pos.push(...p.pos); rgba.push(...p.rgba); all += p.pos.length / 3; }
  for (const p of pieces) { if (run * 2 >= all) break; run += p.pos.length / 3; half = run; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'nightmarket:shade';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true, shade: { all, half } });
  scene.add(mesh);
  return mesh;
}

/** How much of it the device draws: LITE (bare or rung 7 and up) none, LOW (name 'low' or rung 3 and up) the first half, else all. Applied to the scene's mesh; returns the fraction. */
export function shadeTier(/** @type {THREE.Scene} */ scene, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const mesh = scene.getObjectByName('nightmarket:shade');
  const k = !tier ? 1 : tier.bare === true || (tier.rung ?? 0) >= 7 ? 0 : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
  if (!(mesh instanceof THREE.Mesh)) return k;
  const info = mesh.userData.shade;
  mesh.visible = k > 0;
  mesh.geometry.setDrawRange(0, k === 0.5 ? info.half : info.all);
  return k;
}
