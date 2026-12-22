// MANGROVE BOARDWALK: THE BOARDWALK DRAWN (stage b). Planks, the ramp, the platforms, the piles under them, rails with posts (none at the gaps, the stairs or the junctions), the gap-edge posts with their lanterns,
// the two stairs and the mud-flat ribbon. Every number is mangroveboardwalkplan.js's; every piece is painted and merged by bucket (hollowkit.js), so the whole walk is a handful of meshes.
import * as THREE from 'three';
import * as P from './mangroveboardwalkplan.js';
import * as G from './mangroveboardwalkground.js';
import * as K from './hollowkit.js';

const DY = P.DECK_Y;
const PILE = 0x5a4a38, RAIL = 0xa88a5c, POST = 0x7a6244;

/** @typedef {{ put: (key: string, mat: THREE.Material, geo: THREE.BufferGeometry, o?: { noCast?: boolean }) => void }} Put */
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = {}) => K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o);
const yawOf = (/** @type {number} */ dx, /** @type {number} */ dz) => -Math.atan2(dz, dx);

/** True where (x, z) lies on a plank path other than group `own`, a platform, a stair mouth or a gap's mouth: a rail stands aside there. */
function railOpen(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ own) {
  for (let k = 0; k < P.PATHS.length; k++) {
    if (k === own) continue;
    for (const [ax, az, bx, bz] of P.PATHS[k].segs) {
      const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < P.PATHS[k].w / 2 + 0.15) return true;
    }
  }
  const H = P.HERON_BEND;
  if (Math.abs(x - H.x) < H.platform.w / 2 + 0.2 && Math.abs(z - H.z) < H.platform.d / 2 + 0.2) return true;
  if (Math.hypot(x - P.FORK.x, z - P.FORK.z) < G.FORK_R + 0.2 || Math.hypot(x - P.STILT_HUT.x, z - P.STILT_HUT.z) < G.HUT_R + 0.2) return true;
  return P.MUD_FLAT.stairs.some(([sx]) => Math.abs(x - sx) < G.STAIR_W / 2 + 0.3 && z > 0);
}

function drawPlanks(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const plank = P.LOOK.plank;
  P.PATHS.forEach((g, k) => g.segs.forEach(([ax0, az, bx, bz], j) => {
    const ax = ax0 === -52 && az === 0 ? G.RAMP.x1 : ax0;
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.9)), yaw = yawOf(bx - ax, bz - az);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      kit.put('planks', M.paint, K.paint(box(L / n - 0.03, 0.1, g.w, x, DY - 0.05 + 0.002 * k, z, { yaw }), plank, ((i * 7 + j * 3 + k) % 5) / 2 - 1));
    }
  }));
  const a = Math.atan2(DY, G.RAMP.x1 - G.RAMP.x0); // the ramp up from the sand
  for (let i = 0; i < 6; i++) {
    const x = G.RAMP.x0 + ((i + 0.5) / 6) * (G.RAMP.x1 - G.RAMP.x0);
    kit.put('planks', M.paint, K.paint(box(0.86 * Math.cos(a), 0.1, 2.6, x, ((x - G.RAMP.x0) / (G.RAMP.x1 - G.RAMP.x0)) * DY - 0.05, 0, { roll: a }), plank, (i % 3) - 1));
  }
  const H = P.HERON_BEND, S = P.STILT_HUT;
  kit.put('planks', M.paint, K.paint(box(H.platform.w, 0.12, H.platform.d, H.x, DY - 0.06 + 0.012, H.z), plank, 0.4));
  kit.put('planks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(G.FORK_R, G.FORK_R, 0.12, 14), P.FORK.x, DY - 0.06 + 0.016, P.FORK.z), plank, -0.3));
  kit.put('planks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(G.HUT_R, G.HUT_R, 0.12, 16), S.x, DY - 0.06 + 0.02, S.z), plank, 0.2));
}

function drawPiles(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const pile = (/** @type {number} */ x, /** @type {number} */ z) => kit.put('piles', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.13, 0.16, DY + 0.4, 5), x, (DY - 0.4) / 2 - 0.0, z), PILE, 0));
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 4.5)), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (x < G.RAMP.x1) continue;
      pile(x + nx * (g.w / 2 - 0.2), z + nz * (g.w / 2 - 0.2)); pile(x - nx * (g.w / 2 - 0.2), z - nz * (g.w / 2 - 0.2));
    }
  }
  const H = P.HERON_BEND, S = P.STILT_HUT;
  for (const [x, z] of [[H.x - 3.6, H.z - 2.6], [H.x + 3.6, H.z - 2.6], [H.x - 3.6, H.z + 2.6], [H.x + 3.6, H.z + 2.6], [P.FORK.x - 1.8, P.FORK.z + 1.8], [P.FORK.x + 1.8, P.FORK.z - 1.8], [S.x - 3.4, S.z - 3], [S.x + 3.4, S.z - 3], [S.x - 3.4, S.z + 3], [S.x + 3.4, S.z + 3]]) pile(x, z);
}

