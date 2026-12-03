// Winter Lights on background trees and on the Fairground's rides (lights-trees). Pure positions: no three.js, no clock, no random draw.
// The decor chunk (holidaydecor.js) puts a bulb (the strings' 8-triangle octahedron) at each point and tags it with its lit third (1 to 3),
// so `setLit` lights a place's tree and ride bulbs with its strings. Every list is in build order, low to high or round the ring, and the
// third of bulb k of N is 1 + floor(3k / N), like the strings'.
import { TREE_LIGHTS, FAIR_RIDES, MOON_RIGS, REEF_RIGS, LINE_LIGHTS } from './holidayspots.js';

/** @typedef {{ x: number, z: number, base: number, height: number, crownR: number, palette?: string, cone?: boolean, n?: number }} Tree */
const TAU = Math.PI * 2;
const third = (k, n) => 1 + Math.floor((k * 3) / n);
const half = (n, sparse) => (sparse ? Math.max(3, Math.ceil(n / 2)) : n);

/** The trees of an area that carry lights (an empty list for an area without any). */
export const treesOf = (/** @type {string} */ areaId) => /** @type {readonly Tree[]} */ (/** @type {Record<string, readonly Tree[]>} */ (/** @type {unknown} */ (TREE_LIGHTS))[areaId] ?? []);

/** How many bulbs one tree takes: 25 to 40, more for a bigger crown. */
export const treeBulbCount = (/** @type {{ height: number, crownR: number, n?: number }} */ t) => t.n ?? Math.max(25, Math.min(40, Math.round(20 + 5 * t.crownR + 2 * t.height)));

/** The size of a tree's bulb (radius, metres): a little bigger on a big crown, so it reads from the follow camera. */
export const treeBulbR = (/** @type {{ crownR: number }} */ t) => Math.max(0.1, Math.min(0.18, 0.08 + 0.03 * t.crownR));

/** A spiral of bulbs round one crown, from the low crown up to near the top: [{ x, y, z, third }]. `sparse` (the low rungs) draws half. */
export function spiralBulbs(/** @type {{ x: number, z: number, base: number, height: number, crownR: number, cone?: boolean }} */ t, sparse = false) {
  const n = half(treeBulbCount(t), sparse);
  const turns = (sparse ? 0.5 : 1) * (n * (sparse ? 2 : 1)) / 7; // about seven bulbs a turn, whatever the rung
  const phase = (t.x * 12.9898 + t.z * 78.233) % TAU;
  const mid = t.base + t.height / 2;
  const out = [];
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    const y = t.base + t.height * (0.06 + 0.88 * u);
    const e = (y - mid) / (t.height / 2);
    const rad = t.cone ? t.crownR * (1 - 0.92 * (y - t.base) / t.height) + 0.16 : t.crownR * Math.sqrt(Math.max(0.05, 1 - e * e)) + 0.16;
    const a = phase + u * turns * TAU;
    out.push({ x: t.x + Math.cos(a) * rad, y, z: t.z + Math.sin(a) * rad, third: third(k, n) });
  }
  return out;
}

/** The big wheel's bulbs in the TURNING group's own frame (x, y in the wheel's plane, z along the axle): the rim on both faces, spokes on both. */
export function wheelBulbs(sparse = false) {
  const { R, half: hw } = FAIR_RIDES.wheel;
  const out = [];
  const rim = half(20, sparse);
  for (const sz of [1, -1]) {
    for (let i = 0; i < rim; i++) {
      const a = ((i + 0.5) / rim) * TAU;
      out.push({ x: Math.cos(a) * (R + 0.03), y: Math.sin(a) * (R + 0.03), z: sz * (hw + 0.12), third: 0 });
    }
  }
  const spokes = half(8, sparse);
  for (const sz of [1, -1]) {
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU + 0.12;
      for (const k of [0.38, 0.66]) out.push({ x: Math.cos(a) * R * k, y: Math.sin(a) * R * k, z: sz * (hw + 0.06), third: 0 });
    }
  }
  return out.map((b, k) => ({ ...b, third: third(k, out.length) }));
}

/** The merry-go-round's bulbs in the turning group's frame: round the canopy's scalloped lower edge. */
export function carouselBulbs(sparse = false) {
  const { canopyR, canopyY } = FAIR_RIDES.merryGoRound;
  const n = half(24, sparse);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * TAU;
    return { x: Math.cos(a) * (canopyR + 0.16), y: canopyY - 0.5, z: Math.sin(a) * (canopyR + 0.16), third: third(i, n) };
  });
}

