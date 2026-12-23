// The bigger shop's forty things to wear (src/shophook.js rows, the lazy kit src/cat/shopkit.js): the gate every outfit
// passes (test/giftwearfit.test.js, test/foundwearfit.test.js), over SHOP_WEAR, so a new row joins every check here.
// Its id and name, the price ladder, its cost on every cat shape and a kitten (full and simple), nothing of it in the
// ground, Hagrid's four slots, no glow and none of the yarn ball's or the treasures' colours, redressCat. Then the switch:
// off, nothing is sold; a piece she owns is still drawn; with no kit loaded a shop id draws nothing and throws nothing.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { redressCat } from '../src/cat/redress.js';
import { bodyKind, isPack } from '../src/cat/wearkind.js';
import { HEN_SLOTS } from '../src/foundwear/rules.js';
import { isPieceOf } from '../src/foundwear/display.js';
import { CATALOG } from '../src/progression.js';
import { DEFAULT_LOOK } from '../src/customcats.js';
import { SHOP_WEAR, setNewshopForced, newshopOn, shopKit, NEWSHOP_DEFAULT_ON } from '../src/shophook.js';
import { installShopKit } from '../src/cat/shopkit.js';
import { PRESETS, meshCount, triangles, fingerprintCat } from './helpers/catfingerprint.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { readSource } from './helpers/readsrc.js';

const BARE = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
const SHAPES = [...PRESETS.map((b) => [b, {}]), ['digit', { kitten: true }],
  ['tabby', { look: { ...DEFAULT_LOOK, fur: 'short', size: 1 } }],
  ['tabby', { look: { ...DEFAULT_LOOK, fur: 'fluffy', size: 1.15 } }],
  ['tabby', { look: { ...DEFAULT_LOOK, fur: 'long', size: 0.85 } }]];
const IDS = Object.entries(SHOP_WEAR).map(([id, r]) => [id, r.slot]);
const pieces = (cat, id) => { const out = []; cat.traverse((o) => { if (isPieceOf(o, id)) out.push(o); }); return out; };
// The found outfits' caps (test/foundwearfit.test.js kindCap): a coat no more than the Striped Sweater, a cape no more than
// the Hero Cape on the same shape, a pack 1,200 (600 simple), anything else 900 (450 simple).
const tris = (breed, acc, opts) => triangles(buildCat(breed, { ...BARE, ...acc }, opts)) - triangles(buildCat(breed, BARE, opts));
const cap = (id, slot, simple, breed, opts) => {
  if (slot === 'body' && bodyKind(id) === 'shell') return tris('tabby', { body: 'sweater' }, { simple });
  if (slot === 'body' && bodyKind(id) === 'cape') return tris(breed, { body: 'cape' }, { ...opts, simple });
  if (slot === 'back' && isPack(id)) return simple ? 600 : 1200;
  return simple ? 450 : 900;
};

describe('the bigger shop: with no kit loaded', () => {
  it('a shop id draws nothing of its own and throws nothing (the kit is lazy; a collar is its plain band till then)', () => {
    expect(shopKit()).toBe(null);
    const n = meshCount(buildCat('tabby', BARE));
    for (const [id, slot] of IDS) {
      const cat = buildCat('tabby', { ...BARE, [slot]: id });
      expect(pieces(cat, id), id).toEqual([]);
      expect(meshCount(cat) - n, id).toBeLessThanOrEqual(slot === 'collar' ? 1 : 0);
    }
  });
});

