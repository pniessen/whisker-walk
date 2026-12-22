// KETTLE QUAY: THE DRAWN STRUCTURES (slice 1). The tied-up ferry, the house blocks, the doors, the spice lane's cloth roof, lamps and sacks, the tea garden's walls, tables and plane trees, the terraces'
// tanks, chimneys, laundry lines and flowerpots, and the quay's bollards, crates and benches. Painted one colour each and merged by bucket (hollowkit.js). Every number is the plan's.
// Nothing is named and nothing has writing on it: the doors carry drawn plates and shop colours only.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import { box, COLOURS as C } from './kettlequayland.js';
import * as R from './istanbulcatsplan.js';
import * as P from './kettlequayplan.js';

/** @typedef {import('./kettlequayland.js').Kit} Kit */
/** @typedef {import('./kettlequayland.js').Mats} Mats */
/** @typedef {{ y: (x: number, z: number) => number }} Ground */
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, sides = 10) => new THREE.CylinderGeometry(rt, rb, h, sides);

/** The tied ferry: a white hull with a red band, an open deck, a bulwark round it (open at the gangway), a funnel and a deck lamp. No name, no flag. */
export function drawFerry(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const F = R.FERRY, y = P.DECK_Y, x0 = F.x - F.w / 2, x1 = F.x + F.w / 2, z0 = F.z - F.d / 2, z1 = F.z + F.d / 2;
  kit.put('flat', M.paint, paint(place(box(F.w - 0.4, 0.06, F.d - 0.4), F.x, y + 0.03, F.z), 0xb08a5a), { noCast: true }); // the deck's boards
  for (let x = x0 + 1; x < x1 - 0.5; x += 0.6) kit.put('flat', M.paint, paint(place(box(0.03, 0.02, F.d - 0.6), x, y + 0.07, F.z), 0x8a6a48), { noCast: true });
  /** @type {(w: number, d: number, x: number, z: number) => void} */
  const wall = (w, d, x, z) => {
    kit.put('solid', M.paint, paint(place(box(w, y + 0.9, d), x, (y + 0.9) / 2, z), R.LOOK.hull));
    kit.put('solid', M.paint, paint(place(box(w + 0.04, 0.22, d + 0.04), x, 0.3, z), R.LOOK.band));
  };
  wall(F.w, 0.25, F.x, z0 + 0.12); // the quay side
  wall(F.w, 0.25, F.x, z1 - 0.12); // the water side
  wall(0.25, F.d, x0 + 0.12, F.z); // the stern
  for (const sz of [-1, 1]) wall(0.25, 2.4, x1 - 0.12, F.z + sz * 2.4); // the bow: two stubs, the gap between is the gangway's mouth
  const f = R.FERRY_FUNNEL;
  kit.put('solid', M.paint, paint(place(cyl(0.8, 0.9, 2.6), f.x, y + 1.3, f.z), R.LOOK.hull));
  kit.put('solid', M.paint, paint(place(cyl(0.82, 0.82, 0.5), f.x, y + 2.0, f.z), R.LOOK.band));
  kit.put('solid', M.paint, paint(place(cyl(0.8, 0.8, 0.3), f.x, y + 2.75, f.z), 0x3b3f4a));
  kit.put('solid', M.paint, paint(place(cyl(0.05, 0.07, 3.4), -34, y + 1.7, F.z + 2), 0x6b5a48)); // a mast, thin
  kit.put('solid', M.paint, paint(place(cyl(0.05, 0.07, 1.9), -24.5, y + 0.95, F.z - 2.8), 0x3b3f4a)); // the deck lamp's post
  kit.put('glow', M.glow, paint(place(new THREE.SphereGeometry(0.22, 8, 6), -24.5, y + 2.0, F.z - 2.8), R.LOOK.lamp));
  for (const x of [-30, -26]) kit.put('solid', M.paint, paint(place(box(2.2, 0.4, 0.5), x, y + 0.27, z0 + 0.7), WOODISH)); // two benches along the deck's quay side (low, for a cat to sit under)
}
const WOODISH = 0x9a7650;

