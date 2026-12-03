// Christmas and Hanukkah side by side (lights-judaica): Winter Lights string palettes (warm and blue-white), menorahs in the Hanukkah
// window only (the candles by nightOf), dreidels and gelt over the whole Winter Lights window, and the decor chunk still lazy.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();

const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));
const { dress, setLit, partsFor, dressesIn } = decor;
const spots = await import('../src/world/holidayspots.js');
const { WINTER_STRINGS, HOLIDAY_EXTRAS, paletteOf, PALETTES } = spots;
const { nightOf } = await import('../src/holidays.js');
const { COTTAGE } = await import('../src/world/lighthouseplan.js');
const { DECKS } = await import('../src/world/treehouseplan.js');

const at = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
const dressAt = (id, now, pick = 'auto') => dress(id, new THREE.Scene(), {}, { pick, now, reducedMotion: true });
const MENORAH_AREAS = Object.keys(HOLIDAY_EXTRAS).filter((id) => HOLIDAY_EXTRAS[id].menorahs?.length);
const DREIDEL_AREAS = Object.keys(HOLIDAY_EXTRAS).filter((id) => HOLIDAY_EXTRAS[id].dreidels?.length);
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)];
const near = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-4);

describe('Winter Lights string palettes', () => {
  it('every area with two or more strings has a warm string and a blue-white one', () => {
    let checked = 0;
    for (const [id, list] of Object.entries(WINTER_STRINGS)) {
      for (const s of list) if (s.palette !== undefined) expect(PALETTES, `${id} palette`).toContain(s.palette);
      if (list.length < 2) continue;
      checked++;
      const have = new Set(list.map((s, i) => paletteOf(s, i)));
      expect([...have].sort(), id).toEqual(['bluewhite', 'warm']);
    }
    expect(checked).toBeGreaterThan(2);
  });
  it('a string with a palette keeps it; one without alternates by place in the list', () => {
    expect(paletteOf({ palette: 'bluewhite' }, 0)).toBe('bluewhite');
    expect(paletteOf({}, 0)).toBe('warm');
    expect(paletteOf({}, 1)).toBe('bluewhite');
    expect(paletteOf({}, 2)).toBe('warm');
  });
  it('drawn: the Neighborhood shows warm bulbs and blue-white bulbs in Automatic, and dark bulbs stay dark grey in both', () => {
    const r = dressAt('neighborhood', at(12, 28));
    const glow = r.meshes.find((m) => m.name === 'holidayGlow');
    const bulbs = glow.userData.bulbs.filter((b) => b.g !== 't');
    const warm = [0xff5a4a, 0xffc84a, 0x7be07b].map(rgb);
    const blue = [0x6aa8ff, 0xc3ccd9, 0x4f86e0].map(rgb);
    expect(bulbs.some((b) => warm.some((c) => near(c, b.lit)))).toBe(true);
    expect(bulbs.some((b) => blue.some((c) => near(c, b.lit)))).toBe(true);
    setLit(r, 0);
    const dark = rgb(0x3b4352);
    const a = glow.geometry.attributes.color;
    for (const b of bulbs) expect(near([a.getX(b.start), a.getY(b.start), a.getZ(b.start)], dark)).toBe(true);
    setLit(r, 3);
    for (const b of bulbs) expect(near([a.getX(b.start), a.getY(b.start), a.getZ(b.start)], b.lit)).toBe(true);
  });
  it('a chosen Christmas keeps every string warm; the glow stays one mesh and the draw count is unchanged', () => {
    const r = dressAt('neighborhood', at(12, 20), 'christmas');
    const bulbs = r.meshes.find((m) => m.name === 'holidayGlow').userData.bulbs.filter((b) => b.g !== 't');
    const blue = [0x6aa8ff, 0xc3ccd9, 0x4f86e0].map(rgb);
    expect(bulbs.some((b) => blue.some((c) => near(c, b.lit)))).toBe(false);
    expect(r.meshes.length).toBe(2);
  });
});

