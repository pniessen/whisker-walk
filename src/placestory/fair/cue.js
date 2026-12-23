// What the Ginger Show-off's open step wants of her, for the cue marks (?cues=1; placestory/cuestory.js): him on arrival, then the bell pad, the
// star flag, the show's two turns, and on the walk she wins, the leg-up to the bandstand roof.
import * as L from './layout.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ step: number, show: { phase: string } | null, demo: boolean, practice: boolean, lost: boolean, friend: boolean, wonNow: boolean, tried: { ding: boolean, hop: boolean }, rival: { x: number, z: number }, perched: object | null, onRoof: boolean, crouched: boolean }} FairNow */

const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const pad = { x: L.PAD.x, z: L.PAD.z };
const star = { x: L.FLAG.x, z: L.FLAG.z };

// Her friend now: on the walk she won, the chalk mark, his back, the roof.
/** @returns {Cue | null} */
function legUpCue(/** @type {FairNow} */ n) {
  if (!n.wonNow || n.onRoof) return null;
  const m = L.MARKS[L.ROSETTE_MARK];
  const roof = { x: L.ROOF.x, z: L.ROOF.z, level: L.ROOF.y };
  if (n.perched) return { key: 'roof', cueText: 'Jump from his back up to the bandstand roof', goal: roof, take: [roof], beat: false };
  if (n.crouched) return { key: 'back', cueText: 'Hop up onto the ginger cat’s back, by the chalk mark', goal: m.crouch, take: [{ ...m.crouch, level: L.BACK_Y }], beat: false };
  return { key: 'mark', cueText: 'Sit on the chalk mark by the bandstand', goal: m.mark, caller: at(n.rival), take: [m.mark] };
}

/** @param {FairNow} n @returns {Cue | null} */
export function fairCue(n) {
  const rival = at(n.rival);
  if (n.demo) return null; // he is showing her: watch
  if (n.show) {
    if (n.show.phase === 'herDing') return { key: 'herDing', cueText: 'Your turn: run at the bell and pounce on its pad', goal: pad, take: [pad] };
    return n.show.phase === 'herHop' ? { key: 'herHop', cueText: 'Your turn: hop up to the star flag', goal: L.FLAG_ASK, take: [star] } : null;
  }
  if (n.friend && !n.lost) return legUpCue(n);
  if (n.step < 1) return { key: 'meet', cueText: 'Go to the ginger cat and take up his challenge', goal: rival, caller: rival };
  if (n.lost) return { key: 'again', cueText: 'Go back to the ginger cat and ask for a rematch', goal: rival, caller: rival };
  if (n.practice) return { key: 'hopping', cueText: 'Practise the star hop, over to the star flag', goal: L.boardSpot(), take: [star], beat: false };
  if (n.step < 2 && !n.tried.ding) return { key: 'ding', cueText: 'Run at the bell and pounce on its pad', goal: pad, take: [pad] };
  if (n.step < 2 && !n.tried.hop) return { key: 'flag', cueText: 'Hop up to the star flag', goal: L.FLAG_ASK, take: [star] };
  return { key: 'start', cueText: 'Tell the ginger cat you are ready for the show', goal: rival, caller: rival };
}
