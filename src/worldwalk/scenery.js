// The walkable world map's scenery between the places: woods and lone trees, fields, rocks, ponds, cottages and fences by the
// roads, the river and its bridges, and each place's own character spilling out round its plaza (firs by the Pines, palms on the
// Seaside's sand, crops by the Farm, cottages by the town ...). Placed from a seeded grid, so it is the same picture every time;
// never on a road, the river or a plaza, never in front of a place's landmark (the camera looks from the south), and never so
// near a road that it could hide the cat or a gate. Each thing that stands up gets a baked contact shadow: a darker patch of the
// land's own colour under it, on the side away from the sun (the light has no shadow map: too dear for the iPad 7).
// placeScenery is pure (no THREE): a list the tests can check; drawScenery pours it into scene.js's Soup.
import { groundH, slopeAt, landColor, noise, hash, lineDist, RIVER, SEA_Y, LAKE_Y } from './terrain.js';
import { dryLand, POND, CAMP_R } from './geography.js';
import { drawLake, drawCamp } from './water.js';
import { drape } from './graph.js';
import { landmarkKit } from './landmarkkit.js';
import { shade as dim } from './soup.js';

export const ROAD_CLEAR = 3.2; // from a road's middle to anything that stands up: farther than a 4-unit tree can hide her
export const PLAZA_CLEAR = 7.5; // from a place's middle: past its plaza and its landmark
const VIEW_CLEAR = 11; // and this far south of it (the side the camera looks from), across its width: a 4-unit tree hides ground
// up to 3 units behind it at the camera's 55 degrees, so nothing tall stands where it could hide the plaza
const RIVER_HALF = 1.6;
const GRID = 2.6;
/** The sun's way along the ground (scene.js SUN_AT, from the west and the south): shadows fall east and north. */
const SHADOW = [0.55, -0.36];

// What grows near each place: [kind, chance per grid spot]. 'country' is everywhere else.
/** @type {Record<string, [string, number][]>} */
const THEME = {
  pines: [['fir', 0.72]], snowville: [['snowfir', 0.5]], woods: [['tree', 0.62]], river: [['reeds', 0.32], ['tree', 0.2]],
  park: [['tree', 0.28], ['flowers', 0.18]], moor: [['heather', 0.36], ['rock', 0.1]], gorge: [['rock', 0.22], ['fir', 0.16]],
  jungle: [['palm', 0.4], ['bush', 0.3]], seaside: [['palm', 0.2]], lighthouse: [['rock', 0.2]], docks: [['crates', 0.08], ['rock', 0.08]],
  farm: [['hay', 0.12], ['tree', 0.08]], fair: [['tent', 0.1], ['tree', 0.12]], greenhouse: [['flowers', 0.26], ['bush', 0.12]],
  treehouse: [['bigtree', 0.45]], savanna: [['tree', 0.1], ['rock', 0.14]], hollow: [['tree', 0.3], ['hay', 0.1]], bonebrook: [['rock', 0.18], ['bush', 0.1]], crystal: [['crystal', 0.28], ['rock', 0.08]], neighborhood: [['tree', 0.16], ['bush', 0.1]],
  roofs: [['tree', 0.1]], market: [['tree', 0.12]], house: [['tree', 0.2], ['bush', 0.1]], family: [['tree', 0.2], ['flowers', 0.12]],
};
const OPEN = new Set(['seaside', 'moor', 'docks', 'market']); // (open places: their own things only)
/** @type {Record<string, string>} */
const WOODS = { snowville: 'snowfir', pines: 'fir', jungle: 'palm', gorge: 'fir', farm: 'tree' };
/** @type {Record<string, number>} */
const R = { fir: 1.2, snowfir: 1.2, tree: 1.3, bigtree: 2, palm: 1, reeds: 0.6, flowers: 0.6, heather: 0.7, bush: 0.7, rock: 0.8, hay: 0.6, tent: 1.2, crystal: 0.6, crates: 0.6, cottage: 2, pond: 2.5, field: 3.6, fence: 0.3 };
const TALL = new Set(['fir', 'snowfir', 'tree', 'bigtree', 'palm', 'tent', 'cottage', 'crystal']);

