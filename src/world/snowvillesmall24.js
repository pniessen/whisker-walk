// SNOWVILLE, BEAUTY PASS 24: A SNOW ANGEL. NET ZERO triangles, meshes and casters: two slots of pass 12's pooled Points ("snowville:night") and four cells (a child lying with the arms and legs
// out, the same child with them in, a child standing, the blue-shadowed print an angel leaves), drawn by drawSmall24Cells below. Part of the lazy story stage. What passes 11 to 23 did not do (a snowman, a
// lamplighter, sledding kids, animals, cats, a mailbox, a fisher and mittens; no child had played in the snow herself): on a clear patch between the village fir and the hearth a child in a teal coat falls
// back into the snow, sweeps her arms and legs for a few seconds, stands up beside the print she has left and wanders off; the angel stays, then drifts over and fades, and the whole play begins again.
// Day and night alike (darker at night). Reduced motion = the print alone, still; identical at every hour and date. Lite = the child lies still, no sweeping. Draws no random number, reads no clock (time
// as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, cellPen, slotKit, count } from './snowvillesmallkit.js';
import { CELLS as PREV } from './snowvillesmall23.js';
export const LIEA = PREV; export const LIEB = PREV + 1; export const KID = PREV + 2; export const ANGEL = PREV + 3; export const CELLS = PREV + 4; // (pass 24's atlas cells, after pass 23's)

export const SMALL24 = Object.freeze({ hx: -3.8, hz: 2.6, size: 1.5, every: 52, fall: 1, sweep: 9, stand: 11, leave: 19, fade: 38, gone: 47, beat: 0.55, away: -2.6 });
const COAT = [0.02, 0.13, 0.3]; const PRINT = [0.26, 0.38, 0.8];
/** Where the angel lies (world x, z, the ground under it). Pure. */
export function angelSpot() { const K = SMALL24; const x = P.HEARTH.x + K.hx; const z = P.HEARTH.z + K.hz; return { x, z, y: P.snowY(x, z) }; }

/** Draw pass 24's four cells (64 px each, from x = LIEA * 64): the lying shapes are seen from a low angle (head left, low in the cell), the standing one upright. */
export function drawSmall24Cells(g) {
  const { E, L, T, at } = cellPen(g);
  const body = () => { E(13, 50, 5.5, 4.8, 255); E(30, 50, 10, 5.6, 255); };
  at(LIEA, () => { body(); L(21, 49, 8, 39, 3.4, 255); L(21, 51, 8, 61, 3.4, 255); L(37, 49, 58, 41, 3.6, 255); L(37, 51, 58, 60, 3.6, 255); });
  at(LIEB, () => { body(); L(21, 49, 38, 39, 3.4, 255); L(21, 51, 38, 61, 3.4, 255); L(38, 50, 58, 50, 4.2, 255); });
  at(KID, () => { E(32, 12, 6, 6, 255); E(32, 4.5, 2.6, 2.6, 200); T([24, 19, 40, 19, 45, 46, 19, 46], 255); L(24, 21, 15, 40, 3.2, 255); L(40, 21, 49, 40, 3.2, 255); L(26, 46, 25, 61, 4, 255); L(38, 46, 39, 61, 4, 255); });
  at(ANGEL, () => { E(13, 50, 5.5, 4.8, 255); T([22, 50, 8, 37, 31, 42], 255); T([22, 50, 8, 63, 31, 58], 255); T([28, 50, 59, 40, 59, 60], 255); });
}

export const small24Count = count(createSmall24);
export function createSmall24({ put, rung = 'high', motion = true, dry = false, people = /** @type {import('./snowvillepeople.js').VillagerSink | null} */ (null) }) {
  const st = { count: 2, shown: { all: 0 }, pos: { x: 0, y: 0, z: 0 }, phase: 0 };
  if (dry) return { count: 2, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put); const K = SMALL24; const A = angelSpot(); const y = A.y + K.size * 0.5; st.pos = { x: A.x, y, z: A.z };
  function step({ t, night = 0 }) {
    const tone = 1 - 0.3 * night; const u = motion ? t % K.every : -1; // (u < 0: the print alone, whole)
    const lying = u >= 0 && u < K.sweep; const standing = u >= K.sweep && u < K.leave; const walk = u >= K.stand ? sm((u - K.stand) / (K.leave - K.stand)) : 0;
    st.phase = u < 0 ? 0 : lying ? 1 : standing ? 2 : 3;
    const grow = u < 0 ? 1 : lying ? sm((u - K.fall) / (K.sweep - K.fall)) : u < K.fade ? 1 : 1 - sm((u - K.fade) / (K.gone - K.fade));
    P_(0, ANGEL, A.x, y, A.z, rcol(PRINT, tone), (u >= 0 && u < K.fall ? 0 : 0.88) * grow, K.size);
    const lieCell = rung !== 'lite' && Math.floor(u / K.beat) % 2 ? LIEB : LIEA; const kidA = lying ? 1 : standing ? 1 - Math.max(0, u - K.stand - 3) / (K.leave - K.stand - 3) : 0;
    P_(1, lying ? lieCell : KID, A.x + (lying ? 0 : -0.3 + K.away * walk), lying ? y : A.y + K.size * 0.5, A.z + (lying ? 0 : 0.5), rcol(COAT, tone), people?.on ? 0 : lying ? (u < 0.5 ? u * 2 : 1) : kidA, K.size);
    // the jointed child: on her back in the print sweeping, then up, and away to the side (reduced motion: the print alone, and no child)
    const arms = lying && u >= K.fall ? 0.5 - 0.5 * Math.cos(((u - K.fall) / K.beat) * Math.PI) : 0;
    people?.show('angel', lying ? { x: A.x, y: A.y, z: A.z - 0.55, hx: 0, hz: 1, act: 'lie', k: arms } : { x: A.x - 0.3 + K.away * walk, y: A.y, z: A.z + 0.5, hx: walk ? Math.sign(K.away) : 0, hz: walk ? 0 : 1, vis: u >= 0 && kidA > 0 ? 1 : 0 });
    cnt('all', 0, 2);
  }
  return { step, state: st, count: 2, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
