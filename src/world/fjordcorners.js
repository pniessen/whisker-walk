// FJORD HARBOUR: NATURE CORNERS (beauty pass). Three small natural scenes close beside the paths, each one big thing a child can name, with a few small ones round it:
//   the FALLEN SPRUCE by the jetty's landing (west): half sunk in moss, silvered on the path side with red-belt conks, ferns at both ends, spruce cones at the thick, broken end;
//   the GNEISS BOULDER by the landing (east): moss crowning it, orange and pale lichen on its shoulders, a few mussel shells a gull dropped and some beach pebbles at its foot, ferns at its ends;
//   the BIRCH STUMP by the shelf path's foot: white bark with dark bands, a rotted hollow holding rowan berries, grey tinder hooves on the path side, a fern.
// Nature that really goes together on a Norwegian fjord's thin soil: Norway spruce and downy birch, rowan, male fern, Racomitrium and feather moss, Fomitopsis (red-belt conk) on spruce, Fomes (tinder fungus) on birch,
// Xanthoria and crustose lichen on gneiss, blue mussel shells (gulls and oystercatchers drop them), and spruce cones.
// ONE merged non-casting mesh (the shapes: fjordcornergeo.js, fjordcornerbody.js) plus the shared kit's ferns (one instanced draw, natureplantflora.js). No collider, no light, no random number, nothing moves except
// the kit's ferns (the wind's clock; still under reduced motion). Each body stays under 0.3 m high (a prop the cat walks over), so it needs no collider. LOW draws about half, LITE none. Part of the lazy stage (fjordstageb.js).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { createAcc } from './fjordrock.js';
import { logBody, rockBody, stumpBody, finds } from './fjordcornerbody.js';
import { makeFern } from './natureplantflora.js';

export const CAP = 2500; // the net triangle ceiling for the whole pass at HIGH (mesh plus ferns)
/** The corners' spots: where each big thing lies, how big, which way. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -3.05, z: 47.1, yaw: 0.1, len: 3.3, r0: 0.235, r1: 0.16 }),
  rock: Object.freeze({ x: 3.55, z: 47.0, yaw: 0.5, a: 0.85, c: 0.6 }),
  stump: Object.freeze({ x: -21.3, z: 36.6, r: 0.42 }),
});
const SMALL = Object.freeze({
  cones: [[-3.95, 45.0, 0.7], [-2.75, 45.1, 2.1], [-3.5, 44.75, 1.3]],
  shells: [[3.2, 48.15, 0.3], [3.75, 48.3, 1.2], [2.6, 47.7, 2.4], [4.75, 48.0, 0.8]],
  pebbles: [[5.0, 46.1], [5.2, 47.3], [2.95, 45.85], [4.3, 48.7]],
});
/** The kit's ferns: a pair at each end of the log, two at the boulder's ends, one at the stump (kit size, never enlarged). */
export function fernPlan() {
  return [[-3.95, 44.95, 0.2, 1], [-2.95, 49.25, 1.9, 1], [-4.2, 49.0, 3.1, 1], [3.1, 45.45, 0.6, 1], [5.0, 48.5, 2.4, 1], [-22.05, 35.95, 1.3, 1]].map(([x, z, yaw, scale]) => ({ x, z, yaw, scale }));
}
/** Every piece's footprint as circles (centre, radius), for the tests: nothing here may touch a path, a collider, the water or the spawn. */
export function footprints() {
  const L = CORNERS.log, R = CORNERS.rock, S = CORNERS.stump, out = [];
  for (let k = 0; k <= 4; k++) out.push({ x: L.x + Math.sin(L.yaw) * (k / 4 - 0.5) * L.len, z: L.z + Math.cos(L.yaw) * (k / 4 - 0.5) * L.len, r: 0.34 });
  out.push({ x: R.x, z: R.z, r: R.a * 1.05 }, { x: S.x, z: S.z, r: S.r * 1.35 });
  for (const f of fernPlan()) out.push({ x: f.x, z: f.z, r: 0.45 });
  return out;
}

/** The three bodies, their soft mats and the small finds, as one geometry. `level`: 'high' every piece, 'low' about half, 'lite' none. */
export function cornersGeometry(level = 'high') {
  const A = createAcc(), geo = new THREE.BufferGeometry();
  if (level === 'lite') return geo;
  const res = level === 'low' ? 0.5 : 1;
  logBody(A, CORNERS.log, res); rockBody(A, CORNERS.rock, res); stumpBody(A, CORNERS.stump, res);
  finds(A, SMALL, res);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((A.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** 'lite' (bare, rung 5 or more, or a tier named lite): none; 'low': half; else 'high'. The same reading the ground pass uses. */
export function cornersLevel(/** @type {{ name?: string, label?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || tier.name === 'lite' || tier.label === 'lite' || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Puts the corners in the scene (the stage's draw calls it): one mesh and the ferns, hung on one of the place's own meshes (the scene's child count has a ceiling). Returns `{ update, dispose, mesh, ferns }`. */
export function drawCorners(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof cornersLevel>[0]} */ tier, /** @type {{ reducedMotion?: boolean } | undefined} */ opts) {
  const level = cornersLevel(tier), host = scene.getObjectByName('fjordb:village') ?? scene;
  if (level === 'lite') return { mesh: null, ferns: null, update() {}, dispose() {} };
  const mesh = new THREE.Mesh(cornersGeometry(level), litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  mesh.name = 'fjord:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const ferns = makeFern({ placements: fernPlan(), colours: [], seed: 9, tier: level === 'low' ? 'low' : 'high', reducedMotion: !!opts?.reducedMotion, frond: 0x4a8a3c });
  ferns.object.name = 'fjord:cornerferns';
  host.add(mesh, ferns.object);
  return {
    mesh,
    ferns,
    update: (/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) => ferns.update(t, cat),
    dispose() { host.remove(mesh, ferns.object); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); ferns.dispose(); },
  };
}

/** The fjord's life, moving the ferns with the same clock. */
export function withCorners(/** @type {ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ life, /** @type {ReturnType<typeof drawCorners> | null} */ corners) {
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); corners?.update(t, cat); },
  };
}
