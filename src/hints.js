// Hints: one short line the first time something comes up (design section 4,
// .claude/plans/guided-first-walk-design.md, 2026-11-15). Plain logic: no
// DOM, no THREE, no network, no dice. The words are in tutorialwords.js
// (hint.<id>); the screen is whoever is handed in as show / hide.
//
// The rules:
//   - one hint at a time, never two;
//   - a hint goes away when the child does the thing, or after HINT_SHOW_S;
//   - at most one new hint every HINT_GAP_S;
//   - each hint is shown at most `max` times, counted on the save
//     (tutorial.hints), so a child is told once or twice and then left alone;
//   - none while a guided step is open (setBlocked, for the guided walk);
//   - a `task: true` hint (one that sends her off to do a thing, and would read like a story step) waits while a place story's step is open (setStory, game/tips.js);
//   - none at all with "Show tips" off;
//   - a `device: true` row is counted on this device only (src/hintdevice.js), never on the save,
//     so it is not in HINT_IDS and the save never keeps it.
//
// A hint is offered in one of two ways. A POLLED hint has a `when(f)` over
// the facts the walk gathers a few times a second (game/tips.js builds them).
// An EVENT hint has none: the game offers it by name the moment the thing
// happens (offer(id, slots)). Either may have an `until(f)`: true once the
// child has done the thing, which puts the hint away early. done(id) does the
// same for a thing that is an event (a meow, a chat line).
//
// A hint with `soon: true` follows on from the one before it, so offer()
// ignores the gap for it (every other rule still applies, and it still
// starts the gap again for the hints after it).
//
// A PLACE'S OWN HINT (the Rooftops' is the first row, the Market's the
// second, the house's the third, Lighthouse Point's the fourth): add a row
//   { id: '<place>', max: 1, ring: null, when: (f) => f.place === '<area id>' }
// its `hint.<id>` line in tutorialwords.js, and its picture in game/tips.js
// HINT_PICS. f.place is the walk's area id. Put it FIRST in HINTS: the table
// is walked in order and the first due hint wins, and a place's own hint
// should go up at the walk's first check, ahead of any other that is due then.
// The six place hints lead the table (roofs, market, house, lighthouse, greenhouse, reef) for that reason;
// one walk is in one place, so they are never due together.
//
// `ring` names the control the line is about, for the guided walk's ring
// (step 3 of the build); nothing here draws it.

export const HINT_SHOW_S = 12;
export const HINT_GAP_S = 60;
// The save keeps each count in 0..HINT_COUNT_MAX (progression.js cleans it).
export const HINT_COUNT_MAX = 3;

// "Walk two" in the design's table: any walk but the very first.
const later = (f) => f.walkNo >= 2;
/** @param {import('./types/gamefights.js').WalkFacts} f */
const inGardenAfterAFew = (f) => f.place === 'garden' && (f.t ?? 0) >= 3 && !f.card;
/** @param {import('./types/gamefights.js').WalkFacts} f */
const cardUp = (f) => !!f.card;

// A hint refused during the 60 s gap is not counted; it comes back later (intended).
export const HINTS = Object.freeze([
  { id: 'roofs', max: 1, task: true, ring: null, when: (f) => f.place === 'roofs' },
  { id: 'market', max: 1, task: true, ring: null, when: (f) => f.place === 'market' },
  { id: 'house', max: 1, task: true, ring: null, when: (f) => f.place === 'house' },
  { id: 'lighthouse', max: 1, task: true, ring: null, when: (f) => f.place === 'lighthouse' },
  { id: 'greenhouse', max: 1, task: true, ring: null, when: (f) => f.place === 'greenhouse' },
  { id: 'reef', max: 1, task: true, ring: null, when: (f) => f.place === 'reef' },
  // The Secret Garden's first visit on this device: a few seconds in, never over a story or job card (`card`, tips.js walkFacts).
  { id: 'garden', max: 1, device: true, ring: null, when: inGardenAfterAFew, until: cardUp },
  { id: 'look', max: 2, task: true, ring: 'look', when: (f) => later(f) && f.t >= 15 && !f.looked, until: (f) => f.looked },
  { id: 'creep', max: 2, ring: 'move', until: (f) => f.stalking },
  { id: 'jump', max: 2, ring: 'pounce', when: (f) => f.canJump && !f.perched, until: (f) => f.perched },
  { id: 'hop', max: 1, ring: 'pounce', when: (f) => f.perched, until: (f) => !f.perched },
  // A find twinkling nearby: above `photo` so it wins when both are due at the
  // same check. `find-kept` follows it right away (soon); `map` is shown by the
  // home screen, never the walk.
  { id: 'find', max: 1, task: true, ring: null, when: (f) => f.findNear, until: (f) => !f.findNear },
  { id: 'photo', max: 2, task: true, ring: 'camera', when: (f) => later(f) && f.critterNear && !f.camera, until: (f) => f.camera },
  { id: 'frame', max: 2, ring: null, when: (f) => f.camera, until: (f) => !f.camera },
  // The found yarn ball (controls review, 2026-11-19): the first time one is
  // close and in view, no ring (there is no button to point at). `bat` is for
  // a ball she picked up and put down without batting it yet.
  { id: 'yarn', max: 1, task: true, ring: null, when: (f) => f.yarnNear && f.bats === 0, until: (f) => f.bats > 0 || f.yarnHeld },
  { id: 'bat', max: 1, task: true, ring: null, when: (f) => f.toy && !f.yarnHeld && f.bats === 0, until: (f) => !f.toy || f.bats > 0 },
  { id: 'yarn-carry', max: 1, ring: null, when: (f) => f.yarnHeld, until: (f) => !f.yarnHeld },
  { id: 'find-kept', max: 1, task: true, ring: null, soon: true },
  { id: 'map', max: 1, ring: null },
  { id: 'call', max: 1, task: true, ring: 'meow', when: (f) => later(f) && f.strayFar },
  { id: 'sniff', max: 2, task: true, ring: null },
  { id: 'box', max: 1, task: true, ring: null, when: (f) => f.nearBox && !f.inBox, until: (f) => f.inBox },
  { id: 'help', max: 1, task: true, ring: 'prompt', when: (f) => f.helpInView, until: (f) => !f.helpInView },
  { id: 'hiss', max: 1, ring: null },
  { id: 'dog', max: 1, ring: null },
  { id: 'swim', max: 1, ring: null, when: (f) => f.inWater, until: (f) => !f.inWater },
  { id: 'carry', max: 1, ring: null, when: (f) => f.carrying, until: (f) => !f.carrying },
  { id: 'home', max: 2, task: true, ring: 'pause', when: (f) => later(f) && f.t >= 90 },
  { id: 'chat', max: 1, task: true, ring: 'chat', when: (f) => f.room && f.t >= 20 },
  { id: 'rival', max: 1, ring: null },
  { id: 'stranger', max: 1, ring: null, when: (f) => f.challenge, until: (f) => !f.challenge },
  // Never offered here: main.js toasts it when T is pressed, and counts it on
  // the save through this table so a few walks are enough.
  { id: 'tkey', max: 3, ring: null },
].map((h) => Object.freeze(h)));

