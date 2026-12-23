import { describe, it, expect } from 'vitest';
import { parseSoakArgs, replayCommand, runName, USAGE } from '../scripts/soak/args.mjs';
import { decodeCfg, encodeCfg, injectedSource } from '../scripts/soak/inject.mjs';
import { ALL_PLACES, PRESET_CATS, buildSeedSave, isKnownCat } from '../scripts/soak/save.mjs';
import { CATALOG, sanitizeSave } from '../src/progression.js';

describe('soak args', () => {
  it('parses every flag', () => {
    const o = parseSoakArgs(['--seed', '7', '--place', 'moon', '--cat', 'hagrid', '--tv', '1', '--throttle', '6', '--minutes', '2.5', '--couch', '1', '--hidden-tab', '1']);
    expect(o).toMatchObject({ seed: 7, place: 'moon', cat: 'hagrid', tv: 1, throttle: 6, minutes: 2.5, couch: 1, hiddenTab: 1 });
  });
  it('refuses junk', () => {
    expect(() => parseSoakArgs(['--place', 'atlantis'])).toThrow(/unknown place/);
    expect(() => parseSoakArgs(['--cat', 'dog'])).toThrow(/unknown cat/);
    expect(() => parseSoakArgs(['--tv', '2'])).toThrow();
    expect(() => parseSoakArgs(['--minutes', '0'])).toThrow();
    expect(() => parseSoakArgs(['--bogus'])).toThrow(/unexpected/);
    expect(() => parseSoakArgs(['--seed'])).toThrow(/needs a value/);
  });
  it('the replay command parses back to the same run', () => {
    const o = parseSoakArgs(['--seed', '99', '--place', 'reef', '--cat', 'custom', '--tv', '1', '--throttle', '4', '--couch', '1', '--hidden-tab', '1']);
    const argv = replayCommand(o).split(' ').slice(2);
    expect(parseSoakArgs(argv)).toEqual(o);
  });
  it('--places is a rotation of known places; the run starts at the first unless --place says otherwise', () => {
    expect(USAGE).toContain('--places');
    expect(parseSoakArgs([]).places).toEqual([]);
    expect(parseSoakArgs(['--places', 'moon,house,reef'])).toMatchObject({ places: ['moon', 'house', 'reef'], place: 'moon' });
    for (const argv of [['--place', 'park', '--places', 'moon,house'], ['--places', 'moon,house', '--place', 'park']]) expect(parseSoakArgs(argv).place).toBe('park');
    expect(() => parseSoakArgs(['--places', 'moon,atlantis'])).toThrow(/unknown place "atlantis"/);
    expect(() => parseSoakArgs(['--places', ','])).toThrow(/at least one place/);
    expect(() => parseSoakArgs(['--places'])).toThrow(/needs a value/);
  });
  it('the replay command carries the places', () => {
    const o = parseSoakArgs(['--seed', '3', '--place', 'reef', '--places', 'reef,moon,house']);
    expect(replayCommand(o)).toContain('--places reef,moon,house');
    expect(parseSoakArgs(replayCommand(o).split(' ').slice(2))).toEqual(o);
    expect(replayCommand(parseSoakArgs([]))).not.toContain('--places');
  });
  it('the list reaches the bot, also through the server\'s ?cfg=; it wins over SOAK_TOUR, which still works alone', () => {
    const o = parseSoakArgs(['--places', 'reef,moon,house'], 'linux');
    const before = process.env.SOAK_TOUR;
    try {
      process.env.SOAK_TOUR = 'park,farm';
      expect(injectedSource(decodeCfg(encodeCfg(o)))).toContain('"tour":["reef","moon","house"]');
      expect(injectedSource(parseSoakArgs([], 'linux'))).toContain('"tour":["park","farm"]');
      delete process.env.SOAK_TOUR;
      expect(injectedSource(parseSoakArgs([], 'linux'))).toContain('"tour":null');
    } finally {
      if (before === undefined) delete process.env.SOAK_TOUR; else process.env.SOAK_TOUR = before;
    }
  });
  it('names a run by what it was', () => {
    expect(runName(parseSoakArgs(['--seed', '5']), 'S')).toBe('S-reef-tabby-s5-tv0-t1-c0');
  });
});

describe('soak seed save', () => {
  it('lists exactly the game places and preset cats', () => {
    // (In Node the newer worlds' flags are off, so the catalog is the older places only; test/soakplaces.test.js compares the full list with the region tables. Skyreach is behind ?skyreach=1.)
    expect(Object.keys(CATALOG.areas).filter((id) => id !== 'skyreach').filter((id) => !ALL_PLACES.includes(id))).toEqual([]);
    expect([...PRESET_CATS].sort()).toEqual(Object.keys(CATALOG.cats).filter((c) => !CATALOG.cats[c].prize).sort());
  });
  it('loads through the game sanitiser with the chosen cat and place', () => {
    for (const cat of ['hagrid', 'custom']) {
      const s = sanitizeSave(JSON.parse(JSON.stringify(buildSeedSave({ place: 'moon', cat }))));
      expect(s.area).toBe('moon');
      expect(s.unlocked.areas).toContain('reef');
      if (cat === 'custom') expect(s.equipped.custom).toBe('mine1');
      else expect(s.equipped.cat).toBe('hagrid');
      expect(s.tutorial.first).toBe('done');
    }
    expect(isKnownCat('custom')).toBe(true);
  });
});
