// =============================================================================
// LIVELY: ONE WORLD CAT. A place's own cats (a shop cat asleep in the sun, a cat on a roof) are the game's real cat (cat/model.js buildCat, the simple build the
// strays wear) posed by the game's own animator (cat/animator.js animateCat): she breathes, blinks, moves her tail, looks at the player's cat, and answers a hello
// (she sits up and lifts her head when the player's cat comes close). Her modes: 'sit', 'loaf' (folded, eyes open), 'sleep' (folded, eyes shut) and 'walk'.
// One small belonging is hers (catBelonging: a bowl, a cushion or a ball of yarn), which the place stands beside her home.
// Far away (FAR metres and more) she is not posed at all: the last frame stands, so a crowd of place cats costs nothing out of sight.
// Lazy: only a world's life stage imports this. Draws no random number and reads no clock.
// =============================================================================
import { buildCat } from '../../cat/model.js';
import { animateCat } from '../../cat/animator.js';
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';

/** @typedef {{ eyes: string, base: number, belly: number, accent: number, scale?: number, [k: string]: unknown }} CatCoat */
/** @typedef {'sit' | 'loaf' | 'sleep' | 'walk'} CatMode */

export const WORLD_CAT = Object.freeze({ NOTICE: 6, HELLO: 2.2, FAR: 30, TURN: 0.8 });

/** A coat row (the stray homes' shape, snowvillestrays.js): the breed whose eyes she borrows, then the base, belly and accent colours. */
export const coat = (/** @type {string} */ eyes, /** @type {number} */ base, /** @type {number} */ belly, /** @type {number} */ accent, extra = {}) => Object.freeze({ eyes, base, belly, accent, scale: 1, ...extra });

const ANIM = /** @type {Record<CatMode, string>} */ ({ sit: 'perch', loaf: 'nap', sleep: 'nap', walk: 'follow' });
const LOAF_LID = { s: 0, last: NaN, on: false, lid: 0.85, loaf: true }; // the animator's nap reads userData.knead.lid as how far up the lids are: a loaf is a nap with her eyes open

/** Her one small belonging, one mesh: a 'bowl', a 'cushion' or a 'ball' (of yarn), in `hex`. The caller stands it by her home. */
export function catBelonging(/** @type {'bowl' | 'cushion' | 'ball'} */ kind, /** @type {number} */ hex) {
  const geo = kind === 'bowl' ? new THREE.CylinderGeometry(0.12, 0.08, 0.06, 10) : kind === 'cushion' ? new THREE.CylinderGeometry(0.3, 0.32, 0.07, 10) : new THREE.IcosahedronGeometry(0.07, 1);
  geo.translate(0, kind === 'ball' ? 0.07 : 0.035, 0);
  const m = new THREE.Mesh(geo, litMaterial(hex, { roughness: 0.9 }));
  m.name = `lively:belonging:${kind}`;
  Object.assign(m.userData, { noMerge: true, noCast: true });
  return m;
}

/** @param {{ name: string, coat: CatCoat, seed?: number, reducedMotion?: boolean, notice?: number }} o */
export function createWorldCat(o) {
  const root = buildCat(o.coat.eyes, undefined, { simple: true, style: o.coat });
  root.name = o.name;
  root.userData.blinkSeed = o.seed ?? 0;
  root.userData.lively = true;
  const still = !!o.reducedMotion, near = o.notice ?? WORLD_CAT.NOTICE;
  let hello = 0, heading = 0;
  return {
    root,
    /** Poses her at (x, y, z) facing `yaw`, in `mode` at `speed` m/s, turned toward `cat` (the player's) when it is near. Returns how much she noticed it (0..1). */
    pose(/** @type {number} */ t, /** @type {{ x: number, y: number, z: number, yaw: number }} */ at, /** @type {CatMode} */ mode, speed = 0, /** @type {{ x: number, z: number } | null | undefined} */ cat = null) {
      root.position.set(at.x, at.y, at.z);
      const d = cat ? Math.hypot(cat.x - at.x, cat.z - at.z) : Infinity;
      if (d > WORLD_CAT.FAR && root.userData.posed) { root.rotation.y = at.yaw; return 0; }
      root.userData.posed = true;
      const w = d < near ? 1 - d / near : 0;
      // the hello: a sleeping cat only lifts her head in spirit (she stays asleep); a sitting, loafing or walking one sits up and looks
      hello = mode !== 'sleep' && d < WORLD_CAT.HELLO ? 1 : Math.max(0, hello - 0.02);
      const toward = cat && w > 0 ? Math.atan2(cat.x - at.x, cat.z - at.z) : at.yaw;
      let dy = toward - at.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      heading = at.yaw + dy * Math.min(1, w * WORLD_CAT.TURN + hello * 0.4);
      root.rotation.y = heading;
      const anim = hello > 0.5 ? 'requestPet' : ANIM[mode];
      if (mode === 'loaf' && anim === 'nap') root.userData.knead = LOAF_LID; else if (root.userData.knead === LOAF_LID) root.userData.knead = undefined;
      animateCat(root, anim, still ? 0 : t, mode === 'walk' && !still ? speed : 0, still);
      return Math.max(w, hello);
    },
    dispose() { root.parent?.remove(root); }, // detached only, as the strays are: buildCat shares its geometries between cats
  };
}
