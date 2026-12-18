// SNOWVILLE, BEAUTY PASS 26: A CHILD ROLLING A SNOWBALL. NET ZERO triangles, meshes and casters: up to eight slots of pass 12's pooled Points ("snowville:night") and three cells (a child pushing, in two strides, and a
// ragged patch of bare earth), drawn by drawSmall26Cells below. Part of the lazy story stage. What passes 11 to 25 did not do (a snowman standing, sledders, a fort, a snow angel, a lamplighter, animals, cats, a mailbox,
// a fisher; nobody was MAKING anything and the snow was never broken): in the open snow by the east lane a child in a bright orange coat leans into a snowball and rolls it across the field. It grows as it rolls, and behind
// it, patch after patch, the brown earth shows through the white; then the child straightens up, the ball stays a while, and ball, child and trail go quiet and fade, and the roll starts again every 48 s.
// Day and night alike (darker at night). Reduced motion = the child leaning on a half-grown ball with the first patches behind, still; identical at every hour and date. Lite = fewer patches. Draws no random number,
// reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, cellPen, slotKit, count } from './snowvillesmallkit.js';
import { BALL } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall25.js';
export const PUSHA = PREV; export const PUSHB = PREV + 1; export const PATCH = PREV + 2; export const CELLS = PREV + 3; // (pass 26's atlas cells, after pass 25's)

export const SMALL26 = Object.freeze({ ax: 5.5, az: 22.6, bx: 12.6, bz: 21.6, size: 1.5, every: 48, start: 1.5, roll: 33, stand: 41, gone: 46, beat: 0.5, patches: 6, litePatches: 4, calm: 0.55 });
const COAT = [0.82, 0.24, 0.03]; const SOIL = [0.3, 0.2, 0.12]; const SNOWB = [0.78, 0.86, 1];
/** Where the ball stands when p of the way across (0 .. 1): world x, z, the ground under it, and its width in metres. Pure. */
export function ballAt(p) { const K = SMALL26; const x = K.ax + (K.bx - K.ax) * p; const z = K.az + (K.bz - K.az) * p; return { x, z, y: P.snowY(x, z), w: 0.35 + 0.6 * p }; }
/** How far across the ball is at u seconds into the round (0 .. 1; it stays at 1 until the round ends). Pure. */
export const rollAt = (u) => sm((u - SMALL26.start) / (SMALL26.roll - SMALL26.start));

/** Draw pass 26's three cells (64 px each, from x = PUSHA * 64): the child leans to screen-right with both arms out to the ball; the patch is a low ragged oval with a darker rim. */
export function drawSmall26Cells(g) {
  const { E, L, T, at } = cellPen(g);
  const kid = (legs) => { E(33, 14, 5.6, 5.6, 255); T([26, 21, 41, 23, 38, 46, 20, 46], 255); L(37, 26, 57, 38, 3.6, 255); L(40, 30, 58, 44, 3.2, 255); for (const [a, b, c, d] of legs) L(a, b, c, d, 4, 255); };
  at(PUSHA, () => kid([[24, 46, 17, 61], [33, 46, 41, 61]]));
  at(PUSHB, () => kid([[25, 46, 31, 61], [34, 46, 33, 61]]));
  at(PATCH, () => { E(32, 32, 30, 12, 150); E(18, 30, 8, 7, 150); E(46, 34, 9, 7, 150); E(32, 32, 24, 8.5, 255); });
}

export const small26Count = count(createSmall26);
export function createSmall26({ put, rung = 'high', motion = true, dry = false, people = /** @type {import('./snowvillepeople.js').VillagerSink | null} */ (null) }) {
  const K = SMALL26; const nP = rung === 'lite' ? K.litePatches : K.patches; const N = 2 + nP; const st = { count: N, shown: { all: 0 }, pos: { x: 0, y: 0, z: 0 }, p: 0 };
  if (dry) return { count: N, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put);
  function step({ t, night = 0 }) {
    const u = motion ? t % K.every : K.calm * K.every; const tone = motion ? 1 - 0.3 * night : 1;
    const p = motion ? rollAt(u) : K.calm; const rolling = motion && u > K.start && u < K.roll; const out = motion && u > K.stand ? 1 - sm((u - K.stand) / (K.gone - K.stand)) : 1;
    const b = ballAt(p); const a = out; const r = b.w * 0.5; const sx = (K.bx - K.ax) / Math.hypot(K.bx - K.ax, K.bz - K.az);
    const bob = rolling ? Math.abs(Math.sin(t * 5)) * 0.03 : 0; const cell = rolling && Math.floor(t / K.beat) % 2 ? PUSHB : PUSHA;
    st.p = p; st.pos.x = b.x; st.pos.y = b.y + r; st.pos.z = b.z;
    P_(0, BALL, b.x, b.y + r, b.z, rcol(SNOWB, tone), 0.95 * a, b.w / 0.875);
    P_(1, cell, b.x - sx * (r + 0.55), b.y + K.size * 0.5 + bob, b.z + 0.1, rcol(COAT, tone), people?.on ? 0 : a, K.size);
    const hz = (K.bz - K.az) / Math.hypot(K.bx - K.ax, K.bz - K.az);
    people?.show('roller', { x: b.x - sx * (r + 0.42), y: b.y, z: b.z - hz * (r + 0.42), hx: sx, hz, vis: a, act: motion && u < K.roll ? 'push' : 'idle' });
    for (let j = 0; j < nP; j++) { const f = (j + 0.5) / (nP + 1); const q = ballAt(f); P_(2 + j, PATCH, q.x, q.y + 0.12, q.z, rcol(SOIL, tone), 0.85 * a * sm((p - f) / 0.06) * (p > f ? 1 : 0), (0.7 + q.w) * 1.5); }
    cnt('all', 0, N);
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
