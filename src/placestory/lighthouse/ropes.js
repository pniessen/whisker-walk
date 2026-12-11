// Pebble on Gull Rock: the three coils. She takes one end to the near post; the wrong ones show why (the furry one snaps and
// splashes, the little one falls far short) and go back where they were; the right one holds. After two wrong ones the right
// coil glints. Nothing about the coils is saved: only the line, once it is up.
import { phrase } from '../../clanphrases.js';
import { cuesOn } from '../../cues.js';
import './words.js';
import { COILS, RIGHT, NEAR_POST, FAR_POST, LAY_AT, TOP } from './spots.js';
import { coil, topOf } from './things.js';
import * as THREE from 'three';

const TEST_S = 2.4;
const SNAP_AT = 1.2;
const MOUTH_SIZE = 0.55; // a coil in her mouth is drawn smaller

/** @typedef {ReturnType<typeof import('./things.js').buildThings>} Things */
/**
 * @param {import('../../types/placestory.js').StoryHost} host
 * @param {Things} things
 * @param {{ leaps: () => boolean, sound: (name: string) => void }} on
 */
export function createRopes(host, things, { leaps, sound }) {
  const meshes = Object.fromEntries(COILS.map((c) => [c.id, coil(c)]));
  const label = (/** @type {string} */ id) => (id === 'frayed' ? phrase('pebble.coil.frayed') : id === 'short' ? phrase('pebble.coil.short') : phrase('pebble.coil.sound'));
  const put = (/** @type {string} */ id, /** @type {{ x: number, z: number }} */ at) => host.addItem({ id, kind: 'rope', label: label(id), mesh: meshes[id], x: at.x, z: at.z });
  let tied = false; // the right rope has been to the near post on this walk
  let wrong = 0;
  let trying = /** @type {{ id: string, t: number, snapped: boolean } | null} */ (null);
  for (const c of COILS) put(c.id, c);

  const homeOf = (/** @type {string} */ id) => (id === RIGHT && tied ? LAY_AT : /** @type {typeof COILS[number]} */ (COILS.find((c) => c.id === id)));
  /** Out of her mouth (or wherever it lies) and back where it belongs. @param {string} id */
  const putBack = (id) => { host.removeItem(id); put(id, homeOf(id)); };

  const a = topOf(NEAR_POST);
  const far = topOf(FAR_POST);
  const end = new THREE.Vector3();
  const show = (/** @type {THREE.Vector3} */ to, sag = 0) => { things.rope.group.visible = true; things.rope.span(a, to, sag); };

  /** She presses at the near post with a coil in her mouth. @param {string} id */
  function tryRope(id) {
    trying = { id, t: 0, snapped: false };
    if (id === RIGHT) {
      tied = true;
      sound('chime');
      if (!leaps()) putBack(id); // no way across yet: it waits by the post
    } else {
      wrong += 1;
      host.removeItem(id);
      sound('creak');
    }
  }

  function testStep(/** @type {number} */ dt) {
    const g = /** @type {NonNullable<typeof trying>} */ (trying);
    g.t += dt;
    if (g.id === RIGHT) show(far, 0.02); // it reaches, and holds
    else if (g.id === 'short') show(end.set(NEAR_POST.x - 1.6, TOP - 0.9, NEAR_POST.z), -0.15); // far short of the rock
    else if (g.t < SNAP_AT) show(far, 0.12);
    else {
      if (!g.snapped) { g.snapped = true; sound('creak'); sound('splash'); }
      show(end.set(NEAR_POST.x - 1.9, TOP - 2.2, NEAR_POST.z), -0.3);
      const u = (g.t - SNAP_AT) / (TEST_S - SNAP_AT);
      things.splash.visible = u < 1;
      things.splash.children.forEach((d, i) => d.position.set(Math.cos(i) * (0.2 + u * 0.7), Math.sin(Math.PI * Math.min(1, u)) * (0.5 + 0.12 * i), Math.sin(i) * (0.2 + u * 0.7)));
    }
    if (g.t < TEST_S) return;
    trying = null;
    things.splash.visible = false;
    things.rope.group.visible = false;
    if (g.id !== RIGHT) put(g.id, homeOf(g.id));
  }

  const mouth = new THREE.Vector3();
  const lay = new THREE.Vector3(LAY_AT.x, TOP + 0.08, LAY_AT.z);

  return {
    get tied() { return tied; },
    get wrong() { return wrong; },
    get busy() { return trying !== null; },
    tryRope,
    putBack,
    /** The line is hooked up: all three coils are done with (the right one is the line now). */
    hooked() { for (const c of COILS) host.removeItem(c.id); trying = null; things.rope.group.visible = false; things.splash.visible = false; things.glint.visible = false; },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {THREE.Vector3} */ catPos) {
      const held = host.holding();
      for (const c of COILS) meshes[c.id].scale.setScalar(held === c.id ? MOUTH_SIZE : 1);
      if (trying) testStep(dt);
      else if (tied) show(held === RIGHT ? mouth.set(catPos.x, catPos.y + 0.35, catPos.z) : lay, held === RIGHT ? 0.2 : 0.5); // the near end stays on the post
      const glint = !cuesOn() && wrong >= 2 && !tied && held !== RIGHT; // (?cues=1: the Pillar goes to the right one)
      things.glint.visible = glint;
      if (!glint) return;
      const right = meshes[RIGHT].position;
      things.glint.position.set(right.x, right.y + 0.55, right.z);
      things.glint.scale.setScalar(host.reducedMotion ? 1 : 1 + 0.45 * Math.sin(t * 5));
      things.glint.rotation.y = host.reducedMotion ? 0 : t * 2;
    },
  };
}
