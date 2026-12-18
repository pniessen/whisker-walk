// The walkable world map's landmarks: each place as a small MINIATURE OF ITSELF (Peopleville's own houses on its street, the
// Fair's wheel, carousel and stalls, the Farm's red barn, silo and orchard ...), poured into the terrain's one merged geometry so
// they cost no draw call. Each stands just behind its plaza's middle (the cat stands in the middle) and is up to about 9 units
// tall: readable from the overview on a phone and on the Board. A shut place draws its landmark all the same (it stands behind its
// gate). The pieces that could move one day (the wheel, the carousel, boats, flags, bunting) are parts: see landmarkkit.js.
// The street and town places are here; her board's places and the gate places are in landmarks2.js.
import { landmarkKit } from './landmarkkit.js';
import { BOARD_LANDMARKS } from './landmarks2.js';

/** @typedef {import('./landmarkkit.js').Kit} Kit */

/** @type {Record<string, (k: Kit) => void>} */
const STREET = {
  neighborhood(k) { // Peopleville: a street of painted houses, pavements, trees, a car
    const { x, y, z } = k;
    k.box(x, y, z + 1.6, 9.4, 0.06, 1.1, 0xbfc4c8);
    k.house(x - 3.2, z - 0.4, 2.6, 2.4, 2, 0xdfe6ee, 0x4a6a9a, { door: 0xc0392b, chim: 0.9 });
    k.house(x, z - 0.9, 2.4, 2.4, 2.8, 0xf1d27a, 0x8a4a3a, { door: 0x3d6fb0, win: 2, trim: 0xffffff });
    k.house(x + 3.1, z - 0.4, 2.6, 2.4, 2.1, 0xd9705a, 0x5a6a5a, { chim: 1 });
    k.tree(x - 4.6, z + 1.2, 0.7, 0x5eae52); k.tree(x + 1.5, z - 2.6, 0.55, 0x4e9a46); k.tree(x + 4.7, z + 1.4, 0.65, 0x6cba5a);
    k.lamp(x - 4.4, z - 1.6, 2.4); k.box(x + 2.6, y, z + 1.3, 0.3, 0.9, 0.3, 0x3d6fb0);
    k.part('car', [x - 3.4, y, z + 2.5], () => { k.box(x - 3.4, y + 0.2, z + 2.5, 1.8, 0.55, 0.9, 0x3d8fe0); k.box(x - 3.55, y + 0.75, z + 2.5, 1, 0.45, 0.8, 0xdfeaf2); for (const d of [-0.6, 0.6]) for (const e of [-0.46, 0.46]) k.box(x - 3.4 + d, y, z + 2.5 + e, 0.38, 0.38, 0.12, 0x222222); });
  },
  park(k) { // City Park: the round pond, the lamp, trees in blossom, a bench and a winding path
    const { x, y, z } = k;
    k.water(x - 1.6, z + 0.2, 2.1, 0x5aa8d8, 1.25);
    k.tree(x - 4.2, z - 1.6, 0.9, 0x5eae52); k.tree(x + 2.8, z - 2, 1.05, 0x4e9a46); k.tree(x + 4.2, z + 0.4, 0.7, 0xe86a8a);
    k.lamp(x + 3.6, z + 2.2, 3); k.bench(x + 2.8, z + 1.2);
    for (let i = 0; i < 5; i++) k.box(x + 0.6 + i * 0.55, y, z - 0.4 + Math.sin(i) * 0.7, 0.7, 0.04, 0.7, 0xe8d6a3);
    for (const [dx, dz, c] of [[-3.8, 1.8, 0xf08aa8], [-3.2, 2.2, 0xf2d24a], [0.2, -2.2, 0xffffff]]) k.ball(x + dx, y, z + dz, 0.35, c, 3, 5);
    k.part('duck', [x - 1.4, y + 0.05, z + 0.4], () => { k.box(x - 1.4, y + 0.05, z + 0.4, 0.5, 0.25, 0.3, 0xffffff); k.box(x - 1.15, y + 0.25, z + 0.4, 0.2, 0.22, 0.18, 0x2e7d32); });
  },
  fair(k) { // the Fairground: the Ferris wheel, the carousel, striped stalls and bunting
    const { x, y, z } = k, wx = x + 1.6, wy = y + 4.8, wz = z - 1.4, R = 3.4;
    for (const s of [-1, 1]) for (const e of [-0.4, 0.4]) k.sheet([wx + s * 2, y, wz + e], [wx + s * 1.6, y, wz + e], [wx + s * 0.12, wy, wz + e], [wx + s * 0.32, wy, wz + e], 0x7a5aa0);
    k.part('wheel', [wx, wy, wz], () => {
      for (let i = 0; i < 16; i++) {
        const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2, P = (/** @type {number} */ r, /** @type {number} */ a) => [wx + Math.sin(a) * r, wy + Math.cos(a) * r, wz];
        k.sheet(P(R - 0.22, a0), P(R + 0.22, a0), P(R + 0.22, a1), P(R - 0.22, a1), 0xf2d24a);
        if (i % 2 === 0) { k.sheet(P(0, a0), P(0.18, a0 + 0.06), P(R, a0 + 0.02), P(R, a0 - 0.02), 0xffffff); const g = P(R + 0.4, a0); k.box(g[0], g[1] - 0.6, wz, 0.75, 0.7, 0.75, [0xe5484d, 0x3d8fe0, 0x4cc38a, 0xf2a03a][(i / 2) % 4]); }
      }
    });
    const cx = x - 2.9, cz = z - 0.8;
    k.drum(cx, y, y + 0.35, cz, 1.9, 0xf3e3c3, 0xc58a4a, 14);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(cx + Math.sin(a) * 1.5, y + 0.35, cz + Math.cos(a) * 1.5, 0.1, 1.6, 0.1, 0xf2d24a); }
    k.part('carousel', [cx, y + 1.95, cz], () => {
      for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2; k.tri([cx + Math.sin(a0) * 2.2, y + 1.95, cz + Math.cos(a0) * 2.2], [cx + Math.sin(a1) * 2.2, y + 1.95, cz + Math.cos(a1) * 2.2], [cx, y + 3.1, cz], i % 2 ? 0xffffff : 0xe5484d); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; k.box(cx + Math.sin(a) * 1.2, y + 0.6, cz + Math.cos(a) * 1.2, 0.35, 0.4, 0.7, [0xffffff, 0xf2a03a, 0x8a5a2b][i % 3], a); }
    });
    for (const [dx, c] of [[-4.4, 0x4cc38a], [4, 0xf2a03a]]) {
      k.box(x + dx, y, z + 2.2, 2, 1.1, 1.1, 0xf3e3c3);
      for (let i = 0; i < 4; i++) k.quad([x + dx - 1.1 + i * 0.55, y + 1.5, z + 2.9], [x + dx - 0.55 + i * 0.55, y + 1.5, z + 2.9], [x + dx - 0.55 + i * 0.55, y + 1.9, z + 1.7], [x + dx - 1.1 + i * 0.55, y + 1.9, z + 1.7], i % 2 ? 0xf2d24a : c);
      k.box(x + dx - 0.9, y, z + 2.7, 0.1, 1.5, 0.1, 0xffffff); k.box(x + dx + 0.9, y, z + 2.7, 0.1, 1.5, 0.1, 0xffffff);
    }
    k.box(x - 4.6, y, z - 1.2, 0.14, 3.4, 0.14, 0xe5484d); k.box(x - 0.6, y, z - 2.6, 0.14, 3.4, 0.14, 0xe5484d);
    k.bunting('bunting', [x - 4.6, y + 3.3, z - 1.2], [x - 0.6, y + 3.3, z - 2.6]);
  },
  farm(k) { // Appletree Farm: the big red barn with its white doors, the silo, hay, a fenced paddock and the apple trees
    const { x, y, z } = k, bx = x - 1, bz = z - 1.3, w = 4.4, d = 3.4, wh = 2.6;
    k.box(bx, y, bz, w, wh, d, 0xc2412e);
    const x0 = bx - w / 2 - 0.1, x1 = bx + w / 2 + 0.1, z0 = bz - d / 2 - 0.15, z1 = bz + d / 2 + 0.15, Y = y + wh;
    const prof = [[z1, Y], [bz + d * 0.32, Y + 1.1], [bz, Y + 1.6], [bz - d * 0.32, Y + 1.1], [z0, Y]]; // the gambrel roof's two slopes a side
    for (let i = 1; i < prof.length; i++) k.quad([x0, prof[i - 1][1], prof[i - 1][0]], [x1, prof[i - 1][1], prof[i - 1][0]], [x1, prof[i][1], prof[i][0]], [x0, prof[i][1], prof[i][0]], i < 3 ? 0x7a3a30 : 0x5e2c24);
    for (let i = 1; i < prof.length - 2; i++) { k.tri([bx + w / 2, Y, bz], [bx + w / 2, prof[i][1], prof[i][0]], [bx + w / 2, prof[i + 1][1], prof[i + 1][0]], 0xa83626); k.tri([bx - w / 2, Y, bz], [bx - w / 2, prof[i + 1][1], prof[i + 1][0]], [bx - w / 2, prof[i][1], prof[i][0]], 0xa83626); }
    k.tri([bx + w / 2, Y, z1 - 0.15], [bx + w / 2, Y, bz], [bx + w / 2, prof[1][1], prof[1][0]], 0xa83626); k.tri([bx + w / 2, Y, bz], [bx + w / 2, Y, z0 + 0.15], [bx + w / 2, prof[3][1], prof[3][0]], 0xa83626);
    k.tri([bx - w / 2, Y, bz], [bx - w / 2, Y, z1 - 0.15], [bx - w / 2, prof[1][1], prof[1][0]], 0xa83626); k.tri([bx - w / 2, Y, z0 + 0.15], [bx - w / 2, Y, bz], [bx - w / 2, prof[3][1], prof[3][0]], 0xa83626);
    k.box(bx - 0.4, y, bz + d / 2 + 0.03, 1.8, 2, 0.1, 0xf3e8d0); k.box(bx - 0.4, y + 0.15, bz + d / 2 + 0.09, 1.5, 1.7, 0.06, 0xb5352a);
    k.sheet([bx - 1.15, y + 0.2, bz + d / 2 + 0.14], [bx - 1.0, y + 0.2, bz + d / 2 + 0.14], [bx + 0.35, y + 1.8, bz + d / 2 + 0.14], [bx + 0.2, y + 1.8, bz + d / 2 + 0.14], 0xf3e8d0);
    k.sheet([bx + 0.2, y + 0.2, bz + d / 2 + 0.14], [bx + 0.35, y + 0.2, bz + d / 2 + 0.14], [bx - 1.0, y + 1.8, bz + d / 2 + 0.14], [bx - 1.15, y + 1.8, bz + d / 2 + 0.14], 0xf3e8d0);
    k.box(bx + 0.4, y + 3.2, bz + d / 2 + 0.03, 0.9, 0.8, 0.1, 0x3a2a20);
    k.drum(x + 2.6, y, y + 5, z - 1.8, 0.95, null, 0xcfd3d6, 12); k.ball(x + 2.6, y + 5, z - 1.8, 0.98, 0x9aa0a6, 4, 12);
    for (let i = 1; i < 5; i++) k.drum(x + 2.6, y + i * 1.1, y + i * 1.1 + 0.08, z - 1.8, 0.98, null, 0xa9aeb3, 12);
    for (const [dx, dz] of [[3, 1.6], [3.8, 1.9], [3.4, 2.5]]) k.drum(x + dx, y + 0.05, y + 0.75, z + dz, 0.38, 0xf0d88a, 0xe3c25a, 8);
    k.fence(x - 4.8, z + 2.6, x - 2.8, z + 2.6); k.fence(x - 4.8, z + 2.6, x - 4.8, z - 0.4);
    for (const [dx, dz] of [[4.6, 0.4], [4.4, -1.8]]) { k.tree(x + dx, z + dz, 0.6, 0x5eae52); for (let i = 0; i < 3; i++) k.box(x + dx + Math.sin(i * 2) * 0.55, y + 1.3, z + dz + 0.6, 0.16, 0.16, 0.16, 0xe5484d); }
    k.part('weathervane', [bx, Y + 1.6, bz], () => { k.box(bx, Y + 1.6, bz, 0.06, 0.6, 0.06, 0x333333); k.box(bx, Y + 2.1, bz, 0.7, 0.1, 0.1, 0x333333); });
  },
  docks(k) { // the Old Docks: the boardwalk over the water, painted sheds, crates, the crane and boats
    const { x, y, z } = k;
    k.box(x, y - 0.16, z + 2.6, 9.4, 0.02, 2.6, 0x4f9ac8);
    k.box(x - 0.6, y - 0.1, z + 1.4, 7, 0.28, 1.4, 0xb98a58);
    for (let i = 0; i < 5; i++) k.box(x - 3.6 + i * 1.6, y - 0.9, z + 2.05, 0.3, 1, 0.3, 0x6b4426);
    for (let i = 0; i < 4; i++) k.box(x + 2.2, y - 0.1, z + 1.6 + i * 0.5, 2.2, 0.22, 0.4, 0xc79a68);
    k.house(x - 3.2, z - 1.2, 2.4, 2, 2, 0xc8553f, 0x4a5568); k.house(x - 0.3, z - 1.6, 2.6, 2.2, 2.4, 0x3f8f8a, 0x5a4a3a, { door: 0xf2d24a }); k.house(x + 2.6, z - 1.2, 2.2, 2, 1.8, 0xf2c45a, 0x6b4a3a);
    k.box(x - 1.8, y, z + 0.3, 0.8, 0.8, 0.8, 0xc58a4a); k.box(x - 1.1, y, z + 0.5, 0.6, 0.6, 0.6, 0xa8703a); k.drum(x + 0.6, y, y + 0.75, z + 0.4, 0.3, 0x5a3a20, 0x7a5230, 8);
    k.lamp(x - 4.2, z + 0.6, 2.6); k.lamp(x + 1.6, z + 0.6, 2.6);
    k.box(x + 4.3, y, z - 0.2, 0.4, 5, 0.4, 0xf2a03a);
    k.part('crane', [x + 4.3, y + 5, z - 0.2], () => { k.box(x + 3.2, y + 4.8, z - 0.2, 3.2, 0.35, 0.35, 0xf2a03a); k.box(x + 1.9, y + 3.6, z - 0.2, 0.06, 1.2, 0.06, 0x333333); k.box(x + 1.9, y + 3.3, z - 0.2, 0.5, 0.35, 0.5, 0x3d8fe0); });
    k.boat('boat', x + 3.4, z + 2.8, Math.PI / 2, 0xe5484d, 2.8);
    k.boat('boat2', x - 3.2, z + 2.9, -Math.PI / 2, 0x3d6fb0, 2.4, 0xffffff);
  },
  seaside(k) { // the Seaside: the striped sand cliff, the beach with umbrellas and towels, a beach hut, dune grass and a sandcastle
    const { x, y, z } = k;
    k.box(x, y - 0.06, z + 0.6, 9.6, 0.1, 5.4, 0xecd9a8);
    for (let i = 0; i < 4; i++) k.box(x - 1.4, y + i * 0.8, z - 2.4 + i * 0.12, 6.6 - i * 0.5, 0.8, 1.6 - i * 0.2, [0xd9b27a, 0xe8cc96, 0xc9a06a, 0xe0c08a][i]);
    k.tree(x - 1.4, z - 2.4, 0.5, 0x6cba5a, y + 3.2);
    k.house(x + 3.4, z - 1.3, 1.6, 1.4, 1.6, 0x6fc0d8, 0xf2d24a, { win: 0 });
    for (const [dx, dz, c] of [[-2.8, 1.1, 0xe5484d], [2.6, 0.9, 0x3d8fe0]]) {
      k.box(x + dx, y, z + dz, 0.1, 2.2, 0.1, 0xf3efe6);
      k.part(`umbrella${dx < 0 ? 1 : 2}`, [x + dx, y + 2.2, z + dz], () => { for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2; k.tri([x + dx + Math.sin(a0) * 1.4, y + 1.8, z + dz + Math.cos(a0) * 1.4], [x + dx + Math.sin(a1) * 1.4, y + 1.8, z + dz + Math.cos(a1) * 1.4], [x + dx, y + 2.4, z + dz], i % 2 ? 0xffffff : c); } });
      k.box(x + dx + 0.6, y, z + dz + 0.9, 1.6, 0.05, 0.8, dx < 0 ? 0xf2d24a : 0xf06a8a);
    }
    k.drum(x + 4.2, y, y + 0.5, z + 2.6, 0.6, 0xe8cc96, 0xd9b27a, 8); k.drum(x + 4.2, y + 0.5, y + 0.9, z + 2.6, 0.3, 0xe8cc96, 0xd9b27a, 6); k.cone(x + 4.2, y + 0.9, z + 2.6, 0.2, 0.4, 0xd9b27a, 5);
    k.ball(x - 0.4, y + 0.3, z + 2.6, 0.3, 0xf06a8a, 3, 6);
    for (const [dx, dz] of [[-4.2, -0.6], [-3.8, 2.4], [4.4, 0.4], [0.2, -1]]) for (let i = 0; i < 3; i++) k.cone(x + dx + i * 0.2, y, z + dz, 0.1, 0.9 + i * 0.2, 0x9cbf6a, 3);
  },
  lighthouse(k) { // Lighthouse Point: the red-and-white tower on its grassy block with layered cliff sides, the keeper's hut, steps, rocks
    const { x, y, z } = k;
    for (let i = 0; i < 3; i++) k.box(x, y + i * 0.45, z - 1.6, 8.6 - i * 0.2, 0.45, 3.4 - i * 0.2, [0xb59a78, 0xc9ae88, 0x9c8a6a][i]);
    k.box(x, y + 1.35, z - 1.6, 8.2, 0.12, 3, 0x8cc265);
    const ty = y + 1.45, tx = x + 1.2, tz = z - 1.8;
    for (let i = 0; i < 6; i++) k.drum(tx, ty + i * 1, ty + (i + 1) * 1, tz, 1.3 - i * 0.12, null, i % 2 ? 0xf5f1e8 : 0xd4443a, 12, 1.3 - (i + 1) * 0.12);
    k.drum(tx, ty + 6, ty + 6.15, tz, 1.15, 0x555555, 0x555555, 12);
    k.part('lamp', [tx, ty + 6.6, tz], () => { k.drum(tx, ty + 6.15, ty + 7, tz, 0.6, null, 0xffe27a, 10); for (const sgn of [-1, 1]) k.sheet([tx, ty + 6.45, tz], [tx + sgn * 2.2, ty + 6.3, tz], [tx + sgn * 2.2, ty + 6.9, tz], [tx, ty + 6.75, tz], 0xfff4c0); });
    k.cone(tx, ty + 7, tz, 0.85, 0.9, 0x3a4a5c, 10);
    k.house(x - 2.4, z - 1.7, 2.2, 1.6, 1.5, 0xf3efe6, 0x3a4a5c, { y: ty });
    for (let i = 0; i < 4; i++) k.box(x - 3.4, y + i * 0.35, z + 1.1 - i * 0.3, 1, 0.35, 0.3, 0x9a8f80);
    for (const [dx, dz, r] of [[3.8, 2.4, 0.7], [4.4, 1.2, 0.5], [-4.2, 2.4, 0.55]]) k.drum(x + dx, y - 0.1, y + r, z + dz, r, 0x9a98a0, 0x8a8890, 5, r * 0.5);
    k.flag('flag', x + 3.4, z - 2.2, 2.4, 0x3d6fb0, ty);
  },
  greenhouse(k) { // the Greenhouse: an arched glass hall with palms inside, a lily pond and flowers
    const { x, y, z } = k, w = 7, d = 4, cz = z - 1.4;
    k.box(x, y, cz, w, 1.4, d, 0xcfeee8);
    const arch = (/** @type {number} */ t) => [Math.cos(t) * (d / 2), Math.sin(t) * 1.8];
    for (let i = 0; i < 8; i++) {
      const [z0, h0] = arch((i / 8) * Math.PI), [z1, h1] = arch(((i + 1) / 8) * Math.PI);
      k.quad([x + w / 2, y + 1.4 + h0, cz + z0], [x + w / 2, y + 1.4 + h1, cz + z1], [x - w / 2, y + 1.4 + h1, cz + z1], [x - w / 2, y + 1.4 + h0, cz + z0], i % 2 ? 0xbfe8e2 : 0xd4f2ee);
      for (const sx of [-1, 1]) k.tri([x + sx * w / 2, y + 1.4, cz], [x + sx * w / 2, y + 1.4 + (sx > 0 ? h1 : h0), cz + (sx > 0 ? z1 : z0)], [x + sx * w / 2, y + 1.4 + (sx > 0 ? h0 : h1), cz + (sx > 0 ? z0 : z1)], 0xc6ece6);
    }
    for (let i = 0; i < 5; i++) k.box(x - 3 + i * 1.5, y, cz + d / 2 + 0.03, 0.12, 1.4, 0.08, 0xffffff);
    k.box(x, y, cz + d / 2 + 0.04, 1, 1.3, 0.1, 0xa8d8c8);
    for (const dx of [-2.2, 2.2]) k.palm(x + dx, cz, 0, 0.55, y + 0.4);
    k.water(x - 3, z + 2.4, 1.1, 0x5aa8d8, 1.4);
    for (const [dx, dz] of [[-3.3, 2.3], [-2.6, 2.6]]) k.disc(x + dx, y + 0.08, z + dz, 0.25, 0x4ea64a, 6);
    for (let i = 0; i < 8; i++) k.box(x + 0.8 + (i % 4) * 0.9, y, z + 2.2 + Math.floor(i / 4) * 0.6, 0.25, 0.3, 0.25, [0xf08aa8, 0xf2d24a, 0xffffff, 0xb98cf0][i % 4]);
  },
  roofs(k) { // the Rooftops: a terrace of brick houses with chimney pots, the stepped-gable clock house, garages and bins
    const { x, y, z } = k, H = [3.2, 3.8, 3.4, 4.2];
    H.forEach((h, i) => { const bx = x - 4 + i * 1.9; k.house(bx, z - 1.2, 1.9, 2.6, h, [0xa8523f, 0x9a4a3a, 0xb5654a, 0x8e4434][i], 0x4a4a5a, { roofH: 0.9, win: 1, chim: 0.8 }); k.glow(() => k.box(bx, y + h * 0.75, z + 0.12, 0.5, 0.45, 0.08, 0xffe9a0)); });
    const gx = x + 3.6, gz = z - 1.4;
    k.box(gx, y, gz, 2.4, 5.4, 2.4, 0xc9b8a0);
    for (let i = 0; i < 3; i++) k.box(gx, y + 5.4 + i * 0.5, gz + 1.15, 2.2 - i * 0.7, 0.5, 0.15, 0xc9b8a0);
    k.roof(gx, y + 5.4, gz, 2.4, 2.4, 1.2, 0x5a4a68);
    k.box(gx, y + 3.6, gz + 1.22, 1.1, 1.1, 0.06, 0xf5f1e8); k.box(gx, y + 4.1, gz + 1.27, 0.08, 0.4, 0.04, 0x222222); k.box(gx + 0.15, y + 4.1, gz + 1.27, 0.3, 0.06, 0.04, 0x222222);
    for (const [dx, c] of [[-4.2, 0x2f5a3a], [-2.6, 0x3d5a8a]]) k.box(x + dx, y, z + 1.8, 1.5, 1.1, 1.4, c);
    for (const dx of [3.4, 4]) k.drum(x + dx, y, y + 0.8, z + 1.9, 0.3, 0x333a40, 0x4a5560, 8);
  },
  market(k) { // the Market Square: tall painted townhouses, the fountain, striped stalls and bunting across the square
    const { x, y, z } = k, C = [0xf1d27a, 0xf0a8b8, 0x8fb8e0, 0xf3e3c3, 0xe5735a];
    C.forEach((c, i) => k.house(x - 4 + i * 2, z - 2.2 + Math.abs(i - 2) * 0.35, 2, 1.8, 3.6 + (i % 2) * 0.8, c, i % 2 ? 0x8a3a30 : 0x4a5568, { win: 2, trim: 0xffffff }));
    k.disc(x, y + 0.02, z + 0.8, 3.4, 0xc9b8a0, 20);
    k.drum(x, y, y + 0.5, z - 0.4, 1.2, 0x6cc3e8, 0xd8d0c0, 14); k.drum(x, y + 0.5, y + 1.4, z - 0.4, 0.25, null, 0xd8d0c0, 8); k.drum(x, y + 1.4, y + 1.55, z - 0.4, 0.6, 0x6cc3e8, 0xd8d0c0, 10);
    for (const [dx, c] of [[-3.4, 0xe5484d], [3.4, 0x4cc38a]]) {
      k.box(x + dx, y, z + 1.6, 1.8, 0.9, 0.9, 0xc58a4a);
      for (let i = 0; i < 4; i++) k.quad([x + dx - 1 + i * 0.5, y + 1.7, z + 2.3], [x + dx - 0.5 + i * 0.5, y + 1.7, z + 2.3], [x + dx - 0.5 + i * 0.5, y + 2.1, z + 1.1], [x + dx - 1 + i * 0.5, y + 2.1, z + 1.1], i % 2 ? 0xffffff : c);
      for (const e of [-0.85, 0.85]) k.box(x + dx + e, y, z + 2.2, 0.08, 1.7, 0.08, 0x6b4426);
      for (let i = 0; i < 3; i++) k.ball(x + dx - 0.5 + i * 0.5, y + 1, z + 1.6, 0.2, [0xe5484d, 0xf2a03a, 0x6cbf4a][i], 3, 5);
    }
    k.bunting('bunting', [x - 4.4, y + 3.6, z - 1], [x + 4.4, y + 3.6, z - 1], 9);
  },
  house(k) { oldHouse(k, 0xc9a77a, 0xa0473a); },
  family(k) { oldHouse(k, 0xe8b8a0, 0x6b4a3a); },
};

