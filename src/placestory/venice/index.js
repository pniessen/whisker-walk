// Venice S3: "The Bell Before Carnival" (the place story, four days). Read the design spec section 3.
// S5a: High water (after the story is told; behind ?carnival=1).
import { venetiaCue } from './cue.js';
import { storyAnswers } from '../../answers/index.js';
import { readState, slotsOf, dayOf, lampsLitCount, lightLamp, pickUpCord, takeBell, hangBell, finishStory, FLAG } from './rules.js';
import { LAMPS, LAMP_LISTEN, LAMP_LISTEN_R, LAMP_R, WELL, WELL_R, GLASS_BELL_SPOT, WORKSHOP_R, BELL_HOOK, BELL_HOOK_R, GONDOLA_START, GONDOLA_START_R, BAFFO_SPOT_D1, BAFFO_R, BAFFO_SPOT_S5A, BAFFO_S5A_R, BOARD_HEAP, BOARD_HEAP_R, BOARD_GAPS, BOARD_GAP_R, BOOT_BOX, BOOT_BOX_R, MIRROR_LOOK } from './layout.js';
import { carnivalOn } from '../../carnivalflag.js';
import { isTideDay, readS5aState, slotsOfS5a, pickupBoard, layBoard, takeBoots, S5A_FLAG, S5A_KEEP } from './s5a.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').VeniceStoryState} VeniceStoryState */
/** @typedef {import('./s5a.js').S5aState} S5aState */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ text: string, run: () => void }} Act */

