// =============================================================================
// BONEBROOK VALLEY, THE BIG PLANTS (beauty pass). What a warm Late-Jurassic river valley truly grows tall: tree ferns (a fibrous trunk, a wide rosette of arching fronds at the top) and, on the valley's
// edges, araucaria-like conifers (a straight trunk, tiers of drooping needled boughs). They stand where the plan already put its 22 trunks (bonebrookplan.js treeFerns: the colliders and the open
// meadows stay as they were), now in several ages: young ones with a short trunk and a low, wide crown, old ones tall and leaning a little. The crowns are the shared nature kit's (docs/nature-kit/plants.md:
// makeFern at tree size, makeTreeCrown 'conifer'), two instanced draws that sway in the wind; the tree fern's trunk (the kit has none: its fern is a ground plant) is drawn here, bent and banded, merged by the
// stage's kit. Seeded only (hash01 of the spot); no random number; reduced motion holds the still frame (the kit does that); LOW draws about half (the kit), LITE nothing.
// Part of the lazy stage (bonebrookstageb.js loads it); the life (bonebrooklife.js) owns the moving crowns.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { treeFerns } from './bonebrookplan.js';
import { makeFern, makeTreeCrown } from './natureplant.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/** @typedef {{ x: number, z: number, kind: 'fern' | 'conifer', trunk: number, lean: [number, number], crown: number, yaw: number, tone: number }} BigPlant */

const FERN_GREENS = [0x5aa84e, 0x69b552, 0x76bd58, 0x5fae55], CONIFER_GREENS = [0x2c6a48, 0x3a7a4c, 0x2f6642];

/** Every big plant: the plan's 22 spots, a fifth of them (the ones at the valley's edge) conifers, the rest tree ferns of all ages (a trunk of 0.9 to 3.9 m, a crown of 2.2 to 3.9 m of frond). */
export function bigPlants() {
  return /** @type {BigPlant[]} */ (treeFerns().map((t) => {
    const a = hash01(t.x, t.z, 3), b = hash01(t.x, t.z, 5), c = hash01(t.x, t.z, 9), conifer = t.hue > 0.8;
    const trunk = conifer ? 0 : 0.9 + a * a * 3 + b * 0.3; // (more young ones than old ones)
    const ang = c * 6.283, leanLen = trunk * (0.04 + b * 0.07);
    return { x: t.x, z: t.z, kind: conifer ? 'conifer' : 'fern', trunk, lean: /** @type {[number, number]} */ ([Math.cos(ang) * leanLen, Math.sin(ang) * leanLen]), crown: conifer ? 1.05 + a * 0.6 : 3.0 + (0.9 + t.s * 0.4) * (0.6 + 0.4 * (trunk / 3.9)) + b * 0.4, yaw: c * 6.283, tone: a - 0.5 };
  }));
}

/** A tapering rod from a to b, 6 sided and open at the ends. */
function rod(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r0, /** @type {number} */ r1) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), 7, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** The tree ferns' trunks: dark fibrous stems that flare at the foot, lean a little and are banded where old frond bases fell (three pieces, each a shade apart; no rings or collars). */
export function drawTrunks(/** @type {(key: string, geo: THREE.BufferGeometry, hex: number, tone?: number) => void} */ put) {
  for (const p of bigPlants()) {
    if (p.kind !== 'fern') continue;
    const r0 = 0.2 + p.trunk * 0.03, rTop = r0 * 0.62;
    const at = (/** @type {number} */ t) => [p.x + p.lean[0] * t * t, p.trunk * t, p.z + p.lean[1] * t * t];
    const cuts = [0, 0.34, 0.68, 1];
    for (let i = 0; i < 3; i++) {
      const rr = (/** @type {number} */ t) => r0 * (1.22 - 0.22 * Math.min(1, t * 4)) + (rTop - r0) * t; // (a little wider at the foot)
      put('trunks', rod(at(cuts[i]), at(cuts[i + 1]), rr(cuts[i]), rr(cuts[i + 1])), 0x6e5034, p.tone * 0.5 + (i - 1) * 0.12);
    }
  }
}

/**
 * The moving crowns: tree-fern rosettes on the trunks' tops and conifers, two instanced draws. `tier` and `reducedMotion` as the kit takes them.
 * @param {{ scene: THREE.Object3D, tier?: TierLike, reducedMotion?: boolean }} ctx
 */
export function createBigPlants(ctx) {
  const all = bigPlants();
  // two rosettes a crown: the big one, and a smaller one turned half a frond's gap and set a little lower, so the crown has depth and no gaps
  const crowns = all.filter((p) => p.kind === 'fern').flatMap((p) => [{ x: p.x + p.lean[0], z: p.z + p.lean[1], y: p.trunk - 0.1, scale: p.crown, yaw: p.yaw }, { x: p.x + p.lean[0], z: p.z + p.lean[1], y: p.trunk - 0.32, scale: p.crown * 0.78, yaw: p.yaw + 0.35 }]);
  const trees = all.filter((p) => p.kind === 'conifer').map((p) => ({ x: p.x, z: p.z, scale: p.crown, yaw: p.yaw }));
  const base = { tier: ctx.tier, reducedMotion: ctx.reducedMotion };
  const ferns = makeFern({ ...base, placements: crowns, colours: FERN_GREENS, seed: 41, frond: 0x62ac4c });
  const conifers = makeTreeCrown({ ...base, kind: 'conifer', placements: trees, colours: CONIFER_GREENS, seed: 43, trunk: 0x5a4632 });
  for (const m of [ferns, conifers]) { m.object.name = 'bonebrook:big-plants'; ctx.scene.add(m.object); }
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { ferns.update(t, cat); conifers.update(t, cat); },
    /** Triangles drawn per tier (the tests read it). */
    stats: () => ({ ferns: ferns.stats, conifers: conifers.stats }),
    dispose() { for (const m of [ferns, conifers]) { ctx.scene.remove(m.object); m.dispose(); } },
  };
}
