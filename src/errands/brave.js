// BRAVE IT (job sets B3.6; spec section 4.5): a paw mark by something that frightens a small cat; touching it, there is a far mark past it:
//   dog    a glint past the yard dog's gate; the dog barks as she goes by
//   dark   a glint across a dark place; the dark closes in round her as she nears it
//   water  a thing floating in the shallows: wade out to it, and bring herself back to the paw mark
//   edge   a glint out where it is high or open (the Moon's crater, the frozen pond)
// SHE IS NEVER HURT AND NOTHING FAILS. Nothing here moves her, takes anything or ends her walk; the water is only ever the shallows every cat wades
// (test/errandbrave.test.js). If she backs off, it waits; only a long way off is it put away, with nothing lost. A brave cat (Fearless, Steady or Courage 3) hears the
// dog sooner and finds the dark lighter. A lazy file (the errands chunk).
import { isBrave } from '../catstats/effects.js';
import { createMarkErrand, flat } from './markerrand.js';
import { floater, glint, shroud } from './errandprops.js';
import { pawMark } from './startmarks.js';
import { drop } from './lendprops.js';
import { cuesOn } from '../cues.js';
import { phrase } from '../clanphrases.js';

export const REACH_R = 1.2;
export const BARK_R = 7; // metres from the dog it barks...
export const BRAVE_BARK_R = 10; // ...sooner for a brave cat (an earlier tell)
export const BARK_EVERY = 3;
export const DARK = 0.82; // how dark it gets at the far mark...
export const BRAVE_DARK = 0.55; // ...for a brave cat
export const LEASH = 45; // metres from both marks: she has gone home

// each line's id spelled out (test/clanphrases.test.js reads them)
const LINES = { dog: () => phrase('errand.brave.dog'), dark: () => phrase('errand.brave.dark'), water: () => phrase('errand.brave.water'), edge: () => phrase('errand.brave.edge') };

/** @typedef {import('./markerrand.js').MarkCtx & { breed?: string }} BraveCtx */

export function createBraveErrand(/** @type {BraveCtx} */ ctx) {
  const { scene, spot, ground, cat } = ctx;
  const look = /** @type {keyof typeof LINES} */ (spot.look);
  const far = /** @type {{ x: number, z: number }} */ (spot.to);
  const brave = isBrave(ctx.breed, ctx.cat?.userData?.stars);
  const goal = look === 'water' ? floater() : glint();
  goal.visible = false;
  if (!(cuesOn() && look !== 'water')) scene.add(goal); // ?cues=1: the far glint is the shared Twinkle (the floating thing stays itself)
  const dark = look === 'dark' ? shroud() : null;
  if (dark) scene.add(dark.mesh);
  let stage = /** @type {'out'|'back'} */ ('out');
  let clock = 0;
  let barked = -BARK_EVERY;

  const rest = (/** @type {import('three').Object3D} */ o, /** @type {{ x: number, z: number }} */ p, lift = 0) => o.position.set(p.x, ground.y(p.x, p.z) + lift, p.z);
  const onIt = (/** @type {{ x: number, z: number }} */ p) => flat(cat.position, p) < REACH_R && ground.sameLevel(cat.position.x, cat.position.z, p.x, p.z);
  function lights(/** @type {number} */ k) {
    if (!dark) return;
    const o = Math.max(0, Math.min(1, k)) * (brave ? BRAVE_DARK : DARK);
    dark.shade.value = o;
    dark.mesh.visible = o > 0.01;
  }
  function away() {
    goal.visible = false;
    lights(0);
  }

  const self = createMarkErrand(ctx, {
    kind: 'brave',
    mark: pawMark(),
    line: () => LINES[look](),
    begin() {
      stage = 'out';
      rest(goal, far);
      goal.visible = true;
      barked = clock - BARK_EVERY;
    },
    run(dt) {
      clock += dt;
      if (flat(cat.position, spot) > LEASH && flat(cat.position, far) > LEASH) return 'off';
      if (stage === 'out') {
        goal.position.y = ground.y(far.x, far.z) + (ctx.reducedMotion ? 0 : Math.sin(clock * 2) * 0.04);
        if (onIt(far)) {
          if (look !== 'water') { away(); return 'done'; }
          stage = 'back';
          self.mark.visible = true; // the way home
          ctx.audio?.trill?.(0.4, 1.7);
        }
      } else {
        // the floating thing bobs along behind her to the shore
        const yaw = cat.rotation.y;
        goal.position.set(cat.position.x + Math.sin(yaw) * 0.55, cat.position.y, cat.position.z + Math.cos(yaw) * 0.55);
        if (onIt(spot)) { away(); return 'done'; }
      }
      if (dark) lights(1 - flat(cat.position, far) / Math.max(1, flat(spot, far)));
      if (look === 'dog' && spot.dogAt && flat(cat.position, spot.dogAt) < (brave ? BRAVE_BARK_R : BARK_R) && clock - barked >= BARK_EVERY) {
        barked = clock;
        ctx.audio?.bark?.();
      }
      return undefined;
    },
    reset: away,
    cue: () => (stage === 'out' ? { to: far, n: 0 } : { to: spot, n: 1 }),
    dispose() {
      drop(scene, goal);
      if (dark) drop(scene, dark.mesh);
    },
  });
  return Object.assign(self, { goal, dark, brave, stage: () => stage });
}
