// The world map's place flags and picture card (wave 2, slice S3): what each flag's sign and label say, what the card shows,
// that a tap on a place has its card up at once while the cat walks, and that the card is a lazy chunk of its own.
import { describe, it, expect, vi } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { stopHtml, flagIcon, flagLabel } from '../src/worldwalk/views.js';
import { newsOf, dressStops, cardHtml } from '../src/worldwalk/card.js';
import * as cards from '../src/worldwalk/card.js';
import { createWalkMap } from '../src/worldwalk/index.js';
import { phrase } from '../src/clanphrases.js';
import { JOB_SET } from '../src/jobs/jobset.js';
import * as bj from '../scripts/buildjson.mjs';

const save = () => ({
  edition: 'canon', points: 500, area: 'park', walks: { neighborhood: 6, park: 3, docks: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park', 'docks'] }, equipped: { cat: 'tabby' },
  jobs: { done: {}, album: {} }, placeStories: {},
});
/** The Neighborhood with its story told and every one of its recipe jobs done. */
const finished = () => ({
  ...save(), placeStories: { neighborhood: { step: 5, done: 1 } },
  jobs: { done: Object.fromEntries(JOB_SET.filter((r) => r.place === 'neighborhood').map((r) => [r.id, 1])), album: {} },
});
const stopOf = (m, id) => m.stops.find((s) => s.id === id);

describe('the flags', () => {
  const m = walkMapModel(finished(), CATALOG);
  it('is a pennant in the place\'s colour, with a sign that does not lean on colour', () => {
    const park = stopOf(m, 'park');
    expect(stopHtml(park)).toContain(`style="--wwm-flag:${park.color}"`);
    expect(flagIcon(park)).toBe('🐾');
    expect(flagIcon(stopOf(m, 'lighthouse'))).toBe('🔒');
    expect(flagIcon({ ...stopOf(m, 'farm'), next: true })).toBe('✨'); // (the next one to open: not by colour alone)
    expect(flagIcon(stopOf(m, 'neighborhood'), 'done')).toBe('✓');
    expect(flagIcon(stopOf(m, 'docks'), 'new')).toBe('✨');
    expect(flagIcon(stopOf(m, 'docks'))).toBe('');
  });
  it('says the same aloud', () => {
    expect(flagLabel(stopOf(m, 'neighborhood'), 'done')).toBe(`${stopOf(m, 'neighborhood').name}. ${phrase('wwm.alldone')}`);
    expect(flagLabel(stopOf(m, 'docks'), 'new')).toContain(phrase('wwm.new'));
    expect(flagLabel(stopOf(m, 'lighthouse'))).toContain(phrase('wwm.locked'));
  });
  it('knows all done, something new, and nothing in particular', () => {
    const s = finished();
    expect(newsOf(s, stopOf(m, 'neighborhood'))).toBe('done');
    expect(newsOf(s, stopOf(m, 'docks'))).toBe('new'); // open, never walked
    expect(newsOf(s, stopOf(m, 'park'))).toBe('');
    expect(newsOf(s, stopOf(m, 'lighthouse'))).toBe(''); // shut
    expect(newsOf(s, { id: 'atlantis', open: true })).toBe('');
  });
  it('dresses the flags already drawn, in place and the same however often', () => {
    const pins = new Map(m.stops.map((s) => [s.id, { textContent: flagIcon(s) }]));
    const buttons = m.stops.map((s) => ({ id: s.id, attrs: /** @type {Record<string, string>} */ ({}), getAttribute: () => s.id, querySelector: () => pins.get(s.id), setAttribute(k, v) { this.attrs[k] = v; } }));
    const root = /** @type {any} */ ({ querySelectorAll: () => buttons });
    dressStops(root, m, finished());
    dressStops(root, m, finished());
    expect(pins.get('neighborhood')?.textContent).toBe('✓');
    expect(pins.get('docks')?.textContent).toBe('✨');
    expect(buttons.find((b) => b.id === 'neighborhood')?.attrs['aria-label']).toBe(flagLabel(stopOf(m, 'neighborhood'), 'done'));
  });
});

describe('the picture card', () => {
  it('has the picture on top, then the name, the line, the marks and the button', () => {
    const m = walkMapModel(save(), CATALOG);
    const html = cardHtml(m, save(), 'docks', (id) => `/places/thumb/${id}.webp`);
    const at = ['class="wwm-pic"', 'id="wwm-card-name"', 'wwm-card-line', 'wwm-new', 'wwm-marks', 'data-dr-place="docks"'].map((k) => html.indexOf(k));
    expect(at.every((i) => i > 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(html).toContain(phrase('wwm.new'));
  });
  it('says all done at a finished place, and not "something new"', () => {
    const html = cardHtml(walkMapModel(finished(), CATALOG), finished(), 'neighborhood');
    expect(html).toContain(phrase('wwm.alldone'));
    expect(html).not.toContain(phrase('wwm.new'));
  });
});

/** Just enough page for the controller without a picture (it is never attached, so no scene is made). */
function page() {
  const el = () => {
    const parts = new Map(), on = {};
    return {
      innerHTML: '', textContent: '', className: '', classList: { add() {}, toggle() {} }, setAttribute() {}, remove() {},
      querySelector(sel) { if (!parts.has(sel)) parts.set(sel, el()); return parts.get(sel); },
      querySelectorAll: () => [], addEventListener(type, fn) { on[type] = fn; }, removeEventListener() {},
      fire: (type, ev) => on[type]?.(ev),
    };
  };
  let root = null;
  return { doc: /** @type {any} */ ({ createElement: () => (root = el()), addEventListener() {}, removeEventListener() {} }), get root() { return root; } };
}
const press = (attr, value = '') => ({ target: { closest: () => ({ hasAttribute: (a) => a === attr, getAttribute: () => value }) } });
const settle = () => new Promise((r) => setTimeout(r, 0));
const walkOut = (map) => { for (let i = 0; i < 200 && map.walker.moving; i++) map.walker.tick(0.05); };

describe('a tap on a place', () => {
  const make = (o = {}) => {
    const p = page();
    const map = createWalkMap({ state: save(), catalog: CATALOG, doc: p.doc, features: { loaders: [] }, cards: async () => cards, ...o });
    return { map, root: p.root, slot: () => p.root.querySelector('.wwm-card-slot').innerHTML, status: () => p.root.querySelector('.wwm-status')?.textContent ?? '' };
  };
  it('has its card up at once, while the cat is still walking', async () => {
    const { map, root, slot } = make();
    root.fire('click', press('data-wwm-stop', 'neighborhood'));
    expect(map.walker.moving).toBe(true);
    expect(map.card).toBe('neighborhood');
    await settle();
    expect(slot()).toContain('data-wwm-card="neighborhood"');
    walkOut(map);
    expect(map.card).toBe('neighborhood');
  });
  it('a card closed on the way stays closed when she arrives', async () => {
    const { map, root, slot } = make();
    map.visit('neighborhood');
    root.fire('click', press('data-wwm-close'));
    walkOut(map);
    await settle();
    expect(map.walker.pos.node).toBe('neighborhood');
    expect(map.card).toBe(null);
    expect(slot()).toBe('');
  });
  it('if the card cannot be fetched, the list stands in', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { map } = make({ cards: () => Promise.reject(new Error('offline')) });
    map.visit('neighborhood');
    await settle();
    expect(map.listOpen).toBe(true);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('the card announcement', () => {
  const make = (o = {}) => {
    const p = page();
    const map = createWalkMap({ state: save(), catalog: CATALOG, doc: p.doc, features: { loaders: [] }, cards: async () => cards, ...o });
    return { map, root: p.root, status: () => p.root.querySelector('.wwm-status')?.textContent ?? '' };
  };
  it('announcing an open place says its name is open', () => {
    const { map, root, status } = make();
    const s = map.model.stops.find((x) => x.id === 'neighborhood');
    root.fire('click', press('data-wwm-stop', 'neighborhood'));
    expect(status()).toContain(s.name);
    expect(status()).toContain('open');
  });
  it('announcing a locked place says its name is locked', () => {
    const { map, root, status } = make();
    const s = map.model.stops.find((x) => x.id === 'lighthouse');
    root.fire('click', press('data-wwm-stop', 'lighthouse'));
    expect(status()).toContain(s.name);
    expect(status()).toContain('locked');
  });
  it('arrives at a place and announces it', async () => {
    const { map, root, status } = make();
    const s = map.model.stops.find((x) => x.id === 'neighborhood');
    map.visit('neighborhood');
    walkOut(map);
    await settle();
    expect(status()).toContain(s.name);
    expect(status()).toContain('open');
  });
  it('replaces the announcement on the next card', async () => {
    const { map, root, status } = make();
    const s1 = map.model.stops.find((x) => x.id === 'neighborhood');
    const s2 = map.model.stops.find((x) => x.id === 'docks');
    root.fire('click', press('data-wwm-stop', 'neighborhood'));
    expect(status()).toContain(s1.name);
    root.fire('click', press('data-wwm-stop', 'docks'));
    expect(status()).toContain(s2.name);
    expect(status()).not.toContain(s1.name);
  });
});

describe('the card\'s download', () => {
  it('is its own lazy chunk with its own ceiling', () => {
    expect(bj.MAPCARD_ENTRY_MODULES).toEqual({ mapcard: ['src/worldwalk/card.js'] });
    expect(bj.MAPCARD_GZIP_CEILING_KB).toBe(6);
    expect(readSource('scripts/buildjson.mjs')).toContain('lazyProblems(manifest, MAPCARD_ENTRY_MODULES)');
    expect(readSource('src/worldwalk/index.js')).not.toMatch(/^import .*'\.\/card\.js'/m);
  });
});

describe('the map card when its job rows do not load', () => {
  it('notes the failure once, still resolves, and has no rows (the empty state)', async () => {
    vi.resetModules();
    vi.doMock('../src/jobs/allrows.js', () => { throw new Error('rows chunk lost'); });
    try {
      const { diagnostics } = await import('../src/diagnostics.js'); // (the same instance the module below notes to, from this registry)
      const areaNotes = () => diagnostics.entries().filter((e) => e.kind === 'area').reduce((n, e) => n + e.count, 0);
      const before = areaNotes(); // (taken before the module loads: its failed import is noted as it comes)
      const fresh = await import('../src/worldwalk/card.js');
      const { JOB_SET: rows } = await import('../src/jobs/jobset.js');
      await expect(fresh.rowsReady).resolves.toBeUndefined();
      expect(areaNotes() - before).toBe(1);
      expect(rows).toHaveLength(0);
    } finally {
      vi.doUnmock('../src/jobs/allrows.js');
      vi.resetModules();
    }
  });
});

describe('the card\'s one button is easy to press', () => {
  /** A page with one card up; `pad`: the pad is the input; `at`: what has the focus ('back' is the sheet's Back button, outside the map). */
  function withCard({ pad = false, at = 'back', card = true } = {}) {
    const go = { click: vi.fn(), focus: vi.fn() }, back = {}, flag = {};
    const slot = { querySelector: () => (card ? go : null) };
    const doc = { body: { classList: { contains: (c) => pad && c === 'pad-focus' } }, activeElement: at === 'back' ? back : flag };
    const root = { ownerDocument: doc, contains: (el) => el === flag, querySelector: (sel) => (sel === '.wwm-card-slot' ? slot : card ? go : null) };
    return { go, doc, root: /** @type {any} */ (root) };
  }
  it('with a pad, a card reached by the stick takes the ring from the sheet\'s Back button', () => {
    const p = withCard({ pad: true });
    cards.focusCardIn(p.root);
    expect(p.go.focus).toHaveBeenCalledTimes(1);
  });
  it('without a pad, the focus on another part of the page is left alone', () => {
    const p = withCard();
    cards.focusCardIn(p.root);
    expect(p.go.focus).not.toHaveBeenCalled();
  });
  it('a pad\'s press on the place whose card is up presses the card\'s button; a mouse\'s does not', () => {
    const p = withCard({ pad: true, at: 'flag' }), m = withCard({ at: 'flag' }), shut = withCard({ pad: true, card: false });
    expect([cards.padGo(p.root), cards.padGo(m.root), cards.padGo(shut.root)]).toEqual([true, false, false]);
    expect(p.go.click).toHaveBeenCalledTimes(1);
    expect(m.go.click).not.toHaveBeenCalled();
  });
  it('E presses it, but not while typing, from a held key, with a modifier, or with no card up', () => {
    const p = withCard();
    const ev = (extra = {}) => /** @type {any} */ ({ key: 'e', preventDefault: vi.fn(), target: { closest: () => null }, ...extra });
    vi.stubGlobal('document', p.root);
    try {
      expect(cards.cardKey(ev())).toBe(true);
      expect(cards.cardKey(ev({ key: 'E' }))).toBe(true);
      for (const no of [{ key: 'q' }, { repeat: true }, { metaKey: true }, { ctrlKey: true }, { defaultPrevented: true }, { target: { closest: () => ({}) } }]) expect(cards.cardKey(ev(no))).toBe(false);
      expect(p.go.click).toHaveBeenCalledTimes(2);
      vi.stubGlobal('document', withCard({ card: false }).root);
      expect(cards.cardKey(ev())).toBe(false);
    } finally { vi.unstubAllGlobals(); }
  });
  it('says what to press', () => {
    expect(cardHtml(walkMapModel(save(), CATALOG), save(), 'docks')).toContain('<kbd aria-hidden="true">E</kbd>');
  });
  it('its dark words win over the home sheet\'s own button colour, and the picture cannot hold the map taller than the screen', () => {
    const css = readSource('src/worldwalk/card.css');
    expect(css).toMatch(/\.wwm \.wwm-go \{[^}]*color: #2a2118/); // ('.dr-where button' in style.css outranks a lone class)
    expect(css).toMatch(/\.wwm \.wwm-go \{ position: sticky/);
    expect(readSource('src/worldwalk/worldwalk.css')).toMatch(/\.wwm-canvas \{ position: absolute; inset: 0;/);
  });
});
