// The trimmed home screen (owner, 2026-12-08, "Launch A" kept): home holds the cat, the place and Explore. Under Today's place sits
// the one story line (a tap opens the story card); Explore names the place; the map marks places with a story under way (📖) and its
// card carries the same line; the extras that had crept onto home are gone. Pure renderers; the page itself is in tools/verify/home-trim.html.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { CATALOG } from '../src/progression.js';
import { buildDressingModel, renderDressingRoomHtml, renderPlacesSheetHtml } from '../src/ui/dressingroom.js';
import { renderStartButtonHtml } from '../src/ui/colonypanel.js';
import { storyLine } from '../src/ui/storyline.js';
import { placeName } from '../src/edition.js';
import { setTele } from '../src/teleflag.js';

// (the Reef is reached through a teleport gate: its switch is on in a browser, off in node)
beforeAll(() => setTele(true));
afterAll(() => setTele(null));

const BASE = {
  points: 12, edition: 'canon', walks: { neighborhood: 3, park: 0, seaside: 0, den: 0, docks: 0 },
  unlocked: { cats: ['tabby', 'siamese'], accessories: ['bell'], areas: ['neighborhood', 'reef', 'park'] },
  equipped: { cat: 'tabby', collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null },
  area: 'reef',
};
const partway = { ...BASE, reef: { step: 1 } };
const fresh = { ...BASE, area: 'reef', reef: { step: 0 } };
const home = (state, ui = {}) => renderDressingRoomHtml({ model: buildDressingModel(state, CATALOG), ui });

describe('home: the story line under Today\'s place', () => {
  it('shows the chosen place\'s line as a button that opens its story card, after the picture card', () => {
    const h = home(partway);
    const today = h.slice(h.indexOf('class="dr-today"'), h.indexOf('<footer class="dr-dock"'));
    expect(today).toMatch(/<button type="button" class="dr-story" data-dr-story="reef" aria-label="Story so far: Marlo and the Reef">/);
    expect(today).toContain('📖');
    expect(today).toContain('Marlo and the Reef · part 2 of 7');
    expect(today).not.toContain('Last time: '); // nothing is done yet at part 2
    expect(today).toContain('Next: ');
    expect(today.indexOf('dr-today-card')).toBeLessThan(today.indexOf('data-dr-story'));
  });
  it('a story not started shows its hook alone', () => {
    const h = home(fresh);
    expect(h).toContain('data-dr-story="reef"');
    expect(h).toContain('Marlo needs a new shell');
    expect(h).not.toContain('part 1 of');
  });
  it('a place with nothing to say has no line', () => {
    expect(home({ ...BASE, area: 'neighborhood' })).toContain('data-dr-story="neighborhood"'); // (the Odd Sock Mystery's hook)
    expect(home({ ...BASE, area: 'park' })).toContain('data-dr-story="park"');
  });
  it('is not on the wardrobe view or in the builder', () => {
    expect(home(partway, { wardrobe: true })).not.toContain('data-dr-story');
  });
});

describe('home: Explore names the place, and changing place changes the picture, the line and the button together', () => {
  const startFor = (state) => {
    const m = buildDressingModel(state, CATALOG);
    return { m, button: renderStartButtonHtml(null, { place: m.currentPlace.name }) };
  };
  it('says "Explore <place> 🐾"; as a cat that is only a look says so after the place; in a room it stays "together"', () => {
    const { button } = startFor(partway);
    expect(button).toContain(`Explore ${placeName('reef', 'canon', CATALOG).replace(/^The /, 'the ')} `);
    expect(renderStartButtonHtml(null, { place: 'The Reef', as: 'Tabby' })).toContain('Explore the Reef as Tabby');
    expect(renderStartButtonHtml(null)).toMatch(/>Explore <span/);
    expect(renderStartButtonHtml({ starting: false, roster: [] }, { place: 'The Reef' })).toContain('Explore together');
    expect(renderStartButtonHtml(null, { place: '<b>x</b>' })).not.toContain('<b>x');
  });
  it('the picture, the story line and the button follow the one place the save says', () => {
    const a = startFor(partway);
    const b = startFor({ ...partway, area: 'neighborhood' });
    expect(a.m.currentPlace.id).toBe('reef');
    expect(b.m.currentPlace.id).toBe('neighborhood');
    expect(a.m.currentPlace.story.lines).toEqual(storyLine('reef', partway).lines);
    expect(b.m.currentPlace.story.lines).toEqual(storyLine('neighborhood', partway).lines);
    expect(a.button).not.toBe(b.button);
    const ha = renderDressingRoomHtml({ model: a.m });
    const hb = renderDressingRoomHtml({ model: b.m });
    expect(ha).toContain('places/reef.jpg');
    expect(hb).toContain('places/neighborhood.jpg');
    expect(ha).toContain('data-dr-story="reef"');
    expect(hb).toContain('data-dr-story="neighborhood"');
    expect(hb).not.toContain('Marlo');
  });
});

