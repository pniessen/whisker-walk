import { describe, it, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { startProfile, stopProfile, getProfile } from '../src/profile.js';

describe('Advanced settings seam', () => {
  it('the pad can focus a summary (it reaches the Advanced and game-maker folds)', () => {
    expect(readSource('src/gamepadnav.js')).toMatch(/const FOCUSABLE = '[^']*\bsummary\b/);
  });
  it('the folds are plain details/summary with no inline handlers (CSP), their text escaped', () => {
    const src = readSource('src/ui/settingsadvanced.js') + readSource('src/ui/settingsmaker.js');
    expect(src).toContain('<details class="settings-maker"');
    expect(src).toContain('For the game maker</summary>');
    expect(src).toContain('<details class="settings-advanced-fold"');
    expect(src).toContain('Advanced settings</summary>');
    expect(src).not.toMatch(/\son[a-z]+=/);
    expect(src).toContain('escapeHtml(perfLogText)');
    expect(src).toContain('escapeHtml(crashReportText)');
  });
  it('homebase no longer draws the maker rows or the profileOverride setting', () => {
    const hb = readSource('src/ui/homebase.js');
    for (const id of ['set-perf-show', 'set-perf-copy', 'set-perf-clear', 'set-perf-note', 'set-crash-copy', 'hb-build']) expect(hb).not.toContain(id);
    expect(readSource('src/main.js')).not.toContain('profileOverride');
  });
});

describe('?profile= still forces a layout with no Settings override', () => {
  it('startProfile without an override getter reads the address flag', () => {
    const cls = new Set();
    const mk = (s) => ({ toggle: (n, on) => (on ? s.add(n) : s.delete(n)), add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) });
    const win = {
      location: { search: '?profile=tablet' }, innerWidth: 390, innerHeight: 800, navigator: { maxTouchPoints: 5 },
      matchMedia: () => ({ matches: true }), addEventListener() {}, removeEventListener() {},
    };
    startProfile(win, { documentElement: { classList: mk(cls) }, body: { classList: mk(new Set()) } });
    expect(getProfile()).toBe('tablet');
    stopProfile();
  });
});
