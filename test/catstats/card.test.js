import { describe, it, expect } from 'vitest';
import { statsCardModel, statsCardHtml } from '../../src/catstats/card.js';
import { PRESET_PROFILES } from '../../src/catstats/profiles.js';
import { nearestMilestone, MILESTONES, levelProgress } from '../../src/catstats/milestones.js';
import { STAT_IDS, costTo } from '../../src/catstats/stats.js';
import { SKILL_IDS } from '../../src/skills.js';
import { STAT_NAMES } from '../../src/catstats/words.js';

const grow = (over = {}) => ({ speed: 0, agility: 0, stealth: 0, senses: 0, courage: 0, heart: 0, ...over });

describe('milestones', () => {
  it('has a level for every skill, on a real stat, between 2 and 5 stars', () => {
    expect(Object.keys(MILESTONES).sort()).toEqual([...SKILL_IDS].sort());
    for (const m of Object.values(MILESTONES)) { expect(STAT_IDS).toContain(m.stat); expect(m.level).toBeGreaterThanOrEqual(2); expect(m.level).toBeLessThanOrEqual(5); }
  });
  it('follows the spec (Long Leap at Agility 3, Long Zoomies at Speed 3, Gift Paws at Heart 4)', () => {
    expect(MILESTONES['long-leap']).toEqual({ stat: 'agility', level: 3 });
    expect(MILESTONES['long-zoomies']).toEqual({ stat: 'speed', level: 3 });
    expect(MILESTONES['gift-paws']).toEqual({ stat: 'heart', level: 4 });
  });
  it('progress runs 0 to 1 over the last star', () => {
    expect(levelProgress(2, 3)).toBe(0);
    expect(levelProgress(3, 3)).toBe(1);
    expect(levelProgress(9, 3)).toBe(1);
    expect(levelProgress(2.5, 3)).toBeGreaterThan(0.3);
  });
  it('picks a ready trial first, otherwise the nearest not-yet-reached skill', () => {
    const stars = Object.fromEntries(STAT_IDS.map((s) => [s, 1]));
    stars.agility = 2.9;
    const name = (id) => id;
    const near = nearestMilestone(stars, [], () => false, name);
    expect(near.id === 'long-leap' || near.id === 'tightrope-tail').toBe(true);
    expect(nearestMilestone(stars, [], (id) => id === 'long-leap', name)).toMatchObject({ id: 'long-leap', ready: true });
    expect(nearestMilestone(stars, SKILL_IDS, () => false, name)).toBeNull();
  });
});

describe('the card model', () => {
  it('shows six stats from the starting profile when there is no record', () => {
    const m = statsCardModel({}, 'siamese');
    expect(m.stats.map((s) => s.id)).toEqual([...STAT_IDS]);
    expect(m.stats[0].stars).toBeCloseTo(PRESET_PROFILES.siamese.speed);
    expect(m.stats[1]).toMatchObject({ whole: 3 });
    expect(m.stats[1].part).toBeCloseTo(0.5);
    expect(m.next).toBeNull();
  });
  it('adds growth on the curve, never above 5', () => {
    const m = statsCardModel({ catStats: { tabby: { grow: grow({ speed: 1.5, heart: 99 }), skills: [] } } }, 'tabby');
    expect(m.stats[0].stars).toBeCloseTo(3);
    expect(m.stats[5].stars).toBe(5);
    expect(m.stats[5].part).toBe(0);
  });
  it('a made cat gets her recipe, and an unknown id gets no card', () => {
    const cats = [{ id: 'mine1', personality: 'chaser', look: { coat: 'cream', eyes: 'gold', fur: 'short', size: 1 } }];
    expect(statsCardModel({}, 'mine1', cats).stats[0].stars).toBe(4);
    expect(statsCardModel({}, 'nobody')).toBeNull();
    expect(statsCardHtml(null)).toBe('');
  });
  it('shows the nearest milestone for a cat with a record, and a ready trial', () => {
    const state = { feats: { leap: 99 }, skills: [], catStats: { tabby: { grow: grow(), skills: [] } } };
    expect(statsCardModel(state, 'tabby').next).toMatchObject({ name: 'Long Leap', ready: true });
    const none = { feats: {}, skills: [], catStats: { tabby: { grow: grow({ agility: costTo(2.5) }), skills: [] } } };
    expect(statsCardModel(none, 'tabby').next.ready).toBe(false);
  });
  it('ignores a hostile catStats', () => {
    expect(() => statsCardModel({ catStats: { tabby: { grow: 'x', skills: 4 } } }, 'tabby')).not.toThrow();
    expect(statsCardModel({ catStats: Object.create({ tabby: { grow: grow({ speed: 5 }), skills: [] } }) }, 'tabby').stats[0].stars).toBe(2);
  });
});

describe('the card html', () => {
  const m = statsCardModel({ catStats: { tabby: { grow: grow(), skills: [] } } }, 'tabby');
  it('names the six stats, once each, in two rows of three (read-only: no button yet)', () => {
    const html = statsCardHtml(m);
    expect(html).not.toContain('<button');
    for (const n of Object.values(STAT_NAMES)) expect(html.split(`aria-label="${n}: `).length - 1, n).toBe(1);
    expect(html.match(/class="cs-stat"/g)).toHaveLength(6);
    expect(html).toContain('★');
  });
  it('has no inline handler and no unescaped text', () => {
    const html = statsCardHtml({ ...m, next: { name: '<img src=x onerror=1>', stat: 'agility', level: 3, ready: false, progress: 0.5 } });
    expect(html).not.toMatch(/<img/);
    expect(html).toContain('&lt;img');
  });
});
