// Review 2026-12-05, #5: a tab that sees another tab save this cat stops writing and asks to reload.
import { describe, it, expect } from 'vitest';
import { watchOtherTabs, OTHER_TAB_LINE } from '../src/othertab.js';
import { createProgression } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';

const SAVE_KEY = 'whisker-walk-save';

function fakePage() {
  const listeners = {};
  const body = { children: [], appendChild(el) { this.children.push(el); } };
  const doc = {
    body,
    createElement: () => {
      const el = { style: {}, handlers: {}, addEventListener(t, fn) { el.handlers[t] = fn; } };
      return el;
    },
  };
  const win = {
    reloads: 0,
    location: { reload: () => { win.reloads += 1; } },
    addEventListener: (t, fn) => { listeners[t] = fn; },
    removeEventListener: (t) => { delete listeners[t]; },
    fire: (key, newValue) => listeners.storage?.({ key, newValue }),
  };
  return { win, doc, body };
}

describe('another tab saves this cat', () => {
  it('this tab stops writing, shows the card once, and reloads on a tap', () => {
    const storage = memoryStorage({}, { removeItem: true });
    const progression = createProgression(storage);
    progression.addPoints(5);
    const { win, doc, body } = fakePage();
    watchOtherTabs({ win: /** @type {any} */ (win), storage, saveKey: SAVE_KEY, progression, doc: /** @type {any} */ (doc) });
    // the other tab's walk: the shared storage changes, then the event arrives
    const theirs = JSON.stringify({ ...JSON.parse(storage.getItem(SAVE_KEY)), lifetimePoints: 99 });
    storage.setItem(SAVE_KEY, theirs);
    win.fire(SAVE_KEY, theirs);
    expect(body.children).toHaveLength(1);
    expect(body.children[0].textContent).toBe(OTHER_TAB_LINE);
    progression.addPoints(5); // this tab's stale copy must not go over theirs
    expect(storage.getItem(SAVE_KEY)).toBe(theirs);
    win.fire(SAVE_KEY, theirs);
    expect(body.children).toHaveLength(1);
    body.children[0].handlers.click();
    expect(win.reloads).toBe(1);
  });
  it('a setting, another player\'s save or a cleared store changes nothing', () => {
    const storage = memoryStorage({}, { removeItem: true });
    const progression = createProgression(storage);
    progression.addPoints(5);
    const { win, doc, body } = fakePage();
    watchOtherTabs({ win: /** @type {any} */ (win), storage, saveKey: SAVE_KEY, progression, doc: /** @type {any} */ (doc) });
    win.fire('whisker-walk-settings', '{"sound":false}');
    win.fire('whisker-walk-save.p2', '{"version":4}');
    win.fire(null, null);
    expect(body.children).toHaveLength(0);
    const mine = storage.getItem(SAVE_KEY);
    progression.addPoints(5);
    expect(storage.getItem(SAVE_KEY)).not.toBe(mine);
  });
});
