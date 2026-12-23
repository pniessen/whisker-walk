// Skyreach's parachute: what the third cloud offers a cat standing at (x, z) (off with ?skychute=0; a lazy file, skychutestage.js and skychutesecond.js only).
// Pure: the same for cat one and cat two, so either cat can ride up, take a chute, jump, curl up or float down. No three.js, no walk.
//   offerAt(p, worn, others) -> { key, act, id? } | null
//     key: the line's key (skychutewords.js); act: 'up' | 'down' | 'wear' | 'jump' | 'corner' | null (a hint that does nothing when pressed)
//     worn: the chute this cat has on (null: none); others: the chutes the other cat has on, off the rack for this one
import { PAD_C, DOWN_C, RACK, STEP, CORNER, REACH_C, CHUTES, near, onCloudC } from './skychuteplan.js';

/** @typedef {{ key: string, act: 'up' | 'down' | 'wear' | 'jump' | 'corner' | null, id?: string }} Offer */

/** @param {{ x: number, z: number } | null | undefined} p @param {string | null} worn @param {(string | null)[]} [others] @returns {Offer | null} */
export function offerAt(p, worn, others = []) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  const { x, z } = p;
  if (near(PAD_C, x, z) < REACH_C.pad) return { key: 'skychute.up', act: 'up' };
  if (!onCloudC(x, z)) return null;
  if (near(STEP, x, z) < REACH_C.step) return worn ? { key: 'skychute.step', act: 'jump' } : { key: 'skychute.step.pack', act: null };
  if (near(DOWN_C, x, z) < REACH_C.down) return { key: 'skychute.down', act: 'down' };
  if (near(RACK, x, z) < REACH_C.rack) {
    const free = CHUTES.filter((c) => c.id !== worn && !others.includes(c.id)).sort((a, b) => near(a.at, x, z) - near(b.at, x, z))[0];
    return free ? { key: `skychute.rack.${free.id}`, act: 'wear', id: free.id } : null;
  }
  if (near(CORNER, x, z) < REACH_C.corner) return { key: 'skychute.corner', act: 'corner' };
  return null;
}
