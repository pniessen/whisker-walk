// Cat stats step 3 (spec 7, 13 and 15): the breed pace and perks are the stars now, a skill is the walked cat's own,
// and on day one no cat is slower or loses anything: every preset, every made-cat recipe, and old saves.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { PERSONALITIES } from '../../src/cat/brain.js';
import { createProgression, CATALOG } from '../../src/progression.js';
import { CUSTOM_PERSONALITIES, presetFor, DEFAULT_LOOK } from '../../src/customcats.js';
import { effectStars, paceFor, isBrave, dryPaws, revealRange, sniffReach, sensesLook } from '../../src/catstats/effects.js';
import { catStars } from '../../src/catstats/held.js';
import { PRESET_PROFILES } from '../../src/catstats/profiles.js';
import { costTo } from '../../src/catstats/stats.js';
import { MILESTONES } from '../../src/catstats/milestones.js';
import { adoptCatStats, isConverted, mergeSince } from '../../src/catstats/save.js';
import { SKILL_IDS, hasSkill, unlockedSkills, writtenSkills, skillProgress, trialReady, skillsHeldByOldRule } from '../../src/skills.js';
import { clockScale } from '../../src/trials/clock.js';
import { chapterDue } from '../../src/placestory/lighthouse/index.js';
import { createFight, TIMING, LONGER_LOOK } from '../../src/fight.js';
import { renderSkillsHtml } from '../../src/ui/skillsheet.js';
import { statsCardModel } from '../../src/catstats/card.js';
import { memoryStorage } from '../helpers/storage.js';

const SAVE = 'whisker-walk-save';
const open = (save) => createProgression(memoryStorage(save ? { [SAVE]: JSON.stringify(save) } : {}));
const grow = (over = {}) => ({ speed: 0, agility: 0, stealth: 0, senses: 0, courage: 0, heart: 0, ...over });
const toStars = (start, stars) => costTo(stars) - costTo(start);

// What each breed did before the stars (the rules as they were written at the call sites).
const before = (breed) => {
  const { speed, special } = PERSONALITIES[breed];
  return {
    pace: 2.2 + speed * 0.8,
    brave: special === 'fearless' || special === 'steady',
    dry: special === 'steady',
    reveal: special === 'keenNose' ? 14 : 7,
    sniff: special === 'keenNose' ? 30 : 18,
  };
};
const lost = (breed, stars) => {
  const was = before(breed);
  const out = [];
  if (paceFor(breed, stars) < was.pace - 1e-9) out.push('pace');
  if (was.brave && !isBrave(breed, stars)) out.push('immunity');
  if (was.dry && !dryPaws(breed, stars)) out.push('puddles');
  if (revealRange(breed, stars) < was.reveal - 1e-9) out.push('reveal');
  if (sniffReach(breed, stars) < was.sniff - 1e-9) out.push('sniff');
  return out;
};

describe('day one: every preset', () => {
  const p = open();
  const ids = Object.keys(PERSONALITIES);

  it('covers every cat with a profile', () => {
    expect(Object.keys(PRESET_PROFILES).sort()).toEqual([...ids].sort());
  });
  it('walks at exactly the pace she did', () => {
    for (const id of ids) expect(paceFor(id, effectStars(p.state, id, id)), id).toBeCloseTo(before(id).pace, 10);
  });
  it('keeps every perk her breed had', () => {
    for (const id of ids) expect(lost(id, effectStars(p.state, id, id)), id).toEqual([]);
  });
  it('the tabby nose is exactly today’s, and a Fearless or Steady cat gets her immunity from Courage 3', () => {
    const s = effectStars(p.state, 'tabby', 'tabby');
    expect([revealRange('tabby', s), sniffReach('tabby', s), sensesLook(s, LONGER_LOOK)]).toEqual([14, 30, LONGER_LOOK]);
    for (const id of ['black', 'mainecoon', 'd2']) expect(catStars(p.state, id, 'courage'), id).toBeGreaterThanOrEqual(3);
  });
  it('nobody else is newly immune on day one', () => {
    for (const id of ids) expect(isBrave(id, effectStars(p.state, id, id)), id).toBe(['black', 'mainecoon', 'd2'].includes(id));
  });
});