/** The Old House (and the family's own): two storeys, a bay window, a porch on posts, a garden path, hedges and a gate. */
function oldHouse(/** @type {Kit} */ k, /** @type {number} */ wall, /** @type {number} */ rf) {
  const { x, y, z } = k;
  k.box(x, y, z - 1.4, 5.6, 3.8, 3.4, wall);
  k.roof(x, y + 3.8, z - 1.4, 6.2, 3.9, 2.4, rf);
  k.box(x + 1.9, y + 4.6, z - 1.9, 0.7, 2.2, 0.7, 0x8a6a5a); k.box(x - 1.9, y + 4.4, z - 1.9, 0.6, 2, 0.6, 0x8a6a5a);
  k.box(x - 1.6, y, z + 0.4, 1.6, 2, 0.6, wall); k.glow(() => k.box(x - 1.6, y + 0.6, z + 0.72, 1.3, 0.9, 0.06, 0xffe9a0)); k.roof(x - 1.6, y + 2, z + 0.4, 1.8, 0.8, 0.5, rf);
  k.box(x + 0.9, y, z + 0.32, 0.9, 1.6, 0.08, 0x4a2e1a); k.box(x + 0.9, y + 1.7, z + 0.55, 1.6, 0.12, 0.6, 0x8a6a5a);
  k.glow(() => { for (const dx of [-1.8, 0, 1.8]) k.box(x + dx, y + 2.4, z + 0.32, 0.8, 0.8, 0.08, 0xffe9a0); });
  k.box(x + 0.9, y, z + 2, 1, 0.04, 2.6, 0x9a8f80);
  for (const sx of [-1, 1]) k.box(x + sx * 4.2, y, z + 0.8, 0.6, 0.7, 4, 0x3f7a40);
  for (const sx of [-1, 1]) k.tree(x + sx * 4.4, z - 2.6, 0.75, 0x5eae52);
}

/**
 * Draw the landmark of stop `s` into `soup`.
 * @param {import('./soup.js').Soup} soup the triangle heap
 * @param {{ id: string, x: number, z: number, h: number, color?: string }} s
 * @param {(hex: number) => number[]} col hex to rgb
 * @param {(name: string, pivot: number[], draw: (ps: import('./soup.js').Soup) => void) => void} [partCb] a moving part, drawn
 *   round its pivot (default: into the same soup)
 * @param {import('./soup.js').Soup | null} [glow] where the windows and bulbs go (default: into the same soup)
 */
export function drawLandmark(soup, s, col, partCb = (_n, _p, draw) => draw(soup), glow = null) {
  const k = landmarkKit(soup, s, col, partCb, glow);
  const draw = STREET[s.id] ?? BOARD_LANDMARKS[s.id] ?? ((kk) => { kk.box(kk.x + 3, kk.y, kk.z, 0.5, 3.2, 0.5, 0x7a4a2a); kk.box(kk.x + 2.1, kk.y + 2.2, kk.z, 1.9, 1.1, 0.14, 0xc9b08a); });
  draw(k);
}
