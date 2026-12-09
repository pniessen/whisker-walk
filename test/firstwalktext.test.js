// First-walk text fixes (fun review 2026-12, item 11): "1/6" is explained the first time, in both word sets; the seal ride's line is not given a lead;
// the Reef's soft line ("Hold on! Steer gently…") stands under the points pill.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { feedToast } from '../src/game/straycare.js';
import { discoveryText } from '../src/ui/hud.js';
import { LINES } from '../src/world/reefsealridewords.js';
import { placeBelow } from '../src/world/guideroom.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { readSource } from './helpers/readsrc.js';

describe('the feeding toast', () => {
  it('the colony\'s first meal says what 1/6 means; later meals do not', () => {
    expect(feedToast('Pumpkin', 1, 6, true)).toBe('You fed Pumpkin 🐟 — 1/6 · 6 meals and Pumpkin will trust you');
    expect(feedToast('Pumpkin', 2, 6, false)).toBe('You fed Pumpkin 🐟 — 2/6');
  });
  it('reads the same in the everyday words, with no series word in it', () => {
    const line = withOffWords(() => feedToast('Pumpkin', 1, 6, true));
    expect(line).toContain('6 meals and Pumpkin will trust you');
    expect(bannedIn(line)).toBeNull();
  });
  it('the first meal is told from the colony (nothing saved): a new cat and no other', () => {
    expect(readSource('src/game/straycare.js')).toMatch(/feedToast\(name, have, need, !wasColony && progression\.state\.colony\.cats\.length === 1\)/);
  });
});

describe('the seal ride', () => {
  it('its journal line is a whole sentence: no "You spotted" in front', () => {
    expect(discoveryText({ type: 'reeffind', label: LINES['reef.sealride.find'], repeat: false })).toBe(LINES['reef.sealride.find']);
  });
});

describe('the Reef\'s soft line', () => {
  const rect = (left, top, right, bottom) => ({ left, right, top, bottom, width: right - left, height: bottom - top });
  it('stands under the points pill, not over it', () => {
    const el = { style: { top: 'calc(1px)' }, getBoundingClientRect() { const t = this.style.top.endsWith('px') ? parseFloat(this.style.top) : 16; return rect(250, t, 550, t + 22); } };
    const pill = { getBoundingClientRect: () => rect(300, 16, 500, 46) };
    const doc = { querySelectorAll: (sel) => (sel.split(',').map((x) => x.trim()).includes('.hud-points') ? [pill] : []) };
    placeBelow(el, doc, { innerHeight: 1180 });
    expect(parseFloat(el.style.top)).toBeGreaterThanOrEqual(46);
  });
  it('the Reef asks for that place when it speaks', () => {
    expect(readSource('src/world/reeflife.js')).toMatch(/placeBelow\(gauge\.wrap/);
  });
});
