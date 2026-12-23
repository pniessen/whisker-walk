// The Travelling Cart (src/cart.js, docs/superpowers/specs/2026-12-07-paw-sink-design.md, A): the cycle, the week, the rules of sale,
// and every piece built (wear on every shape within the cost gate; den pieces low, small and placeable at every spot).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { isPieceOf } from '../src/foundwear/display.js';
import { PRESETS, meshCount, triangles } from './helpers/catfingerprint.js';
import { CART_PIECES, CART_WEAR, CART_DEN, cartWeek, cartPieces, cartOpen, setCartForced, setCartWeekForced, CART_WEEKS } from '../src/cart.js';
import { CATALOG, createProgression, sanitizeSave } from '../src/progression.js';
import { DEN_ITEMS, DEN_SPOTS } from '../src/den.js';
import { shelfShows } from '../src/foundwear/holidaywear.js';
import { thumbnailIds } from '../src/thumbnails.js';
import { renderCartHtml } from '../src/ui/dencart.js';
import { renderDenShopHtml } from '../src/ui/denshop.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();
const { build } = await import('../src/world/den.js');
const BARE = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
afterEach(() => { setCartForced(null); setCartWeekForced(null); });

describe('the cycle', () => {
  it('is 32 pieces, 4 in each of 8 weeks (two to wear, two for the den), ids unique, prices 60 to 150', () => {
    expect(CART_PIECES).toHaveLength(32);
    expect(new Set(CART_PIECES.map((p) => p.id)).size).toBe(32);
    for (let w = 0; w < CART_WEEKS; w++) {
      const four = cartPieces(w);
      expect(four).toHaveLength(4);
      expect(four.filter((p) => p.kind === 'wear')).toHaveLength(2);
      expect(four.filter((p) => p.kind === 'den')).toHaveLength(2);
    }
    for (const p of CART_PIECES) { expect(p.id).toMatch(/^[a-z]{3,16}$/); expect(p.price).toBeGreaterThanOrEqual(60); expect(p.price).toBeLessThanOrEqual(150); }
  });
  it('the week comes from the local date alone: Monday to Sunday, the same for every hour, repeating every 8 weeks', () => {
    const mon = cartWeek(new Date(2026, 11, 7, 0, 0, 1));
    for (const [d, h] of [[7, 23], [8, 12], [13, 23]]) expect(cartWeek(new Date(2026, 11, d, h))).toBe(mon);
    expect(cartWeek(new Date(2026, 11, 14, 0, 1))).toBe((mon + 1) % 8);
    expect(cartWeek(new Date(2026, 11, 6, 23, 59))).toBe((mon + 7) % 8);
    expect(cartWeek(new Date(2026, 11, 7 + 56, 9))).toBe(mon);
    expect(cartWeek(new Date(NaN))).toBe(0);
  });
  it('?cartweek pins the week, and a piece is on sale only with the switch on, in its week', () => {
    setCartWeekForced(3);
    expect(cartWeek(new Date())).toBe(2);
    expect(cartOpen(2)).toBe(true); // on for everyone
    setCartForced(false);
    expect(cartOpen(2)).toBe(false);
    setCartForced(true);
    expect(cartOpen(2)).toBe(true); expect(cartOpen(3)).toBe(false); expect(cartOpen(undefined)).toBe(true);
  });
});