/** The helter-skelter's bulbs in WORLD coordinates: a helix up the tower, leaving the doorway clear. */
export function helterBulbs(sparse = false) {
  const H = FAIR_RIDES.helter;
  const n = half(28, sparse);
  const out = [];
  const c = Math.cos(H.yaw), s = Math.sin(H.yaw);
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    const y = 0.55 + u * (H.towerH - 0.55 - 0.25);
    const r = H.baseR + (H.topR - H.baseR) * (y / H.towerH) + 0.14;
    const a = 0.4 + u * 3 * TAU;
    const d = Math.abs(((a - H.doorA + Math.PI) % TAU + TAU) % TAU - Math.PI); // angle from the door's middle
    if (y < H.doorH + 0.5 && d < H.doorHalf + 0.35) continue;
    const lx = Math.cos(a) * r, lz = Math.sin(a) * r; // the tower's own frame (local x, z) turned by yaw, as three.js does
    out.push({ x: FAIR_RIDES.helter.x + lx * c + lz * s, y, z: FAIR_RIDES.helter.z - lx * s + lz * c, third: 0 });
  }
  return out.map((b, k) => ({ ...b, third: third(k, out.length) }));
}

/** The coaster's bulbs in world coordinates: along the outside of its top rail, from the track's points ({ x, y, z } a closed loop, as the area has them). */
export function coasterBulbs(/** @type {readonly { x: number, y: number, z: number }[]} */ pts, sparse = false) {
  const n = half(24, sparse);
  const len = pts.length;
  if (len < 4) return [];
  return Array.from({ length: n }, (_, j) => {
    const i = Math.round(((j + 0.5) * len) / n) % len;
    const a = pts[(i - 1 + len) % len], b = pts[(i + 1) % len], p = pts[i];
    const yaw = Math.atan2(b.x - a.x, b.z - a.z); // as fairrides.js lays its own track lights
    const off = 0.9;
    return { x: p.x + Math.cos(yaw) * off, y: p.y + 0.16, z: p.z - Math.sin(yaw) * off, third: third(j, n) };
  });
}

const ring = (cx, cz, r, y, n, skip = /** @type {(a: number) => boolean} */ (() => false)) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * TAU).filter((a) => !skip(a)).map((a) => ({ x: cx + Math.cos(a) * r, y, z: cz + Math.sin(a) * r }));
const angDist = (a, b) => Math.abs((((a - b + Math.PI) % TAU) + TAU) % TAU - Math.PI);

// Meridian strings up the inside of the dome's glass, between its ribs: from just above the rim to near the crown.
function domeArcs(D, arcs, sparse) {
  const out = [];
  const per = sparse ? 3 : 5;
  for (let j = 0; j < arcs; j++) {
    const az = ((j + 0.5) / arcs) * TAU;
    for (let k = 0; k < per; k++) {
      const phi = 0.3 + (k / (per - 1)) * 0.95; // from the vertical
      out.push({ x: D.x + Math.cos(az) * D.glassR * Math.sin(phi), y: D.glassY + D.glassH * Math.cos(phi), z: D.z + Math.sin(az) * D.glassR * Math.sin(phi) });
    }
  }
  return out.filter((b) => !(b.x > D.x && Math.abs(b.z - D.z) < D.airlockHalf));
}

/** The Moon base's STILL bulbs (world coordinates), in groups, each lit low to high by its own thirds: the dome's inner rim and glass, the lander, the landing lights, the mast, the garage roof, the old dish. Cut order when the triangles get tight: last first. */
export function moonGroups(sparse = false) {
  const { dome: D, lander: L, pad: P, mast: M, shed: S, dish: H } = MOON_RIGS;
  const n = (k) => half(k, sparse);
  const open = (a) => (Math.cos(a) > 0 && Math.abs(Math.sin(a) * D.rimR) < D.airlockHalf) || angDist(a, D.boardAngle) < D.boardHalf; // the airlock's mouth and the board
  const hx = S.w / 2 + 0.1, hz = S.d / 2 + 0.1;
  const roof = [];
  for (let i = 0; i < n(6); i++) { const x = -hx + ((i + 0.5) / n(6)) * 2 * hx; roof.push({ x: S.x + x, y: S.h + 0.12, z: S.z - hz }, { x: S.x - x, y: S.h + 0.12, z: S.z + hz }); }
  for (let i = 0; i < n(8); i++) { const z = -hz + ((i + 0.5) / n(8)) * 2 * hz; roof.push({ x: S.x + hx, y: S.h + 0.12, z: S.z + z }, { x: S.x - hx, y: S.h + 0.12, z: S.z - z }); }
  const nm = n(12);
  const mast = Array.from({ length: nm }, (_, i) => { const u = (i + 0.5) / nm; const ang = u * 3 * TAU; return { x: M.x + Math.cos(ang) * M.r, y: 0.5 + u * (M.h - 0.5), z: M.z + Math.sin(ang) * M.r }; });
  return [
    { name: 'moon-dome-rim', bulbs: ring(D.x, D.z, D.rimR, D.rimY, n(28), open) },
    { name: 'moon-dome-glass', bulbs: domeArcs(D, n(D.arcs), sparse) },
    { name: 'moon-lander-deck', bulbs: ring(L.x, L.z, L.deckR, L.deckY, n(12)) },
    { name: 'moon-lander-waist', bulbs: ring(L.x, L.z, L.waistR, L.waistY, n(10)) },
    { name: 'moon-pad', bulbs: ring(P.x, P.z, P.r, P.y, n(20)) },
    { name: 'moon-mast', bulbs: mast },
    { name: 'moon-garage', bulbs: roof },
    { name: 'moon-dish', bulbs: ring(H.x, H.z, H.bowl * 0.95, H.post + 0.2, n(14)) },
  ];
}

