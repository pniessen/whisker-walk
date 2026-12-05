// Deep water in a part of the Long Dry: a cat with no Sea Legs is stopped at the deep line (src/player.js) with nothing to say
// why. Here she is told what to do, and a gold arrow marks the stepping stones. On the ceremony walk, whose way goes over them,
// the arrow is up as soon as she is near. Lazy, with the chapters (core.js).
import { Box3, Vector3 } from 'three';
import { shallowExcess } from '../../world/water.js';
import { canSwim } from '../../player.js';
import { addPhrases, phrase } from '../../clanphrases.js';
import { pointer } from './actors.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */

addPhrases({
  'longdry.deep.stones': 'Too deep here! Turn back, and cross on the stepping stones.',
  'longdry.deep.round': 'Too deep here! Turn back, and find a dry way round.',
});

const AT_LINE = -0.12; // metres inside the deep line that count as stopped by it
const NEAR_STONES = 30;
const AGAIN = 15; // seconds before it is said again

/** @param {StoryHost} host @param {{ early?: boolean }} [opts] */
export function createDeepHelp(host, { early = false } = {}) {
  const swimmer = canSwim(host.progression.state);
  const stones = swimmer ? null : host.scene?.getObjectByName?.('steppingStones');
  const middle = stones ? new Box3().setFromObject(stones).getCenter(new Vector3()) : null;
  const mark = middle ? host.add(pointer('longdry:mark-stones')) : null;
  if (mark && middle) {
    mark.position.set(middle.x, host.ground.y(middle.x, middle.z) + 1.4, middle.z);
    mark.scale.setScalar(2);
  }
  let since = AGAIN, told = false;
  return {
    /** @param {number} dt @param {{ x: number, z: number }} cat @param {boolean} on the part is being played */
    update(dt, cat, on) {
      since += dt;
      const far = middle && cat ? Math.hypot(cat.x - middle.x, cat.z - middle.z) : Infinity;
      const waters = /** @type {{ waters?: Parameters<typeof shallowExcess>[0] } | undefined} */ (/** @type {unknown} */ (host.areaData))?.waters ?? [];
      if (on && cat && !swimmer && since >= AGAIN && !host.session?.perched && shallowExcess(waters, cat.x, cat.z) > AT_LINE) {
        since = 0;
        const byStones = far < NEAR_STONES;
        told ||= byStones;
        host.say(phrase(byStones ? 'longdry.deep.stones' : 'longdry.deep.round'));
      }
      if (mark) mark.visible = on && (told || (early && far < NEAR_STONES));
    },
  };
}
