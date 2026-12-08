// SPIKE (branch map-boardgame-spike, not for merging): the "board-game world" look for the walkable world map.
// The map as a family board game on a table: a thick bevelled board with a printed sea and a gold-striped frame, the land as a
// raised cut-out, every place a chunky game token (a tiered round base in its colour with its landmark standing on top), the
// roads as chains of round coloured spaces, and a few toy trees. All of it poured into scene.js's one Soup (one draw call).
import { PLAZA_R } from './graph.js';
import { drawLandmark } from './landmarks.js';

const TABLE = [0.42, 0.22, 0.1], TABLE2 = [0.36, 0.18, 0.08];
const FRAME = [0.62, 0.06, 0.05], FRAME_SIDE = [0.32, 0.03, 0.03], FRAME_BEVEL = [0.8, 0.14, 0.1];
const GOLD = [0.95, 0.62, 0.05], WHITE = [0.96, 0.94, 0.88], CREAM = [0.98, 0.86, 0.55];
const SEA = [0.08, 0.42, 0.82], SEA_DEEP = [0.05, 0.3, 0.68];
const SPACE_COLS = [[0.85, 0.08, 0.06], [0.98, 0.7, 0.04], [0.12, 0.6, 0.12], [0.05, 0.3, 0.85]];
const SPACE_STEP = 3.3, SPACE_R = 1.35;
export const BOARD_TOP = -0.6; // the printed sea
const BOARD_BOTTOM = -3.4, BEVEL = 1.1, FRAME_W = 5.5;
const TOKEN_R = 3.9, TOKEN_D = 8.2; // a place's token: its base's radius, and how far it stands from the plaza's middle
export const SPACE_TOP = 0.42; // the cat stands this high on a space
const LM_SCALE = 1.25;

const shade = (c, k) => c.map((v) => Math.min(1, v * k));
/** A seeded random (mulberry32), so the trees and waves stand in the same place every time. */
function rand(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
/** Push a colour toward a bright, saturated toy colour. */
function toy(c) {
  const mx = Math.max(...c), mn = Math.min(...c), mid = (mx + mn) / 2;
  return c.map((v) => Math.min(1, Math.max(0, mid + (v - mid) * 1.9)));
}

/** A thin flat strip along a polyline of [x, z] (no round joints: cheap). */
function strip(soup, pts, w, y, col) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.hypot(bx - ax, bz - az) || 1;
    const px = (-(bz - az) / n) * (w / 2), pz = ((bx - ax) / n) * (w / 2);
    soup.quad([ax - px, y, az - pz], [ax + px, y, az + pz], [bx + px, y, bz + pz], [bx - px, y, bz - pz], col);
  }
}
/** A flat upward rectangle. */
const flatRect = (soup, x0, z0, x1, z1, y, col) => soup.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col);

/** The board's rectangle, from the land and the places on it. */
export function boardBounds(outline, stops) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of outline) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (const s of stops) { x0 = Math.min(x0, s.x - 12); x1 = Math.max(x1, s.x + 12); z0 = Math.min(z0, s.z - 14); z1 = Math.max(z1, s.z + 10); }
  const m = 4 + FRAME_W;
  return { x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m };
}

