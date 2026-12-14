// The Magpie's Stash in the world: what stands where in a given state, the four things she can carry, and the glints that
// show what is worth a look. index.js says what the state is; this shows it. Nothing here saves.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import * as T from './things.js';
import { createMagpie } from './magpie.js';
import { pillar } from '../../cuesigns.js';
import { FLAG, MOUTH } from './rules.js';
import { NAMES } from './words.js';
import { NEST, PILE, FOIL_AT, FOIL_SPOTS, SUN, BELL_HUNG, HIGH_Y, RING_AT, SPIKE_AT } from './spots.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').MagpieState} MagpieState */
/** @typedef {{ x: number, y: number, z: number }} At */

const GLINTS = 3;
const GLINT_R = 45; // a clue glints from this far: the roofs are wide
const FALL_S = 1;
const RING_S = 1.2; // the hung bell swings this long when it is hung
const LOFT_MARK = Object.freeze({ x: -33, y: HIGH_Y, z: -43.4 }); // the loft's door: where the bell is hung (index.js deliver)
const ITEMS = MOUTH.slice(1);
const BEAK = Object.freeze({ y: 0.24, z: -0.33 }); // on the bird

/** Where a thing lies when it is not in her mouth. @returns {At} */
export const homeOf = (/** @type {string} */ id) => (id === 'foil' ? FOIL_AT : PILE[/** @type {keyof typeof PILE} */ (id)]);