/** @typedef {{ kind: string, x: number, z: number, r: number, s: number, yaw: number, v: number, len?: number }} Thing */
/** @typedef {{ kind: string, pts: number[][] }} Link */
/** @typedef {{ id: string, x: number, z: number, afar?: boolean }} Stop */
/** @typedef {(x: number, z: number, r: number, low?: boolean) => boolean} Clear */
/** @typedef {(x: number, z: number, r: number) => boolean} Free */
/** @typedef {(t: Thing) => void} Put */
/** @typedef {(x: number, z: number) => Stop | null} Near */
/** @typedef {import('./soup.js').Soup} Soup */

/** The ground a thing covers, as points with a radius round each: a field's corners and middle, a fence's ends and middle, else its middle. */
export function footprint(/** @type {Thing} */ t) {
  if (t.kind === 'field') return [[-3, -2], [3, -2], [3, 2], [-3, 2], [0, 0]].map(([u, w]) => [t.x + t.s * (u * Math.cos(t.yaw) + w * Math.sin(t.yaw)), t.z + t.s * (-u * Math.sin(t.yaw) + w * Math.cos(t.yaw)), 0.6]);
  if (t.kind === 'fence') { const h = (t.len ?? 4) / 2; return [-h, 0, h].map((u) => [t.x + Math.sin(t.yaw) * u, t.z + Math.cos(t.yaw) * u, 0.2]); }
  return [[t.x, t.z, t.r]];
}

/**
 * Where everything stands for this model: { kind, x, z, r (its footprint), s (its size), yaw, v (a seeded variety number) }[].
 * @param {{ stops: { id: string, x: number, z: number, afar?: boolean }[], links: { kind: string, pts: number[][] }[], camps?: { x: number, z: number }[] }} model
 */
export function placeScenery(model) {
  const stops = model.stops.filter((s) => !s.afar);
  const ways = [...model.links.map((l) => ({ pts: l.pts, half: l.kind === 'pier' ? 1.1 : 1.2 })), { pts: RIVER, half: RIVER_HALF }].map((w) => {
    const xs = w.pts.map((p) => p[0]), zs = w.pts.map((p) => p[1]);
    return { ...w, box: [Math.min(...xs) - 8, Math.max(...xs) + 8, Math.min(...zs) - 8, Math.max(...zs) + 8] }; // (a quick no for a far road)
  });
  /** @type {Clear} */
  const clear = (x, z, r, low = false) => { // (a low thing, a fence or a field, cannot hide her: it may come nearer a road)
    for (const s of stops) {
      const dx = x - s.x, dz = z - s.z;
      if (Math.hypot(dx, dz) < PLAZA_CLEAR + r || (dz > 0 && dz < VIEW_CLEAR + r && Math.abs(dx) < 7 + r)) return false;
    }
    return dryLand(x, z, r) && ways.every((w) => x < w.box[0] || x > w.box[1] || z < w.box[2] || z > w.box[3] || lineDist(w.pts, x, z) > (low ? w.half + 0.8 : Math.max(ROAD_CLEAR, w.half + 0.4)) + r);
  };
  /** @type {Near} */
  const near = (x, z) => { let best = /** @type {Stop | null} */ (null), bd = 26; for (const s of stops) { const d = Math.hypot(x - s.x, z - s.z); if (d < bd) { bd = d; best = s; } } return best; };
  /** @type {Thing[]} */
  const out = [];
  /** @type {number[][]} */
  const taken = (model.camps ?? []).map((c) => [c.x, c.z, CAMP_R + 0.4]); // (the camps stand first: nothing grows on one)
  /** @type {Free} */
  const free = (x, z, r) => taken.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > r + tr);
  const put = (/** @type {Thing} */ t) => { out.push(t); taken.push([t.x, t.z, t.r]); };
  roadside(model.links, clear, free, put);
  fieldsAndPonds(clear, free, put, near, stops.find((s) => s.id === 'farm'));
  for (let j = 0; j < 40; j++) for (let i = 0; i < 74; i++) {
    const x = 4 + (i + hash(i, j, 21)) * GRID, z = -2 + (j + hash(i, j, 22)) * GRID;
    const h = groundH(x, z);
    if (h < SEA_Y + 0.5) continue;
    const at = near(x, z);
    const roll = hash(i, j, 23);
    let kind = /** @type {string | null} */ (null);
    for (const [k, p] of THEME[at?.id ?? ''] ?? []) if (roll < p) { kind = k; break; }
    if (!kind && !OPEN.has(at?.id ?? '')) { // the open country: woods where the forest noise is high, else a lone tree, rock or bush
      const f = noise(x / 15, z / 15, 11), roll2 = hash(i, j, 27), wood = WOODS[at?.id ?? ''] ?? (h > 3.4 ? 'fir' : 'tree');
      if (f > 0.52 && roll2 < 0.8) kind = wood;
      else if (roll2 < 0.1) kind = h > 3 ? 'rock' : wood;
      else if (roll2 < 0.16) kind = 'bush';
    }
    if (!kind) continue;
    if (kind === 'palm' && h > 2.2 && at?.id === 'seaside') continue; // the Seaside's palms stand on the sand
    const r = R[kind];
    if (slopeAt(x, z).slope > (kind === 'rock' ? 1.6 : 0.8) || !clear(x, z, r) || !free(x, z, r)) continue;
    put({ kind, x, z, r, s: 0.8 + hash(i, j, 24) * 0.45, yaw: hash(i, j, 25) * 6.28, v: hash(i, j, 26) });
  }
  return out;
}

