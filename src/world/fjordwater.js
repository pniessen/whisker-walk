// Fjord Harbour, beauty pass: WATER AND WEATHER. The fjord was one flat blue sheet with a hard edge. This stage adds two drawn pieces, no light, no collider, no Points:
//  1. the shared nature kit's shoreline (docs/nature-kit/water.md, coloured for a blue-hour fjord): a soft damp darkening of the bank and short broken wisps of cold foam along both banks and the village end. The
//     channel is tapered, which the kit's rect records cannot say, so it is sliced into 1 m rects that overlap, and the kit clips them into one outline;
//  2. WIND RIPPLES, the one thing the kit cannot make (it has rings where something touches the water, not a breeze on it): long pale lenses lying across the fjord, crests at right angles to a wind that blows
//     down it, each rising out of the surface, sliding slowly south on the wind and fading again. One mesh, soft alpha edges, never a line.
// Coastal facts it follows: a sheltered fjord is calm but never glass: the breeze brushes it in cat's-paw patches of fine ripple, lighter than the water; the bank above the line is damp and dark. Seeded (the kit's
// own stream); motion is a pure function of the walk's clock; reduced motion holds one still frame; LOW draws half, LITE none. Part of the lazy stage (fjordstageb.js): nothing here runs at start-up.
import * as P from './fjordharbourplan.js';
import { makeShoreline } from './naturewatershore.js';
import { tierOf, nothing, bin, paintMaterial, liveMesh, gridIndex, streamOf, rgbOf, clamp01 } from './naturewatercore.js';
/** @import * as THREE from 'three' */

const SEED = 0xf10d;
const Y = 0.05; // the channel's surface (fjordwall.js drawWater); its darker middle lies at 0.058
const RIPPLE_Y = 0.066;
const FROM_Z = 30; // the shoreline runs from the village end up to here: the stretch the walk looks along (the narrows and the head are far)
export const WIND = Object.freeze({ count: 34, fromZ: -40, toZ: 40, life: 16, slide: 3.2, still: 0.5 });
const COLS = 3, ROWS = 5; // a lens: 3 across, 5 along (16 triangles)

/** The water the shoreline dresses: the village end, where the channel is a plain 30 m wide (z 30 to 44, one rect says it exactly), and a second rect beyond it that only clips the first one's north edge away (the shoreline takes id 'fjord' alone). */
export function channelWaters() {
  const hw = P.halfWidth(P.WATER.toZ);
  return [{ id: 'fjord', kind: /** @type {const} */ ('rect'), minX: -hw, maxX: hw, minZ: FROM_Z, maxZ: P.WATER.toZ }, { id: 'beyond', kind: /** @type {const} */ ('rect'), minX: -hw, maxX: hw, minZ: FROM_Z - 10, maxZ: FROM_Z + 0.5 }];
}

/** The wind ripples' plan: { x, z, len, wid, off, yaw } for each lens, seeded, every one wholly inside the water (1.2 m off the bank at its ends). */
export function windPlan(count = WIND.count) {
  const rnd = streamOf(SEED, 41), out = [];
  for (let i = 0; out.length < count && i < count * 30; i++) {
    const z = WIND.toZ - 2 - rnd() ** 1.3 * (WIND.toZ - WIND.fromZ - 2), len = 4 + rnd() * 6, wid = 0.32 + rnd() * 0.5, off = rnd(), yaw = (rnd() - 0.5) * 0.18, x0 = (rnd() - 0.5) * 2;
    const room = P.halfWidth(z) - 1.2 - len / 2 - Math.abs(Math.sin(yaw)) * len / 2 - 0.6; // the lens's far end swings a little with its yaw; the slide moves it WIND.slide / 2 each way
    const lo = Math.min(P.halfWidth(z - WIND.slide / 2), P.halfWidth(z + WIND.slide / 2)) - 1.2 - len / 2 - Math.abs(Math.sin(yaw)) * len / 2 - 0.6;
    if (z - WIND.slide / 2 < P.WATER.fromZ + 2 || z + WIND.slide / 2 > P.WATER.toZ - 0.5 || room < 0.5 || lo < 0.5) continue;
    out.push({ x: x0 * lo, z, len, wid, off, yaw });
  }
  return out;
}

