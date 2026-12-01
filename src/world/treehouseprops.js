// (Pass 12: the table, model, letters, flag and drawings are about half as large again, so they read at the play camera; the triangle count is unchanged.)
// The Treehouse, beauty pass 11 (2026-11-28): the plan of the tiny story props (pure numbers, no three.js, so the lift stage that draws them and the story stage that keeps a little sawdust rising from them both read
// the one place): a half-built treehouse model on a little table on the Bookshop deck, letters peeking out of the post box at the roots, and three drawings pinned to the Bookshop's wall. They are drawn by
// treehousetrim.js into its existing non-casting 'leaves' bucket (no new mesh, no collider, no perch); the triangles they add are paid for there by moss clumps made of eight faces instead of twenty.
import * as P from './treehouseplan.js';

export const PROPS = { on: true }; // the picture page switches this off for its 'before' shots
const L = /** @type {NonNullable<ReturnType<typeof P.deckOf>>} */ (P.deckOf('books'));
const h = /** @type {NonNullable<typeof L.hut>} */ (L.hut);
/** { table, letters, flag, drawings }: where each prop is (metres, the plan's own frame) */
export function planProps() {
  const a = P.ANCHORS.postBox;
  return {
    table: { x: L.x + 0.5, y: L.y, z: L.z + 1.9, w: 0.9, d: 0.6, top: 0.55 }, // a little table, left of the Bookshop's door, off the stairs, the mats and the cushions
    post: { x: a.x, y: 1.27, z: a.z + 0.2 },
    letters: [[-0.1, 0, -0.2, 0xfff6e0], [0.03, 0.03, 0.1, 0xf4cfd8], [0.14, -0.01, 0.25, 0xcfe0f6]].map(([dx, dy, rot, hex]) => ({ x: a.x + dx, y: 1.27 + dy, z: a.z + 0.19, rot, hex })), // three letters poking out of the slot
    drawings: [[0.25, 1.15, 0xf6e0b8, 0xe8c040], [0.75, 0.95, 0xcde4f6, 0x4e9a48], [1.2, 1.2, 0xf6d4da, 0xd8584a]].map(([dx, up, paper, ink]) => ({ x: h.x + dx, y: L.y + up + 0.2, z: h.z + Math.sqrt(h.r * h.r - dx * dx) * 0.9 + 0.09, yaw: Math.atan2(dx, Math.sqrt(h.r * h.r - dx * dx)), paper, ink })),
  };
}