/** Cottages along the roads, each with a garden fence on the road side. @param {Link[]} links @param {Clear} clear @param {Free} free @param {Put} put */
function roadside(links, clear, free, put) {
  links.forEach((l, li) => {
    if (l.kind !== 'road') return;
    for (let k = 6; k < l.pts.length - 6; k += 7) {
      if (hash(li, k, 31) > 0.5) continue;
      const [ax, az] = l.pts[k - 1], [bx, bz] = l.pts[k + 1];
      const n = Math.hypot(bx - ax, bz - az) || 1, side = hash(li, k, 32) < 0.5 ? 1 : -1;
      const px = (-(bz - az) / n) * side, pz = ((bx - ax) / n) * side;
      const x = l.pts[k][0] + px * 5.8, z = l.pts[k][1] + pz * 5.8;
      if (groundH(x, z) < 0.2 || slopeAt(x, z).slope > 0.55 || !clear(x, z, R.cottage) || !free(x, z, R.cottage)) continue;
      const yaw = Math.atan2(px, pz); // its front faces the road
      put({ kind: 'cottage', x, z, r: R.cottage, s: 0.9 + hash(li, k, 33) * 0.3, yaw, v: hash(li, k, 34) });
      const fx = l.pts[k][0] + px * 3.1, fz = l.pts[k][1] + pz * 3.1, fy = Math.atan2(bx - ax, bz - az);
      const ends = [-2.2, 2.2].map((u) => [fx + Math.sin(fy) * u, fz + Math.cos(fy) * u]);
      const f = { kind: 'fence', x: fx, z: fz, r: R.fence, s: 1, yaw: fy, v: 0, len: 4.4 };
      if (hash(li, k, 35) < 0.7 && footprint(f).every(([ex, ez, er]) => clear(ex, ez, er, true))) put(f);
    }
  });
}

