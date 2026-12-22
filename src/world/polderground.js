// =============================================================================
// TULIP POLDER, BEAUTY PASS: THE GROUND. The lawn, the tracks and the dyke were flat colour; this adds what a real polder's ground has, as ONE merged vertex-coloured mesh (one draw call,
// no shadow, no collider, no light, no clock): the farm and entry tracks get two worn wheel ruts with a pale crown between them, every track edge a ragged fringe that melts the sand into the turf,
// the lawn's own tint (polder.js) drifts lusher, yellower and bluer, grass tussocks stand along track edges, ditch and canal banks, round the tree feet and on the dyke's slope, flint and gravel lie
// at the track edges, a few mole hills push up on the open lawn, and the dyke's slope carries two sheep trods (the narrow paths that sheep wear along a dyke), the top path darker at its edges.
// What is true here: a clay-and-sand farm track with grass in its crown, mole hills, dyke trods and tussocks beside water are what Dutch polder land really has. Nothing sacred, no word, no brand.
// Pure plan (planPolderGround) and one drawing function; seeded only (mulberry32 streams, hash01), clear of tracks, water, fields, colliders, story points and job spots.
// LOW keeps about half (strips at twice the spacing, half of every list); LITE (rung 5 and below it) none. Reduced motion: nothing moves, so the still frame is the frame.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';
import * as LP from './tulippolderlifeplan.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ pos: number[], col: number[], nrm: number[] }} Buf */
const L = P.LOOK;
const PI2 = Math.PI * 2;
const UP = [0, 1, 0];
const SLOPE_K = 3.5 / 3.65; // the dyke's field-side slope (polderland.js drawDyke): 3.5 m of fall over 3.65 m, from the top path's edge (x -53.65, y 3.45) down to the foot (x -50, y -0.05)
const slopeY = (/** @type {number} */ x) => 3.45 - (x + 53.65) * SLOPE_K;
const SLOPE_N = (() => { const l = Math.hypot(SLOPE_K, 1); return [SLOPE_K / l, 1 / l, 0]; })();

/** The tier's rung: 'none' (LITE and below), 'low' (LOW, the shadow-light rung) or 'high'. */
export function groundRung(/** @type {unknown} */ tierIn) {
  const tier = /** @type {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} */ (tierIn);
  if (!tier || typeof tier !== 'object') return 'high';
  if ((tier.rung ?? 0) >= 5) return 'none';
  return tier.shadows === false || tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const _c = new THREE.Color();
/** A hex colour as the linear [r, g, b] a vertex colour wants (the same conversion the materials use). */
const rgb = (/** @type {number} */ hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const GRASS = rgb(L.grass, 0.9), PATH = rgb(L.path);

// ---- where things may stand ---------------------------------------------------------------------------------------------------------------
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */
/** @type {Rect[]} */ const ditchRects = P.WATERS.filter((w) => w.id !== 'river');
/** @type {Rect[]} */ const rects = [...ditchRects, ...P.WATERS.flatMap((w) => [...w.decks])];
const keep = /** @type {Pt[]} */ ([
  ...P.POLDER_POIS,
  ...LP.LAMBS.map((l) => l.spot), ...LP.EWES.map((l) => l.spot), ...LP.DUCK_PAIRS.map((l) => l.spot), LP.WIEK.spot, LP.STORK_NEST,
  LP.JOB_BRIDGE_UP.start, LP.JOB_BRIDGE_UP.board, LP.JOB_BRIDGE_UP.winch, LP.JOB_BRIDGE_UP.end, ...LP.JOB_SHADOW_HOP.row, ...LP.JOB_DITCH_LEAPS.line,
  { x: P.MILL.x + 2.8, z: P.MILL.z + 3.6 }, { x: P.MILL.x - 4, z: P.MILL.z + 4 }, { x: P.MILL.x + 10, z: P.MILL.z - 6 }, { x: P.NORTH_LANDING.x + 3.6, z: P.NORTH_LANDING.z + 4.5 },
  { x: P.STORK_POLE.x, z: P.STORK_POLE.z - 1.4 }, P.LOOKOUT, ...P.CRATES,
]);
const colliders = P.polderColliders();
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ pad) => x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;
/** True where a thing of radius `r` may sit: inside the bounds, off water, bridges, fields (`field` pad), tracks (`gap` metres past the edge), colliders, story points and the buildings. */
export function isClear(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ gap = 0.1, /** @type {number} */ field = 0.3) {
  const B = P.POLDER_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  if (rects.some((w) => inRect(w, x, z, r + 0.15))) return false;
  if (P.FIELDS.some((f) => inRect(f, x, z, field + r * 0.5))) return false;
  if (P.pathGap(x, z) < gap + r) return false;
  if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3)) return false;
  if (keep.some((k) => Math.hypot(x - k.x, z - k.z) < 1.8 + r)) return false;
  if (Math.hypot(x - P.MILL.x, z - P.MILL.z) < P.MILL.moundR + 1 + r) return false;
  if (inRect({ minX: P.BARN.x - P.BARN.w / 2, maxX: P.BARN.x + P.BARN.w / 2, minZ: P.BARN.z - P.BARN.d / 2, maxZ: P.BARN.z + P.BARN.d / 2 }, x, z, 1.2 + r)) return false;
  return x > P.FLOOR_X0 - 0.01;
}

