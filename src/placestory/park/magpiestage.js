// Day 2 (the magpie): it chatters on the lamp post (the tell), hops branch to branch toward the nest. Charge it and it flies off;
// too slow, and the hen herself drives it off. It comes three times; after three misses less often, after six it gives up. Between
// visits the hen is off the nest until the cat has sat still below the oak, and then she goes back to the eggs.
import { MOVING } from './rules.js';
import { OAK, LAMP, HOPS, GONE, NEST, HIGH } from './spots.js';
import { NO_MARKS } from './stage.js';

/** @typedef {import('./stage.js').Ctx} Ctx */
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export const TELL_S = 2.2;
export const HOP_S = 2.1; // each hop: fly 1.3, then wait
export const CHARGE = 2.8; // m/s: a charge
export const CHARGE_R = 9;
export const CHASED_TO_WIN = 3;
export const MISSES_TO_QUIT = 6;
export const gapFor = (/** @type {number} */ misses) => (misses >= 3 ? 30 : 12);
const SIT_S = 3;

/** @param {Ctx} c */
export function createMagpieStage(c) {
  const { S } = c;
  const m = S.magpie;
  let phase = /** @type {'quiet' | 'tell' | 'hop' | 'driven' | 'gone' | 'rest'} */ ('quiet');
  let timer = 6, k = 0, chased = 0, misses = 0, sit = 0, henOn = true, tidy = 0;
  const outcome = { chased: 0, misses: 0 };
  const hide = () => { m.group.visible = false; };
  function visitOver(/** @type {boolean} */ wasChased, /** @type {number} */ d) {
    if (wasChased) { chased++; henOn = false; S.hen.fly({ x: HIGH.x - 0.6, y: HIGH.y - 0.5, z: HIGH.z }, 1, 0.6); S.rest.set(S.hen, 'alarm'); S.voice.chink(d); }
    else { misses++; c.scare(); S.voice.chatter(d); }
    outcome.chased = chased; outcome.misses = misses;
    phase = 'gone';
    tidy = 2.6;
    m.fly(GONE, 2.4, 2);
    m.flap();
    if (chased >= CHASED_TO_WIN || misses >= MISSES_TO_QUIT) phase = 'rest';
  }
  return {
    outcome,
    targets: () => NO_MARKS,
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ p, /** @type {number} */ sp) {
      const d = dist(p, OAK);
      m.group.visible = phase !== 'quiet'; // (the last visit's fly-off, 'rest', is seen too)
      if (phase === 'quiet') {
        if (!henOn) { // the hen waits above until the cat has sat still below the oak
          sit = d < 9 && sp <= MOVING ? sit + dt : 0;
          if (sit >= SIT_S) { henOn = true; S.send(S.hen, 1.4); }
          return;
        }
        if (d > 18) return;
        timer -= dt * (sp <= MOVING ? 2 : 1);
        if (timer <= 0) {
          phase = 'tell'; timer = TELL_S; k = 0;
          m.place(LAMP); m.group.visible = true;
          S.rest.set(m, 'chatter');
          S.voice.chatter(d);
        }
      } else if (phase === 'tell') {
        timer -= dt;
        if (timer <= 0) { phase = 'hop'; timer = 0; k = 0; S.rest.set(m, 'sit'); }
      } else if (phase === 'hop' || phase === 'driven') {
        const at = m.group.position;
        if (phase === 'hop' && sp > CHARGE && dist(p, at) <= CHARGE_R) { visitOver(true, d); return; }
        timer -= dt;
        if (phase === 'hop' && timer <= 0) {
          if (k < HOPS.length) { m.fly(HOPS[k], 1.3, 0.5); timer = HOP_S; k++; } else {
            // it is at the nest: the hen puffs up and drives it off
            phase = 'driven'; timer = 1.2;
            S.hen.fly({ x: NEST.x + 0.5, y: NEST.y + 0.5, z: NEST.z + 0.3 }, 0.5, 0.3);
            S.rest.set(S.hen, 'puff');
            S.voice.chatter(d);
          }
        } else if (phase === 'driven' && timer <= 0) { S.send(S.hen, 0.8); visitOver(false, d); }
      } else if (phase === 'gone' || phase === 'rest') {
        tidy -= dt;
        if (tidy <= 0) {
          hide();
          if (phase === 'rest') {
            phase = 'quiet'; timer = 1e9;
            // the cock lands beside her and sings, close
            S.cock.fly({ x: p.x + 1, y: S.y(p) + 0.1, z: p.z + 0.5 }, 1.2, 0.8);
            S.rest.set(S.cock, 'sing');
            S.voice.song(0);
            S.later(9, () => S.send(S.cock, 2));
            if (!henOn) { henOn = true; S.send(S.hen, 1.4); }
            c.complete();
            return;
          }
          phase = 'quiet'; timer = gapFor(misses);
        }
      }
    },
    get chased() { return chased; },
    get misses() { return misses; },
    dispose: hide,
  };
}
