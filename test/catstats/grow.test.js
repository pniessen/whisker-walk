// Stats grow from play (spec 6, 15.4, 15.7, 15.9): the growth maths, the one hook per award type, once a walk, the
// catch-up, an old save unchanged, and the end-of-walk lines.
import { describe, it, expect, beforeEach } from 'vitest';
import { createProgression } from '../../src/progression.js';
import { createDiscoveryLog, AWARDS } from '../../src/discoveries.js';
import { traversalTally } from '../../src/traversallive.js';
import { growFeat, startGrowthWatch, takeGrowth, CATCH_UP, MAX_LINES } from '../../src/catstats/grow.js';
import { growthCardHtml, doingKey, SAY } from '../../src/catstats/growcard.js';
import { runnerOpts } from '../../src/trials/hookup.js';
import { PRESET_PROFILES } from '../../src/catstats/profiles.js';
import { TAGS, growthFor, ERRAND_STATS } from '../../src/catstats/tags.js';
import { STAT_IDS, GROW_MAX, costTo, zeroGrow } from '../../src/catstats/stats.js';
import { growSeam } from '../../src/catstats/seam.js';
import { hasPhrase } from '../../src/clanphrases.js';
import { GROW_LINES } from '../../src/catstats/growwords.js';
import { memoryStorage } from '../helpers/storage.js';
import { SKILL_IDS, isTrialSkill } from '../../src/skills.js';
import { levelReached } from '../../src/catstats/held.js';

const SAVE = 'whisker-walk-save';
// A Persian: speed 1, agility 1, stealth 3.5, senses 2, courage 2, heart 3 (average about 2.08).
const open = (over = {}) => {
  const storage = memoryStorage({ [SAVE]: JSON.stringify({ version: 4, unlocked: { cats: ['tabby', 'persian'], accessories: [], areas: [] }, equipped: { cat: 'persian' }, retired: ['rosa'], ...over }) });
  return { storage, p: createProgression(storage) };
};
const walk = (p) => { const log = createDiscoveryLog(p); log.startWalk(); startGrowthWatch(p.state, log); return log; };
const grown = (p, id = 'persian') => p.state.catStats[id]?.grow ?? zeroGrow();
// No cat has grown: each owned cat's record holds only the skills her stars give (step 0), with zero growth.
const starRecords = (state) => Object.fromEntries([...state.unlocked.cats, ...state.customCats.map((c) => c.id)].map((id) => [id, { grow: { speed: 0, agility: 0, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: SKILL_IDS.filter((sk) => !isTrialSkill(sk) && levelReached(state, id, sk)) }]));

beforeEach(() => { takeGrowth({ equipped: { cat: 'nobody' }, catStats: {} }); }); // no watch left over

describe('the growth maths', () => {
  it('a stat below the cat’s average grows 1.5 times as fast; one at or above it does not', () => {
    const { p } = open();
    growFeat(p.state, 'race'); // not a tagged award of its own errand: the traversal tally type, speed
    expect(grown(p).speed).toBeCloseTo(0.1 * CATCH_UP, 6);
    growFeat(p.state, 'pet'); // heart 3 is above a Persian's average
    expect(grown(p).heart).toBeCloseTo(0.02, 6);
  });
  it('every size comes from the tag table, split across its stats', () => {
    expect(CATCH_UP).toBe(1.5);
    for (const type of Object.keys(TAGS)) {
      const { p } = open();
      growFeat(p.state, type);
      const g = grown(p);
      for (const s of STAT_IDS) {
        const base = growthFor(type)[s] ?? 0;
        const boost = PRESET_PROFILES.persian[s] < 12.5 / 6 ? CATCH_UP : 1;
        expect(g[s], `${type} ${s}`).toBeCloseTo(base * boost, 4);
      }
    }
  });
  it('growth stops at five stars', () => {
    const { p } = open();
    for (let i = 0; i < 400; i++) growFeat(p.state, 'race');
    expect(grown(p).speed).toBeCloseTo(GROW_MAX - costTo(PRESET_PROFILES.persian.speed), 4);
  });
  it('each cat grows on her own, and a made cat grows too', () => {
    const { p } = open({ equipped: { cat: 'persian', custom: 'mine1' }, customCats: [{ id: 'mine1', name: 'Pip', personality: 'napper', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } }] });
    growFeat(p.state, 'race');
    expect(grown(p, 'mine1').speed).toBeGreaterThan(0);
    expect(p.state.catStats.persian).toEqual(starRecords(p.state).persian); // a record of the skills her stars give (step 0), no growth
  });
  it('a type with no growth leaves no growth', () => {
    const { p } = open();
    for (const type of ['rainbow', 'goal', 'jackpot', 'nonsense', '__proto__']) growFeat(p.state, type);
    expect(p.state.catStats).toEqual(starRecords(p.state));
  });
});

