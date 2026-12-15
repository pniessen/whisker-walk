// Source pins on the page's CSS and small UI modules (docs/test-diet.md, step 6): no DOM or layout engine in these tests, so
// the rules are read as text.
import { describe, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { pinsTable } from './helpers/pins.js';

const css = () => readSource('src/style.css');

describe('screens and styles (source pins)', () => {
  pinsTable('the styles and UI wiring are as pinned', [
    ['couch mode keeps each hint bar to its own half and hides the one-player strip while it shows', () => {
      const cards = readSource('src/coop/cards.js');
      expect(cards).toMatch(/\.coop-hints span\{[^}]*max-width:calc\(50% - \.6em\)/);
      expect(cards).toContain('body:has(>.coop-hints:not([hidden])) #hud-controls{display:none}');
    }],
    ['no prompt pill under a crossing card', () => {
      expect(css()).toMatch(/body:has\(#overlay:not\(\.hidden\) \.cross-card\) #hud-prompt\s*\{[^}]*display: none/);
    }],
    // (It stuck to the bottom of the scrolling panel until 2026-12-10, over the last line: now it has a row of its own.)
    ["the summary's Continue stays on screen under its scrolling words, never over them (it used to sit below the fold)", () => {
      const rule = /\.summary-card \.primary \{([^}]*)\}/.exec(css())?.[1] ?? '';
      expect(rule).not.toMatch(/position:/);
      expect(readSource('src/ui/summarycard.css')).toMatch(/\.summary-body \{[^}]*overflow-y:\s*auto/);
      expect(readSource('src/ui/summarycard.css')).toMatch(/\.summary-foot \{[^}]*flex:\s*none/);
      expect(css()).toMatch(/\.screen-panel \{[^}]*overflow-y:\s*auto/);
      const walk = readSource('src/game/walk.js');
      expect(walk.indexOf('summary-foot')).toBeGreaterThan(walk.indexOf('summary-body'));
      expect(walk.indexOf('btn-summary-continue')).toBeGreaterThan(walk.indexOf('summary-foot'));
    }],
    ['the light paw is drawn with a mask and keeps an emoji halo fallback', () => {
      expect(css()).toMatch(/@supports \(\(-webkit-mask-image/);
      expect(css()).toMatch(/\.paw \{[^}]*drop-shadow/);
    }],
    ['the chat tray closes when any other button is pressed', () => {
      const src = readSource('src/ui/chatwheel.js');
      expect(src).toMatch(/document\.addEventListener\('pointerdown', onOtherButton, true\)/);
      expect(src).toMatch(/if \(btn && !wrap\.contains\(btn\)\) closeTray\(\)/);
      expect(src).toMatch(/document\.removeEventListener\('pointerdown', onOtherButton, true\)/);
    }],
    ['a photo measures its range from the cat and its direction from the camera', () => {
      expect(readSource('src/game/photo.js')).toMatch(/return pickPhotoSubject\(candidates, camera\.position, player\.position, player\.forward\(\)\)/);
    }],
  ]);
});