const dist2d = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/** @param {StoryHost} host */
export function start(host) {
  let st = readState(host.record());
  let s5a = readS5aState(host.record());
  const { session } = host;
  const walk = /** @type {{ audio?: { trill?: (v: number) => void, chime?: () => void, tick?: (v: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const sayWords = storyAnswers(host, walk); // every press answers (src/answers/index.js): the reaction, its sound, its line
  const say = (/** @type {import('../../answers/index.js').Kind} */ kind, /** @type {At} */ at, /** @type {string} */ lineId) => sayWords(kind, at, { lineId });

  const isTide = carnivalOn() && st.step === 5 && isTideDay(new Date().toISOString().slice(0, 10));

  function save() {
    host.setFlags(st.flags);
    host.advance(st.step);
    slotsOf(st).forEach((v, i) => host.setSlot(i, v));
    slotsOfS5a(s5a).forEach((v, i) => host.setSlot(i, v));
    if (st.step === 5) {
      host.finish('the bell ringing across the lagoon');
      host.keep(0);
      if (s5a.bootsWorn) host.keep(S5A_KEEP.TIDEBOOTS);
      if (s5a.boardsLaid >= 3) host.setFlags(st.flags | S5A_FLAG.BOARDS_HUNG);
    }
  }

  function apply(/** @type {VeniceStoryState} */ next) {
    st = next;
    save();
  }

  function applyS5a(/** @type {S5aState} */ next) {
    s5a = next;
    if (next.bootsWorn && next.boardsLaid >= 3) {
      host.setFlags(st.flags | S5A_FLAG.BOARDS_HUNG);
      host.keep(S5A_KEEP.TIDEBOOTS);
    }
    slotsOfS5a(s5a).forEach((v, i) => host.setSlot(i, v));
  }

  save(); // normalize any out-of-sync state from device merges

  let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);
  let lampBeamPlayed = false;

  // S5a: High water interactions
  function boardPickupAct(/** @type {At} */ p) {
    if (!isTide) return null;
    const dist = dist2d(p, BOARD_HEAP);
    if (dist > BOARD_HEAP_R) return null;
    return {
      text: '{Act} to pick up a board.',
      run: () => {
        const next = pickupBoard(s5a);
        if (next) {
          applyS5a(next);
          say('take', { x: BOARD_HEAP.x, y: 1.5, z: BOARD_HEAP.z }, 'answer.take.board.s5a');
        } else {
          say('notyet', { x: BOARD_HEAP.x, y: 1.5, z: BOARD_HEAP.z }, 'answer.notyet.s5a');
        }
      },
    };
  }

  function boardLayAct(/** @type {At} */ p) {
    if (!isTide || !s5a.boardInHand) return null; // need a board in hand
    const gapIdx = s5a.boardsLaid;
    if (gapIdx >= 3) return null; // already laid all 3
    const gap = BOARD_GAPS[gapIdx];
    if (!gap) return null;
    const dist = dist2d(p, gap);
    if (dist > BOARD_GAP_R) return null;
    return {
      text: '{Act} to lay the board.',
      run: () => {
        const next = layBoard(s5a);
        if (next) {
          applyS5a(next);
          say('give', { x: gap.x, y: 1.3, z: gap.z }, 'answer.give.board.s5a');
          if (next.boardsLaid === 3) {
            walk.audio?.chime?.();
          }
        } else {
          say('notyet', { x: gap.x, y: 1.3, z: gap.z }, 'answer.notyet.board.s5a');
        }
      },
    };
  }

  function bootsTakeAct(/** @type {At} */ p) {
    if (!isTide || s5a.boardsLaid < 3 || s5a.bootsWorn) return null;
    const dist = dist2d(p, BOOT_BOX);
    if (dist > BOOT_BOX_R) return null;
    return {
      text: '{Act} to take the boots.',
      run: () => {
        const next = takeBoots(s5a);
        if (next) {
          applyS5a(next);
          say('accept', { x: BOOT_BOX.x, y: 1.5, z: BOOT_BOX.z }, 'answer.accept.boots.s5a');
          walk.audio?.trill?.(1);
        } else {
          say('notyet', { x: BOOT_BOX.x, y: 1.5, z: BOOT_BOX.z }, 'answer.notyet.s5a');
        }
      },
    };
  }

  function mirrorLookAct(/** @type {At} */ p) {
    if (!isTide) return null;
    const dist = dist2d(p, MIRROR_LOOK);
    if (dist > 3) return null; // larger reach for the mirror
    return {
      text: '{Act} to look.',
      run: () => {
        say('look', { x: MIRROR_LOOK.x, y: 0.5, z: MIRROR_LOOK.z }, 'answer.look.mirror.s5a');
      },
    };
  }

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
          say('success', { x: nextLamp.x, y: 1.5, z: nextLamp.z }, 'answer.success.lamp');
          if (lampsLitCount(next) === 3) {
            walk.audio?.trill?.(1);
          }
        } else say('notyet', { x: nextLamp.x, y: 1.5, z: nextLamp.z }, 'answer.notyet.venice'); // (a press the rules refuse is answered too)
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
          say('take', { x: WELL.x, y: 1.3, z: WELL.z }, 'answer.take.cord');
        } else say('notyet', { x: WELL.x, y: 1.3, z: WELL.z }, 'answer.notyet.venice');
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
          say('take', { x: GLASS_BELL_SPOT.x, y: 1.6, z: GLASS_BELL_SPOT.z }, 'answer.take.bell');
        } else say('notyet', { x: GLASS_BELL_SPOT.x, y: 1.6, z: GLASS_BELL_SPOT.z }, 'answer.notyet.venice');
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
          say('give', { x: BELL_HOOK.x, y: 1.5, z: BELL_HOOK.z }, 'answer.give.bellhang');
        } else say('notyet', { x: BELL_HOOK.x, y: 1.5, z: BELL_HOOK.z }, 'answer.notyet.venice');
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
          say('use', { x: GONDOLA_START.x, y: 1.5, z: GONDOLA_START.z }, 'answer.use.gondola');
        } else say('notyet', { x: GONDOLA_START.x, y: 1.5, z: GONDOLA_START.z }, 'answer.notyet.venice');
      },
    };
  }

  /** @returns {Act | null} */
  function act(/** @type {At} */ p) {
    const day = dayOf(st);
    if (!day) return null;

    if (st.step === 5 && isTide) {
      // S5a: High water (after story is done)
      return boardPickupAct(p) ?? boardLayAct(p) ?? bootsTakeAct(p) ?? mirrorLookAct(p);
    }

    if (st.step === 5) return null; // story done, not a tide day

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
