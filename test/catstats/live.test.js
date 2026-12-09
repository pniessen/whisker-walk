// Step 4 of cat stats: the builder's live card and the cat picker (src/catstats/live.js), and the door to them in
// the dressing room.
import { describe, it, expect, vi } from 'vitest';
import { builderStatsHtml, patchBuilderStats, heroNotesHtml, pickerHtml, floorNotes, LIVE_WORDS } from '../../src/catstats/live.js';
import { statsCardModel } from '../../src/catstats/card.js';
import { madeCatProfile, PRESET_PROFILES } from '../../src/catstats/profiles.js';
import { STAT_IDS, zeroGrow } from '../../src/catstats/stats.js';
import { STAT_NAMES, STAT_EMOJI, STAT_HELP } from '../../src/catstats/words.js';
import { effectStars, isBrave, dryPaws } from '../../src/catstats/effects.js';
import { CATALOG } from '../../src/progression.js';
import { DEFAULT_LOOK, PERSONALITY_CHOICES, presetFor } from '../../src/customcats.js';
import { newBuilder, editBuilder, reduceBuilder } from '../../src/ui/catbuilder.js';
import { buildDressingModel, renderDressingRoomHtml } from '../../src/ui/dressingroom.js';
import { createDressingRoom, reduceDressingUi, INITIAL_DRESSING_UI } from '../../src/ui/dressingroomview.js';