describe('selling', () => {
  const wear = CART_WEAR[0], den = CART_DEN[0];
  const rich = () => { const p = createProgression(memoryStorage()); p.state.points = 1000; return p; };
  it('switched off, nothing buys', () => {
    setCartForced(false);
    const p = rich();
    expect(p.canBuy('accessories', wear.id)).toBe(false);
    expect(p.buyDenItem(den.id)).toBe(false);
  });
  it('on, only this week\'s pieces buy; once owned they stay owned and wearable in any week', () => {
    const p = rich();
    setCartForced(true); setCartWeekForced(wear.week + 1);
    expect(p.buy('accessories', wear.id)).toBe(true);
    expect(p.buyDenItem(den.id)).toBe(true);
    expect(p.state.points).toBe(1000 - wear.price - den.price);
    const other = CART_WEAR.find((x) => x.week !== wear.week);
    expect(p.canBuy('accessories', other.id)).toBe(false);
    setCartWeekForced(wear.week === 0 ? 2 : 1);
    expect(p.isUnlocked('accessories', wear.id)).toBe(true);
    const back = sanitizeSave(JSON.parse(JSON.stringify(p.state)));
    expect(back.unlocked.accessories).toContain(wear.id);
    expect(back.den.owned).toContain(den.id);
  });
  it('shows in the dressing room only once owned, and is drawn (a picture made) once owned', () => {
    expect(shelfShows(CATALOG.accessories[wear.id], false)).toBe(false);
    expect(shelfShows(CATALOG.accessories[wear.id], true)).toBe(true);
    for (const w of CART_WEAR) expect(thumbnailIds(CATALOG)).not.toContain(w.id);
  });
  it('the Cart tab names this week\'s four and next week\'s, and the Shop tab never lists a cart piece', () => {
    setCartForced(true); setCartWeekForced(1);
    const html = renderCartHtml({ points: 500, den: { owned: [] }, unlocked: { accessories: [] } });
    for (const p of cartPieces(0)) expect(html).toContain(p.name);
    expect((html.match(/data-cart-buy=/g) ?? []).length).toBe(4);
    expect(html).toContain('Next week: ' + cartPieces(1).map((p) => p.name).join(', '));
    const shop = renderDenShopHtml({ points: 500, den: { owned: [], placed: {} } }, DEN_ITEMS, DEN_SPOTS, { tab: 'shop', cartHtml: html });
    for (const p of CART_DEN) expect(shop).not.toContain(p.name);
    expect(shop).toContain('data-den-tab="cart"');
    setCartForced(false);
    expect(renderCartHtml({ points: 5 })).toBe('');
  });
});

describe('the wear', () => {
  const pieces = (cat, id) => { const out = []; cat.traverse((o) => { if (isPieceOf(o, id)) out.push(o); }); return out; };
  it.each(CART_WEAR.map((p) => [p.id, p.slot]))('%s (%s): on every shape it builds, shows, costs at most 4 meshes and 900 triangles (450 simple), nothing glows', (id, slot) => {
    expect(CATALOG.accessories[id].slot).toBe(slot);
    for (const breed of PRESETS) for (const simple of [false, true]) {
      const bare = buildCat(breed, BARE, { simple }), worn = buildCat(breed, { ...BARE, [slot]: id }, { simple });
      expect(pieces(worn, id).length, `${breed} ${simple}`).toBeGreaterThan(0);
      expect(meshCount(worn) - meshCount(bare)).toBeLessThanOrEqual(4);
      expect(triangles(worn) - triangles(bare)).toBeLessThanOrEqual(simple ? 450 : 900);
    }
    for (const m of pieces(buildCat('tabby', { ...BARE, [slot]: id }), id)) expect(m.material.emissive?.getHex() ?? 0).toBe(0);
  });
});

describe('the den pieces', () => {
  const room = (placed) => build(new THREE.Scene(), { placed });
  it.each(CART_DEN.map((p) => p.id))('%s: in the catalog with its week, builds at every spot, stays under half a metre with a small collider', (id) => {
    expect(DEN_ITEMS[id].cart).toBeGreaterThanOrEqual(0);
    for (const spot of DEN_SPOTS) {
      const scene = new THREE.Scene();
      const data = build(scene, { placed: { [spot.id]: id } });
      expect(data.furniture.at(spot.id)).toBe(id);
      const c = data.colliders.find((k) => k.x === spot.x && k.z === spot.z && k.r < 0.7 && k.r > 0.25);
      expect(c, `${id} collider`).toBeTruthy();
    }
    const scene = new THREE.Scene();
    const spot = DEN_SPOTS[0];
    const data = build(scene, { placed: { [spot.id]: id } });
    const mesh = data.furniture.place(spot.id, null).removed;
    expect(new THREE.Box3().setFromObject(mesh).max.y).toBeLessThanOrEqual(0.5);
    expect(room({}).furniture.at(spot.id)).toBe(null);
  });
});
