// =============================================================================
// SUNREED, the water and the weather (a beauty pass). The river is the biggest thing in every view that looks east, and it was one flat grey-green sheet with three pale bands. What really lies on the
// Nile at dawn is wind-ruffled water: long light streaks and darker troughs where a breeze touches it, a damp dark bank, a few broken wisps where the water meets the reed bank. Two draw calls:
//   - the SHORE: the shared nature kit's makeShoreline (src/world/naturewater.js), on the river's west bank only (a second, invisible water record covers the far edges so the kit paints no shore in
//     mid-river), tinted for the dawn: a damp bank at the foot of the reeds and short wisps of pale foam;
//   - the RIPPLES (written here: the kit has rings from a touch, not a breeze's streaks): about 150 slim lens-shaped streaks lying on the water, longer and broader the farther they are, the lighter ones
//     with a bright crest, the darker ones a trough; they slide slowly north with the river's current (the Nile runs north) and breathe. Their tips are the water's own colour, so they have no outline.
// Everything is seeded (hash01), clock-driven by the life's T, lit by the dawn like the water under it, with no light, collider or Points. LOW draws half, LITE none, reduced motion holds one still frame.
// Part of the lazy stage (sunreedlife.js builds it).
// =============================================================================

import * as THREE from 'three';
import { makeShoreline } from './naturewatershore.js';
import { tierOf, nothing, liveMesh, paintMaterial, rgbOf, inspect } from './naturewatercore.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';

const WATER = 0x93a79c; // the river's own colour (sunreedparts.js drawWater)
const CREST = Object.freeze([0xc6d6c4, 0xc0d0bc, 0xcdd4b8]); // a streak of dawn light on the ruffled water
const TROUGH = Object.freeze([0x7a9086, 0x728a82, 0x7f9288]); // the shadow side of a ruffle
const Y = 0.058; // above the water (0.03) and its bands (0.04), below the jetty decks
const COUNT = 150, VERTS = 8, TRIS = 8;
const X0 = 32, X1 = 58, Z0 = P.RIVER.minZ + 1, Z1 = P.RIVER.maxZ - 1, SPAN = Z1 - Z0; // the strip the streaks lie in (the river from just off the bank to near the far shore)
const FLOW = 0.22; // metres a second, to the north (-z)
const STILL_T = 3.1;

/** True where a streak may lie: off the three jetties (decks, with room) and the posts beside them. */
export const streakOk = (/** @type {number} */ x, /** @type {number} */ z) => !P.RIVER.decks.some((d) => x > d.minX - 1.2 && x < d.maxX + 1.2 && z > d.minZ - 1.8 && z < d.maxZ + 1.8);

/** Where every streak starts (pure: same seed, same river): x, z, yaw, length, half-width, crest (1) or trough (0), a phase, a colour pick. */
export function streakPlan(seed = 1) {
  const out = [];
  for (let i = 0, tries = 0; out.length < COUNT && tries < COUNT * 8; tries++, i++) {
    const u = hash01(i, seed, 31), x = X0 + (X1 - X0) * u ** 1.5, z = Z0 + SPAN * hash01(i, seed, 32);
    if (!streakOk(x, z)) continue;
    const far = (x - 22) / 36, across = false; // none lie across the current (they read as floating paper)
    const len = (1.6 + 4.2 * far) * (0.7 + 0.6 * hash01(i, seed, 34)) * (across ? 0.55 : 1);
    out.push({ x, z, yaw: (across ? Math.PI / 2 : 0) + (hash01(i, seed, 35) - 0.5) * 0.5, len, half: (0.2 + 0.55 * far) * (0.8 + 0.5 * hash01(i, seed, 36)), crest: hash01(i, seed, 37) < 0.6, phase: hash01(i, seed, 38) * 6.28, pick: Math.floor(hash01(i, seed, 39) * 3) });
  }
  return out;
}

