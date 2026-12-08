// The small word under each touch button (pounce, meow, photo) stays
// until that button has been used twice, not for a fixed number of walks
// (guided-first-walk design, section 4). The counts are the device's own, in
// a small localStorage key of their own (the buttons are the device's, not
// the save's); main.js counts a use when a button does its thing.

export const BUTTON_USES_KEY = 'whisker-walk-buttons';

// (The yarn button went in the controls review, 2026-11-19; a stored count
// for it is dropped as any unknown name is.)
export const WORD_BUTTONS = Object.freeze(['pounce', 'meow', 'camera']);
export const USES_TO_KNOW = 2;

// The counts, cleaned: each button 0..USES_TO_KNOW, anything else dropped.
export function sanitizeButtonUses(/** @type {unknown} */ v) {
  const out = /** @type {Record<string, number>} */ ({});
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const b of WORD_BUTTONS) {
    const n = /** @type {Record<string, number>} */ (v)[b];
    if (Number.isInteger(n) && n > 0) out[b] = Math.min(USES_TO_KNOW, n);
  }
  return out;
}

// buttonWords(uses) -> { pounce, meow, camera }: true while that
// button still shows its word (touchui.js setLabels takes this).
export function buttonWords(/** @type {unknown} */ uses) {
  const u = sanitizeButtonUses(uses);
  const out = /** @type {Record<string, boolean>} */ ({});
  for (const b of WORD_BUTTONS) out[b] = (u[b] ?? 0) < USES_TO_KNOW;
  return out;
}

// One more use of `name`. Returns the new counts, or null when nothing
// changed (not one of the three, or already known).
export function countButtonUse(/** @type {unknown} */ uses, /** @type {string} */ name) {
  if (!WORD_BUTTONS.includes(name)) return null;
  const u = sanitizeButtonUses(uses);
  if ((u[name] ?? 0) >= USES_TO_KNOW) return null;
  return { ...u, [name]: (u[name] ?? 0) + 1 };
}

// createButtonUses(storage) -> { words(), use(name) }. Storage that is full
// or switched off just means the words stay a little longer.
export function createButtonUses(/** @type {Pick<Storage, 'getItem' | 'setItem'>} */ storage) {
  let uses = /** @type {Record<string, number>} */ ({});
  try { uses = sanitizeButtonUses(JSON.parse(storage.getItem(BUTTON_USES_KEY) ?? 'null')); } catch { uses = {}; }
  return {
    // Which buttons still show their word (touchui.js setLabels).
    words: () => buttonWords(uses),
    // A button was used. true when its count changed.
    use(/** @type {string} */ name) {
      const next = countButtonUse(uses, name);
      if (!next) return false;
      uses = next;
      try { storage.setItem(BUTTON_USES_KEY, JSON.stringify(uses)); } catch { /* not fatal */ }
      return true;
    },
  };
}
