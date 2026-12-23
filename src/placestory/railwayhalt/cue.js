// What Hazel Halt's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the stationmaster is who calls. No arrows in the world: the shared marks only.
import { BEAT, TICKET_AT, MASTER_AT, POST_AT, BENCH_AT } from './beats.js';

/** Way-points from the game's own route-finder (play-test 2026-12-23): the shelter's open side, and the footpath's bend before Far End. */
const SHELTER_VIA = [{ x: -4, z: -2.5 }];
const FOOTPATH_VIA = [{ x: 31, z: -3 }];

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, holding: string | null }} n what the story is doing now
 * @returns {Cue | null}
 */
export function railwayhaltCue(n) {
  const caller = { x: MASTER_AT.x, z: MASTER_AT.z };
  if (n.beat === BEAT.TICKET) {
    if (n.holding === 'ticket') return { key: '1.master', goal: caller, caller, cueText: 'The stationmaster, on the platform' };
    return { key: '1.ticket', goal: { x: TICKET_AT.x, z: TICKET_AT.z }, via: SHELTER_VIA, caller, take: [{ x: TICKET_AT.x, z: TICKET_AT.z, id: 'ticket' }], cueText: 'A paper ticket under the shelter bench' };
  }
  if (n.beat === BEAT.FAREND) {
    if (n.holding === 'stamped') return { key: '2.post', goal: { x: POST_AT.x, z: POST_AT.z }, via: FOOTPATH_VIA, caller, cueText: 'The ticket post at Far End, along the footpath' };
    return { key: '2.stamped', goal: caller, caller, take: [{ x: MASTER_AT.x, z: MASTER_AT.z, id: 'stamped' }], cueText: 'The stamped ticket, by the stationmaster' };
  }
  if (n.beat === BEAT.POND) return { key: '3.bench', goal: { x: BENCH_AT.x, z: BENCH_AT.z }, via: FOOTPATH_VIA, caller, cueText: 'The bench at Far End: sit and watch the pond' };
  if (n.beat === BEAT.HOME) return { key: '4.home', goal: caller, caller, cueText: 'Back to the stationmaster on the platform' };
  return null;
}