describe('menorahs: the Hanukkah window only, the candles by the night', () => {
  it('at least six places beyond the first four have one', () => {
    const first = ['neighborhood', 'park', 'farm', 'market', 'house', 'snowville'];
    expect(MENORAH_AREAS.filter((id) => !first.includes(id)).length).toBeGreaterThanOrEqual(6);
  });
  it('nights 1 to 8: every extra menorah has the shamash and n of the eight lit, matching nightOf', () => {
    for (let day = 4; day <= 12; day++) {
      const now = at(12, day);
      const n = nightOf(now);
      expect(n).toBe(Math.min(8, day - 3)); // the last day keeps eight
      for (const id of MENORAH_AREAS) {
        const items = dressAt(id, now).items.filter((i) => i.kind === 'menorah');
        expect(items.length, `${id} ${day}`).toBe(HOLIDAY_EXTRAS[id].menorahs.length);
        for (const m of items) expect(m).toMatchObject({ night: n, lit: n, lights: 9 });
      }
    }
  });
  it('none before the first night, after the eighth or outside the Winter window, and none in a chosen Christmas', () => {
    for (const id of MENORAH_AREAS) {
      for (const now of [at(12, 2), at(12, 20), at(12, 28), at(1, 3, 2027), at(7, 4)]) {
        const r = dressAt(id, now);
        expect((r?.items ?? []).filter((i) => i.kind === 'menorah'), `${id} ${now.toDateString()}`).toEqual([]);
      }
      expect((dressAt(id, at(12, 6), 'christmas')?.items ?? []).filter((i) => i.kind === 'menorah')).toEqual([]);
    }
  });
  it('the flames are glow geometry the lit/dark writes never touch', () => {
    const r = dressAt('lighthouse', at(12, 7));
    const glow = r.meshes.find((m) => m.name === 'holidayGlow');
    // (the lighthouse has strings now: their bulbs are ranges of the glow, and the flames are the vertices outside every range)
    const inRanges = (glow.userData.bulbs ?? []).reduce((n, r) => n + r.count, 0);
    expect(glow.geometry.attributes.position.count).toBeGreaterThan(inRanges);
  });
  it('the lighthouse menorah sits on the cottage window sill, the treehouse one on a table on the Bakery deck', () => {
    const m = HOLIDAY_EXTRAS.lighthouse.menorahs[0];
    expect(m).toMatchObject({ x: COTTAGE.x, z: COTTAGE.z });
    expect(m.lz).toBeCloseTo(COTTAGE.d / 2 + 0.1, 1); // on the sill, just proud of the south wall
    expect(m.ly).toBeCloseTo(6 + 1.1, 5); // the plateau's 6 plus the sill's top
    const t = HOLIDAY_EXTRAS.treehouse.tables[0];
    const deck = DECKS.find((d) => d.id === 'bakery');
    expect(t.y).toBe(deck.y);
    expect(Math.abs(t.x - deck.x)).toBeLessThan(deck.w / 2);
    expect(Math.abs(t.z - deck.z)).toBeLessThan(deck.d / 2);
  });
});

describe('dreidels and gelt: the whole Winter Lights window', () => {
  it('at least six places have a cluster', () => { expect(DREIDEL_AREAS.length).toBeGreaterThanOrEqual(6); });
  it('they show in Hanukkah, after it (Christmas alone), and in Winter Lights alone, with two dreidels and a stack of gelt each', () => {
    for (const id of DREIDEL_AREAS) {
      for (const now of [at(12, 6), at(12, 20), at(12, 28), at(1, 3, 2027)]) {
        const items = dressAt(id, now).items;
        expect(items.filter((i) => i.kind === 'dreidel').length, `${id} ${now.toDateString()}`).toBeGreaterThanOrEqual(2 * HOLIDAY_EXTRAS[id].dreidels.length);
        expect(items.filter((i) => i.kind === 'gelt').length).toBeGreaterThanOrEqual(HOLIDAY_EXTRAS[id].dreidels.length);
      }
    }
  });
  it('none outside the window, and none when Settings chooses Christmas alone', () => {
    for (const id of DREIDEL_AREAS) {
      expect(dressAt(id, at(7, 4))).toBe(null);
      expect((dressAt(id, at(12, 20), 'christmas')?.items ?? []).filter((i) => i.kind === 'dreidel')).toEqual([]);
    }
  });
  it('the raw Christmas, Hanukkah and Winter sets without the toys flag draw none (the six places\' own pieces are as before)', () => {
    for (const id of DREIDEL_AREAS) {
      for (const set of [{ christmas: true, hanukkah: false, night: 0 }, { christmas: false, hanukkah: true, night: 3 }, { christmas: false, hanukkah: false, night: 0 }]) {
        expect((partsFor(id, set)?.items ?? []).filter((i) => i.kind === 'dreidel' && id !== 'market')).toEqual([]);
      }
    }
  });
});

describe('draw counts, laziness, equal care', () => {
  it('a new place pays two draws at most (a solid mesh and a glow mesh), strings or not', () => {
    for (const id of Object.keys(HOLIDAY_EXTRAS)) {
      expect(dressesIn(id), id).toBe(true);
      expect(dressAt(id, at(12, 6)).meshes.length, id).toBeLessThanOrEqual(id === 'house' ? 4 : 2);
    }
  });
  it('the decor chunk imports no three and the walk only fetches it by dynamic import', () => {
    expect(readSource('src/world/holidaydecor.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/holidayspots.js')).not.toMatch(/\bimport\b/);
    const walk = readSource('src/game/walk.js');
    expect(walk).not.toMatch(/^import[^\n]*world\/holiday(decor|finds)\.js/m);
    expect(walk).toMatch(/import\('\.\.\/world\/holidayfinds\.js'\)/);
  });
  it('no Star of David, cross, figure or text: the new pieces are menorahs, dreidels, gelt and plain tables', () => {
    const kinds = new Set();
    for (const id of Object.keys(HOLIDAY_EXTRAS)) for (const i of dressAt(id, at(12, 6)).items) kinds.add(i.kind);
    expect([...kinds].filter((k) => !['menorah', 'dreidel', 'gelt', 'table', 'string', 'ring', 'wreath', 'tree', 'stocking', 'stall'].includes(k))).toEqual([]);
  });
});
