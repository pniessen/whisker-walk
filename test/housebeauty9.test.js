// The Old House, beauty pass 9: the season at the windows and the house's little stories. Numbers and shader text only (no renderer).
import { describe, it, expect } from 'vitest';
import { createHouseTales, inKitchen, TALES, THUNDER_FAR } from '../src/world/houseseasons.js';
import { STORY_FUNCS, SEASON_SUN, SEASON_TONE } from '../src/world/housestories.js';

const kitchen = { x: 9, y: 0, z: -3 }; const hall = { x: 0, y: 0, z: 6 };
const run = (t, secs, cat) => { for (let i = 0; i < secs * 10; i++) t.update(0.1, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: () => said.push('tick'), playTune: (n, v) => said.push(['tune', n.length, v]) } }; };

describe('pass 9', () => {
  it('the kitchen box matches housestories', () => { expect(inKitchen(kitchen)).toBe(true); expect(inKitchen(hall)).toBe(false); expect(inKitchen({ x: 9, y: 2.4, z: -3 })).toBe(false); expect(inKitchen(null)).toBe(false); });
  it('each visit to the kitchen adds a piece (the first shows the picture as it was); standing still adds none', () => {
    const { audio, said } = mkAudio(); const t = createHouseTales({ audio });
    run(t, 3, kitchen); expect(t.visits).toBe(1); expect(t.out.puzzle).toBe(0); expect(said).toEqual([]);
    run(t, 6, kitchen); expect(t.visits).toBe(1);
    run(t, 1, hall); run(t, 1, kitchen); expect(t.visits).toBe(1); // back in under the gap: the same visit
    run(t, TALES.leaveGap + 1, hall); run(t, 1, kitchen); expect(t.visits).toBe(2); expect(t.out.puzzle).toBe(1); expect(said).toEqual(['tick', ['tune', 2, 0.3]]); // pass 10: the tick and a bright two-note snap
  });
  it('the count is bounded, and it starts over with each walk', () => {
    const t = createHouseTales({}); for (let i = 0; i < 20; i++) { run(t, 1, kitchen); run(t, TALES.leaveGap + 0.5, hall); }
    expect(t.visits).toBe(TALES.maxPieces); expect(t.out.puzzle).toBe(TALES.maxPieces - 1);
    expect(createHouseTales({}).out.puzzle).toBe(0);
  });
  it('a draught swells the curtains now and then and settles; held still under reduced motion', () => {
    const t = createHouseTales({ dayKey: 7 }); let max = 1, min = 9; for (let i = 0; i < 1200; i++) { const o = t.update(0.1, hall); max = Math.max(max, o.gust); min = Math.min(min, o.gust); }
    expect(max).toBeGreaterThan(1.2); expect(max).toBeLessThanOrEqual(TALES.gustPeak + 1e-9); expect(min).toBe(1);
    const r = createHouseTales({ dayKey: 7, reducedMotion: true }); run(r, 120, hall); expect(r.out.gust).toBe(1);
  });
  it('far thunder only on a rainy day, only when she can hear it, never over a storm night', () => {
    const dry = mkAudio(); run(createHouseTales({ audio: dry.audio }), 200, hall); expect(dry.said).toEqual([]);
    const wet = mkAudio(); run(createHouseTales({ audio: wet.audio, rainy: true }), 200, hall); const tunes = wet.said.filter((s) => s[0] === 'tune'); expect(tunes.length).toBeGreaterThanOrEqual(2); expect(tunes[0][1]).toBe(THUNDER_FAR.length); expect(tunes[0][2]).toBeLessThan(0.3);
    const storm = mkAudio(); run(createHouseTales({ audio: storm.audio, rainy: true, mood: { kind: 'storm' } }), 200, hall); expect(storm.said).toEqual([]);
    const muted = { isMuted: () => true, playTune: () => { throw new Error('muted'); } }; expect(() => run(createHouseTales({ audio: muted, rainy: true }), 200, hall)).not.toThrow();
    expect(() => run(createHouseTales({ audio: {}, rainy: true }), 200, hall)).not.toThrow();
  });
  it('the shader carries the new stories and the season colours', () => {
    expect(STORY_FUNCS).toContain('uPz'); for (const k of ['p.y-3.2', 'p.y-1.08', 'p.x>44.25', 'p.y-2.42']) expect(STORY_FUNCS).toContain(k);
    expect(SEASON_SUN.length).toBe(4); expect(SEASON_TONE.length).toBe(4);
    expect(STORY_FUNCS).not.toMatch(/moonflow|great oak|bark|hiss/i);
  });
});
