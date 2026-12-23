// The landscape map's picture (?landscape=1; scene.js buildTerrain hands over to this): the land, its rivers and lake, the roads,
// the boats' lanes, the plazas, every place's miniature, the sites being built, the dashed roads to them and the region scenery,
// all as ONE geometry, as today: no draw call is added. A shown place's moving parts are listed in `parts` as today's are; a
// site's miniature goes into the land mesh (it does not move), smaller, in scaffolding with an orange flag, with no plaza and no name.
import { Soup, shade } from '../soup.js';
import { PLAZA_R } from '../graph.js';
import { burrowMarks } from '../tunnels.js';
import { drawCamp } from '../water.js';
import { drape } from '../graph.js';
import { SEA_Y, LAKE, LAKE_Y, RIVER_LINES, W, H, groundH, slopeAt, drawLand, riverDist, coastDist } from './land.js';
import { hash } from '../terrain.js';
import { landscapeScenery, drawLandscapeScenery } from './scenery.js';
import { markFor } from './marks.js';

const LM_SCALE = 1.4; // scene.js's: the miniatures are drawn about 9 units tall and scaled up so they read from the overview
const SITE_SCALE = 1.05;
/** @type {(hex: number | string) => number[]} */
const rgb = (hex) => { const n = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const WATER = rgb(0x5fb3e0), ROAD = rgb(0xe8d6a3), SECRET = rgb(0xb48ae8), BOAT = rgb(0xf4fbff), LATER = rgb(0x8a5a2b), BEAM = rgb(0xf4f1ff);
const PLANK = rgb(0xa8703a), RAIL = rgb(0x8a5a2b), DIRT = rgb(0xb59a6a), POLE = rgb(0x9a6a3a), FLAG = rgb(0xf08a24);
const normalAt = (/** @type {number} */ x, /** @type {number} */ z) => slopeAt(x, z).n;

/** @typedef {import('../model.js').WalkModel & { sites?: { id: string, region: string, x: number, z: number, h: number }[], later?: { a: string, b: string, kind: string, pts: number[][] }[] }} LandscapeModel */
/** @typedef {typeof import('../landmarks.js').drawLandmark} Landmarks */

/** Dashes along a line on the land (or the water): every `gap`, `len` long. @param {Soup} soup @param {number[][]} line @param {number[]} col */
function dashes(soup, line, col, len = 1.3, gap = 3, w = 0.7, onWater = false) {
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / (L || 1), uz = (bz - az) / (L || 1);
    for (let d = gap / 2; d + len < L; d += gap) {
      const x0 = ax + ux * d, z0 = az + uz * d, x1 = x0 + ux * len, z1 = z0 + uz * len, px = -uz * w / 2, pz = ux * w / 2;
      const y0 = Math.max(groundH(x0, z0), onWater ? SEA_Y : -9) + 0.14, y1 = Math.max(groundH(x1, z1), onWater ? SEA_Y : -9) + 0.14;
      soup.quad([x0 - px, y0, z0 - pz], [x0 + px, y0, z0 + pz], [x1 + px, y1, z1 + pz], [x1 - px, y1, z1 - pz], col);
    }
  }
}

/** A flat ellipse of water. @param {Soup} soup */
function lake(soup) {
  const up = [0, 1, 0], n = 16;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    soup.tri([LAKE.x, LAKE_Y, LAKE.z], [LAKE.x + Math.sin(a0) * LAKE.rx, LAKE_Y, LAKE.z + Math.cos(a0) * LAKE.rz], [LAKE.x + Math.sin(a1) * LAKE.rx, LAKE_Y, LAKE.z + Math.cos(a1) * LAKE.rz], WATER, up, up, up);
  }
}

/** A plank bridge wherever a road crosses a river. @param {Soup} soup @param {{ kind: string, pts: number[][] }} l */
function bridges(soup, l) {
  const d = l.pts.map(([x, z]) => riverDist(x, z));
  for (let i = 1; i < l.pts.length - 1; i++) {
    if (d[i] > 1.2 || d[i] > d[i - 1] || d[i] >= d[i + 1]) continue;
    const [x, z, h] = l.pts[i], yaw = Math.atan2(x - l.pts[i - 1][0], z - l.pts[i - 1][1]), px = Math.cos(yaw), pz = -Math.sin(yaw);
    soup.box(x, h + 0.02, z, 2.9, 0.18, 4.6, PLANK, yaw);
    for (const k of [-1.35, 1.35]) soup.box(x + px * k, h + 0.2, z + pz * k, 0.18, 0.5, 4.6, RAIL, yaw);
  }
}

