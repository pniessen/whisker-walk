// What the Zinc Quays story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Zinc is who calls. No arrows in the world: the shared marks only.
import { BEAT, BOX, FOOT, CARD_AT, LOAF_AT, LAMPS, RIDE_AT, ZINC_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, zinc: { x: number, z: number }, holding: string | null, lying: string | null, at: { x: number, z: number } | null, cards: number, lamps: number }} n what the story is doing now: the thing lying out and where
 * @returns {Cue | null}
 */
export function parisCue(n) {
  const caller = { x: n.zinc.x, z: n.zinc.z };
  if (n.beat === BEAT.MEET) return { key: '1.zinc', goal: { x: ZINC_AT.x, z: ZINC_AT.z }, caller, cueText: 'Zinc, asleep by the last green box on the towpath' };
  if (n.beat === BEAT.TOLD) return null; // (the stamp is on the card: she only watches)
  if (n.beat === BEAT.RIDE) return { key: '5.ride', goal: { x: RIDE_AT.x, z: RIDE_AT.z }, caller, cueText: 'The carousel in the garden, across the bridge' };
  if (n.beat === BEAT.LAMPS) { const l = LAMPS[Math.min(n.lamps, LAMPS.length - 1)]; return { key: `4.lamp${n.lamps}`, goal: { x: l.x, z: l.z }, caller, cueText: 'The bridge over the river: the lamps light as you pass' }; }
  const loaf = n.beat === BEAT.LOAF;
  if (n.holding) return { key: `${n.beat}.${loaf ? 'foot' : 'box'}`, goal: loaf ? FOOT : BOX, caller, cueText: loaf ? 'The foot of the zinc roof, by the tall building' : 'The last green box, by Zinc' };
  const where = n.at ?? (loaf ? LOAF_AT : CARD_AT[Math.min(n.cards, CARD_AT.length - 1)]);
  return { key: `${n.beat}.${loaf ? 'loaf' : `card${n.cards}`}`, goal: where, caller, take: n.lying ? [{ x: where.x, z: where.z, id: n.lying }] : null, cueText: loaf ? 'The long loaf, by the bakery door' : 'A postcard the wind blew away' };
}