describe('the one hook on the award stream', () => {
  it('is registered by the walk’s chunk', () => { expect(growSeam.feat).toBe(growFeat); });
  it('every award type grows what its tag says, and is saved with the same write', () => {
    for (const type of Object.keys(AWARDS)) {
      const { p, storage } = open();
      const log = walk(p);
      log.awardOnce(type, `k-${type}`, 'x');
      const due = Object.keys(growthFor(type));
      const saved = JSON.parse(storage.getItem(SAVE)).catStats?.persian?.grow ?? zeroGrow();
      expect(STAT_IDS.filter((s) => saved[s] > 0).sort(), type).toEqual(due.sort());
    }
  });
  it('a repeated moment counts once a walk, and again on the next walk', () => {
    const { p } = open();
    let log = walk(p);
    log.award('pet', 'pet', 'x');
    log.award('pet', 'pet', 'x');
    log.award('pet', 'pet', 'x');
    expect(grown(p).heart).toBeCloseTo(0.02, 6);
    expect(p.state.feats.pet).toBe(3); // the lifetime tally is as before
    log = walk(p);
    log.award('pet', 'pet', 'x');
    expect(grown(p).heart).toBeCloseTo(0.04, 6);
  });
  it('a walk picked up again does not count it twice', () => {
    const { p } = open();
    const first = walk(p);
    first.award('pet', 'pet', 'x');
    traversalTally(p, () => {})('leap');
    const kept = first.entries();
    takeGrowth({ equipped: { cat: 'nobody' }, catStats: {} }); // the page was closed
    const log = createDiscoveryLog(p);
    log.startWalk();
    log.restore(kept);
    startGrowthWatch(p.state, log);
    const before = { ...grown(p) };
    log.award('pet', 'pet', 'x');
    traversalTally(p, () => {})('leap');
    expect(grown(p)).toEqual(before);
    // ...and its card still tells what grew before the page closed
    expect(takeGrowth(p.state).grew.map((g) => g.stat).sort()).toEqual(['agility', 'heart']);
  });
  it('the traversal tally: a crossing and a leap count once a walk each; a perch and a race count', () => {
    const { p } = open();
    walk(p);
    const tally = traversalTally(p, () => {});
    for (let i = 0; i < 20; i++) { tally('cross'); tally('leap'); }
    expect(grown(p).agility).toBeCloseTo((0.02 + 0.1) * CATCH_UP, 6);
    p.recordFeat('race');
    expect(grown(p).speed).toBeCloseTo(0.15, 6);
  });
  it('a yarn rally counts once a walk though every rally has its own key', () => {
    const { p } = open();
    const log = walk(p);
    for (let i = 1; i <= 8; i++) log.awardOnce('rally', `rally-${i}`, 'x');
    expect(grown(p).speed).toBeCloseTo(0.03, 6);
  });
  it('a story chapter is split across its stats', () => {
    const { p } = open();
    walk(p).awardOnce('reefstory', 'reef-story', 'x');
    expect(grown(p).courage).toBeCloseTo(0.25 * CATCH_UP, 6);
    expect(grown(p).heart).toBeCloseTo(0.25, 6);
  });
});

describe('errands (the table is ready; the errands themselves are another change)', () => {
  it('maps the six kinds to the six stats', () => {
    expect(ERRAND_STATS).toEqual({ race: 'speed', hop: 'agility', stalk: 'stealth', sniff: 'senses', brave: 'courage', lend: 'heart' });
  });
  it('an errand award grows its kind’s stat, fading on repeats: whole, half, quarter, none', () => {
    const { p } = open();
    walk(p);
    const seen = [];
    for (let i = 0; i < 4; i++) { growFeat(p.state, 'errand', i > 0, 'errand-race'); seen.push(grown(p).speed); }
    expect(seen[0]).toBeCloseTo(0.15, 4);
    expect(seen[1]).toBeCloseTo(0.225, 4);
    expect(seen[2]).toBeCloseTo(0.2625, 4);
    expect(seen[3]).toBe(seen[2]);
  });
  it('a race run as an errand grows speed once, not again for its race tally', () => {
    const { p } = open();
    walk(p);
    for (let i = 0; i < 4; i++) { p.recordFeat('errand', i > 0, 'errand-race'); p.recordFeat('race'); }
    expect(grown(p).speed).toBeCloseTo(0.1 * (1 + 0.5 + 0.25) * CATCH_UP, 4);
  });
  it('an errand grows and is saved through the tally, whether or not it keeps a lifetime count', () => {
    const { p, storage } = open();
    walk(p);
    p.recordFeat('errand', false, 'errand-lend');
    expect(JSON.parse(storage.getItem(SAVE)).catStats.persian.grow.heart).toBeCloseTo(0.1, 4);
  });
  it('the log hands an errand’s key to the tally', () => {
    const calls = [];
    const log = createDiscoveryLog({ addPoints() {}, recordFeat: (...a) => calls.push(a) });
    log.startWalk();
    log.award('errand', 'errand-hop', 'x');
    expect(calls).toEqual([['errand', false, 'errand-hop']]);
  });
  it('an errand with no known kind grows nothing', () => {
    const { p } = open();
    growFeat(p.state, 'errand', false, 'errand-moonwalk');
    expect(p.state.catStats).toEqual(starRecords(p.state));
  });
});