/** Crop fields (by the Farm, and here and there in the low country) and ponds. @param {Clear} clear @param {Free} free @param {Put} put @param {Near} near @param {Stop | undefined} farmAt */
function fieldsAndPonds(clear, free, put, near, farmAt) {
  for (let j = 0; j < 16; j++) for (let i = 0; i < 30; i++) {
    const x = 8 + (i + 0.2 + hash(i, j, 41) * 0.6) * 6.2, z = 4 + (j + 0.2 + hash(i, j, 42) * 0.6) * 6.2;
    const h = groundH(x, z), at = near(x, z), roll = hash(i, j, 43);
    const farm = !!farmAt && Math.hypot(x - farmAt.x, z - farmAt.z) < 24; // (the Farm's fields reach out among its neighbours)
    const wantField = farm ? roll < 0.9 : !OPEN.has(at?.id ?? '') && !WOODS[at?.id ?? ''] && h < 3.6 && noise(x / 15, z / 15, 11) < 0.5 && roll < 0.16;
    const wantPond = !farm && ((at && ['river', 'park', 'woods', 'pines', 'greenhouse'].includes(at.id)) ? roll > 0.7 : roll > 0.95);
    if (wantField) {
      const yaw = Math.round(hash(i, j, 44) * 3) * 0.4 - 0.4;
      const fs = 0.65 + hash(i, j, 49) * 0.35; // (its size: 4 by 2.6 to 6 by 4)
      const corners = [[-3, -2], [3, -2], [3, 2], [-3, 2], [0, 0]].map(([u, w]) => [x + fs * (u * Math.cos(yaw) + w * Math.sin(yaw)), z + fs * (-u * Math.sin(yaw) + w * Math.cos(yaw))]);
      if (h < 0.3 || corners.some(([cx, cz]) => !clear(cx, cz, 0.6, true) || slopeAt(cx, cz).slope > 0.45) || !free(x, z, R.field * fs)) continue;
      put({ kind: 'field', x, z, r: R.field * fs, s: fs, yaw, v: hash(i, j, 45) });
      const fx = x + 2.4 * fs * Math.sin(yaw), fz = z + 2.4 * fs * Math.cos(yaw), fy = yaw + Math.PI / 2;
      const f = { kind: 'fence', x: fx, z: fz, r: R.fence, s: 1, yaw: fy, v: 0, len: 6 * fs };
      if (hash(i, j, 46) < 0.5 && footprint(f).every(([ex, ez, er]) => clear(ex, ez, er, true))) put(f);
    } else if (wantPond) {
      const r = 1.8 + hash(i, j, 47) * 1.2;
      if (h < 0.3 || slopeAt(x, z).slope > 0.3 || !clear(x, z, r) || !free(x, z, r + 0.5)) continue;
      put({ kind: 'pond', x, z, r, s: r, yaw: 0, v: hash(i, j, 48) });
    }
  }
}

/** @type {(hex: number) => number[]} */
const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const LEAF = [0x4e9a46, 0x5eae52, 0x6cba5a, 0x4a8f4e].map(rgb), FIR = [0x3f7a58, 0x356b4e, 0x4a8664].map(rgb);
const CROPS = [[0xe3c25a, 0xd4ae48], [0x8cc265, 0x79b055], [0xa8794e, 0x956a43], [0xc8d86a, 0xb5c85c]].map((p) => p.map(rgb));
const WALLS = [0xf3e3c3, 0xe9c9a0, 0xdfe6ee, 0xf1d7a6, 0xcfe0c8], ROOFS = [0xb5533c, 0x8a4a3a, 0x4a6a8a, 0x6b4a3a];
const WATER = rgb(0x6cc3e8);
/** @type {(x: number, z: number) => number[]} */
const normalAt = (x, z) => slopeAt(x, z).n;

/** A patch on the land, its corners at the land's own height (lift above it), as a fan round (x, z): `mid` colour in the middle, `rim` at the edge. @param {Soup} soup @param {number} x @param {number} z @param {number} r @param {number} segs @param {number} lift @param {number[]} mid @param {number[]} rim */
function patch(soup, x, z, r, segs, lift, mid, rim, sx = 1) {
  const n = slopeAt(x, z).n, c = [x, groundH(x, z) + lift, z];
  /** @type {(a: number) => number[]} */
  const P = (a) => { const px = x + Math.sin(a) * r * sx, pz = z + Math.cos(a) * r; return [px, groundH(px, pz) + lift, pz]; };
  /** @type {(v: number[], col: number[]) => void} */
  const put = (v, col) => { soup.p.push(v[0], v[1], v[2]); soup.c.push(col[0], col[1], col[2]); soup.n.push(n[0], n[1], n[2]); };
  for (let i = 0; i < segs; i++) { put(c, mid); put(P((i / segs) * Math.PI * 2), rim); put(P(((i + 1) / segs) * Math.PI * 2), rim); }
}

/** A baked contact shadow under a thing of footprint r: the land's colour, darker in the middle, a little off toward the shade. @param {Soup} soup @param {number} x @param {number} z @param {number} r */
export function shadow(soup, x, z, r, tall = 1) {
  const cx = x + SHADOW[0] * r * 0.35 * tall, cz = z + SHADOW[1] * r * 0.35 * tall, g = landColor(cx, cz);
  patch(soup, cx, cz, r * 1.2, 7, 0.1, dim(g, 0.6), dim(g, 0.86));
}

