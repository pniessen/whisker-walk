// The bigger shop's colours (src/shoptints.js, the lazy recolour src/cat/shoptint.js; ?tints=1, off). The store takes only
// shop pieces, a colour 1..8 and a pattern on a coat, cape or scarf; it is one device key, the cat's own (per player, a fresh
// cat clears it), never the save. Drawn: off, or with no kit, the cat is exactly as before; on, the chosen piece's main
// colour turns and nothing else on the cat does; a pattern adds a second lightness; Hagrid's shop hat turns too.
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { isPieceOf } from '../src/foundwear/display.js';
import { installShopKit } from '../src/cat/shopkit.js';
import { TINT_COLOURS } from '../src/cat/shoptint.js';
import { registerShopKit, SHOP_WEAR } from '../src/shophook.js';
import { RESET_KEYS, KEPT_KEYS } from '../src/savekeys.js';
import { memoryStorage } from '../src/safestorage.js';
import { TINTS_KEY, TINTS_DEFAULT_ON, TINT_COUNT, sanitizeTints, readTints, setTint, tintOf, tintsOn, setTintsForced, takesPattern, useTintStore, tintWorn } from '../src/shoptints.js';
import { fingerprintCat } from './helpers/catfingerprint.js';
import { SAVE_KEYS } from '../src/savekeys.js';

const BARE = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
/** Every vertex colour on the cat, split into the piece's and the rest's. */
function colours(cat, id) {
  const mine = [], rest = [];
  cat.traverse((o) => {
    if (!o.isMesh) return;
    const a = o.geometry?.attributes?.color, out = isPieceOf(o, id) ? mine : rest;
    if (a) for (let i = 0; i < a.count; i++) out.push(`${a.getX(i).toFixed(3)},${a.getY(i).toFixed(3)},${a.getZ(i).toFixed(3)}`);
    else for (const m of [o.material].flat()) if (m?.color) out.push(`m${m.color.getHexString()}`);
  });
  return { mine, rest };
}
const hueOf = (hex) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).h;
let store;
beforeEach(() => { store = memoryStorage(); useTintStore(store); });
afterAll(() => { useTintStore(null); setTintsForced(null); registerShopKit(null); });

describe('the colours: the switch and the store', () => {
  it('is on unless ?tints=0, and the address is honoured', () => {
    expect(TINTS_DEFAULT_ON).toBe(true);
    setTintsForced(null);
    expect(tintsOn()).toBe(true);
    const was = globalThis.location;
    try {
      globalThis.location = { search: '?tints=0' };
      expect(tintsOn()).toBe(false);
    } finally { globalThis.location = was; }
    setTintsForced(true); expect(tintsOn()).toBe(true);
    setTintsForced(false); expect(tintsOn()).toBe(false);
    setTintsForced(null);
  });
  it('is the cat\'s own device key: per player, cleared by a fresh cat, never the save', () => {
    expect(RESET_KEYS).toContain(TINTS_KEY);
    expect(KEPT_KEYS).not.toContain(TINTS_KEY);
    expect(SAVE_KEYS).not.toContain(TINTS_KEY);
  });
  it('a pattern only on a coat, cape or scarf', () => {
    expect(takesPattern('harbourcoat')).toBe(true);
    expect(takesPattern('harbourscarf')).toBe(true);
    expect(takesPattern('harbourcap')).toBe(false);
    expect(takesPattern('harbourboots')).toBe(false);
    expect(takesPattern('sweater')).toBe(false); // not a shop piece
  });
  it('sanitizes: only shop pieces, a whole colour 1..8, a pattern 0..2 where one fits', () => {
    expect(sanitizeTints(null)).toEqual({});
    expect(sanitizeTints({ t: [1, 2] })).toEqual({});
    expect(sanitizeTints({ t: {
      harbourcoat: [3, 2], harbourcap: [4, 1], sweater: [2, 0], __proto__x: [1, 0], cometcape: [0, 1], peakpack: [9, 0],
      gardenpetal: [2.5, 0], bakerapron: ['2', 0], castlecloak: [5, 7], tunebow: [1],
    } })).toEqual({ harbourcoat: [3, 2], harbourcap: [4, 0], castlecloak: [5, 0], tunebow: [1, 0] });
    expect(TINT_COLOURS).toHaveLength(TINT_COUNT);
  });
  it('a choice is kept, read back, and put back as it came with colour 0', () => {
    expect(tintOf('harbourcoat')).toEqual([0, 0]);
    setTint('harbourcoat', 6, 1);
    expect(JSON.parse(store.getItem(TINTS_KEY))).toEqual({ v: 1, t: { harbourcoat: [6, 1] } });
    useTintStore(store); // a new visit reads it from the store
    expect(tintOf('harbourcoat')).toEqual([6, 1]);
    setTint('harbourcoat', 0);
    expect(readTints()).toEqual({});
  });
  it('a broken store reads as nothing chosen and throws nothing', () => {
    store.setItem(TINTS_KEY, '{not json');
    useTintStore(store);
    expect(readTints()).toEqual({});
    expect(Object.keys(SHOP_WEAR).every((id) => tintOf(id)[0] === 0)).toBe(true);
  });
});

