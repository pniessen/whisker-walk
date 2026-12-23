// The second pad where couch play is not running yet: the home screen, the map, a solo place. A press takes its seat (cat two
// then arrives with the first walk that can have two: w.carry) and is answered on screen at once; in a solo place the answer
// says so. The first pad keeps the menus: with two pads and nobody seated, slot 0 is the lowest one, which the menus read.
import { phrase } from '../clanphrases.js';
import { glyphify, plainify } from '../tv/glyphs.js';
/** @typedef {import('../types/coop.js').CoopKit} CoopKit */

const SHOW_S = 4;

export function createWaiting(/** @type {CoopKit} */ kit) {
  const { w, hub, cards } = kit;
  let left = 0, key = 'coop.waiting';
  return {
    step(/** @type {import('../types/coop.js').PadSnapshot[]} */ all, /** @type {import('../types/coop.js').CoopSession | null} */ s, /** @type {number} */ dt, /** @type {boolean} */ couch) {
      left = Math.max(0, left - dt);
      if (!couch || s?.net || (!w.carry && !hub.seats()[1] && hub.distinct(all).length < 2)) { left = 0; if (!w.carry) hub.reset(); return; }
      const { events, pressed } = hub.step(all, { joinOpen: true, engaged: false, dt, keepDriver: true });
      if (events.some((e) => e.type === 'join')) w.carry = true;
      if (events.some((e) => e.slot === 1 && (e.type === 'join' || e.type === 'back')) || pressed[1]) { left = SHOW_S; key = s ? 'coop.notready' : 'coop.waiting'; }
    },
    /** After the join pill has had its say: the answer to a press, for a few seconds. */
    say() {
      if (left <= 0 || !cards) return;
      const text = phrase(key === 'coop.notready' ? 'coop.notready' : 'coop.waiting');
      cards.showJoin(glyphify(text, w.padKindNow), plainify(text, w.padKindNow));
    },
  };
}
