// Den style packs, slice 1 and 2 (?denpacks=1): the catalogue, the save (no new key, a wider den record), buying, the paper and
// floor as two pseudo-spots, the switch off ("hides, never deletes"), the merge's refund and the palettes.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { DEN_ITEMS, DEN_SPOTS, canPlaceDen, denForSale } from '../src/den.js';
import { DENPACK_ITEMS, STYLE_WALL, STYLE_FLOOR } from '../src/denpacks.js';
import { sanitizeDen, DEN_OWNED_MAX, ALL_DEN_SPOT_IDS } from '../src/denrecord.js';
import { setDenPacksForced, denPacksOn, DENPACKS_DEFAULT_ON } from '../src/denpackflag.js';
import { shopFor } from '../src/ui/denroomshop.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { sanitizeSave, CATALOG } from '../src/progression.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { renderDenShopHtml } from '../src/ui/denshop.js';
import { PLAYROOM_SPOTS } from '../src/denrooms.js';
import { setUpstairsForced } from '../src/upstairsflag.js';
import { PAPERS, FLOORS, styleOf, SHIPPED_PAPER, SHIPPED_FLOOR } from '../src/world/denstyles.js';
import { cosyShell, repaperCosy } from '../src/world/dencosy.js';
import { isDrawn, PACK_DEN_BUILDERS } from '../src/world/denpackart.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
afterEach(() => { setDenPacksForced(null); setUpstairsForced(null); });
const IDS = Object.keys(DENPACK_ITEMS);
const SURFACES = IDS.filter((id) => DENPACK_ITEMS[id].surface);
const PIECES = IDS.filter((id) => !DENPACK_ITEMS[id].surface);

describe('the catalogue', () => {
  it('40 pieces and 8 style rows, every id new, 405 paws a style, all under the cat tree', () => {
    expect(PIECES).toHaveLength(40);
    expect(SURFACES).toHaveLength(8);
    for (const pack of ['cabin', 'sea', 'star', 'tea']) {
      const rows = IDS.filter((id) => DENPACK_ITEMS[id].pack === pack);
      expect(rows.reduce((n, id) => n + DENPACK_ITEMS[id].price, 0)).toBe(405);
    }
    for (const id of PIECES) expect(DENPACK_ITEMS[id].price).toBeLessThan(DEN_ITEMS.cattree.price);
  });
  it('is appended below the shipped rows: no shipped id moved or changed', () => {
    const keys = Object.keys(DEN_ITEMS);
    expect(keys.slice(0, 6)).toEqual(['rug', 'cattree', 'fishtank', 'bed', 'lamp', 'scratcher']);
    expect(keys.slice(-IDS.length)).toEqual(IDS);
    expect(DEN_ITEMS.cattree).toEqual({ name: 'Deluxe Cat Tree', price: 60 });
  });
  it('the switch is off by default and read at call time', () => {
    expect(DENPACKS_DEFAULT_ON).toBe(false);
    expect(denPacksOn()).toBe(false);
    setDenPacksForced(true);
    expect(denPacksOn()).toBe(true);
  });
});