/** The house blocks: a wall colour, a flat roof with a parapet lip, and a few shuttered windows. */
export function drawBlocks(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const b of R.BLOCKS) {
    kit.put('solid', M.paint, paint(place(box(b.w, b.h, b.d), b.x, b.h / 2, b.z), b.colour, hash01(b.x, b.z, 2) - 0.5));
    kit.put('solid', M.paint, paint(place(box(b.w + 0.3, 0.3, b.d + 0.3), b.x, b.h + 0.15, b.z), C.roof));
    for (let i = 0; i < Math.floor(b.d / 3); i++) { // windows down the long faces, dark glass and a shutter beside it
      const z = b.z - b.d / 2 + 2 + i * 3;
      for (const sx of [-1, 1]) for (const wy of [2.6, 5.0]) {
        if (wy + 0.7 > b.h) continue;
        const x = b.x + sx * (b.w / 2 + 0.02);
        kit.put('flat', M.paint, paint(place(box(0.06, 0.9, 0.7), x, wy, z), 0x3d3a4a), { noCast: true });
        kit.put('flat', M.paint, paint(place(box(0.08, 0.9, 0.22), x + sx * 0.01, wy, z + 0.5), i % 2 ? C.teal : C.sage), { noCast: true });
      }
    }
  }
  const W = R.LANE_WALL; // the thin wall at the lane's foot, with door 1
  kit.put('solid', M.paint, paint(place(box(0.6, 2.6, W.z2 - W.z1 + 0.6), W.x, 1.3, (W.z1 + W.z2) / 2), 0xd9b48a));
}

/** The six doors: a coloured panel on its wall, a step, and a plate drawn on the ground in front of it (a white disc; no writing). */
export function drawDoors(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground) {
  const colours = { d1: C.red, d2: C.ochre, d3: C.teal, d4: C.plum, d5: C.sage, d6: C.red };
  for (const d of R.LANE_DOORS) {
    const y = ground.y(d.x, d.z);
    const col = colours[/** @type {keyof typeof colours} */ (d.id)];
    if (d.side === 'west' || d.side === 'east') {
      const sx = d.side === 'west' ? 1 : -1, wallX = d.side === 'west' ? (d.z > 20 ? -13.6 : -14.2) : -6; // the wall's lane face
      kit.put('solid', M.paint, paint(place(box(0.14, 2.3, 1.3), wallX + sx * 0.04, y + 1.15, d.z), col));
      kit.put('solid', M.paint, paint(place(box(0.3, 0.12, 1.6), wallX + sx * 0.14, y + 0.06, d.z), 0xa89572));
      kit.put('glow', M.glow, paint(place(new THREE.SphereGeometry(0.14, 8, 6), wallX + sx * 0.3, y + 2.6, d.z), R.LOOK.lamp));
      kit.put('flat', M.paint, paint(place(new THREE.CircleGeometry(0.3, 12).rotateX(-Math.PI / 2), d.x + sx * 0.9, y + 0.03, d.z), C.cream), { noCast: true });
    } else if (d.side === 'quay') { // the fish corner: two crates, a slab and a plate on the paving
      kit.put('flat', M.paint, paint(place(new THREE.CircleGeometry(0.4, 14).rotateX(-Math.PI / 2), d.x, 0.03, d.z), C.cream), { noCast: true });
      for (const fx of [-0.14, 0.12]) kit.put('flat', M.paint, paint(place(new THREE.CircleGeometry(0.1, 8).rotateX(-Math.PI / 2), d.x + fx, 0.035, d.z + fx * 0.3), 0x8aa0b0), { noCast: true });
    } else if (d.side === 'garden') { // door 4: the keeper's table, a plate on its corner
      kit.put('flat', M.paint, paint(place(new THREE.CircleGeometry(0.3, 12).rotateX(-Math.PI / 2), d.x + 1.2, y + 0.03, d.z), C.cream), { noCast: true });
    } else { // the deck: a plate by the funnel's foot
      kit.put('flat', M.paint, paint(place(new THREE.CircleGeometry(0.3, 12).rotateX(-Math.PI / 2), d.x, P.DECK_Y + 0.09, d.z), C.cream), { noCast: true });
    }
  }
}

