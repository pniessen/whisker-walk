import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { waterGap } from './water.js';
import { withLocalUuids } from './localuuids.js';

// Woods beauty pass (docs/beauty-backlog.md WDS-2): soft daylight shafts and the dust that drifts in them. ONE merged,
// non-casting additive mesh of a few tapered 4-sided tubes (16 triangles each, 6 at most: 96) that are bright at the
// canopy and fade to nothing at the floor, and ONE pooled Points of slow motes (24; 12 on the low tier) turning in the
// shafts. Both are day looks: userData.dayOnly, which render/dusk.js applyDusk hides at dusk and night. The shaft mesh is
// built on every tier but hidden on LOW and LITE; the motes are 12 on LOW and none on LITE. Each shaft stands in a gap: its
// whole slanted axis clears every collider (the trunks, the camp, the log) and the water. The places come from the pass's own
// seeded stream ('woods-shafts'), never the walk's, and the objects are made under local uuids, so no existing layout or
// Math.random draw moves. Under reduced motion the shafts hold their drawn strength and the motes hold still. No text.

export const SHAFT_OPACITY = 0.11;
export const SHAFT_RULE = Object.freeze({ from: -40, to: 40, cell: 13, jitter: 4, keep: 0.7, cap: 6, clear: 0.25 });
export const MOTES = 24;
export const MOTES_LOW = 12;
export const TOP_Y = 8;
const SIDES = 4;
const MOTE_Y = [0.8, 5];

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
const tierOf = (q) => /** @type {{ name?: string, rung?: number, shadows?: boolean } | null} */ (typeof q === 'string' ? { name: q } : q);
export const shaftsHidden = (/** @type {unknown} */ q) => { const t = tierOf(q); return !!t && (t.name === 'low' || t.name === 'lite' || t.name === 'bare' || t.shadows === false || (t.rung ?? 0) >= 3); };
export const moteCount = (/** @type {unknown} */ q) => { const t = tierOf(q); if (!t) return MOTES; if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 0; return t.name === 'low' || (t.rung ?? 0) >= 3 ? MOTES_LOW : MOTES; };

/** @typedef {{ x: number, z: number, rTop: number, rBot: number, lx: number, lz: number, bright: number }} Shaft */

// The shaft's axis and radius at height y (the sun's lean: the top sits (-lx, -lz) * TOP_Y off the foot).
export const axisAt = (/** @type {Shaft} */ s, /** @type {number} */ y) => ({ x: s.x - s.lx * y, z: s.z - s.lz * y, r: s.rBot + (s.rTop - s.rBot) * (y / TOP_Y) });

/** @param {Shaft} s @param {{ x: number, z: number, r: number }[]} colliders @param {readonly Parameters<typeof waterGap>[0][]} waters */
export function shaftFits(s, colliders, waters) {
  for (const y of [0.05, 2, 4, 6, TOP_Y]) {
    const a = axisAt(s, y);
    if (Math.abs(a.x) > 44 || Math.abs(a.z) > 44) return false;
    if (colliders.some((c) => Math.hypot(a.x - c.x, a.z - c.z) < c.r + a.r + SHAFT_RULE.clear)) return false;
  }
  return !waters.some((w) => waterGap(w, s.x, s.z) < s.rBot + 0.5);
}

// A pure plan, at most SHAFT_RULE.cap shafts. Every random number is drawn whether or not its spot is kept; the fitting
// ones are taken in a seeded order, so the few shafts spread over the Woods instead of crowding its first corner.
/** @param {{ x: number, z: number, r: number }[]} colliders @param {readonly Parameters<typeof waterGap>[0][]} waters @returns {Shaft[]} */
export function woodsShaftPlan(colliders, waters) {
  const rng = mulberry32(seedFromCode('woods-shafts'));
  const r = SHAFT_RULE;
  /** @type {(Shaft & { rank: number })[]} */ const cands = [];
  for (let gz = r.from; gz < r.to; gz += r.cell) {
    for (let gx = r.from; gx < r.to; gx += r.cell) {
      const x = Math.round((gx + (rng() * 2 - 1) * r.jitter) * 100) / 100;
      const z = Math.round((gz + (rng() * 2 - 1) * r.jitter) * 100) / 100;
      const keep = rng() < r.keep;
      const lean = 0.2 + rng() * 0.12, ang = -0.6 + rng() * 1.2;
      const s = { x, z, rTop: 0.3 + rng() * 0.25, rBot: 0.8 + rng() * 0.7, lx: Math.round(Math.cos(ang) * lean * 1000) / 1000, lz: Math.round((Math.sin(ang) * lean * 0.5 - lean * 0.4) * 1000) / 1000, bright: 0.6 + rng() * 0.4, rank: rng() };
      if (keep && shaftFits(s, colliders, waters)) cands.push(s);
    }
  }
  return cands.sort((a, b) => a.rank - b.rank).slice(0, r.cap).map(({ rank: _rank, ...s }) => s);
}