describe('the save', () => {
  it('a paper stands only on style-wall, a floor only on style-floor, nothing else on those spots', () => {
    const owned = ['cabwall', 'cabfloor', 'cabstove', 'rug'];
    expect(canPlaceDen(STYLE_WALL, 'cabwall', owned)).toBe(true);
    expect(canPlaceDen(STYLE_FLOOR, 'cabfloor', owned)).toBe(true);
    expect(canPlaceDen(STYLE_FLOOR, 'cabwall', owned)).toBe(false);
    expect(canPlaceDen('center', 'cabwall', owned)).toBe(false);
    expect(canPlaceDen(STYLE_WALL, 'cabstove', owned)).toBe(false);
    expect(canPlaceDen(STYLE_WALL, 'rug', owned)).toBe(false);
    expect(canPlaceDen(STYLE_WALL, 'seawall', owned)).toBe(false); // not owned
    expect(canPlaceDen('center', 'cabstove', owned)).toBe(true);
  });
  it('the sanitizer keeps the two spots and a pack piece, with the switch off or on, and still drops a stranger', () => {
    const den = { owned: ['cabwall', 'cabstove', 'nothing'], placed: { [STYLE_WALL]: 'cabwall', center: 'cabstove', 'style-ceiling': 'cabwall', [STYLE_FLOOR]: 'cabwall' } };
    for (const on of [false, true]) {
      setDenPacksForced(on);
      expect(sanitizeDen(den)).toEqual({ owned: ['cabwall', 'cabstove'], placed: { [STYLE_WALL]: 'cabwall', center: 'cabstove' } });
    }
  });
  it('owned may hold 128, and no more', () => {
    expect(DEN_OWNED_MAX).toBe(128);
    expect(sanitizeDen({ owned: IDS, placed: {} }).owned).toHaveLength(48);
    expect(ALL_DEN_SPOT_IDS.has(STYLE_WALL) && ALL_DEN_SPOT_IDS.has(STYLE_FLOOR)).toBe(true);
    expect(DEN_SPOTS.some((s) => s.id.startsWith('style-'))).toBe(false); // no walking anchor
  });
  it('the merge refunds a pack row both devices bought since the base, once', () => {
    // At 0 paws on every side, the merged paws are the refund alone (catmerge.js's PAID list covers every den item).
    const side = (owned) => sanitizeSave({ den: { owned, placed: {} } });
    const refund = (had, l, c) => mergeSaves({ local: side(l), cloud: side(c), base: side(had) }).save.points;
    expect(refund([], ['cabwall', 'seashell'], ['cabwall'])).toBe(60);
    expect(refund(['cabwall'], ['cabwall'], ['cabwall'])).toBe(0);
  });
});

describe('the switch hides, it never deletes', () => {
  it('rows are for sale and shown only with it on; a bought piece stays in the save', () => {
    expect(denForSale('cabstove', [])).toBe(false);
    expect(Object.keys(shopFor('den', []).items).some((id) => id in DENPACK_ITEMS)).toBe(false);
    setDenPacksForced(true);
    expect(denForSale('cabstove', [])).toBe(true);
    expect(Object.keys(shopFor('den', []).items)).toEqual(expect.arrayContaining(IDS));
  });
  it('the shop shows Use it on an owned paper, Put away once it is on, and keeps the paper off the shelf', () => {
    setDenPacksForced(true);
    const { items, spots } = shopFor('den', []);
    const state = (placed) => ({ points: 500, den: { owned: ['cabwall'], placed } });
    const off = renderDenShopHtml(state({}), items, spots, { tab: 'shop' });
    expect(off).toContain('data-den-style-on="cabwall"');
    const on = renderDenShopHtml(state({ [STYLE_WALL]: 'cabwall' }), items, spots, { tab: 'shop' });
    expect(on).toContain('data-den-style-off="cabwall"');
    expect(renderDenShopHtml(state({}), items, spots, { tab: 'things' })).not.toContain('data-den-hand-item="cabwall"');
  });
});

describe('the palettes', () => {
  it('every paper and floor row has one; none is the shipped look; an unknown or switched-off record is the shipped look', () => {
    for (const id of SURFACES) expect(DENPACK_ITEMS[id].surface === 'wall' ? PAPERS[id] : FLOORS[id], id).toBeTruthy();
    expect(styleOf({}).paper).toBe(SHIPPED_PAPER);
    expect(styleOf({ [STYLE_WALL]: 'cabfloor', [STYLE_FLOOR]: 'rug' })).toEqual({ paper: SHIPPED_PAPER, floor: SHIPPED_FLOOR });
    expect(styleOf({ [STYLE_WALL]: 'starwall', [STYLE_FLOOR]: 'starfloor' }).floor).toBe(FLOORS.starfloor);
  });
  it('repapering swaps colours in the same meshes and putting a style away is exact', () => {
    const group = cosyShell();
    const mesh = group.children.find((m) => m.name === 'denWallpaper');
    const shipped = Array.from(mesh.geometry.attributes.color.array);
    expect(repaperCosy(group, PAPERS.starwall)).toBe(true);
    const after = group.children.find((m) => m.name === 'denWallpaper');
    expect(after).toBe(mesh);
    expect(Array.from(after.geometry.attributes.color.array)).not.toEqual(shipped);
    const rug = group.children.find((m) => m.name === 'denRagRug');
    const rugShipped = Array.from(rug.geometry.attributes.color.array);
    const rugTris = rug.geometry.index.count;
    expect(repaperCosy(group, PAPERS.starwall, FLOORS.starfloor)).toBe(true);
    expect(rug.geometry.index.count).toBe(rugTris); // the same triangles, other colours
    expect(Array.from(rug.geometry.attributes.color.array)).not.toEqual(rugShipped);
    expect(repaperCosy(group, SHIPPED_PAPER, SHIPPED_FLOOR)).toBe(true);
    expect(Array.from(mesh.geometry.attributes.color.array)).toEqual(shipped); // putting it away is exact
    expect(Array.from(rug.geometry.attributes.color.array)).toEqual(rugShipped);
    expect(group.children.every((m) => m instanceof THREE.Mesh)).toBe(true);
  });
});