/** The table, the board's slab with its bevel and frame, the printed sea with its waves. */
export function drawBoard(soup, b, outline) {
  // the table: planks, and the board's shadow on it
  for (let x = -400, i = 0; x < 600; x += 14, i++) flatRect(soup, x, -400, x + 14, 500, BOARD_BOTTOM - 0.02, i % 2 ? TABLE : TABLE2);
  flatRect(soup, b.x0 + 1.5, b.z0 + 2, b.x1 + 3, b.z1 + 4.5, BOARD_BOTTOM, [0.16, 0.08, 0.04]);
  // the slab: straight sides, a bevel, the frame's top, a gold stripe, then the sea
  const yS = BOARD_TOP - 0.45;
  const ring = (ins) => [[b.x0 + ins, b.z0 + ins], [b.x1 - ins, b.z0 + ins], [b.x1 - ins, b.z1 - ins], [b.x0 + ins, b.z1 - ins]];
  const outer = ring(0), bev = ring(BEVEL);
  for (let i = 0; i < 4; i++) {
    const [a, c] = [outer[i], outer[(i + 1) % 4]], [ai, ci] = [bev[i], bev[(i + 1) % 4]];
    const k = i === 2 ? 1 : i === 0 ? 0.7 : 0.85;
    soup.quad([a[0], BOARD_BOTTOM, a[1]], [c[0], BOARD_BOTTOM, c[1]], [c[0], yS, c[1]], [a[0], yS, a[1]], shade(FRAME_SIDE, k * 1.3));
    soup.quad([a[0], yS, a[1]], [c[0], yS, c[1]], [ci[0], BOARD_TOP, ci[1]], [ai[0], BOARD_TOP, ai[1]], shade(FRAME_BEVEL, k + 0.1));
  }
  const band = (i0, i1, y, col) => {
    const A = ring(i0), B = ring(i1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; soup.quad([A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [B[j][0], y, B[j][1]], [B[i][0], y, B[i][1]], col); }
  };
  band(BEVEL, FRAME_W - 0.9, BOARD_TOP, FRAME);
  band(FRAME_W - 0.9, FRAME_W - 0.3, BOARD_TOP + 0.01, GOLD);
  band(FRAME_W - 0.3, FRAME_W, BOARD_TOP, FRAME);
  flatRect(soup, b.x0 + FRAME_W, b.z0 + FRAME_W, b.x1 - FRAME_W, b.z1 - FRAME_W, BOARD_TOP, SEA);
  // gold paw prints in the frame's corners
  for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]]) {
    const cx = x + Math.sign(b.x0 + b.x1 - 2 * x) * (FRAME_W / 2 + 0.3), cz = z + Math.sign(b.z0 + b.z1 - 2 * z) * (FRAME_W / 2 + 0.3);
    soup.disc(cx, BOARD_TOP + 0.03, cz + 0.4, 1.1, GOLD, 12);
    for (const [dx, dz] of [[-1.25, -0.5], [-0.45, -1.3], [0.45, -1.3], [1.25, -0.5]]) soup.disc(cx + dx, BOARD_TOP + 0.03, cz + dz, 0.42, GOLD, 8);
  }
  // the printed sea: deeper rings near the board's edge and little white waves
  const r = rand(7);
  const grown = outline.map(([x, z]) => [92 + (x - 92) * 1.08, 47 + (z - 47) * 1.1]);
  for (let n = 0, tries = 0; n < 70 && tries < 900; tries++) {
    const x = b.x0 + FRAME_W + 3 + r() * (b.x1 - b.x0 - 2 * FRAME_W - 6), z = b.z0 + FRAME_W + 3 + r() * (b.z1 - b.z0 - 2 * FRAME_W - 6);
    if (inside(grown, x, z)) continue;
    n++;
    for (const [ox, oz, w] of [[0, 0, 1], [1.9, 0.9, 0.75]]) {
      const pts = [];
      for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([x + ox + (t - 0.5) * 2.6 * w, z + oz - Math.sin(t * Math.PI) * 0.55 * w]); }
      strip(soup, pts, 0.32, BOARD_TOP + 0.02, WHITE);
    }
  }
  return SEA_DEEP;
}

/** A die lying on the table: a white cube with dark pips on the faces the camera sees. */
export function drawDie(soup, x, z, size, yaw, faces = [5, 3, 2]) {
  const y0 = BOARD_BOTTOM, c = Math.cos(yaw), sn = Math.sin(yaw), h = size / 2;
  const P = (lx, ly, lz) => [x + lx * c + lz * sn, y0 + ly, z - lx * sn + lz * c];
  soup.box(x, y0, z, size, size, size, WHITE, yaw);
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const r = size * 0.1, off = size * 0.27, ink = [0.12, 0.08, 0.06];
  // (each face: a local frame u, v on it and its outward normal n; the pip a little out from the face)
  const FACE = [[[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[0, 0, -1], [0, -1, 0], [1, 0, 0]]];
  FACE.forEach(([u, v, n], f) => {
    for (const [pu, pv] of PIPS[faces[f]]) {
      const cu = pu * off, cv = pv * off;
      const at = (a) => { const cu2 = cu + Math.cos(a) * r, cv2 = cv + Math.sin(a) * r; return P(u[0] * cu2 + v[0] * cv2 + n[0] * (h + 0.02), h + u[1] * cu2 + v[1] * cv2 + n[1] * (h + 0.02), u[2] * cu2 + v[2] * cv2 + n[2] * (h + 0.02)); };
      const ctr = P(u[0] * cu + v[0] * cv + n[0] * (h + 0.02), h + u[1] * cu + v[1] * cv + n[1] * (h + 0.02), u[2] * cu + v[2] * cv + n[2] * (h + 0.02));
      for (let i = 0; i < 8; i++) soup.tri(ctr, at((i / 8) * Math.PI * 2), at(((i + 1) / 8) * Math.PI * 2), ink);
    }
  });
}

/** The land as a raised cut-out: a cream side under the grass (scene.js draws the grass top). */
export function drawLandEdge(soup, outline, col) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], c = outline[(i + 1) % outline.length];
    soup.quad([a[0], BOARD_TOP, a[1]], [c[0], BOARD_TOP, c[1]], [c[0], 0, c[1]], [a[0], 0, a[1]], col);
  }
}

