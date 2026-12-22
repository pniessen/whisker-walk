// THE PINES BEAUTY PASS: LIGHT AND COLOUR of the near world. Lazy: it is part of the Pines' own download (pines.js), never of start-up.
//   * ONE small merged mesh of soft, round shade discs (12 sides, faded to nothing at the rim) lies at the foot of the pines that stand by the paths and of the truce stones, the boulders and the
//     lightning stump: black with a low alpha, so the ground under it is multiplied by the SAME factor in red, green and blue (about 20% darker right at the foot, gone at the rim). It is thrown a little away
//     from the sun (the sun stands north-west, so the shade falls toward +x, +z). One draw, no light, no shadow map, no collider, no texture.
//   * the ground's colour takes a very slow, very mild warm and cool drift (mean one), so the open needle bed and moss are not one flat tone.
// Seeded by place only (the pines' own seeded positions, hash01 for the order): no random number, no clock. Nothing moves, so reduced motion sees the same still picture. LOW keeps half the discs, LITE none.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { segDist } from '../segdist.js';
import { tierName } from './natureplantbase.js';

/** @typedef {{ x: number, z: number, r: number, a: number }} ShadeSpot */

export const DISC_SIDES = 12;
export const DISC_TRIS = DISC_SIDES; // one fan: the centre at full strength, the rim at nothing
export const MAX_DISCS = 40; // 40 x 12 = 480 triangles, under the pass's 500
export const DISC_Y = 0.045; // on the ground: over the ground and the floor mesh, under the cat's feet
const AWAY = { x: 0.83, z: 0.55 }; // away from the sun (render/rig.js SUN_POSITION -36, 15, -24)
const NEAR_PATH = 14; // a tree's foot is drawn only when a path is this close: the walk sees it

/** The biggest things near the path get the shade: the pines within NEAR_PATH of a path, biggest first, then the rocks (all of them), at most MAX_DISCS, every spot on dry land (`ok`). */
export function shadeSpots(/** @type {{ trees: { x: number, z: number, scale?: number }[], rocks?: { x: number, z: number, r: number }[], paths: readonly (readonly number[])[], ok: (x: number, z: number) => boolean }} */ { trees, rocks = [], paths, ok }) {
  /** @type {ShadeSpot[]} */ const out = [];
  for (const q of rocks) if (ok(q.x, q.z)) out.push({ x: q.x, z: q.z, r: q.r * 1.6 + 0.5, a: 0.36 });
  const near = trees
    .map((t) => ({ t, d: Math.min(...paths.map((p) => segDist(t.x, t.z, p[0], p[1], p[2], p[3]))) }))
    .filter(({ t, d }) => d < NEAR_PATH && ok(t.x, t.z))
    .sort((p, q) => (q.t.scale ?? 1) - (p.t.scale ?? 1) - 0.02 * (q.d - p.d) || hash01(p.t.x, p.t.z, 301) - hash01(q.t.x, q.t.z, 301));
  for (const { t } of near) {
    if (out.length >= MAX_DISCS) break;
    const s = t.scale ?? 1;
    out.push({ x: t.x, z: t.z, r: 1.55 * s, a: 0.4 });
  }
  return out.slice(0, MAX_DISCS);
}

/** LOW keeps the half with the lowest hash of its place (the rocks stay), LITE none, HIGH all. */
export function keepShade(/** @type {ShadeSpot[]} */ spots, /** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return spots;
  const order = spots.map((s, i) => ({ i, h: hash01(s.x, s.z, 302) })).sort((a, b) => a.h - b.h || a.i - b.i);
  const keep = new Set(order.slice(0, Math.floor(spots.length / 2)).map((o) => o.i));
  return spots.filter((_s, i) => keep.has(i));
}

/** One merged, fan-shaped geometry: each disc is a centre vertex (the strength) and a rim of DISC_SIDES vertices at nothing, centred 0.3 radius away from the sun. Black, so the three colour channels are scaled alike. */
export function shadeGeometry(/** @type {ShadeSpot[]} */ spots) {
  const pos = new Float32Array(spots.length * DISC_TRIS * 9), col = new Float32Array(spots.length * DISC_TRIS * 12);
  let p = 0, c = 0;
  const vert = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a) => { pos[p++] = x; pos[p++] = DISC_Y; pos[p++] = z; col[c++] = 0; col[c++] = 0; col[c++] = 0; col[c++] = a; };
  for (const s of spots) {
    const cx = s.x + AWAY.x * s.r * 0.3, cz = s.z + AWAY.z * s.r * 0.3;
    const ang = (/** @type {number} */ k) => (k / DISC_SIDES) * Math.PI * 2;
    const at = (/** @type {number} */ k, /** @type {number} */ f, /** @type {number} */ a) => vert(cx + Math.cos(ang(k)) * s.r * f, cz + Math.sin(ang(k)) * s.r * f, a);
    for (let k = 0; k < DISC_SIDES; k++) {
      vert(cx, cz, s.a); at(k + 1, 1, 0); at(k, 1, 0); // wound so the face looks up
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return g;
}

/** The shade as one mesh in a group, the one extra draw. Empty under LITE. */
export function makeShade(/** @type {{ spots: ShadeSpot[], tier?: import('./natureplantbase.js').TierLike }} */ o) {
  const spots = keepShade(o.spots, tierName(o.tier));
  const group = new THREE.Group();
  group.name = 'pines:shade';
  if (!spots.length) return { object: group, stats: { count: 0, triangles: 0, draws: 0 } };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(shadeGeometry(spots), mat);
  m.name = 'pines:shadediscs';
  m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.frustumCulled = false;
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(m);
  return { object: group, stats: { count: spots.length, triangles: spots.length * DISC_TRIS, draws: 1 } };
}

/** The ground's drift: warm where the sun would linger, cool in the hollows between, about 2.5% at most and mean one. Wraps the ground's own tint (a function of x, z that gives [r, g, b]). */
export function lightGround(/** @type {(x: number, z: number) => number[]} */ tint) {
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    const m = 0.5 * Math.sin(x * 0.075 + Math.sin(z * 0.06) * 1.6) + 0.5 * Math.sin(z * 0.09 - x * 0.04 + 1.1); // -1..1, some 25 m across
    const t = tint(x, z);
    return [t[0] * (1 + 0.025 * m), t[1] * (1 + 0.008 * m), t[2] * (1 - 0.025 * m)];
  };
}