/** Pours the scenery into the soup (`glow`: its cottages' windows apart). @param {Soup} soup @param {Thing[]} things @param {Soup | null} [glow] */
export function drawScenery(soup, things, glow = null) {
  const k = landmarkKit(soup, { id: '', x: 0, z: 0, h: 0 }, rgb, (_n, _p, draw) => draw(soup), glow); // (the landmarks' own trees and cottages)
  for (const t of things) {
    const y = groundH(t.x, t.z) - 0.08, s = t.s, x = t.x, z = t.z;
    if (TALL.has(t.kind) || t.kind === 'rock') shadow(soup, x, z, t.r * s, TALL.has(t.kind) ? 1 : 0.4);
    switch (t.kind) {
      case 'fir': case 'snowfir': k.fir(x, z, s * 0.8, FIR[Math.floor(t.v * 3)], t.kind === 'snowfir' ? 0xf4f8fb : 0, y); break;
      case 'tree': case 'bigtree': k.tree(x, z, s * (t.kind === 'bigtree' ? 1.5 : 0.95), LEAF[Math.floor(t.v * 4)], y); break;
      case 'palm': k.palm(x, z, (t.v - 0.5) * 1.4, s * 0.78, y); break;
      case 'reeds': for (let i = 0; i < 3; i++) soup.cone(x + Math.sin(i * 2.1 + t.yaw) * 0.4, y, z + Math.cos(i * 2.1 + t.yaw) * 0.4, 0.12, 1.2 + i * 0.25, rgb(i === 2 ? 0x8a6a3a : 0x7fae5a), 3); break;
      case 'flowers': case 'heather': case 'bush': {
        const c = t.kind === 'heather' ? rgb(0xa86ab8) : t.kind === 'flowers' ? rgb([0xf08aa8, 0xf2d24a, 0xffffff, 0xe5484d][Math.floor(t.v * 4)]) : LEAF[1];
        soup.ball(x, y + 0.15, z, 0.55 * s, t.kind === 'flowers' ? LEAF[2] : c, 3, 5, true, 0.8);
        if (t.kind === 'flowers') for (let i = 0; i < 3; i++) soup.box(x + Math.sin(i * 2.1) * 0.35, y + 0.5 * s, z + Math.cos(i * 2.1) * 0.35, 0.18, 0.12, 0.18, c);
        break;
      }
      case 'rock': soup.drum(x, y, y + 0.7 * s, z, 0.75 * s, dim(rgb(0x9a98a0), 1.05), rgb(0x8a8890), 5, 0.4 * s); break;
      case 'crystal': soup.drum(x, y, y + 1.4 * s, z, 0.3 * s, null, rgb([0xb98cf0, 0x7fd0f0, 0xe58cf0][Math.floor(t.v * 3)]), 5, 0.3 * s); soup.cone(x, y + 1.4 * s, z, 0.3 * s, 0.5 * s, rgb(0xe8dcff), 5); break;
      case 'hay': soup.box(x, y, z, 1.1 * s, 0.7 * s, 0.8 * s, rgb(0xe3c25a), t.yaw); break;
      case 'crates': soup.box(x, y, z, 0.9, 0.8, 0.9, rgb(0xc58a4a), t.yaw); soup.box(x + 0.5, y, z + 0.5, 0.7, 0.6, 0.7, rgb(0xa8703a), t.yaw); break;
      case 'tent': {
        const c = rgb([0xe5484d, 0x3d8fe0, 0xf2a03a][Math.floor(t.v * 3)]);
        for (let i = 0; i < 6; i++) { const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2; soup.tri([x + Math.sin(a0) * 1.1, y, z + Math.cos(a0) * 1.1], [x + Math.sin(a1) * 1.1, y, z + Math.cos(a1) * 1.1], [x, y + 2, z], i % 2 ? c : rgb(0xffffff)); }
        break;
      }
      case 'cottage': k.house(x, z, 2.2 * s, 1.8 * s, 1.3 * s, WALLS[Math.floor(t.v * WALLS.length)], ROOFS[Math.floor(t.v * 7) % ROOFS.length], { y, chim: t.v > 0.4 ? 0.8 : 0 }); break;
      case 'fence': fence(soup, t); break;
      case 'field': field(soup, t); break;
      case 'pond': patch(soup, x, z, t.r + 0.5, 12, 0.1, rgb(0xb7a77a), rgb(0x9c8e66)); patch(soup, x, z, t.r, 12, 0.13, dim(WATER, 0.9), WATER, 1.25); break;
      default: break;
    }
  }
}

