// Himalayan Trail, the trail's rock faces (the look pass): the walls under every strip and round under every landing, built as a weathered cliff, not a painted box.
// Each wall is cut into rows at fixed heights of the world (so the layers run on from one wall to the next, like real bedded rock), and each row stands out or back by its own small
// amount, with a little roughness along it, so the layers read as ledges. The colour comes in bands by height (grey-brown and dun layers, a pale band under the lip, darker at the foot), and each cell has its lit ledge foot, its shaded head and now and then a crack.
// Rock only ever leans OUT from the old flat wall, and never at its top edge or near its ends, so no edge the walk uses moves and nothing pokes over a lower strip where two meet.
// Plain geometry with vertex colours (one flat-shaded geometry per call, for hollowkit's 'rock' bucket). No random number, no clock: every bump is a hash of where it is.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const ROW = 1.15; // metres between the rows of a face
const COL = 1.8; // metres between the columns of a face, at most
const LEAN = 0.34; // the most a ledge stands out, in metres
const BANDS = [0x8c7564, 0xa08870, 0x857164, 0xab9478, 0x7d6a5d, 0x9a826c, 0xa69076]; // the layers, bottom to top, repeating: grey-browns and duns, only a little rust
const FOOT = new THREE.Color(0x5e5048), LIP = new THREE.Color(0xbcab90);

/** One cell's four corner colours (p, q at the row's foot; s, t at its head): the ledge top lit, the head in the shade of the overhang above, a wander per cell, and dark crack lines down some column edges. */
function cellColours(/** @type {THREE.Color[]} */ cs, /** @type {number} */ j, /** @type {number} */ r, /** @type {boolean} */ last, /** @type {number} */ salt) {
  const v = 0.9 + 0.2 * hash01(j + salt * 7, r, 61), foot = v * 1.12, head = v * (last ? 0.86 : 0.66);
  const crack = (/** @type {number} */ c) => (hash01(c + salt * 7, Math.floor(r / 2), 67) < 0.17 ? 0.5 : 1); // a crack runs two rows down its column edge, on both cells that share it
  const L = crack(j), R = crack(j + 1);
  return [cs[0].clone().multiplyScalar(foot * L), cs[1].clone().multiplyScalar(foot * R), cs[2].clone().multiplyScalar(head * R), cs[3].clone().multiplyScalar(head * L)];
}

/** How far the ledge at this world height stands out (0..1), the same on every wall, so the layers line up. */
function ledge(/** @type {number} */ y) {
  const r = Math.floor(y / ROW);
  return 0.25 + 0.75 * hash01(r, 7, 41);
}

/** The colour of the rock at height y (between the foot `bot` and the lip `top`), with a small wander along the wall (`u`). */
function rockColour(/** @type {number} */ y, /** @type {number} */ bot, /** @type {number} */ top, /** @type {number} */ u, /** @type {THREE.Color} */ out) {
  const b = Math.floor((y + 0.4 * Math.sin(u * 0.35)) / (ROW * 0.85));
  out.setHex(BANDS[((b % BANDS.length) + BANDS.length) % BANDS.length]);
  const n = hash01(Math.floor(u / COL), b, 43) - 0.5;
  out.offsetHSL(n * 0.012, 0, n * 0.06);
  const fromTop = top - y, fromFoot = y - bot;
  if (fromTop < 1.3) out.lerp(LIP, 0.45 * (1 - fromTop / 1.3));
  if (fromFoot < 4) out.lerp(FOOT, 0.55 * (1 - fromFoot / 4));
  return out;
}

/** The row heights of a face from `bot` up to `top`: fixed world levels, plus the top itself. */
function rows(/** @type {number} */ bot, /** @type {number} */ top) {
  const out = [bot];
  for (let y = (Math.floor(bot / ROW) + 1) * ROW; y < top - 0.35; y += ROW) out.push(y);
  out.push(top);
  return out;
}

/** Collects triangles, each turned to face away from `c` (the inside), and their colours. */
function collector() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return {
    pos, col,
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number[]} */ out, /** @type {THREE.Color[]} */ cs) {
      const n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
      const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
      const order = flip ? [0, 2, 1] : [0, 1, 2], P = [a, b, d];
      for (const i of order) { pos.push(...P[i]); col.push(cs[i].r, cs[i].g, cs[i].b); }
    },
  };
}

