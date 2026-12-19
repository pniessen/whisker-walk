// ANDEAN TERRACES: THE MIST (slice 1). Two layers of soft points drifting sideways across the steps: a low one a little below the terrace she stands on, and a thin one above it, so the view is clouds
// beneath her and thin air around her (design section 3). Pooled Points, no triangle and no mesh of its own to cast a shadow; fog: true, depthWrite: false. Seeded (no Math.random) and reads no clock
// (the walk's dt arrives in update). Reduced motion stands the mist still and the layers keep their first height; the lower tiers draw half. Never rain, never dark: it is only a light haze.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import * as P from './terracesplan.js';

const REACH = 36; // the mist fills a box this far either side of the cat (wrapped round her, so it never runs out and is always about her)
const CLEAR = 9; // metres: the mist keeps this far from the cat, and so from her camera
const GROUND = P.createTerracesGround();
const lowTier = (/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ tier) => !!tier && (tier.name === 'low' || tier.name === 'lite' || tier.shadows === false || (tier.rung ?? 0) >= 3);

/** One soft round puff, painted once (no canvas under test: then the points are plain squares and nothing is drawn wrong). */
function puffTexture() {
  const cv = globalThis.document?.createElement?.('canvas');
  if (!cv?.getContext?.('2d')) return null;
  cv.width = cv.height = 64;
  const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** `v` brought into the box of half-width REACH round `c` (pure). */
const wrap = (/** @type {number} */ v, /** @type {number} */ c) => ((((v - c + REACH) % (2 * REACH)) + 2 * REACH) % (2 * REACH)) - REACH + c;

/** The layers' height for a cat standing at ground height `y`: the low layer under her terrace, the thin one over it. */
export const layerHeights = (/** @type {number} */ y) => Object.freeze({ low: y - P.MIST.low.below, high: y + P.MIST.high.above });

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number } | null, reducedMotion?: boolean }} opts */
export function createTerracesMist({ scene, tier = null, reducedMotion = false }) {
  const half = lowTier(tier);
  const tex = puffTexture();
  const group = new THREE.Group();
  group.name = 'terraces:mist';
  const rng = mulberry32(0x6d697374); // 'mist'
  /** @param {typeof P.MIST.low | typeof P.MIST.high} spec @param {string} name */
  const makeLayer = (spec, name) => {
    const n = half ? Math.ceil(spec.count / 2) : spec.count;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (rng() * 2 - 1) * REACH; pos[i * 3 + 2] = (rng() * 2 - 1) * REACH; ph[i] = rng() * 6.28; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: spec.size, map: tex, transparent: true, opacity: spec.opacity, depthWrite: false, fog: true, sizeAttenuation: true });
    const points = new THREE.Points(geo, mat);
    points.name = `terraces:mist:${name}`;
    points.frustumCulled = false;
    points.castShadow = false;
    points.receiveShadow = false;
    Object.assign(points.userData, { noMerge: true, noCast: true, noContactShadow: true });
    group.add(points);
    return { n, pos, ph, geo, mat, points, y: 0 };
  };
  const low = makeLayer(P.MIST.low, 'low'), high = makeLayer(P.MIST.high, 'high');
  scene.add(group);
  let T = 0, disposed = false, first = true;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const gy = cat ? Math.max(0, GROUND.y(cat.x, cat.z)) : 0;
    const want = layerHeights(gy);
    // the layers ease to her terrace's height (a metre a second at most), so a flight of stairs never makes the mist jump
    if (first || reducedMotion) { low.y = want.low; high.y = want.high; first = false; } else {
      const k = Math.min(1, Math.min(dt, 0.1));
      low.y += Math.max(-k, Math.min(k, want.low - low.y));
      high.y += Math.max(-k, Math.min(k, want.high - high.y));
    }
    if (!reducedMotion) T += Math.min(dt, 0.1);
    const cx = cat?.x ?? 0, cz = cat?.z ?? 0;
    for (const [L, speed] of /** @type {const} */ ([[low, 1], [high, 0.7]])) {
      const p = L.pos;
      for (let i = 0; i < L.n; i++) {
        const x = wrap(p[i * 3] + (reducedMotion ? 0 : P.MIST.drift * speed * Math.min(dt, 0.1)), cx);
        const z = wrap(p[i * 3 + 2], cz);
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        // a puff never drifts in over her camera: inside CLEAR it is pushed out to the ring (a near puff is as wide as the screen)
        p[i * 3] = d < CLEAR ? cx + (d > 1e-6 ? (dx / d) * CLEAR : CLEAR) : x;
        p[i * 3 + 2] = d < CLEAR && d > 1e-6 ? cz + (dz / d) * CLEAR : z;
        p[i * 3 + 1] = L.y + 0.45 * Math.sin(T * 0.25 + L.ph[i]); // a slow swell
      }
      L.geo.attributes.position.needsUpdate = true;
    }
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ low: low.n, high: high.n, lowY: low.y, highY: high.y }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const L of [low, high]) { L.geo.dispose(); L.mat.dispose(); }
      tex?.dispose();
    },
  };
}
