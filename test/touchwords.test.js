// The touch form of every line that names a key (src/touchwords.js): no key name is left, and the live choice follows the input last used.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { touchWords, touchNow, resetTouchNow } from '../src/touchwords.js';
import { padFix, tvState, resetTv } from '../src/tvseam.js';

const SKIP = /touchwords\.js$|\/tv\/|coop\/padtext/; // (the rule itself, the pad's words, the second cat's pad words)
// lines a phone is never given: the keyboard form of a line that has its own touch form (skate.tricks, TOUCH_HINT)
const KEYBOARD_ONLY = /^Shift creep$|^Try a trick: Space or A|^Arrows\/WASD move$|^Space jump\/climb\/pounce$|^Esc pause$|^E or Enter: first button|^Click a place or path, or use the arrows/; // (the walk's keys list, the trials' and the world map's keyboard footers: each is chosen only when there is no touch)
/** @param {string} dir @returns {string[]} */
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') && !SKIP.test(p) ? [p] : []; });
const NAMED = /\b(?:[Pp]ress|[Hh]old|[Hh]it)\s+(?:E|Enter|Space|Esc|V|C|M)\b|^E\s+—|\bEsc\b|\bSpace\b|[Aa]rrow keys|\bWASD\b|\b(?:[Uu]se|[Pp]ress) the arrows?\b|\bShift\b/;
const LEFT = /\b(?:E|Enter|Space|Esc|V|C|Tab|WASD|Shift)\b(?! —)|\b[Aa]rrows?\b/;
const strings = walk('src').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)].map((m) => m[2]).filter((s) => !s.includes(' · ') && !s.includes('|') && !KEYBOARD_ONLY.test(s) && s.length > 8 && s.length < 200 && NAMED.test(s)));
const lines = [...new Set(strings)];

describe('touchWords', () => {
  it('rewrites the examples', () => {
    expect(touchWords('Press E at the paw prints, and follow them')).toBe('Tap the yellow button at the paw prints, and follow them');
    expect(touchWords('press E to pick it up')).toBe('tap the yellow button to pick it up');
    expect(touchWords('Press Space to pounce')).toBe('Tap the paw to pounce');
    expect(touchWords('E — pet Mochi')).toBe('Pet Mochi');
    expect(touchWords('Nothing to say here')).toBe('Nothing to say here');
  });
  it('mends the lines a young reader found wrong', () => {
    const rows = [
      ['←↑↓→/WASD move · Space jump · E do it · V meow · C photo · Esc pause', ''], // every button is on the screen: no key line
      ['←↑↓→/WASD swim · hold Space to float up · E do it · V meow · C photo · Esc pause', ''],
      ['Space to pounce', 'Tap the paw to pounce'],
      ['Pop! E to swoop', 'Pop! Tap the yellow button to swoop'],
      ['E do it/sniff', 'Tap the yellow button to do it/sniff'],
      ['C photo', 'Tap 📷 to take a photo'],
      ['M sound', 'Tap 🔊 to turn sound on or off'],
      ['The arrow keys move', 'The circle moves you'],
      ['Click a place or path, or use the arrows. + - zoom, [ ] tilt, Space-drag looks around.', 'Tap a place or path. Pinch to zoom.'],
      ['E or Enter: first button    Esc: second button', ''],
      ['Tab next', ''],
      ['Hold Shift to creep', 'Push gently to creep'], // a gentle push of the circle creeps (player.js isStalkMag)
      ['Press M for the map', 'Tap 🔊 for the map'], // (M is the sound key, so the speaker; the game has no such line)
      ['Pick up an apple in the grass (E) and take it', 'Pick up an apple in the grass and take it'],
      ['Press C. Point at an animal. Click.', 'Tap 📷. Point at an animal. Tap the screen.'],
      ['Enter a save code first.', 'Enter a save code first.'],
    ];
    for (const [from, to] of rows) expect(touchWords(from)).toBe(to);
  });
  it('leaves no key name in the touch form of any line in the game', () => {
    expect(lines.length).toBeGreaterThan(40);
    const changed = lines.map((s) => [s, touchWords(s)]);
    const left = changed.filter(([, t]) => LEFT.test(t.replace(/\$\{[^}]*\}/g, '')));
    mkdirSync('tools/verify/touch-words-pics', { recursive: true });
    writeFileSync('tools/verify/touch-words-pics/changed-lines.txt', changed.filter(([s, t]) => s !== t).map(([s, t]) => `${s}\n  -> ${t}`).join('\n'));
    expect(left).toEqual([]);
  });
});

describe('the input last used decides', () => {
  beforeEach(() => { resetTv(); resetTouchNow(); });
  it('is keys with no touch, and touch only after a touch', () => {
    expect(touchNow()).toBe(false);
    expect(padFix('Press E to pet')).toBe('Press E to pet');
  });
  it('a pad keeps the pad words even after a touch (the chunk fix wins)', () => {
    tvState.input = 'pad'; tvState.fix = (s) => s.replace('E', 'A');
    expect(padFix('Press E')).toBe('Press A');
  });
  it('cat one without a pad of their own keeps the touch words while the other cat plays on a pad', async () => {
    const { coop } = await import('../src/coopseam.js');
    tvState.input = 'pad'; tvState.fix = (s) => s.replace('E', 'A'); coop.oneOwn = true;
    vi.stubGlobal('document', { addEventListener() {}, body: { classList: { contains: (c) => c === 'touch-mode' } } });
    try { expect(padFix('Press E')).toBe('Tap the yellow button'); } finally { coop.oneOwn = false; vi.unstubAllGlobals(); }
  });
});