/** The direction (angle from +z, toward +x) around a stop that is farthest from its roads, leaning toward the back. */
function freeAngle(s, links) {
  const dirs = [];
  for (const l of links) {
    const ends = [[l.a, l.pts[1]], [l.b, l.pts[l.pts.length - 2]]];
    for (const [id, p] of ends) if (id === s.id && p) dirs.push(Math.atan2(p[0] - s.x, p[1] - s.z));
  }
  let best = Math.PI, score = -Infinity;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const gap = dirs.length ? Math.min(...dirs.map((d) => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))))) : Math.PI;
    const sc = Math.min(gap, 1.4) - Math.cos(a) * 0.45; // a token behind the plaza (-z) hides less of it
    if (sc > score) { score = sc; best = a; }
  }
  return best;
}

/** A round board-game space: a white-edged drum with a coloured face. */
function space(soup, x, h, z, col) {
  soup.drum(x, h - 0.1, h + SPACE_TOP - 0.06, z, SPACE_R, WHITE, shade(WHITE, 0.82), 12);
  soup.disc(x, h + SPACE_TOP - 0.04, z, SPACE_R * 0.74, col, 12);
}

/** The roads as chains of round spaces, with a thin printed line joining them. */
export function drawSpaces(soup, model) {
  const at = new Map(model.stops.map((s) => [s.id, s]));
  let n = 0;
  for (const l of model.links) {
    const line = l.pts.map((p) => [p[0], p[1], p[2] ?? 0]);
    soup.band(line, 0.55, 0.04, l.kind === 'beam' ? WHITE : CREAM);
    const cum = [0];
    for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const len = cum[cum.length - 1], A = at.get(l.a), B = at.get(l.b);
    const from = PLAZA_R + 1.2, to = len - PLAZA_R - 1.2;
    if (to <= from) continue;
    const k = Math.max(1, Math.round((to - from) / SPACE_STEP));
    for (let j = 0; j <= k; j++) {
      const d = from + ((to - from) * j) / k;
      let i = 1;
      while (i < line.length - 1 && cum[i] < d) i++;
      const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      const p = line[i - 1].map((v, q) => v + (line[i][q] - v) * t);
      if ((A && Math.hypot(p[0] - A.x, p[1] - A.z) < PLAZA_R + 0.8) || (B && Math.hypot(p[0] - B.x, p[1] - B.z) < PLAZA_R + 0.8)) continue;
      space(soup, p[0], p[2], p[1], l.kind === 'beam' ? [0.7, 0.62, 0.95] : SPACE_COLS[n++ % SPACE_COLS.length]);
    }
  }
}

/** A place's plaza (a big round space where the cat stands) and its token beside it, with its landmark on top. */
export function drawPlace(soup, s, links, col) {
  const land = toy(col(Number.parseInt(String(s.color).slice(1), 16) || 0xb9dc8f));
  // the plaza: a big space, white rim, the place's colour
  soup.drum(s.x, s.h - 0.15, s.h + SPACE_TOP - 0.02, s.z, 3.7, WHITE, shade(WHITE, 0.8), 24);
  soup.disc(s.x, s.h + SPACE_TOP, s.z, 3.0, shade(land, 1.08), 24);
  if (s.selected) soup.ring(s.x, s.h + 0.05, s.z, 3.6, 4.6, GOLD, 24);
  // a white paw printed on the space
  const pw = shade(WHITE, 1.02), py = s.h + SPACE_TOP + 0.02;
  soup.disc(s.x, py, s.z + 0.45, 1.05, pw, 12);
  for (const [dx, dz] of [[-1.2, -0.45], [-0.42, -1.25], [0.42, -1.25], [1.2, -0.45]]) soup.disc(s.x + dx, py, s.z + dz, 0.4, pw, 8);
  // the token: a tiered base in the place's colour, a white band, and the landmark standing on it
  const a = freeAngle(s, links);
  const tx = s.x + Math.sin(a) * TOKEN_D, tz = s.z + Math.cos(a) * TOKEN_D;
  soup.disc(tx + 0.6, s.h + 0.03, tz + 0.9, TOKEN_R + 0.4, [0.2, 0.3, 0.12], 20); // its shadow
  soup.drum(tx, s.h, s.h + 1.1, tz, TOKEN_R, shade(land, 1.0), shade(land, 0.62), 20);
  soup.drum(tx, s.h + 1.1, s.h + 1.45, tz, TOKEN_R - 0.3, WHITE, shade(WHITE, 0.85), 20);
  soup.drum(tx, s.h + 1.45, s.h + 1.8, tz, TOKEN_R - 0.55, shade(land, 1.12), shade(land, 0.78), 20);
  const top = s.h + 1.8;
  const from = soup.p.length;
  drawLandmark(soup, { ...s, x: tx, z: tz + 1.4, h: top - 0.2 }, col);
  for (let i = from; i < soup.p.length; i += 3) {
    soup.p[i] = tx + (soup.p[i] - tx) * LM_SCALE; soup.p[i + 1] = top + (soup.p[i + 1] - top) * LM_SCALE; soup.p[i + 2] = tz + (soup.p[i + 2] - tz) * LM_SCALE;
  }
  // where its name goes: at the token's front foot
  Object.assign(s, { lx: tx, lz: tz + TOKEN_R + 0.6, lh: s.h });
}