/** @param {Soup} soup @param {Thing} t */
function fence(soup, t) {
  const len = t.len ?? 4, n = Math.max(2, Math.round(len / 1.4)), ex = Math.sin(t.yaw), ez = Math.cos(t.yaw), col = rgb(0xf3ece0);
  /** @type {number[][]} */
  const pts = [];
  for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * len, px = t.x + ex * u, pz = t.z + ez * u; pts.push([px, pz, groundH(px, pz)]); }
  for (const [px, pz, h] of pts) soup.box(px, h - 0.1, pz, 0.14, 0.85, 0.14, col, t.yaw);
  for (const lift of [0.35, 0.65]) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    soup.sheet([a[0], a[2] + lift, a[1]], [b[0], b[2] + lift, b[1]], [b[0], b[2] + lift + 0.1, b[1]], [a[0], a[2] + lift + 0.1, a[1]], dim(col, 0.95));
  }
}

/** @param {Soup} soup @param {Thing} t */
function field(soup, t) {
  const [c0, c1] = CROPS[Math.floor(t.v * CROPS.length)], c = Math.cos(t.yaw), s = Math.sin(t.yaw);
  /** @type {(u: number, w: number) => number[]} */
  const P = (u, w) => { const x = t.x + u * c + w * s, z = t.z - u * s + w * c; return [x, groundH(x, z) + 0.12, z]; };
  const n = normalAt(t.x, t.z);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) {
    const u0 = (-3 + k * 2) * t.s, u1 = u0 + 2 * t.s, w0 = (-2 + r * 0.8) * t.s, w1 = w0 + 0.8 * t.s, col = r % 2 ? c0 : c1;
    soup.tri(P(u0, w0), P(u0, w1), P(u1, w1), col, n, n, n); soup.tri(P(u0, w0), P(u1, w1), P(u1, w0), col, n, n, n);
  }
}

/** Her river (narrow where it rises, wider toward the lake), a little bridge wherever a road crosses it, the lake with the island, and the camps. @param {Soup} soup @param {Link[]} links @param {import('./geography.js').Camp[]} [camps] */
export function drawRiver(soup, links, camps = []) {
  const pts = drape(RIVER.map(([x, z]) => [x, z, 0]), 'road');
  const third = Math.floor(pts.length / 3);
  [[0, third + 1, 1.6], [third, 2 * third + 1, 2], [2 * third, pts.length, 2.4]].forEach(([a, b, w]) => soup.band(pts.slice(a, b), w, 0.16, WATER, groundH, normalAt)); // (over the grid's folds, under the roads)
  drawLake(soup, LAKE_Y, groundH(POND.x, POND.z));
  for (const c of camps) { const y = groundH(c.x, c.z); shadow(soup, c.x, c.z, CAMP_R * 1.2, 0.5); drawCamp(soup, c, c.x, y, c.z, rgb(parseInt(c.color.slice(1), 16)), true); } // (the lite marker, as on the board: five full camps took 325 triangles the map's ceiling does not have)
  for (const l of links) {
    if (l.kind !== 'road') continue;
    const d = l.pts.map(([x, z]) => lineDist(RIVER, x, z));
    for (let i = 1; i < l.pts.length - 1; i++) {
      const [x, z, h] = l.pts[i];
      if (d[i] > 1.2 || d[i] > d[i - 1] || d[i] >= d[i + 1]) continue; // (the road's nearest point to the river, where it crosses)
      const yaw = Math.atan2(x - l.pts[i - 1][0], z - l.pts[i - 1][1]), px = Math.cos(yaw), pz = -Math.sin(yaw);
      soup.box(x, h + 0.02, z, 2.9, 0.18, 4.6, rgb(0xa8703a), yaw);
      for (const k of [-1.35, 1.35]) soup.box(x + px * k, h + 0.2, z + pz * k, 0.18, 0.5, 4.6, rgb(0x8a5a2b), yaw);
    }
  }
}
