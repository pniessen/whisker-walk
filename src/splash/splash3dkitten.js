// The 3-D loading screen's kitten: the game's own kitten body (buildCat with kitten: true at kitten proportions, as the Mochi arc and the
// lighthouse kit use it), trotting in a step behind the player's cat and joining each ending. poseKitten is a pure function of the clock,
// like poseCat (splash3dposes.js): the kitten's z comes from where she stops (props.stop).
//   wave  sits beside her and waves a beat late     bat  watches, then pounces on the letter after she bats it, topples over, pops up
//   nap   shuffles up beside her bed and curls up   fly  trots after the butterfly a few steps, turns round and comes back
//   mouse sits well back, out of the mouse's way, watches, and gives a little hop when it reaches her head
import * as THREE from 'three';
import { buildCat } from '../cat/model.js';
import { kittenProportions } from '../kitten.js';
import { WALK, clamp01, ease, nearPaw, set } from './splash3dposes.js';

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
  // the nap: she walks to a step short of her bed (stop) and goes on into it. The chase: the mouse zigs back past her, so it keeps further off
  const home = stop - dir * (ending === 'nap' ? 0.9 : ending === 'mouse' ? 1.55 : BEHIND);
  const first = st.startZ - dir * (ending === 'mouse' ? 1.4 : 0.3);
  if (reduced) { k.position.z = home; set(k, 'requestPet', t, 0, 0); return; }
  const u = clamp01((t - WALK_DELAY) / WALK);
  if (t < WALK + WALK_DELAY) { k.position.z = first + (home - first) * ease(u); set(k, 'follow', t, 1.6 * (1 - 0.3 * ease(u)), 0); return; }
  const s = t - WALK; // seconds into the ending, as hers
  k.position.z = home;
  if (ending === 'wave') {
    set(k, 'requestPet', t, 0, 0);
    const p = clamp01((s - 0.65) / 0.3), down = 1 - clamp01((s - 1.9) / 0.3); // paw up at 0.65 (hers is at 0.35), waving until 1.9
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
    const side = st.stopZ - dir * 1.1; // up to her bed, outside the rim
    const m = clamp01((s - 0.9) / 0.7);
    k.position.z = home + (side - home) * ease(m);
    if (m < 1) set(k, m > 0 ? 'follow' : 'requestPet', t, m > 0 ? 1.2 : 0, 0);
    else if (s < 1.95) set(k, 'requestPet', t, 0, 0);
    else { set(k, 'nap', t, 0, 0); k.rotation.y = Math.PI * ease(clamp01((s - 1.95) / 0.2)); }
    if (s >= 1.95) k.rotation.y = Math.PI; // she settles with her left side to the camera, as hers does
  } else if (ending === 'mouse') {
    set(k, 'requestPet', t, 0, 0);
    k.position.y = 0.1 * Math.sin(Math.PI * clamp01((s - 2.25) / 0.3));
  } else { // fly: after the butterfly a few steps, then back
    const away = 0.45;
    if (s < 0.9) set(k, 'requestPet', t, 0, 0);
    else if (s < 1.7) { const v = ease((s - 0.9) / 0.8); k.position.z = home + dir * away * v; set(k, 'follow', t, 1.8, 0); k.position.y = 0.04 * Math.abs(Math.sin(s * 9)); }
    else if (s < 1.95) { k.position.z = home + dir * away; set(k, 'requestPet', t, 0, 0); k.rotation.y = Math.PI * ease((s - 1.7) / 0.25); }
    else if (s < 2.55) { const v = ease((s - 1.95) / 0.6); k.position.z = home + dir * away * (1 - v); set(k, 'follow', t, 1.8, 0); k.rotation.y = Math.PI; }
    else { k.position.z = home; set(k, 'requestPet', t, 0, 0); k.rotation.y = Math.PI * (1 - ease(clamp01((s - 2.55) / 0.3))); }
  }
}
