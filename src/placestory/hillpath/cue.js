// What the Long Hill story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the animal who points is who calls. No arrows in the world: the shared marks only.
import { BEAT, LEAF_SPOTS, GROVE_AT, TRAY_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, teaCat: { x: number, z: number }, fox: { x: number, z: number }, oldCat: { x: number, z: number }, holding: string | null, leaves: boolean[], trayOut: boolean }} n what the story is doing now (leaves: which are found; trayOut: the tray still stands in the yard)
 * @returns {Cue | null}
 */
export function hillpathCue(n) {
  if (n.beat === BEAT.HELLO) return { key: '1.hello', goal: n.teaCat, caller: n.teaCat, cueText: 'The tea-house cat, in the yard' };
  if (n.beat === BEAT.FOX) return { key: '2.fox', goal: n.fox, caller: n.teaCat, cueText: 'The young fox, on the path above the tea house' };
  if (n.beat === BEAT.GROVE) {
    const found = n.leaves.filter(Boolean).length;
    const i = n.leaves.findIndex((f) => !f);
    return { key: `3.leaf.${found}`, goal: i >= 0 ? LEAF_SPOTS[i] : GROVE_AT, caller: n.fox, cueText: i >= 0 ? 'A fallen leaf on the side track' : 'The hidden bamboo grove' };
  }
  if (n.beat === BEAT.TRAY) {
    const caller = n.oldCat;
    if (n.holding?.startsWith('tray')) return { key: '4.serve', goal: n.oldCat, caller, cueText: 'The old cat, waiting at the lookout' };
    return { key: '4.tray', goal: TRAY_AT, caller: n.teaCat, take: n.trayOut ? [{ x: TRAY_AT.x, z: TRAY_AT.z, id: 'tray0' }] : undefined, cueText: 'The tea tray, on its stand in the yard' };
  }
  return null; // (the day is done: she only listens)
}
