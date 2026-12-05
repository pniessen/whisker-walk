// Pebble on Gull Rock: Biscuit and Pebble while the story runs, the basket on the line, and the haul home. Pebble is never an
// item of her mouth: "carry" lifts her, the cat looks at the gap and sets her down, so she can never be taken across.
import * as THREE from 'three';
import { animateCat } from '../../cat/animator.js';
import { TOP, NEAR_POST, FAR_POST, PEBBLE_AT, BISCUIT_AT, PORCH, SHOW_R, SEEN_R, PEBBLE_R, PULLS } from './spots.js';
import { basketAt } from './things.js';

const LIFT_S = 1.8;
const SLIDE = 0.55; // of the line each second
const WALK = 3; // m/s home at the end
const SNIFF_AT = Object.freeze({ x: -45.1, z: -30.8 }); // beside the basket at the rock's end
const OUT_AT = Object.freeze({ x: -39.6, z: -32 }); // where she hops out, by Biscuit

const yaw = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the model faces -z
const flat = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @typedef {'hidden' | 'wait' | 'torock' | 'sniff' | 'back' | 'blanket' | 'send' | 'climb' | 'ride' | 'out' | 'purr' | 'home' | 'over'} Phase */
/**
 * @param {import('../../types/placestory.js').StoryHost} host
 * @param {ReturnType<typeof import('./things.js').buildThings>} things
 * @param {{ mother: THREE.Object3D, kitten: THREE.Object3D }} cats
 * @param {{ sound: (name: string) => void, player?: { halt?(): void } | null, told: () => void }} on
 */