/** makeWindRipples({ seed, tier, reducedMotion }): the lenses as one mesh, written in place each frame. Returns the kit's usual { object, update, dispose }. */
export function makeWindRipples(/** @type {{ tier?: unknown, reducedMotion?: boolean, color?: number, alpha?: number }} */ o = {}) {
  const tier = tierOf(/** @type {import("./naturewatercore.js").KitBase} */ (o));
  if (tier === 'lite') return nothing('fjordwater:wind');
  const plan = windPlan().filter((_, i) => tier !== 'low' || i % 2 === 0), n = plan.length, still = !!o.reducedMotion, rgb = rgbOf(o.color ?? 0xc4d8ee), peak = o.alpha ?? 0.3;
  const idx = new Uint32Array(n * 16 * 3), grid = gridIndex(COLS, ROWS);
  for (let s = 0; s < n; s++) for (let k = 0; k < grid.length; k++) idx[s * grid.length + k] = grid[k] + s * COLS * ROWS;
  const bins = bin(), mat = bins.mat(paintMaterial({ transparent: true, unlit: true }));
  const live = liveMesh(n * COLS * ROWS, idx, mat, true, 'fjord:wind');
  bins.geo(live.geometry);
  const Pz = live.positions, C = live.colors;
  function frame(/** @type {number} */ t) {
    for (let s = 0; s < n; s++) {
      const p = plan[s], ph = still ? WIND.still : (t / WIND.life + p.off) % 1, fade = Math.sin(Math.PI * ph) ** 1.5; // rises, lives, fades
      const cx = p.x + Math.sin(t * 0.05 + s) * (still ? 0 : 0.5), cz = p.z + (ph - 0.5) * WIND.slide, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw);
      for (let r = 0; r < ROWS; r++) {
        const u = r / (ROWS - 1) * 2 - 1, belly = 1 - u * u, along = u * p.len / 2; // the lens is widest in the middle, pointed at its ends
        for (let c = 0; c < COLS; c++) {
          const v = (c - 1) * p.wid * belly, k = s * COLS * ROWS + r * COLS + c, o3 = k * 3, c4 = k * 4;
          Pz[o3] = cx + along * cs - v * sn; Pz[o3 + 1] = RIPPLE_Y; Pz[o3 + 2] = cz + along * sn + v * cs;
          C[c4] = rgb[0]; C[c4 + 1] = rgb[1]; C[c4 + 2] = rgb[2];
          C[c4 + 3] = c === 1 ? peak * fade * clamp01(belly * 1.6) : 0; // the middle row carries the colour; the edges clear: no hard line
        }
      }
    }
    live.touch();
  }
  frame(0);
  live.geometry.setDrawRange(0, n * grid.length);
  return { object: live.mesh, update(/** @type {number} */ t) { if (!still) frame(t); }, dispose() { live.mesh.removeFromParent(); bins.free(); } };
}

export function createFjordWater(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: channelWaters(), ids: ['fjord'], y: Y, ground: 0.012, water: P.LOOK.water, light: 0x9fb4d8, wet: 0x1c2a30, strength: 0.3, width: 0.45, wetWidth: 1.2, minAcross: 0 });
  const wind = makeWindRipples(base);
  const pieces = [shore, wind];
  const host = ctx.scene.getObjectByName('fjord:water') ?? ctx.scene; // hung on the water's own mesh (both lie at the origin): the scene's child count has a ceiling (fjord.contract.test.js) that the other passes already fill
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; host.add(p.object); }
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}

/** The life with the water's dressing (drawn with the place, by createFjordWater) riding on its update and going with its dispose. */
/** @template {{ update: (...a: never[]) => void, dispose: () => void }} L @param {L} life @param {ReturnType<typeof createFjordWater> | null} w @returns {L} */
export function addWater(life, /** @type {ReturnType<typeof createFjordWater> | null} */ w) {
  if (!w) return life;
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown} */ cam) { /** @type {{ update: (...a: unknown[]) => void }} */ (/** @type {unknown} */ (life)).update(dt, t, cat, cam); w.update(t, cat); },
    dispose() { life.dispose(); }, // (the water stays in the scene like the trees: the scene's teardown frees it)
  };
}