function drawRails(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const step = P.RAILS.postEvery;
  P.PATHS.forEach((g, k) => g.segs.forEach(([ax0, az, bx, bz]) => {
    const ax = ax0 === -52 && az === 0 ? G.RAMP.x1 : ax0;
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, yaw = yawOf(ux, uz);
    for (const side of [-1, 1]) {
      const off = side * (g.w / 2 - 0.06);
      for (let d = 0; d <= L + 1e-6; d += step) {
        const x = ax + ux * d + nx * off, z = az + uz * d + nz * off;
        if (railOpen(x, z, k)) continue;
        kit.put('rail', M.paint, K.paint(box(0.08, 0.92, 0.08, x, DY + 0.46, z), POST, (d * 3) % 2 - 1));
        const x2 = x + ux * step / 2, z2 = z + uz * step / 2;
        if (d + step <= L + 1e-6 && !railOpen(x + ux * step, z + uz * step, k)) kit.put('rail', M.paint, K.paint(box(step, 0.07, 0.09, x2, DY + 0.86, z2, { yaw }), RAIL, 0));
      }
    }
  }));
}

/** The post and lantern bracket at each side of each gap's two edges, so the break reads as a place to hop. Returns the lantern positions. */
function drawGapEdges(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.Material} */ glow) {
  for (const sp of P.SPANS) for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const x = sp.x + e * (sp.gap / 2 + 0.05), z = sp.z + s * 1.2, lx = x - e * 0.3;
    kit.put('rail', M.paint, K.paint(box(0.14, 1.35, 0.14, x, DY + 0.675, z), POST, 0));
    kit.put('rail', M.paint, K.paint(box(0.4, 0.05, 0.05, x - e * 0.15, DY + 1.25, z), POST, 0));
    kit.put('glow', glow, K.paint(K.place(new THREE.SphereGeometry(0.1, 7, 5), lx, DY + 1.15, z), P.LOOK.lantern, 0), { noCast: true });
  }
}

function drawStairs(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const s of G.stairRuns()) {
    const n = 6, run = (s.z1 - s.z0) / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, y = DY + (P.MUD_FLAT.y - DY) * t;
      kit.put('planks', M.paint, K.paint(box(G.STAIR_W, 0.1, run - 0.04, s.x, y - 0.05, s.z0 + run * (i + 0.5)), P.LOOK.plank, (i % 2) - 0.5));
    }
    for (const side of [-1, 1]) kit.put('piles', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 5), s.x + side * (G.STAIR_W / 2 + 0.05), 0.4, s.z1 - 0.2), PILE, 0));
  }
}

function drawMudFlat(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const R = P.MUD_FLAT.ribbon, bottom = -0.35;
  for (let i = 0; i + 1 < R.length; i++) {
    const [ax, az] = R[i], [bx, bz] = R[i + 1], L = Math.hypot(bx - ax, bz - az);
    kit.put('mud', M.paint, K.paint(box(L + G.RIBBON_W * 0.5, P.MUD_FLAT.y - bottom, G.RIBBON_W, (ax + bx) / 2, (P.MUD_FLAT.y + bottom) / 2, (az + bz) / 2, { yaw: yawOf(bx - ax, bz - az) }), P.LOOK.mud, (i % 2) - 0.5), { noCast: true });
  }
}

/** The boardwalk, its stairs and the mud-flat ribbon, into `kit`. `glow` is the lanterns' own (unlit) material. */
export function drawBoardwalk(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.Material} */ glow) {
  drawPlanks(kit, M); drawPiles(kit, M); drawRails(kit, M); drawGapEdges(kit, M, glow); drawStairs(kit, M); drawMudFlat(kit, M);
}
