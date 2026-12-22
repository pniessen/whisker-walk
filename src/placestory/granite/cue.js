// What Granite Valley's story wants of her (pure; cuestory.js asks, docs/superpowers/specs/2026-12-08-cue-language-design.md). Shared marks only: Call rings from Bramwell or a pika, a Twinkle on each thing to take,
// the Pillar and the paw trail through the help ladder. While the dusk glow plays (the picnic) NO cue is given, so no Pillar clashes with the glowing falls (design section 5).
import { stageOf, hayCount, rippleCount } from './rules.js';
import { HAY_SPOTS, HAY_BOX, RIPPLES, BASKET_AT, SUPPER, LOOKOUT, ROPE, LATCH } from './layout.js';
import { BEAR_SPOTS, PIKAS } from '../../world/graniteliveplan.js';

/** @typedef {{ x: number, z: number }} Pt */
/**
 * @param {import('./rules.js').GraniteState} st
 * @param {{ holding: string | null, atLookout: boolean, rope: boolean, glow: boolean }} now what the walk is doing: the thing in her mouth, on the lookout, the rope sticking, the picnic on
 * @returns {import('../cuestory.js').Cue | null}
 */
export function graniteCue(st, now) {
  const stage = stageOf(st.step);
  if (!stage || now.glow) return null;
  if (stage === 1) return { key: '1.latch', goal: LATCH, caller: BEAR_SPOTS.tug, cueText: 'Bramwell is tugging at the locker' };
  if (stage === 2) {
    const n = hayCount(st);
    if (now.holding?.startsWith('hay')) return { key: `2.box.${n}`, goal: HAY_BOX, caller: PIKAS[2].spots[0], n, cueText: 'The pikas\' hay box' };
    const take = HAY_SPOTS.map((p, i) => ({ x: p.x, z: p.z, id: `hay${i}`, i })).filter((p) => !(st.hay & (1 << p.i)));
    return { key: `2.hay.${n}`, goal: take[0], caller: BEAR_SPOTS.nap, take, n, cueText: 'Hay on the nap rock' };
  }
  if (stage === 3) {
    const n = rippleCount(st);
    if (now.holding === 'basket') return { key: '3.supper', goal: SUPPER, caller: BEAR_SPOTS.camp, cueText: 'Supper at the campsite' };
    if (st.caught) return { key: '3.basket', goal: BASKET_AT, caller: BASKET_AT, take: [{ x: BASKET_AT.x, z: BASKET_AT.z, id: 'basket' }], cueText: 'Bramwell\'s fish basket' };
    const next = RIPPLES.find((_, i) => !(st.ripples & (1 << i))) ?? RIPPLES[0];
    return { key: `3.ripples.${n}`, goal: next, caller: next, take: [{ x: next.x, z: next.z }], n, cueText: 'A ripple in the falls pool' };
  }
  if (!now.atLookout) return { key: '4.climb', goal: LOOKOUT, caller: PIKAS[0].spots[0], cueText: 'The lookout, up the ledges' };
  return { key: '4.rope', goal: ROPE, caller: ROPE, paused: !now.rope, cueText: 'The pulley rope' };
}
