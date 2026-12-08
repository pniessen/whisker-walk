import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { pauseCardHtml } from '../src/game/walkcards.js';

// The pause menu must not move under the finger (blind playthrough, walk 2): the premise is drawn
// above the buttons, and a card centred on the screen shifted its buttons ~50 px when they came after the card opened. jsdom has no layout,
// so this pins the two halves: the buttons and everything below them are the same HTML with or without the list, and the touch card is
// anchored to the bottom edge (so growth above goes upward). The measured proof was a real Chrome run at 390x844 (see the pull request).
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const tail = (html) => html.slice(html.indexOf('<div class="screen-actions">'));

describe('the pause card keeps its buttons still', () => {
  it('draws the premise above the buttons, and the buttons block the same either way', () => {
    const plain = pauseCardHtml({ welcome: null, touch: true, mode: 'back', story: true });
    const withPremise = pauseCardHtml({ welcome: null, touch: true, mode: 'back', story: true, premise: 'A sock is lost.' });
    expect(withPremise).toContain('pause-premise');
    expect(withPremise.indexOf('pause-premise')).toBeLessThan(withPremise.indexOf('btn-resume'));
    expect(tail(withPremise)).toBe(tail(plain));
    expect(withPremise).not.toContain('pause-extras'); // the errands list is in the HUD only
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