/** A site being built: a patch of bare earth, scaffold poles, an orange flag. @param {Soup} soup @param {{ x: number, z: number, h: number }} s */
function scaffold(soup, s) {
  soup.disc(s.x, s.h + 0.12, s.z, 4.2, DIRT, 10);
  for (const [dx, dz] of [[-3.4, -2.2], [3.4, -2.2], [-3.4, 2.4], [3.4, 2.4]]) soup.cone(s.x + dx, s.h, s.z + dz, 0.16, 5, POLE, 3);
  soup.box(s.x, s.h + 3.4, s.z - 2.2, 7, 0.2, 0.3, POLE); soup.box(s.x, s.h + 3.4, s.z + 2.4, 7, 0.2, 0.3, POLE);
  soup.cone(s.x + 3.4, s.h + 5, s.z - 2.2, 0.1, 2.2, POLE, 3);
  soup.tri([s.x + 3.4, s.h + 7.1, s.z - 2.2], [s.x + 3.4, s.h + 6.1, s.z - 2.2], [s.x + 5.2, s.h + 6.6, s.z - 2.2], FLAG);
  soup.tri([s.x + 3.4, s.h + 6.1, s.z - 2.2], [s.x + 3.4, s.h + 7.1, s.z - 2.2], [s.x + 5.2, s.h + 6.6, s.z - 2.2], FLAG);
}

/** Scales what was drawn since `from` about (x, y0, z). @param {number[]} p */
function grow(p, /** @type {number} */ from, /** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ z, /** @type {number} */ k) {
  for (let i = from; i < p.length; i += 3) { p[i] = x + (p[i] - x) * k; p[i + 1] = y0 + (p[i + 1] - y0) * k; p[i + 2] = z + (p[i + 2] - z) * k; }
}

const RIPPLE = rgb(0xd4ecf8), UP = [0, 1, 0];
/** A triangle lying on the water, wound to face up. @param {Soup} soup @param {number[]} a @param {number[]} b @param {number[]} c */
function flat(soup, a, b, c) {
  const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
  if (up) soup.tri(a, b, c, RIPPLE, UP, UP, UP); else soup.tri(a, c, b, RIPPLE, UP, UP, UP);
}
/** Ripple on the sea near the shores: small light chevrons lying on the water (a few hundred triangles, no pass). @param {Soup} soup */
function ripples(soup) {
  for (let j = -2; j < H / 9 + 2; j++) for (let i = -2; i < W / 9 + 2; i++) {
    if (hash(i, j, 91) > 0.42) continue;
    const x = (i + 0.2 + hash(i, j, 92) * 0.6) * 9, z = (j + 0.2 + hash(i, j, 93) * 0.6) * 9, c = coastDist(x, z);
    if (c > -3.5 || c < -15) continue;
    const L = 1.5 + hash(i, j, 94), w = 0.22, y = SEA_Y + 0.05;
    for (const k of [-1, 1]) { // (a flat chevron: two little strips meeting at the middle, bowed to the south)
      const ax = x, az = z, bx = x + k * L, bz = z - 0.5;
      flat(soup, [ax, y, az - w], [bx, y, bz - w], [bx, y, bz + w]);
      flat(soup, [ax, y, az - w], [bx, y, bz + w], [ax, y, az + w]);
    }
  }
}

/**
 * The whole picture, as one geometry (scene.js buildTerrain's contract: `parts` and `glow` as there).
 * @param {LandscapeModel} model @param {{ id: string, pivot: number[], geometry: import('three').BufferGeometry }[] | null} parts
 * @param {Soup | null} glow @param {Landmarks | null} [landmarks]
 */
