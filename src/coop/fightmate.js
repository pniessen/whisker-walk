// Couch play in the ?flow=1 fight (the tag-team, src/ui/flowteam.js): the pad that is not the fighter's answers too,
// with the same buttons (A pounce, X swipe, B or a sideways stick dodge), sent as 'mate:' keys. The fighter's own pad
// is the walk's code to read; only cat two's stick is read here, since cat one is halted while cat two fights.
import { flowFighting } from '../ui/fightanswer.js';
import { PAD_BUTTONS, isPressed } from '../gamepadinput.js';

const PUSH = 0.6, REST = 0.3; // as flowfightui.js: a sideways push from rest is a Dodge
const KEYS = /** @type {[number, string][]} */ ([[PAD_BUTTONS.A, 'pounce'], [PAD_BUTTONS.X, 'swipe'], [PAD_BUTTONS.B, 'dodge']]);

export function createFightMate() {
  const seats = /** @type {const} */ ([0, 1]).map(() => ({ down: /** @type {boolean[] | null} */ (null), rested: false }));
  const reset = () => { for (const s of seats) { s.down = null; s.rested = false; } };
  return {
    /** One frame. `fighter`: the slot in the fight (0 or 1); `padOf(slot)`: that slot's pad snapshot. */
    step(/** @type {{ key: (k: string) => void } | null | undefined} */ fight, /** @type {number} */ fighter, /** @type {(slot: number) => import('../types/coop.js').PadSnapshot | undefined} */ padOf) {
      if (!fight || !flowFighting()) { reset(); return; }
      for (let slot = 0; slot < 2; slot++) {
        const mate = slot !== fighter;
        if (!mate && slot === 0) continue;
        const pad = padOf(slot);
        if (!pad) continue;
        const s = /** @type {typeof seats[number]} */ (seats[slot]);
        const down = KEYS.map(([b]) => isPressed(pad.buttons?.[b]));
        const who = mate ? 'mate' : 'pad';
        const was = s.down;
        if (mate && was) KEYS.forEach(([, name], /** @type {number} */ i) => { if (down[i] && !was[i]) fight.key(`${who}:${name}`); });
        s.down = down; // a button already held as the fight began never counts
        const x = pad.axes?.[0] || 0, z = pad.axes?.[1] || 0;
        if (Math.hypot(x, z) < REST) s.rested = true;
        else if (s.rested && Math.abs(x) >= PUSH && Math.abs(x) > Math.abs(z)) { s.rested = false; fight.key(`${who}:sidestep`); }
      }
    },
  };
}