describe('day one: made cats', () => {
  const looks = [];
  for (const size of [0.85, 1, 1.15]) for (const fur of ['short', 'fluffy', 'long']) for (const eyes of ['gold', 'green', 'blue']) for (const scar of [null, 'nose']) looks.push({ ...DEFAULT_LOOK, size, fur, eyes, ...(scar && { scar }) });

  it('no recipe is slower or loses her breed’s pace or perk', () => {
    const bad = [];
    for (const personality of Object.keys(CUSTOM_PERSONALITIES)) {
      for (const look of looks) {
        const state = { equipped: { cat: 'tabby', custom: 'mine1' }, customCats: [{ id: 'mine1', personality, look }], catStats: {}, catStatsSince: '2126-01-01' };
        const breed = presetFor(personality);
        const l = lost(breed, effectStars(state, 'mine1', breed));
        if (l.length) bad.push(`${personality} ${look.size} ${look.fur} ${look.eyes}: ${l}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('a made napper with a quick recipe may be faster than the breed, and growth always shows', () => {
    const state = { customCats: [{ id: 'mine1', personality: 'pouncer', look: { ...DEFAULT_LOOK, fur: 'fluffy' } }], catStats: {} };
    const start = paceFor('calico', effectStars(state, 'mine1', 'calico'));
    expect(start).toBeCloseTo(before('calico').pace, 10); // her recipe's Speed is below the calico pace: the pace holds
    state.catStats.mine1 = { grow: grow({ speed: 0.5 }), skills: [] };
    expect(paceFor('calico', effectStars(state, 'mine1', 'calico'))).toBeGreaterThan(start + 0.05);
  });
});

describe('the stars act', () => {
  it('a Persian that races catches up', () => {
    const state = { catStats: { persian: { grow: grow({ speed: toStars(1, 3) }), skills: [] } } };
    expect(paceFor('persian', effectStars(state, 'persian', 'persian'))).toBeCloseTo(before('siamese').pace, 10); // 3 stars: the Siamese pace
    expect(paceFor('persian', effectStars({}, 'persian', 'persian'))).toBeCloseTo(before('persian').pace, 10);
  });
  it('Courage 3 earns the immunity and dry paws; Senses reach further', () => {
    const state = { catStats: { siamese: { grow: grow({ courage: toStars(2, 3), senses: toStars(2, 5) }), skills: [] } } };
    const s = effectStars(state, 'siamese', 'siamese');
    expect([isBrave('siamese', s), dryPaws('siamese', s)]).toEqual([true, true]);
    expect(revealRange('siamese', s)).toBeCloseTo(16.25);
    expect(sniffReach('siamese', s)).toBeCloseTo(33.75);
  });
  it('a stand-in cat with no stars keeps the breed rules', () => {
    for (const id of Object.keys(PERSONALITIES)) {
      const was = before(id);
      expect([paceFor(id), isBrave(id), dryPaws(id), revealRange(id), sniffReach(id), sensesLook(undefined, 1)], id)
        .toEqual([was.pace, was.brave, was.dry, was.reveal, was.sniff, 0]);
    }
  });
  it('a fight’s answer is longer by the Senses look, and never longer than the breed’s own longer look', () => {
    const timeToMiss = (opts) => {
      const f = createFight({ rng: () => 0, ...opts });
      f.step(TIMING.squareOff);
      let t = 0;
      while (!f.step(0.01).some((e) => e.type === 'round')) t += 0.01;
      return t;
    };
    expect(timeToMiss({ look: 0.5 })).toBeCloseTo(TIMING.answer + 0.5, 1);
    expect(timeToMiss({ edge: 'longerLook', look: 0.5 })).toBeCloseTo(TIMING.answer + LONGER_LOOK, 1);
  });
});

describe('skills are each cat’s own', () => {
  const owned = (over = {}) => ({
    version: 4, retired: ['rosa'], unlocked: { cats: Object.keys(CATALOG.cats), accessories: [], areas: [] }, equipped: { cat: 'tabby' },
    customCats: [{ id: 'mine1', name: 'Pip', personality: 'napper', look: DEFAULT_LOOK }], ...over,
  });
  const everyCat = (p) => [...p.state.unlocked.cats, ...p.state.customCats.map((c) => c.id)];
  const walk = (p, id) => { p.state.equipped = { ...p.state.equipped, ...(id.startsWith('mine') ? { custom: id } : { cat: id, custom: null }) }; };
  const holdsAll = (p, ids) => {
    for (const cat of everyCat(p)) {
      walk(p, cat);
      for (const id of ids) expect(hasSkill(p.state, id), `${cat} ${id}`).toBe(true);
    }
  };

  it('every skill a save listed stays on every cat she owns, awake or asleep', () => {
    const sleeper = { id: 'mine2', name: 'Zed', personality: 'steady', look: DEFAULT_LOOK };
    const p = open(owned({ skills: SKILL_IDS, sleepingCats: [sleeper] }));
    expect(p.state.catStats.mine1.skills).toEqual(SKILL_IDS);
    expect(p.state.sleepingCats[0].stats.skills).toEqual(SKILL_IDS);
    holdsAll(p, SKILL_IDS);
  });
  it('so does a skill held only through an old counter, never written down', () => {
    const save = owned({
      trialRule: undefined, skills: [], feats: { perch: 30, race: 3, cross: 20, leap: 15, collectible: 20, gift: 3, mischief: 40 }, walks: { seaside: 5 }, duskWalks: 5,
      golden: ['gm-park-1', 'gm-park-2', 'gm-park-3'], friends: Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`C${i}`, { breed: 'tabby', greets: 6, lastWalk: null }])),
    });
    const p = open(save);
    expect(p.state.skills).toEqual(SKILL_IDS);
    holdsAll(p, SKILL_IDS);
  });
  it('every recorded old save loses nothing, on any of its cats', () => {
    const dir = new URL('../fixtures/', import.meta.url);
    const files = ['save-2026-11-19.json', ...readdirSync(new URL('saves/', dir)).filter((f) => f.endsWith('.json')).map((f) => `saves/${f}`)];
    for (const f of files) {
      const raw = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
      const held = skillsHeldByOldRule(raw);
      const p = open(raw);
      if (p.state.unlocked.cats.length) holdsAll(p, held);
    }
  });
  it('a save step 1 converted is converted again: a skill earned since on one cat goes to all', () => {
    const p = open(owned({
      catStatsSince: '2026-12-03', skills: ['charmer', 'gift-paws'],
      catStats: { tabby: { grow: grow({ speed: 0.4 }), skills: ['charmer', 'gift-paws'] }, persian: { grow: grow(), skills: ['charmer'] } },
    }));
    expect(isConverted(p.state.catStatsSince)).toBe(true);
    expect(p.state.catStats.tabby.grow.speed).toBe(0.4);
    holdsAll(p, ['charmer', 'gift-paws']);
  });
  it('the marker keeps the date shape, a century on, and the merge runs it again over a side from before', () => {
    const state = { catStatsSince: null, skills: [], feats: {}, walks: {}, unlocked: { cats: [] }, customCats: [], sleepingCats: [], equipped: { cat: 'tabby' }, catStats: {} };
    adoptCatStats(state, new Date(2026, 11, 4));
    expect(state.catStatsSince).toBe('2126-12-04');
    expect(mergeSince('2126-12-04', '2026-12-03')).toBe('2026-12-03');
    expect(isConverted(mergeSince('2126-12-04', '2126-12-09'))).toBe(true);
  });
  it('a cat added later has only what her stars reach', () => {
    const p = open(owned({ unlocked: { cats: ['tabby'], accessories: [], areas: [] }, customCats: [], skills: ['gift-paws', 'big-swat'] }));
    p.state.unlocked.cats.push('hagrid'); // 2 stars in all but Heart 2.5
    walk(p, 'hagrid');
    expect(writtenSkills(p.state)).toEqual([]);
    expect(unlockedSkills(p.state)).toEqual(['spring-paws', 'twitchy-nose', 'charmer']);
    walk(p, 'tabby');
    expect(hasSkill(p.state, 'gift-paws')).toBe(true);
  });
  it('state.skills stays the union of every cat’s', () => {
    const storage = memoryStorage({});
    const p = createProgression(storage);
    p.recordSkillUnlocks(unlockedSkills(p.state));
    p.state.unlocked.cats.push('siamese');
    walk(p, 'siamese');
    p.recordSkillUnlocks(unlockedSkills(p.state));
    const all = new Set(Object.values(p.state.catStats).flatMap((r) => r.skills));
    p.addPoints(1); // any write carries the records out
    expect([...createProgression(storage).state.skills].sort()).toEqual([...all].sort()); // (the load unions the records)
  });
  it('a skill without a trial is held from its star, and stays once written even if a made cat is edited', () => {
    const p = open();
    const id = p.createCustomCat({ name: 'Zip', personality: 'chaser', look: { ...DEFAULT_LOOK, fur: 'short' } });
    p.equipCustom(id);
    expect(hasSkill(p.state, 'long-zoomies')).toBe(true);
    p.recordSkillUnlocks(unlockedSkills(p.state));
    p.updateCustomCat(id, { name: 'Zip', personality: 'napper', look: { ...DEFAULT_LOOK, fur: 'fluffy' } });
    expect(catStars(p.state, id, 'speed')).toBeLessThan(MILESTONES['long-zoomies'].level);
    expect(hasSkill(p.state, 'long-zoomies')).toBe(true);
  });
  it('is total over a hostile save', () => {
    for (const s of [null, 7, 'x', [], { catStatsSince: '2126-01-01' }, { catStatsSince: '2126-01-01', equipped: 5, catStats: 'x', customCats: 3 }, { catStatsSince: '2126-01-01', equipped: { custom: 'mine1' }, customCats: [null, { id: 'mine1' }], catStats: { mine1: { skills: 4, grow: 'y' } } }]) {
      for (const id of SKILL_IDS) expect(() => [hasSkill(s, id), trialReady(s, id), skillProgress(s, id)]).not.toThrow();
    }
  });
  it('Start over leaves the save on the per-cat rule', () => {
    const p = open();
    p.reset();
    expect(isConverted(p.state.catStatsSince)).toBe(true);
  });
});

describe('the Long Leap trial reads Agility', () => {
  const agility = (p, stars) => { p.state.catStats.tabby = { grow: grow({ agility: toStars(2, stars) }), skills: [] }; };

  it('opens at 3 stars, whatever the old counter says, and a pass is that cat’s alone', () => {
    const p = open();
    p.state.feats.leap = 99;
    agility(p, 2.9);
    expect(trialReady(p.state, 'long-leap')).toBe(false);
    expect(unlockedSkills(p.state)).not.toContain('long-leap');
    p.state.feats.leap = 0;
    agility(p, 3);
    expect(trialReady(p.state, 'long-leap')).toBe(true);
    expect(hasSkill(p.state, 'long-leap')).toBe(false);
    expect(p.recordSkillUnlocks(['long-leap'])).toEqual(['long-leap']);
    expect(trialReady(p.state, 'long-leap')).toBe(false);
    p.state.unlocked.cats.push('siamese');
    p.state.equipped.cat = 'siamese'; // born at Agility 3.5: ready, not yet held
    expect([hasSkill(p.state, 'long-leap'), trialReady(p.state, 'long-leap')]).toEqual([false, true]);
    expect(p.recordSkillUnlocks(['long-leap'])).toEqual(['long-leap']); // new to her, though the save lists it
  });
  it('Pebble’s chapter follows the walked cat', () => {
    const p = open();
    p.state.journal.lhjobkitten = 2;
    const rec = { done: 0, flags: 0 };
    expect(chapterDue(p.state, rec)).toBe(false); // the tabby: Agility 2, no Long Leap
    agility(p, 3);
    expect(chapterDue(p.state, rec)).toBe(true);
    p.recordSkillUnlocks(['long-leap']);
    expect(chapterDue(p.state, { done: 0, flags: 7 })).toBe(true);
    p.state.unlocked.cats.push('persian');
    p.state.equipped.cat = 'persian';
    expect(chapterDue(p.state, rec)).toBe(false);
  });
  it('a higher Agility gives a longer clock, never a shorter one', () => {
    const p = open();
    expect(clockScale(p.state)).toBe(1);
    agility(p, 3);
    expect(clockScale(p.state)).toBeCloseTo(1);
    agility(p, 5);
    expect(clockScale(p.state)).toBeCloseTo(1.2);
  });
});

describe('what the screens say', () => {
  it('the Skills sheet and the card speak in stars', () => {
    const p = open();
    const html = renderSkillsHtml(p.state);
    expect(html).toContain('Reach 🐾 Agility ★3 — now ★2');
    expect(html).not.toContain('vantage perches');
    const next = statsCardModel(p.state, 'tabby', p.state.customCats).next;
    expect(next.ready).toBe(false);
    expect(statsCardModel(p.state, 'siamese').next).toMatchObject({ name: 'Long Leap', ready: true });
  });
});