/** The spice lane's cloth roof (a vault of strips, sparse so the sky shows between), its five hanging lamps and the sacks at the walls. */
export function drawLane(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const L = R.LANE, cols = [C.red, C.ochre, C.teal, C.cream, C.plum];
  let i = 0;
  for (let z = L.z - L.d / 2 + 2.5; z < L.z + L.d / 2 - 2; z += 2.6, i++) {
    const c = cols[i % cols.length];
    kit.put('flat', M.paint, paint(place(box(L.w - 0.3, 0.05, 1.1), L.x, 4.6, z), c), { noCast: true });
    for (const sx of [-1, 1]) kit.put('flat', M.paint, paint(place(box(1.3, 0.05, 1.1), L.x + sx * (L.w / 2 - 1.0), 4.2, z, { roll: sx * 0.35 }), c), { noCast: true });
  }
  for (const l of R.LANE_LAMPS) {
    kit.put('flat', M.paint, paint(place(box(0.02, 4.4 - l.y, 0.02), l.x, (4.4 + l.y) / 2, l.z), 0x3b3f4a), { noCast: true });
    kit.put('glow', M.glow, paint(place(new THREE.SphereGeometry(0.2, 8, 6), l.x, l.y, l.z), R.LOOK.lamp));
  }
  const tones = [0xd9a441, 0xb5532f, 0x8a7a3a];
  R.LANE_SACKS.forEach((s, k) => {
    kit.put('solid', M.paint, paint(place(cyl(s.r * 0.85, s.r, 0.7, 9), s.x, 0.35, s.z), 0xc9b48a));
    kit.put('solid', M.paint, paint(place(cyl(s.r * 0.7, s.r * 0.85, 0.12, 9), s.x, 0.74, s.z), tones[k % tones.length])); // the spice, heaped in the mouth
  });
}

/** The tea garden: its stone walls (with their gaps), tables with stools and tulip glasses, and the plane trees. */
export function drawGarden(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Set<string>} */ crowned = new Set()) {
  const gy = P.GARDEN_Y;
  for (const [x1, z1, x2, z2] of R.GARDEN_WALLS.map((w) => [w.x1, w.z1, w.x2, w.z2])) {
    const gaps = [[30 - 1.7, 30 + 1.7]];
    let from = /** @type {number} */ (x1);
    for (const [g0, g1] of [...gaps, [x2, x2]]) {
      if (g0 - from > 0.2) kit.put('solid', M.paint, paint(place(box(g0 - from, R.GARDEN.wallH, 0.55), (from + g0) / 2, gy + R.GARDEN.wallH / 2, z1), 0xb9a581, hash01(from, z1, 4) - 0.5));
      if (g0 - from > 0.2) kit.put('flat', M.paint, paint(place(box(g0 - from, 0.06, 0.65), (from + g0) / 2, gy + R.GARDEN.wallH + 0.03, z1), 0xd8c8a4), { noCast: true });
      from = Math.max(from, g1);
    }
    void z2;
  }
  for (const t of R.GARDEN_TABLES) {
    kit.put('solid', M.paint, paint(place(cyl(0.45, 0.45, 0.06, 12), t.x, gy + 0.5, t.z), 0xe8dcc0));
    kit.put('solid', M.paint, paint(place(cyl(0.06, 0.1, 0.5), t.x, gy + 0.25, t.z), 0x3b3f4a));
    kit.put('solid', M.paint, paint(place(cyl(0.045, 0.03, 0.12, 8), t.x + 0.12, gy + 0.58, t.z + 0.05), 0xc0392b)); // a tulip-shaped glass
    for (const [dx, dz] of [[0.7, 0], [-0.7, 0], [0, 0.7]]) kit.put('solid', M.paint, paint(place(cyl(0.22, 0.24, 0.3, 8), t.x + dx, gy + 0.15, t.z + dz), C.teal));
  }
  for (const t of R.gardenTrees()) {
    if (crowned.has(`${t.x},${t.z}`)) continue; // kettlequaytrees.js drew this whole tree
    const s = t.s, trunk = 0.4 * s;
    kit.put('bark', M.paint, paint(place(cyl(trunk * 0.7, trunk, 2.6 * s, 8), t.x, gy + 1.3 * s, t.z), 0x9a8f7a));
    [[0, 3.4, 0, 1.7], [0.9, 2.9, 0.4, 1.2], [-0.9, 3.0, -0.5, 1.3], [0.2, 2.7, -1.0, 1.0]].forEach(([dx, dy, dz, r], i) => {
      kit.put('leaves', M.paint, paint(blob(t.x + dx * s, gy + dy * s, t.z + dz * s, r * s, 41 + i), t.colour, i * 0.5 - 0.7));
    });
  }
}

