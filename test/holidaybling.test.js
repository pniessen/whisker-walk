// The sprinkled holiday pieces (src/world/holidaybling.js, spots in holidayblingspots.js): new things in spots that were bare, in every
// place that dresses; which show in which window; no extra draw beyond the place's two meshes; the thirds; and each spot on the built
// place kept clear of what a child walks, jumps and looks for, with the place's triangle row.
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
const CEIL = { woods: 72000, pines: 72000, gorge: 72100, seaside: 36950, farm: 63050, snowville: 51600, reef: 46700, moon: 41400, house: 74100, den: 40000 };

describe('each spot on the built place', () => {
  for (const id of AREAS) {
    it(`${id}: clear of the spawn, colliders, perches, collectibles and holiday finds, and the place within its triangle row`, async () => {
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
    }, 60000);
  }
});
