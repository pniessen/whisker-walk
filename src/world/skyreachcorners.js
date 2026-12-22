// Skyreach beauty pass "nature corners": three small scenes close beside the arrival path, each ONE composed group a child can name and stop at.
//   1. THE FALLEN SPRUCE (left of the path): a wind-felled trunk, moss painted over its top and shaded side, a sawn butt with growth rings and a splintered top, bracket fungi in tiers on the
//      path side, branch stubs, spruce cones in the grass, and kit ferns at its ends.
//   2. THE LICHEN BOULDER (right): a 1.6 m grey granite erratic with yellow and orange lichen crusts and moss on its shaded flank, a pink-flecked moss-campion cushion at its foot, a small
//      companion stone, pebbles, and kit ferns in its lee.
//   3. THE SKYLARK'S NEST (right, by the path): a woven cup of dry grass in a scrape with three speckled eggs, a tussock standing over it.
// True to a high meadow above the tree line: spruce blown down, ferns sheltering among stones, moss campion cushions on granite, a lark nesting in the grass.
// Shapes: skyreachcornerparts.js. ONE merged still mesh (skyreach:corners, vertex colours, no shadow) plus the nature kit's ferns (one instanced draw): two draw calls in all.
// Made with the place's life (lazy with the world); no light; its five solid circles are in skyreachplan.js; seeded and fixed, so reduced motion holds the same frame (the ferns hold the kit's still pose).
// LOW builds under half of what is added, LITE none.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { makeFern } from './natureplantflora.js';
import { rockDetail } from './skyreachrock.js';
import { tussock } from './skyreachfirst.js';
import * as C from './skyreachcornerparts.js';

export const CORNER_CAPS = Object.freeze({ triangles: 2500, drawCalls: 2 });
const SEED = 91;
const FERN = [0x4f8a3e, 0x5d9a48, 0x467f3a];

/** The kit ferns' places: at the log's ends and in the boulder's lee, at kit size. [{ x, z, scale, yaw }] */
export const FERN_SPOTS = Object.freeze([
  { x: -9.05, z: -3.2, scale: 0.95, yaw: 0.4 }, { x: -5.4, z: -2.6, scale: 0.9, yaw: 2.1 }, { x: -2.4, z: 3.75, scale: 0.95, yaw: 4.0 },
].map((s) => Object.freeze(s)));
export const NEST = Object.freeze({ x: -6.3, z: 1.8 });
const NEST_TUSSOCKS = Object.freeze([{ x: -6.1, z: 2.05, h: 0.5, yaw: 0.7, n: 201 }, { x: -6.55, z: 2.0, h: 0.38, yaw: 2.4, n: 202 }]);
const CONES = Object.freeze([[-7.5, -1.85, 0.4], [-6.15, -1.75, 2.0], [-8.3, -2.0, 1.1]]);
const PEBBLES = Object.freeze([[-2.4, 1.7, 0.08], [-4.75, 2.2, 0.07]]);
const CUSHIONS = Object.freeze([[-3.8, 1.85, 0.42], [-2.75, 2.0, 0.27]]);
const BRACKET_CLUSTERS = Object.freeze([[0.36, [[1.0, 0.09], [1.32, 0.125], [1.7, 0.105]]], [0.64, [[1.1, 0.1], [1.45, 0.13], [1.85, 0.085]]], [0.14, [[1.3, 0.09]]]]);

/** Every place something stands, for the tests: [{ x, z, r }] (r a rough radius in metres). */
export function cornerSpots() {
  return [
    ...[0, 0.25, 0.5, 0.75, 1].map((t) => ({ x: C.LOG.ax + (C.LOG.bx - C.LOG.ax) * t, z: C.LOG.az + (C.LOG.bz - C.LOG.az) * t, r: 0.3 })),
    { x: C.BOULDER.x, z: C.BOULDER.z, r: 1.0 },
    { x: NEST.x, z: NEST.z, r: 0.1 },
    ...FERN_SPOTS.map((f) => ({ x: f.x, z: f.z, r: 0.45 * f.scale })),
    ...CUSHIONS.map(([x, z, r]) => ({ x, z, r })),
    ...CONES.map(([x, z]) => ({ x, z, r: 0.06 })),
    ...PEBBLES.map(([x, z, r]) => ({ x, z, r })),
  ];
}

