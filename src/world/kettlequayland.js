// KETTLE QUAY: THE DRAWN LAND (slice 1). The quay's paving, the paths, every raised strip of the ground (terraces, steps, garden, ramps), the parapets and the railing. Painted one colour each
// (vertex colours) and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is the plan's; the little jitter is hash01 of a piece's own place.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as R from './istanbulcatsplan.js';
import * as P from './kettlequayplan.js';

/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material, glow: THREE.Material }} Mats */
export function kettlequayMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }) };
}
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const flat = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
/** A flat quad from (x0, z0) to (x1, z1), `w` wide, at height `y`. */
export function quad(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ y) {
  return place(flat(w, Math.hypot(x1 - x0, z1 - z0)), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw: Math.atan2(x1 - x0, z1 - z0) });
}
/** A quad from (x0, z0, y0) to (x1, z1, y1), `w` wide, tilted along its length. */
export function slope(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y1, /** @type {number} */ w) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  return place(flat(w, len), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { yaw: Math.atan2(x1 - x0, z1 - z0), pitch: -Math.atan2(y1 - y0, len) });
}
/** A solid wedge under a north-south ramp: from z0 (height y0) to z1 (height y1), `w` wide about x, standing on the ground. */
export function wedge(/** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ w) {
  const s = new THREE.Shape();
  s.moveTo(z0, 0); s.lineTo(z1, 0); s.lineTo(z1, y1); s.lineTo(z0, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(x + w / 2, 0, 0);
  return g;
}
/** The same for a ramp running along x. */
function wedgeX(/** @type {number} */ z, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ w) {
  const s = new THREE.Shape();
  s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, y1); s.lineTo(x0, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, z - w / 2);
  return g;
}

const WALL = 0xc8b392, ROOF = 0xb5714f, STONE = 0xcdbd9c, WOOD = 0x8a6a48;
export const COLOURS = Object.freeze({ wall: WALL, roof: ROOF, stone: STONE, wood: WOOD, cream: 0xf2ead6, ochre: 0xd9a441, teal: 0x3f7f86, red: 0xc0392b, plum: 0x7a4a6e, sage: 0x8aa078 });

/** A level's top as a grid of cells about 4 m across, each its own tone (a roof: terracotta with a darker ridge along every other row and a flush skylight here and there; a court: a chequer of paving). */
function tiledTop(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ y, /** @type {number} */ hex, /** @type {boolean} */ roof) {
  const nx = Math.max(1, Math.round(w / 4)), nz = Math.max(1, Math.round(d / 4));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = cx - w / 2 + ((i + 0.5) * w) / nx, z = cz - d / 2 + ((j + 0.5) * d) / nz;
    const tone = (hash01(Math.round(x * 2), Math.round(z * 2), 13) - 0.5) * (roof ? 1.8 : 1.2) + ((i + j) % 2 ? 0.6 : -0.3); // (paint's jitter is a twentieth of a lightness step)
    kit.put('ground', M.paint, paint(place(flat(w / nx, d / nz), x, y, z), hex, tone), { noCast: true });
    if (roof && j % 2 === 0) kit.put('ground', M.paint, paint(place(flat(w / nx, 0.18), x, y + 0.004, z - d / nz / 2 + 0.3), 0x8a4a34), { noCast: true }); // a ridge line
    if (roof && (i * 7 + j * 3) % 5 === 0) kit.put('ground', M.paint, paint(place(flat(1.4, 1.0), x + 0.8, y + 0.006, z + 0.6), 0x4a4658), { noCast: true }); // a flush skylight
  }
}

