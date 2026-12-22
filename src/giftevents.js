// Gift events: a one-off party a gift code switches on (the first is a
// birthday). A code's reward may carry `events: [id]`; the save
// keeps the ids in `state.events` (progression.js), the same way it keeps the
// accessories, and progression.hasEvent(id) answers whether this save has one.
//
// This file is the table of known events and the pure questions about them:
// whether one is on now (its window, in local time), the outfits that come
// with it (rebuilt into owned on every load, so a cloud load never loses
// them), the day key for "once a day" things. DOM-free, no imports, never
// reads the clock unless the caller lets it default.

// The birthday: the id a code grants now. The camp gathering (world/camp) reads it through progression.hasEvent.
export const BIRTHDAY_EVENT = 'bday-party';
// Saves made before that hold the birthday under an id ending in a day. It is the same event, and it stays in the save
// exactly as written (an older build only knows that spelling), so never rewrite one.
export const OLD_BIRTHDAY_ID_RE = /^bday-\d{4}-\d{2}-\d{2}$/;
// The birthday kitten (CATALOG.cats): what the birthday's present holds.
export const BIRTHDAY_KITTEN = 'ribbonkit';

// id -> { wear: [accessory ids], wearOnOpen: accessory id, present: cat id }. When it is on is WINDOWS below.
const EVENTS = Object.freeze({
  [BIRTHDAY_EVENT]: Object.freeze({
    // the Birthday Hat comes with the event only (no code lists it), so a
    // save that opened the code before it existed gains it on its next load
    wear: Object.freeze(['partyhat', 'bdayrosette', 'bdayballoon', 'cakecharm', 'birthdayhat']),
    // the moment her code opens the birthday, her cat is wearing this
    // (once only: a hat she takes off later stays off)
    wearOnOpen: 'birthdayhat',
    // the wrapped present on home (ui/party.js): opened once, it gives this cat
    present: BIRTHDAY_KITTEN,
  }),
});

export const EVENT_IDS = Object.freeze(Object.keys(EVENTS));
// id -> the party's last day, [year, month 1-12, day], or null: not on now. An event is on from the moment its code is
// opened until the end of that day, local time. To hold the party again, write its last day here.
/** @type {Record<string, readonly number[] | null>} */
const WINDOWS = { [BIRTHDAY_EVENT]: null };
/** @type {Map<string, readonly number[] | null>} */ const forced = new Map();
// A ceiling on state.events for a hostile payload.
export const EVENTS_MAX = 32;

// The table's id for a saved or granted id, or null: an old birthday id is the birthday.
/** @param {unknown} id @returns {string | null} */
export function eventKey(id) {
  if (typeof id !== 'string') return null;
  if (Object.hasOwn(EVENTS, id)) return id;
  return OLD_BIRTHDAY_ID_RE.test(id) ? BIRTHDAY_EVENT : null;
}

export function isEventId(id) {
  return eventKey(id) !== null;
}

// Known ids only, one per event, unchanged, at most EVENTS_MAX. When a save holds both spellings of the birthday (two
// devices merged), the old one is kept: every build knows it.
export function sanitizeEvents(v) {
  if (!Array.isArray(v)) return [];
  const byKey = new Map();
  for (const id of v) {
    const key = eventKey(id);
    if (key !== null && (!byKey.has(key) || byKey.get(key) === key)) byKey.set(key, id);
  }
  return [...byKey.values()].slice(0, EVENTS_MAX);
}

// For tests and harness pages: give `id` a window, null for none, undefined to go back to WINDOWS.
/** @param {string} id @param {readonly number[] | null | undefined} last */
export function setEventWindow(id, last) {
  if (last === undefined) forced.delete(id);
  else forced.set(id, last);
}

// The first moment after the event's last day, in local time, or null with no window.
/** @param {string} id @returns {number | null} */
export function eventEndsAt(id) {
  const key = eventKey(id);
  const last = key === null ? null : forced.has(key) ? forced.get(key) : WINDOWS[key];
  return last ? new Date(last[0], last[1] - 1, last[2] + 1, 0, 0, 0, 0).getTime() : null;
}

// True while `id` is a known event with a window and `now` is before the end of
// its last day (local time). Whether this save has the event is hasEvent's question.
/** @param {string} id @param {Date | number} [now] */
export function eventWindowOpen(id, now = new Date()) {
  const end = eventEndsAt(id);
  const t = now instanceof Date ? now.getTime() : Number(now);
  return end !== null && Number.isFinite(t) && t < end;
}

/** @param {unknown} id */
function entry(id) {
  const key = eventKey(id);
  return key === null ? null : EVENTS[key];
}

// The outfits an event gives, [] for anything else.
export function eventWear(id) {
  return entry(id)?.wear ?? [];
}

// The outfit an event puts on the cat the moment its code opens it, or null.
export function eventWearOnOpen(id) {
  return entry(id)?.wearOnOpen ?? null;
}

// The cat an event's present holds, or null.
export function eventPresent(id) {
  return entry(id)?.present ?? null;
}

// 'YYYY-MM-DD' of `now` in local time: the key for "once a day".
export function localDay(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
