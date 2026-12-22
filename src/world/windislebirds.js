// =============================================================================
// GULL CRATER ISLE: BIRDS AND INSECTS (a beauty pass). The shared nature kit's builders (naturebirds.js, natureinsects.js), coloured and placed for this seabird island:
//   - three herring gulls (the kit's walking bird, grey-backed, yellow bill, pink legs) as a loose group on the open shore west of the jetty, 5 to 8 m off the path;
//   - two white tropicbirds with long streamers (the kit's soarer) circling the seabird lookout, where the plan keeps them;
//   - two butterflies working four cushions of sea thrift (Armeria maritima, the pink flower of every real sea cliff and gull island), which this pass draws so the insects have flowers to sit on.
// They REPLACE the old box-winged gulls and tropicbirds of windislelife.js one for one (those objects stay in the life's group under their names, hidden where a kit bird stands in for them;
// on LOW the kit draws half, so the other half of the old ones stay, and on LITE nothing here exists and the old ones are all shown). Seeded, no random number, no clock of its own
// (the life's dt); reduced motion holds one still frame; no collider, no light. Part of the lazy stage (windislestageb.js).
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import { makeBirds } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './windisleplan.js';
import { rockBarkLevel } from './windislerock.js';

/** The herring gull: the kit's crow, grey back, white head and belly, black wing tips, a stout yellow bill, pink legs. */
const GULL = Object.freeze({ size: 1.8, beak: { len: 0.075, depth: 0.024, curve: 0.12, wide: 1 }, tail: { len: 0.17, width: 0.07 }, legLen: 0.075, colours: [0x9aa6b2, 0xf6f4ee, 0xf6f4ee, 0x1c1d23], beakColour: 0xe8c040, legColour: 0xd99a8c });
/** The tropicbird (a small circling line, drawn three times its size: the kit sets a bird's circle by its size): all white with black wing tips, a coral-red bill and two long streamers behind. */
const TROPIC = Object.freeze({ size: 0.5, beak: { len: 0.07, depth: 0.02, curve: 0.05, wide: 0.9 }, tail: { len: 0.55, fork: 0, width: 0.025 }, colours: [0xf8f6f0, 0xf8f6f0, 0xf8f6f0, 0x1c1d23], beakColour: 0xe8402a, legColour: 0xd8c8b8 });

/** The loose group of gulls (5 to 8 m off the loop, on the open shore west of the jetty's foot), then the two tropicbirds over the lookout (the plan's perches). */
export const GULL_SPOTS = Object.freeze([{ x: -5.5, z: 22.5 }, { x: -7.2, z: 21.5 }, { x: -4.5, z: 24.5 }]);
export const TROPIC_SPOTS = Object.freeze([{ x: 29, z: -17 }, { x: 30.5, z: -16 }]);
/** Sea thrift: four cushions on dry ground 1.5 to 6 m beside the loop, away from the water, the hut, the lookout, the hill and every tree. */
export const THRIFT = Object.freeze([{ x: 8, z: 14 }, { x: 31, z: -9 }, { x: 22, z: -14 }, { x: 14, z: 24 }]);
const BUTTERFLY_HOMES = Object.freeze([{ x: 8.6, z: 14.6 }, { x: 22.6, z: -13.4 }]);

/** Where a bird may land: dry ground off the loop. */
const free = (/** @type {number} */ x, /** @type {number} */ z) => !P.inSea(x, z) && !P.inWater(x, z) && P.pathGap(x, z) > 1;
const groundY = (/** @type {number} */ x, /** @type {number} */ z) => P.WINDISLE_GROUND.y(x, z);

/** One thrift cushion: a green dome with a ring of pink pompon heads on thin stalks standing out of it. */
function cushion(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) {
  const y = groundY(x, z);
  out.push(paint(place(new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), x, y, z, { sx: 0.62, sy: 0.28, sz: 0.58 }), 0x5f8a4a, k * 2 - 1));
  for (let i = 0; i < 6; i++) { // pompon heads sitting on the dome (no stalks drawn: the dome's tufts hide them)
    const a = (i / 6) * Math.PI * 2 + k * 6, r = i === 0 ? 0 : 0.17 + hash01(x, z, 30 + i) * 0.2, top = 0.28 * Math.sqrt(Math.max(0, 1 - (r / 0.61) ** 2)) + (i === 0 ? 0.08 : 0.03);
    out.push(paint(place(new THREE.OctahedronGeometry(0.1, 0), x + Math.cos(a) * r, y + top + 0.04, z + Math.sin(a) * r, { sy: 0.85 }), i % 3 === 0 ? 0xf2a0c0 : 0xe2689a, hash01(x, i, 50) * 2 - 1));
  }
}
export function thriftGeometry() {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  THRIFT.forEach((t, i) => cushion(parts, t.x, t.z, hash01(t.x, t.z, 7 + i)));
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/** The kit's tier for a life context: 'high', 'low' or 'lite' (the rock pass's rule, so one device gets one answer). */
export const birdsLevel = (/** @type {Parameters<typeof rockBarkLevel>[0]} */ tier) => rockBarkLevel(tier);

/**
 * Adds the kit's birds and insects and the thrift to a life object (windislelife.js's, or the rock pass's wrapper of it). Nothing at LITE.
 * @param {{ group?: THREE.Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addBirdsAndInsects(life, ctx) {
  const level = birdsLevel(ctx?.tier);
  const scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const still = !!ctx?.reducedMotion;
  const birds = makeBirds({
    birds: [
      ...GULL_SPOTS.map((s, i) => ({ kind: 'crow', x: s.x, z: s.z, y: groundY(s.x, s.z), yaw: 1.2 + i * 0.7, look: GULL })),
      ...TROPIC_SPOTS.map((s) => ({ kind: 'soarer', x: s.x, z: s.z, y: 2.7, scale: 3, look: TROPIC })),
    ],
    seed: 31, quality: level, reducedMotion: still, ground: groundY, ok: free, name: 'windisle:birds',
  });
  const sites = THRIFT.map((t) => [t.x, groundY(t.x, t.z) + 0.45, t.z]);
  const insects = makeInsects({ insects: BUTTERFLY_HOMES.map((h) => ({ kind: /** @type {const} */ ('butterfly'), x: h.x, z: h.z, y: groundY(h.x, h.z) + 0.45, scale: 1.4 })), sites, seed: 9, quality: level, reducedMotion: still, name: 'windisle:butterflies' });
  const geo = thriftGeometry(), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const thrift = new THREE.Mesh(geo, mat);
  thrift.name = 'windisle:thrift';
  thrift.castShadow = false;
  thrift.receiveShadow = false;
  Object.assign(thrift.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(birds.object, insects.object, thrift);
  // The old box-winged birds stand down one for one: the kit keeps every bird at HIGH and every other one (the even places) at LOW.
  const old = /** @type {THREE.Object3D[]} */ ([0, 1, 2].map((i) => `windisle:gull:${i}`).concat(['windisle:tropicbird:0', 'windisle:tropicbird:1']).map((n) => life.group?.getObjectByName(n)).filter(Boolean));
  old.forEach((o, i) => { if (level === 'high' || i % 2 === 0) o.visible = false; });
  let clock = 0, done = false;
  return {
    ...life,
    birds, insects, thrift,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      birds.update(clock, cat ?? null);
      insects.update(clock, cat ?? null);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(birds.object, insects.object, thrift);
      birds.dispose();
      insects.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
