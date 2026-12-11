// The 3-D loading screen's kitten: the game's own kitten body (buildCat with kitten: true at kitten proportions, as the Mochi arc and the
// lighthouse kit use it), trotting in a step behind the player's cat and joining each ending. poseKitten is a pure function of the clock,
// like poseCat (splash3dposes.js): the kitten's z comes from where she stops (props.stop).
//   wave  sits beside her and waves a beat late     bat  watches, then pounces on the letter after she bats it, topples over, pops up
//   nap   trots up to her bed and curls up by it     fly  trots after the butterfly a few steps, turns round and comes back
import * as THREE from 'three';
import { buildCat } from '../cat/model.js';
import { kittenProportions } from '../kitten.js';
import { WALK, clamp01, ease, nearPaw, set } from './splash3dposes.js';
import { BED } from './splashbed.js';

export const BEHIND = 1.05; // m: how far behind her the kitten stops
const WALK_DELAY = 0.1; // s: the kitten sets off a moment after her

/** @param {object} style the kitten's look (kittenStyle in splash3d.js) @returns {THREE.Object3D} */
export function buildKitten(style) {
  const k = kittenProportions(buildCat('tabby', undefined, { style, kitten: true }));
  k.userData.idleSeed = 11;
  return k;
}

// A roll along the ground at kitten size (cat's tumble in splash3dposes.js, halved): onto its back, over, and onto its feet.
/** @param {THREE.Object3D} k @param {number} u */
function kitTumble(k, u) {
  const turn = -2 * Math.PI * ease(u), c = 0.075;
  k.rotation.z = turn;
  k.position.x += c * Math.sin(turn) - 0.07 * Math.sin(Math.PI * u);
  k.position.y += c * (1 - Math.cos(turn)) + 0.06 * Math.sin(Math.PI * u);
}

/**
 * Pose the kitten t seconds into the show. `st` is poseCat's Stage; `stop` is where she stops (props.stop). Sets position, rotation and pose.
 * @param {THREE.Object3D} k @param {import('./splash3dposes.js').Ending} ending @param {number} t @param {import('./splash3dposes.js').Stage} st @param {number} stop @param {boolean} [reduced]
 */
export function poseKitten(k, ending, t, st, stop, reduced = false) {
  k.position.setScalar(0); k.rotation.set(0, 0, 0);
  const dir = Math.sign(stop - st.startZ) || -1; // she walks this way along z; "behind" is the other
  const home = stop - dir * BEHIND;
  const first = st.startZ - dir * 0.3;
  const byBed = st.stopZ - dir * (BED.r + BED.tube + 0.2); // ending 'nap': snug against the outside of her bed
  if (reduced && ending === 'nap') { k.position.z = byBed; set(k, 'nap', t, 0, 0); k.rotation.y = Math.PI; return; } // already curled, as she is
  if (reduced) { k.position.z = home; set(k, 'requestPet', t, 0, 0); return; }
  const u = clamp01((t - WALK_DELAY) / WALK);
  if (t < WALK + WALK_DELAY) { k.position.z = first + (home - first) * ease(u); set(k, 'follow', t, 1.6 * (1 - 0.3 * ease(u)), 0); return; }
  const s = t - WALK; // seconds into the ending, as hers
  k.position.z = home;
  if (ending === 'wave') {
    set(k, 'requestPet', t, 0, 0);
    const p = clamp01((s - 1.1) / 0.3), down = 1 - clamp01((s - 2.35) / 0.3); // paw up at 1.4 (hers is at 1.05), waving until 2.35
    if (p > 0 && down > 0) {
      const leg = nearPaw(k);
      leg.rotation.x = 1.9 * ease(p) * down + 0.22 * Math.sin(s * 13) * down;
      leg.rotation.z = 0.2 * Math.sin(s * 13) * down;
    }
  } else if (ending === 'bat') {
    // she bats the letter at 1.25; the kitten crouches and wiggles, then pounces at 1.7 toward it, topples over, and pops up
    if (s < 0.9) set(k, 'requestPet', t, 0, 0);
    else if (s < 1.7) { set(k, 'stalk', t, 0, 0); k.rotation.y = 0.12 * Math.sin((s - 0.9) * 22) * clamp01((s - 1.0) / 0.1); }
    else if (s < 2.1) { const v = (s - 1.7) / 0.4; set(k, 'pounce', t, 0, v); k.position.z = home + dir * 0.3 * ease(v); k.position.y = 0.16 * Math.sin(Math.PI * v); }
    else if (s < 2.6) { const v = (s - 2.1) / 0.5; set(k, 'roll', t, 0, 0); k.position.z = home + dir * 0.3; kitTumble(k, v); }
    else { set(k, 'requestPet', t, 0, 0); k.position.z = home + dir * 0.3; k.position.y = 0.1 * Math.sin(Math.PI * clamp01((s - 2.6) / 0.25)); }
  } else if (ending === 'nap') {
    const m = clamp01((s - 0.8) / 0.9); // she is in the bed and circling when it sets off
    k.position.z = home + (byBed - home) * ease(m);
    if (m < 1) set(k, m > 0 ? 'follow' : 'requestPet', t, m > 0 ? 1.6 : 0, 0);
    else if (s < 1.95) set(k, 'requestPet', t, 0, 0);
    else { set(k, 'nap', t, 0, 0); k.rotation.y = Math.PI * ease(clamp01((s - 1.95) / 0.2)); }
    if (s >= 1.95) k.rotation.y = Math.PI; // she settles with her left side to the camera, as hers does
  } else { // fly: after the butterfly a few steps, then back
    const away = 0.45;
    if (s < 0.9) set(k, 'requestPet', t, 0, 0);
    else if (s < 1.7) { const v = ease((s - 0.9) / 0.8); k.position.z = home + dir * away * v; set(k, 'follow', t, 1.8, 0); k.position.y = 0.04 * Math.abs(Math.sin(s * 9)); }
    else if (s < 1.95) { k.position.z = home + dir * away; set(k, 'requestPet', t, 0, 0); k.rotation.y = Math.PI * ease((s - 1.7) / 0.25); }
    else if (s < 2.55) { const v = ease((s - 1.95) / 0.6); k.position.z = home + dir * away * (1 - v); set(k, 'follow', t, 1.8, 0); k.rotation.y = Math.PI; }
    else { k.position.z = home; set(k, 'requestPet', t, 0, 0); k.rotation.y = Math.PI * (1 - ease(clamp01((s - 2.55) / 0.3))); }
  }
}