/** The quay's paving (a long flat slab on the ground, laid in two tones) and the quay's edge. */
export function drawQuay(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const Q = R.QUAY;
  kit.put('ground', M.paint, paint(place(flat(Q.maxX - Q.minX, Q.maxZ - Q.minZ), 0, 0.012, (Q.minZ + Q.maxZ) / 2), R.LOOK.quay), { noCast: true });
  for (let x = Q.minX + 2; x < Q.maxX; x += 4) kit.put('ground', M.paint, paint(place(flat(0.06, Q.maxZ - Q.minZ), x, 0.016, (Q.minZ + Q.maxZ) / 2), 0xb7a678), { noCast: true }); // paving joints
  kit.put('solid', M.paint, paint(place(box(Q.maxX - Q.minX, 0.2, 0.5), 0, 0.1, Q.maxZ + 0.25), 0x9a8d74)); // the kerb under the railing, seen from the water (it meets the paving: no pale gap of water)
}

/** The paths: short quads along every segment at the ground's height (a tilted one on a ramp). */
export function drawPaths(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const STEP = 0.5;
  for (const g of R.PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / STEP));
      for (let i = 0; i < n; i++) {
        const x0 = ax + ((bx - ax) * i) / n, z0 = az + ((bz - az) * i) / n, x1 = ax + ((bx - ax) * (i + 1)) / n, z1 = az + ((bz - az) * (i + 1)) / n;
        const y0 = ground.y(x0, z0), y1 = ground.y(x1, z1);
        const tone = 0.5 + 0.5 * hash01(Math.round(x0 * 3), Math.round(z0 * 3), 5);
        kit.put('ground', M.paint, paint(slope(x0, z0, y0 + 0.03, x1, z1, y1 + 0.03, g.w + 0.04), R.LOOK.path, tone - 0.5), { noCast: true });
      }
    }
  }
}

/** Every raised strip of the plan's ground as a solid: a level (a stone box and a tiled top) or a ramp (a wedge and its surface). The ferry's deck is the ferry's own. */
export function drawLevels(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const s of P.kettlequayGroundSpec().strips) {
    const along = Math.abs(s.x1 - s.x0) > Math.abs(s.z1 - s.z0);
    const y0 = s.y0 ?? s.y ?? 0, y1 = s.y1 ?? y0;
    if (s.z0 === R.FERRY.z && s.y === P.DECK_Y) continue; // the hull
    if (y0 === y1) {
      if (y0 <= 0) continue;
      const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      const top = s.width >= 10 && cz < -13 ? ROOF : STONE;
      kit.put('levels', M.paint, paint(place(box(along ? len : s.width, y0, along ? s.width : len), cx, y0 / 2, cz), WALL, hash01(cx, cz, 9) - 0.5));
      tiledTop(kit, M, cx, cz, along ? len - 0.1 : s.width - 0.1, along ? s.width - 0.1 : len - 0.1, y0 + 0.012, top, top === ROOF);
    } else if (along) {
      kit.put('levels', M.paint, paint(wedgeX(s.z0, s.x0, s.x1, y0, y1, s.width), WALL));
      kit.put('ground', M.paint, paint(slope(s.x0, s.z0, y0 + 0.012, s.x1, s.z1, y1 + 0.012, s.width - 0.1), STONE), { noCast: true });
    } else {
      kit.put('levels', M.paint, paint(wedge(s.x0, s.z0, s.z1, y0, y1, s.width), WALL));
      kit.put('ground', M.paint, paint(slope(s.x0, s.z0, y0 + 0.012, s.x1, s.z1, y1 + 0.012, s.width - 0.1), STONE), { noCast: true });
    }
  }
}