describe('the colours: on a cat', () => {
  beforeAll(() => installShopKit());
  beforeEach(() => setTintsForced(true));
  afterAll(() => setTintsForced(null));

  it('switched off, the cat is drawn exactly as before', () => {
    setTint('harbourcoat', 6, 1);
    setTintsForced(false);
    const a = fingerprintCat(buildCat('tabby', { ...BARE, body: 'harbourcoat' }));
    useTintStore(memoryStorage());
    expect(fingerprintCat(buildCat('tabby', { ...BARE, body: 'harbourcoat' }))).toEqual(a);
  });
  it('with no kit loaded, nothing is recoloured and nothing throws', () => {
    setTint('harbourcap', 2);
    registerShopKit(null);
    const cat = buildCat('tabby', { ...BARE, head: 'harbourcap' });
    expect(cat).toBeTruthy();
    installShopKit();
  });
  it('nothing chosen: the same cat as with the switch off', () => {
    const on = fingerprintCat(buildCat('tabby', { ...BARE, body: 'cometcape', head: 'peakbobble' }));
    setTintsForced(false);
    expect(fingerprintCat(buildCat('tabby', { ...BARE, body: 'cometcape', head: 'peakbobble' }))).toEqual(on);
  });
  it.each(Object.entries(SHOP_WEAR).map(([id, r]) => [id, r.slot]))('%s (%s) turns, and only it', (id, slot) => {
    const acc = { ...BARE, [slot]: id };
    const before = colours(buildCat('tabby', acc), id);
    expect(before.mine.length).toBeGreaterThan(0);
    setTint(id, 6); // blue
    const after = colours(buildCat('tabby', acc), id);
    expect(after.rest).toEqual(before.rest); // the fur, the face, the other pieces: untouched
    expect(after.mine.length).toBe(before.mine.length);
    expect(after.mine).not.toEqual(before.mine);
  });
  it('the main colour takes the chosen hue', () => {
    setTint('harbourcoat', 4); // green
    const cat = buildCat('tabby', { ...BARE, body: 'harbourcoat' });
    const want = hueOf(TINT_COLOURS[3]), c = new THREE.Color();
    let near = 0, all = 0;
    cat.traverse((o) => {
      const a = isPieceOf(o, 'harbourcoat') && o.geometry?.attributes?.color;
      if (a) for (let i = 0; i < a.count; i++, all++) { const h = c.fromBufferAttribute(a, i).getHSL({ h: 0, s: 0, l: 0 }); if (h.s > 0.2 && Math.abs(h.h - want) < 0.02) near++; }
    });
    expect(near / all).toBeGreaterThan(0.4);
  });
  it('a dark piece takes the chosen colour\'s lightness too, so the colour shows (a navy scarf turned purple reads purple)', () => {
    setTint('harbourscarf', 7); // purple, on a navy-and-white scarf
    const cat = buildCat('tabby', { ...BARE, neck: 'harbourscarf' });
    const want = new THREE.Color(TINT_COLOURS[6]).getHSL({ h: 0, s: 0, l: 0 }), c = new THREE.Color(), ls = [];
    cat.traverse((o) => {
      const a = isPieceOf(o, 'harbourscarf') && o.geometry?.attributes?.color;
      if (a) for (let i = 0; i < a.count; i++) { const h = c.fromBufferAttribute(a, i).getHSL({ h: 0, s: 0, l: 0 }); if (h.s > 0.2 && Math.abs(h.h - want.h) < 0.02) ls.push(h.l); }
    });
    expect(ls.length).toBeGreaterThan(0);
    const mean = ls.reduce((x, y) => x + y, 0) / ls.length;
    expect(Math.abs(mean - want.l)).toBeLessThan(0.1); // navy is about 0.28; the chosen purple about 0.57
  });
  it('a pattern differs from the plain colour, and stripes from two tones', () => {
    const look = (p) => { setTint('harbourscarf', 1, p); return colours(buildCat('tabby', { ...BARE, neck: 'harbourscarf' }), 'harbourscarf').mine; };
    const plain = look(0), stripes = look(1), two = look(2);
    expect(stripes).not.toEqual(plain);
    expect(two).not.toEqual(plain);
    expect(two).not.toEqual(stripes);
  });
  it('the pieces\' shared geometry is not changed under another cat', () => {
    const plain = colours(buildCat('tabby', { ...BARE, feet: 'harbourboots' }), 'harbourboots').mine;
    setTint('harbourboots', 7);
    buildCat('tabby', { ...BARE, feet: 'harbourboots' });
    setTint('harbourboots', 0);
    expect(colours(buildCat('tabby', { ...BARE, feet: 'harbourboots' }), 'harbourboots').mine).toEqual(plain);
  });
  it('Hagrid\'s shop hat turns too', () => {
    const before = colours(buildCat('hagrid', { ...BARE, head: 'harbourcap' }), 'harbourcap');
    setTint('harbourcap', 2);
    const after = colours(buildCat('hagrid', { ...BARE, head: 'harbourcap' }), 'harbourcap');
    expect(after.mine).not.toEqual(before.mine);
    expect(after.rest).toEqual(before.rest);
  });
  it('tintWorn leaves a cat without shop pieces alone', () => {
    setTint('harbourcoat', 3);
    const g = new THREE.Group();
    expect(tintWorn(g, { body: 'sweater' })).toBe(g);
    expect(tintWorn(g, null)).toBe(g);
  });
});
