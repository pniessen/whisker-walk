import { describe, it, expect } from 'vitest';
import { tracksFor, applyTracks, tracksKey, reportsButton, toggleReports, REPORTS_BUTTON } from '../src/board/menu.js';

const fakeSettings = (init) => {
  const state = { ...init };
  return { state, get: (k) => state[k], set: (k, v) => { state[k] = v; } };
};

describe('Board system menu volume sliders', () => {
  it('show the game volumes as 0-100', () => {
    expect(tracksFor(fakeSettings({ volume: 0.8, musicVolume: 0.5 }))).toEqual([
      { id: 'sounds', name: 'Sounds', value: 80 },
      { id: 'music', name: 'Music', value: 50 },
    ]);
  });

  it('write what the child moved back into the settings, and say so', () => {
    const s = fakeSettings({ volume: 0.8, musicVolume: 0.5 });
    expect(applyTracks(s, [{ id: 'music', value: 20 }, { id: 'sounds', value: 80 }])).toBe(true);
    expect(s.state).toEqual({ volume: 0.8, musicVolume: 0.2 });
  });

  it('change nothing when the sliders did not move or the result is junk', () => {
    const s = fakeSettings({ volume: 0.8, musicVolume: 0.5 });
    expect(applyTracks(s, [{ id: 'sounds', value: 80 }, { id: 'music', value: 50 }])).toBe(false);
    expect(applyTracks(s, undefined)).toBe(false);
    expect(applyTracks(s, [{ id: 'other', value: 5 }, { id: 'music', value: NaN }])).toBe(false);
    expect(applyTracks(s, [{ id: 'music', value: 250 }])).toBe(true);
    expect(s.state.musicVolume).toBe(1);
  });

  it('tracksKey moves when a volume does', () => {
    const s = fakeSettings({ volume: 0.8, musicVolume: 0.5 });
    const before = tracksKey(s);
    s.set('volume', 0.3);
    expect(tracksKey(s)).not.toBe(before);
  });
});

describe('Board system menu: the one reports switch', () => {
  it('a button that says the switch state, and a press that flips the same setting the home Settings use', () => {
    const s = fakeSettings({ crashUpload: true });
    expect(reportsButton(s)).toEqual({ id: REPORTS_BUTTON, title: 'Send play and speed reports: On', icon: 'square' });
    expect(toggleReports(s)).toBe(false);
    expect(s.state.crashUpload).toBe(false);
    expect(reportsButton(s).title).toBe('Send play and speed reports: Off');
    expect(toggleReports(s)).toBe(true);
    expect(s.state.crashUpload).toBe(true);
  });
  it('fits the console title limit (64 characters)', () => {
    expect(reportsButton(fakeSettings({ crashUpload: false })).title.length).toBeLessThanOrEqual(64);
  });
});