/** The river's life: the bank's damp and foam (the kit) and the wind's streaks (here). */
export function createSunreedWater(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const tier = tierOf({ tier: ctx.tier }), reducedMotion = !!ctx.reducedMotion;
  if (tier === 'lite') { const none = nothing('sunreed:water'); return { object: none.object, shore: none, info: () => ({ triangles: 0, drawCalls: 0 }), update() {}, dispose() {} }; }
  const river = { id: 'river', kind: /** @type {const} */ ('rect'), minX: P.RIVER.minX, maxX: P.FAR_BANK.minX, minZ: P.RIVER.minZ, maxZ: P.RIVER.maxZ, decks: P.RIVER.decks };
  const cover = { id: 'cover', kind: /** @type {const} */ ('rect'), minX: P.RIVER.minX + 0.6, maxX: 200, minZ: -200, maxZ: 200, decks: [] }; // hides the river's other edges from the kit
  const shore = makeShoreline({ seed: 23, tier: ctx.tier, reducedMotion, waters: [river, cover], ids: ['river'], y: 0.03, ground: 0.012, water: WATER, light: 0xf2dcc0, wet: 0x4a5532, strength: 0.4 });

  const plan = streakPlan(1), n = tier === 'low' ? Math.ceil(plan.length / 2) : plan.length;
  const idx = new Uint32Array(COUNT * TRIS * 3);
  for (let s = 0; s < COUNT; s++) {
    const v = s * VERTS, t = s * TRIS * 3; // vertices: 0 tip, 1-3 left/centre/right near, 4-6 left/centre/right far, 7 tip
    idx.set([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 7, 5, 4, 7, 6, 5].map((k) => v + k), t);
  }
  const mat = paintMaterial({ doubleSide: true });
  const live = liveMesh(COUNT * VERTS, idx, mat, false, 'sunreed:ripples');
  const base = rgbOf(WATER), crest = CREST.map(rgbOf), trough = TROUGH.map(rgbOf);
  // the colours never change: write them once (tips the water's own colour, the middle line the crest or the trough, the sides half way)
  for (let s = 0; s < n; s++) {
    const p = plan[s], mid = (p.crest ? crest : trough)[p.pick];
    for (let k = 0; k < VERTS; k++) {
      const tip = k === 0 || k === 7, centre = k === 2 || k === 5, c = tip ? base : centre ? mid : base.map((b, i) => b + (mid[i] - b) * 0.12);
      live.colors.set(c, (s * VERTS + k) * 3);
    }
  }
  live.geometry.setDrawRange(0, n * TRIS * 3);
  live.mesh.name = 'sunreed:ripples';
  shore.object.userData.noMerge = true;
  ctx.scene.add(live.mesh, shore.object);

  function update(/** @type {number} */ t) {
    const T = reducedMotion ? STILL_T : t;
    for (let s = 0; s < n; s++) {
      const p = plan[s], breathe = reducedMotion ? 1 : 0.88 + 0.12 * Math.sin(T * 0.6 + p.phase);
      let z = ((p.z - Z0 - FLOW * T) % SPAN + SPAN) % SPAN + Z0; // slides north and comes round again at the river's south end
      const edge = Math.min(1, (z - Z0) / 3, (Z1 - z) / 3), w = p.half * breathe * (edge < 1 ? Math.max(0, edge) : 1); // (it grows in and out over the last 3 m, so nothing pops)
      if (!(w > 0)) z = Z0;
      const sx = Math.sin(p.yaw), cx = Math.cos(p.yaw), hl = p.len / 2; // the streak's axis (sx, cx) in (x, z); its side is (cx, -sx)
      const set = (/** @type {number} */ k, /** @type {number} */ along, /** @type {number} */ side) => live.positions.set([p.x + sx * along + cx * side, Y, z + cx * along - sx * side], (s * VERTS + k) * 3);
      const bend = p.len * 0.04; // a slight bow, so no two are a ruler's line
      set(0, -hl, 0); set(7, hl, 0);
      for (const [k0, along, ww] of [[1, -hl * 0.42, 0.75], [4, hl * 0.42, 0.75]]) { set(k0, along, -w * ww + bend); set(k0 + 1, along, bend); set(k0 + 2, along, w * ww + bend); }
    }
    live.touch();
  }
  update(0);
  return {
    object: live.mesh, shore,
    /** Triangles and draw calls this pass added. */
    info: () => ({ triangles: n * TRIS + inspect(shore.object).tris, drawCalls: 1 + inspect(shore.object).draws }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { shore.update(t, cat); update(t); },
    dispose() { shore.dispose(); ctx.scene.remove(live.mesh, shore.object); live.geometry.dispose(); mat.dispose(); },
  };
}
