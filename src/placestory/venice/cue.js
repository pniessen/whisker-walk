// What Venice S3 story wants the cat to do (pure function, cuestory.js calls this).
import { dayOf, lampsLitCount, FLAG } from './rules.js';
import { LAMPS, LAMP_LISTEN, WELL, GLASS_BELL_SPOT, BELL_HOOK, GONDOLA_START } from './layout.js';

/** @typedef {{ x: number, z: number }} Pt */
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {import('./rules.js').VeniceStoryState} st @param {Pt} cat @returns {import('../cuestory.js').Cue | null} */
export function venetiaCue(st, cat) {
  const day = dayOf(st);
  if (!day) return null; // not yet started or already done

  if (day === 1) {
    // Day 1: Light the first three lamps
    const lit = lampsLitCount(st);
    if (lit < 3) {
      const nextLamp = LAMPS[lit]; // the next unlit lamp
      return {
        key: `${st.step}.${lit}`,
        goal: nextLamp,
        caller: LAMP_LISTEN,
        cueText: 'A glowing lamp by the quay',
      };
    }
  }

  if (day === 2) {
    // Day 2: Follow pigeons to well, pick up cord
    if (!(st.flags & FLAG.CORD_DROPPED)) {
      return { key: `${st.step}.pigeons`, goal: WELL, caller: WELL, cueText: 'The well where pigeons gather' };
    }
  }

  if (day === 3) {
    // Day 3: Get the glass bell from workshop
    if (!(st.flags & FLAG.GLASS_READY)) {
      return { key: `${st.step}.bell`, goal: GLASS_BELL_SPOT, caller: GLASS_BELL_SPOT, cueText: 'The glass bell at the workshop' };
    }
  }

  if (day === 4) {
    // Day 4: Hang bell, then ride gondola
    if (!(st.flags & FLAG.BELL_RUNG)) {
      return { key: `${st.step}.hang`, goal: BELL_HOOK, caller: BELL_HOOK, cueText: 'The bell hook at the square' };
    }
    return { key: `${st.step}.ride`, goal: GONDOLA_START, caller: GONDOLA_START, cueText: 'The gondola waiting at the quay' };
  }

  return null;
}