/** The terraces' tanks, chimneys, laundry lines and flowerpots, each at its band's height. */
export function drawTerraces(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground) {
  for (const t of R.WATER_TANKS) {
    const y = ground.y(t.x, t.z);
    kit.put('solid', M.paint, paint(place(cyl(t.r, t.r, 1.8, 14), t.x, y + 1.1, t.z), 0x8a8f96));
    kit.put('solid', M.paint, paint(place(cyl(t.r * 1.03, t.r * 1.03, 0.1, 14), t.x, y + 1.25, t.z), 0x5a5f66));
    for (const sx of [-0.7, 0.7]) kit.put('solid', M.paint, paint(place(box(0.12, 0.3, 0.12), t.x + sx, y + 0.1, t.z), 0x5a5f66));
  }
  for (const c of R.CHIMNEYS) {
    const y = ground.y(c.x, c.z);
    kit.put('solid', M.paint, paint(place(box(c.r * 2, 2.4, c.r * 2), c.x, y + 1.2, c.z), 0xb5714f, hash01(c.x, c.z, 6) - 0.5));
    kit.put('solid', M.paint, paint(place(box(c.r * 2.5, 0.18, c.r * 2.5), c.x, y + 2.45, c.z), 0x6a5a4a));
  }
  for (const p of R.FLOWER_POTS) {
    const y = ground.y(p.x, p.z);
    kit.put('solid', M.paint, paint(place(cyl(0.3, 0.22, 0.45, 8), p.x, y + 0.22, p.z), 0xb5532f));
    kit.put('leaves', M.paint, paint(blob(p.x, y + 0.44, p.z, 0.25, 51, { squash: 0.2 }), 0x4a3a2a, 0)); // the pot's soil; the flower in it is the nature kit's (kettlequayundergrowth.js)
  }
  R.LAUNDRY_LINES.forEach((l, k) => {
    const y = ground.y((l.x1 + l.x2) / 2, (l.z1 + l.z2) / 2) + 2.3, len = l.x2 - l.x1, cx = (l.x1 + l.x2) / 2;
    for (const x of [l.x1, l.x2]) kit.put('solid', M.paint, paint(place(cyl(0.05, 0.06, 2.4, 6), x, y - 1.15, l.z1), 0x6b5a48));
    kit.put('flat', M.paint, paint(place(box(len, 0.02, 0.02), cx, y, l.z1), 0x3b3f4a), { noCast: true });
    const cols = [C.cream, C.teal, C.red, C.ochre, C.plum, C.sage];
    for (let x = l.x1 + 1.2, i = 0; x < l.x2 - 0.6; x += 1.9, i++) kit.put('flat', M.paint, paint(place(box(0.9 + 0.3 * hash01(x, k, 8), 0.8 + 0.4 * hash01(x, k, 9), 0.03), x, y - 0.45, l.z1), cols[(i + k) % cols.length]), { noCast: true });
  });
}

/** The quay's bollards, crates and benches (the plan's). */
export function drawQuayProps(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const b of R.bollardSpots()) {
    kit.put('solid', M.paint, paint(place(cyl(0.14, 0.18, 0.55, 8), b.x, 0.275, b.z), 0x3b3f4a));
    kit.put('solid', M.paint, paint(place(cyl(0.2, 0.2, 0.08, 8), b.x, 0.57, b.z), 0xc0392b));
  }
  for (const c of R.CRATES) {
    kit.put('solid', M.paint, paint(place(box(c.s * 0.9, c.s * 0.7, c.s * 0.9), c.x, c.s * 0.35, c.z, { yaw: hash01(c.x, c.z, 1) * 0.6 }), WOODISH));
    kit.put('flat', M.paint, paint(place(box(c.s * 0.95, 0.04, c.s * 0.2), c.x, c.s * 0.5, c.z), 0x6e5238), { noCast: true });
  }
  for (const b of R.BENCHES) {
    kit.put('solid', M.paint, paint(place(box(1.6, 0.08, 0.5), b.x, 0.5, b.z), WOODISH));
    kit.put('solid', M.paint, paint(place(box(1.6, 0.4, 0.06), b.x, 0.75, b.z - 0.24), WOODISH));
    for (const sx of [-0.7, 0.7]) kit.put('solid', M.paint, paint(place(box(0.08, 0.5, 0.45), b.x + sx, 0.25, b.z), 0x3b3f4a));
  }
}
