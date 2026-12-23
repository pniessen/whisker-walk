// The sprinkled holiday pieces (src/world/holidaybling.js, spots in holidayblingspots.js): new things in spots that were bare, in every
// place that dresses; which show in which window; no extra draw beyond the place's two meshes; the thirds; and each spot on the built
// place kept clear of what a child walks, jumps and looks for, with the place's triangle row.
import { eachRow } from './helpers/eachrow.js';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();

const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));
const { dress, setLit, partsFor } = decor;
const { BLING } = await import('../src/world/holidayblingspots.js');
const { BLING_KINDS, GLOW_ONLY } = await import('../src/world/holidaybling.js');
const { HOLIDAY_FIND_SPOTS } = await import('../src/world/holidayspots.js');
const { isWalkableAt } = await import('../src/player.js');
const { groundOf } = await import('../src/ground.js');
const { DEN_SPOTS, DEN_HOMES } = await import('../src/den.js');
for (const s of ['house', 'snowville', 'treehouse', 'jungle', 'moon', 'reef']) {
  const m = await import(`../src/world/${s}stages.js`);
  await Object.entries(m).find(([k]) => /^load\w*Stages$/.test(k))[1]();
}

const AREAS = ['neighborhood', 'park', 'farm', 'market', 'house', 'snowville', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'fair', 'roofs', 'lighthouse', 'greenhouse', 'moon', 'reef', 'crystal', 'treehouse', 'jungle', 'den'];
const at = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
const dressAt = (id, now, pick = 'auto', opts = {}) => dress(id, new THREE.Scene(), {}, { pick, now, reducedMotion: true, ...opts });
const windows = (list) => new Set(list.map((p) => BLING_KINDS[p.kind]));

describe('where they are', () => {
  it('every place that dresses has new pieces: at least nine each, more than three hundred in all, and a menorah in each', () => {
    expect(Object.keys(BLING).sort()).toEqual([...AREAS].sort());
    let all = 0;
    for (const id of AREAS) {
      expect(BLING[id].length, id).toBeGreaterThanOrEqual(9);
      all += BLING[id].length;
      expect(BLING[id].some((r) => r[0] === 'menorah'), id).toBe(true);
      for (const [kind, ...n] of BLING[id]) {
        expect(Object.hasOwn(BLING_KINDS, kind), `${id} ${kind}`).toBe(true);
        expect(n.every(Number.isFinite), `${id} ${kind}`).toBe(true);
      }
    }
    expect(all).toBeGreaterThan(300);
  });
  it('a good mix: Christmas, Hanukkah and both holidays\' kinds', () => {
    const rows = AREAS.flatMap((id) => BLING[id]);
    const share = (w) => rows.filter((r) => BLING_KINDS[r[0]] === w).length / rows.length;
    expect(share('x')).toBeGreaterThan(0.2);
    expect(share('h') + share('j')).toBeGreaterThan(0.2);
    expect(share('w')).toBeGreaterThan(0.3);
  });
});

describe('which show when', () => {
  it('Hanukkah and Christmas together, then Christmas, then Winter Lights alone; a chosen holiday hides the other\'s; nothing outside', () => {
    for (const id of AREAS) {
      expect(windows(dressAt(id, at(12, 6)).bling).has('h'), id).toBe(true);
      expect(windows(dressAt(id, at(12, 20)).bling).has('h'), id).toBe(false);
      const late = windows(dressAt(id, at(12, 30)).bling);
      expect(late.has('h') || late.has('x'), id).toBe(false);
      expect(dressAt(id, at(12, 30)).bling.length, id).toBeGreaterThanOrEqual(2);
      const xmas = windows(dressAt(id, at(12, 6), 'christmas').bling);
      expect(xmas.has('h') || xmas.has('j'), id).toBe(false);
      expect(windows(dressAt(id, at(12, 6), 'hanukkah').bling).has('x'), id).toBe(false);
      expect(dressAt(id, at(7, 4)), id).toBe(null);
      expect(dressAt(id, at(12, 6), 'off'), id).toBe(null);
    }
  });
  it('a menorah\'s flames count the night and are never lit or darkened by what she has earned', () => {
    const flames = (day) => {
      const p = partsFor('crystal', { christmas: false, hanukkah: true, night: day, toys: false, mixed: false });
      return p.bling.glow.filter((_, i) => !p.bling.tags[i]).length;
    };
    expect(flames(8) - flames(1)).toBe(7);
  });
});

