// Deep water in a part of the Long Dry: a cat with no Sea Legs is stopped at the deep line (src/player.js) with nothing to say
// why. Here she is told what to do, and a gold arrow marks the stepping stones. On the ceremony walk, whose way goes over them,
// the arrow is up as soon as she is near. Lazy, with the chapters (core.js).
import { Box3, Vector3 } from 'three'; import { goalPillar } from '../../cuegoal.js';
import { shallowExcess } from '../../world/water.js';
import { canSwim } from '../../player.js';
import { phrase } from '../../clanphrases.js';
import './words.js'; // (its two lines)
import { pointer } from './actors.js';
import { turnToward } from './viewturn.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */

const AT_LINE = -0.12; // metres inside the deep line that count as stopped by it
const NEAR_STONES = 30;
const AGAIN = 15; // seconds before it is said again
const IN_VIEW = 0.9; // the stones are in the picture when the camera faces them this closely (cosine, flat: about 25 degrees): a phone shows only about 18 to each side
const SEEN_NEAR = 20; // metres: and near enough to tell apart

/** @param {StoryHost} host @param {{ early?: boolean }} [opts] */
export function createDeepHelp(host, { early = false } = {}) {
  const swimmer = canSwim(host.progression.state);
  const stones = swimmer ? null : host.scene?.getObjectByName?.('steppingStones');
  const middle = stones ? new Box3().setFromObject(stones).getCenter(new Vector3()) : null;
  const mark = middle ? host.add(pointer('longdry:mark-stones')) : null;
  if (mark && middle) {
    mark.position.set(middle.x, host.ground.y(middle.x, middle.z) + 2.4, middle.z);
    mark.scale.setScalar(3.5); // (seen from a way off)
  }
  const goalMark = middle && host.scene ? goalPillar(host.scene) : null; // ?cues=1: the one Pillar stands for the arrow
  if (goalMark && mark) mark.visible = false;
  const ahead = new Vector3(), to = new Vector3();
  // are the stones in the picture? (no camera to ask: say so)
  const inView = () => {
    const camera = /** @type {{ camera?: { position: Vector3, getWorldDirection?: (v: Vector3) => Vector3 } } | undefined} */ (/** @type {unknown} */ (host.walk))?.camera;
    if (!middle || !camera?.getWorldDirection || !camera.position) return true;
    camera.getWorldDirection(ahead).setY(0).normalize();
    to.subVectors(middle, camera.position).setY(0);
    return to.length() < SEEN_NEAR && ahead.dot(to.normalize()) > IN_VIEW;
  };
  let since = AGAIN, told = false, turned = false;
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
        // (only said to be in sight when they are: else where to look for them)
        const seen = byStones && inView();
        host.say(byStones ? phrase(seen ? 'longdry.deep.stones' : 'longdry.deep.look') : phrase('longdry.deep.round'));
        // (the arrow is off the picture as she is told to look for it: the view turns to it, once, and never again against her own dragging)
        if (byStones && !seen && !turned && middle) turned = turnToward(/** @type {never} */ (host.walk), cat, middle);
      }
      const up = on && (told || (early && far < NEAR_STONES));
      if (mark) mark.visible = up && !goalMark?.up;
      goalMark?.update(dt, up && middle ? { x: middle.x, y: host.ground.y(middle.x, middle.z), z: middle.z } : null, cat);
    },
    dispose() { goalMark?.dispose(); }, // (the arrow was host.add'ed: the host takes it away; the Pillar is not the host's)
  };
}