/** The rocket's bulbs in the ROCKET MESH's own frame (feet at y 0): a spiral up the body and a ring under the nose, in thirds low to high. */
export function rocketBulbs(sparse = false) {
  const R = MOON_RIGS.rocket;
  const body = half(22, sparse), nose = half(8, sparse);
  const out = [];
  for (let k = 0; k < body; k++) { const u = (k + 0.5) / body; const a = u * 4 * TAU; out.push({ x: Math.cos(a) * R.r, y: R.y0 + u * (R.y1 - R.y0), z: Math.sin(a) * R.r }); }
  for (let k = 0; k < nose; k++) { const a = ((k + 0.5) / nose) * TAU; out.push({ x: Math.cos(a) * R.noseR, y: R.noseY, z: Math.sin(a) * R.noseR }); }
  return out.map((b, k) => ({ ...b, third: third(k, out.length) }));
}

/** The Reef's still bulbs (world coordinates), in groups lit low to high: the wreck's rails, mast ring, yard and portholes. */
export function reefGroups(sparse = false) {
  const W = REEF_RIGS.wreck;
  const pick = (/** @type {readonly (readonly number[])[]} */ list) => (sparse ? list.filter((_, i) => i % 2 === 0) : list).map(([x, y, z]) => ({ x, y, z }));
  return [
    { name: 'reef-high-rail', bulbs: pick(W.highRail) },
    { name: 'reef-low-rail', bulbs: pick(W.lowRail) },
    { name: 'reef-mast-ring', bulbs: pick(W.mastRing) },
    { name: 'reef-yard', bulbs: pick(W.yard) },
    { name: 'reef-portholes', bulbs: pick(W.portholes) },
  ];
}

/** A seal's collar in the SEAL's own frame (head +z, scale 1): a ring of bulbs round the neck and a bigger one hanging under the chin, in thirds round the ring. */
export function sealCollar(sparse = false) {
  const C = REEF_RIGS.seal;
  const n = half(C.n, sparse);
  /** @type {{ x: number, y: number, z: number, r: number, third: number }[]} */
  const out = Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU; return { x: Math.cos(a) * C.r, y: Math.sin(a) * C.r, z: C.z, r: C.bulbR, third: third(i, n + 1) }; });
  out.push({ x: 0, y: -C.r - 0.04, z: C.z + 0.02, r: C.bellR, third: 3 });
  return out;
}

/** The baked lines of an area (see LINE_LIGHTS), or none. */
export const linesOf = (/** @type {string} */ areaId) => /** @type {readonly { name: string, pts: readonly (readonly number[])[], step?: number, sag?: number }[]} */ (/** @type {Record<string, unknown>} */ (LINE_LIGHTS)[areaId] ?? []);

/** The bulbs of one line: about one every `step` metres along each span (none at a span's end points when it joins another), sagging `sag` in the middle. */
export function lineBulbs(/** @type {{ pts: readonly (readonly number[])[], step?: number, sag?: number }} */ line, sparse = false) {
  const step = (line.step ?? 1) * (sparse ? 2 : 1);
  const out = [];
  for (let k = 1; k < line.pts.length; k++) {
    const a = line.pts[k - 1], b = line.pts[k];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= n; i++) {
      if (k > 1 && i === 0) continue; // the shared end point once
      const t = i / n;
      out.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t - (line.sag ?? 0) * Math.sin(Math.PI * t), z: a[2] + (b[2] - a[2]) * t });
    }
  }
  return out;
}
