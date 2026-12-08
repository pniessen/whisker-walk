import { describe, it, expect } from 'vitest';
import { memoryStorage } from '../src/safestorage.js';
import { decide, apply, readMap, PROFILE_MAP_KEY } from '../src/board/profiles.js';
import { readIndex, MAX_PLAYERS, PLAYERS_KEY } from '../src/players.js';
import { classify } from '../src/savekeys.js';
import { isMirrored } from '../src/board/save.js';

const SAVE = 'whisker-walk-save';
const idx = (active, ...ids) => ({ active, players: ids.map((id) => ({ id })) });

describe('Board profiles: what to do', () => {
  it('the first profile ever keeps the cat already here', () => {
    expect(decide({}, 'prof-a', idx('p1', 'p1'), MAX_PLAYERS)).toEqual({ do: 'adopt' });
  });
  it('a profile seen before plays its own cat', () => {
    expect(decide({ 'prof-a': 'p1', 'prof-b': 'p2' }, 'prof-b', idx('p1', 'p1', 'p2'), MAX_PLAYERS)).toEqual({ do: 'switch', id: 'p2' });
    expect(decide({ 'prof-a': 'p1' }, 'prof-a', idx('p1', 'p1'), MAX_PLAYERS)).toEqual({ do: 'stay' });
  });
  it('a new profile gets a new cat, never another child\'s', () => {
    expect(decide({ 'prof-a': 'p1' }, 'prof-b', idx('p1', 'p1', 'p2'), MAX_PLAYERS)).toEqual({ do: 'add' });
  });
  it('no room: stays, says so', () => {
    expect(decide({ a: 'p1' }, 'b', idx('p1', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'), 6)).toEqual({ do: 'full' });
  });
  it('no profile: stays', () => {
    expect(decide({}, null, idx('p1', 'p1'), MAX_PLAYERS)).toEqual({ do: 'stay' });
  });
  it('a mapped player that is gone counts as unmapped', () => {
    expect(decide({ 'prof-a': 'p3' }, 'prof-a', idx('p1', 'p1'), MAX_PLAYERS)).toEqual({ do: 'adopt' });
  });
});

describe('Board profiles: a Guest', () => {
  it('never adds or switches a cat, however many launches', () => {
    // a Guest has a fresh player id every launch: each unseen id must not become a cat
    for (let i = 0; i < 10; i++) expect(decide({ 'prof-a': 'p1' }, `guest-${i}`, idx('p1', 'p1'), MAX_PLAYERS, 'guest')).toEqual({ do: 'stay' });
    expect(decide({}, 'guest-1', idx('p1', 'p1'), MAX_PLAYERS, 'guest')).toEqual({ do: 'stay' }); // and is not adopted as the first profile
    expect(decide({}, 'ai-1', idx('p1', 'p1'), MAX_PLAYERS, 'ai')).toEqual({ do: 'stay' });
  });
  it('a real profile is unchanged', () => {
    expect(decide({ 'prof-a': 'p1' }, 'prof-b', idx('p1', 'p1'), MAX_PLAYERS, 'profile')).toEqual({ do: 'add' });
  });
});

describe('Board profiles: carrying it out on the raw store', () => {
  it('adopt maps the profile to the playing cat, no reload', () => {
    const raw = memoryStorage();
    raw.setItem(SAVE, '{"cat":"Tabby"}');
    expect(apply(raw, 'prof-a', { do: 'adopt' }, SAVE)).toBe(false);
    expect(readMap(raw)).toEqual({ 'prof-a': 'p1' });
  });

  it('add starts player 2 for the new profile and asks for a reload; the first cat is untouched', () => {
    const raw = memoryStorage();
    raw.setItem(SAVE, '{"cat":"Tabby"}');
    raw.setItem(PROFILE_MAP_KEY, JSON.stringify({ 'prof-a': 'p1' }));
    expect(apply(raw, 'prof-b', { do: 'add' }, SAVE)).toBe(true);
    expect(readIndex(raw).active).toBe('p2');
    expect(readMap(raw)).toEqual({ 'prof-a': 'p1', 'prof-b': 'p2' });
    expect(raw.getItem(SAVE)).toBe('{"cat":"Tabby"}');
  });

  it('switch makes the profile\'s player active and asks for a reload', () => {
    const raw = memoryStorage();
    raw.setItem(PLAYERS_KEY, JSON.stringify({ v: 1, active: 'p2', players: [{ id: 'p1' }, { id: 'p2' }] }));
    expect(apply(raw, 'prof-a', { do: 'switch', id: 'p1' }, SAVE)).toBe(true);
    expect(readIndex(raw).active).toBe('p1');
  });

  it('the map is a kept key and travels in the Board save', () => {
    expect(classify(PROFILE_MAP_KEY)).toBe('kept');
    expect(isMirrored(PROFILE_MAP_KEY)).toBe(true);
  });

  it('a garbled map reads as empty', () => {
    const raw = memoryStorage();
    raw.setItem(PROFILE_MAP_KEY, 'not json');
    expect(readMap(raw)).toEqual({});
    raw.setItem(PROFILE_MAP_KEY, '[1,2]');
    expect(readMap(raw)).toEqual({});
  });
});
