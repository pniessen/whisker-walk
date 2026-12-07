// A Long Leap trial that was ready (the old counter full, not passed: "Trial ready!") stays ready through the per-cat
// conversion: each cat's Agility growth is raised to the trial's star. Nothing is lowered.
import { describe, it, expect } from 'vitest';
import { createProgression } from '../../src/progression.js';
import { DEFAULT_LOOK } from '../../src/customcats.js';
import { catStars, levelReached } from '../../src/catstats/held.js';
import { statsCardModel } from '../../src/catstats/card.js';
import { costTo, STAT_IDS, zeroGrow } from '../../src/catstats/stats.js';
import { hasSkill, trialReady, isTrialSkill, SKILL_IDS } from '../../src/skills.js';
import { trialOfferDue } from '../../src/game/trialhook.js';
import { chapterDue } from '../../src/placestory/lighthouse/index.js';
import { clockScale } from '../../src/trials/clock.js';
import { renderSkillsHtml } from '../../src/ui/skillsheet.js';
import { phrase } from '../../src/clanphrases.js';
import { memoryStorage } from '../helpers/storage.js';

const SAVE = 'whisker-walk-save';
const look = (fur) => ({ ...DEFAULT_LOOK, fur });
// A long-played save from before the stats had effects: 9,500 paws, 31 leaps, the trial not passed, Biscuit's kitten
// brought home twice. `since` is null (before cat stats) or a plain day (step 1).
const played = (over = {}) => ({
  version: 4, points: 9500, lifetimePoints: 12400, trialRule: 1, retired: ['rosa'],
  walks: { neighborhood: 40, roofs: 12, lighthouse: 6 }, streak: { last: '2026-12-02', count: 3 },
  unlocked: { cats: ['tabby', 'siamese', 'persian', 'hagrid'], accessories: [], areas: ['neighborhood', 'roofs', 'lighthouse'] },
  equipped: { cat: 'tabby' },
  customCats: [{ id: 'mine1', name: 'Zip', personality: 'napper', look: look('short') }],
  sleepingCats: [{ id: 'mine2', name: 'Doze', personality: 'steady', look: look('fluffy') }],
  skills: [], feats: { leap: 31, perch: 30 }, journal: { lhjobkitten: 2 }, catStats: {}, catStatsSince: null,
  ...over,
});
const open = (save) => { const storage = memoryStorage({ [SAVE]: JSON.stringify(save) }); return { storage, p: createProgression(storage) }; };
const walk = (p, id) => { const mine = id.startsWith('mine'); p.state.equipped.custom = mine ? id : null; if (!mine) p.state.equipped.cat = id; };
const OWNED = ['tabby', 'siamese', 'persian', 'hagrid', 'mine1'];

describe.each([['from before cat stats', null], ['converted by step 1', '2026-12-03']])('a ready Long Leap trial, a save %s', (_name, since) => {
  const { p } = open(played({ catStatsSince: since }));

  it('stays ready for every cat she owns, and is not handed over without the trial', () => {
    for (const id of OWNED) {
      walk(p, id);
      expect(catStars(p.state, id, 'agility'), id).toBeGreaterThanOrEqual(3);
      expect([hasSkill(p.state, 'long-leap'), trialReady(p.state, 'long-leap')], id).toEqual([false, true]);
      expect(trialOfferDue(p.state, 'roofs', { solo: true }), id).toBe('long-leap');
      expect(chapterDue(p.state, { done: 0, flags: 0 }), id).toBe(true); // Pebble on Gull Rock
    }
    walk(p, 'tabby');
    expect(clockScale(p.state)).toBe(1);
    expect(statsCardModel(p.state, 'tabby', p.state.customCats).next).toMatchObject({ name: 'Long Leap', ready: true });
    expect(renderSkillsHtml(p.state)).toContain(phrase('skills.trialready'));
  });

  it('a sleeping cat wakes with it too', () => {
    expect(p.state.sleepingCats).toHaveLength(1);
    const [sleeper] = p.state.sleepingCats;
    const asleep = { ...p.state, customCats: [sleeper], catStats: { mine2: sleeper.stats } };
    expect(catStars(asleep, 'mine2', 'agility')).toBeGreaterThanOrEqual(3);
  });

  it('raises Agility only, and only as far as the star', () => {
    expect(p.state.catStats.tabby.grow).toEqual({ ...zeroGrow(), agility: costTo(3) - costTo(2) });
    expect(catStars(p.state, 'tabby', 'agility')).toBeCloseTo(3);
    expect(p.state.catStats.siamese.grow.agility).toBe(0); // born at 3.5
    for (const id of OWNED) for (const s of STAT_IDS) if (s !== 'agility') expect(p.state.catStats[id]?.grow[s] ?? 0, `${id} ${s}`).toBe(0);
  });
});

describe('what the conversion never does', () => {
  it('never lowers growth, whether above the star or on another stat', () => {
    const grow = { ...zeroGrow(), agility: costTo(4) - costTo(2), speed: 0.4 };
    const { p } = open(played({ catStatsSince: '2026-12-03', catStats: { tabby: { grow, skills: ['charmer'] } } }));
    expect(p.state.catStats.tabby.grow).toEqual(grow);
    expect(p.state.catStats.tabby.skills).toContain('charmer');
  });
  it('raises nothing when the trial was not ready (14 leaps)', () => {
    const { p } = open(played({ feats: { leap: 14 } }));
    expect(trialReady(p.state, 'long-leap')).toBe(false);
    expect(p.state.catStats).toEqual(Object.fromEntries(Object.keys(p.state.catStats).map((id) => [id, { grow: Object.fromEntries(STAT_IDS.map((s) => [s, 0])), skills: SKILL_IDS.filter((sk) => !isTrialSkill(sk) && levelReached(p.state, id, sk)) }]))); // no growth, only the skills her stars give (step 0)
    expect(chapterDue(p.state, { done: 0, flags: 0 })).toBe(false);
  });
  it('raises nothing for a skill already passed', () => {
    const { p } = open(played({ skills: ['long-leap'] }));
    expect(hasSkill(p.state, 'long-leap')).toBe(true);
    expect(p.state.catStats.tabby.grow.agility).toBe(0);
  });
  it('keeps it for a save that holds no skill at all, and the next write stores it', () => {
    const { p, storage } = open(played({ feats: { leap: 15 }, catStats: {} }));
    expect(p.state.skills).not.toContain('long-leap'); // none by the old rule; every cat's stars give the rest (step 0)
    for (const cat of ['tabby', 'siamese', 'persian', 'hagrid', 'mine1']) expect(p.state.catStats[cat].skills, cat).toEqual(SKILL_IDS.filter((id) => !isTrialSkill(id) && levelReached(p.state, cat, id)));
    expect(trialReady(p.state, 'long-leap')).toBe(true);
    p.addPoints(1);
    const again = createProgression(storage);
    expect(trialReady(again.state, 'long-leap')).toBe(true);
    expect(again.state.catStats).toEqual(p.state.catStats);
  });
  it('every other filled counter is held outright, so only a trial has a ready state to keep', () => {
    const all = {
      feats: { perch: 30, race: 3, cross: 20, leap: 15, collectible: 20, gift: 3, mischief: 40 }, walks: { seaside: 5 }, duskWalks: 5,
      golden: ['gm-park-1', 'gm-park-2', 'gm-park-3'], friends: Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`C${i}`, { breed: 'tabby', greets: 6, lastWalk: null }])),
    };
    const { p } = open(played(all));
    for (const id of SKILL_IDS) expect(hasSkill(p.state, id) || trialReady(p.state, id), id).toBe(true);
  });
});
