import { describe, it, expect } from 'vitest';
import { statsCardModel, statsCardHtml, statHelpHtml } from '../../src/catstats/card.js';
import { PRESET_PROFILES } from '../../src/catstats/profiles.js';
import { nearestMilestone, MILESTONES, levelProgress } from '../../src/catstats/milestones.js';
import { STAT_IDS, costTo } from '../../src/catstats/stats.js';
import { SKILL_IDS } from '../../src/skills.js';
import { STAT_NAMES, STAT_EMOJI, STAT_HELP } from '../../src/catstats/words.js';
import { BRAVE_AT } from '../../src/catstats/effects.js';
import { renderSkillsHtml } from '../../src/ui/skillsheet.js';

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
  it('names the six stats, once each, in two rows of three (no door unless asked for)', () => {
    const html = statsCardHtml(m);
    expect(html).not.toContain('<button');
    for (const n of Object.values(STAT_NAMES)) expect(html.split(`aria-label="${n}: `).length - 1, n).toBe(1);
    expect(html.match(/class="cs-stat"/g)).toHaveLength(6);
    expect(html).toContain('★');
  });
  it('as a door to Skills: the whole card takes a tap, and one real button takes a keyboard or a pad', () => {
    const html = statsCardHtml(m, { door: true });
    expect(html).toMatch(/^<div class="cs-card cs-door" role="group" aria-label="[^"]+" data-dr-sheet="skills">/);
    expect(html.match(/data-dr-sheet=/g)).toHaveLength(1);
    expect(html.match(/<button /g)).toHaveLength(1);
    expect(html).toMatch(/<button type="button" class="cs-open" id="cs-open">Skills <span aria-hidden="true">›<\/span><\/button>/);
    for (const id of STAT_IDS) expect(html).toContain(`aria-describedby="cs-tip-home-${id}"`); // tooltips stay
    expect(statsCardHtml({ ...m, next: null }, { door: true })).toContain('class="cs-open"'); // with no milestone line too
  });
  it('writes each stat as its word, never the picture, with its sentence for the pointer and the keyboard', () => {
    const html = statsCardHtml(m);
    for (const id of STAT_IDS) {
      expect(html).toContain(`<span class="cs-word" aria-hidden="true">${STAT_NAMES[id]}</span>`);
      expect(html).not.toContain(STAT_EMOJI[id]);
      expect(html).toMatch(new RegExp(`tabindex="0" role="img" aria-label="${STAT_NAMES[id]}: [\\d.]+ stars" aria-describedby="cs-tip-home-${id}"`));
      expect(html).toContain(`<span class="cs-tip" role="tooltip" id="cs-tip-home-${id}">${STAT_HELP[id]}</span>`);
    }
  });
  it('lists the same sentences in the Skills sheet, for a finger', () => {
    const help = statHelpHtml();
    for (const id of STAT_IDS) expect(help).toContain(`<dt>${STAT_NAMES[id]}</dt><dd>${STAT_HELP[id]}</dd>`);
    expect(renderSkillsHtml({})).toContain(help);
  });
  it('says only what the stars do: the numbers it names are the code\'s, and Stealth names its two effects', () => {
    expect(STAT_HELP.speed).toContain(`${MILESTONES['long-zoomies'].level} stars`);
    expect(STAT_HELP.courage).toContain(`At ${BRAVE_AT} stars`);
    expect(MILESTONES['sea-legs']).toEqual({ stat: 'courage', level: BRAVE_AT }); // "can swim in deep water"
    // the day a skill is put on Stealth, its sentence has to be written again
    expect(Object.values(MILESTONES).some((s) => s.stat === 'stealth')).toBe(false);
    expect(STAT_HELP.stealth).toContain('closer to little animals');
    expect(STAT_HELP.stealth).toContain('wake more slowly');
    expect(STAT_HELP.stealth).not.toContain('yet');
  });
  it('has no inline handler and no unescaped text', () => {
    const html = statsCardHtml({ ...m, next: { name: '<img src=x onerror=1>', stat: 'agility', level: 3, ready: false, progress: 0.5 } });
    expect(html).not.toMatch(/<img/);
    expect(html).toContain('&lt;img');
  });
});
