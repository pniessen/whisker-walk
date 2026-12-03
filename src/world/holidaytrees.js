// Winter Lights on background trees and on the Fairground's rides (lights-trees). Pure positions: no three.js, no clock, no random draw.
// The decor chunk (holidaydecor.js) puts a bulb (the strings' 8-triangle octahedron) at each point and tags it with its lit third (1 to 3),
// so `setLit` lights a place's tree and ride bulbs with its strings. Every list is in build order, low to high or round the ring, and the
// third of bulb k of N is 1 + floor(3k / N), like the strings'.
import { TREE_LIGHTS, FAIR_RIDES } from './holidayspots.js';

/** @typedef {{ x: number, z: number, base: number, height: number, crownR: number, palette?: string, cone?: boolean, n?: number }} Tree */
const TAU = Math.PI * 2;
const third = (k, n) => 1 + Math.floor((k * 3) / n);
const half = (n, sparse) => (sparse ? Math.max(3, Math.ceil(n / 2)) : n);

/** The trees of an area that carry lights (an empty list for an area without any). */
export const treesOf = (/** @type {string} */ areaId) => /** @type {readonly Tree[]} */ (/** @type {Record<string, readonly Tree[]>} */ (/** @type {unknown} */ (TREE_LIGHTS))[areaId] ?? []);

/** How many bulbs one tree takes: 25 to 40, more for a bigger crown. */
export const treeBulbCount = (/** @type {{ height: number, crownR: number, n?: number }} */ t) => t.n ?? Math.max(25, Math.min(40, Math.round(20 + 5 * t.crownR + 2 * t.height)));

/** The size of a tree's bulb (radius, metres): a little bigger on a big crown, so it reads from the follow camera. */
export const treeBulbR = (/** @type {{ crownR: number }} */ t) => Math.max(0.08, Math.min(0.15, 0.06 + 0.03 * t.crownR));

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
    const rad = t.cone ? t.crownR * (1 - 0.92 * (y - t.base) / t.height) + 0.06 : t.crownR * Math.sqrt(Math.max(0.05, 1 - e * e)) + 0.06;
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