/** The washing steps: a darker tread line across the flight every 1.2 m, and a low wall each side. */
export function drawSteps(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const S = R.STEPS, z0 = S.z - S.d / 2, z1 = S.z + S.d / 2;
  for (let z = z0 + 1.2; z < z1 - 0.5; z += 1.2) {
    kit.put('ground', M.paint, paint(place(box(S.w - 0.2, 0.05, 0.18), S.x, ground.y(S.x, z) + 0.03, z), 0xa89572), { noCast: true });
    kit.put('ground', M.paint, paint(place(box(S.w - 0.2, 0.04, 0.5), S.x, ground.y(S.x, z - 0.35) + 0.025, z - 0.35), 0xd6c6a0), { noCast: true });
  }
  const rise = P.STEPS_TOP_Y, len = Math.hypot(z1 - z0, rise);
  for (const sx of [-1, 1]) kit.put('solid', M.paint, paint(place(box(0.3, 0.6, len), S.x + sx * (S.w / 2 - 0.15), rise / 2 + 0.2, (z0 + z1) / 2, { pitch: Math.atan2(rise, z1 - z0) }), 0xb9a581));
}

/** A parapet 1.1 m high on the edge of every roof band: round the outside and along each riser, with a gap where a ramp or the steps come up. */
export function drawParapets(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const T = R.TERRACES, H = R.PARAPETS.h;
  /** @type {(x0: number, z0: number, x1: number, z1: number, y: number, gaps?: number[][]) => void} */
  const run = (x0, z0, x1, z1, y, gaps = []) => {
    const alongX = z0 === z1, a = alongX ? x0 : z0, b = alongX ? x1 : z1;
    const cuts = gaps.filter(([g0, g1]) => g1 > a && g0 < b).sort((p, q) => p[0] - q[0]);
    let from = a;
    for (const [g0, g1] of [...cuts, [b, b]]) {
      const to = Math.min(g0, b);
      if (to - from > 0.05) {
        const mid = (from + to) / 2;
        kit.put('solid', M.paint, paint(place(alongX ? box(to - from, H, 0.3) : box(0.3, H, to - from), alongX ? mid : x0, y + H / 2, alongX ? z0 : mid), 0xbfa886, hash01(mid, y, 3) - 0.5));
        kit.put('flat', M.paint, paint(place(alongX ? box(to - from, 0.08, 0.4) : box(0.4, 0.08, to - from), alongX ? mid : x0, y + H + 0.04, alongX ? z0 : mid), 0xd8c8a4), { noCast: true });
      }
      from = Math.max(from, g1);
    }
  };
  const rampGaps = [-40, 0].map((x) => [x - 1.9, x + 1.9]);
  for (const st of P.TERRACE_BANDS) {
    run(T.minX + 0.15, st.z1, T.minX + 0.15, st.z0, st.y); // west edge of the band (x -48)
    run(T.maxX - 0.15, st.z1, T.maxX - 0.15, st.z0, st.y);
  }
  run(T.minX, T.minZ + 0.15, T.maxX, T.minZ + 0.15, 3.6); // the north edge
  run(T.minX, -14 - 0.15, T.maxX, -14 - 0.15, 1.2, [[-34, -20], [28.3, 31.7], [42.3, 45.7]]); // the first band's front: open at the steps' landing and the garden's two ramps
  run(T.minX, -24 - 0.15, T.maxX, -24 - 0.15, 1.2 + 1.2, rampGaps.map(([a, b]) => [a, b])); // the second band's front
  run(T.minX, -34 - 0.15, T.maxX, -34 - 0.15, 3.6, rampGaps);
}

/** The railing along the quay's south edge: posts every 4 m (the colliders are every 0.8 m), a top rail at 1.1 and a low one; not across the ferry's berth. */
export function drawRail(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = R.RAIL;
  const spans = [[B.fromX, -45], [-15, B.toX]];
  for (const [a, b] of spans) {
    const len = b - a, cx = (a + b) / 2;
    for (const y of [B.h, 0.55]) kit.put('rail', M.paint, paint(place(box(len, 0.06, 0.06), cx, y, B.z), 0x3b3f4a), { noCast: true });
    for (let x = a; x <= b + 0.01; x += 4) kit.put('rail', M.paint, paint(place(box(0.08, B.h, 0.08), x, B.h / 2, B.z), 0x3b3f4a), { noCast: true });
  }
}
