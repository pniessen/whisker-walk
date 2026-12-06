import { describe, it, expect, afterEach } from 'vitest';
import { placeTeaser, STORY_CARDS } from '../src/placestory/cards.js';
import { withTeaser, teaserHtml, preloadTeasers, resetTeasers } from '../src/ui/placeteaser.js';
import { renderPlaceCardHtml, placeCardFor } from '../src/ui/placecard.js';
import { CATALOG } from '../src/progression.js';
import { worldMapModel } from '../src/worldmap.js';
import * as storyCards from '../src/placestory/cards.js';

afterEach(() => resetTeasers());

describe('the world map card story teaser', () => {
  it('a place with a story: its title and opening line, nothing of what is still to come', () => {
    const t = placeTeaser('neighborhood', { placeStories: {} });
    expect(t).toEqual({ title: STORY_CARDS.neighborhood.title, line: STORY_CARDS.neighborhood.preview, finished: false });
  });

  it('a story already under way still shows only its opening line, never the story so far', () => {
    const t = placeTeaser('neighborhood', { placeStories: { neighborhood: { step: 3, flags: 63 } } });
    expect(t.line).toBe(STORY_CARDS.neighborhood.preview);
  });

  it('a finished story: its title, marked done, and no line', () => {
    expect(placeTeaser('fair', { placeStories: { fair: { done: true } } })).toMatchObject({ title: STORY_CARDS.fair.title, line: null, finished: true });
  });

  it('no story there: no teaser', () => {
    expect(placeTeaser('seaside', {})).toBeNull();
    expect(placeTeaser('nowhere', null)).toBeNull();
  });

  it('a story whose card is not up yet (its lines give nothing) gives no teaser', () => {
    const cards = { woods: { title: 'T', preview: 'P', lines: () => null } };
    expect(placeTeaser('woods', {}, cards)).toBeNull();
  });

  it('withTeaser adds it once the words are here, and leaves the card alone before', async () => {
    const card = { id: 'fair', name: 'The Fairground', line: 'x', locked: false, action: null, label: null };
    resetTeasers();
    let resolve;
    const pending = new Promise((r) => { resolve = r; });
    preloadTeasers(() => pending);
    expect(withTeaser(card, {})).toBe(card);
    resolve({ placeTeaser });
    await pending; await Promise.resolve();
    expect(withTeaser(card, {}).story).toMatchObject({ title: STORY_CARDS.fair.title });
  });

  it('the card shows it, escaped, under the line', () => {
    const html = renderPlaceCardHtml({ id: 'fair', name: 'F', line: 'L', locked: true, action: null, label: null, story: { title: 'A <b>', line: 'B & C', finished: false } }, { picture: '' });
    expect(html).toContain('<p class="wm-card-line">L</p><div class="wm-card-story"><b>📖 A &lt;b&gt;</b><span>B &amp; C</span></div>');
    expect(teaserHtml(null)).toBe('');
    expect(teaserHtml({ title: 'Done', line: null, finished: true })).toBe('<div class="wm-card-story"><b>✓ Done</b></div>');
  });

  it('on the real world map, the Neighbourhood and the Docks cards carry their teaser, plain and finished', async () => {
    await preloadTeasers(() => Promise.resolve(storyCards));
    for (const placeStories of [{}, { neighborhood: { done: true }, docks: { done: true } }]) {
      const state = { placeStories };
      const map = worldMapModel(state, CATALOG);
      for (const id of ['neighborhood', 'docks']) {
        const card = withTeaser(placeCardFor(map, id, 0), state);
        expect(card?.story?.title, id).toBe(STORY_CARDS[id].title);
        expect(card.story.finished).toBe(!!placeStories[id]);
      }
    }
  });
});
