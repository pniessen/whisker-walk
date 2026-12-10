// The cue language's Map pin on the corner map (mapMarkers) and its pulse; the cue colours stay in src/cues.js.
import { describe, it, expect } from 'vitest';
import { readdirSync, statSync } from 'node:fs';
import { mapMarkers } from '../src/ui/minimapmath.js';
import { pinBeat } from '../src/ui/mappin.js';
import { CUE } from '../src/cues.js';
import { readSource } from './helpers/readsrc.js';

const base = { race: null, quest: { state: 'active', target: { x: 3, z: 3 } }, scenics: [], visitedScenics: new Set(), remotes: [], camp: { x: 1, z: 1, color: 0xff0000 }, posts: null };

describe('mapMarkers with a cue pin', () => {
  it('no pin: nothing changes', () => {
    const m = mapMarkers(base);
    expect(m.some((x) => x.kind === 'cuepin' || x.dim)).toBe(false);
  });
  it('a pin is the last marker and every other marker dims', () => {
    const m = mapMarkers({ ...base, cuePin: { x: 9, z: -4, still: false } });
    expect(m.at(-1)).toEqual({ kind: 'cuepin', x: 9, z: -4, still: false });
    expect(m.slice(0, -1).length).toBeGreaterThan(0);
    expect(m.slice(0, -1).every((x) => x.dim === true)).toBe(true);
  });
});

describe('the pin pulse', () => {
  it('beats every 1.5 s, and holds still when asked', () => {
    expect(pinBeat(0, false)).toBeCloseTo(0.5);
    expect(pinBeat(375, false)).toBeCloseTo(1);
    expect(pinBeat(1500, false)).toBeCloseTo(0.5);
    expect(pinBeat(375, true)).toBe(0);
  });
});

// The colours of the marks live in src/cues.js and nowhere else in src/: other code imports CUE (or cueCss).
function walk(dir) {
  return readdirSync(dir).flatMap((n) => { const p = `${dir}/${n}`; return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
}
describe('the cue colours', () => {
  const values = Object.values(CUE).map((n) => n.toString(16).padStart(6, '0'));
  it('are four distinct values', () => { expect(new Set(values).size).toBe(4); });
  it('appear in no src/ file but src/cues.js', () => {
    const re = new RegExp(`(0x|#)(${values.join('|')})\\b`, 'i');
    const hits = walk('src').filter((f) => !f.endsWith('src/cues.js') && re.test(readSource(f)));
    expect(hits).toEqual([]);
  });
});