// the stars on show for a stat in a piece of card HTML, in the order of the cats
const starsIn = (html, stat) => [...html.matchAll(new RegExp(`data-stat="${stat}"><span class="cs-name">[^<]*</span><span class="cs-stars">([★☆]+)<`, 'g'))].map((m) => [...m[1]].filter((c) => c === '★').length);
const shown = (html) => Object.fromEntries(STAT_IDS.map((s) => [s, starsIn(html, s)[0]]));
const whole = (profile) => Object.fromEntries(STAT_IDS.map((s) => [s, Math.floor(profile[s])]));
const save = (over = {}) => ({ points: 0, walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' }, area: 'neighborhood', customCats: [], catStats: {}, ...over });
const made = (personality, look = {}, name = 'Pip') => ({ id: 'mine1', name, personality, look: { ...DEFAULT_LOOK, ...look } });

describe('the builder\'s card', () => {
  it('follows personality, body and looks as she chooses', () => {
    let b = newBuilder();
    const state = save();
    const check = () => expect(shown(builderStatsHtml(state, b))).toEqual(whole(madeCatProfile(b.draft.personality, b.draft.look)));
    check();
    const first = builderStatsHtml(state, b);
    b = reduceBuilder(b, { type: 'personality', value: 'chaser' });
    check();
    expect(builderStatsHtml(state, b)).not.toBe(first);
    b = reduceBuilder(b, { type: 'size', value: 1.15 });
    check();
    b = reduceBuilder(b, { type: 'pick', field: 'scar', value: 'nose' });
    check();
  });

  it('keeps the growth already earned when a made cat is changed, over the new start', () => {
    const cat = made('chaser');
    const state = save({ customCats: [cat], catStats: { mine1: { grow: { ...zeroGrow(), heart: 6 }, skills: [] } } });
    let b = editBuilder(cat);
    const heart = () => shown(builderStatsHtml(state, b)).heart;
    expect(heart()).toBeGreaterThan(Math.floor(madeCatProfile('chaser', cat.look).heart));
    b = reduceBuilder(b, { type: 'personality', value: 'steady' });
    const m = statsCardModel(state, 'mine1', [{ ...cat, personality: 'steady' }]);
    expect(heart()).toBe(m.stats[5].whole);
    expect(state.catStats.mine1.grow.heart).toBe(6); // read only
    // a new cat starts with none of it
    expect(shown(builderStatsHtml(state, newBuilder()))).toEqual(whole(madeCatProfile('keenNose', DEFAULT_LOOK)));
  });

  it('writes each stat as its word, a keyboard stop with its stars and its sentence', () => {
    const html = builderStatsHtml(save(), newBuilder());
    expect(html).not.toContain('aria-hidden="true"><span class="cs-six"');
    for (const id of STAT_IDS) {
      expect(html).toContain(`<span class="cs-name">${STAT_NAMES[id]}</span>`);
      expect(html).not.toContain(`${STAT_EMOJI[id]} ${STAT_NAMES[id]}`);
      expect(html).toMatch(new RegExp(`tabindex="0" role="img" aria-label="${STAT_NAMES[id]}: [\\d.]+ stars" aria-describedby="cs-tip-build-${id}"`));
      expect(html).toContain(`id="cs-tip-build-${id}">${STAT_HELP[id]}</span>`);
    }
  });

  it('is patched in place for the size slider, with no markup written', () => {
    const cells = Object.fromEntries(STAT_IDS.map((s) => [s, { stars: { textContent: '' }, bar: { style: { width: '' } } }]));
    const note = { textContent: '' };
    const card = {
      setAttribute: vi.fn(),
      querySelector: (q) => {
        if (q === '.cs-note') return note;
        const c = cells[/data-stat="(\w+)"/.exec(q)[1]];
        return { querySelector: (inner) => (inner === '.cs-stars' ? c.stars : c.bar) };
      },
    };
    const b = reduceBuilder(newBuilder(), { type: 'size', value: 0.85 });
    patchBuilderStats(card, save(), b);
    const want = whole(madeCatProfile(b.draft.personality, b.draft.look));
    for (const s of STAT_IDS) expect(cells[s].stars.textContent).toBe('★'.repeat(want[s]) + '☆'.repeat(5 - want[s]));
    expect(card.setAttribute).toHaveBeenCalledWith('aria-label', expect.stringContaining('Agility'));
  });
});

describe('what a made cat does beyond her stars (spec 16.1)', () => {
  const notes = (cat, catStats = {}) => floorNotes(save({ customCats: [cat], catStats }), cat, statsCardModel({ catStats }, cat.id, [cat]));

  it('says a Fearless cat under Courage 3 is brave already, and a Steady one keeps her dry paws too', () => {
    const small = made('fearless', { size: 0.85, eyes: 'green' });
    expect(statsCardModel({}, 'mine1', [small]).stats[4].stars).toBeLessThan(3);
    expect(notes(small)).toContain(LIVE_WORDS.brave);
    expect(notes(made('steady', { size: 0.85, eyes: 'green' }))).toContain(LIVE_WORDS.braveDry);
  });

  it('says nothing once her stars show it', () => {
    const cat = made('fearless', { size: 0.85, eyes: 'green' });
    expect(notes(cat, { mine1: { grow: { ...zeroGrow(), courage: 9 }, skills: [] } })).not.toContain(LIVE_WORDS.brave);
  });

  it('says a slow recipe keeps her breed\'s legs', () => {
    expect(notes(made('steady', { size: 0.85 }))).not.toContain(LIVE_WORDS.legs); // small: short fur does not count
    expect(notes(made('steady', { size: 1.15 }))).toContain(LIVE_WORDS.legs);
  });

  it('matches what the walk does, for every personality and body', () => {
    for (const [personality] of PERSONALITY_CHOICES) {
      for (const look of [{ size: 0.85 }, { size: 1 }, { size: 1, fur: 'long' }, { size: 1.15 }]) {
        const cat = made(personality, look);
        const state = save({ customCats: [cat] });
        const breed = presetFor(personality);
        const stars = effectStars(state, 'mine1', breed);
        const courage = statsCardModel(state, 'mine1', [cat]).stats[4].stars;
        const said = notes(cat);
        expect(said.includes(LIVE_WORDS.brave) || said.includes(LIVE_WORDS.braveDry)).toBe(courage < 3 && isBrave(breed, stars));
        if (courage < 3) expect(said.includes(LIVE_WORDS.braveDry)).toBe(dryPaws(breed, stars));
      }
    }
  });

  it('never adds a note to a ready-made cat, and the home screen\'s lines are the builder\'s', () => {
    expect(heroNotesHtml(save(), 'tabby')).toBe('');
    const cat = made('fearless', { size: 0.85, eyes: 'green' });
    expect(heroNotesHtml(save({ customCats: [cat] }), 'mine1')).toContain('cs-note');
    expect(builderStatsHtml(save(), editBuilder(cat))).toContain(LIVE_WORDS.brave);
  });
});

describe('the cat picker', () => {
  const state = () => save({ customCats: [made('chaser', {}, 'Pip')], equipped: { cat: 'tabby', custom: 'mine1' } });
  const html = (s) => pickerHtml(s, buildDressingModel(s, CATALOG), {});

  it('gives every cat in the strip a row with her six stars', () => {
    const s = state();
    const m = buildDressingModel(s, CATALOG);
    const out = html(s);
    expect((out.match(/<button class="cs-row/g) ?? []).length).toBe(m.cats.length + m.mine.length);
    for (const c of m.cats) expect(out).toContain(`data-dr-cat="${c.id}"`);
    expect(out).toContain('data-dr-mine="mine1"');
    for (const stat of STAT_IDS) expect(starsIn(out, stat)).toHaveLength(m.cats.length + 1);
    // hers first (the tabby), then her own cat, then the locked ones
    expect(starsIn(out, 'senses')[0]).toBe(Math.floor(PRESET_PROFILES.tabby.senses));
    expect(out.indexOf('data-dr-cat="tabby"')).toBeLessThan(out.indexOf('data-dr-mine="mine1"'));
    expect(out.indexOf('data-dr-mine="mine1"')).toBeLessThan(out.indexOf('data-dr-cat="siamese"'));
    expect(out).toContain('data-dr-choose-done');
  });

  it('has a legend of six keyboard stops, and no stop inside a cat\'s row', () => {
    const s = state();
    const out = html(s);
    const legend = out.slice(out.indexOf('<div class="cs-legend">'), out.indexOf('<div class="cs-list">'));
    for (const id of STAT_IDS) expect(legend).toContain(`tabindex="0" aria-describedby="cs-tip-pick-${id}">${STAT_NAMES[id]}<span class="cs-tip" role="tooltip" id="cs-tip-pick-${id}">${STAT_HELP[id]}</span>`);
    const rows = out.slice(out.indexOf('<div class="cs-list">'));
    expect(rows).not.toContain('tabindex');
    expect(rows).toContain(STAT_HELP.courage); // a pointer still gets the sentence on a row
  });

  it('escapes her cat\'s name', () => {
    const s = state();
    const m = buildDressingModel(s, CATALOG);
    m.mine[0].name = '<img src=x>';
    expect(pickerHtml(s, m, {})).not.toContain('<img src=x>');
  });

  it('has no door on the home screen any more (owner, 2026-12-08: the ⭐ Pick a cat button is gone; My cats is the page for switching), nor in Dress up or the builder', () => {
    const model = buildDressingModel(state(), CATALOG);
    const at = (ui) => renderDressingRoomHtml({ model, ui });
    expect(at({})).not.toContain('data-dr-choose>');
    expect(at({ wardrobe: true })).not.toContain('data-dr-choose>');
    expect(at({ builderHtml: '<section></section>' })).not.toContain('data-dr-choose>');
  });

  it('opens and closes as UI state only: a walk, Back or Done leaves it', () => {
    const open = reduceDressingUi(INITIAL_DRESSING_UI, { type: 'choose', open: true });
    expect(open.choosing).toBe(true);
    expect(reduceDressingUi(open, { type: 'choose', open: false })).toEqual(INITIAL_DRESSING_UI);
    expect(reduceDressingUi(open, { type: 'clear-preview' })).toEqual(INITIAL_DRESSING_UI);
    expect(reduceDressingUi(INITIAL_DRESSING_UI, { type: 'choose', open: false })).toBe(INITIAL_DRESSING_UI);
  });

  it('draws once its chunk is here; a tap on a row walks that cat and goes home', async () => {
    const s = state();
    const equipCat = vi.fn(() => true);
    const progression = { state: s, isUnlocked: (kind, id) => s.unlocked[kind].includes(id), equipCat, catScars: () => [] };
    const onChange = vi.fn();
    const dr = createDressingRoom({ progression, thumbs: {}, onChange, snapCustom: () => ({}) });
    const click = (dataset) => dr.handleClick({ target: { closest: () => ({ dataset }) } });
    click({ drChoose: '' });
    expect(dr.html()).toContain('data-dr-choose-done'); // a way out even before the chunk
    await vi.waitFor(() => expect(dr.html()).toContain('cs-row'));
    click({ drCat: 'tabby' });
    expect(equipCat).toHaveBeenCalledWith('tabby');
    expect(dr.ui.choosing).toBeUndefined();
    click({ drChoose: '' });
    expect(dr.back()).toBe(true);
    expect(dr.ui.choosing).toBeUndefined();
  });
});
