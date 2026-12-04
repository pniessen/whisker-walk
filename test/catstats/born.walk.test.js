// A real walk and its skill cards: the skills a cat's stars give are written quietly at a walk's start (one card, once,
// for a child who played before the update), and a star reached by playing still gets its own.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { walkHarness, areas, fakeDocument } from '../helpers/walkharness.js';
import { setJobsForced } from '../../src/jobs/jobflag.js';
import { loadPlaceStory } from '../../src/placestory/hook.js';
import { costTo } from '../../src/catstats/stats.js';
import { bus } from '../../src/events.js';

setJobsForced(false);
beforeAll(async () => {
  await areas.ensureAll(['neighborhood']);
  await loadPlaceStory('neighborhood', false);
});

let cards;
beforeEach(() => {
  vi.useFakeTimers(); // the cards queue behind each other on timers
  cards = [];
  globalThis.document = fakeDocument();
  document.body.appendChild = (el) => { if (el.className === 'skill-unlock') cards.push(el.innerHTML); };
});
afterEach(() => { vi.useRealTimers(); delete globalThis.document; });

const OLD = {
  version: 4, points: 40, trialRule: 1, retired: ['rosa'], walks: { neighborhood: 9 }, streak: { last: '2020-01-01', count: 1 },
  unlocked: { cats: ['tabby', 'siamese'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' }, skills: [], feats: {},
};
const start = (h) => { h.w.startWalk({ areaOverride: 'neighborhood' }); vi.advanceTimersByTime(60000); };
const end = (h) => { h.w.endWalk(); vi.advanceTimersByTime(60000); };
const discover = async () => { bus.emit('discovery', {}); await Promise.resolve(); vi.advanceTimersByTime(60000); };
const newPlayer = () => walkHarness();
const oldPlayer = () => walkHarness({ save: (p) => { p.replaceFromPayload(OLD); } });
const BORN = ['spring-paws', 'twitchy-nose', 'whisker-sense']; // the tabby's: Agility 2, Senses 3.5

describe('the skills a cat is born with', () => {
  it('a new player gets no card at all, on the first walk or the next, but holds them', async () => {
    const h = newPlayer();
    start(h);
    expect(h.progression.state.catStats.tabby.skills).toEqual(BORN);
    await discover();
    end(h);
    start(h);
    end(h);
    expect(cards).toEqual([]);
  });

  it('a child who played before sees one card naming them, once', async () => {
    const h = oldPlayer();
    start(h);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toContain('YOUR CAT’S STARS');
    expect(cards[0]).toContain('Spring Paws, Twitchy Nose and Whisker Sense');
    expect(cards[0]).not.toContain('NEW ABILITY UNLOCKED');
    await discover();
    end(h);
    start(h);
    end(h);
    h.progression.state.equipped.cat = 'siamese'; // another cat's, and a cat added later: quiet
    start(h);
    expect(h.progression.state.catStats.siamese.skills.length).toBeGreaterThan(0);
    h.progression.state.unlocked.cats.push('hagrid');
    end(h);
    h.progression.state.equipped.cat = 'hagrid';
    start(h);
    expect(h.progression.state.catStats.hagrid.skills).toContain('spring-paws');
    end(h);
    expect(cards).toHaveLength(1);
  });

  it('a star reached by playing still gets its own card', async () => {
    const h = newPlayer();
    start(h);
    h.progression.state.catStats.tabby.grow.agility = costTo(3) - costTo(2);
    await discover();
    expect(cards).toHaveLength(1);
    expect(cards[0]).toContain('NEW ABILITY UNLOCKED');
    expect(cards[0]).toContain('Tightrope Tail');
    end(h);
    expect(cards).toHaveLength(1);
  });
});