describe('the bigger shop: the forty things to wear', () => {
  beforeAll(() => installShopKit());
  it('eight collections of five, every slot used, on the price ladder', () => {
    expect(IDS.length).toBe(40);
    const shops = new Map();
    for (const [id, r] of Object.entries(SHOP_WEAR)) shops.set(r.shop, [...(shops.get(r.shop) ?? []), r]);
    expect(shops.size).toBe(8);
    for (const list of shops.values()) {
      expect(list.map((r) => r.price).slice(0, 4)).toEqual([60, 120, 250, 500]);
      expect(list[4].price).toBeGreaterThanOrEqual(1000);
      expect(list[4].price).toBeLessThanOrEqual(2000);
    }
    expect(new Set(IDS.map(([, s]) => s))).toEqual(new Set(['collar', 'neck', 'head', 'face', 'body', 'back', 'feet']));
  });
  it.each(IDS)('%s (%s): an id the colony server takes, a short plain name clean in both word sets', (id) => {
    expect(id).toMatch(/^[a-z]{3,16}$/);
    const name = SHOP_WEAR[id].name;
    expect(name).not.toBe(id);
    expect(name.length).toBeLessThanOrEqual(18);
    expect(bannedIn(name)).toBe(null);
    expect(withOffWords(() => SHOP_WEAR[id].name)).toBe(name);
    expect(CATALOG.accessories[id]).toMatchObject({ slot: SHOP_WEAR[id].slot, price: SHOP_WEAR[id].price });
  });
  it.each(IDS)('%s (%s): on every shape and a kitten it builds, shows, and costs at most 4 meshes and its triangles', (id, slot) => {
    for (const [breed, opts] of SHAPES) for (const simple of [false, true]) {
      const bare = buildCat(breed, BARE, { ...opts, simple }), worn = buildCat(breed, { ...BARE, [slot]: id }, { ...opts, simple });
      expect(pieces(worn, id).length, `${breed} ${simple}`).toBeGreaterThan(0);
      expect(meshCount(worn) - meshCount(bare), `${breed} ${simple}`).toBeLessThanOrEqual(4);
      expect(triangles(worn) - triangles(bare), `${breed} ${JSON.stringify(opts)} ${simple}`).toBeLessThanOrEqual(cap(id, slot, simple, breed, opts));
    }
  });
  it.each(IDS)('%s (%s): standing, sitting and napping, nothing of it goes into the ground', (id, slot) => {
    for (const breed of PRESETS) for (const st of ['follow', 'perch', 'requestPet', 'nap']) {
      const cat = buildCat(breed, { ...BARE, [slot]: id }); animateCat(cat, st, 1.3, 0, false); cat.updateMatrixWorld(true);
      for (const m of pieces(cat, id)) expect(new THREE.Box3().setFromObject(m, true).min.y, `${breed} ${st}`).toBeGreaterThanOrEqual(-0.01);
    }
  });
  it.each(IDS)('%s (%s): Hagrid wears it only in his four slots, at most 4 meshes', (id, slot) => {
    const n = meshCount(buildCat('hagrid', BARE)), d = meshCount(buildCat('hagrid', { ...BARE, [slot]: id })) - n;
    if (HEN_SLOTS.includes(slot)) { expect(d).toBeGreaterThan(0); expect(d).toBeLessThanOrEqual(4); } else expect(d).toBe(0);
  });
  it.each(IDS)('%s (%s): no glow, never the yarn ball\'s blue or a treasure\'s pink', (id, slot) => {
    const cat = buildCat('tabby', { ...BARE, [slot]: id });
    for (const m of pieces(cat, id)) {
      for (const mat of [m.material].flat()) {
        expect(mat.emissive?.getHex() ?? 0).toBe(0);
        expect([0x5b7fc7, 0xf25c8a]).not.toContain(mat.color?.getHex());
      }
      const c = m.geometry.attributes.color;
      if (c) for (let i = 0; i < c.count; i++) expect([0x5b7fc7, 0xf25c8a]).not.toContain(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex());
    }
  });
  it.each(IDS)('%s (%s): redressCat gives the fresh build', (id, slot) => {
    for (const breed of ['tabby', 'digit', 'hagrid']) {
      const acc = { ...BARE, [slot]: id };
      expect(fingerprintCat(redressCat(buildCat(breed, BARE), breed, acc))).toEqual(fingerprintCat(buildCat(breed, acc)));
    }
  });
  it('the models are the same every time: no Math.random, no clock', () => {
    for (const f of ['shopkit', 'shophats', 'shopneck', 'shopwear']) {
      const src = readSource(`src/cat/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random|Date\.|performance\.now/);
    }
  });
});

describe('the bigger shop: the switch', () => {
  afterAll(() => setNewshopForced(null));
  it('is on by default, and off with ?newshop=0', () => {
    expect(NEWSHOP_DEFAULT_ON).toBe(true);
    setNewshopForced(null);
    expect(newshopOn()).toBe(true);
    const was = globalThis.location;
    try {
      globalThis.location = { search: '?newshop=0' };
      expect(newshopOn()).toBe(false);
    } finally { globalThis.location = was; }
  });
});
