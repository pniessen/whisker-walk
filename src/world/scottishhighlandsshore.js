// =============================================================================
// SCOTTISH HIGHLANDS: the one shore. The loch, its north neck and the winding burn are ONE smooth closed outline (a centripetal Catmull-Rom loop
// through hand-set points, cut into short straight pieces about 0.4 m long). Everything about the water comes from these same points: the drawn
// water (its shape), the damp bank and the shingle (its pieces and its distance field), and the walk's limits (dry discs fitted just inside the
// land, so the cat stops about 0.35 m short of the drawn edge). Pure numbers: no three.js, no random draw, no clock. The plan imports this file.
// =============================================================================

const freeze = Object.freeze;

/** The hand-set points, in order round the water (x, z). From the burn's mouth east along the loch's south shore, up the east shore, round the
 *  neck, west along the north shore, down the west shore, east along the south shore, then south up the burn's west bank, round its head and back
 *  north down its east bank. */
const KNOTS = freeze([
  [4.8, -6.3], [9, -6.8], [14, -7.5], [17.5, -9.5], [19, -13], [18.2, -18], [19.2, -23], [18, -28], [16.6, -30.6], // the loch's south and east shore
  [16.3, -33], [15.8, -35.4], [14, -36.3], [12.2, -35.4], [12, -33], [11.4, -31.2], // the neck, where the footbridge crosses
  [8, -31.8], [2, -32.6], [-5, -31.5], [-11, -32.2], [-17, -31], [-22, -29], // the north shore
  [-25, -25], [-25.8, -19], [-24.5, -13], [-21.5, -8.5], // the west shore
  [-16, -6.7], [-10, -6.3], [-5, -6.8], [-2.3, -6.4], // the south shore, west of the burn's mouth
  [-0.9, -4.6], [-1, -2], [0.5, 2], [-1.4, 6], [-1.1, 10], [0.9, 14], [-0.1, 16], // the burn's west bank, going south
  [0.3, 17.3], [1.2, 17.8], [2.1, 17.3], // the burn's head
  [2.5, 16], [4.2, 14], [2.3, 10], [2.2, 6], [4.3, 2], [3, -2], [3.6, -4.4], // the burn's east bank, back north to its mouth
]);

/** Centripetal Catmull-Rom round the closed loop of knots, cut into pieces no longer than `step` metres. */
function smoothLoop(/** @type {readonly (readonly number[])[]} */ k, /** @type {number} */ step) {
  const n = k.length, out = /** @type {number[][]} */ ([]);
  for (let i = 0; i < n; i++) {
    const p0 = k[(i - 1 + n) % n], p1 = k[i], p2 = k[(i + 1) % n], p3 = k[(i + 2) % n];
    const knot = (/** @type {readonly number[]} */ a, /** @type {readonly number[]} */ b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-6;
    const t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.ceil(len / step));
    for (let s = 0; s < m; s++) {
      const t = t1 + ((t2 - t1) * s) / m, q = [0, 0];
      for (let c = 0; c < 2; c++) {
        const a1 = ((t1 - t) * p0[c] + t * p1[c]) / t1, a2 = ((t2 - t) * p1[c] + (t - t1) * p2[c]) / (t2 - t1), a3 = ((t3 - t) * p2[c] + (t - t2) * p3[c]) / (t3 - t2);
        const b1 = ((t2 - t) * a1 + t * a2) / t2, b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
        q[c] = Math.round((((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1)) * 1000) / 1000;
      }
      out.push(q);
    }
  }
  return out;
}

/** The outline: the closed ring of points, about 0.4 m apart (the last joins the first). */
export const SHORE = freeze(smoothLoop(KNOTS, 0.4).map((p) => freeze(p)));
/** The outline as pieces { ax, az, bx, bz }: what the damp bank is drawn along. */
export const SHORE_PIECES = freeze(SHORE.map((p, i) => { const q = SHORE[(i + 1) % SHORE.length]; return freeze({ ax: p[0], az: p[1], bx: q[0], bz: q[1] }); }));
/** The outline's bounding box. */
export const SHORE_BOX = freeze({ minX: Math.min(...SHORE.map((p) => p[0])), maxX: Math.max(...SHORE.map((p) => p[0])), minZ: Math.min(...SHORE.map((p) => p[1])), maxZ: Math.max(...SHORE.map((p) => p[1])) });

/** The exact signed distance from (x, z) to the drawn shore: negative in the water, positive on land. */
const XS = Float64Array.from(SHORE, (p) => p[0]), ZS = Float64Array.from(SHORE, (p) => p[1]); // flat copies: the distance loop runs hot
export function shoreDistance(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity, inside = false;
  for (let i = 0, n = XS.length; i < n; i++) {
    const ax = XS[i], az = ZS[i], j = i + 1 === n ? 0 : i + 1, ex = XS[j] - ax, ez = ZS[j] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    const dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz;
    if (d < best) best = d;
    if ((az > z) !== (ZS[j] > z) && x < ax + ((z - az) * ex) / ez) inside = !inside;
  }
  return inside ? -Math.sqrt(best) : Math.sqrt(best);
}

// The distance field on a half-metre grid (built once, on first use), read back with a bilinear blend: the ground paint and the scatters ask it
// hundreds of thousands of times, and the shore is smooth enough that the blend is within a centimetre or two of the exact distance near it.
const G = freeze({ minX: -38, minZ: -40, step: 0.5, nx: 153, nz: 161 });
/** @type {Float32Array | null} */
let grid = null;
function field() {
  if (grid) return grid;
  grid = new Float32Array(G.nx * G.nz);
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) grid[j * G.nx + i] = shoreDistance(G.minX + i * G.step, G.minZ + j * G.step);
  return grid;
}
/** The signed distance to the shore from the grid (negative in the water); far outside the grid, the distance to the outline's box. */
export function shoreGap(/** @type {number} */ x, /** @type {number} */ z) {
  const fx = (x - G.minX) / G.step, fz = (z - G.minZ) / G.step;
  if (fx < 0 || fz < 0 || fx > G.nx - 1 || fz > G.nz - 1) {
    const B = SHORE_BOX;
    return Math.hypot(Math.max(B.minX - x, 0, x - B.maxX), Math.max(B.minZ - z, 0, z - B.maxZ));
  }
  const g = field(), i = Math.min(G.nx - 2, Math.floor(fx)), j = Math.min(G.nz - 2, Math.floor(fz)), u = fx - i, v = fz - j, o = j * G.nx + i;
  return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + G.nx] * (1 - u) + g[o + G.nx + 1] * u) * v;
}

