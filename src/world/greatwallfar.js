// THE GREAT WALL: THE FAR VIEW AND THE AIR (beauty passes). First pass: five painted ridge bands and drifting cloud shadows. The look pass after it (greatwallrange.js) replaced the
// painted bands with real land: (1) THE RANGE, one ground of hills all round the walk with the wall climbing away over ridge after ridge, its towers, pine woods, rock and valley mist
// (greatwallrange.js lays it; this file keeps its plan and geometry in the old names, so the far view is still one 'greatwall:farview' ground). (2) CLOUD SHADOWS: soft dark patches
// that drift east over the shoulder and the deck on the wind, so the ground has light and shade that move, the way a ridge does on a day of broken cloud.
// True to the place: a limestone/granite ridge wall in a range of pine-forested hills with valley mist (northern China's wall country), where distant ridges stack in blue-grey layers.
// Look only: no collider, no light, no words, no random draw (hash01 of the place), clock-driven by the walk's own dt (reduced motion holds one pleasant still frame).
// LOW at most halves the ground and the shadows, LITE (bare, rung 7 or more) lays nothing. While the range is laid, the build's flat skyline (greatwallparts.js farSkyline) is hidden,
// and shown again when the walk goes. Part of the lazy life stage (greatwallstagelife.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { stoneLevel } from './greatwallstone.js';
import { rangePlan, rangeGeometry, addRange } from './greatwallrange.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** The range's crest rows (greatwallrange.js GRIDS): the relay ridge across the north valley, the high mountains behind it, and the pine hills to the south. */
export const RIDGES = Object.freeze([
  { z: -105, name: 'relay' },
  { z: -200, name: 'north peaks' },
  { z: -255, name: 'far peaks' },
  { z: 105, name: 'south hills' },
  { z: 180, name: 'far south hills' },
]);
const SHADE = 0x33445c;
/** The cloud shadows: the drift speed (m/s along the ridge), the period of the field (m), and the ellipses of one period (centre u, centre z across, half length, half width, plane: 0 shoulder, 1 deck). */
export const CLOUD = Object.freeze({
  speed: 0.9, period: 60, copies: 4, still: 14, alpha: 0.11, lift: 0.06,
  blobs: Object.freeze([[8, 6.5, 9, 5.5, 0], [24, 12, 8, 5, 0], [41, 15, 10, 6, 0], [24, -4, 12, 3.3, 1]]),
  blobsLow: Object.freeze([[40, 12, 10, 6.5, 0], [24, -4, 12, 3.3, 1]]),
});

const tilt = Math.atan(P.RIDGE.slope), cosT = Math.cos(tilt);

/** The plan of the range and the shadows at a level ('high', 'low', 'lite'): plain numbers only. */
export function farPlan(/** @type {string} */ level) {
  const range = rangePlan(level);
  if (!range) return { ridges: /** @type {{ ridge: (typeof RIDGES)[number], xs: number[] }[]} */ ([]), range, blobs: /** @type {number[][]} */ ([]) };
  const ridges = RIDGES.map((ridge) => ({ ridge, xs: [...range.xs] }));
  const blobs = /** @type {number[][]} */ ([]);
  for (let c = 0; c < CLOUD.copies; c++) for (const b of level === 'low' ? CLOUD.blobsLow : CLOUD.blobs) blobs.push([b[0] - CLOUD.period + c * CLOUD.period, ...b.slice(1), c]);
  return { ridges, range, blobs };
}

/** The range's ground as one mesh's geometry (an empty one when LITE lays nothing). */
export function ridgeGeometry(/** @type {ReturnType<typeof farPlan>} */ plan) {
  return plan.range ? rangeGeometry(plan.range) : new THREE.BufferGeometry();
}

/** The cloud shadows as one geometry in the tilted ground planes' own space (u along the ridge, y up from the plane, z across): each blob a soft two-ring disc, its edge irregular. */
export function cloudGeometry(/** @type {ReturnType<typeof farPlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const c = new THREE.Color(SHADE), SEG = 10;
  plan.blobs.forEach(([u, z, hu, hz, deck, copy], n) => {
    const y = (deck ? P.DECK.rise * cosT : 0) + CLOUD.lift, base = pos.length / 3;
    pos.push(u, y, z); col.push(c.r, c.g, c.b, CLOUD.alpha * (deck ? 0.6 : 1));
    for (let ring = 1; ring <= 2; ring++) for (let s = 0; s < SEG; s++) {
      const a = (s / SEG) * Math.PI * 2, wob = 0.85 + 0.3 * hash01(n + copy * 7, s, 93 + ring), f = ring === 1 ? 0.55 : 1;
      pos.push(u + Math.cos(a) * hu * f * wob, y, z + Math.sin(a) * hz * f * wob);
      col.push(c.r, c.g, c.b, (ring === 1 ? CLOUD.alpha * 0.7 : 0) * (deck ? 0.6 : 1));
    }
    for (let s = 0; s < SEG; s++) {
      const s2 = (s + 1) % SEG, i1 = base + 1 + s, i2 = base + 1 + s2, o1 = base + 1 + SEG + s, o2 = base + 1 + SEG + s2;
      idx.push(base, i2, i1, i1, o2, o1, i1, i2, o2); // faces up: one draw call, not the two a see-through double-sided layer costs
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** Where the shadow field sits `t` seconds into the drift: its offset along the ridge (a still frame when `t` is null). */
export const cloudSlide = (/** @type {number | null} */ t) => (t === null ? CLOUD.still : (Math.max(0, t) * CLOUD.speed) % CLOUD.period);

/** Adds the range and the shadows to a scene; returns `update(dt)` (the drift) and `dispose`, or null when LITE lays nothing. */
export function addFar(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier, /** @type {boolean} */ still = false) {
  const level = stoneLevel(tier), plan = farPlan(level);
  if (!plan.range) return null;
  const range = addRange(scene, plan.range), ridges = range.meshes[0];
  const skyline = scene.getObjectByName('greatwall:skyline'), wasShown = skyline ? skyline.visible : false;
  if (skyline) skyline.visible = false; // the range stands where the flat skyline was painted
  const cg = cloudGeometry(plan);
  const cm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const shade = new THREE.Mesh(cg, cm);
  shade.name = 'greatwall:cloudshade';
  shade.rotation.z = tilt;
  const place = (/** @type {number | null} */ t) => {
    const s = cloudSlide(t);
    shade.position.set(P.RIDGE.x0 + s * cosT, s * Math.sin(tilt), 0);
  };
  let clock = 0;
  place(still ? null : 0);
  shade.castShadow = false; shade.receiveShadow = false; shade.frustumCulled = false;
  Object.assign(shade.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(shade);
  let done = false;
  return {
    ridges, shade, meshes: [...range.meshes, shade],
    update(/** @type {number} */ dt) { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.25); place(clock); },
    dispose() { if (done) return; done = true; range.dispose(); scene.remove(shade); cg.dispose(); cm.dispose(); if (skyline) skyline.visible = wasShown; },
  };
}