function finish(/** @type {{ pos: number[], col: number[] }} */ c) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((c.pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/**
 * One face from the top edge a→b (each [x, y, z], the top may slope) down to `bot`, leaning out along the flat (x, z) direction `n` (unit).
 * `side` (a long side) keeps the lean off its first and last metre; an end face (where it meets a landing or the next strip) does not lean at all.
 */
function face(/** @type {ReturnType<typeof collector>} */ C, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ bot, /** @type {number[]} */ n, /** @type {number} */ salt, side = true) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const cols = Math.max(1, Math.ceil(len / COL));
  const hi = Math.max(a[1], b[1]);
  const R = rows(bot, hi);
  const out = [n[0], 0, n[2]];
  /** @type {{ p: number[], c: THREE.Color }[][]} */ const grid = [];
  for (let j = 0; j <= cols; j++) {
    const f = j / cols, x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, top = a[1] + (b[1] - a[1]) * f, u = salt * 13 + f * len;
    const endFade = side ? Math.min(1, (f * len) / 1.2, ((1 - f) * len) / 1.2) : 0;
    /** @type {{ p: number[], c: THREE.Color }[]} */ const col = [];
    for (const ry of R) {
      const y = Math.min(ry, top), atTop = ry >= hi || y >= top - 0.05;
      const k = atTop ? 0 : Math.min(1, (top - y) / ROW); // the lean comes in over the first row under the lip
      const lean = LEAN * k * endFade * (ledge(y) * 0.8 + 0.2 * hash01(j + salt * 31, Math.floor(y / ROW), 47));
      col.push({ p: [x + n[0] * lean, y, z + n[2] * lean], c: rockColour(y, bot, top, u, new THREE.Color()) });
    }
    grid.push(col);
  }
  for (let j = 0; j < cols; j++) {
    for (let r = 0; r < R.length - 1; r++) {
      const p = grid[j][r], q = grid[j + 1][r], s = grid[j + 1][r + 1], t = grid[j][r + 1];
      if (Math.abs(t.p[1] - p.p[1]) < 1e-4 && Math.abs(s.p[1] - q.p[1]) < 1e-4) continue; // a row clipped flat under a low top
      const [cp, cq, cs, ct] = cellColours([p.c, q.c, s.c, t.c], j, r, r === R.length - 2, salt);
      C.tri(p.p, q.p, s.p, out, [cp, cq, cs]);
      C.tri(p.p, s.p, t.p, out, [cp, cs, ct]);
    }
  }
}

/**
 * The four walls under a sloping strip (the same box the old flat slab drew, top edge exact), as one geometry with vertex colours.
 * @param {{ x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, width: number }} k
 * @param {number} bot the gorge floor
 * @param {number} lift how far the drawn top stands over the ground's number
 * @param {number} salt
 */
export function rockSlab(k, bot, lift, salt) {
  const len = Math.hypot(k.x1 - k.x0, k.z1 - k.z0), ux = (k.x1 - k.x0) / len, uz = (k.z1 - k.z0) / len, nx = -uz * (k.width / 2), nz = ux * (k.width / 2);
  const e = 0.005, ax = k.x0 + ux * e, az = k.z0 + uz * e, bx = k.x1 - ux * e, bz = k.z1 - uz * e; // each block stops 5 mm short of its ends, so two blocks meeting are two pieces, not one welded wall
  const V = [[ax + nx, k.y0 + lift, az + nz], [ax - nx, k.y0 + lift, az - nz], [bx - nx, k.y1 + lift, bz - nz], [bx + nx, k.y1 + lift, bz + nz]];
  const C = collector();
  face(C, V[0], V[1], bot, [-ux, 0, -uz], salt, false); // the near end: no lean (it meets a landing or the next strip)
  face(C, V[1], V[2], bot, [uz, 0, -ux], salt + 1);
  face(C, V[2], V[3], bot, [ux, 0, uz], salt + 2, false);
  face(C, V[3], V[0], bot, [-uz, 0, ux], salt + 3);
  return finish(C);
}

/**
 * A round under a landing, from the gorge floor up to `top`, cut into the same world rows and leaning out the same way (the rim itself exact).
 * @param {{ x: number, z: number, r: number }} d
 * @param {number} bot
 * @param {number} top
 * @param {number} salt
 */
export function rockDrum(d, bot, top, salt) {
  const C = collector();
  const segs = Math.max(14, Math.min(30, Math.round((Math.PI * 2 * d.r) / 1.1)));
  const R = rows(bot, top);
  /** @type {{ p: number[], c: THREE.Color }[][]} */ const grid = [];
  for (let j = 0; j <= segs; j++) {
    const ang = ((j % segs) / segs) * Math.PI * 2, cx = Math.cos(ang), sz = Math.sin(ang), u = salt * 17 + (j % segs) * 1.1;
    /** @type {{ p: number[], c: THREE.Color }[]} */ const col = [];
    for (const y of R) {
      const k = y >= top - 0.01 ? 0 : Math.min(1, (top - y) / ROW);
      const lean = LEAN * k * (ledge(y) * 0.8 + 0.2 * hash01((j % segs) + salt * 31, Math.floor(y / ROW), 53));
      const rr = d.r + lean + (y < bot + 0.01 ? 0.25 : 0);
      col.push({ p: [d.x + cx * rr, y, d.z + sz * rr], c: rockColour(y, bot, top, u, new THREE.Color()) });
    }
    grid.push(col);
  }
  for (let j = 0; j < segs; j++) {
    const mid = ((j + 0.5) / segs) * Math.PI * 2, out = [Math.cos(mid), 0, Math.sin(mid)];
    for (let r = 0; r < R.length - 1; r++) {
      const p = grid[j][r], q = grid[j + 1][r], s = grid[j + 1][r + 1], t = grid[j][r + 1];
      const [cp, cq, cs, ct] = cellColours([p.c, q.c, s.c, t.c], j % segs, r, r === R.length - 2, salt);
      C.tri(p.p, q.p, s.p, out, [cp, cq, cs]);
      C.tri(p.p, s.p, t.p, out, [cp, cs, ct]);
    }
  }
  return finish(C);
}
