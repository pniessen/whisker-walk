// ALPINE VILLAGE: FIREWOOD STACKED AGAINST THE CHALETS' SIDE WALLS. One neat pile on the outer side of each of the six chalets: three short rows of round pale log ends facing out, about 1.8 m long and 0.85 m high,
// with a dark bark core behind the ends and a pale ring in each. Look only: ONE merged non-casting mesh (one draw), no collider (every log is inside the chalet's 3.6 m circle), no light, no words, no random draw
// (hash01 of the place), nothing moves, so reduced motion shows the same frame. LOW keeps the piles at every other chalet (half the logs), LITE (bare, rung 7 or more) none. No snow: the sky is always bright.
// Part of the lazy stage (alpinestageb.js wraps the life slot with addWoodpiles); nothing here runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { slopeY } from './alpinevillageplan.js';
/** @typedef {ReturnType<typeof import('./alpinelife.js').createAlpineLife>} AlpineLife */

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const PILE = Object.freeze({ wall: 3.2, outer: 3.45, r: 0.15, pitch: 0.3, rowRise: 0.26, base: 0.17, rowsOf: Object.freeze([6, 5, 6]) });
const ENDS = [0xe6cb98, 0xdcbd84, 0xd2b078], RING = 0xa06c38, BARK = 0x6e4c32;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function woodpileLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The piles, as plain numbers: which side of each chalet (outward from the village's middle), where every log end is (x, z across the wall, y over the pile's base). */
export function woodpilePlan(/** @type {readonly { x: number, z: number }[]} */ chalets, level = 'high') {
  if (level === 'lite') return [];
  return chalets.flatMap((h, i) => {
    if (level === 'low' && i % 2 === 1) return [];
    const side = h.x < 0 ? -1 : 1;
    const logs = PILE.rowsOf.flatMap((n, k) => Array.from({ length: n }, (_, j) => ({
      x: side * (PILE.outer - hash01(h.x + j, h.z + k, 91) * 0.05), // the ends stand a little uneven, never past the outer line
      y: PILE.base + k * PILE.rowRise,
      z: (j - (n - 1) / 2) * PILE.pitch,
      end: Math.floor(hash01(h.x + j, h.z + k, 92) * 3),
    })));
    return [{ i, chalet: h, side, logs }];
  });
}

/** The merged geometry of the piles (vertex colours, one mesh): each log end is a pale hexagon with a darker ring, over a bark core, tilted to follow the slope. */
export function woodpileGeometry(/** @type {ReturnType<typeof woodpilePlan>} */ plan) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const p of plan) {
    const { x, z } = p.chalet, s = p.side, top = PILE.base + (PILE.rowsOf.length - 1) * PILE.rowRise + PILE.r - 0.04;
    const local = [K.paint(K.place(new THREE.BoxGeometry(PILE.outer - 0.04 - PILE.wall, top + 0.3, PILE.pitch * PILE.rowsOf[0] - 0.1), s * (PILE.wall + PILE.outer - 0.04) / 2, (top - 0.3) / 2, 0), BARK, hash01(x, z, 93) - 0.5)];
    for (const l of p.logs) {
      local.push(K.paint(K.place(new THREE.CircleGeometry(PILE.r, 8), l.x, l.y, l.z, { yaw: s * Math.PI / 2 }), ENDS[l.end], 0));
      local.push(K.paint(K.place(new THREE.CircleGeometry(PILE.r * 0.55, 6), l.x + s * 0.006, l.y, l.z, { yaw: s * Math.PI / 2 }), RING, 0));
    }
    const g = mergeGeometries(local) ?? new THREE.BufferGeometry();
    for (const q of local) q.dispose();
    const run = slopeY(x, z + 0.9) - slopeY(x, z - 0.9);
    g.rotateX(-Math.atan2(run, 1.8)); // the lawn falls to the south (+z): the pile leans with it
    g.translate(x, slopeY(x, z) - 0.02, z);
    parts.push(g);
  }
  const out = parts.length ? mergeGeometries(parts) ?? new THREE.BufferGeometry() : new THREE.BufferGeometry();
  for (const g of parts) g.dispose();
  return out;
}

/** Adds the piles to a life object (alpinelife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addWoodpiles(/** @type {AlpineLife & { woodpiles?: THREE.Mesh }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx, /** @type {readonly { x: number, z: number }[]} */ chalets) {
  const plan = woodpilePlan(chalets, woodpileLevel(ctx?.tier));
  if (!plan.length || !life.group) return life;
  const geo = woodpileGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:woodpiles';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    woodpiles: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
