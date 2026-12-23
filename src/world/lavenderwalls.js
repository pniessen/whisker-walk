// LAVENDER VALLEY beauty pass (landmark and walls): THE TERRACE WALLS IN STONE COURSES. The two 1.3 m risers (and the bridge's parapets) were smooth pale boxes; this lays their whole south face in three
// courses of dry stone: uneven stones in a running bond (no joint over a joint), each a little proud of the wall with its head lit and its foot in shade, in six limestone tones from cream to a dusty
// lavender grey, a dark joint colour showing between them, the foot stones sunk in the ground and green with damp, and a few long through-stones. Every span of every riser runs edge to edge between the
// ramps and the stream (the same spans lavenderland.js cuts), up to the coping. One merged mesh ('lavender-walls:stone'), one draw, no collider, no light, nothing moves (reduced motion is the same still).
// Called by the stage's life hook with the tier: LITE (bare) none of it, LOW stones half as many (twice as long), else all. Seeded only (hash01). Nothing stands on walkable ground: it clothes faces.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './lavenderplan.js';
import { createFacets, stoneCourses } from './lavenderfacets.js';

export const WALLS_MESH = 'lavender-walls:stone';
/** The wall stones' tones, warm pale limestone (the look pass, 2026-12-22): cream, honey, ochre, sandy, a shaded tan, pale gold. */
const TONES = [0xe6d6b2, 0xd9c49c, 0xdcbf8c, 0xcdb896, 0xc4ab86, 0xebd9ae];
const JOINT = 0x7a6650;

/** The tier's share: LITE (bare) none, LOW half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** The pieces of a riser wall at z: the same cuts lavenderland.js makes for the stream and the ramps ([from, to] in x). */
export function riserSpans(/** @type {number} */ z) {
  const B = P.LAVENDER_BOUNDS;
  const gaps = [[-P.BED_HW - 0.45, P.BED_HW + 0.45], ...P.CROSSINGS.filter((c) => c.z === z).map((c) => [c.x - P.RAMP_W / 2 - 0.25, c.x + P.RAMP_W / 2 + 0.25])].sort((p, q) => p[0] - q[0]);
  /** @type {number[][]} */ const spans = [];
  /** @type {number} */ let from = B.minX;
  for (const [g0, g1] of gaps) { if (g0 > from) spans.push([from, g0]); from = Math.max(from, g1); }
  spans.push([from, B.maxX]);
  return spans;
}

/** The whole new shape for a tier level, as one geometry (null for none). */
export function wallsGeometry(/** @type {number} */ level) {
  if (level <= 0) return null;
  const f = createFacets();
  for (const [i, w] of P.RISERS.entries()) {
    const hi = P.TERRACES[i + 1].y, lo = P.TERRACES[i].y;
    for (const [s0, s1] of riserSpans(w.z)) {
      const n = Math.max(1, Math.round((s1 - s0) / (level >= 1 ? 3 : 6)));
      for (let k = 0; k < n; k++) stoneCourses(f, (u, v, d) => [u, v, w.z + d], [0, 0, 1], s0 + ((s1 - s0) * k) / n, s0 + ((s1 - s0) * (k + 1)) / n, lo - 0.06, hi - 0.02, { rows: 3, tones: TONES, seed: Math.round(s0 + k * 11 + i * 50), level, mortar: JOINT, damp: [0.55, 0.1, 0] });
    }
  }
  const D = P.BRIDGE_DECK, hw = P.BED_HW + 0.25; // the bridge: both faces of both parapets (each 0.28 thick, standing at the deck's edges)
  for (const [zc, sg] of [[D.minZ + 0.12, -1], [D.maxZ - 0.12, 1]]) {
    for (const face of [sg, -sg]) stoneCourses(f, (u, v, d) => [u, v, zc + face * (0.14 + d)], [0, 0, face], -hw, hw, D.y - 0.005, D.y + 0.54, { rows: 2, tones: TONES, seed: 400 + face * 3 + sg, level, mortar: JOINT, proud: 0.014, lean: 0.012 });
  }
  return f.geometry();
}

/** Adds the courses to the scene once, when the walk starts; LITE adds none. Returns the meshes it added. */
export function applyWalls(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level <= 0 || scene.getObjectByName(WALLS_MESH)) return [];
  const g = wallsGeometry(level);
  if (!g) return [];
  const m = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 }));
  m.name = WALLS_MESH;
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  scene.add(m);
  return [m];
}
