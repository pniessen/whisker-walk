import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { pauseCardHtml } from '../src/game/walkcards.js';

// The pause menu must not move under the finger (blind playthrough, walk 2): the goals list ("today's extras") and the premise are drawn
// above the buttons, and a card centred on the screen shifted its buttons ~50 px when they came after the card opened. jsdom has no layout,
// so this pins the two halves: the buttons and everything below them are the same HTML with or without the list, and the touch card is
// anchored to the bottom edge (so growth above goes upward). The measured proof was a real Chrome run at 390x844 (see the pull request).
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const tail = (html) => html.slice(html.indexOf('<div class="screen-actions">'));
const rows = [{ text: 'Pounce on three toys', done: false, progress: 0, target: 3 }, { text: 'Say hello', done: true, progress: 1, target: 1 }];

describe('the pause card keeps its buttons still', () => {
  it('draws the extras and the premise above the buttons, and the buttons block the same either way', () => {
    const sound = { sound: true, music: true, zoom: 2 };
    const plain = pauseCardHtml({ welcome: null, touch: true, mode: 'paused', sound, story: true });
    const withExtras = pauseCardHtml({ welcome: null, touch: true, mode: 'paused', sound, story: true, extras: rows, premise: 'A sock is lost.', extrasLabel: "Today's extras" });
    expect(withExtras).toContain('pause-extras');
    expect(withExtras.indexOf('pause-extras')).toBeLessThan(withExtras.indexOf('btn-resume'));
    expect(tail(withExtras)).toBe(tail(plain));
  });
  it('anchors the touch card to the bottom edge, so a list that appears pushes upward', () => {
    const rule = css.match(/body\.touch-mode \.pause-card\s*\{([^}]*)\}/);
    expect(rule, 'a touch-mode .pause-card rule').toBeTruthy();
    expect(rule[1]).toMatch(/align-content:\s*end/);
  });
  it('the card is still the grid that rule works on, full height', () => {
    const base = css.match(/\n\.pause-card\s*\{([^}]*)\}/)[1];
    expect(base).toMatch(/display:\s*grid/);
    expect(base).toMatch(/height:\s*100%/);
  });
});
