import { describe, it, expect } from 'vitest';
import { sanitizeJobs, freshJobs, recordJobDone, mergeJobs } from '../src/jobs/jobsave.js';
import { sanitizeSave, createProgression, freshStateKeys } from '../src/progression.js';
import { mergeSaves, useSaveTools, BASE_KEYS, MERGE_RULES } from '../src/catmerge.js';
import { CATALOG } from '../src/progression.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { AWARDS } from '../src/discoveries.js';
import { memoryStorage } from './helpers/storage.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const good = { last: { docks: 'docks-lost-kitten', reef: '', woods: 'woods-berry' }, done: { 'docks-lost-kitten': 3 }, album: { docks: 5, woods: 1 } };

describe('sanitizeJobs', () => {
  it('round-trips a good value', () => expect(sanitizeJobs(good)).toEqual(good));
  it('repairs junk to the default', () => {
    for (const j of [null, undefined, 7, 'x', [], { last: [], done: [], album: [] }]) expect(sanitizeJobs(j)).toEqual(freshJobs());
  });
  it('drops bad ids, __proto__, unknown places; clamps counts and album', () => {
    const r = sanitizeJobs(JSON.parse('{"last":{"mars":"docks-a","docks":"BAD ID"},"done":{"__proto__":5,"docks-x":1000000000,"Bad":2,"woods-y":-4,"woods-z":"3"},"album":{"docks":1e9,"woods":-1,"moon":3}}'));
    expect(r.last).toEqual({ docks: '', reef: '', woods: '' });
    expect(r.done).toEqual({ 'docks-x': 999 });
    expect(r.album).toEqual({ docks: 4095, woods: 0 });
    expect(Object.getPrototypeOf(r.done)).toBe(Object.prototype);
  });
  it('keeps at most 64 ids', () => {
    const done = {}; for (let i = 0; i < 100; i++) done['docks-j' + i] = 1;
    expect(Object.keys(sanitizeJobs({ done }).done).length).toBe(64);
  });
});

describe('in the save', () => {
  it('a save without jobs gets the default; version stays 4', () => {
    const s = sanitizeSave({ version: 4 });
    expect(s.jobs).toEqual(freshJobs());
    expect(s.version).toBe(4);
    expect(freshStateKeys()).toContain('jobs');
    expect(Object.hasOwn(MERGE_RULES, 'jobs')).toBe(true);
    expect(BASE_KEYS).toContain('jobs');
  });
  it('jobs survive sanitizeSave', () => expect(sanitizeSave({ version: 4, jobs: good }).jobs).toEqual(good));
});

describe('merge', () => {
  it('keeps max done, OR album, local last', () => {
    const local = sanitizeSave({ version: 4, jobs: { last: { docks: 'docks-a' }, done: { 'docks-a': 2, 'docks-b': 1 }, album: { docks: 1, woods: 0 } } });
    const cloud = sanitizeSave({ version: 4, jobs: { last: { docks: 'docks-c', woods: 'woods-q' }, done: { 'docks-a': 5, 'woods-q': 4 }, album: { docks: 2, woods: 8 } } });
    const j = mergeSaves({ local, cloud }).save.jobs;
    expect(j.done).toEqual({ 'docks-a': 5, 'docks-b': 1, 'woods-q': 4 });
    expect(j.album).toEqual({ docks: 3, woods: 8 });
    expect(j.last.docks).toBe('docks-a');
  });
  it('last falls back to the cloud when the local place is empty', () => {
    const local = sanitizeSave({ version: 4, jobs: { last: { docks: 'docks-a' } } });
    const cloud = sanitizeSave({ version: 4, jobs: { last: { docks: 'docks-c', woods: 'woods-q' } } });
    const j = mergeSaves({ local, cloud }).save.jobs;
    expect(j.last).toEqual({ docks: 'docks-a', reef: '', woods: 'woods-q' });
  });
});

describe('awards', () => {
  it('pay 60 and 20', () => { expect(AWARDS.placejob).toBe(60); expect(AWARDS.placejobfirst).toBe(20); });
});

describe('recordJobDone', () => {
  const make = () => createProgression(memoryStorage());
  it('first then not first; sets last, count and the lowest unset album bit', () => {
    const p = make();
    expect(recordJobDone(p, 'docks-a', 'docks')).toEqual({ first: true });
    expect(recordJobDone(p, 'docks-a', 'docks')).toEqual({ first: false });
    expect(recordJobDone(p, 'docks-b', 'docks').first).toBe(true);
    const j = p.state.jobs;
    expect(j.done).toEqual({ 'docks-a': 2, 'docks-b': 1 });
    expect(j.last.docks).toBe('docks-b');
    expect(j.album.docks).toBe(7);
    expect(j.album.woods).toBe(0);
  });
  it('a Reef job uses state.reef.album and leaves jobs.album alone', () => {
    const p = make();
    p.state.reef.album = 0b101;
    recordJobDone(p, 'reef-x', 'reef');
    expect(p.state.reef.album).toBe(0b111);
    expect(p.state.jobs.album).toEqual({ docks: 0, woods: 0 });
    expect(p.state.jobs.last.reef).toBe('reef-x');
  });
  it('refuses a bad job id and changes nothing', () => {
    const p = make();
    for (const bad of ['', 'nope', 'Docks-A', '__proto__', null, 7]) expect(recordJobDone(p, bad, 'docks')).toEqual({ first: false });
    expect(p.state.jobs).toEqual(freshJobs());
  });
  it('persists and pays no points', () => {
    const p = make(); const before = p.state.points;
    recordJobDone(p, 'woods-a', 'woods');
    expect(p.state.points).toBe(before);
  });
});