describe('a passed trial', () => {
  it('grows the stat of the skill it opens by 0.5', () => {
    const { p } = open();
    walk(p);
    const passed = [];
    const opts = runnerOpts(/** @type {any} */ ({ areaData: {} }), /** @type {any} */ ({ progression: p, areaId: 'roofs', onPass: (id) => passed.push(id) }), () => true);
    opts.onPass('long-leap');
    expect(passed).toEqual(['long-leap']);
    expect(grown(p).agility).toBeCloseTo(0.5 * CATCH_UP, 6);
  });
});

describe('an old save', () => {
  it('is unchanged by loading it: no growth, no write', () => {
    const raw = JSON.stringify({ version: 4, points: 50, retired: ['rosa'], trialRule: 1 });
    const storage = memoryStorage({ [SAVE]: raw });
    const p = createProgression(storage);
    expect(p.state.catStats).toEqual(starRecords(p.state)); // (records of the skills her stars give are in memory: step 0, written with the next write)
    expect(storage.getItem(SAVE)).toBe(raw);
  });
  it('gains only a grow record when she plays, with the saved shape unchanged', () => {
    const { p, storage } = open();
    walk(p).awardOnce('critter', 'spot-1', 'x');
    const disk = JSON.parse(storage.getItem(SAVE));
    expect(Object.keys(disk.catStats.persian).sort()).toEqual(['grow', 'skills']);
    // what her stars give is written with that first write (step 0, src/skillwrites.js, held in memory since the load)
    expect(disk.catStats.persian.skills).toEqual(SKILL_IDS.filter((id) => !isTrialSkill(id) && levelReached(p.state, 'persian', id)));
    const again = createProgression(storage).state.catStats;
    expect(again).toEqual(p.state.catStats); // and a reload changes nothing
  });
});

describe('the end of the walk', () => {
  it('says which stat grew and what she was doing, once', () => {
    const { p } = open();
    walk(p);
    p.recordFeat('race');
    const html = growthCardHtml(p.state);
    expect(html).toContain('💨 Speed grew: you’ve been racing!');
    expect(html).not.toContain('grow-star');
    expect(growthCardHtml(p.state)).toBe('');
  });
  it('is empty for a walk that grew nothing', () => {
    const { p } = open();
    walk(p);
    expect(growthCardHtml(p.state)).toBe('');
  });
  it('celebrates a new star', () => {
    const { p } = open();
    p.state.catStats.persian = { grow: { ...zeroGrow(), speed: 0.9 }, skills: [] };
    walk(p);
    p.recordFeat('race');
    const html = growthCardHtml(p.state);
    expect(html).toContain('A new Speed star! 🎉');
    expect(html).toContain('★★☆☆☆');
    walk(p);
    p.recordFeat('race');
    expect(growthCardHtml(p.state)).not.toContain('grow-star');
  });
  it('carries what a walk-on grew to the card of the walk that ends', () => {
    const { p } = open();
    walk(p);
    p.recordFeat('race');
    walk(p).awardOnce('pet', 'pet', 'x'); // walked on: no card between
    expect(takeGrowth(p.state).grew.map((g) => g.stat)).toEqual(['speed', 'heart']);
  });
  it('names the biggest things first, at most three', () => {
    const { p } = open();
    const log = walk(p);
    for (let i = 0; i < 9; i++) log.awardOnce('critter', `spot-${i}`, 'x');
    log.awardOnce('pet', 'pet', 'x');
    log.awardOnce('mischief', 'tip', 'x');
    p.recordFeat('race');
    const { grew } = takeGrowth(p.state);
    expect(grew.length).toBe(MAX_LINES);
    expect(grew[0]).toEqual({ stat: 'speed', doing: 'race' });
  });
  it('every growing award type and errand kind has its own words, and every word exists', () => {
    for (const id of Object.keys(GROW_LINES)) expect(hasPhrase(id)).toBe(true);
    for (const key of Object.keys(SAY)) expect(SAY[key](), key).toBe(GROW_LINES[`catstats.did.${key}`]);
    const growing = [...Object.keys(TAGS).filter((t) => TAGS[t].size !== null && t !== 'errand'), ...Object.keys(ERRAND_STATS)];
    for (const type of growing) {
      const key = doingKey('speed', type);
      expect(Object.hasOwn(SAY, key), type).toBe(true);
      if (type !== 'race') expect(key, type).not.toBe('running'); // not the fallback
    }
    expect(SAY[doingKey('agility', null)]()).toBe('you’ve been climbing');
  });
});
