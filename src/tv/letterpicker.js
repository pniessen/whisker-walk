// The on-screen letter picker: a name typed with a pad (or a finger). The model
// here is DOM-free, like ui/catbuilder.js; letterpickerview.js is the card.
// Rules for a name come from the caller (`valid`), so a cat's name and the
// walking name can differ. No English in this file: the view reads every word
// from padwords.js (ids pad.picker.*).

export const COLS = 20; // half-key columns: a letter spans 2, so the staggered rows overlap the keys above and below
// QWERTY rows; the hyphen ends the bottom letter row. The home row starts at column 1, the bottom row at column 2 (as on a keyboard).
/** @type {[string, number][]} */
const ROWS = [['QWERTYUIOP', 1], ['ASDFGHJKL', 2], ['ZXCVBNM-', 4]];
const SPLIT = new Set([' ', '-']);

/** @typedef {{ type: string, ch?: string, text?: string }} PickerAction */
/** @typedef {{ text: string, max: number, min: number, shift: boolean, allow: RegExp, ok: (t: string) => boolean, done: 'ok' | 'cancel' | null, message: string | null }} Picker */
/** @typedef {{ id: string, kind: string, ch?: string, action?: PickerAction, row: number, col: number, span: number }} PickerKey */

/** { alphabet: a regex character-class body, max, min, initial, valid(text) -> bool }. */
/** @returns {Picker} */
export function newPicker({ alphabet = 'A-Za-z -', max = 16, min = 2, initial = '', valid = null } = /** @type {any} */ ({})) {
  const allow = new RegExp(`^[${alphabet}]$`);
  /** @param {string} t */
  const ok = (t) => (typeof valid === 'function' ? !!valid(t) : t.length >= min);
  const start = [...String(initial ?? '')].filter((c) => allow.test(c)).join('').slice(0, max);
  return { text: start, max, min, shift: false, allow, ok, done: null, message: null };
}

// The next letter starts a word: at the start, or after a space or hyphen.
/** @param {string} t */
const startsWord = (t) => t === '' || SPLIT.has(t[t.length - 1]);
/** @param {Picker} p */
const capital = (p) => p.shift || startsWord(p.text);

/** @param {Picker} p @param {PickerAction | null | undefined} action @returns {Picker} */
export function reducePicker(p, action) {
  if (!action || typeof action !== 'object' || p.done) return p;
  switch (action.type) {
    case 'add': {
      const ch = typeof action.ch === 'string' ? action.ch : '';
      if (ch.length !== 1 || !p.allow.test(ch)) return p;
      if (p.text.length >= p.max) return p;
      if (SPLIT.has(ch)) {
        if (startsWord(p.text)) return p; // no space or hyphen first, none twice in a row
        return { ...p, text: p.text + ch, shift: false, message: null };
      }
      const c = capital(p) ? ch.toUpperCase() : ch.toLowerCase();
      return { ...p, text: p.text + c, shift: false, message: null };
    }
    case 'back': return p.text ? { ...p, text: p.text.slice(0, -1), shift: false, message: null } : p;
    case 'clear': return p.text ? { ...p, text: '', shift: false, message: null } : p;
    case 'set': { // a suggested name: the whole text at once (letters, spaces and hyphens only)
      const t = typeof action.text === 'string' ? [...action.text].filter((c) => p.allow.test(c)).join('').slice(0, p.max) : '';
      return t ? { ...p, text: t, shift: false, message: null } : p;
    }
    case 'shift': return { ...p, shift: !p.shift };
    case 'ok':
      if (p.ok(p.text)) return { ...p, done: 'ok', message: null };
      return { ...p, message: p.text.length < p.min ? 'short' : 'blocked' };
    case 'cancel': return { ...p, done: 'cancel' };
    default: return p;
  }
}

/** The key grid: QWERTY rows (and the hyphen), then Shift / Space / Back / Cancel / OK in a 20-half-column row. `col` and `span` are grid columns (1-based). */
export function pickerKeys() {
  /** @type {PickerKey[]} */
  const keys = [];
  ROWS.forEach(([letters, first], row) => {
    [...letters].forEach((g, i) => keys.push({ id: g === '-' ? 'hyphen' : g, kind: 'letter', ch: g, row, col: first + i * 2, span: 2 }));
  });
  const bottom = /** @type {any[][]} */ ([['shift', 4, { type: 'shift' }], ['space', 6, { type: 'add', ch: ' ' }], ['back', 2, { type: 'back' }], ['cancel', 4, { type: 'cancel' }], ['ok', 4, { type: 'ok' }]]);
  let col = 1;
  for (const [id, span, action] of bottom) {
    keys.push({ id, kind: 'func', action, row: 3, col, span });
    col += span;
  }
  return keys;
}

/** @param {Picker} p */
export function pickerModel(p) {
  return {
    text: p.text,
    canOk: p.ok(p.text),
    message: p.message,
    shift: p.shift,
    capital: capital(p),
    full: p.text.length >= p.max,
    keys: pickerKeys(),
  };
}

/** The action a key id stands for. */
/** @param {string} id */
export function actionFor(id) {
  const k = pickerKeys().find((x) => x.id === id);
  if (!k) return null;
  return k.kind === 'letter' ? { type: 'add', ch: k.ch } : k.action;
}