describe('home: what was taken off', () => {
  const h = home(partway);
  it('has no Pick a cat button, no spin hint, no Remove my other cats and no rank line', () => {
    for (const gone of ['data-dr-choose', 'Pick a cat', 'drag to spin', 'dr-spin-hint', 'data-dr-remove-cats', 'Remove my other cats', 'dr-hero-rank']) expect(h).not.toContain(gone);
  });
  it('keeps the cat stage, the strip, Dress up and Wearing, Today\'s place and its Change place door, and the dock', () => {
    for (const kept of ['id="dr-stage"', 'class="dr-strip"', 'data-dr-wardrobe', 'class="dr-wearing"', 'Today’s place', 'data-dr-sheet="places"', 'Change place', '<footer class="dr-dock"']) expect(h).toContain(kept);
  });
  it('the home source has no next-thing row, no visit pill, no rank pill and no Play together button', () => {
    const src = readSource('src/ui/homebase.js');
    expect(src).not.toMatch(/nextThingHtml|nextLineHtml|btn-play-together|hb-rank/);
    expect(src).not.toMatch(/\+ visitBadgeHtml\(|\$\{visitBadgeHtml/);
    expect(src).toMatch(/btn-my-den/); // My den stays
  });
});

describe('the map: a 📖 on a place with a story under way, and the same line on its card', () => {
  // (the Reef is a far place reached by a gate: it is not on this map; the Farm's jobs and the Odd Sock Mystery are)
  const farm = { ...BASE, area: 'neighborhood', unlocked: { ...BASE.unlocked, areas: ['neighborhood', 'farm', 'park'] }, journal: { jobchicks: 1 } };
  it('marks the Farm with a job done, and not a Farm with none or all done', () => {
    const on = renderPlacesSheetHtml(buildDressingModel(farm, CATALOG));
    expect((on.match(/class="tm-story"/g) ?? []).length).toBe(1);
    expect(on).toMatch(/data-dr-map-place="farm"[\s\S]*?class="tm-story"/);
    for (const j of [{}, { jobchicks: 1, jobcow: 1, jobgoat: 1, jobmice: 1 }]) expect(renderPlacesSheetHtml(buildDressingModel({ ...farm, journal: j }, CATALOG))).not.toContain('class="tm-story"');
  });
  it('a tapped place\'s card carries the story line, with its picture, its name and its Go here button', () => {
    const m = buildDressingModel(farm, CATALOG, { mapCard: 'farm' });
    const card = renderPlacesSheetHtml(m);
    expect(card).toContain('data-wm-card="farm"');
    expect(card).toContain('places/farm.jpg');
    expect(card).toContain('class="wm-card-storyline"');
    expect(card).toContain('1 of 4 jobs done.');
    expect(card).toContain('Go here');
    expect(card).toContain('data-dr-place="farm"');
    // the same words as home shows for that place
    expect(m.placeCard.storyLine.lines).toEqual(storyLine('farm', farm).lines);
    const atFarm = buildDressingModel({ ...farm, area: 'farm' }, CATALOG);
    expect(atFarm.currentPlace.story.lines).toEqual(m.placeCard.storyLine.lines);
  });
});