// ---- the buffers --------------------------------------------------------------------------------------------------------------------------
const norm3 = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
};
/** Adds one triangle; `n` (when given) is every vertex's normal, otherwise the face's own. */
function tri(/** @type {Buf} */ g, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc, /** @type {number[] | null} */ n = null, /** @type {boolean} */ fix = true) {
  let nn = norm3(a, b, c);
  if (n && !fix) nn = n;
  else if (n) { // winding follows the wanted normal (a strip drawn right-to-left would be a back face)
    if (nn[0] * n[0] + nn[1] * n[1] + nn[2] * n[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; }
    nn = n;
  }
  g.pos.push(...a, ...b, ...c);
  g.col.push(...ca, ...cb, ...cc);
  g.nrm.push(...nn, ...nn, ...nn);
}
/** A blade or flat piece seen from both sides: the triangle and its reverse (a lit material culls backs, and a flipped back would be dark). */
function tri2(/** @type {Buf} */ g, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc) {
  tri(g, a, b, c, ca, cb, cc, UP, false);
  tri(g, a, c, b, ca, cc, cb, UP, false);
}
/** A strip between consecutive cross-sections (arrays of { p, c }; null breaks it): two triangles per cell, normals up. */
function ribbon(/** @type {Buf} */ g, /** @type {({ p: number[], c: number[] }[] | null)[]} */ secs, /** @type {number[]} */ n = UP) {
  for (let i = 0; i + 1 < secs.length; i++) {
    const a = secs[i], b = secs[i + 1];
    if (!a || !b) continue;
    for (let k = 0; k + 1 < a.length; k++) {
      tri(g, a[k].p, b[k].p, a[k + 1].p, a[k].c, b[k].c, a[k + 1].c, n);
      tri(g, a[k + 1].p, b[k].p, b[k + 1].p, a[k + 1].c, b[k].c, b[k + 1].c, n);
    }
  }
}

// ---- the pieces ---------------------------------------------------------------------------------------------------------------------------
/** The ground's own wear along track segment (ax,az)-(bx,bz) of width `w`: sections every `step` metres across `offs` (metres from the centre; colours `cols`), a ragged edge via `jit`. */
function along(/** @type {readonly number[]} */ seg, /** @type {number} */ step, /** @type {number[]} */ offs, /** @type {number[][]} */ cols, /** @type {number} */ y, /** @type {number} */ jit, /** @type {number} */ salt, /** @type {(x: number, z: number) => boolean} */ ok) {
  const [ax, az, bx, bz] = seg, len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / step)), nx = -(bz - az) / len, nz = (bx - ax) / len;
  return Array.from({ length: n + 1 }, (_, i) => {
    const px = ax + ((bx - ax) * i) / n, pz = az + ((bz - az) * i) / n;
    const f = 0.92 + 0.16 * hash01(Math.round(px * 7), Math.round(pz * 7), salt + 9);
    const pts = offs.map((o, k) => { const r = 1 + jit * (hash01(Math.round(px * 10), Math.round(pz * 10), salt + k) - 0.5) * 2; return { p: [px + nx * (offs[0] + (o - offs[0]) * r), y, pz + nz * (offs[0] + (o - offs[0]) * r)], c: cols[k].map((v) => v * f) }; });
    return pts.every((q) => ok(q.p[0], q.p[2])) ? pts : null;
  });
}
const mildWater = (/** @type {number} */ x, /** @type {number} */ z) => !rects.some((w) => inRect(w, x, z, 0.35));
const onRamp = (/** @type {number} */ x, /** @type {number} */ z) => P.DYKE.ramps.some((r) => x < -36 && x > -54 && Math.abs(z - r.z) < r.w / 2 + 1.2);
const trackOk = (/** @type {number} */ x, /** @type {number} */ z) => mildWater(x, z) && !onRamp(x, z) && Math.hypot(x - P.MILL.x, z - P.MILL.z) > P.MILL.moundR + 0.3;

