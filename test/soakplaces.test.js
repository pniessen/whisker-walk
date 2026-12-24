import { describe, it, expect } from 'vitest';
import { ALL_PLACES, GAME_PLACES, NEW_WORLDS, NOT_WALKABLE, SOAKED_BEFORE } from '../scripts/soak/places.mjs';
import { buildSeedSave, isKnownPlace } from '../scripts/soak/save.mjs';
import { adaptLanes, loadBoxes } from '../scripts/soak/box.mjs';
import { buildNight, dealFirst, laneJobs } from '../scripts/soak/queue.mjs';
import { mulberry32 } from '../scripts/soak/rng.mjs';
import { parseNightArgs } from '../scripts/soak-night.mjs';
import { judgePlace } from '../scripts/soak/placecheck.mjs';
import { REGIONS } from '../src/regions.js';
import { CATALOG } from '../src/progression.js';

const boxes = loadBoxes();
const lane = { lane: 'R', gpu: 'mac', angle: null, browser: 'chrome', share: 100 };
const night = (extra = {}) => buildNight({ box: 'T', lanes: [lane], key: 'k', hours: 10, firstPlaces: NEW_WORLDS, ...extra });

describe('soak place list', () => {
  it('is every place the game has on, minus only what cannot be walked into', () => {
    const inRegions = REGIONS.flatMap((r) => r.members);
    expect([...ALL_PLACES].sort()).toEqual(inRegions.filter((p) => !(p in NOT_WALKABLE)).sort());
    expect([...GAME_PLACES].sort()).toEqual(inRegions.slice().sort());
    for (const p of Object.keys(CATALOG.areas)) if (!(p in NOT_WALKABLE)) expect(ALL_PLACES, p).toContain(p);
    expect(new Set(ALL_PLACES).size).toBe(ALL_PLACES.length);
  });
  it('leaves out Skyreach (dev switch) and walks the Scottish Highlands (on for everyone)', () => {
    expect(ALL_PLACES).not.toContain('skyreach');
    expect(ALL_PLACES).toContain('scottishhighlands');
    expect(Object.keys(NOT_WALKABLE)).toEqual(['skyreach']);
  });
  it('keeps the first 28 in their old order and names the never-soaked rest', () => {
    expect(ALL_PLACES.slice(0, SOAKED_BEFORE.length)).toEqual([...SOAKED_BEFORE]);
    expect(NEW_WORLDS.length).toBe(ALL_PLACES.length - SOAKED_BEFORE.length);
    expect(NEW_WORLDS).toContain('souk');
    expect(NEW_WORLDS).toContain('hillpath');
    expect(isKnownPlace('paris')).toBe(true);
  });
  it('seeds a save that the game keeps open for every place', () => {
    for (const p of ALL_PLACES) {
      const s = buildSeedSave({ place: p, cat: 'tabby' });
      expect(s.area, p).toBe(p);
      expect(s.unlocked.areas, p).toContain(p);
    }
  });
});

describe('soak night plan with never-soaked worlds', () => {
  it('a box with one lane soaks every new world first, 4 minutes each, once', () => {
    const jobs = night();
    const head = jobs.slice(0, NEW_WORLDS.length);
    expect(head.map((j) => j.place)).toEqual([...NEW_WORLDS]);
    for (const j of head) { expect(j.class).toBe('S'); expect(j.minutes).toBe(4); expect(j.places).toEqual([j.place]); }
  });
  it('is the same plan twice, and --places turns the priority off in the CLI', () => {
    expect(night().map((j) => j.id)).toEqual(night().map((j) => j.id));
    expect(parseNightArgs(['--no-new-first']).newFirst).toBe(false);
    expect(parseNightArgs([]).newFirst).toBe(true);
    expect(parseNightArgs(['--places', 'paris,souk']).places).toEqual(['paris', 'souk']);
  });
  it('without the list the plan is what it was', () => {
    const plain = night({ firstPlaces: [] });
    expect(plain.length).toBeGreaterThan(0);
    expect(plain.slice(0, NEW_WORLDS.length).map((j) => j.place)).not.toEqual([...NEW_WORLDS]);
  });
  it('shares them between lanes, never gives the mirror lane any, and stops at the budget', () => {
    const lanes = [{ ...lane, lane: 'A', share: 50 }, { ...lane, lane: 'I', share: 50 }, { ...lane, lane: 'C', share: 10 }];
    const dealt = dealFirst(NEW_WORLDS, lanes, 600, 4);
    expect(dealt.C).toBeUndefined();
    expect([...dealt.A, ...dealt.I].sort()).toEqual([...NEW_WORLDS].sort());
    const tiny = dealFirst(NEW_WORLDS, [lane], 40, 4);
    expect(tiny.R.length).toBe(10);
    expect(laneJobs({ lane, budget: 8, rng: mulberry32(1), builds: { web: 'dist' }, places: null, first: ['souk', 'paris', 'steppe'] }).map((j) => j.place).slice(0, 2)).toEqual(['souk', 'paris']);
  });
  it('the Intel MacBook box keeps its own lanes', () => {
    const mac = adaptLanes({ name: 'Peters-MacBook-Pro-754', ...boxes['Peters-MacBook-Pro-754'] }, { safari: false });
    expect(mac.lanes.map((l) => l.lane)).toEqual(['R']);
  });
});

describe('soak place proof check', () => {
  const walk = (area, x) => ({ phase: 'walk', place: area, errors: 0, at: { area, phase: 'walk', x, z: 0 } });
  const run = { status: 'ok', steps: 500, warnings: [] };
  it('passes a place the cat stands in and moves in', () => {
    expect(judgePlace('souk', [walk('souk', 0), walk('souk', 3)], run).ok).toBe(true);
  });
  it('fails a wrong place, no walk, no movement, a crash and a console error', () => {
    expect(judgePlace('souk', [walk('park', 0), walk('park', 3)], run).why.join()).toMatch(/wrong place/);
    expect(judgePlace('souk', [{ phase: 'home', place: 'souk', errors: 0 }], run).why.join()).toMatch(/never reached/);
    expect(judgePlace('souk', [walk('souk', 0), walk('souk', 0.1)], run).why.join()).toMatch(/did not move/);
    expect(judgePlace('souk', [walk('souk', 0), walk('souk', 3)], { ...run, status: 'crash' }).ok).toBe(false);
    expect(judgePlace('souk', [{ ...walk('souk', 0), errors: 2 }, walk('souk', 3)], run).ok).toBe(false);
  });
});
