// THE GREAT WALL: THE FAR VIEW AND THE AIR (a beauty pass). Before, the north side was one pale wash: the three flat far ridges melt into the fog and the valley below the wall has no depth.
// Here: (1) FIVE LAYERED RIDGES of forested hills, two across the valley to the north and three behind the pine slope to the south, each a real mountain outline with a conifer-tooth
// treeline, sunlit on the slopes that face the low west-north-west sun, hazier and bluer the farther it is, and its foot lost in valley mist (colours baked, so the fog cannot bleach them
// to nothing); the sun's warm light lies in the mist of the north layers. (2) CLOUD SHADOWS: soft dark patches that drift east over the shoulder and the deck on the wind, so the ground
// has light and shade that move, the way a ridge does on a day of broken cloud.
// True to the place: a limestone/granite ridge wall in a range of pine-forested hills with valley mist (northern China's wall country), where distant ridges stack in blue-grey layers.
// Look only: two meshes (ridges opaque, cloud shadows one soft see-through layer on the two ground planes, about 360 triangles), no collider, no light, no words, no random draw (hash01 of the place),
// clock-driven by the walk's own dt (reduced motion holds one pleasant still frame). LOW halves both, LITE (bare, rung 7 or more) lays nothing. Part of the lazy life stage (greatwallstagelife.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { stoneLevel } from './greatwallstone.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** One ridge: its distance (z), its crest's mean height and swing, its colour at the crest, how hazy it is (0 clear, 1 gone), the spacing of its columns and its half-width. */
export const RIDGES = Object.freeze([
  { z: -54, y: 4, amp: 6, top: 0x3c6849, haze: 0.16, step: 5, half: 360, teeth: 1.1, seed: 1 },
  { z: -66, y: 8, amp: 7, top: 0x55805c, haze: 0.3, step: 6, half: 360, teeth: 0.9, seed: 2 },
  { z: 72, y: 17, amp: 6, top: 0x477650, haze: 0.18, step: 6, half: 360, teeth: 1.2, seed: 3 },
  { z: 102, y: 25, amp: 8, top: 0x66907a, haze: 0.38, step: 8, half: 360, teeth: 0.8, seed: 4 },
  { z: 138, y: 35, amp: 10, top: 0x93afad, haze: 0.56, step: 10, half: 360, teeth: 0.5, seed: 5 },
]);
const MIST = 0xdce7e3, GLOW = 0xf3dfb0, SHADE = 0x33445c, BASE_Y = -46;
/** Where the low sun stands on the compass seen from the walk (rig.js: -36, 15, -24): the north ridges are warmed in the mist beyond it. */
const SUN_X_AT = (/** @type {number} */ z) => z * (36 / 24);
/** The cloud shadows: the drift speed (m/s along the ridge), the period of the field (m), and the ellipses of one period (centre u, centre z across, half length, half width, plane: 0 shoulder, 1 deck). */
export const CLOUD = Object.freeze({
  speed: 0.9, period: 60, copies: 4, still: 14, alpha: 0.11, lift: 0.06,
  blobs: Object.freeze([[8, 6.5, 9, 5.5, 0], [24, 12, 8, 5, 0], [41, 15, 10, 6, 0], [24, -4, 12, 3.3, 1]]),
  blobsLow: Object.freeze([[40, 12, 10, 6.5, 0], [24, -4, 12, 3.3, 1]]),
});

const tilt = Math.atan(P.RIDGE.slope), cosT = Math.cos(tilt);
const mix = (/** @type {THREE.Color} */ out, /** @type {number} */ hex, /** @type {number} */ t) => out.lerp(new THREE.Color(hex), t);

/** The crest's height at x for ridge `r`: three slow swells, a notch or two, and the conifer teeth of its forest edge. */
export function crestY(/** @type {(typeof RIDGES)[number]} */ r, /** @type {number} */ x) {
  const s = r.seed;
  const swell = 0.55 * Math.sin(x * 0.021 + s * 1.9) + 0.3 * Math.sin(x * 0.053 + s * 0.7) + 0.15 * Math.sin(x * 0.12 + s * 2.3);
  const tooth = (hash01(Math.round(x / r.step), s, 91) - 0.45) * r.teeth * 2;
  return r.y + r.amp * swell + tooth;
}

