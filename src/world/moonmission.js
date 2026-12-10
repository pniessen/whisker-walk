// =============================================================================
// THE MOON'S MISSION: THE PURE STEP MACHINE (milestone 2: chapter 1, "Power"). No THREE, no clock, no random number, no
// save write: it takes the `state.moon` record and an event and answers the next record; world/moonbaselive.js carries it
// out on a walk and writes it back.
//
// WHAT IS SAVED (state.moon.step, state.moon.cells; src/progression.js sanitises both):
//   step 0  nothing yet: Pip is asleep by the lander
//   step 1  Pip is awake (the Interact button woke him)
//   step 2  one power cell is in the Core (cells bit 0 = the Ridge cell, bit 1 = the Rover cell, either order)
//   step 3  both cells are in the Core, the wake-up beat not yet seen (it plays the next time she is near the dome)
//   step 4  the base is awake: lights, dome glow, the board lit. Chapter 1 is done.
//   step 5  (milestone 5, "Aim") Earth is found: the Mouse and the Cat are traced in the telescope on Star Hill (state.moon.scope bits 0 and 1;
//           the other three star pictures are for the finding and change no step). The Old Dish turns to Earth.
//   step 6  (milestone 6, "Hello") the postcard is in the rocket: a stamp was chosen at the Message Desk (state.moon.stamp 0 paw, 1 star, 2 heart),
//           carried to the rocket's mailbox slot and posted
//   step 7  the rocket was launched with the postcard in it: "sent, reply waiting". Saved: the reply is shown on the next walk without a relaunch
//   step 8  Earth answered: her stamp blinked back on its night side. The story is done (the Moon Badge, 40 paws).
// (this machine never lowers a step and never raises one past 8.)
// CHAPTER 4, THE DEEP CELL (milestone 8; optional, no step of its own): `cells` bit 2. The third cell waits on its pedestal in the Lava Tube's chamber; carried to the
// Core once the base is awake (step 4 or more), it goes into the Core's third socket: the Star Garden blooms and Earth's finale is bigger. Any time after the base wakes,
// before or after the story; bit 2 is never lowered and never changes a step.
// A cell she is CARRYING is never saved: an unplugged cell is always back at its own spot on the next walk.
//
// ANY ORDER: Pip first, then the two cells in either order, then the Core. normalize() repairs whatever a merge of two
// devices, an old build or a hostile save leaves (a cell in the Core with Pip asleep is Pip awake; step 4 is both cells in), so
// there is always a next goal and no stuck state. A step done by ANYONE in the room is credited the same way (credit()).
// =============================================================================

export const STEP = Object.freeze({ asleep: 0, pip: 1, one: 2, both: 3, awake: 4, aimed: 5, loaded: 6, sent: 7, replied: 8 });
export const STAMPS = 3; // a paw, a star, a heart
export const STORY_SCOPE = 3; // scope bits 0 and 1: the Mouse and the Cat
export const CELLS = Object.freeze([Object.freeze({ id: 0, name: 'ridge' }), Object.freeze({ id: 1, name: 'rover' })]);
export const CELL_BITS = 3;
export const DEEP = 2; // the Deep Cell's id (cells bit 2)

/** @type {(v: unknown, lo: number, hi: number) => number} */
const int = (v, lo, hi) => { const n = /** @type {number} */ (v); return Number.isInteger(n) && n >= lo ? Math.min(hi, n) : lo; };
/** @type {(n: number) => number} */
const bits = (n) => (n & 1) + ((n >> 1) & 1);

// A well-formed record from any input. Pure; idempotent (normalize(normalize(x)) equals normalize(x)).
/** @typedef {{ step?: number, cells?: number, scope?: number, stamp?: number }} MoonRec */
/** @typedef {{ kind?: string, cell?: number, id?: number }} MoonEv */
/** @param {MoonRec | null | undefined} moon */
export function normalize(moon) {
  const m = moon && typeof moon === 'object' ? moon : {};
  let step = int(m.step, 0, 9);
  let cells = int(m.cells, 0, 7); // bits 0 and 1 are this chapter's two cells; bit 2 is the Deep Cell's (chapter 4), kept as it is
  if (step >= STEP.awake) cells |= CELL_BITS; // the base is awake: both cells are in
  else {
    const n = bits(cells & CELL_BITS);
    if (n > 0) step = Math.max(step, n === 2 ? STEP.both : STEP.one); // a cell in the Core means Pip is awake
  }
  return { step, cells };
}