function shaftGeometry(/** @type {Shaft} */ s) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color(0xfff0c0);
  const ring = (/** @type {number} */ y, /** @type {number} */ a) => {
    const ax = axisAt(s, y);
    return Array.from({ length: SIDES }, (_, i) => [ax.x + Math.cos((i / SIDES) * Math.PI * 2) * ax.r, y, ax.z + Math.sin((i / SIDES) * Math.PI * 2) * ax.r, a]);
  };
  // the top starts at nothing and brightens over its first metre, then fades out toward the floor
  const top = ring(TOP_Y, 0), mid = ring(TOP_Y - 1, s.bright * 0.5), bot = ring(0.05, 0);
  const put = (/** @type {number[]} */ p) => { pos.push(p[0], p[1], p[2]); col.push(c.r * p[3], c.g * p[3], c.b * p[3]); };
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES;
    for (const p of [top[i], mid[i], top[j], top[j], mid[i], mid[j], mid[i], bot[i], mid[j], mid[j], bot[i], bot[j]]) put(p);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

let _dot = /** @type {THREE.DataTexture | null} */ (null);
function softDot() {
  if (_dot) return _dot;
  const n = 16; const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2); const k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = r >= 1 ? 0 : Math.round(255 * (1 - r) ** 1.4);
  }
  _dot = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); _dot.needsUpdate = true; return _dot;
}

// Where each mote turns: inside a shaft (cycling through them), 0.8-5 m up, within 0.6 of its radius of the axis.
/** @param {Shaft[]} plan */
export function moteHomes(plan, n = MOTES) {
  const rng = mulberry32(seedFromCode('woods-motes'));
  return Array.from({ length: plan.length ? n : 0 }, (_, i) => {
    const y = MOTE_Y[0] + rng() * (MOTE_Y[1] - MOTE_Y[0]);
    const a = axisAt(plan[i % plan.length], y);
    const ang = rng() * Math.PI * 2, d = Math.sqrt(rng()) * a.r * 0.6;
    return { x: Math.round((a.x + Math.cos(ang) * d) * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round((a.z + Math.sin(ang) * d) * 100) / 100, w: 0.12 + rng() * 0.14, ph: rng() * Math.PI * 2, rad: 0.12 + rng() * 0.14 };
  });
}

/**
 * Adds the shafts and the motes; returns { shafts, motes, plan }, or null when the Woods has no gap.
 * @param {THREE.Object3D} scene
 * @param {{ colliders: { x: number, z: number, r: number }[], waters: readonly Parameters<typeof waterGap>[0][], quality?: unknown, reducedMotion?: boolean }} o
 */
export function addWoodsShafts(scene, { colliders, waters, quality = 'high', reducedMotion = false }) {
  const plan = woodsShaftPlan(colliders, waters);
  if (!plan.length) return null;
  return withLocalUuids('woods-shafts', () => {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: SHAFT_OPACITY, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const shafts = new THREE.Mesh(mergeGeometries(plan.map(shaftGeometry), false), mat);
    shafts.name = 'woods:shafts'; shafts.renderOrder = 2; shafts.frustumCulled = false; shafts.visible = !shaftsHidden(quality);
    Object.assign(shafts.userData, { noCast: true, noContactShadow: true, noMerge: true, dayOnly: true });
    // breathes slowly while drawn; held at its drawn strength under reduced motion
    shafts.onBeforeRender = () => { if (!reducedMotion) mat.opacity = SHAFT_OPACITY * (0.88 + 0.12 * Math.sin(performance.now() / 4000)); };
    scene.add(shafts);

    const homes = moteHomes(plan, moteCount(quality));
    /** @type {THREE.Points | null} */ let motes = null;
    if (homes.length) {
      const pos = new Float32Array(homes.length * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const update = (/** @type {number} */ t) => {
        homes.forEach((h, i) => {
          const th = reducedMotion ? h.ph : h.w * t + h.ph; // a slow closed loop about the home
          pos[i * 3] = h.x + h.rad * Math.cos(th); pos[i * 3 + 1] = h.y + h.rad * 0.6 * Math.sin(2 * th); pos[i * 3 + 2] = h.z + h.rad * Math.sin(th);
        });
        geo.attributes.position.needsUpdate = true;
      };
      motes = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDot(), color: 0xfff2cc, alphaTest: 0.02, size: 0.1, sizeAttenuation: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      motes.name = 'woods:motes'; motes.frustumCulled = false; motes.renderOrder = 3;
      Object.assign(motes.userData, { noCast: true, noContactShadow: true, noMerge: true, dayOnly: true, motes: { homes, update } });
      update(0);
      motes.onBeforeRender = () => update(reducedMotion ? 0 : performance.now() / 1000);
      scene.add(motes);
    }
    return { shafts, motes, plan };
  });
}