/** Toy trees on the empty land, away from the places and the roads. */
export function drawTrees(soup, outline, model) {
  const r = rand(21);
  const pts = model.links.flatMap((l) => l.pts);
  const busy = (x, z) => model.stops.some((s) => Math.hypot(s.x - x, s.z - z) < 15) || pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4.2)
    || model.links.some((l) => l.pts.some((p, i) => i > 0 && segDist(l.pts[i - 1], p, x, z) < 3.4));
  const shrunk = outline.map(([x, z]) => [92 + (x - 92) * 0.95, 47 + (z - 47) * 0.92]);
  const leaf = [[0.1, 0.55, 0.12], [0.2, 0.68, 0.1], [0.05, 0.45, 0.2], [0.55, 0.75, 0.05]];
  // printed flowers and tufts on the grass
  const dots = [[1, 0.95, 0.4], [1, 1, 1], [0.95, 0.45, 0.6], [0.45, 0.85, 0.25]];
  for (let n = 0, tries = 0; n < 260 && tries < 3000; tries++) {
    const x = 14 + r() * 172, z = 4 + r() * 90;
    if (!inside(shrunk, x, z) || model.stops.some((s) => Math.hypot(s.x - x, s.z - z) < 7) || model.links.some((l) => l.pts.some((p, i) => i > 0 && segDist(l.pts[i - 1], p, x, z) < 2))) continue;
    n++;
    const c = dots[n % dots.length];
    soup.disc(x, 0.05, z, 0.28 + r() * 0.15, c, 6); soup.disc(x + 0.55, 0.05, z + 0.3, 0.22, c, 6); soup.disc(x - 0.2, 0.05, z + 0.6, 0.2, c, 6);
  }
  for (let n = 0, tries = 0; n < 60 && tries < 2000; tries++) {
    const x = 14 + r() * 172, z = 4 + r() * 90;
    if (!inside(shrunk, x, z) || busy(x, z)) continue;
    n++;
    const k = 0.8 + r() * 0.5, c = leaf[Math.floor(r() * leaf.length)];
    soup.disc(x + 0.4, 0.03, z + 0.5, 1.5 * k, [0.25, 0.45, 0.12], 8);
    soup.drum(x, 0, 1.3 * k, z, 0.35 * k, [0.45, 0.22, 0.08], [0.4, 0.2, 0.07], 6);
    if (r() < 0.5) { soup.cone(x, 1 * k, z, 1.7 * k, 2.6 * k, c, 8); soup.cone(x, 2.4 * k, z, 1.25 * k, 2.2 * k, shade(c, 1.15), 8); }
    else { soup.drum(x, 1.1 * k, 2.9 * k, z, 1.55 * k, shade(c, 1.15), c, 8); soup.cone(x, 2.9 * k, z, 1.55 * k, 0.9 * k, shade(c, 1.2), 8); soup.cone(x, 1.1 * k, z, 1.55 * k, -0.6 * k, shade(c, 0.8), 8); }
  }
}
function segDist(a, b, x, z) {
  const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1;
  const t = Math.min(1, Math.max(0, ((x - a[0]) * vx + (z - a[1]) * vz) / l2));
  return Math.hypot(x - (a[0] + vx * t), z - (a[1] + vz * t));
}

/** The cat's game piece: a round base in red and gold under her paws. */
export function drawPawnBase(soup) {
  soup.drum(0, -0.05, 0.5, 0, 2.7, [0.85, 0.12, 0.08], [0.6, 0.06, 0.04], 22);
  soup.drum(0, 0.5, 0.75, 0, 2.35, GOLD, shade(GOLD, 0.75), 22);
  return 0.75;
}