/** All the merged mesh's parts for a detail (1 full, 0.5 low). @param {number} detail */
export function cornerParts(detail) {
  const half = detail < 1;
  /** @type {THREE.BufferGeometry[]} */ const parts = [C.logGeometry(detail), ...C.stubGeometries(detail)];
  BRACKET_CLUSTERS.forEach(([t, tiers], ci) => {
    if (half && ci > 0) return;
    /** @type {[number, number][]} */ (tiers).forEach(([u, w], ti) => {
      const { p, n } = C.logSurface(/** @type {number} */ (t) + 0.012 * ti, u);
      parts.push(...C.bracket(p, new THREE.Vector3(n.x, 0, n.z).normalize(), w, ci + ti));
    });
  });
  CONES.forEach(([x, z, yaw], i) => { if (!half || i === 0) parts.push(C.coneAt(x, z, yaw, i)); });
  parts.push(C.boulderGeometry(C.BOULDER.x, C.BOULDER.z, C.BOULDER.w, C.BOULDER.h, C.BOULDER.d, 1, detail));
  if (!half) parts.push(C.boulderGeometry(-2.1, 2.7, 0.45, 0.32, 0.38, 2, 0.5));
  CUSHIONS.forEach(([x, z, r], i) => { if (!half || i === 0) parts.push(C.cushionGeometry(x, z, r, i, i === 0 ? detail : 0.5)); });
  PEBBLES.forEach(([x, z, r], i) => { if (!half || i === 0) parts.push(C.pebbleAt(x, z, r, i)); });
  parts.push(...C.nestGeometries(NEST.x, NEST.z, detail));
  for (const t of NEST_TUSSOCKS.filter((_, i) => !half || i === 0)) { const g = tussock(t); g.computeVertexNormals(); parts.push(g); }
  return parts;
}

/** The one merged geometry. @param {number} detail */
export function cornerGeometry(detail) {
  return mergeGeometries(cornerParts(detail).map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }), false);
}

/**
 * Build the corners into the scene. `detail` comes from rockDetail(tier): 0 builds nothing.
 * @param {THREE.Object3D} scene @param {number} detail
 */
export function createCorners(scene, detail) {
  /** @type {THREE.Mesh[]} */ const meshes = [];
  if (detail <= 0) return { meshes, triangles: 0, dispose() {} };
  const m = new THREE.Mesh(cornerGeometry(detail), litMaterial(0xffffff, { roughness: 1, vertexColors: true, side: THREE.DoubleSide }));
  m.name = 'skyreach:corners';
  m.userData.noCast = true;
  scene.add(m);
  meshes.push(m);
  const triangles = m.geometry.getAttribute('position').count / 3;
  return { meshes, triangles, dispose() { scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } };
}

/** Make the corners and their ferns, add them to the scene, and ride the life's own update and dispose. @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'] & Parameters<typeof rockDetail>[0], reducedMotion?: boolean }} ctx @param {{ update(dt: number, t: number, cat: { x: number, z: number }, ...rest: unknown[]): unknown, dispose(): void }} life */
export function addCorners(ctx, life) {
  const view = createCorners(ctx.scene, rockDetail(ctx.tier));
  const ferns = makeFern({ placements: FERN_SPOTS.map((f) => ({ ...f })), colours: FERN, seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion });
  ferns.object.name = 'skyreach:corner-ferns';
  ctx.scene.add(ferns.object);
  const update = life.update;
  const dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...rest) => {
    const r = update.call(life, dt, t, cat, ...rest);
    ferns.update(t, cat);
    return r;
  };
  life.dispose = () => { view.dispose(); ctx.scene.remove(ferns.object); ferns.dispose(); dispose.call(life); };
  return Object.assign(life, { corners: { view, ferns: ferns.stats } });
}
