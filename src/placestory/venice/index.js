// Venice S3: "The Bell Before Carnival" (the place story, four days). Read the design spec section 3.
import { venetiaCue } from './cue.js';
import { readState, slotsOf, dayOf, lampsLitCount, lightLamp, pickUpCord, takeBell, hangBell, finishStory, FLAG } from './rules.js';
import { LAMPS, LAMP_LISTEN, LAMP_LISTEN_R, LAMP_R, WELL, WELL_R, GLASS_BELL_SPOT, WORKSHOP_R, BELL_HOOK, BELL_HOOK_R, GONDOLA_START, GONDOLA_START_R, BAFFO_SPOT_D1, BAFFO_R } from './layout.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').VeniceStoryState} VeniceStoryState */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ text: string, run: () => void }} Act */

const dist2d = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/** @param {StoryHost} host */
export function start(host) {
  let st = readState(host.record());
  const { session } = host;
  const walk = /** @type {{ audio?: { trill?: (v: number) => void, chime?: () => void, tick?: (v: number) => void } }} */ (/** @type {unknown} */ (host.walk));

  function save() {
    host.setFlags(st.flags);
    host.advance(st.step);
    slotsOf(st).forEach((v, i) => host.setSlot(i, v));
    if (st.step === 5) {
      host.finish('the bell ringing across the lagoon');
      host.keep(0);
    }
  }

  function apply(/** @type {VeniceStoryState} */ next) {
    st = next;
    save();
  }

  save(); // normalize any out-of-sync state from device merges

  let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);
  let lampBeamPlayed = false;

  function lampLightAct(/** @type {At} */ p) {
    const day = dayOf(st);
    if (day !== 1) return null;

    const lit = lampsLitCount(st);
    if (lit >= 3) return null;

    const nextLamp = LAMPS[lit];
    const dist = dist2d(p, nextLamp);
    if (dist > LAMP_R) return null;

    return {
      text: `{Act} to light the lamp.`,
      run: () => {
        const next = lightLamp(st, lit);
        if (next) {
          apply(next);
          walk.audio?.chime?.();
          session.fx?.burst({ x: nextLamp.x, y: 1.5, z: nextLamp.z }, 0xffd700, 8);
          if (lampsLitCount(next) === 3) {
            walk.audio?.trill?.(1);
          }
        }
      },
    };
  }

  function cordPickupAct(/** @type {At} */ p) {
    const day = dayOf(st);
    if (day !== 2 || st.flags & FLAG.CORD_DROPPED) return null;

    const dist = dist2d(p, WELL);
    if (dist > WELL_R) return null;

    return {
      text: `{Act} to pick up the cord.`,
      run: () => {
        const next = pickUpCord(st);
        if (next) {
          apply(next);
          walk.audio?.trill?.(0.9);
          session.fx?.burst({ x: WELL.x, y: 1.3, z: WELL.z }, 0xc0a080, 10);
        }
      },
    };
  }

  function bellTakeAct(/** @type {At} */ p) {
    const day = dayOf(st);
    if (day !== 3 || st.flags & FLAG.GLASS_READY) return null;

    const dist = dist2d(p, GLASS_BELL_SPOT);
    if (dist > WORKSHOP_R) return null;

    return {
      text: `{Act} to take the bell.`,
      run: () => {
        const next = takeBell(st);
        if (next) {
          apply(next);
          walk.audio?.trill?.(0.8);
          session.fx?.burst({ x: GLASS_BELL_SPOT.x, y: 1.6, z: GLASS_BELL_SPOT.z }, 0x87ceeb, 12);
        }
      },
    };
  }

  function bellHangAct(/** @type {At} */ p) {
    const day = dayOf(st);
    if (day !== 4 || st.flags & FLAG.BELL_RUNG) return null;

    const dist = dist2d(p, BELL_HOOK);
    if (dist > BELL_HOOK_R) return null;

    return {
      text: `{Act} to hang the bell.`,
      run: () => {
        const next = hangBell(st);
        if (next) {
          apply(next);
          walk.audio?.chime?.();
          session.fx?.burst({ x: BELL_HOOK.x, y: 1.5, z: BELL_HOOK.z }, 0xffd700, 16);
        }
      },
    };
  }

  function gondolaRideAct(/** @type {At} */ p) {
    const day = dayOf(st);
    if (day !== 4 || !(st.flags & FLAG.BELL_RUNG)) return null;
    if (st.flags & FLAG.BELL_RUNG && st.bellHung) {
      // after riding gondola, story finishes
      return null;
    }

    const dist = dist2d(p, GONDOLA_START);
    if (dist > GONDOLA_START_R) return null;

    return {
      text: `{Act} to ride the gondola.`,
      run: () => {
        // The gondola ride exists; just complete the story after riding
        const next = finishStory(st);
        if (next) {
          apply(next);
          walk.audio?.trill?.(1);
        }
      },
    };
  }

  /** @returns {Act | null} */
  function act(/** @type {At} */ p) {
    const day = dayOf(st);
    if (!day || st.step === 5) return null;

    if (day === 1) return lampLightAct(p);
    if (day === 2) return cordPickupAct(p);
    if (day === 3) return bellTakeAct(p);
    if (day === 4) return bellHangAct(p) ?? gondolaRideAct(p);

    return null;
  }

  return {
    update(/** @type {number} */ _dt, /** @type {number} */ _t, /** @type {At} */ _p) {
      // No continuous animation for now; could add lamp flickering, etc.
    },
    prompt: (/** @type {At} */ p) => { lastPrompt = act(p); return lastPrompt?.text ?? null; },
    cue: () => venetiaCue(st, session.cat.position),
    interact() { lastPrompt?.run?.(); },
    paused() {}, // multi-cat co-walk: story stays running
    dispose() {}, // cleanup if needed
    get state() { return st; },
  };
}

export const story = { start };
