import { describe, it, expect } from 'vitest';
import { parseBar, THEME_SONG, THEME_SECONDS, AREAS, AREA_IDS, TIMES, FX_NAMES } from '../src/music2.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

describe('music2 (the listening demo)', () => {
  it('parseBar reads digits, holds, rests and low/high letters', () => {
    expect(parseBar('2-4.', MAJOR)).toEqual([{ slot: 0, semi: 4, len: 2 }, { slot: 2, semi: 7, len: 1 }]);
    expect(parseBar('A', MAJOR)).toEqual([{ slot: 0, semi: -1, len: 1 }]); // one scale step below the tonic
    expect(parseBar('7', MAJOR)).toEqual([{ slot: 0, semi: 12, len: 1 }]); // the octave
  });
  it('the theme is 30 to 40 seconds and every bar has a chord and the right number of slots', () => {
    expect(THEME_SECONDS).toBeGreaterThanOrEqual(30);
    expect(THEME_SECONDS).toBeLessThanOrEqual(40);
    expect(THEME_SONG.chords.length).toBe(THEME_SONG.mel.length);
    for (const bar of THEME_SONG.mel) expect(bar.length).toBe(THEME_SONG.slots);
  });
  it('every area has bars as long as its slots, a chord loop and a lead for each time of day', () => {
    expect([...AREA_IDS].sort()).toEqual(['docks', 'farm', 'house', 'neighborhood', 'park', 'reef', 'seaside', 'woods']);
    for (const a of Object.values(AREAS)) {
      for (const bar of a.mel) expect(bar.length).toBe(a.slots);
      expect(a.chords.length).toBe(4);
      for (const t of Object.keys(TIMES)) expect(a.lead[t]).toBeTruthy();
    }
  });
  it('night is slower and quieter than dusk, and dusk than day', () => {
    expect(TIMES.dusk.tempo).toBeGreaterThan(TIMES.day.tempo);
    expect(TIMES.night.tempo).toBeGreaterThan(TIMES.dusk.tempo);
    expect(TIMES.night.gain).toBeLessThan(TIMES.dusk.gain);
    expect(TIMES.dusk.gain).toBeLessThan(TIMES.day.gain);
  });
  it('there are seven effects', () => {
    expect(FX_NAMES).toHaveLength(7);
  });
});