/** How far the walk's discs reach into the drawn water: a hair, so the little cusps between them never leave a wet notch on the land. */
export const DISC_INSET = 0.03;

/** The dry discs that bound the walk: a ring of discs laid along the land side of the outline (each as large as the land there allows, up to
 *  3 m), then larger discs filling any dry ground still left inside the given boxes. Each box gets the discs that touch it. */
export function fitDryDiscs(/** @type {readonly { minX: number, maxX: number, minZ: number, maxZ: number }[]} */ boxes) {
  const discs = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  const n = SHORE.length, step = 0.5;
  // The ring: at every half metre along the shore, the land-side normal, and the largest disc that stays dry.
  let next = 0; // how far into the current piece the next disc falls
  for (let i = 0; i < n; i++) {
    const a = SHORE[i], b = SHORE[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = next; s < len; s += step) {
      const t = s / len, px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t;
      let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
      if (shoreDistance(px + nx * 0.2, pz + nz * 0.2) < 0) { nx = -nx; nz = -nz; }
      for (const R of [3, 2.5, 2, 1.5, 1.2, 1, 0.8, 0.6]) {
        const cx = px + nx * (R - DISC_INSET), cz = pz + nz * (R - DISC_INSET);
        if (shoreDistance(cx, cz) >= R - DISC_INSET - 0.02) { discs.push({ x: round3(cx), z: round3(cz), r: R }); break; }
      }
    }
    next = next + Math.ceil((len - next) / step) * step - len;
  }
  // The fill: dry ground inside a box that no disc yet covers (checked on a quarter-metre grid), largest first.
  const covered = (/** @type {number} */ x, /** @type {number} */ z) => discs.some((d) => (x - d.x) ** 2 + (z - d.z) ** 2 < (d.r - 0.2) ** 2);
  for (const B of boxes) {
    const open = /** @type {{ x: number, z: number, g: number }[]} */ ([]);
    for (let x = B.minX + 0.125; x < B.maxX; x += 0.25) for (let z = B.minZ + 0.125; z < B.maxZ; z += 0.25) {
      const g = shoreDistance(x, z);
      if (g > DISC_INSET + 0.02 && !covered(x, z)) open.push({ x, z, g });
    }
    open.sort((p, q) => q.g - p.g || p.x - q.x || p.z - q.z);
    for (const p of open) if (p.g + DISC_INSET >= 0.6 && !covered(p.x, p.z)) discs.push({ x: round3(p.x), z: round3(p.z), r: round3(p.g + DISC_INSET) });
  }
  const touches = (/** @type {{ x: number, z: number, r: number }} */ d, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ B) =>
    Math.hypot(Math.max(B.minX - d.x, 0, d.x - B.maxX), Math.max(B.minZ - d.z, 0, d.z - B.maxZ)) < d.r;
  return boxes.map((B) => freeze(discs.filter((d) => touches(d, B)).map((d) => freeze(d))));
}
const round3 = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;