/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const pipAwake = (moon) => normalize(moon).step >= STEP.pip;
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const baseAwake = (moon) => normalize(moon).step >= STEP.awake;
/** @type {(moon: MoonRec | null | undefined, id: number) => boolean} */
export const cellIn = (moon, id) => (normalize(moon).cells & (1 << id)) !== 0;
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const deepIn = (moon) => (normalize(moon).cells & (1 << DEEP)) !== 0; // the Deep Cell is in the Core
/** @type {(moon: MoonRec | null | undefined) => number} */
export const scopeBits = (moon) => { const n = /** @type {number} */ (moon?.scope); return Number.isInteger(n) && n >= 0 ? n & 31 : 0; };
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const storyTraced = (moon) => (scopeBits(moon) & STORY_SCOPE) === STORY_SCOPE;
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const earthFound = (moon) => normalize(moon).step >= STEP.aimed;
/** @type {(moon: MoonRec | null | undefined) => number} */
export const stampOf = (moon) => { const n = /** @type {number} */ (moon?.stamp); return Number.isInteger(n) && n >= 0 && n < STAMPS ? n : -1; };
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const postcardLoaded = (moon) => normalize(moon).step >= STEP.loaded;
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const rocketSent = (moon) => normalize(moon).step >= STEP.sent;
/** @type {(moon: MoonRec | null | undefined) => boolean} */
export const storyDone = (moon) => normalize(moon).step >= STEP.replied;

// The next record after an event; `moon` itself is never touched and the other keys of the save record come back as they were.
// events: { kind: 'wake' } (Pip woke), { kind: 'plug', cell: 0 | 1 } (a cell went into the Core), { kind: 'beat' } (the wake-up
// beat was seen). Anything else, a cell that does not exist, a plug before Pip is awake: no change (changed false).
/** @param {MoonRec | null | undefined} moon @param {MoonEv} ev */
export function apply(moon, ev) {
  const cur = normalize(moon);
  const base = moon && typeof moon === 'object' ? moon : {};
  let { step, cells } = cur;
  let scope = scopeBits(base);
  let stamp = stampOf(base);
  const kind = ev && typeof ev === 'object' ? ev.kind : null;
  if (kind === 'wake') {
    if (step < STEP.pip) step = STEP.pip;
  } else if (kind === 'plug' && (ev.cell === 0 || ev.cell === 1 || ev.cell === DEEP)) {
    if (step < STEP.pip || (ev.cell === DEEP && step < STEP.awake)) return { moon: { ...base, ...cur }, changed: false, effect: null }; // the Deep Cell is for a woken base
    cells |= 1 << ev.cell;
  } else if (kind === 'beat') {
    if (step === STEP.both) step = STEP.awake;
  } else if (kind === 'trace' && Number.isInteger(ev.id) && /** @type {number} */ (ev.id) >= 0 && /** @type {number} */ (ev.id) < 5) {
    scope |= 1 << /** @type {number} */ (ev.id); // a star picture traced (any time: the stars are free to everyone)
  } else if (kind === 'aim') {
    // nothing to add: the lift below does it when the base is awake and the Mouse and the Cat are traced
  } else if (kind === 'stamp' && Number.isInteger(ev.id) && /** @type {number} */ (ev.id) >= 0 && /** @type {number} */ (ev.id) < STAMPS) {
    // milestone 6: a stamp chosen at the Message Desk (once Earth is found; she may change her mind until the postcard is posted)
    if (step < STEP.aimed || step >= STEP.loaded) return { moon: { ...base, ...cur }, changed: false, effect: null };
    stamp = /** @type {number} */ (ev.id);
  } else if (kind === 'load') {
    if (step !== STEP.aimed || stampOf({ stamp }) < 0) return { moon: { ...base, ...cur }, changed: false, effect: null };
    step = STEP.loaded;
  } else if (kind === 'launch') {
    if (step !== STEP.loaded) return { moon: { ...base, ...cur }, changed: false, effect: null };
    step = STEP.sent;
  } else if (kind === 'reply') {
    if (step !== STEP.sent) return { moon: { ...base, ...cur }, changed: false, effect: null };
    step = STEP.replied;
  } else {
    return { moon: { ...base, ...cur }, changed: false, effect: null };
  }
  const next = normalize({ step, cells });
  if (next.step === STEP.awake && (scope & STORY_SCOPE) === STORY_SCOPE) next.step = STEP.aimed; // the base is awake and Earth was found in the stars
  const was = scopeBits(base);
  const changed = next.step !== cur.step || next.cells !== cur.cells || scope !== was || stamp !== stampOf(base);
  const effect = !changed ? null
    : kind === 'stamp' ? 'stamp' : kind === 'load' ? 'load' : kind === 'launch' ? 'launch' : kind === 'reply' ? 'reply'
    : kind === 'trace' ? (next.step === STEP.aimed && cur.step < STEP.aimed ? 'earth' : 'trace')
    : kind === 'aim' ? 'earth'
    : kind === 'wake' ? 'wake' : kind === 'plug' ? (ev.cell === DEEP ? 'deep' : next.step === STEP.both ? 'both' : 'plug') : next.step === STEP.aimed ? 'aimed' : 'awake';
  return { moon: { ...base, ...next, ...(scope || 'scope' in base ? { scope } : {}), ...(stamp >= 0 || 'stamp' in base ? { stamp } : {}) }, changed, effect };
}

