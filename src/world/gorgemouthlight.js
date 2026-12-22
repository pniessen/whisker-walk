import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { addMouthDrips } from './gorgemouthdrips.js';

// Beauty GRG-3: light pools falling through the Gorge's cave mouths. One merged,
// non-casting, additive mesh with one small quad per mouth (GORGE_MOUTH_ARCHES:
// the corridors and the camp den): a warm pool of daylight on the ground where the
// opening meets the gorge floor, spilling a little way in, then a faint cool fade
// toward the dark. It reads, from the walking camera, as a bright doorway into
// shade. Day-weighted (full on a clear day, dim at dusk, none at night), breathing
// slowly, and held still under reduced motion. Pure vertex colour, no random
// numbers at all, no collider, nothing the arches, corridors or crevices own.

export const POOL = Object.freeze({
  maxHalf: 3, widthShare: 0.85, lift: 0.04, opacity: 0.42, breathe: 0.1, rate: 0.3,
  // rows from deep inside to open ground: [w (m along the normal), brightness, hex]
  rows: Object.freeze([[-1.6, 0.3, 0x6a86b0], [-0.25, 1, 0xffe2a0], [1.0, 0.8, 0xffe2a0], [2.4, 0, 0xffe2a0]]),
});
export const POOL_TRIS_PER_MOUTH = 12;
const DUSK_WEIGHT = 0.3, WET_WEIGHT = 0.5;

/** @typedef {{ dusk?: boolean, night?: boolean, reducedMotion?: boolean, weather?: { condition?: string } | null }} MouthLightCtx */

// 1 on a clear day, dim at dusk, 0 at night, half under rain or cloud.
export function mouthLightWeight(/** @type {MouthLightCtx} */ ctx = {}) {
  if (ctx.night) return 0;
  if (ctx.dusk) return DUSK_WEIGHT;
  return (ctx.weather?.condition ?? 'clear') === 'clear' ? 1 : WET_WEIGHT;
}

// The pool's opacity at time t: its drawn strength times the day weight, breathing a little unless motion is reduced.
export function mouthLightOpacity(/** @type {number} */ t, /** @type {number} */ weight, /** @type {boolean} */ reducedMotion) {
  const breath = reducedMotion ? 1 : 1 - POOL.breathe + POOL.breathe * (0.5 + 0.5 * Math.sin(t * POOL.rate));
  return POOL.opacity * weight * breath;
}

// The pool's centre and half-width for one mouth record (the centre lies on the open-ground side of the mouth).
export function mouthPoolFrame(/** @type {{ x: number, z: number, nx: number, nz: number, half: number }} */ a) {
  const w = (POOL.rows[0][0] + POOL.rows[POOL.rows.length - 1][0]) / 2;
  return { cx: a.x + a.nx * w, cz: a.z + a.nz * w, half: Math.min(POOL.maxHalf, a.half * POOL.widthShare) };
}

/** @typedef {{ x: number, z: number, y: number, nx: number, nz: number, half: number }} Arch */

function poolGeometry(/** @type {readonly Arch[]} */ arches, /** @type {(x: number, z: number) => number} */ groundY) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  for (const a of arches) {
    const { half } = mouthPoolFrame(a);
    const lx = -a.nz, lz = a.nx;
    const grid = POOL.rows.map(([w, k, hex]) => [-half, 0, half].map((u, i) => {
      const x = a.x + lx * u + a.nx * w, z = a.z + lz * u + a.nz * w;
      // inside, the corridor floor is the mouth's own level; out front the ground, unless it is a rock
      let y = a.y;
      if (w >= 0) { const g = groundY(x, z); if (Math.abs(g - a.y) < 0.1) y = g; }
      c.setHex(hex).multiplyScalar(k * (i === 1 ? 1 : 0));
      return [x, y + POOL.lift, z, c.r, c.g, c.b];
    }));
    const put = (/** @type {number[]} */ v) => { pos.push(v[0], v[1], v[2]); col.push(v[3], v[4], v[5]); };
    for (let r = 0; r < grid.length - 1; r++) {
      for (let i = 0; i < 2; i++) {
        const p = grid[r][i], q = grid[r][i + 1], s = grid[r + 1][i], t = grid[r + 1][i + 1];
        for (const v of [p, s, q, q, s, t]) put(v);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// addMouthLight(scene, arches, ground) -> { mesh, wrap(life, ctx) }: the mesh joins the scene (one draw),
// and wrap() adds the day weight and the breathing to the walk's area life.
export function addMouthLight(/** @type {THREE.Object3D} */ scene, /** @type {readonly Arch[]} */ arches, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {unknown} */ quality = 'high') {
  const mesh = withLocalUuids('gorge-uuids-mouthlight', () => {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: POOL.opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const m = new THREE.Mesh(poolGeometry(arches, (x, z) => ground.y(x, z)), mat);
    m.name = 'gorge:mouthLight';
    m.renderOrder = 2;
    m.frustumCulled = false;
    Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
    return m;
  });
  scene.add(mesh);
  const drips = addMouthDrips(scene, arches, ground, quality); // GRG-4 (gorgemouthdrips.js)
  const mat = /** @type {THREE.MeshBasicMaterial} */ (mesh.material);
  return {
    mesh, drips,
    /** @template {{ update: Function }} L @param {L} life @param {MouthLightCtx} ctx @returns {L} */
    wrap(life, ctx = {}) {
      const weight = mouthLightWeight(ctx);
      mesh.visible = weight > 0;
      mat.opacity = mouthLightOpacity(0, weight, true);
      drips?.set(weight, 0, true);
      const update = life.update;
      life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) => {
        if (weight > 0 && !ctx.reducedMotion && typeof t === 'number') { mat.opacity = mouthLightOpacity(t, weight, false); drips?.set(weight, t, false); }
        return update.call(life, dt, t, ...rest);
      };
      return life;
    },
  };
}