describe('merged with the place\'s own, lit with its thirds', () => {
  it('no extra mesh beyond a solid and a glow (the Old House its sill pair; the rides, rocket and seals aside); glow-only places keep to one', () => {
    for (const id of AREAS) {
      const r = dressAt(id, at(12, 6));
      const own = r.meshes.filter((m) => m.name === 'holidaySolid' || m.name === 'holidayGlow');
      expect(r.meshes.filter((m) => !m.userData.holidayRide && !m.name.startsWith('holidaySill')).length, id).toBe(own.length);
      expect(own.length, id).toBeLessThanOrEqual(2);
      if (GLOW_ONLY.includes(id)) expect(own.map((m) => m.name), id).toEqual(['holidayGlow']);
    }
  });
  it('their strings and little trees go dark and light with the thirds; lanterns, candles, stars and flames stay lit', () => {
    for (const id of ['park', 'moon', 'woods']) {
      const r = dressAt(id, at(12, 6));
      const m = r.meshes.find((x) => x.name === 'holidayGlow');
      const a = m.geometry.attributes.color;
      const read = (v) => `${a.getX(v)},${a.getY(v)},${a.getZ(v)}`;
      setLit(r, 3);
      const lit = Array.from({ length: a.count }, (_, v) => read(v));
      setLit(r, 0);
      const tagged = new Set(m.userData.bulbs.flatMap((b) => Array.from({ length: b.count }, (_, k) => b.start + k)));
      for (let v = 0; v < a.count; v++) if (!tagged.has(v)) expect(read(v)).toBe(lit[v]);
      expect(a.count, id).toBeGreaterThan(tagged.size);
      setLit(r, 3);
      for (let v = 0; v < a.count; v++) expect(read(v)).toBe(lit[v]);
    }
  });
  it('the low rungs draw fewer', () => {
    for (const id of AREAS) expect(dressAt(id, at(12, 6), 'auto', { sparse: true }).bling.length, id).toBeLessThan(dressAt(id, at(12, 6)).bling.length);
  });
  it('the chunk stays lazy and takes its three.js from the decor', () => {
    for (const f of ['src/world/holidaybling.js', 'src/world/holidayblingspots.js']) expect(readSource(f)).not.toMatch(/from\s+['"]three['"]/);
    expect(readSource('src/world/holidaybling.js').match(/^import .*$/gm)).toEqual(["import { BLING } from './holidayblingspots.js';"]);
  });
});

// Hung or window pieces, which stand on nothing a cat walks.
const HUNG = ['windowcandle', 'doorgarland', 'hanger'];
const rows = JSON.parse(readFileSync(new URL('./fixtures/area-budgets.json', import.meta.url), 'utf8')).areas;
// bare build + ALL the holiday decor. The rows of area-budgets.json, except where "double the bling" (2026-12-04, the owner's ask) raised
// them on purpose, by about 1,100 to 1,900 triangles merged into the place's own holiday meshes: the Woods, the Pines and the Gorge
// 70,000 -> 72,000 (71,831 / 71,717 / 71,306; the Gorge to 72,100 for the Pine Highlands, 2026-12-06: 72,061; the Gorge was already 70,170 with its strings), the Seaside 34,900 -> 36,900 (36,735; 35,205
// before), Snowville 47,400 -> 51,600 (51,407; its decor row was 49,900), the Reef 46,200 -> 46,700, the Moon 41,200 -> 41,400. Skill trials slice 2 (2026-12): the Seaside 36,900 -> 36,950 (36,942: the seal's rock, buoy and stepping stones) and the Farm 62,000 -> 62,300 (62,241: the paddock fence run's five posts and the egg's nest).
// The Old House is held per level by test/housebudget.test.js; the whole build here only keeps the decor from growing unseen. House 74,000 -> 74,100 (74,044: the cat toys of the Old House beauty pass HSE-2, 8 pieces; main alone was under 74,000; the per-level budget test still holds).
// 2026-12-22, merging main into the shared trees (main's beauty passes + the leafier trees, measured with all the decor): park 43,950 -> 44,400 (44,257), woods 74,000 -> 82,100 (81,980), pines 72,950 -> 78,000 (77,857), gorge 72,130 -> 74,300 (72,839), farm 64,650 -> 67,800 (67,764), house 74,100 -> 74,600 (74,556), river 76,000 (75,899) and moor 72,700 (72,572) over their area rows
const CEIL = { river: 76000, moor: 73800 /* 12-22: shared trees with main's Moor passes, 73,049 measured +1% */, park: 44400 /* 12-22: the rock-and-bark trunks, 43,501 measured +1%; before that 12-22: the Park's stone and ground passes, 42,119 measured with the holiday decor +1% */, woods: 82100 /* 12-22, HQ (up to 74,500): the Great Oak and log, 73,186 measured +1%; before that 12-22, HQ: the Woods ground-texture and undergrowth passes, 72,581 measured */, pines: 78000 /* 12-22, HQ: the Pines beauty passes, 72,263 measured +1% */, gorge: 74300, /* GRG-3: +48 (cave-mouth light pools); measured 72124 */ seaside: 38900 /* 12-22: the Seaside's ground, landmark and wind passes, 37,733 measured +1% */, farm: 67800, /* Farm look pass: the wheat ears, +1,625 net (3,250 ear cards, less the blades they replace); measured 64646 */ snowville: 52260 /* 12-22: ground texture + water and weather summed, 51,750 +1% */, reef: 47700 /* 12-22: the first-view pass's arch, 47,205 measured +1% */, moon: 41400, house: 74600, den: 40000 };

describe('each spot on the built place', () => {
  it(`every place: clear of the spawn, colliders, perches, collectibles and holiday finds, and the place within its triangle row`, () => eachRow(AREAS, String, async (id) => {
      const { build } = await import(`../src/world/${id}.js`);
      const scene = new THREE.Scene();
      const area = build(scene, {});
      const ground = groundOf(area);
      let bare = 0;
      scene.traverse((o) => { if (o.isMesh) bare += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      for (const [kind, x, y, z] of BLING[id]) {
        if (HUNG.includes(kind)) continue;
        const tag = `${id} ${kind} ${x},${z}`;
        if (id === 'den') { // her furniture and her cats take the floor: these stand beyond the walkable bounds
          expect(Math.max(Math.abs(x), Math.abs(z)), tag).toBeGreaterThan(8.3);
          for (const s of [...DEN_SPOTS, ...DEN_HOMES]) expect(Math.hypot(x - s.x, z - s.z), `${tag} vs ${s.id}`).toBeGreaterThan(1.5);
          continue;
        }
        expect(Math.abs(y - ground.y(x, z)), `${tag} on the ground or a deck`).toBeLessThan(0.12);
        expect(isWalkableAt(area, x, z), tag).toBe(true);
        for (const c of area.perches ?? []) expect(Math.hypot(x - c.x, z - c.z), `${tag} perch`).toBeGreaterThan(1.1);
        expect(Math.hypot(x - area.spawn.x, z - area.spawn.z), `${tag} spawn`).toBeGreaterThan(4);
        for (const c of area.collectibles ?? []) expect(Math.hypot(x - c.x, z - c.z), `${tag} collectible`).toBeGreaterThan(2);
        for (const [fx, fz] of HOLIDAY_FIND_SPOTS[id] ?? []) expect(Math.hypot(x - fx, z - fz), `${tag} find`).toBeGreaterThan(1.8);
      }
      const p = partsFor(id, { christmas: true, hanukkah: true, night: 8, toys: true, mixed: true }, { track: area?.rides?.coaster?.track?.points });
      let tris = 0;
      for (const g of [...p.solid, ...p.glow, ...p.bling.solid, ...p.bling.glow, ...(p.sill?.solid ?? []), ...(p.sill?.glow ?? [])]) tris += g.attributes.position.count / 3;
      const ceiling = CEIL[id] ?? rows.find((r) => r.name === id).triangles;
      expect(bare + tris, `${id} ${Math.round(bare)} + ${Math.round(tris)}`).toBeLessThanOrEqual(ceiling);
    }), 600000);
});

// ---- Folded from test/holidayjudaica.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
// Christmas and Hanukkah side by side (lights-judaica): Winter Lights string palettes (warm and blue-white), menorahs in the Hanukkah
// window only (the candles by nightOf), dreidels and gelt over the whole Winter Lights window, and the decor chunk still lazy.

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
  it('the decor chunk imports no three and the walk only fetches it by dynamic import', async () => {
    expect(readSource('src/world/holidaydecor.js')).not.toMatch(/from 'three'/);
    // holidayspots.js imports nothing but the worlds' own winter files (src/world/winter/<id>.js), and those import nothing
    const uses = readSource('src/world/holidayspots.js').match(/\bimport\b.*/g) ?? [];
    expect(uses).toHaveLength(1);
    expect(uses[0]).toMatch(/^import\.meta\.glob\('\.\/winter\/\*\.js', \{ eager: true \}\)/);
    const { readdirSync } = await import('node:fs');
    const winter = readdirSync(new URL('../src/world/winter/', import.meta.url)).filter((f) => f.endsWith('.js'));
    expect(winter.length).toBeGreaterThan(0);
    for (const f of winter) expect(readSource(`src/world/winter/${f}`), f).not.toMatch(/\bimport\b/);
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
}