/** The plan of the ridges and shadows at a level ('high', 'low', 'lite'): plain numbers only. */
export function farPlan(/** @type {string} */ level) {
  if (level === 'lite') return { ridges: /** @type {{ ridge: (typeof RIDGES)[number], xs: number[] }[]} */ ([]), blobs: /** @type {number[][]} */ ([]) };
  const k = level === 'low' ? 2.5 : 1;
  const ridges = RIDGES.map((ridge) => {
    const xs = /** @type {number[]} */ ([]), step = ridge.step * k;
    for (let x = 0; x <= ridge.half; x += step * (1 + x / 120)) xs.push(x); // columns spread out toward the ends, where the haze takes the ridge
    xs.unshift(...xs.slice(1).map((x) => -x).reverse());
    return { ridge, xs };
  });
  const blobs = /** @type {number[][]} */ ([]);
  for (let c = 0; c < CLOUD.copies; c++) for (const b of level === 'low' ? CLOUD.blobsLow : CLOUD.blobs) blobs.push([b[0] - CLOUD.period + c * CLOUD.period, ...b.slice(1), c]);
  return { ridges, blobs };
}

/** The ridges as one mesh's geometry: each column a crest vertex, a mid-slope vertex and a foot lost in mist (two bands of triangles). */
export function ridgeGeometry(/** @type {ReturnType<typeof farPlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  for (const { ridge: r, xs } of plan.ridges) {
    const base = pos.length / 3;
    xs.forEach((x, i) => {
      const y = crestY(r, x) - 55 * Math.min(1, Math.max(0, (Math.abs(x) - 110) / 250)) ** 1.3, slope = (crestY(r, x + 3) - crestY(r, x - 3)) / 6;
      const lit = 1 + 0.16 * Math.max(-1, Math.min(1, slope * 1.6)) + 0.05 * (hash01(i, r.seed, 92) - 0.5); // slopes that face west catch the low sun
      c.set(r.top).multiplyScalar(lit);
      mix(c, MIST, r.haze);
      mix(c, MIST, Math.min(1, Math.max(0, (Math.abs(x) - 170) / 170)) ** 1.5); // the far ends of a ridge are lost in the haze, so no ridge ends in an edge
      if (r.z < 0) { const g = Math.exp(-(((x - SUN_X_AT(r.z)) / 90) ** 2)); mix(c, GLOW, 0.3 * g); } // the sun's warmth in the north mist
      const mid = new THREE.Color().copy(c); mix(mid, MIST, 0.4);
      const foot = new THREE.Color(MIST);
      pos.push(x, y, r.z, x, y - 15 - r.amp, r.z, x, BASE_Y, r.z);
      col.push(c.r, c.g, c.b, mid.r, mid.g, mid.b, foot.r, foot.g, foot.b);
      if (i) { const a = base + (i - 1) * 3, b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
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

/** Adds the layers to a scene; returns `update(dt)` (the drift) and `dispose`, or null when LITE lays nothing. */
export function addFar(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier, /** @type {boolean} */ still = false) {
  const level = stoneLevel(tier), plan = farPlan(level);
  if (!plan.ridges.length) return null;
  const rg = ridgeGeometry(plan), cg = cloudGeometry(plan);
  const rm = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const cm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const ridges = new THREE.Mesh(rg, rm), shade = new THREE.Mesh(cg, cm);
  ridges.name = 'greatwall:farview';
  shade.name = 'greatwall:cloudshade';
  shade.rotation.z = tilt;
  const place = (/** @type {number | null} */ t) => {
    const s = cloudSlide(t);
    shade.position.set(P.RIDGE.x0 + s * cosT, s * Math.sin(tilt), 0);
  };
  let clock = 0;
  place(still ? null : 0);
  for (const m of [ridges, shade]) {
    m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(m);
  }
  let done = false;
  return {
    ridges, shade,
    update(/** @type {number} */ dt) { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.25); place(clock); },
    dispose() { if (done) return; done = true; scene.remove(ridges, shade); rg.dispose(); cg.dispose(); rm.dispose(); cm.dispose(); },
  };
}