/** The pure plan: every list of the ground pass at a rung ('high' or 'low'). Same answer every time. */
export function planPolderGround(/** @type {'high' | 'low'} */ rung = 'high') {
  const low = rung === 'low', k = low ? 2 : 1, half = /** @type {<T>(a: T[]) => T[]} */ ((a) => (low ? a.slice(0, Math.ceil(a.length / 2)) : a));
  const dust = mix(PATH, rgb(0xe3d6aa), 0.25), earth = rgb(0x8c7c52), rut = rgb(0x8a7a52), crown = rgb(0xb7ae7c), turfEdge = mix(GRASS, rgb(0x6e8f4c), 0.5);
  /** @type {Buf} */ const g = { pos: [], col: [], nrm: [] };
  /** @type {{ x: number, z: number, y: number }[]} */ const tufts = [];
  /** @type {{ x: number, z: number, y: number, r: number }[]} */ const stones = [];
  const kinds = { ruts: 0, fringe: 0 };

  // 1. the track edges: a fringe from the track's own edge out into the turf (sand to earth to turf, ragged)
  for (const gi of [0, 1, 2]) {
    const pg = P.PATHS[gi];
    pg.segs.forEach((seg, si) => {
      for (const s of [1, -1]) {
        const h = pg.w / 2, o = [s * (h - 0.28), s * (h + 0.0), s * (h + 0.2)];
        const secs = along(seg, 4 * k, o, [dust, earth, turfEdge], 0.032, 0.5, 10 + gi * 7 + si + (s > 0 ? 0 : 50), (x, z) => trackOk(x, z) && P.pathGap(x, z) > -0.32 && (gi !== 1 || z < 43));
        const before = g.pos.length;
        ribbon(g, secs);
        kinds.fringe += (g.pos.length - before) / 9;
      }
    });
  }
  // 2. the wheel ruts and the crown between them: along the long straight of the farm track and the whole entry track
  for (const [gi, si] of [[0, 4], [1, 0]]) {
    const seg = P.PATHS[gi].segs[si];
    for (const s of [1, -1]) {
      const secs = along(seg, 4 * k, [s * 0.42, s * 0.6, s * 0.8], [crown, rut, crown], 0.036, 0.16, 90 + gi * 9 + (s > 0 ? 0 : 30), (x, z) => trackOk(x, z) && Math.abs(x - 50) + Math.abs(z + 15) > 3 && (gi !== 1 || z < 44.5));
      const before = g.pos.length;
      ribbon(g, secs);
      kinds.ruts += (g.pos.length - before) / 9;
    }
    const mid = along(seg, 4 * k, [-0.3, 0, 0.3], [crown, mix(crown, rgb(0xd6cc9a), 0.8), crown], 0.034, 0.1, 130 + gi, (x, z) => trackOk(x, z) && Math.abs(x - 50) + Math.abs(z + 15) > 3 && (gi !== 1 || z < 44.5));
    ribbon(g, mid);
  }
  // 3. the dyke's top path: its edges worn dark where the grass leans in
  for (const s of [1, -1]) {
    const ys = P.DYKE.topY + 0.026, hw = P.DYKE.topPathW / 2 - 0.1;
    const secs = along([P.DYKE.topX, -47, P.DYKE.topX, 47], 4 * k, [s * (hw - 0.4), s * (hw - 0.1), s * hw], [crown, rut, mix(rut, turfEdge, 0.6)], ys, 0.2, 170 + (s > 0 ? 0 : 20), () => true);
    ribbon(g, secs);
  }
  // 4. the dyke's slope: two sheep trods, one above the other, wandering a little and broken at the ramps (they follow the slope's surface)
  for (const [x0, wob] of [[-52.9, 0.12], [-51.7, 0.14]]) {
    const secs = Array.from({ length: Math.floor(92 / (4 * k)) + 1 }, (_, i) => {
      const z = -46 + i * 4 * k, x = x0 + wob * Math.sin(z * 0.21 + x0), w = 0.2 + 0.14 * hash01(i, Math.round(x0 * 10), 171);
      if (P.DYKE.ramps.some((r) => Math.abs(z - r.z) < r.w / 2 + 2.2) || hash01(i, Math.round(x0 * 10), 172) < 0.14) return null;
      return [{ p: [x - w, slopeY(x - w) + 0.03, z], c: mix(rgb(L.dyke), rgb(0xb9ae80), 0.3) }, { p: [x, slopeY(x) + 0.03, z], c: rgb(0xb9ae80) }, { p: [x + w, slopeY(x + w) + 0.03, z], c: mix(rgb(L.dyke), rgb(0xb9ae80), 0.3) }];
    });
    ribbon(g, secs, SLOPE_N);
  }
  for (let z = -46, i = 0; z < 46; z += 3.6 * k, i++) { // mown bands: a darker and a lighter stripe in turn, down the slope (the dyke's grass is cut and grazed), broken at the ramps
    if (i % 2 || P.DYKE.ramps.some((r) => Math.abs(z + 1.4 - r.z) < r.w / 2 + 2)) continue;
    const dark = mix(rgb(L.dyke), rgb(0x6f8a4a), 0.4), w = 1.6 * k, xs = [-53.4, -52.1, -50.5];
    const secs = xs.map((x) => [0, 0.5, 1].map((u) => ({ p: [x, slopeY(x) + 0.025, z + u * w], c: u === 0.5 ? dark : mix(dark, rgb(L.dyke), 0.8) })));
    for (let a = 0; a + 1 < secs.length; a++) ribbon(g, [secs[a], secs[a + 1]], SLOPE_N);
  }
  const strips = g.pos.length / 9;

  // 6. mole hills on the open lawn (dark fresh earth, a lighter crumbled top)
  const rh = mulberry32(0x5e7);
  /** @type {Pt[]} */ const hills = [];
  for (let tries = 0; hills.length < 6 && tries < 400; tries++) {
    const x = P.FLOOR_X0 + 4 + rh() * 100, z = P.POLDER_BOUNDS.minZ + 3 + rh() * 94;
    if (isClear(x, z, 0.5, 2.5, 1.5) && !hills.some((o) => Math.hypot(o.x - x, o.z - z) < 12)) hills.push({ x, z });
  }
  for (const h of half(hills)) {
    const r = 0.26 + 0.08 * hash01(Math.round(h.x), Math.round(h.z), 210), top = r * 0.55, ring1 = [], ring2 = [];
    for (let j = 0; j < 5; j++) { const a = (j / 5) * PI2 + hash01(Math.round(h.z), j, 211); ring1.push([h.x + Math.cos(a) * r, 0.01, h.z + Math.sin(a) * r]); ring2.push([h.x + Math.cos(a) * r * 0.42, top * 0.8, h.z + Math.sin(a) * r * 0.42]); }
    const dark = rgb(0x4e3c2b), light = rgb(0x7a634a);
    for (let j = 0; j < 5; j++) {
      const j2 = (j + 1) % 5;
      tri(g, ring1[j], ring1[j2], ring2[j], dark, dark, light);
      tri(g, ring2[j], ring1[j2], ring2[j2], light, dark, light);
      tri(g, ring2[j], ring2[j2], [h.x, top, h.z], light, light, mix(light, rgb(0x9a8264), 0.5));
    }
  }

  // 7. grass tussocks: along track edges, ditch and canal banks, round tree feet and on the dyke slope
  const rt = mulberry32(0x7f5);
  /** @type {{ x: number, z: number, y: number, s: number, c: number[] }[]} */ const tuftList = [];
  const addTuft = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ s) => tuftList.push({ x, z, y, s, c: rgb([0x4f7f38, 0x5d8c3f, 0x6f9a48, 0x86a24f][Math.floor(rt() * 4)]) });
  const trackSegs = [0, 1, 2, 5].flatMap((gi) => P.PATHS[gi].segs.map((s) => ({ s, w: P.PATHS[gi].w })));
  for (let i = 0, tries = 0; i < 56 && tries < 600; tries++) {
    const { s, w } = trackSegs[Math.floor(rt() * trackSegs.length)], t = rt(), side = rt() < 0.5 ? 1 : -1, len = Math.hypot(s[2] - s[0], s[3] - s[1]);
    const off = side * (w / 2 + 0.45 + rt() * 0.7), x = s[0] + (s[2] - s[0]) * t - ((s[3] - s[1]) / len) * off, z = s[1] + (s[3] - s[1]) * t + ((s[2] - s[0]) / len) * off;
    if (isClear(x, z, 0.2, 0.3, 0.2)) { addTuft(x, z, 0, 0.8 + rt() * 0.6); i++; }
  }
  for (let i = 0, tries = 0; i < 14 && tries < 500; tries++) {
    const w = ditchRects[Math.floor(rt() * ditchRects.length)], side = Math.floor(rt() * 4), u = rt(), off = 0.45 + rt() * 0.55;
    const x = side < 2 ? w.minX + u * (w.maxX - w.minX) : (side === 2 ? w.minX - off : w.maxX + off), z = side < 2 ? (side === 0 ? w.minZ - off : w.maxZ + off) : w.minZ + u * (w.maxZ - w.minZ);
    if (isClear(x, z, 0.2, 0.3, -0.1)) { addTuft(x, z, 0.0, 0.9 + rt() * 0.6); i++; }
  }
  const trunks = colliders.filter((c) => c.r > 0.3 && c.r < 1.2 && Math.abs(c.x - P.BARN.x) > 11);
  for (let i = 0, tries = 0; i < 10 && tries < 300 && trunks.length; tries++) {
    const c = trunks[Math.floor(rt() * trunks.length)], a = rt() * PI2, d = c.r + 0.35 + rt() * 0.5, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    if (trunkClear(x, z)) { addTuft(x, z, 0, 1 + rt() * 0.7); i++; }
  }
  for (let i = 0, tries = 0; i < 40 && tries < 600; tries++) { // the lawn beside the tracks, where the walk looks
    const { s, w } = trackSegs[Math.floor(rt() * trackSegs.length)], t = rt(), side = rt() < 0.5 ? 1 : -1, len = Math.hypot(s[2] - s[0], s[3] - s[1]);
    const off = side * (w / 2 + 1.6 + rt() * 9), x = s[0] + (s[2] - s[0]) * t - ((s[3] - s[1]) / len) * off, z = s[1] + (s[3] - s[1]) * t + ((s[2] - s[0]) / len) * off;
    if (isClear(x, z, 0.3, 0.6, 0.5)) { addTuft(x, z, 0, 1.1 + rt() * 0.9); i++; }
  }
  for (let i = 0, tries = 0; i < 12 && tries < 200; tries++) {
    const x = -53.2 + rt() * 2.6, z = -46 + rt() * 92;
    if (P.DYKE.ramps.some((r) => Math.abs(z - r.z) < r.w / 2 + 1.5)) continue;
    addTuft(x, z, slopeY(x), 1 + rt() * 0.8); i++;
  }
  for (const t of half(tuftList)) {
    const n = 3;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * PI2 + hash01(Math.round(t.x * 7), Math.round(t.z * 7), 220 + j) * 1.2, lean = 0.12 + 0.2 * hash01(j, Math.round(t.z * 7), 221), h = (0.32 + 0.3 * hash01(Math.round(t.x * 5), j, 222)) * t.s, hw = 0.06 * t.s;
      const bx = t.x + Math.cos(a) * 0.05, bz = t.z + Math.sin(a) * 0.05, tx = bx + Math.cos(a) * lean * t.s, tz = bz + Math.sin(a) * lean * t.s, px = -Math.sin(a) * hw, pz = Math.cos(a) * hw;
      const base = mix(t.c, rgb(0x3f5f2e), 0.45), tip = mix(t.c, rgb(hash01(Math.round(t.x), Math.round(t.z), 223) < 0.3 ? 0xd8c880 : 0xb4cc78), 0.4);
      tri2(g, [bx - px, t.y, bz - pz], [bx + px, t.y, bz + pz], [tx, t.y + h, tz], base, base, tip);
    }
    tufts.push({ x: t.x, z: t.z, y: t.y });
  }

  // 8. flint and gravel at the track edges (low faceted lumps, half sunk in the earth)
  const rs = mulberry32(0x3b9);
  /** @type {{ x: number, z: number, y: number, r: number, c: number[] }[]} */ const stoneList = [];
  const hues = [0x8c8a80, 0xa39d8a, 0x6e6c66, 0xb7ae94, 0x7d7566];
  for (let i = 0, tries = 0; i < 40 && tries < 600; tries++) {
    const { s, w } = trackSegs[Math.floor(rs() * trackSegs.length)], t = rs(), side = rs() < 0.5 ? 1 : -1, len = Math.hypot(s[2] - s[0], s[3] - s[1]);
    const off = side * (w / 2 + 0.12 + rs() * 0.5), x = s[0] + (s[2] - s[0]) * t - ((s[3] - s[1]) / len) * off, z = s[1] + (s[3] - s[1]) * t + ((s[2] - s[0]) / len) * off;
    if (!isClear(x, z, 0.1, 0.1, 0.2)) continue;
    stoneList.push({ x, z, y: 0, r: 0.07 + rs() * 0.08, c: rgb(hues[i % hues.length]) }); i++;
  }
  for (const st of half(stoneList)) {
    const rx = st.r * (1 + 0.5 * hash01(Math.round(st.x * 9), Math.round(st.z * 9), 230)), ry = st.r * 0.62, rz = st.r * (0.8 + 0.4 * hash01(Math.round(st.z * 9), Math.round(st.x * 9), 231));
    const j = (/** @type {number} */ n) => 0.8 + 0.4 * hash01(Math.round(st.x * 13), Math.round(st.z * 13), 240 + n);
    const px = [st.x + rx * j(0), st.y + ry * 0.2, st.z], nx = [st.x - rx * j(1), st.y + ry * 0.2, st.z], py = [st.x + rx * 0.1, st.y + ry * j(2), st.z - rz * 0.1], pz = [st.x, st.y + ry * 0.2, st.z + rz * j(3)], mz = [st.x, st.y + ry * 0.2, st.z - rz * j(4)], bot = [st.x, st.y - ry * 0.4, st.z];
    const lit = (/** @type {number} */ k2) => mix(st.c, rgb(0xe9e4d0), k2);
    tri(g, px, py, pz, st.c, lit(0.3), st.c); tri(g, pz, py, nx, st.c, lit(0.3), st.c); tri(g, nx, py, mz, st.c, lit(0.3), st.c); tri(g, mz, py, px, st.c, lit(0.3), st.c);
    tri(g, px, pz, bot, st.c, st.c, mix(st.c, rgb(0x3a3224), 0.5)); tri(g, pz, nx, bot, st.c, st.c, mix(st.c, rgb(0x3a3224), 0.5)); tri(g, nx, mz, bot, st.c, st.c, mix(st.c, rgb(0x3a3224), 0.5)); tri(g, mz, px, bot, st.c, st.c, mix(st.c, rgb(0x3a3224), 0.5));
    stones.push({ x: st.x, z: st.z, y: st.y, r: st.r });
  }
  return { buf: g, rung, tris: g.pos.length / 9, tufts, stones, hills: half(hills), parts: { strips, ...kinds } };
}
/** A tree foot's tuft may sit closer to the trunk than isClear allows (its collider is the trunk): clear of everything else. */
function trunkClear(/** @type {number} */ x, /** @type {number} */ z) {
  return !rects.some((w) => inRect(w, x, z, 0.3)) && !P.FIELDS.some((f) => inRect(f, x, z, 0.2)) && P.pathGap(x, z) > 0.3 && x > P.FLOOR_X0 && !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.1);
}

/** The one mesh (or null on LITE): draw call 1, no shadow cast. */
export function drawPolderGround(/** @type {unknown} */ tier) {
  const rung = groundRung(tier);
  if (rung === 'none') return null;
  const { buf } = planPolderGround(rung);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nrm, 3));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.96 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'polder:ground';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noMerge = true;
  return mesh;
}