describe('the shop offers only pieces that are drawn', () => {
  const sold = (html) => [...html.matchAll(/data-den-item="([^"]+)"/g)].map((m) => m[1]);
  const shopHtml = (area, den, points = 10000) => {
    const { items, spots } = shopFor(area, den.owned);
    return renderDenShopHtml({ points, den }, items, spots, { tab: 'shop' });
  };
  // every mesh and colour in a room: two rooms that draw the same thing give the same string
  const picture = (build, placed) => {
    const scene = new THREE.Scene();
    build(scene, { placed });
    const out = [];
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const colours = o.geometry.attributes.color;
      out.push(`${o.geometry.attributes.position.count}:${o.material.color?.getHex()}:${colours ? colours.array.join() : ''}`);
    });
    return out.join('|');
  };

  it('every piece the shop offers draws something', async () => {
    setDenPacksForced(true);
    setUpstairsForced(true); // so the Playroom's own shop is covered too
    const { build } = await import('../src/world/den.js');
    const upstairs = await import('../src/world/playroom.js');
    for (const [area, rooms, owned, buildRoom] of [['den', DEN_SPOTS, [], build], ['playroom', PLAYROOM_SPOTS, ['room1'], upstairs.build]]) {
      const bare = picture(buildRoom, {});
      const offered = sold(shopHtml(area, { owned, placed: {} })).filter((id) => !DEN_ITEMS[id].room && !owned.includes(id));
      expect(offered.length, area).toBeGreaterThan(0);
      expect(shopFor(area, owned).spots.map((s) => s.id), area).toEqual(rooms.map((s) => s.id)); // the room's own shop
      for (const id of offered) {
        const spot = DEN_ITEMS[id].surface === 'wall' ? STYLE_WALL : DEN_ITEMS[id].surface === 'floor' ? STYLE_FLOOR : rooms[0].id;
        expect(picture(buildRoom, { [spot]: id }), id).not.toBe(bare);
      }
    }
  });
  it('an unbuilt piece is never offered: no Buy, no price, not even as Yours', () => {
    setDenPacksForced(true);
    const unbuilt = IDS.filter((id) => !isDrawn(id, DENPACK_ITEMS[id]));
    expect(unbuilt).toEqual(PIECES.filter((id) => !(id in PACK_DEN_BUILDERS))); // every paper and floor has its palette
    for (const [owned, points] of [[[], 0], [[], 10000], [unbuilt, 10000]]) {
      const offered = sold(shopHtml('den', { owned, placed: {} }, points));
      expect(offered.filter((id) => unbuilt.includes(id))).toEqual([]);
      expect(offered).toEqual(expect.arrayContaining(SURFACES));
    }
  });
  it('a pack with nothing drawn shows nothing, and a drawn piece appears by itself', () => {
    const rows = { cablogs: DENPACK_ITEMS.cablogs, nowall: { ...DENPACK_ITEMS.cabwall }, rug: DEN_ITEMS.rug };
    expect(sold(renderDenShopHtml({ points: 999, den: { owned: [], placed: {} } }, rows, DEN_SPOTS, { tab: 'shop' }))).toEqual(['rug']);
    expect(isDrawn('rug', DEN_ITEMS.rug)).toBe(true);
    expect(isDrawn('cabwall', DENPACK_ITEMS.cabwall)).toBe(true);
  });
  it('an owned piece with no art stays owned: kept by the sanitizer and on My things', () => {
    setDenPacksForced(true);
    const den = sanitizeDen({ owned: ['cabstove'], placed: {} });
    expect(den.owned).toEqual(['cabstove']);
    const { items, spots } = shopFor('den', den.owned);
    expect(renderDenShopHtml({ points: 0, den }, items, spots, { tab: 'things' })).toContain('data-den-hand-item="cabstove"');
  });
});