/** @param {StoryHost} host */
export function createMagpieScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`magpie-story:${key}`, fn));
  /** @template {THREE.Object3D} O @param {string} name @param {() => O} fn @param {At} [at] @returns {O} */
  const put = (name, fn, at) => {
    const o = local(name, () => host.add(fn()));
    o.name = `magpieStory:${name}`;
    if (at) o.position.set(at.x, at.y, at.z);
    return o;
  };
  const items = () => host.session.carry?.items;

  const bird = local('magpie', createMagpie);
  put('magpie', () => bird.group);
  const nest = put('nest', () => T.nest(true), NEST);
  const bare = put('scraps', () => T.nest(false), { x: NEST.x + 0.15, y: NEST.y, z: NEST.z });
  bare.scale.set(0.8, 0.35, 0.8);
  const patches = FOIL_SPOTS.map((p, i) => put(`patch${i}`, () => T.patch(i === SUN), p));
  const lure = put('lure', T.foil, { ...FOIL_SPOTS[SUN], y: FOIL_SPOTS[SUN].y + 0.07 });
  const hung = put('hung', T.bell, BELL_HUNG);
  // the shared Pillar (cuemarks.js) on the loft while she carries the bell: the one mark in view (with ?cues=1 the cue engine draws its own)
  const loft = pillar(LOFT_MARK);
  loft.obj.name = 'magpieStory:loftMark';
  loft.obj.visible = false;
  host.add(loft.obj);
  let swing = 0;
  const ring = put('ring', T.ring, RING_AT);
  const fitted = put('fitted', T.eyepiece, RING_AT);
  fitted.lookAt(RING_AT.x + 0.35, RING_AT.y + 0.62, RING_AT.z - 0.7);
  fitted.rotateX(Math.PI / 2); // along the tube
  put('spike', T.spike, SPIKE_AT);
  const cock = put('cock', T.weathercock, { ...SPIKE_AT, y: SPIKE_AT.y + 0.4 });
  cock.scale.setScalar(1.3);
  const flock = put('pigeons', () => T.pigeons());
  flock.visible = false;
  // what the magpie has in its beak (a thing it is flying off with)
  const beak = local('beak', () => ({ bell: T.bell(), foil: T.foil() }));
  for (const o of Object.values(beak)) {
    o.scale.setScalar(0.6);
    o.position.set(0, BEAK.y, BEAK.z);
    o.visible = false;
    bird.group.add(o);
  }

  for (const id of ITEMS) {
    local(`item:${id}`, () => {
      const mesh = id === 'foil' ? T.foil() : id === 'bell' ? T.bell() : id === 'eyepiece' ? T.eyepiece() : T.weathercock();
      mesh.name = `magpieStory:item:${id}`;
      mesh.scale.setScalar(1.25);
      const at = homeOf(id);
      host.addItem({ id, kind: 'ribbon', label: NAMES[id](), mesh, x: at.x, z: at.z });
      host.removeItem(id);
    });
  }

  let falling = 0;
  /** @param {MagpieState} st @param {{ foilOut: boolean }} f */
  function sync(st, f) {
    const has = (/** @type {number} */ bit) => (st.flags & bit) !== 0;
    const down = has(FLAG.DOWN);
    nest.visible = !down;
    bare.visible = down;
    for (const p of patches) p.visible = f.foilOut;
    lure.visible = has(FLAG.LURED) && !down;
    hung.visible = has(FLAG.BELL);
    ring.visible = !has(FLAG.EYE);
    fitted.visible = has(FLAG.EYE);
    cock.visible = has(FLAG.COCK);
    const out = { foil: f.foilOut, bell: down && !has(FLAG.BELL), eyepiece: down && !has(FLAG.EYE), cock: down && !has(FLAG.COCK) };
    for (const id of ITEMS) {
      if (id === st.mouth) {
        if (host.holding() !== id) { host.removeItem(id); host.hold(id); }
        continue;
      }
      if (host.holding() === id || !out[/** @type {keyof typeof out} */ (id)]) { host.removeItem(id); if (!out[/** @type {keyof typeof out} */ (id)]) continue; }
      const at = homeOf(id);
      items()?.showAt(`story-roofs-${id}`, at.x, at.z);
    }
  }

  // the tipped nest's things drop to the roof below
  function fall(/** @type {number} */ dt) {
    if (falling <= 0) return;
    falling = Math.max(0, falling - dt);
    const u = 1 - falling / FALL_S;
    for (const id of /** @type {const} */ (['bell', 'eyepiece', 'cock'])) {
      const it = /** @type {{ mesh?: THREE.Object3D, lift?: number } | undefined} */ (items()?.list.find((i) => i.id === `story-roofs-${id}`));
      const to = PILE[id];
      it?.mesh?.position.set(NEST.x + (to.x - NEST.x) * u, NEST.y + 0.2 + (to.y + (it.lift ?? 0) - NEST.y - 0.2) * u * u + Math.sin(Math.PI * u) * 0.6, NEST.z + (to.z - NEST.z) * u);
    }
  }

  const glints = Array.from({ length: GLINTS }, (_, i) => put(`glint${i}`, T.glint));
  /** @param {At[]} targets @param {At} cat @param {number} t @param {number} [big] the size of the first one (to point it out) */
  function glint(targets, cat, t, big = 1) {
    const near = targets.filter((p) => Math.hypot(p.x - cat.x, p.z - cat.z) < GLINT_R && Math.hypot(p.x - cat.x, p.z - cat.z) > 0.7);
    glints.forEach((g, i) => {
      const p = near[i];
      g.visible = !!p;
      if (!p) return;
      g.scale.setScalar(p === targets[0] ? big : 1);
      g.position.set(p.x, p.y + 0.75 + (host.reducedMotion ? 0 : Math.sin(t * 3 + i) * 0.07), p.z);
      g.rotation.y = host.reducedMotion ? 0 : t * 2;
    });
  }

  // the pigeons wheel round the tower
  function wheel(/** @type {number} */ t) {
    flock.visible = true;
    flock.children.forEach((p, i) => {
      const a = (host.reducedMotion ? 0 : t * 1.1) + (i / flock.children.length) * Math.PI * 2;
      p.position.set(SPIKE_AT.x - 0.6 + Math.cos(a) * 3.4, SPIKE_AT.y + 1.4 + (i % 3) * 0.45, SPIKE_AT.z - 0.5 + Math.sin(a) * 3.4);
      p.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a));
      p.children[0].rotation.z = host.reducedMotion ? 0 : Math.sin(t * 14 + i * 2) * 0.55;
    });
  }

  return {
    bird, sync, glint, wheel,
    carry(/** @type {'bell' | 'foil' | null} */ what) { beak.bell.visible = what === 'bell'; beak.foil.visible = what === 'foil'; },
    tip() { falling = FALL_S; },
    update(/** @type {number} */ dt) {
      fall(dt);
      if (swing > 0) {
        swing = Math.max(0, swing - dt);
        hung.rotation.z = host.reducedMotion ? 0 : Math.sin((RING_S - swing) * 16) * 0.3 * (swing / RING_S); // (reduced motion: it hangs still)
      }
    },
    /** the loft's Pillar: on while she carries the bell, fading as she nears it */
    loftMark(/** @type {boolean} */ on, /** @type {number} */ dt, /** @type {At} */ cat) {
      loft.obj.visible = on;
      if (on) loft.update(dt, cat);
    },
    /** the bell has just been hung: it swings once */
    ring() { swing = RING_S; },
    sun(/** @type {number} */ t) { lure.rotation.y = host.reducedMotion ? 0 : t * 1.5; lure.scale.setScalar(host.reducedMotion ? 1.2 : 1.2 + Math.max(0, Math.sin(t * 4)) * 0.35); },
  };
}