// A step done by anyone in the room, as the Market's treat teamwork credits the partner: the same events, from the wire. A hostile or
// future event (an unknown kind, a cell that is not 0 or 1, a prototype key) is ignored. Pure.
/** @param {MoonRec | null | undefined} moon @param {MoonEv} ev */
export function credit(moon, ev) {
  if (!ev || typeof ev !== 'object' || typeof ev.kind !== 'string') return apply(moon, {});
  if (ev.kind === 'wake') return apply(moon, { kind: 'wake' });
  if (ev.kind === 'plug' && (ev.cell === 0 || ev.cell === 1 || ev.cell === DEEP)) return apply(moon, { kind: 'plug', cell: ev.cell });
  if (ev.kind === 'launch') return apply(moon, { kind: 'launch' }); // anyone's press launches for everyone: it moves a device only if its own postcard is in the rocket
  return apply(moon, {});
}

// What the gold ring points at next: { kind: 'pip' | 'cell' | 'core' | 'scope' | 'desk' | 'rocket' | 'button' | 'reply' | 'cave' | 'done', cell? }. `carrying` is the cell in her mouth (0, 1) or
// null. Always answers; 'done' only when the base is awake or the wake-up beat is all that is left.
/** @param {MoonRec | null | undefined} moon */
export function nextGoal(moon, carrying = /** @type {number | null | undefined} */ (null), card = false) {
  const cur = normalize(moon);
  if (cur.step < STEP.pip) return { kind: 'pip' };
  if (carrying === DEEP && cur.step >= STEP.awake && !(cur.cells & (1 << DEEP))) return { kind: 'core', cell: DEEP }; // the Deep Cell is in her mouth: to the Core
  if (cur.step >= STEP.replied) return cur.cells & (1 << DEEP) ? { kind: 'done' } : { kind: 'cave' }; // the story is told: the glowing cell in the cave is what is left
  if (cur.step === STEP.awake) return { kind: 'scope' }; // the base is awake: the telescope on Star Hill is next
  // chapter 3 (milestone 6): the Message Desk, the rocket's slot (with the postcard in her mouth), the big red button, the ridge
  if (cur.step === STEP.aimed) return card ? { kind: 'rocket' } : { kind: 'desk' };
  if (cur.step === STEP.loaded) return { kind: 'button' };
  if (cur.step === STEP.sent) return { kind: 'reply' };
  if (cur.step >= STEP.both) return { kind: 'done' };
  if ((carrying === 0 || carrying === 1) && !(cur.cells & (1 << carrying))) return { kind: 'core', cell: carrying };
  const missing = CELLS.find((c) => !(cur.cells & (1 << c.id)));
  return missing ? { kind: 'cell', cell: missing.id } : { kind: 'done' };
}

// The board's six pictures, each done or not (the Mission Board draws them): Pip, the Ridge cell, the Rover cell, the base, the rocket (sent)
// and Earth (answered). Milestone 6 added the last two.
/** @param {MoonRec | null | undefined} moon */
export function boardMarks(moon) {
  const cur = normalize(moon);
  return [cur.step >= STEP.pip, !!(cur.cells & 1), !!(cur.cells & 2), cur.step >= STEP.awake, cur.step >= STEP.sent, cur.step >= STEP.replied];
}
