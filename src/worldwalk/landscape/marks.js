// Little miniatures for the landscape map's places that have none in landmarks*.js yet (today's map draws them as a bare signpost),
// so every place on the land is recognisable. Used only while the map's own miniature for a place is that signpost: a world that
// brings its own (its map step) wins. Still pieces only (no moving part: no draw call is added), into the land mesh.
import { landmarkKit } from '../landmarkkit.js';
import { Soup } from '../soup.js';

/** @typedef {import('../landmarkkit.js').Kit} Kit */
/** @type {Record<string, (k: Kit) => void>} */
const MARKS = {
  himalayantrail(k) { // a snowy peak with a stone stair, a rope bridge over a gap and a little tea house
    const { x, y, z } = k;
    k.ball(x, y, z - 2.6, 3.6, 0x8a8a96, 3, 6, 1.5); k.ball(x, y + 3.2, z - 2.6, 1.9, 0xf4f8fb, 3, 6, 1.2);
    for (let i = 0; i < 4; i++) k.box(x + 2.4 - i * 0.5, y + i * 0.35, z + 0.6 - i * 0.6, 1.4, 0.35, 0.6, 0xb8b0a0);
    for (let i = 0; i < 5; i++) k.box(x - 3.6 + i * 0.7, y + 1.4 - Math.abs(i - 2) * 0.08, z + 1.2, 0.6, 0.08, 0.6, 0x8a6a44); // (the bridge's planks, sagging; its ropes:)
    k.box(x - 2.2, y + 1.9, z + 0.9, 3.6, 0.05, 0.05, 0xc8b48a); k.box(x - 4, y, z + 1.2, 0.12, 2.0, 0.12, 0x7a5230); k.box(x - 0.4, y, z + 1.2, 0.12, 2.0, 0.12, 0x7a5230);
    k.house(x + 3.4, z + 2.2, 1.6, 1.2, 1.0, 0xe8dcc4, 0x6a4a3a); // (the tea house)
  },
  scottishhighlands(k) { // a grey stone tower house on a heather hill, a loch, a stag's rock and a lone pine
    const { x, y, z } = k;
    k.ball(x - 1, y - 0.6, z - 1.2, 4, 0x8a6aa8, 3, 7, 0.5);
    k.box(x - 1, y + 0.8, z - 1.6, 2.4, 4.6, 2.4, 0x9a9aa2); k.roof(x - 1, y + 5.4, z - 1.6, 2.6, 2.6, 1.6, 0x4a5060);
    k.water(x + 2.8, z + 1.4, 1.6, 0x4a88b0, 1.4); k.fir(x + 3.8, z - 1.6, 1.1, 0x2f6a52);
  },
  starobservatory(k) { // a white dome with its slit open on a hilltop, a telescope and a little house
    const { x, y, z } = k;
    k.box(x, y, z - 1.4, 3.4, 2.4, 3.4, 0xe9e9ee); k.ball(x, y + 2.4, z - 1.4, 1.9, 0xf4f4f8, 3, 8);
    k.box(x + 0.4, y + 3.2, z - 0.2, 0.5, 0.9, 0.4, 0x2e3440);
    k.house(x + 3.2, z + 0.6, 2, 1.8, 1.4, 0xdfe6ee, 0x3d4f7a);
    k.box(x - 3, y, z + 1, 0.2, 1.6, 0.2, 0x3a3a3a); k.box(x - 3, y + 1.6, z + 1, 1.6, 0.4, 0.4, 0xb0b8c8, 0.5);
  },
  redwoodfog(k) { // three giant red-barked trees in a bank of mist, a fern floor and a log
    const { x, y, z } = k;
    for (const [dx, dz, h] of [[-2.6, -1.6, 7.5], [0.6, -2.4, 8.5], [3, -0.8, 6.8]]) { k.box(x + dx, y, z + dz, 0.8, h, 0.8, 0x9a4a2e); k.fir(x + dx, z + dz, 1.3, 0x2f5a44, 0, y + h - 3); }
    k.ball(x - 0.6, y + 1, z + 1.4, 2.4, 0xeef2f4, 3, 7, 0.35); k.box(x + 1.4, y, z + 2.2, 2.6, 0.5, 0.5, 0x6b4426, 0.3);
  },
  templegarden(k) { // a red gate, a small temple with a curved roof, a raked gravel square, a stone lantern and a maple
    const { x, y, z } = k;
    for (const dx of [-3.4, -1.6]) k.box(x + dx, y, z + 1.4, 0.3, 2.6, 0.3, 0xd0402e);
    k.box(x - 2.5, y + 2.6, z + 1.4, 2.8, 0.3, 0.4, 0xd0402e);
    k.box(x + 1.2, y, z - 1.8, 3.4, 1.6, 2.4, 0x8a5a2b); k.roof(x + 1.2, y + 1.6, z - 1.8, 4.2, 3, 1.3, 0x3a3a44);
    k.box(x + 1, y - 0.02, z + 1.4, 3, 0.06, 2, 0xe8e2d2); k.box(x + 3.6, y, z + 1.8, 0.5, 1.1, 0.5, 0xa8a8a8);
    k.tree(x - 3.8, z - 1.6, 0.9, 0xd9583b);
  },
  steppe(k) { // a round felt tent with a red door, horses' rail, a wide grass plain and a cairn
    const { x, y, z } = k;
    k.ball(x - 0.6, y, z - 1.2, 2.4, 0xf3efe6, 3, 8, 0.8); k.box(x - 0.6, y, z + 1.1, 0.9, 1.1, 0.1, 0xc0392b);
    k.box(x + 3, y + 0.8, z + 1, 2.4, 0.12, 0.12, 0x7a5230); for (const dx of [1.9, 4.1]) k.box(x + dx, y, z + 1, 0.14, 0.9, 0.14, 0x7a5230);
    k.ball(x + 3.4, y, z - 2, 0.8, 0x9a98a0, 3, 6, 1.3);
  },
  scentmeadow(k) { // a meadow of flower beds in stripes, a beehive row and a little drying shed
    const { x, y, z } = k;
    [0xb98cf0, 0xf2d24a, 0xf08aa8, 0xffffff].forEach((c, i) => k.box(x - 1.5, y, z - 2 + i * 1, 6, 0.4, 0.6, c));
    for (const dx of [2.6, 3.6]) k.box(x + dx, y, z + 2.2, 0.7, 0.8, 0.7, 0xe3c25a);
    k.house(x - 3.6, z + 2, 1.8, 1.6, 1.3, 0xe9c9a0, 0x6b4a3a);
  },
  venice(k) { // a canal with an arched bridge, two tall coloured houses and a striped mooring pole
    const { x, y, z } = k;
    k.box(x, y - 0.02, z + 1, 8, 0.06, 1.8, 0x3f8fb0);
    k.house(x - 2.4, z - 1.6, 2.4, 2, 3.4, 0xe6a86a, 0x9a4a2e); k.house(x + 1.2, z - 1.8, 2.2, 2, 4, 0xd9705a, 0x8a4a3a);
    k.box(x + 2.6, y + 0.5, z + 1, 2.4, 0.3, 2, 0xe9e0cf); k.box(x - 3, y, z + 1.4, 0.2, 2.2, 0.2, 0x3d6fb0);
  },
  tidepoolcove(k) { // dark tide-pool rocks round blue pools, a starfish, a lifeguard hut on stilts
    const { x, y, z } = k;
    for (const [dx, dz, r] of [[-2.6, 0.8, 1.3], [0.2, 1.4, 1], [2.4, 0.4, 1.2]]) { k.ball(x + dx, y, z + dz, r + 0.5, 0x5a5a62, 3, 6, 0.4); k.water(x + dx, z + dz, r, 0x4ab0c8, 1); }
    k.box(x + 1.4, y, z - 2.4, 0.2, 1.8, 0.2, 0x8a5a2b); k.box(x + 3.2, y, z - 2.4, 0.2, 1.8, 0.2, 0x8a5a2b);
    k.box(x + 2.3, y + 1.8, z - 2.4, 2.4, 1.4, 1.8, 0xe5484d); k.box(x - 0.8, y + 0.2, z + 2.4, 0.6, 0.12, 0.6, 0xf08a24);
  },
  redrockdesert(k) { // tall red buttes on a red plain, a lone cactus and a cattle skull
    const { x, y, z } = k;
    k.box(x - 2, y, z - 2, 2.8, 5.6, 2.2, 0xb0502e); k.box(x + 1.8, y, z - 2.6, 2, 4, 2, 0xa8482a); k.box(x - 2, y + 5.6, z - 2, 3.2, 0.4, 2.6, 0xc0603a);
    k.box(x + 3.2, y, z + 1.2, 0.4, 2, 0.4, 0x5f9a4a); k.box(x + 3.6, y + 0.9, z + 1.2, 0.3, 0.8, 0.3, 0x5f9a4a); k.box(x - 1, y, z + 2, 0.6, 0.3, 0.4, 0xf3efe6);
  },
  tumbleford(k) { // a shallow ford across a dry wash, a windpump, a water trough and a tumbleweed
    const { x, y, z } = k;
    k.box(x, y - 0.02, z + 0.6, 8, 0.06, 1.6, 0x6aa8c8);
    for (let i = 0; i < 4; i++) k.box(x - 1.5 + i, y, z + 0.6, 0.6, 0.18, 0.6, 0x9a98a0);
    k.box(x + 3, y, z - 2, 0.2, 4.4, 0.2, 0x7a7a80); k.ball(x + 3, y + 4.6, z - 1.8, 0.9, 0xd8d8de, 2, 8, 0.3);
    k.box(x - 3, y, z - 1.8, 1.8, 0.5, 0.7, 0x8a8a90); k.ball(x - 1, y + 0.4, z - 2.4, 0.5, 0xb89a5a, 3, 5);
  },
  mangroveboardwalk(k) { // mangroves on stilt roots over dark water, a plank boardwalk on posts and a heron post
    const { x, y, z } = k;
    k.box(x, y - 0.02, z, 8.6, 0.06, 5.6, 0x3f7a6a);
    for (let i = 0; i < 6; i++) k.box(x - 3.4 + i * 1.3, y + 0.5, z + 1.6, 1.3, 0.14, 1.2, 0xa8703a);
    for (const [dx, dz] of [[-2.4, -1.6], [1.6, -2], [3.4, -0.4]]) { k.box(x + dx, y, z + dz, 0.3, 1.4, 0.3, 0x6b4426); k.tree(x + dx, z + dz, 0.9, 0x2d7a4a, y + 1.2); }
    k.box(x - 3.8, y, z + 0.2, 0.15, 1.6, 0.15, 0x6b4426); k.box(x - 3.8, y + 1.6, z + 0.2, 0.25, 0.5, 0.6, 0xeeeeee);
  },
};

/** The map's own miniature for an id that has none: today's signpost (counted once, for the tell). @type {number | null} */
let bare = null;
const trisOf = (/** @type {(s: Soup, st: { id: string, x: number, z: number, h: number }, c: (hex: number) => number[]) => void} */ draw, /** @type {string} */ id) => { const s = new Soup(); draw(s, { id, x: 0, z: 0, h: 0 }, () => [0, 0, 0]); return s.tris; };

/**
 * The miniature to draw for a place: the map's own (`landmarks`), or ours while the map's is only the bare signpost.
 * @param {typeof import('../landmarks.js').drawLandmark} landmarks @param {string} id
 */
export function markFor(landmarks, id) {
  const mine = MARKS[id];
  if (!mine) return landmarks;
  bare ??= trisOf(landmarks, '\u0000none');
  if (trisOf(landmarks, id) !== bare) return landmarks;
  return /** @type {typeof landmarks} */ ((soup, s, col, partCb, glow) => mine(landmarkKit(soup, s, col, partCb ?? ((_n, _p, d) => d(soup)), glow ?? null)));
}
export const MARK_IDS = Object.keys(MARKS);
