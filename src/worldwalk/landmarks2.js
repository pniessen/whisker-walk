// The walkable world map's landmarks for her board's places (the Pines, the Moor, the River, the Woods, the Gorge) and the places
// a teleport gate leads to (the Treehouse village, the Reef, the Crystal Cave, the Moon, the Jungle lodge, Snowville): each a small
// miniature of the place itself. See landmarks.js (the street places, and drawLandmark) and landmarkkit.js (the pieces).

/** @typedef {import('./landmarkkit.js').Kit} Kit */

/** @type {Record<string, (k: Kit) => void>} */
export const BOARD_LANDMARKS = {
  pines(k) { // the Pines and Swamp: a stand of tall firs by a reedy pool, a round tree, toadstools and rocks
    const { x, y, z } = k;
    for (const [dx, dz, sc, c] of [[-3.6, -1, 1.3, 0x3f7a58], [-1.6, -2, 1.75, 0x356b4e], [0.6, -1.2, 1.45, 0x4a8664], [2.4, -2.2, 1.2, 0x3f7a58], [4.2, -0.8, 1, 0x356b4e]]) k.fir(x + dx, z + dz, sc, c);
    k.water(x - 1.2, z + 2, 1.6, 0x4f8fb0, 1.6);
    for (let i = 0; i < 6; i++) k.cone(x - 3.6 + (i % 3) * 0.3, y, z + 1.6 + Math.floor(i / 3) * 0.6, 0.08, 1.2 + (i % 2) * 0.4, i % 2 ? 0x8a6a3a : 0x7fae5a, 3);
    k.tree(x + 2.8, z + 1.4, 0.65, 0x6cba5a);
    for (const dx of [1.2, 1.6]) { k.box(x + dx, y, z + 2.6, 0.12, 0.35, 0.12, 0xf3e8d0); k.cone(x + dx, y + 0.35, z + 2.6, 0.3, 0.25, 0xe5484d, 6); }
    k.drum(x + 4.4, y - 0.1, y + 0.6, z + 2, 0.6, 0x9a98a0, 0x8a8890, 5, 0.3);
  },
  moor(k) { // the Moor: wide open heath, a channel of water with a log bridge, standing stones, heather and a lone tree
    const { x, y, z } = k;
    k.box(x - 0.6, y - 0.05, z + 1.4, 9.4, 0.08, 1.4, 0x4f8fc0);
    k.box(x - 3.4, y + 0.1, z + 1.4, 0.7, 0.3, 2.2, 0x7a5230); k.box(x - 3.4, y + 0.15, z + 0.6, 0.12, 0.6, 0.12, 0x5a3a20);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(x + 1 + Math.sin(a) * 2.6, y, z - 1.4 + Math.cos(a) * 1.6, 0.8, 2.2 + (i % 2) * 1.4, 0.7, 0x9a98a8, a); }
    k.box(x + 1, y + 3.4, z - 1.4, 2.4, 0.5, 0.7, 0x8a8898);
    for (const [dx, dz] of [[-3.6, -1], [-2.4, -2.2], [-4, 0.2], [3.8, 0.4], [4.2, -2], [-1, -2.8]]) k.ball(x + dx, y, z + dz, 0.6, 0xa86ab8, 3, 6, 0.7);
    k.tree(x - 3.4, z - 2.8, 0.8, 0x6a9a52);
    for (const [dx, dz] of [[2.6, 2.4], [-3.8, 2.4]]) k.drum(x + dx, y - 0.1, y + 0.45, z + dz, 0.5, 0x9a98a0, 0x8a8890, 5, 0.25);
  },
  river(k) { // the River and Marshes: a lily pond, reeds and cattails, willows, a little jetty and stepping stones
    const { x, y, z } = k;
    k.water(x, z + 0.6, 2.4, 0x5a9ab8, 1.5);
    for (const [dx, dz] of [[-1.4, 0.2], [0.8, 1], [1.6, -0.2], [-0.4, 1.6]]) { k.disc(x + dx, y + 0.08, z + dz, 0.4, 0x4ea64a, 6); }
    k.disc(x + 0.8, y + 0.12, z + 1, 0.15, 0xf08aa8, 5);
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 9) * Math.PI; k.cone(x + Math.sin(a) * 4, y, z + 0.6 + Math.cos(a) * 2.8, 0.08, 1.3 + (i % 3) * 0.3, i % 3 ? 0x7fae5a : 0x8a6a3a, 3); if (i % 3 === 0) k.box(x + Math.sin(a) * 4, y + 1.3, z + 0.6 + Math.cos(a) * 2.8, 0.14, 0.35, 0.14, 0x6b4426); }
    for (const [dx, dz, sc] of [[-3.6, -1.8, 1], [3.4, -2, 1.15]]) { k.tree(x + dx, z + dz, sc, 0x8fbf6a); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(x + dx + Math.sin(a) * 1.1 * sc, y + 1.2 * sc, z + dz + Math.cos(a) * 1.1 * sc, 0.1, 1.2 * sc, 0.1, 0x7fae5a); } }
    k.box(x + 2.6, y + 0.15, z + 1.6, 2.2, 0.15, 0.9, 0xa8703a); for (const e of [1.8, 3.4]) k.box(x + e, y - 0.3, z + 2, 0.16, 0.6, 0.16, 0x6b4426);
    for (let i = 0; i < 4; i++) k.drum(x - 3 + i * 0.7, y, y + 0.12, z + 2.6 + (i % 2) * 0.3, 0.28, 0xb0aaa0, 0x9a948a, 6);
    k.part('frog', [x + 1.6, y + 0.1, z - 0.2], () => k.ball(x + 1.6, y + 0.18, z - 0.2, 0.2, 0x4cc38a, 3, 5, 0.7));
  },
  woods(k) { // the Woods: a great oak, a ring of round trees, crossing dirt paths, a stream, a stump, a log and toadstools
    const { x, y, z } = k;
    k.box(x, y, z + 1.6, 9, 0.04, 1, 0xb08a5a); k.box(x + 1.4, y, z, 1, 0.04, 5, 0xb08a5a);
    k.box(x - 1, y - 0.02, z - 2.6, 8.6, 0.06, 0.6, 0x5aa8d8);
    k.drum(x - 1.4, y, y + 3, z - 0.6, 0.6, null, 0x7a5230, 7); k.ball(x - 1.4, y + 4.4, z - 0.6, 2.5, 0x5eae52, 4, 9, 0.85); k.ball(x - 0.2, y + 3.6, z - 0.2, 1.4, 0x6cba5a, 3, 7);
    for (const [dx, dz, sc, c] of [[3.4, -1.4, 0.9, 0x4e9a46], [-4.4, 0.4, 0.75, 0x6cba5a], [4.4, 1, 0.7, 0x5eae52]]) k.tree(x + dx, z + dz, sc, c);
    k.drum(x + 2.6, y, y + 0.4, z + 2.6, 0.45, 0xd9b98a, 0x7a5230, 8);
    k.box(x - 3.4, y, z + 2.6, 2, 0.45, 0.45, 0x7a5230, 0.3);
    for (const dx of [-2.2, -1.8]) { k.box(x + dx, y, z + 1, 0.12, 0.35, 0.12, 0xf3e8d0); k.cone(x + dx, y + 0.35, z + 1, 0.32, 0.25, 0xe5484d, 6); }
    k.part('squirrel', [x + 3.4, y, z - 0.6], () => { k.box(x + 3.4, y, z - 0.6, 0.3, 0.35, 0.45, 0xc0622e); k.box(x + 3.4, y + 0.2, z - 0.95, 0.2, 0.5, 0.2, 0xc0622e); });
  },
  gorge(k) { // the Gorge: tall sandy canyon walls in layers, the blue stream down the middle, firs on the rims, a rope bridge
    const { x, y, z } = k;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) k.box(x + sx * (2.4 + i * 0.12), y + i * 1.6, z - 2, 2.6 - i * 0.2, 1.6, 4 - i * 0.3, [0xd9c39a, 0xc9ae88, 0xe3cfa6, 0xbfa27a][i]);
      k.fir(x + sx * 3.2, z - 2.2, 0.7, 0x3f7a58, 0, y + 6.4); k.fir(x + sx * 2.4, z - 0.4, 0.55, 0x4a8664, 0, y + 6.4);
    }
    k.box(x, y - 0.05, z - 1.6, 1.2, 0.1, 4.6, 0x5aa8d8);
    k.box(x, y, z + 2.2, 2.6, 0.06, 1.6, 0xe8d6a3);
    k.part('bridge', [x, y + 5.6, z - 1.6], () => { for (let i = 0; i < 7; i++) k.box(x - 1.5 + i * 0.5, y + 5.6 - Math.sin((i / 6) * Math.PI) * 0.35, z - 1.6, 0.4, 0.08, 0.9, 0xa8703a); for (const e of [-0.45, 0.45]) k.box(x, y + 6.2, z - 1.6 + e, 3.4, 0.04, 0.04, 0xd9c39a); });
    for (const [dx, dz] of [[-2.2, 1.8], [2.4, 1.2]]) k.drum(x + dx, y, y + 0.5, z + dz, 0.4, 0xb0a080, 0x9a8a6a, 5, 0.2);
  },
  treehouse(k) { // the Treehouse village: two great trees with huts on their platforms, a rope bridge between, a ladder, lanterns
    const { x, y, z } = k;
    for (const [dx, dz, ph, hut] of [[-2.6, -0.8, 2.8, 0xd9a86c], [2.8, -1.4, 3.6, 0xc58a4a]]) {
      k.drum(x + dx, y, y + ph + 3.2, z + dz, 0.75, null, 0x7a5230, 8, 0.5);
      k.drum(x + dx, y + ph - 0.2, y + ph, z + dz, 1.9, 0xb98a58, 0x8a5a2b, 12);
      k.house(x + dx, z + dz + 0.2, 1.7, 1.4, 1.2, hut, 0xb5533c, { y: y + ph, win: 1 });
      k.ball(x + dx, y + ph + 4, z + dz, 2.3, 0x4e9a46, 4, 9, 0.8); k.ball(x + dx + 1, y + ph + 3.2, z + dz + 0.6, 1.3, 0x5eae52, 3, 7);
      k.glow(() => k.box(x + dx + 1.8, y + ph - 0.5, z + dz + 0.4, 0.2, 0.3, 0.2, 0xffd36a)); // its lantern
    }
    for (let i = 0; i < 8; i++) { const t = i / 7; k.box(x - 0.8 + t * 1.8, y + 2.8 + t * 0.8 - Math.sin(t * Math.PI) * 0.4, z - 1.1, 0.25, 0.08, 0.8, 0xa8703a); }
    for (let i = 0; i < 5; i++) k.box(x - 2.6, y + i * 0.55, z + 1.2, 0.9, 0.08, 0.08, 0x8a5a2b);
    for (const e of [-0.45, 0.45]) k.box(x - 2.6 + e, y, z + 1.2, 0.08, 2.8, 0.08, 0x8a5a2b);
    k.box(x + 3.6, y, z + 2.2, 0.14, 0.9, 0.14, 0x6b4426); k.box(x + 3.6, y + 0.9, z + 2.2, 0.6, 0.4, 0.35, 0xe5484d);
  },
  reef(k) { // the Reef: the stone arch gate, branching coral, sea fans, seaweed, a lifebuoy, a crab and fish
    const { x, y, z } = k;
    for (const sx of [-1, 1]) k.box(x + sx * 1.8, y, z - 1, 1, 4, 1.1, 0x8a8f99);
    k.box(x, y + 4, z - 1, 5, 0.9, 1.3, 0x7a808a); k.box(x, y, z - 1.45, 2.6, 4, 0.1, 0xdff4f8);
    for (let i = 0; i < 5; i++) k.cone(x - 1.6 + i * 0.8, y + 4.9, z - 1, 0.18, 0.5, [0xff7a8a, 0xf2d24a, 0x3d8fe0, 0xb98cf0, 0x4cc38a][i], 4);
    for (const [dx, dz, r, c] of [[-4, 0.4, 0.6, 0xff7a8a], [-3, 1.6, 0.5, 0xf5a25a], [3.4, 0.6, 0.7, 0xe86aa8], [4.2, -1.2, 0.5, 0xffb347]]) { k.cone(x + dx, y, z + dz, r, 2.4 + r * 2, c, 6); k.cone(x + dx + 0.5, y, z + dz + 0.3, r * 0.6, 1.7, k.dim(k.C(c), 1.1), 6); }
    for (const [dx, dz] of [[3.6, 2], [-3.8, 1.6], [4.6, 1.2]]) for (let i = 0; i < 2; i++) k.cone(x + dx + i * 0.3, y, z + dz, 0.12, 2 + i * 0.5, 0x3f9a4a, 3);
    k.ring(x + 3.2, y + 0.1, z - 2.4, 0.4, 0.75, 0xe5484d, 8);
    k.part('crab', [x - 2.8, y, z + 2.6], () => { k.box(x - 2.8, y, z + 2.6, 1.4, 0.55, 1, 0xe5484d); for (const sx of [-1, 1]) k.box(x - 2.8 + sx * 0.95, y + 0.3, z + 2.9, 0.6, 0.35, 0.4, 0xe5484d); for (const sx of [-0.3, 0.3]) k.box(x - 2.8 + sx, y + 0.55, z + 3, 0.18, 0.35, 0.18, 0x222222); });
    k.part('fish', [x + 2.4, y + 2.6, z - 2.4], () => { k.box(x + 2.4, y + 2.4, z - 2.4, 0.8, 0.45, 0.25, 0xf2a03a); k.tri([x + 2.8, y + 2.6, z - 2.4], [x + 3.3, y + 2.9, z - 2.4], [x + 3.3, y + 2.3, z - 2.4], 0xf2a03a); k.tri([x + 3.3, y + 2.9, z - 2.4], [x + 2.8, y + 2.6, z - 2.4], [x + 3.3, y + 2.3, z - 2.4], 0xf2a03a); });
  },
  crystal(k) { // the Crystal Cave: a purple cave mound with its dark mouth, great blue crystals, a glowing pool, blue mushrooms
    const { x, y, z } = k;
    k.ball(x, y - 0.4, z - 3, 3.6, 0x6a4a8a, 4, 10, 0.75); k.ball(x, y - 0.4, z - 0.9, 1.4, 0x241a30, 3, 8, 1.1);
    /** @type {(gx: number, gz: number, r: number, h: number, c: number, lean?: number) => void} */
    const gem = (gx, gz, r, h, c, lean = 0) => { k.drum(gx, y, y + h, gz, r, null, c, 6, r * 0.9); k.cone(gx + lean, y + h, gz, r * 0.9, r * 1.8, k.dim(k.C(c), 1.15), 6); };
    gem(x - 3, z + 0.4, 0.7, 3.4, 0x7fd0f0); gem(x - 2.2, z + 1, 0.45, 2.2, 0xb98cf0); gem(x - 3.8, z + 1.2, 0.4, 1.6, 0x9fe8f8);
    gem(x + 3, z + 0.2, 0.8, 4, 0x7fd0f0); gem(x + 3.9, z + 1, 0.45, 2, 0xe58cf0); gem(x + 2.2, z + 1.2, 0.35, 1.4, 0x9fe8d8);
    k.water(x + 0.4, z + 2.2, 1.3, 0x9ff0f8, 1.5);
    for (const [dx, dz, sc] of [[-3.4, 2.8, 1], [-2.9, 3.2, 0.7], [3.2, 3, 0.8]]) { k.drum(x + dx, y, y + 0.7 * sc, z + dz, 0.1, null, 0xe8e0f0, 5); k.ball(x + dx, y + 0.7 * sc, z + dz, 0.4 * sc, 0x7fb8f0, 3, 6, 0.5); }
  },
  moon(k) { // the Moon: a pale moon behind, the lunar lander on its legs, a flag, a monolith, craters, and the Earth hanging in the sky
    const { x, y, z } = k;
    k.ball(x - 1.6, y + 3.6, z - 3, 3, 0xf6f1d8, 5, 10); k.ball(x - 0.4, y + 4.8, z - 0.4, 0.6, 0xd8d1b0, 3, 6); k.ball(x - 3, y + 2.8, z - 0.5, 0.45, 0xd8d1b0, 3, 6);
    const lx = x + 3.4, lz = z + 0.2;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.box(lx + dx * 0.8, y, lz + dz * 0.8, 0.12, 1.2, 0.12, 0xb8b8b8); k.disc(lx + dx * 0.95, y + 0.03, lz + dz * 0.95, 0.25, 0xb8b8b8, 6); }
    k.box(lx, y + 1.1, lz, 1.8, 1, 1.8, 0xe0b84a); k.box(lx, y + 2.1, lz, 1.4, 1.1, 1.4, 0xe8e8ee); k.box(lx, y + 2.4, lz + 0.71, 0.5, 0.4, 0.06, 0x223344);
    k.flag('flag', x - 3.4, z + 2.2, 2.2, 0x3d8fe0);
    k.box(x - 4.4, y, z - 0.6, 0.9, 3.2, 0.3, 0x2a2a30);
    for (const [dx, dz, r] of [[0.4, 1, 0.8], [-1.4, 2.4, 0.5], [3.8, 2.6, 0.6]]) k.ring(x + dx, y + 0.04, z + dz, r * 0.6, r, 0xa8a8b0, 10); // (craters: flat)
    k.part('earth', [x + 4, y + 7.2, z - 1.6], () => { k.ball(x + 4, y + 7.2, z - 1.6, 0.9, 0x3d8fe0, 4, 8); k.ball(x + 4.2, y + 7.5, z - 1.05, 0.45, 0x4cc38a, 2, 5, 0.4); });
  },
  skyreach(k) { // Skyreach: a cloud island of puffs with a grassy top, two sky-flowers, a bell on a post, and Wisp the baby cloud above
    const { x, y, z } = k;
    for (const [dx, dz, r] of [[-3, 0.4, 1.7], [-1.2, 1.6, 1.9], [1.2, 1.7, 1.8], [3.1, 0.6, 1.6], [3.3, -1.8, 1.5], [0.3, -2.8, 1.8], [-2.8, -2, 1.6]]) k.ball(x + dx, y + 0.3, z + dz, r, 0xf6f9fd, 4, 8, 0.7);
    k.drum(x, y + 0.9, y + 1.1, z - 0.4, 3.3, 0x9fd68a, 0xf6f9fd, 14);
    for (const [dx, dz, c] of [[-1.6, 0.6, 0xf2c230], [1.8, -0.4, 0xe58cf0]]) { k.drum(x + dx, y + 1.1, y + 2.1, z + dz, 0.06, null, 0x4a8664, 4); k.ball(x + dx, y + 2.3, z + dz, 0.4, c, 3, 6); }
    k.drum(x + 0.2, y + 1.1, y + 3.4, z - 1, 0.1, null, 0x7a5230, 5); k.cone(x + 0.2, y + 2.7, z - 1, 0.55, 0.7, 0xf2c230, 6);
    k.part('wisp', [x - 2.6, y + 5.4, z - 0.6], () => { k.ball(x - 2.6, y + 5.4, z - 0.6, 0.9, 0xffffff, 4, 8, 0.8); k.ball(x - 2.2, y + 5.1, z - 0.2, 0.05, 0x2a3a5a, 2, 4); k.ball(x - 2.9, y + 5.1, z - 0.2, 0.05, 0x2a3a5a, 2, 4); });
  },
  jungle(k) { // the Jungle lodge: a long wooden lodge on stilts under a steep sloping roof, its deck and steps, palms and broad trees
    const { x, y } = k, z = k.z - 1; // (the lodge stands back, clear of the plaza's middle)
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) k.box(x - 3 + i * 1.5, y, z - 0.8 + e * 1.2, 0.2, 1, 0.2, 0x6b4426);
    k.box(x, y + 1, z - 0.8, 7, 0.2, 3.2, 0xb98a58); k.box(x - 0.4, y + 1.2, z - 1.2, 5, 1.6, 2, 0xc8a070);
    k.quad([x - 4, y + 2.4, z + 1.2], [x + 4, y + 2.4, z + 1.2], [x + 4, y + 3.8, z - 2.6], [x - 4, y + 3.8, z - 2.6], 0x7a5a2b);
    k.quad([x + 4, y + 3.8, z - 2.6], [x - 4, y + 3.8, z - 2.6], [x - 4, y + 3.6, z - 2.7], [x + 4, y + 3.6, z - 2.7], 0x5a3a1a);
    for (let i = 0; i < 4; i++) k.box(x + 1.2, y + i * 0.25, z + 0.9 + i * 0.3, 1.4, 0.25, 0.3, 0x9a7048);
    k.glow(() => {
      for (const dx of [-2.6, 0.4, 2.4]) k.box(x + dx, y + 1.7, z - 0.18, 0.7, 0.6, 0.06, 0xffe9a0);
      for (const dx of [-3, -1, 1, 3]) k.ball(x + dx, y + 2.1, z + 1, 0.14, 0xffd36a, 3, 5);
    });
    k.palm(x - 4.4, z + 1.4, 0.5, 0.8); k.palm(x + 4.4, z + 0.6, -0.5, 0.9);
    k.tree(x - 4.6, z - 2.6, 0.9, 0x3f9a4a); k.tree(x + 3.8, z - 3, 1, 0x58b35a);
    for (const [dx, dz] of [[-2.2, 2.6], [2.8, 2.4]]) k.ball(x + dx, y, z + dz, 0.7, 0x3f9a4a, 3, 6, 0.7);
  },
  terraces(k) { // Andean Terraces: four stone steps of green fields up a hillside, a stair, a standing stone, a llama and a drift of mist
    const { x, y, z } = k;
    for (let i = 0; i < 4; i++) {
      const w = 9 - i * 1.7, d = 2.2;
      k.box(x, y + i * 0.9, z + 1.6 - i * 1.5, w, 0.9, d, [0xb9ad92, 0xc4b89c, 0xcfc4a8, 0xd9cfb4][i]);
      k.box(x, y + i * 0.9 + 0.9, z + 1.6 - i * 1.5 + 0.1, w - 0.5, 0.06, d - 0.5, [0x7fae5a, 0x8cba62, 0x6ea04e, 0x9ac46c][i]);
    }
    for (let i = 0; i < 3; i++) k.box(x - 2.6 + i * 0.5, y + i * 0.9, z + 2.4 - i * 1.5, 0.9, 0.9, 1.2, 0x9a8f78);
    k.box(x + 2.6, y + 2.7, z - 2.2, 0.5, 1.8, 0.4, 0x8a8898);
    k.box(x - 0.6, y + 3.6, z - 3.6, 2.4, 1.2, 1.4, 0xc9b08a); k.roof(x - 0.6, y + 4.8, z - 3.6, 2.8, 1.8, 0.8, 0x8a6a3a);
    k.part('llama', [x + 2.2, y + 0.9, z + 1.2], () => { k.box(x + 2.2, y + 1.3, z + 1.2, 0.9, 0.7, 0.4, 0xf1e6d2); k.box(x + 2.6, y + 1.9, z + 1.2, 0.25, 0.9, 0.25, 0xf1e6d2); k.box(x + 2.7, y + 2.7, z + 1.2, 0.4, 0.3, 0.3, 0xe3d3b6); for (const dx of [-0.3, 0.3]) k.box(x + 2.2 + dx, y + 0.9, z + 1.2, 0.12, 0.4, 0.12, 0xd9c9aa); });
    for (const [dx, dz, r] of [[-3.8, 0.6, 1.1], [3.6, -1.4, 0.9], [-1.2, -1.2, 0.8]]) k.ball(x + dx, y + 1.9, z + dz, r, 0xf4f8fb, 3, 7, 0.45);
  },
  snowville(k) { // Snowville: snowy ground, the great decorated tree with its star, snow-roofed cottages, lamps, bunting, a snowman
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 4.6, 0xf4f8fb, 20);
    k.fir(x, z - 2.2, 1.5, 0x2f6a52, 0xf4f8fb);
    for (let i = 0; i < 10; i++) { const a = i * 2.3, r = 1.6 - (i % 4) * 0.3; k.box(x + Math.sin(a) * r, y + 1.4 + (i % 4) * 1.1, z - 2.2 + Math.cos(a) * r, 0.22, 0.22, 0.22, [0xe5484d, 0xf2d24a, 0x3d8fe0][i % 3]); }
    k.part('star', [x, y + 6.4, z - 2.2], () => k.ball(x, y + 6.5, z - 2.2, 0.4, 0xf2c230, 3, 5));
    k.house(x - 3.4, z - 0.4, 2.2, 1.8, 1.5, 0xb7855a, 0xf6fbff, { door: 0xc0392b, chim: 0.8 }); k.house(x + 3.4, z - 0.8, 2.4, 2, 1.7, 0xc0392b, 0xf6fbff, { door: 0x2f6a52 });
    k.lamp(x - 2.2, z + 0.2, 2.6); k.lamp(x + 2.2, z + 0.2, 2.6);
    k.bunting('bunting', [x - 2.2, y + 2.6, z + 0.2], [x + 2.2, y + 2.6, z + 0.2], 6, [0xe5484d, 0x2f6a52, 0xf2d24a]);
    k.ball(x + 2.6, y + 0.45, z + 2.4, 0.5, 0xffffff, 3, 7); k.ball(x + 2.6, y + 1.15, z + 2.4, 0.35, 0xffffff, 3, 7); k.cone(x + 2.6, y + 1.15, z + 2.75, 0.07, 0.3, 0xf2a03a, 4);
  },
  hollow(k) { // Harvest Hollow: a great red-gold oak over a burrow, apple trees, a patch of pumpkins with its scarecrow, a hay cart
    const { x, y, z } = k;
    k.drum(x - 0.6, y, y + 3, z - 2, 0.7, null, 0x6b4426, 8, 0.5); k.ball(x - 0.6, y + 4.2, z - 2, 2.5, 0xd9702a, 4, 9, 0.85); k.ball(x + 0.6, y + 3.6, z - 1.6, 1.4, 0xe8a23a, 3, 7);
    k.ball(x - 0.6, y + 0.35, z - 1, 0.6, 0x4a3320, 3, 6, 0.8); // (the burrow's mouth under the oak)
    for (const [dx, dz, c] of [[-4.2, -1.6, 0xc8553a], [-3.6, 1, 0xd98a3a]]) { k.drum(x + dx, y, y + 1.2, z + dz, 0.2, null, 0x6b4426, 6); k.ball(x + dx, y + 1.9, z + dz, 1.1, c, 3, 7, 0.85); k.ball(x + dx + 0.5, y + 1.5, z + dz + 0.3, 0.2, 0xe5484d, 2, 4); }
    k.box(x + 3.2, y, z - 0.4, 3, 0.05, 2.6, 0x7a5230); // the patch's soil
    for (const [dx, dz, r] of [[2.4, -1.2, 0.5], [3.4, -0.6, 0.62], [4.2, -1.3, 0.45], [2.8, 0.2, 0.55], [3.9, 0.5, 0.5]]) k.ball(x + dx, y + 0.1, z + dz, r, 0xee8a22, 3, 6, 0.75);
    k.box(x + 3.2, y, z - 2.3, 0.1, 2.2, 0.1, 0x6b4426); k.box(x + 3.2, y + 1.6, z - 2.3, 1.6, 0.1, 0.1, 0x6b4426); k.ball(x + 3.2, y + 2.3, z - 2.3, 0.3, 0xe8d6a3, 3, 6); k.cone(x + 3.2, y + 2.55, z - 2.3, 0.4, 0.35, 0x8a5a2b, 6);
    k.box(x - 1.2, y + 0.3, z + 2.4, 2, 0.5, 1, 0x9a6a3a); for (const dx of [-0.6, 0.6]) k.drum(x - 1.2 + dx, y, y + 0.55, z + 3, 0.28, 0x7a5230, 0x6b4426, 8); // (the cart)
    k.box(x - 1.2, y + 0.8, z + 2.4, 1.8, 0.4, 0.8, 0xe3cf7e);
    for (const [dx, dz] of [[1.4, 2.8], [-3, 2.6]]) k.ball(x + dx, y, z + dz, 0.5, 0xc85a2a, 3, 6, 0.7);
  },
  savanna(k) { // Sunset Savanna: a flat-topped acacia on golden grass, a stepped lookout rock (the kopje) with a little den, a watering hole
    const { x, y, z } = k;
    k.drum(x - 2.4, y, y + 3.4, z - 1, 0.28, null, 0x6b4426, 6); k.box(x - 2.4, y + 3.5, z - 1, 4.2, 0.35, 3, 0x6f8f3a); k.ball(x - 2.4, y + 3.9, z - 1, 1.6, 0x7fa047, 3, 6, 0.35);
    k.box(x + 2.4, y, z - 1.4, 3.4, 0.9, 2.4, 0x9a7a55); k.box(x + 2.7, y + 0.9, z - 1.4, 2.2, 0.9, 1.7, 0xa88862); k.box(x + 3, y + 1.8, z - 1.4, 1.2, 0.8, 1.1, 0xb59a70);
    k.ball(x + 1.2, y + 0.3, z - 0.2, 0.4, 0x3a2c1e, 3, 6, 0.8); // (the den's dark mouth)
    k.box(x, y, z + 2.4, 4.4, 0.04, 2.2, 0xe0b562); k.ball(x, y + 0.05, z + 2.4, 1.4, 0x6fb3c8, 3, 8, 0.1); // (the dry ground and the water in it)
    k.ball(x - 2.6, y + 0.35, z + 1.6, 0.5, 0x8d7a5a, 3, 6, 0.7);
  },
  dunes(k) { // Dune Oasis: two sand dunes, a palm-ringed pool, a striped caravan tent and the ruined stone gate
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 4.8, 0xecd9a4, 20);
    for (const [dx, dz, r, h] of [[-3.2, -2, 2.4, 1.9], [2.6, -2.6, 2.9, 2.5]]) k.cone(x + dx, y, z + dz, r, h, 0xe3c98a, 12);
    k.water(x - 0.4, z + 1.2, 1.5, 0x4fb0c0, 1.4);
    k.palm(x - 2.4, z + 0.4, 0.5, 0.8); k.palm(x + 1.8, z + 0.6, -0.5, 0.9); k.palm(x - 0.6, z + 2.9, 0.3, 0.7);
    for (let i = 0; i < 4; i++) k.quad([x + 3 - 1 + i * 0.5, y + 1.7, z + 3.2], [x + 3 - 0.5 + i * 0.5, y + 1.7, z + 3.2], [x + 3 - 0.5 + i * 0.5, y + 0.1, z + 2], [x + 3 - 1 + i * 0.5, y + 0.1, z + 2], i % 2 ? 0xf3e8d0 : 0xc0563a);
    for (const dx of [-1, 1]) k.box(x - 3.6 + dx * 0.7, y, z + 2.6, 0.5, 2.4 - (dx > 0 ? 0.8 : 0), 0.5, 0xb59a6a);
    k.box(x - 3.6, y + 2.2, z + 2.6, 1.9, 0.4, 0.5, 0xb59a6a);
  },
  granite(k) { // Granite Valley: a sheer grey wall with a falls into a pool, a meadow with a river, pines at its foot and a boulder
    const { x, y, z } = k;
    k.box(x, y, z - 2.8, 9, 6.4, 1.6, 0x9a9aa2); k.box(x - 3.6, y + 6.4, z - 2.8, 1.8, 0.6, 1.6, 0x8a8a92); k.box(x + 3, y + 6.4, z - 2.8, 2.6, 0.9, 1.6, 0x8a8a92);
    k.box(x + 1, y + 1, z - 1.95, 0.9, 5.4, 0.12, 0xe8f4fb); // the falls, down the face
    k.water(x + 1, z - 0.6, 1.3, 0x5aa8d8, 1.3);
    k.box(x - 0.2, y - 0.05, z + 1.6, 8.6, 0.08, 0.9, 0x5a9ab8); // the river across the meadow
    for (const [dx, dz, sc] of [[-3.8, -0.6, 1.1], [-2.6, 0.2, 0.9], [4, -0.4, 1]]) k.fir(x + dx, z + dz, sc, 0x2f6a52);
    k.ball(x - 3.4, y + 0.2, z + 3, 0.8, 0x8c8c94, 3, 6, 0.7);
    k.box(x - 4.1, y + 0.1, z + 2.2, 0.8, 0.2, 0.5, 0x7a5230); // the camp's nap rock and a log
  },
  bonebrook(k) { // Bonebrook Valley: a great ribcage arching over a path, a dig tent, a skull rock, a little brook
    const { x, y, z } = k;
    k.box(x, y + 0.04, z + 0.4, 1.6, 0.06, 6.4, 0xd8c9a0); // (the trail)
    k.box(x, y + 1.6, z - 2.4, 0.3, 0.3, 4.6, 0xefe6cc); // (the spine)
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const dz = -4 + i * 1.8; k.box(x + s * 0.9, y + 1.1, z + dz, 0.18, 1.2, 0.18, 0xefe6cc); k.box(x + s * 1.5, y + 0.4, z + dz, 0.18, 0.8, 0.18, 0xefe6cc); }
    k.ball(x + 3.6, y + 0.6, z - 1.2, 1.1, 0xc9bfa6, 3, 7, 0.8); k.ball(x + 3.6, y + 0.5, z - 0.3, 0.6, 0xefe6cc, 3, 6, 0.8); // (the skull rock)
    k.cone(x - 3.6, y + 0.1, z + 0.6, 1.6, 1.7, 0xc0392b, 4); k.box(x - 3.6, y + 0.02, z + 0.6, 2, 0.04, 2, 0x7a5a2b); // (the dig tent)
    k.box(x - 1.6, y + 0.03, z + 2.8, 6, 0.04, 0.9, 0x7fc3cc); // (the brook)
    k.tree(x - 4.8, z - 2.8, 0.8, 0x58b35a); k.ball(x + 4.2, y, z + 2.4, 0.6, 0x9aa69a, 3, 6, 0.7);
  },
  clockbend(k) { // Clockbend: a grey river bend with an iron footbridge, a square cream clock tower, a parked red bus and a plane tree
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 4.8, 0x9aa88a, 20);
    k.box(x - 4.6, y + 0.04, z - 0.4, 9.2, 0.06, 1.8, 0x6f95b0); // (the river)
    k.box(x + 1.2, y + 0.3, z - 0.4, 1, 0.14, 2.2, 0x4a4f58); for (const dz of [-1.4, 0.6]) k.box(x + 1.2, y + 0.44, z + dz, 1, 0.3, 0.06, 0x4a4f58); // (the footbridge and its rails)
    k.box(x + 2.6, y, z - 2.8, 1.3, 3.4, 1.3, 0xe8dcc0); k.cone(x + 3.25, y + 3.4, z - 2.15, 1.1, 1, 0x6f7f8a, 4); k.box(x + 2.6, y + 2.5, z - 1.48, 0.8, 0.8, 0.05, 0xf8f4e8); // (the clock tower)
    k.box(x - 2.8, y + 0.25, z + 2.6, 2.2, 0.8, 0.8, 0xc83a36); k.box(x - 2.7, y + 0.8, z + 2.6, 2, 0.5, 0.76, 0xe0524a); // (the bus)
    k.tree(x - 3.4, z - 2.4, 0.9, 0x6f8f56);
  },
  souk(k) { // The Lantern Souk: a sandy lane between two walls of shops under striped awnings, the gate's arch, an eight-sided fountain and a string of lanterns
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xe0c28a, 20);
    for (const sx of [-1, 1]) {
      k.box(x + sx * 2.9, y + 0.9, z - 0.4, 1.8, 1.8, 7.2, 0xd9926a); // (the walls of shops)
      for (let i = 0; i < 3; i++) k.box(x + sx * 1.8, y + 1.7, z - 2.8 + i * 2.4, 0.9, 0.12, 1.5, i % 2 ? 0xf2e6cf : 0xb8433a); // (the awnings)
    }
    k.box(x - 1.5, y + 1.2, z + 3.6, 0.5, 2.4, 0.5, 0xc98a5a); k.box(x + 1.5, y + 1.2, z + 3.6, 0.5, 2.4, 0.5, 0xc98a5a); k.box(x, y + 2.5, z + 3.6, 3.5, 0.5, 0.5, 0xc98a5a); // (the gate's arch)
    k.ball(x, y + 0.35, z - 1.8, 0.8, 0x4a9a9a, 3, 6, 0.5); // (the fountain)
    for (let i = 0; i < 5; i++) k.ball(x - 2 + i, y + 2.3 - (i % 2) * 0.2, z + 0.6, 0.18, 0xf2b94a, 3, 4, 1); // (the lanterns)
  },
  alpine(k) { // Alpine Village: a green meadow under a grey rock wall and snowy peaks, three chalets, a fountain, a cable-car pylon and a pasture with a cow
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.6, 5, 0x8fc66a, 20);
    k.box(x, y + 0.9, z - 3.4, 9, 1.8, 0.8, 0x8a8a90); // (the rock wall)
    for (let i = 0; i < 3; i++) k.cone(x - 3 + i * 3, y + 1.7, z - 4.2, 1.8 - (i % 2) * 0.3, 2.6 + (i % 2) * 0.8, 0xf4f6fa, 5); // (the snowy peaks)
    for (let i = 0; i < 3; i++) { const cx = x - 3.2 + i * 2.6, cz = z + 0.2 - (i % 2) * 0.8; k.box(cx, y + 0.5, cz, 1.6, 1, 1.3, 0x9a6a3c); k.cone(cx, y + 1, cz, 1.3, 0.8, 0x7a3b2a, 4); } // (the chalets)
    k.ball(x + 0.2, y + 0.2, z + 2.2, 0.55, 0xb9c4cc, 3, 6, 0.6); // (the fountain)
    k.box(x + 4, y + 1.1, z - 1.4, 0.14, 2.2, 0.14, 0x555a60); k.box(x + 4, y + 2.2, z - 1.4, 1.2, 0.1, 0.1, 0x555a60); // (the cable-car pylon)
    k.box(x + 3.4, y + 0.1, z + 2.6, 2.4, 0.16, 1.6, 0x7fb856); k.box(x + 3.4, y + 0.38, z + 2.6, 0.7, 0.4, 0.3, 0xf7f2e8); // (the pasture and a cow)
    k.fir(x - 4.4, z + 2.8, 0.8, 0x2f5a46); k.fir(x + 4.5, z + 3.6, 0.9, 0x3a6a4a);
  },
  wattle(k) { // Wattle Creek: red earth, a tilted craggy bluff (Leaning Rock), a blue gum, a billabong and a tin-roofed station hut with a windmill
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xc98a5e, 20);
    k.box(x - 2.4, y + 1.5, z - 1.8, 2.6, 3, 1.8, 0x9c6a4a, 0.3); k.box(x - 2, y + 3.1, z - 1.9, 1.6, 0.8, 1.2, 0x8a5a40, 0.5); // (the bluff)
    k.disc(x - 1.4, y + 0.04, z + 2.6, 1.7, 0x7fa0a8, 12); // (the billabong)
    k.box(x + 3, y + 0.5, z + 1.4, 2.2, 1, 1.6, 0xe7dcc4); k.box(x + 3, y + 1.1, z + 1.4, 2.6, 0.2, 2, 0x9aa4a8); // (the hut and its tin roof)
    k.box(x + 4.4, y + 2.1, z - 0.4, 0.14, 4.2, 0.14, 0x8a8f92); k.box(x + 4.4, y + 4.1, z - 0.4, 1.3, 0.1, 0.1, 0xb8bcbe); // (the windmill)
    k.box(x + 1.2, y + 1.5, z - 0.6, 0.22, 3, 0.22, 0xd9d4c8); k.ball(x + 1.2, y + 3.2, z - 0.6, 1.1, 0x6f9a86, 3, 6, 0.8); // (a gum tree)
  },
  bamboo(k) { // Bamboo Mist: a boardwalk across misty wet ground, a stand of tall bamboo, a stilt tea hut, a pond and a bank of mist
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0x9fc4a8, 20);
    k.box(x - 0.4, y + 0.1, z + 0.6, 7, 0.14, 1.1, 0xa98c62); // (the boardwalk)
    for (let i = 0; i < 6; i++) k.box(x - 4 + (i % 3) * 0.7 + (i > 2 ? 1.6 : 0), y + 1.9, z - 2.4 - (i % 2) * 0.8, 0.22, 3.8, 0.22, 0x6fae5a); // (the bamboo)
    k.box(x + 3.2, y + 0.8, z + 2.4, 2.2, 1.2, 1.8, 0x8d6a45); k.cone(x + 3.2, y + 1.6, z + 2.4, 1.9, 0.9, 0x6a5a3c, 4); // (the stilt hut)
    k.disc(x - 2.6, y + 0.04, z + 2.8, 1.6, 0x7fb3b8, 12); // (the pond)
    k.ball(x, y + 0.5, z - 0.6, 3.2, 0xdfe8e2, 3, 6, 0.3); // (a bank of mist)
  },
  aurora(k) { // Aurora Ice Bay: a snowy shore round a frozen blue bay, an ice arch, a lookout deck, a few penguins and a green ribbon of northern lights
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xd4e4f4, 20);
    k.disc(x, y + 0.05, z - 0.8, 3.2, 0x86bce0, 16); // (the frozen bay)
    k.box(x - 3, y + 0.9, z - 2.4, 1.2, 1.8, 0.8, 0xbfe0f4); k.box(x - 3, y + 1.9, z - 2.4, 2.4, 0.5, 0.8, 0xbfe0f4); k.box(x - 3, y + 0.8, z - 2.4, 0.5, 1.6, 0.5, 0x2a4a6a); // (the ice arch and its dark mouth)
    k.box(x + 3, y + 0.35, z - 2.2, 1.8, 0.2, 1.4, 0x9a7a52); k.box(x + 3, y + 0.9, z - 2.8, 1.8, 0.5, 0.08, 0x7a5a3c); // (the lookout deck and its rail)
    for (let i = 0; i < 3; i++) k.ball(x - 3.2 + i * 0.6, y + 0.35, z + 2.4 - (i % 2) * 0.5, 0.3, i % 2 ? 0x2a2f3c : 0x353b4a, 3, 6, 1.6); // (penguins)
    for (let i = 0; i < 4; i++) k.quad([x - 3 + i * 2, y + 6, z - 3], [x - 2 + i * 2, y + 6, z - 3], [x - 2 + i * 2, y + 3.6, z - 3], [x - 3 + i * 2, y + 3.6, z - 3], i % 2 ? 0x6fe0a8 : 0x8fd0f0); // (the northern lights)
  },
  kettlequay(k) { // Kettle Quay: a stone quay on a strait with its railing and a tied-up white ferry with a red band, three stepped rooftop terraces of plain cream houses with water tanks, and a plane tree
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5, 0xd9c9ae, 20);
    k.box(x, y + 0.06, z + 3.4, 4.6, 0.12, 1.6, 0x5f93b4); // (the strait)
    k.box(x, y + 0.2, z + 2.2, 4.4, 0.3, 0.9, 0xb9b2a4); k.box(x, y + 0.65, z + 2.7, 4.4, 0.08, 0.06, 0x6a5a48); // (the quay and its railing)
    k.box(x - 1.4, y + 0.55, z + 3.5, 2.4, 0.6, 0.9, 0xf3f1ea); k.box(x - 1.4, y + 0.6, z + 3.5, 2.42, 0.14, 0.92, 0xc8433a); k.box(x - 2.2, y + 1.1, z + 3.5, 0.3, 0.5, 0.3, 0xe9e6dc); // (the ferry, its red band and funnel)
    for (let i = 0; i < 3; i++) { k.box(x + 0.4, y + 0.6 + i * 0.7, z - 1.2 + i * 0.9 * -1 + 1.8, 4.4 - i * 0.6, 1.0 + i * 0.7, 1.1, i % 2 ? 0xe8d8bc : 0xf0e4c8); k.box(x + 1.4 - i * 0.6, y + 1.3 + i * 0.7, z - 0.9 - i * 0.9 + 1.8, 0.5, 0.45, 0.5, 0x8a8f94); } // (three stepped terraces of houses, and a water tank on each)
    k.cone(x + 2.9, y + 0.5, z + 1.2, 0.9, 1.5, 0x6f8f5e, 8); k.box(x + 2.9, y + 0.15, z + 1.2, 0.18, 0.3, 0.18, 0x6a5440); // (the plane tree)
  },
  chimneyvale(k) { // Chimney Valley: pale sand with a cluster of soft-rock cone chimneys (doors cut in), two round houses and two hot-air balloons rising over the launch field
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xe6d3b8, 20);
    for (const [dx, dz, r, h] of [[-2.6, -0.8, 1.1, 4.4], [-0.9, -1.8, 0.9, 3.4], [-3.6, 1.2, 0.8, 2.8], [0.6, -0.4, 1, 3.8]]) { k.cone(x + dx, y, z + dz, r, h, 0xd8c9b4, 8); k.box(x + dx, y + 0.4, z + dz + r * 0.85, 0.3, 0.6, 0.12, 0x6a5440); } // (the cones and their doors)
    k.ball(x + 2.4, y + 0.55, z + 2.2, 0.9, 0xe0d2be, 3, 8, 0.7); k.ball(x - 1.4, y + 0.45, z + 2.8, 0.75, 0xcdbda6, 3, 8, 0.7); // (the round houses)
    for (const [dx, c] of [[2.6, 0xe5484d], [3.9, 0xf0b73c]]) { k.ball(x + dx, y + 5.2 + (dx > 3 ? 0.8 : 0), z - 1.4, 0.9, c, 4, 8, 1.15); k.box(x + dx, y + 3.7 + (dx > 3 ? 0.8 : 0), z - 1.4, 0.35, 0.3, 0.35, 0x8a6a3a); } // (two balloons and their baskets)
  },
  nightmarket(k) { // Night Market: a small island lane of two rows of striped stalls under a string of glowing lanterns, a red gate arch, a tall tenement behind and a steaming pot
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0x6a5a68, 20);
    k.box(x, y + 0.05, z - 0.2, 1.6, 0.06, 7.4, 0xd9b46a); // (the lane)
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
      k.box(x + sx * 1.9, y + 0.5, z - 2.4 + i * 2.3, 1.2, 1, 1.5, 0x5a3f34); k.box(x + sx * 1.9, y + 1.35, z - 2.4 + i * 2.3, 1.5, 0.14, 1.8, (i + (sx > 0 ? 1 : 0)) % 2 ? 0xf2e6cf : 0xc8443a); // (the stalls and their awnings)
    }
    k.box(x - 1.3, y + 1.4, z + 3.6, 0.4, 2.8, 0.4, 0xb8332e); k.box(x + 1.3, y + 1.4, z + 3.6, 0.4, 2.8, 0.4, 0xb8332e); k.box(x, y + 2.9, z + 3.6, 3.4, 0.4, 0.5, 0xb8332e); // (the gate arch)
    k.box(x - 3.6, y + 2.6, z - 2.6, 1.8, 5.2, 2.2, 0x4a4660); // (the tenement behind)
    k.glow(() => { for (let i = 0; i < 6; i++) k.ball(x - 2.5 + i, y + 2.7 - (i % 2) * 0.25, z + 0.4, 0.2, 0xffb84a, 3, 5, 1); k.box(x - 3.6, y + 3.4, z - 1.48, 0.5, 0.6, 0.05, 0xffe9a0); }); // (the lanterns, glowing, and a lit window)
    k.ball(x + 0.1, y + 0.45, z + 2.2, 0.4, 0xe9e4da, 3, 6, 0.8); // (a steaming pot)
  },
  fjord(k) { // Fjord Harbour: a quay on a blue inlet between two rock walls, a waterfall, red and ochre boathouses and a small boat
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.6, 5, 0x9fb59a, 20);
    k.box(x, y + 0.06, z - 0.6, 3, 0.12, 5, 0x6fa6c8); // (the inlet)
    k.box(x - 3.6, y + 1.6, z - 0.6, 1.8, 3.2, 5.4, 0x77797c); k.box(x + 3.6, y + 1.6, z - 0.6, 1.8, 3.2, 5.4, 0x6f7276); // (the rock walls)
    k.box(x - 2.9, y + 2.2, z - 1.4, 0.3, 2.4, 0.5, 0xe8f2f8); // (the waterfall)
    k.box(x, y + 0.2, z + 2.4, 1.2, 0.12, 1.8, 0x9a7a52); // (the quay)
    k.box(x - 1.6, y + 0.6, z + 3.2, 1.3, 1.1, 1.1, 0xb8452f); k.box(x + 1.6, y + 0.6, z + 3.4, 1.3, 1.1, 1.1, 0xd9a24a); // (the boathouses)
    k.box(x + 0.2, y + 0.14, z - 1.2, 0.5, 0.18, 1.1, 0xf0efe8); // (the boat)
  },
  kettle(k) { // Geyser Basin: a pale steaming plain, a rust and gold pool, a boardwalk, a ranger hut and the big geyser in its fence
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xd9cfa0, 20);
    k.disc(x - 1.8, y + 0.06, z + 1.2, 1.5, 0x4fb8c4, 14); k.disc(x - 1.8, y + 0.08, z + 1.2, 0.8, 0xe0a63a, 12); // (the rainbow pool)
    k.box(x, y + 0.1, z + 2.9, 7, 0.1, 0.7, 0x9a7a52); // (the boardwalk)
    k.box(x - 3.6, y + 0.7, z + 2.9, 1.5, 1.2, 1.3, 0x8a5a3a); k.box(x - 3.6, y + 1.5, z + 2.9, 1.8, 0.35, 1.6, 0x5a3f2a); // (the ranger hut)
    k.cone(x + 2.2, y, z - 0.6, 1.4, 1.2, 0xc9a45a, 10); // (the geyser's cone)
    k.ball(x + 2.2, y + 2.4, z - 0.6, 0.55, 0xf4f6f8, 3, 6); k.ball(x + 2.3, y + 3.6, z - 0.6, 0.85, 0xf4f6f8, 3, 6); k.ball(x + 2.1, y + 5.0, z - 0.6, 1.2, 0xf4f6f8, 3, 6); // (the plume, three puffs)
  },
  sunreed(k) { // Sunreed: a sandy bank beside a wide river, a felucca with a pale sail, date palms, a mud-brick house, and the Sphinx and a pyramid beyond
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xe6cf98, 20);
    k.box(x, y + 0.05, z + 2.2, 6.4, 0.06, 2, 0x4f9fb8); // (the river)
    k.boat('felucca', x - 1.4, z + 2.2, 0.2, 0x8a5a3a, 2.4, 1);
    k.palm(x - 3.2, z - 0.4, 0.2, 1); k.palm(x + 3.4, z + 0.2, -0.25, 0.9);
    k.house(x + 1.6, z - 1.2, 2.2, 1.8, 1.6, 0xd9b27a, 0xc79a5c, { door: 0x5a3a22, win: 1 });
    const px = x - 0.6, pz = z - 3.4, s = 2.6, top = y + 3.4; // (the pyramid: four sloped faces)
    for (const [ax, az, bx, bz] of [[-s, -s, s, -s], [s, -s, s, s], [s, s, -s, s], [-s, s, -s, -s]]) k.tri([px + ax, y, pz + az], [px + bx, y, pz + bz], [px, top, pz], 0xe3c47e);
    k.box(x + 3.6, y + 0.35, z - 3.2, 1.8, 0.7, 0.9, 0xd8b878); k.ball(x + 2.7, y + 0.8, z - 3.2, 0.4, 0xd8b878, 3, 6); // (the Sphinx: body and head)
  },
  cenote(k) { // Cenote Pueblo: a sun-baked ochre hill with whitewashed houses and a bell post, round the green pool of the cenote in its cream limestone rim
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xe4cfa0, 20);
    k.ball(x, y + 0.2, z - 1.6, 3.6, 0xd9b27a, 3, 8, 0.45); // (the hill)
    k.disc(x + 0.4, y + 0.06, z + 2.2, 2.3, 0xe8e0c8, 16); k.disc(x + 0.4, y + 0.1, z + 2.2, 1.7, 0x4fb3a0, 16); // (the limestone rim and the cenote's green water)
    k.box(x - 1.8, y + 0.9, z - 1.8, 1.6, 1.2, 1.4, 0xf4efe4); k.box(x + 0.2, y + 1.3, z - 2.4, 1.8, 1.4, 1.5, 0xf1d9b8); k.box(x + 2.2, y + 1.6, z - 2.2, 1.5, 1.2, 1.3, 0xf4efe4); // (three small houses, stepping up)
    k.box(x - 1.8, y + 1.6, z - 1.8, 1.8, 0.16, 1.6, 0xb5694a); k.box(x + 2.2, y + 2.3, z - 2.2, 1.7, 0.16, 1.5, 0xb5694a); // (terracotta roofs)
    k.box(x - 1.3, y + 0.5, z - 1.1, 0.45, 0.9, 0.08, 0x4a7ab8); // (the blue door)
    k.box(x + 1.1, y + 1.2, z - 0.4, 0.14, 2.4, 0.14, 0x6a5238); k.ball(x + 1.1, y + 2.3, z - 0.4, 0.22, 0xd2a43c, 3, 6); // (the bell post and its bell)
    k.ball(x - 3.2, y + 2.2, z + 1.2, 1.2, 0x6f9a52, 3, 6, 0.9); k.box(x - 3.2, y + 0.9, z + 1.2, 0.2, 1.8, 0.2, 0x6a5238); // (a fig tree)
  },
  templegarden(k) { // Stillwater Garden (Temple Garden): a low walled garden with a round koi pond and its stepping stones, a bamboo grove, a tea house with a hipped roof and a stone lantern (a garden, no shrine and no gate of meaning)
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xb9c9a0, 20);
    k.box(x, y + 0.2, z - 4.4, 8.8, 0.4, 0.3, 0xd9cdb2); k.box(x - 4.4, y + 0.2, z, 0.3, 0.4, 8.8, 0xd9cdb2); k.box(x + 4.4, y + 0.2, z, 0.3, 0.4, 8.8, 0xd9cdb2); // (the low wall, three sides; the south is open to the path)
    k.disc(x - 0.4, y + 0.06, z + 0.4, 2.2, 0x5f9fb4, 16); // (the koi pond)
    for (let i = 0; i < 4; i++) k.disc(x - 1.4 + i * 0.9, y + 0.12, z + 1.4 - i * 0.9, 0.3, 0x9a9a8c, 6); // (stepping stones across it)
    k.ball(x - 0.2, y + 0.1, z + 0.2, 0.25, 0xe9743a, 3, 6, 1.5); // (a koi)
    for (let i = 0; i < 6; i++) k.box(x - 3.6 + (i % 2) * 0.5, y + 1.3, z - 3 + i * 0.55, 0.12, 2.6, 0.12, i % 2 ? 0x6a9a4a : 0x7fb05a); // (the bamboo grove, slim stems along the west wall)
    k.box(x + 2.4, y + 0.9, z - 2.4, 2.4, 1.8, 1.8, 0xe9dcc2); k.cone(x + 2.4, y + 1.8, z - 2.4, 2.1, 1.0, 0x5a6a62, 4); k.box(x + 2.4, y + 0.1, z - 1.2, 2.4, 0.2, 0.6, 0x8a6a4a); // (the tea house, its roof and its veranda)
    k.box(x + 3.2, y + 0.4, z + 2.4, 0.5, 0.8, 0.5, 0x9a9a8c); k.box(x + 3.2, y + 0.95, z + 2.4, 0.7, 0.3, 0.7, 0xb0b0a0); k.ball(x + 3.2, y + 1.3, z + 2.4, 0.22, 0xf6d98a, 3, 6); // (a stone lantern)
  },
  lavender(k) { // Lavender Valley: terraces of purple lavender rows climbing a pale hillside, a stone farmhouse with blue shutters, a drying barn and a stone bridge over the dry stream
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xb9c47e, 20);
    for (let i = 0; i < 3; i++) k.box(x, y + 0.25 + i * 0.5, z + 2.6 - i * 2.1, 8.4 - i * 0.8, 0.5, 1.9, 0xc9c1a8); // (three dry-stone terraces, stepping up)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.box(x - 3 + j * 1.9, y + 0.62 + i * 0.5, z + 2.6 - i * 2.1, 0.8, 0.3, 1.5, j % 2 ? 0x8a6fc0 : 0x9d82d4); // (the lavender rows)
    k.box(x + 2.4, y + 2.1, z - 2.4, 2.0, 1.2, 1.5, 0xe9dcc2); k.box(x + 2.4, y + 2.85, z - 2.4, 2.3, 0.3, 1.8, 0xb5694a); k.box(x + 1.4, y + 2.1, z - 1.65, 0.3, 0.7, 0.06, 0x4a7ab8); // (the farmhouse, its roof and a blue shutter)
    k.box(x - 2.8, y + 2.1, z - 2.6, 1.8, 1.1, 1.3, 0xb89a6c); k.box(x - 2.8, y + 2.8, z - 2.6, 2.1, 0.25, 1.6, 0x7a5a42); // (the drying barn)
    k.box(x + 0.1, y + 0.4, z + 0.5, 1.0, 0.18, 2.6, 0xd6cdb4); // (the stone bridge)
    k.ball(x + 3.7, y + 0.9, z + 2.3, 0.8, 0x6f8a4a, 3, 6, 1.2); k.box(x + 3.7, y + 0.35, z + 2.3, 0.14, 0.7, 0.14, 0x6a5238); // (an olive tree)
  },
  hillpath(k) { // The Long Hill: a green hill with a packed-earth path climbing it, two plain red post-and-beam gates, a small tea house at the foot, cedars and a bamboo clump
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x9cc27a, 20);
    k.cone(x + 0.4, y + 1.6, z - 1.2, 3.8, 3.4, 0x7fae62, 10); // (the hill)
    k.box(x + 0.4, y + 0.1, z + 3.0, 1.0, 0.1, 2.6, 0xc9ab7a); k.box(x - 0.4, y + 1.3, z + 0.6, 0.9, 0.1, 2.4, 0xc9ab7a, 0.5); k.box(x + 0.5, y + 2.7, z - 1.4, 0.8, 0.1, 2.0, 0xc9ab7a, -0.4); // (the path's three legs)
    for (const [gx, gz] of [[0.4, 2.4], [-0.3, 0.2]]) { k.box(gx + x - 0.7, y + 0.8, z + gz, 0.14, 1.6, 0.14, 0xb83a2e); k.box(gx + x + 0.7, y + 0.8, z + gz, 0.14, 1.6, 0.14, 0xb83a2e); k.box(gx + x, y + 1.62, z + gz, 1.7, 0.14, 0.16, 0xb83a2e); } // (two plain red gates)
    k.box(x - 3.0, y + 0.6, z + 2.6, 1.6, 1.2, 1.2, 0xd8bf94); k.box(x - 3.0, y + 1.35, z + 2.6, 1.9, 0.3, 1.5, 0x6a4a3a); // (the tea house)
    k.cone(x + 3.0, y + 1.0, z + 1.4, 0.7, 2.2, 0x3f7a4a, 6); k.cone(x + 3.6, y + 0.9, z - 0.6, 0.6, 1.9, 0x3f7a4a, 6); // (cedars)
    for (let i = 0; i < 4; i++) k.box(x - 3.2 + i * 0.25, y + 0.9, z - 1.8 + (i % 2) * 0.3, 0.07, 1.8, 0.07, 0x8fbf5a); // (bamboo)
  },
  tinytown(k) { // Tiny Town: a green felt table with a red toy train on an oval of track, a little depot and two chunky houses, a toy tree and a tunnel hill
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x7fb06a, 20);
    k.box(x, y + 0.14, z, 8.6, 0.24, 6.0, 0x5f9a58); // (the felt table)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.box(x + Math.cos(a) * 2.9, y + 0.3, z + Math.sin(a) * 1.9, 0.9, 0.08, 0.3, 0x6a4a32, -a); } // (the oval of track)
    k.box(x + 2.9, y + 0.5, z, 1.3, 0.5, 0.5, 0xd8483c); k.box(x + 2.9, y + 0.9, z, 0.5, 0.4, 0.5, 0x2e3440); // (the red engine and its funnel)
    k.box(x - 4.1, y + 0.9, z - 1.6, 1.6, 1.4, 1.2, 0xf1e3b8); k.box(x - 4.1, y + 1.75, z - 1.6, 1.9, 0.3, 1.5, 0xb5532f); // (the little depot and its roof)
    k.box(x + 1.0, y + 0.85, z - 2.3, 1.1, 1.0, 1.0, 0xe8a85a); k.box(x + 1.0, y + 1.5, z - 2.3, 1.3, 0.3, 1.3, 0x8a4a38); // (a chunky house)
    k.box(x - 1.0, y + 0.8, z + 2.3, 1.0, 0.9, 1.0, 0x7aa8d6); k.box(x - 1.0, y + 1.4, z + 2.3, 1.2, 0.3, 1.2, 0xb5532f); // (another)
    k.ball(x, y + 1.0, z, 1.5, 0x6fa05a, 3, 6, 0.7); k.box(x, y + 0.5, z + 1.45, 0.9, 0.7, 0.1, 0x2e3440); // (the tunnel hill and its mouth)
    k.cone(x + 3.7, y + 0.35, z + 2.2, 0.5, 1.4, 0x3f7a42, 6); k.box(x + 3.7, y + 0.2, z + 2.2, 0.1, 0.4, 0.1, 0x6a4a32); // (a toy tree)
  },
  railwayhalt(k) { // Hazel Halt (Railway Halt): a little country station on a green islet, a straight track with buffer stops, a platform with a timber shelter, a signal box on stilts, a short green train and a signal arm
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x9cc47e, 20);
    for (let i = 0; i < 2; i++) k.box(x, y + 0.14, z + 0.5 + i * 0.9, 9.4, 0.1, 0.12, 0x6a6e78); // (the two rails)
    for (let i = 0; i < 9; i++) k.box(x - 4 + i, y + 0.08, z + 0.95, 0.3, 0.1, 1.5, 0x6a5238); // (the sleepers)
    k.box(x - 0.6, y + 0.3, z - 0.9, 7, 0.5, 1.9, 0xc9c1a8); // (the platform)
    k.box(x - 1.6, y + 1.2, z - 1.3, 2.4, 1.3, 1.1, 0xb5845a); k.box(x - 1.6, y + 1.95, z - 1.3, 2.8, 0.25, 1.4, 0x8a4a3a); // (the timber shelter and its roof)
    k.box(x + 3.2, y + 1.5, z - 2.4, 1.8, 1.4, 1.5, 0xe9dcc2); k.box(x + 3.2, y + 2.35, z - 2.4, 2.1, 0.25, 1.8, 0xb5694a); // (the signal box and its roof)
    for (const dx of [-0.7, 0.7]) k.box(x + 3.2 + dx, y + 0.45, z - 2.4 + 0.5, 0.12, 0.9, 0.12, 0x6a5238); // (its stilts)
    k.box(x - 3, y + 0.62, z + 0.95, 2.6, 0.7, 1.0, 0x4f8a5a); k.box(x - 3, y + 1.05, z + 0.95, 2.7, 0.15, 1.1, 0xa84a3a); k.box(x - 3, y + 0.62, z + 1.5, 0.5, 0.35, 0.06, 0xf4e8b8); // (the little green train, its red roof and a window)
    k.box(x + 4.2, y + 1.1, z + 1.9, 0.12, 2.2, 0.12, 0x3a3f4a); k.box(x + 4.5, y + 1.9, z + 1.9, 0.7, 0.14, 0.06, 0xd24a3a); // (the signal post and its arm)
    k.ball(x - 4, y + 1.1, z - 2.2, 0.9, 0x6f9a52, 3, 6, 1.1); k.box(x - 4, y + 0.4, z - 2.2, 0.14, 0.8, 0.14, 0x6a5238); // (an oak)
  },
  piratecove(k) { // Pirate Cove: a sandy islet, a wrecked ship half sunk (a stepped hull, a broken mast and a rag of sail), two sea stacks joined by a little rope bridge, a driftwood ramp and a lone palm
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xe3d29c, 20);
    for (let i = 0; i < 4; i++) k.box(x - 1.6 + i * 0.7, y + 0.35 + i * 0.22, z - 0.6, 1.1, 0.6, 2.2 - i * 0.3, 0x8a5a3a); // (the hull, bow-up in steps)
    k.box(x - 0.5, y + 0.95, z - 0.6, 3.4, 0.12, 1.6, 0xb98a5a); // (the plank deck)
    k.box(x - 0.2, y + 2.2, z - 0.6, 0.14, 2.6, 0.14, 0x6a4a30); k.box(x + 0.5, y + 2.7, z - 0.6, 0.06, 1.2, 0.9, 0xf0e6cf); // (the broken mast and a rag of sail)
    k.cone(x + 3.2, y + 1.1, z - 2, 1.0, 2.4, 0x8d8a82, 7); k.cone(x + 4.6, y + 1.5, z - 1.4, 0.9, 3.0, 0x8d8a82, 7); // (the two sea stacks)
    k.box(x + 3.9, y + 2.5, z - 1.7, 1.6, 0.08, 0.3, 0x7a5a3a); // (the rope bridge)
    k.box(x - 3.4, y + 0.25, z + 1.6, 2.2, 0.1, 0.6, 0x9a7a52); // (the driftwood ramp)
    k.box(x - 3.2, y + 1.1, z + 3.0, 0.14, 2.2, 0.14, 0x6a5238); k.ball(x - 3.2, y + 2.3, z + 3.0, 0.9, 0x5f9a4a, 3, 6, 0.8); // (a lone palm)
  },
  windisle(k) { // Gull Crater Isle: a green oval island round a crater lake, a windy hill with a pennant, a landing jetty with a boat hut and a few gulls
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x9ccf7a, 20);
    k.disc(x + 0.4, y + 0.06, z - 0.6, 2.2, 0x6fb4c2, 14); // (the crater lake)
    k.cone(x - 2.6, y + 1.2, z - 1.6, 2.2, 2.4, 0x7fb86a, 8); k.box(x - 2.6, y + 3.2, z - 1.6, 0.08, 1.8, 0.08, 0xdedede); k.box(x - 2.2, y + 3.7, z - 1.6, 0.7, 0.4, 0.05, 0xe9604a); // (the windy hill, its pole and pennant)
    k.box(x + 0.4, y + 0.3, z + 3.6, 0.7, 0.2, 2.4, 0x9a7a52); // (the jetty)
    k.box(x + 2.8, y + 0.7, z + 2.2, 1.6, 1.2, 1.2, 0xc9a77a); k.box(x + 2.8, y + 1.45, z + 2.2, 1.9, 0.3, 1.5, 0x8a4a3a); // (the boat hut)
    for (let i = 0; i < 3; i++) k.ball(x + 1.4 + i * 0.5, y + 0.3, z - 3.2 + (i % 2) * 0.5, 0.25, 0xf4f4f0, 3, 6, 1.4); // (gulls)
  },
  paris(k) { // The Zinc Quays (Paris): a cream stone quay on a green river, a mansard block with a grey zinc roof, a little iron footbridge with a lamp, a striped cafe awning, a booksellers' box and a far iron tower in haze
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xc9c0a8, 20);
    k.box(x, y + 0.08, z + 2.6, 10, 0.1, 3.4, 0x6f9e8c); // (the river along the front)
    k.box(x - 2.2, y + 1.3, z - 1.8, 3.6, 2.6, 2.4, 0xf0e6cf); k.box(x - 2.2, y + 2.9, z - 1.8, 4.0, 0.7, 2.8, 0x7d8896); // (the mansard block and its zinc roof)
    for (let i = 0; i < 3; i++) k.box(x - 3.4 + i * 1.2, y + 1.5, z - 0.55, 0.45, 0.8, 0.06, 0x5a6a7a); // (tall windows)
    k.box(x + 2.4, y + 0.3, z + 0.3, 3.6, 0.14, 0.9, 0x8a8478); k.box(x + 0.7, y + 0.7, z + 0.3, 0.1, 0.9, 0.1, 0x3a3a3a); k.ball(x + 0.7, y + 1.25, z + 0.3, 0.2, 0xf6d98a, 3, 6); // (the footbridge and a lamp)
    k.box(x + 2.8, y + 0.7, z - 1.4, 1.5, 0.14, 1.0, 0xe9604a); k.box(x + 2.8, y + 0.35, z - 1.4, 1.3, 0.7, 0.8, 0xe9d9b8); // (the cafe awning over a table)
    k.box(x + 0.4, y + 0.35, z - 0.6, 0.9, 0.5, 0.4, 0x3f5a3f); // (a bookseller's green box)
    k.cone(x + 4.4, y + 0.3, z - 3.6, 0.9, 6.0, 0xb4bccb, 4); k.box(x + 4.4, y + 3.0, z - 3.6, 1.2, 0.12, 1.2, 0xb4bccb); // (the far tower in haze)
  },
  greatwall(k) { // The Great Wall: a stone wall climbing a ridge, its gate arch, three beacon towers (the middle one lit) and pines on the shoulder
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.8, 4.9, 0x8aa562, 20);
    for (let i = 0; i < 6; i++) { k.box(x - 4.5 + i * 1.8, y + 0.9 + i * 0.35, z - 1.2, 1.9, 1.8 + i * 0.1, 1.1, i % 2 ? 0xb5a58a : 0xc2b296); k.box(x - 4.5 + i * 1.8, y + 1.9 + i * 0.4, z - 1.2, 0.5, 0.3, 1.2, 0x9c8e76); }
    k.box(x - 4.1, y + 1.1, z - 0.5, 1.5, 1.6, 0.4, 0x6f6454);
    for (const [i, dx] of [[0, -3.2], [1, 0], [2, 3.2]]) { k.box(x + dx, y + 1.2 + i * 0.7, z - 0.4, 1.5, 1.9, 1.5, 0xc8b89c); k.box(x + dx, y + 2.4 + i * 0.7, z - 0.4, 1.8, 0.3, 1.8, 0xa5755a); }
    k.ball(x, y + 3.5, z - 0.4, 0.38, 0xf2a03a, 3, 5);
    k.fir(x - 3.6, z + 2.6, 1, 0x3f6a4a); k.fir(x + 3.4, z + 2.8, 1.1, 0x2f5a46); k.fir(x + 0.4, z + 3.2, 0.9, 0x3f6a4a);
  },
  floatingmarket(k) { // The Floating Market: a green canal between a plank walk and a stilt-house bank, moored boats with fruit and flowers, a little arched bridge and a palm
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 4.9, 0x8fb56a, 20);
    k.box(x, y + 0.1, z - 0.4, 8.4, 0.08, 2.6, 0x6f9c78); // (the canal)
    k.box(x, y + 0.04, z + 1.6, 8.4, 0.1, 0.9, 0xb98f5a); // (the plank walk)
    for (const [dx, c] of [[-3, 0xe7a23a], [-1.2, 0xd7583d], [0.8, 0xe9c85a], [2.8, 0xd9739a]]) { k.box(x + dx, y + 0.2, z - 0.3, 1.4, 0.22, 0.7, 0xa8784a); k.ball(x + dx, y + 0.5, z - 0.3, 0.32, c, 3, 6, 0.8); } // (the boats and their cargo)
    k.box(x + 0.2, y + 0.5, z - 0.4, 1.2, 0.14, 2.6, 0x8a6a46); // (the bridge's deck, arching)
    k.box(x + 0.2, y + 0.3, z - 1.55, 1.2, 0.5, 0.1, 0x8a6a46); k.box(x + 0.2, y + 0.3, z + 0.75, 1.2, 0.5, 0.1, 0x8a6a46);
    for (let i = 0; i < 4; i++) { const hx = x - 3.6 + i * 2.4; k.box(hx, y + 0.3, z - 2.7, 0.14, 0.9, 0.14, 0x6f5238); k.house(hx, z - 2.7, 1.5, 1.2, 0.9, 0xd9b98a, 0x9c5a3a, { y: y + 1.0 }); } // (the stilt houses)
    k.cone(x + 4.1, y, z + 2.6, 0.5, 1.6, 0x4d9a5a, 5); k.box(x + 4.1, y, z + 2.6, 0.16, 1.1, 0.16, 0x7a5a3a); // (a palm)
  },
  canyon(k) { // Rock Canyon: two stepped red-rock walls with a floor of sand between, a thin stream, a natural arch, stone stairs and a hanging pine
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 4.9, 0xd9b48a, 20);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) k.box(x + sx * (3 + i * 0.2), y + i * 1.1, z - 0.6, 2.8 - i * 0.3, 1.1, 4.4 - i * 0.4, [0xc0603e, 0xd0744a, 0xb85a3a, 0xdc8658][i]);
    k.box(x, y + 0.03, z - 0.6, 1, 0.05, 4.6, 0x5aa8d8); // (the stream)
    k.box(x - 0.9, y + 3.2, z - 0.6, 1.2, 0.5, 1.6, 0xc9683f); k.box(x + 0.9, y + 3.2, z - 0.6, 1.2, 0.5, 1.6, 0xc9683f); k.box(x, y + 3.7, z - 0.6, 3.2, 0.5, 1.6, 0xd0744a); // (the arch across the top)
    for (let i = 0; i < 4; i++) k.box(x - 1.2 + i * 0.5, y + 0.1 + i * 0.12, z + 2.4, 0.5, 0.12, 1.1, 0xe3b68a); // (stone stairs)
    k.fir(x + 2.9, z + 1.8, 0.7, 0x4a8664); k.drum(x - 2.6, y, y + 0.5, z + 2.2, 0.45, 0xb0705a, 0x9a5e4a, 5, 0.2);
  },
  silverleaf(k) { // Silverleaf (Greece): a terraced hill from a stone quay up to a small plain temple, white cubes with blue doors, an olive grove and cypresses
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0x9fb27a, 20);
    k.box(x, y + 0.2, z + 3.4, 8, 0.4, 1.6, 0xd9d2c0); k.box(x - 1.6, y + 0.55, z + 3.9, 1.8, 0.35, 0.7, 0x8a5a2b); // (the quay and its boat)
    for (const [dx, dz] of [[2.6, 1.6], [3.8, 2.4], [1.8, 2.6]]) { k.box(x + dx, y + 0.7, z + dz, 1.1, 1.0, 1.1, 0xf4f1ea); k.box(x + dx, y + 0.45, z + dz + 0.56, 0.3, 0.6, 0.06, 0x3d6fb0); } // (the hamlet cubes)
    for (let i = 0; i < 3; i++) k.box(x - 2.4 + i * 0.4, y + 0.5 + i * 0.5, z - 0.2 - i * 0.6, 3.6 - i * 0.6, 0.5, 1.2, 0xe4dcc8); // (the amphitheatre tiers / steps)
    k.box(x, y + 2.5, z - 2.4, 3, 0.2, 1.5, 0xe9e1cf); k.box(x, y + 3.2, z - 2.4, 3.2, 0.3, 1.7, 0xc9b79a); // (the temple floor and its low roof)
    for (let i = 0; i < 4; i++) k.box(x - 1.2 + i * 0.8, y + 2.85, z - 1.8, 0.2, 0.7, 0.2, 0xf2ede0); // (the four front columns)
    for (let i = 0; i < 4; i++) k.ball(x - 3.8 + i * 1.1, y + 0.9, z + 0.2 - (i % 2) * 0.8, 0.5, 0x6f8a58, 3, 6, 0.9); // (the olives)
    k.fir(x + 4.2, z - 1.4, 0.9, 0x2f5a46); k.fir(x - 4.4, z - 2.4, 1, 0x3f6a4a);
  },
  arches(k) { // Arches: a red slickrock shelf with a tall freestanding stone arch, two fins, a balanced rock and a cairn
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0xc9835a, 20);
    k.box(x, y + 0.35, z + 0.3, 6.6, 0.7, 4.6, 0xb8694a); // (the slickrock shelf)
    for (const dx of [-1.6, 1.6]) k.box(x + dx, y + 1.9, z - 0.8, 0.9, 2.4, 1.1, 0xc4724f); // (the arch's two legs)
    k.box(x, y + 3.3, z - 0.8, 4.2, 0.8, 1.1, 0xc4724f); k.box(x, y + 2.95, z - 0.8, 2.3, 0.35, 1.0, 0xd88a62); // (the span and its underside)
    k.box(x - 3.6, y + 1.3, z + 1, 0.8, 1.8, 3, 0xa85b40); k.box(x + 3.7, y + 1.1, z + 0.4, 0.8, 1.4, 2.6, 0xa85b40); // (two fins)
    k.box(x + 1.2, y + 0.95, z + 2.1, 0.5, 0.5, 0.5, 0xc4724f); k.ball(x + 1.2, y + 1.5, z + 2.1, 0.5, 0xd88a62, 3, 6, 0.9); // (the balanced rock)
    k.box(x - 1.4, y + 0.85, z + 2, 0.4, 0.3, 0.4, 0xb7aa96); k.box(x - 1.4, y + 1.12, z + 2, 0.3, 0.25, 0.3, 0xc7baa6); // (the cairn)
    k.ball(x - 4.4, y + 0.6, z - 2, 0.5, 0x7d8a52, 3, 6, 0.8);
  },
  castlehill(k) { // Castle Hill: a grassy hill with a small stone castle on top (a gatehouse, two corner towers, a curtain wall), a winding path up and a few trees
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0x8fb46a, 20);
    k.box(x, y + 0.7, z - 0.4, 6.4, 1.4, 5, 0x7fa35e); // (the hill)
    k.box(x, y + 1.9, z - 0.6, 4.6, 1.0, 3.4, 0xb9b2a2); // (the curtain wall)
    k.box(x, y + 2.0, z + 1.2, 1.2, 1.3, 0.6, 0xa39c8c); k.box(x, y + 1.7, z + 1.52, 0.5, 0.7, 0.06, 0x5a4a38); // (the gatehouse and its door)
    for (const dx of [-2.3, 2.3]) { k.box(x + dx, y + 2.9, z - 2.1, 1.2, 2.2, 1.2, 0xc4bdad); k.box(x + dx, y + 4.1, z - 2.1, 1.4, 0.3, 1.4, 0xa8553f); } // (the two towers and their roofs)
    k.box(x, y + 2.6, z - 2.1, 0.12, 1.1, 0.12, 0x6b5a44); k.box(x + 0.35, y + 3.0, z - 2.1, 0.7, 0.35, 0.05, 0xd05a4a); // (the flagpole and its flag)
    for (let i = 0; i < 4; i++) k.box(x + (i % 2 ? 1.2 : -1.2) * (1 - i * 0.1), y + 0.08, z + 2.2 + i * 0.45, 1.2, 0.05, 0.4, 0xd9cfae); // (the winding path)
    k.ball(x - 4, y + 0.9, z + 1.6, 0.6, 0x6f8a58, 3, 6, 0.9); k.fir(x + 4.2, z + 2.2, 0.9, 0x3f6a4a); k.fir(x - 4.4, z - 2.2, 1, 0x2f5a46);
  },
  polder(k) { // Tulip Polder: a flat green pancake with four striped tulip fields, a canal, a windmill with sails, a bulb barn and a row of poplars
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0x9ccb74, 20);
    for (let i = 0; i < 4; i++) k.box(x - 3.2 + (i % 2) * 3.4, y + 0.08, z + 0.2 + Math.floor(i / 2) * 2.2, 3, 0.1, 1.8, [0xe5476b, 0xf4d03f, 0xf7f2e8, 0xa24fb0][i]); // (the tulip fields)
    k.box(x, y + 0.06, z + 1.3, 9, 0.06, 0.5, 0x7fb6d6); // (the canal)
    k.box(x - 3.4, y + 1.4, z - 2.4, 1.3, 2.8, 1.3, 0xf2ece0); k.ball(x - 3.4, y + 3, z - 2.4, 0.9, 0xb5533c, 3, 6, 0.8); // (the mill and its cap)
    k.box(x - 3.4, y + 2.4, z - 1.7, 3.4, 0.14, 0.12, 0xe8dcc0); k.box(x - 3.4, y + 2.4, z - 1.7, 0.12, 3.4, 0.12, 0xe8dcc0); // (the sails)
    k.box(x + 3.4, y + 0.6, z - 2.2, 2.4, 1.2, 1.4, 0xb5533c); k.box(x + 3.4, y + 1.35, z - 2.2, 2.6, 0.3, 1.6, 0x6b4a3a); // (the bulb barn)
    for (let i = 0; i < 3; i++) k.fir(x - 4.4 + i * 0.9, z + 3.3, 0.8, 0x4f8a4a); // (the poplars)
  },
  canallock(k) { // Canal Lock: a green bank with a canal in two levels, a stone lock between them with its gate beams, a towpath, a footbridge, a cottage and willows
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 5, 0x9fc47a, 20);
    k.box(x - 2.4, y + 0.06, z - 0.6, 3.6, 0.06, 1.3, 0x7fb6c4); k.box(x + 2.6, y + 0.4, z - 0.6, 3.2, 0.06, 1.3, 0x7fb6c4); // (the lower and upper pounds)
    k.box(x + 0.1, y + 0.3, z - 0.6, 1.7, 0.7, 1.7, 0x9a9a92); // (the stone lock)
    k.box(x - 0.8, y + 0.8, z - 0.6, 0.18, 0.14, 1.9, 0x5a4636); k.box(x + 1, y + 0.8, z - 0.6, 0.18, 0.14, 1.9, 0x5a4636); // (the gate beams)
    k.box(x, y + 0.08, z + 1.1, 9, 0.05, 0.6, 0xc9b48c); // (the towpath)
    k.box(x - 3.6, y + 0.35, z - 0.6, 0.9, 0.08, 1.5, 0xf2ece0); // (the footbridge)
    k.box(x + 3.6, y + 0.6, z + 2.6, 2.2, 1.2, 1.5, 0xe8dcc0); k.cone(x + 3.6, y + 1.5, z + 2.6, 1.7, 0.8, 0x8a4a3a, 4); // (the cottage)
    k.tree(x - 4.4, z + 2.6, 0.9, 0x7fa86a); k.tree(x - 4.6, z - 2.4, 0.8, 0x7fa86a); // (the willows)
  },
  tidepoolcove(k) { // Tidepool Cove: a grey rock shelf with three bright pools, a stack of weed-green stones, a starfish, and a small red-roofed house on the shingle
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x9a9890, 20);
    k.water(x - 1.8, z + 0.8, 1.5, 0x4f9fb0, 1.0); k.water(x + 1.6, z + 1.4, 1.1, 0x4f9fb0, 1.0); k.water(x + 0.2, z - 1.4, 0.9, 0x5aa8b6, 1.0);
    k.cone(x + 3.2, y + 0.1, z - 2.2, 1.3, 2.6, 0x6e6a64, 7); k.cone(x + 4.1, y + 0.1, z - 1.2, 0.8, 1.6, 0x7a766e, 6);
    k.ball(x - 3.4, y + 0.4, z - 1.2, 0.8, 0x5f8a62, 3, 6, 0.6); k.ball(x - 2.6, y + 0.35, z - 2.2, 0.55, 0x6b9a6a, 3, 6, 0.6);
    k.box(x - 0.6, y + 0.12, z + 3.0, 0.5, 0.08, 0.14, 0xe8844a); k.box(x - 0.6, y + 0.12, z + 3.0, 0.14, 0.08, 0.5, 0xe8844a); // (a starfish)
    k.house(x - 0.4, z - 3.0, 2.2, 1.6, 1.2, 0xe9dcc2, 0xb5593a);
  },
  mangroveboardwalk(k) { // Mangrove Boardwalk: a shallow tea-brown lagoon, a long plank boardwalk on stilts, three mangrove trees on prop roots and a lantern post
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x7aa07a, 20);
    k.water(x + 0.4, z + 0.4, 3.4, 0x5d7f62, 1.0);
    k.box(x, y + 0.7, z, 9.0, 0.14, 1.1, 0xb98a5a); // (the boardwalk)
    for (let i = 0; i < 5; i++) for (const dz of [-0.4, 0.4]) k.box(x - 3.6 + i * 1.8, y + 0.35, z + dz, 0.12, 0.7, 0.12, 0x6a5238); // (its stilts)
    for (const [dx, dz, r] of [[-3.2, -2.4, 1.2], [1.2, -2.8, 1.4], [3.4, 2.2, 1.1]]) {
      k.ball(x + dx, y + 1.8, z + dz, r, 0x3f7a4a, 3, 6, 0.8);
      for (let a = 0; a < 3; a++) k.box(x + dx + (a - 1) * 0.5, y + 0.6, z + dz, 0.1, 1.2, 0.1, 0x5a4630); // (the prop roots)
    }
    k.lamp(x + 4.2, z - 0.2, 2.2);
  },
  starobservatory(k) { // The Star Observatory: a pale round tower with a domed top and a slit for the telescope, a ring of lamp stones, a bench and a small telescope on the lawn
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x6f8f6a, 20);
    k.drum(x, y, y + 2.6, z, 1.7, null, 0xe9e6f2, 12);
    k.ball(x, y + 2.6, z, 1.75, 0xcfd2ea, 5, 12, 0.85);
    k.box(x, y + 3.5, z + 1.2, 0.35, 1.0, 0.3, 0x2f3550, 0); // (the dome's slit)
    k.box(x + 0.2, y + 0.9, z + 1.75, 0.7, 1.4, 0.1, 0x6b4426); // (the door)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.cone(x + Math.cos(a) * 3.8, y, z + Math.sin(a) * 3.8, 0.28, 0.5, 0xbfc4e8, 5); } // (the lamp stones)
    k.bench(x - 3.0, z + 2.0, 0.4);
    k.box(x + 2.6, y + 0.55, z + 2.4, 0.08, 1.1, 0.08, 0x3a3f4a); k.box(x + 2.6, y + 1.15, z + 2.4, 0.9, 0.12, 0.12, 0x8a8f9a, 0.6); // (the little telescope)
  },
  redwoodfog(k) { // The Redwood Hollow: a ground of fern green, four tall red-brown redwood trunks with dark crowns, a lantern hook and a little ranger cabin in the fog
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x6f8a5c, 20);
    for (const [dx, dz, h] of [[-2.8, -1.6, 5.2], [-0.6, -2.8, 6.0], [2.4, -1.4, 5.4], [3.6, 1.8, 4.8]]) {
      k.drum(x + dx, y, y + h, z + dz, 0.45, null, 0x7a4a36, 7, 0.32);
      k.cone(x + dx, y + h - 1.4, z + dz, 1.3, 2.6, 0x2f5a46, 7);
    }
    k.house(x - 1.2, z + 2.2, 2.2, 1.7, 1.2, 0x8a6a46, 0x4a3a2a);
    k.box(x + 1.0, y + 1.4, z + 3.2, 0.08, 1.6, 0.08, 0x3a3a3a); k.glow(() => k.ball(x + 1.0, y + 1.1, z + 3.2, 0.2, 0xffe9a0, 3, 6)); // (the lantern on its hook)
  },
  redrockdesert(k) { // Long Shadow Flats: a red-sand flat with a stepped sandstone mesa, a natural arch, a fin of rock casting a long shadow and a dry wash
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xd9a07a, 20);
    for (let i = 0; i < 3; i++) k.box(x - 2.4, y + 0.5 + i * 0.9, z - 1.6, 3.4 - i * 0.7, 1.0, 2.2 - i * 0.4, i % 2 ? 0xb5523a : 0xc4623f); // (the stepped mesa)
    for (const dx of [-0.8, 0.8]) k.box(x + 2.4 + dx, y + 1.0, z - 1.0, 0.6, 2.0, 0.8, 0xb5523a); k.box(x + 2.4, y + 2.15, z - 1.0, 2.4, 0.5, 0.9, 0xc4623f); // (the arch)
    k.box(x + 3.6, y + 1.2, z + 2.4, 0.5, 2.4, 1.6, 0xa84a34, 0.3); // (the fin, and its shadow:)
    k.box(x + 1.6, y + 0.03, z + 3.4, 3.4, 0.02, 0.6, 0x8a5a44, 0.3);
    k.box(x - 1.0, y + 0.03, z + 1.8, 5.0, 0.02, 0.5, 0xc08a66); // (the dry wash)
  },
  himalayantrail(k) { // Himalayan Trail: a snow ridge with three white-capped peaks, a line of prayer flags, a stone cairn and a trail marker
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xe4ecf1, 20);
    for (const [dx, dz, r, h] of [[-2.6, -1.4, 2.0, 4.6], [0.4, -2.6, 2.4, 5.8], [3.0, -0.8, 1.8, 4.0]]) {
      k.cone(x + dx, y + 0.1, z + dz, r, h, 0x7d8794, 6); k.cone(x + dx, y + h * 0.55, z + dz, r * 0.5, h * 0.45, 0xffffff, 6); // (a peak and its snow cap)
    }
    k.box(x - 1.4, y + 1.7, z + 2.2, 0.08, 1.4, 0.08, 0x6b4a2e); k.box(x + 2.0, y + 1.7, z + 2.2, 0.08, 1.4, 0.08, 0x6b4a2e);
    for (let i = 0; i < 5; i++) k.box(x - 1.0 + i * 0.7, y + 2.2 - Math.sin(i / 4 * Math.PI) * 0.3, z + 2.2, 0.4, 0.4, 0.04, [0xd8473a, 0xf2c744, 0x4f8fd0, 0xf4f4f4, 0x5aa85a][i]); // (the prayer flags)
    k.ball(x - 3.4, y + 0.3, z + 1.6, 0.6, 0x9a9fa6, 3, 6, 0.8); k.ball(x - 3.4, y + 0.85, z + 1.6, 0.4, 0xa8adb4, 3, 6, 0.8); // (the cairn)
  },
  scottishhighlands(k) { // Scottish Highlands: a heather moor with a still loch, two grey crags, a small stone cottage and a pair of stags
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0x7f7a5a, 20);
    k.water(x + 0.2, z + 0.6, 2.6, 0x4a6f86, 1.0);
    k.cone(x - 3.0, y + 0.1, z - 2.0, 1.8, 3.6, 0x6e7077, 6); k.cone(x - 1.2, y + 0.1, z - 3.0, 1.2, 2.4, 0x7a7c82, 5); // (the crags)
    k.house(x + 3.2, z - 1.8, 2.0, 1.4, 1.2, 0xb4b0a4, 0x5d6a52);
    for (const [dx, dz] of [[-3.4, 1.6], [-2.6, 2.4]]) { k.box(x + dx, y + 0.55, z + dz, 0.9, 0.5, 0.35, 0x8a5a36); k.box(x + dx - 0.5, y + 0.9, z + dz, 0.3, 0.5, 0.3, 0x8a5a36); } // (the stags)
    for (let i = 0; i < 6; i++) k.ball(x + 2.2 + (i % 3) * 0.5, y + 0.12, z + 2.2 + Math.floor(i / 3) * 0.5, 0.25, 0x8e5f9e, 3, 5, 0.7); // (heather)
  },
  steppe(k) { // The Steppe: a wide straw-gold grassland with a round felt tent, a standing stone, two grazing horses and a lone tree
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xc8bd6e, 20);
    k.drum(x - 1.0, y, y + 1.3, z - 0.6, 1.5, null, 0xece4cc, 10); k.cone(x - 1.0, y + 1.3, z - 0.6, 1.7, 1.0, 0xb2503a, 10); // (the tent)
    k.box(x - 1.0, y + 0.6, z + 0.9, 0.6, 1.1, 0.06, 0x5a3a24); // (its door)
    k.box(x + 2.8, y + 1.0, z - 2.0, 0.6, 2.0, 0.5, 0x8d8f94); // (the standing stone)
    for (const [dx, dz] of [[1.6, 1.8], [3.0, 2.6]]) { k.box(x + dx, y + 0.8, z + dz, 1.2, 0.5, 0.4, 0x7a4a2c); k.box(x + dx + 0.7, y + 1.2, z + dz, 0.3, 0.6, 0.3, 0x7a4a2c); for (const lx of [-0.4, 0.4]) k.box(x + dx + lx, y + 0.3, z + dz, 0.12, 0.6, 0.12, 0x5e3a22); } // (the horses)
    k.tree(x - 3.8, z + 2.4, 0.9, 0x8a9a52);
  },
  tumbleford(k) { // Tumbleford: a dusty street of three small wooden houses, a tall water tower on legs, a hitching rail and a rolling tumbleweed
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z, 5.2, 0xd8bf8e, 20);
    k.house(x - 2.8, z - 1.4, 2.0, 1.5, 1.2, 0xb88a5a, 0x7a4a32); k.house(x - 0.2, z - 2.2, 2.2, 1.8, 1.2, 0xc99a68, 0x6e4430); k.house(x + 2.6, z - 1.2, 1.9, 1.4, 1.2, 0xa87c52, 0x7a4a32);
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) k.box(x + 3.0 + dx, y + 1.2, z + 2.2 + dz, 0.12, 2.4, 0.12, 0x6a4a30); // (the tower's legs)
    k.drum(x + 3.0, y + 2.4, y + 3.6, z + 2.2, 0.9, null, 0x8a5a3c, 10); k.cone(x + 3.0, y + 3.6, z + 2.2, 1.0, 0.7, 0x5e3a28, 10); // (its tank and roof)
    k.box(x - 2.0, y + 0.5, z + 2.4, 2.4, 0.1, 0.1, 0x5a3a24); k.box(x - 3.1, y + 0.25, z + 2.4, 0.1, 0.5, 0.1, 0x5a3a24); k.box(x - 0.9, y + 0.25, z + 2.4, 0.1, 0.5, 0.1, 0x5a3a24); // (the hitching rail)
    k.ball(x + 0.4, y + 0.4, z + 3.4, 0.5, 0xa88c52, 3, 5, 0.9); // (the tumbleweed)
  },
  lakefen(k) { // Lantern Lake and Fen: a dusk lake with Reed Island, a jetty and canoe, a camp tent and fire, firs and the fen's lanterns
    const { x, y, z } = k;
    k.disc(x, y + 0.02, z + 0.4, 4.8, 0x7fa56a, 20);
    k.water(x - 0.2, z - 0.6, 2.9, 0x3d6f98, 1.2);
    k.disc(x - 0.8, y + 0.1, z - 0.9, 0.9, 0x8fb06a, 8); k.cone(x - 0.8, y + 0.1, z - 0.9, 0.12, 1.1, 0xb9c27a, 4);
    k.box(x + 0.4, y + 0.15, z + 2.1, 0.7, 0.12, 2.6, 0x8a6a46);
    k.box(x + 1.5, y + 0.1, z + 1.4, 0.35, 0.18, 1.1, 0xc0563a);
    k.cone(x - 3, y, z + 3, 1.1, 1.4, 0xe8b45a, 5); k.ball(x - 1.6, y + 0.2, z + 3.5, 0.3, 0xf2a03a, 3, 5);
    k.fir(x - 3.6, z - 1.8, 1.1, 0x2f5a46); k.fir(x + 3.7, z - 2.4, 1.2, 0x2f5a46); k.fir(x + 3.4, z + 2.6, 0.9, 0x2f5a46);
    for (let i = 0; i < 3; i++) k.lamp(x - 2 + i * 1.8, z - 3.7, 1.8);
  },
};
