// The touch form of a line that names a key. A leaf (no imports) beside tvseam.js, used where the text is SHOWN (padFix), so a world's words
// are written once, with the key. On a tablet there is no E: the player taps the yellow button. The input last used decides, live (touchNow).
const BTN = 'the yellow button';
/** @type {Record<string, string>} */
const KEY = { E: BTN, Enter: BTN, Space: 'the paw', V: '😺', C: '📷', Esc: '⏸', M: '🔊' };
/** @type {Record<string, string>} */
const ACT = { photo: 'take a photo', sound: 'turn sound on or off', pause: 'pause' };
const KEYS = 'E|Enter|Space|V|C|Esc|M';
const cap = (/** @type {string} */ v, /** @type {string} */ s) => (v[0] === v[0].toUpperCase() ? s[0].toUpperCase() + s.slice(1) : s);

/** @param {string} text */
export function touchWords(text) {
  if (typeof text !== 'string' || text === '') return text;
  if (/^←↑↓→\/WASD (?:move|swim) · |^E or Enter: first button|^Tab next\b/.test(text)) return ''; // (the key strip and the footer: every button is on the screen, so no line)
  if (/^Click a place or path, or use the arrows/.test(text)) return 'Tap a place or path. Pinch to zoom.'; // (pinch zooms the walk map: worldwalk/gestures.js)
  return text
    .replace(/\b([Tt])he arrow keys (?:move|steer)\b/g, (_, t) => `${t}he circle moves you`)
    .replace(/ \(E\)/g, '')
    .replace(new RegExp(`^(E|Space|V|C|Esc|M) (photo|sound|pause|do|interact|jump|move|swim|meow)\\b`), (_, k, w) => `Tap ${KEY[k]} to ${ACT[w] ?? w}`)
    .replace(/\bThe arrow keys are\b/, 'The circle is')
    .replace(/^E\s+—\s+(\S)/, (_, c) => c.toUpperCase())
    .replace(/\b(Press|press|Hit|hit|Hold|hold)\s+the arrow keys\b/g, (_, v) => (/^[Hh]/.test(v) ? cap(v, 'hold') : cap(v, 'push')) + ' the circle')
    .replace(/\b([Uu]se) the arrows?\b/g, (_, v) => `${v} the circle`)
    .replace(/^Arrow keys to\b/, 'Push the circle to')
    .replace(/\b[Tt]he arrow keys\b/g, (k) => `${k[0]}he circle`)
    .replace(/←↑↓→\/WASD|Arrows\/WASD|[Aa]rrow keys|WASD/g, 'the circle')
    .replace(/\b(Press|press|Hit|hit|Hold|hold)\s+(Shift)\b/g, (_, v) => cap(v, 'push gently'))
    .replace(/\b(Press|press|Hit|hit|Hold|hold)\s+(E|Enter|Space|V|C|Esc|M)\b(\s+or\s+(?:E|Enter|Space|V|C|Esc|M)\b)?/g, (_, v, k) => `${cap(v, /^[Hh]old/.test(v) ? 'hold' : 'tap')} ${KEY[k]}`)
    .replace(new RegExp(`\\b(${KEYS})\\s+or\\s+(${KEYS})\\b`, 'g'), (_, a) => KEY[a])
    .replace(new RegExp(`\\b(${KEYS}) to\\b`, 'g'), (_, k, i, all) => `${i === 0 || /[.!?]\s$/.test(all.slice(Math.max(0, i - 2), i)) ? 'Tap' : 'tap'} ${KEY[k]} to`)
    .replace(/\b(Esc|Space|Tab)\b/g, (k) => (k === 'Tab' ? 'the button' : KEY[k]))
    .replace(/\bClick\.$/, 'Tap the screen.')
    .replace(/\b([Cc])lick\b/g, (_, c) => (c === 'C' ? 'Tap' : 'tap'));
}

let last = /** @type {'keys' | 'touch' | null} */ (null);
let wired = false;
/** True while touch is the input last used: a key press after it (a keyboard on an iPad) gives the keys back. Start-up, tiny, no chunk needed. */
export function touchNow() {
  const doc = typeof document !== 'undefined' ? document : null;
  if (!doc || typeof doc.addEventListener !== 'function') return false;
  if (!wired) {
    wired = true;
    doc.addEventListener('keydown', (e) => { if (e.key && e.key.length > 0) last = 'keys'; }, true);
    doc.addEventListener('touchstart', () => { last = 'touch'; }, { capture: true, passive: true });
    doc.addEventListener('pointerdown', (e) => { last = e.pointerType === 'touch' || e.pointerType === 'pen' ? 'touch' : 'keys'; }, true);
  }
  if (last) return last === 'touch';
  return !!doc.body?.classList?.contains('touch-mode');
}

/** Tests: forget the last input. */
export function resetTouchNow() { last = null; }