export function landscapeTerrain(model, parts = null, glow = null, landmarks = null) {
  const soup = new Soup();
  drawLand(soup, model.stops.filter((s) => !s.afar).map((s) => ({ x: s.x, z: s.z, rgb: rgb(s.color) })));
  RIVER_LINES.forEach((line) => {
    const pts = drape(line.map(([x, z]) => [x, z, 0]), 'road'), n = pts.length;
    for (let k = 0; k < 3; k++) soup.band(pts.slice(Math.floor((k * n) / 3), Math.min(n, Math.floor(((k + 1) * n) / 3) + 1)), 1.4 + k * 0.6, 0.16, WATER, groundH, normalAt);
  });
  lake(soup);
  ripples(soup);
  for (const l of model.later ?? []) dashes(soup, l.pts, l.kind === 'boat' ? BOAT : LATER, 1.2, 3, 0.8, l.kind === 'boat');
  for (const l of model.links) {
    if (l.kind === 'boat') dashes(soup, l.pts, BOAT, 1.6, 2.6, 0.9, true);
    else if (l.kind === 'secret') dashes(soup, l.pts, SECRET, 1, 2, 0.9);
    else if (l.kind === 'beam') { const a = l.pts[0]; soup.drum(a[0], a[2], a[2] + 7, a[1], 0.5, BEAM, BEAM, 6, 0.15); }
    else if (l.kind === 'road') { soup.band(l.pts, 2.2, 0.2, ROAD, groundH, normalAt); bridges(soup, l); }
  }
  for (const c of model.camps ?? []) drawCamp(soup, c, c.x, groundH(c.x, c.z), c.z, rgb(c.color), true);
  const spots = [...model.stops.filter((s) => !s.afar), ...(model.sites ?? [])];
  drawLandscapeScenery(soup, landscapeScenery(spots, model.links));
  for (const s of model.stops) {
    const land = rgb(s.color);
    if (s.afar && s.id !== 'reef') { soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, shade(rgb(s.id === 'moon' ? 0xb7bad0 : 0xe4edf8), 0.9), 12); for (const k of [-1, 1]) soup.ball(s.x + k * 5, s.h - 3, s.z + 2, 3, rgb(0xffffff), 3, 6); }
    if (s.id === 'reef') soup.disc(s.x, -0.3, s.z, 9.5, rgb(0x7fc3cc), 24);
    soup.drum(s.x, s.h - 0.25, s.h + 0.18, s.z, PLAZA_R, shade(land, 1.05), shade(land, 0.7), 18);
    soup.ring(s.x, s.h + 0.2, s.z, PLAZA_R - 0.45, PLAZA_R, shade(land, 0.82), 18);
    if (s.selected) soup.ring(s.x, s.h + 0.24, s.z, PLAZA_R + 0.3, PLAZA_R + 1.1, rgb(0xf2c230), 24);
    const from = soup.p.length, lit = glow?.p.length ?? 0, y0 = s.h + 0.2;
    if (landmarks) markFor(landmarks, s.id)(soup, s, rgb, (name, pivot, draw) => {
      if (!parts) { draw(soup); return; }
      const ps = new Soup();
      draw(ps);
      grow(ps.p, 0, s.x, y0, s.z, LM_SCALE); const at = [...pivot]; grow(at, 0, s.x, y0, s.z, LM_SCALE);
      parts.push({ id: `${s.id}:${name}`, pivot: at, geometry: ps.geometry(at) });
    }, glow);
    grow(soup.p, from, s.x, y0, s.z, LM_SCALE);
    if (glow) grow(glow.p, lit, s.x, y0, s.z, LM_SCALE);
  }
  for (const s of model.sites ?? []) {
    if (s.region === 'sky') soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, rgb(0xe4edf8), 12);
    const from = soup.p.length;
    if (landmarks) markFor(landmarks, s.id)(soup, s, rgb, (_n, _p, draw) => draw(soup), null); // (a site's miniature never moves and never lights: all in the land mesh)
    grow(soup.p, from, s.x, s.h + 0.2, s.z, SITE_SCALE);
    scaffold(soup, s);
  }
  if (model.tunnels?.length) {
    const { holes, dots } = burrowMarks(model.stops, model.tunnels);
    for (const b of holes) { soup.disc(b.x, b.h + 0.3, b.z, 2.1, rgb(0x6b4f33), 10); soup.disc(b.x, b.h + 0.34, b.z, 1.4, rgb(0x17110d), 10); }
    for (const d of dots) soup.disc(d.x, d.h + 0.3, d.z, 0.6, rgb(0x5a3f26), 6);
  }
  return soup.geometry();
}