// The save's hints: every row but the device-only ones (their counts live on the device, not in tutorial.hints).
export const HINT_IDS = Object.freeze(HINTS.filter((h) => !h.device).map((h) => h.id));
export const DEVICE_HINT_IDS = Object.freeze(HINTS.filter((h) => h.device).map((h) => h.id));
const BY_ID = new Map(HINTS.map((h) => [h.id, h]));

export function hintMax(id) {
  return BY_ID.get(id)?.max ?? 0;
}

// createHints({ count, countUp, enabled, show, hide })
//   count(id)      -> times this hint has been shown (the save's number)
//   countUp(id)    -> called once each time a hint goes up
//   enabled()      -> false with "Show tips" off
//   show({ id, ring, slots }), hide()  -> the screen
// Every one is optional, so a test can hand in only what it looks at.
export function createHints({ count = () => 0, countUp = () => {}, enabled = () => true, show = () => {}, hide = () => {} } = /** @type {any} */ ({})) {
  let showing = /** @type {{ hint: { id: string, task?: boolean, until?: (facts: unknown) => boolean }, left: number } | null} */ (null); // { hint, left }
  let sinceLast = Infinity; // seconds since a hint last went up
  let blocked = false;
  let story = false; // a place story's step is open: `task` hints wait (not shown, not counted)

  const putAway = () => {
    if (!showing) return;
    showing = null;
    hide();
  };
  const mayShow = (hint, gap = HINT_GAP_S) => !!hint && !showing && !blocked && !(story && hint.task) && enabled() && sinceLast >= gap && count(hint.id) < hint.max;
  const putUp = (hint, slots) => {
    showing = { hint, left: HINT_SHOW_S };
    sinceLast = 0;
    countUp(hint.id);
    show({ id: hint.id, ring: hint.ring, slots: slots || {} });
  };

  return {
    get showing() {
      return showing ? showing.hint.id : null;
    },
    get blocked() {
      return blocked;
    },
    // The guided walk holds the hints back while one of its steps is open.
    setBlocked(v) {
      blocked = !!v;
      if (blocked) putAway();
    },
    // A place story's step opened (true) or closed: a `task` hint on screen goes, and the others wait for the step to end.
    setStory(/** @type {boolean} */ v) { story = !!v; if (story && showing?.hint.task) putAway(); },
    // The thing just happened: show its hint if the rules allow. true when it
    // went up. A hint that could not go up is not counted, so the next time
    // the thing happens it is offered again.
    offer(id, slots) {
      const hint = BY_ID.get(id);
      if (!mayShow(hint, hint?.soon ? 0 : HINT_GAP_S)) return false;
      putUp(hint, slots);
      return true;
    },
    // The child did the thing this hint is about.
    done(id) {
      if (showing && showing.hint.id === id) putAway();
    },
    // Once a frame (or a few times a second) with the walk's facts. With
    // "Show tips" switched off mid-walk the hint on screen goes at once.
    update(dt, facts) {
      if (Number.isFinite(dt) && dt > 0) sinceLast += dt;
      if (showing) {
        if (!enabled()) { putAway(); return; }
        showing.left -= Number.isFinite(dt) && dt > 0 ? dt : 0;
        const did = !!facts && !!showing.hint.until && !!showing.hint.until(facts);
        if (did || showing.left <= 0) putAway();
        return;
      }
      if (!facts || blocked || !enabled() || sinceLast < HINT_GAP_S) return;
      for (const hint of HINTS) {
        if (hint.when && !(story && hint.task) && count(hint.id) < hint.max && hint.when(facts)) {
          putUp(hint, null);
          return;
        }
      }
    },
    // The walk is over: nothing stays on screen.
    end() {
      putAway();
    },
  };
}