export function createRescue(host, things, { mother, kitten }, { sound, player = null, told }) {
  const ground = (/** @type {{ x: number, z: number }} */ p) => host.ground.y(p.x, p.z);
  const basket = new THREE.Vector3();
  let u = 0; // the basket: 0 on this side, 1 at the rock
  let goal = 0;
  let phase = /** @type {Phase} */ ('hidden'); // 'hidden': no line yet
  let at = 0; // seconds in the phase
  let t = 0;
  let pulls = 0;
  let lift = /** @type {{ t: number, x: number, z: number } | null} */ (null);
  let nosed = false;
  let asleep = host.step() >= 1; // on later walks she is napping in the sun until the cat comes near
  let mewIn = 2;
  const go = (/** @type {Phase} */ p) => { phase = p; at = 0; };

  kitten.position.set(PEBBLE_AT.x, TOP, PEBBLE_AT.z);
  kitten.rotation.set(0, yaw(PEBBLE_AT, NEAR_POST), 0);
  things.basket.visible = false;

  /** @param {THREE.Object3D} o @param {{ x: number, z: number }} to @param {number} speed @param {number} dt */
  function step(o, to, speed, dt) {
    const d = flat(o.position, to);
    if (d < 0.05) return false;
    const k = Math.min(1, (speed * dt) / d);
    o.rotation.y = yaw(o.position, to);
    o.position.x += (to.x - o.position.x) * k;
    o.position.z += (to.z - o.position.z) * k;
    o.position.y = ground(o.position);
    return true;
  }

  // Biscuit: at the lip, watching the rock and now and then pawing at the old post (world/lighthousecats.js animates her
  // while userData.jobHeld, as an adopted actor).
  function biscuit() {
    mother.userData.jobHeld = true;
    if (phase === 'home' || phase === 'over') return;
    mother.userData.jobSpeed = 0;
    const paw = (phase === 'hidden' || phase === 'wait') && t % 5 > 3.4;
    const nudge = paw && !host.reducedMotion ? 0.1 * Math.max(0, Math.sin(t * 9)) : 0;
    const look = paw ? NEAR_POST : phase === 'sniff' || phase === 'blanket' ? PORCH : phase === 'ride' || phase === 'out' || phase === 'purr' ? basket : PEBBLE_AT;
    mother.position.set(BISCUIT_AT.x, TOP, BISCUIT_AT.z);
    mother.rotation.y = yaw(BISCUIT_AT, look);
    if (nudge) mother.position.z += nudge;
    if (paw) animateCat(mother, 'stalk', t, 0, host.reducedMotion);
  }

  // Pebble: where she is and what she does, by the phase.
  function pebble(/** @type {number} */ dt, /** @type {THREE.Vector3} */ catPos) {
    let pose = /** @type {'requestPet' | 'follow' | 'nap' | 'sniff' | 'pounce'} */ ('requestPet');
    let speed = 0;
    const k = kitten.position;
    if (lift) {
      lift.t += dt;
      const up = Math.min(1, lift.t / 0.35, (LIFT_S - lift.t) / 0.35);
      const fwd = host.cat.rotation.y;
      k.set(
        lift.x + (catPos.x - Math.sin(fwd) * 0.3 - lift.x) * up, TOP + 0.3 * up, lift.z + (catPos.z - Math.cos(fwd) * 0.3 - lift.z) * up,
      );
      player?.halt?.();
      host.cat.rotation.y = yaw(catPos, NEAR_POST); // she looks across the gap
      if (lift.t >= LIFT_S) { k.set(lift.x, TOP, lift.z); lift = null; sound('mew'); }
    } else if (phase === 'sniff') {
      if (step(kitten, SNIFF_AT, 1, dt)) { pose = 'follow'; speed = 1; } else if (at < 3) pose = 'sniff'; else kitten.rotation.y = yaw(k, PORCH);
    } else if (phase === 'back' || phase === 'blanket' || phase === 'send') {
      if (step(kitten, PEBBLE_AT, 1, dt)) { pose = 'follow'; speed = 1; } else kitten.rotation.y = yaw(k, phase === 'send' ? basket : PORCH);
    } else if (phase === 'climb' || phase === 'out') {
      const from = phase === 'climb' ? PEBBLE_AT : { x: basket.x, z: basket.z };
      const to = phase === 'climb' ? { x: basket.x, y: basket.y + 0.05, z: basket.z } : { x: OUT_AT.x, y: TOP, z: OUT_AT.z };
      const y0 = phase === 'climb' ? TOP : basket.y + 0.05;
      const s = Math.min(1, at / 1.2);
      k.set(from.x + (to.x - from.x) * s, y0 + (to.y - y0) * s + 0.35 * Math.sin(Math.PI * s), from.z + (to.z - from.z) * s);
      kitten.rotation.y = yaw(from, to);
      pose = s < 1 ? 'pounce' : 'requestPet';
    } else if (phase === 'ride') k.set(basket.x, basket.y + 0.05, basket.z);
    else if (phase === 'purr') kitten.rotation.y = yaw(k, mother.position);
    else if (phase !== 'home' && phase !== 'over') {
      const d = flat(catPos, k);
      if (d < 7 && Math.abs(catPos.y - TOP) < 2) asleep = false;
      if (asleep) pose = 'nap';
      else kitten.rotation.y = yaw(k, d < 6 ? catPos : NEAR_POST);
    }
    if (kitten.visible) animateCat(kitten, pose, t, speed, host.reducedMotion);
  }

  // The basket's own steps once the line is up.
  function sequence(/** @type {number} */ dt, /** @type {THREE.Vector3} */ catPos) {
    at += dt;
    if (phase === 'wait' && flat(catPos, PEBBLE_AT) < SEEN_R && at > 1.2) { goal = 1; go('torock'); }
    else if (phase === 'torock' && u >= 1) { go('sniff'); }
    else if (phase === 'sniff') {
      if (at > 3 && mewIn <= 0) { sound('mew'); mewIn = 1.4; }
      if (at > 5.5) { goal = 0; go('back'); }
    } else if (phase === 'back' && u <= 0) go('blanket');
    else if (phase === 'send' && u >= 1) { sound('mew'); go('climb'); }
    else if (phase === 'climb' && at >= 1.4) go('ride');
    else if (phase === 'ride' && pulls >= PULLS && u <= 0.001) go('out');
    else if (phase === 'out' && at >= 1.3) { sound('purr'); go('purr'); }
    else if (phase === 'purr' && at >= 3.5) go('home');
    else if (phase === 'home') {
      mother.userData.jobSpeed = WALK;
      const a = step(mother, PORCH, WALK, dt);
      const b = step(kitten, PORCH, WALK * 0.96, dt);
      if (kitten.visible) animateCat(kitten, 'follow', t, WALK, host.reducedMotion);
      if ((!a && !b) || at > 14) { go('over'); told(); }
    }
    u += Math.sign(goal - u) * Math.min(Math.abs(goal - u), SLIDE * dt);
  }

  return {
    get phase() { return phase; },
    get pulls() { return pulls; },
    get lifting() { return lift !== null; },
    get over() { return phase === 'over'; },
    /** The line is up: the basket is on it. */
    lineUp() { if (phase === 'hidden') { things.basket.visible = true; go('wait'); } },
    /** Her paws are on the rock beside Pebble. */
    canCarry: (/** @type {THREE.Vector3} */ catPos) => !lift && ['hidden', 'wait', 'torock', 'sniff', 'back', 'blanket', 'send'].includes(phase)
      && Math.abs(catPos.y - TOP) < 0.8 && flat(catPos, kitten.position) < PEBBLE_R,
    carry() { lift = { t: 0, x: kitten.position.x, z: kitten.position.z }; asleep = false; sound('mew'); },
    /** The blanket goes in and the basket goes over to her. */
    sendBlanket() { if (phase !== 'blanket') return; things.lining.visible = true; goal = 1; go('send'); },
    pull() { if (phase !== 'ride' || pulls >= PULLS) return false; pulls += 1; goal = 1 - pulls / PULLS; sound('creak'); return true; },
    answer() { if (phase !== 'over' && !lift) { asleep = false; sound('mew'); } },
    update(/** @type {number} */ dt, /** @type {THREE.Vector3} */ catPos) {
      t += dt;
      mewIn -= dt;
      if (phase === 'over') return;
      if (phase !== 'hidden') sequence(dt, catPos);
      if (/** @type {Phase} */ (phase) === 'over') return;
      basketAt(u, basket);
      things.basket.position.copy(basket);
      biscuit();
      mother.visible = flat(catPos, mother.position) < SHOW_R;
      kitten.visible = flat(catPos, kitten.position) < SHOW_R;
      pebble(dt, catPos);
      if (!nosed && !lift && Math.abs(catPos.y - TOP) < 0.8 && flat(catPos, PEBBLE_AT) < 1.4 && flat(catPos, FAR_POST) < 4) { nosed = true; asleep = false; sound('purr'); } // noses touch
      if ((phase === 'hidden' && !asleep) || phase === 'blanket') {
        if (mewIn <= 0 && flat(catPos, kitten.position) < SEEN_R) { sound('mew'); mewIn = 5; }
      }
    },
    /** The job has Biscuit (and Pebble naps) until it ends. */
    nap(/** @type {number} */ dt) { t += dt; lift = null; if (kitten.visible) animateCat(kitten, 'nap', t, 0, host.reducedMotion); },
  };
}
