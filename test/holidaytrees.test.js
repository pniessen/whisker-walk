// Winter Lights on background trees and the Fairground's rides (lights-trees; src/world/holidaytrees.js, TREE_LIGHTS and FAIR_RIDES in
// holidayspots.js): three or more trees an area (or a reason), the bulbs in the lit thirds, both palettes, the rides' bulbs riding their
// turning groups, the Fairground's dusk glow untouched, every area under its triangle ceiling, and the chunk still lazy.
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();

const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));
const { dress, setLit, partsFor } = decor;
const T = await import('../src/world/holidaytrees.js');
const S = await import('../src/world/holidayspots.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { FERRIS, MGR, HELTER } = await import('../src/world/fairrides.js');
const FAIR = await import('../src/world/fair.js');
await (await import('../src/world/housestages.js')).loadHouseStages();
await (await import('../src/world/snowvillestages.js')).loadSnowvilleStages();
await (await import('../src/world/treehousestages.js')).loadTreehouseStages();
await (await import('../src/world/junglestages.js')).loadJungleStages();

const BUDGETS = JSON.parse(readFileSync(new URL('./fixtures/area-budgets.json', import.meta.url), 'utf8')).areas;
const AREAS = [...BUDGETS.map((r) => r.name), 'house', 'den'].filter((v, i, a) => a.indexOf(v) === i);
const BOTH = { christmas: true, hanukkah: true, night: 8, toys: true, mixed: true };
const XMAS = { christmas: true, hanukkah: false, night: 0, toys: false, mixed: false };
const MIXED = { christmas: true, hanukkah: false, night: 0, toys: true, mixed: true };
const WARM = [0xff5a4a, 0xffc84a, 0x7be07b, 0xffe9a8];
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const BLUE = [lin(0x6a), lin(0xa8), lin(0xff)];
const hasBlue = (geo) => { const c = geo.attributes.color.array; for (let i = 0; i < c.length; i += 3) if (Math.abs(c[i] - BLUE[0]) < 1e-4 && Math.abs(c[i + 2] - BLUE[2]) < 1e-4) return true; return false; };
const at = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
const triOf = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

describe('tree lights: which trees, which areas', () => {
  it('every area has at least 3 lit trees, or is listed as an exception with a reason (and never both)', () => {
    for (const id of AREAS) {
      const n = (S.TREE_LIGHTS[id] ?? []).length;
      if (n) { expect(n, id).toBeGreaterThanOrEqual(3); expect(S.TREE_LIGHTS_NONE[id], id).toBeUndefined(); } else expect(String(S.TREE_LIGHTS_NONE[id] ?? ''), id).toMatch(/.{12}/);
    }
    for (const id of Object.keys(S.TREE_LIGHTS)) expect(AREAS, id).toContain(id);
  });
  it('each tree is well-formed, is not a Christmas decor tree, and every area has both palettes (a chosen Christmas is all warm)', () => {
    const xmasTrees = [S.PARK.tree, S.FARM.tree, S.MARKET.tree, S.HOUSE.tree, S.SNOWVILLE.tree];
    for (const [id, list] of Object.entries(S.TREE_LIGHTS)) {
      list.forEach((t, i) => {
        expect(t.height, id).toBeGreaterThan(0.5); expect(t.crownR, id).toBeGreaterThan(0.3); expect(t.base, id).toBeGreaterThan(0);
        const n = T.treeBulbCount(t);
        expect(n, id).toBeGreaterThanOrEqual(25); expect(n, id).toBeLessThanOrEqual(40);
        expect(T.spiralBulbs(t)).toHaveLength(n);
        expect(T.spiralBulbs(t, true).length).toBeLessThan(n);
        expect(['warm', 'bluewhite']).toContain(S.paletteOf(t, i));
        if (id === 'neighborhood' || xmasTrees.includes(S.PARK.tree)) for (const x of xmasTrees) if (S.TREE_LIGHTS[id] && ['park', 'farm', 'market', 'house', 'snowville'].includes(id)) expect(Math.hypot(t.x - x.x, t.z - x.z), id).toBeGreaterThan(2);
      });
      expect(new Set(list.map((t, i) => S.paletteOf(t, i))), id).toEqual(new Set(['warm', 'bluewhite']));
      const mixed = partsFor(id, MIXED), warm = partsFor(id, XMAS);
      expect(mixed.glow.some(hasBlue), `${id} mixed has blue-white bulbs`).toBe(true);
      expect(warm.glow.some(hasBlue), `${id} Christmas is all warm`).toBe(false);
    }
  });
  it('the bulbs are in the lit thirds: every tree bulb is in third 1, 2 or 3, low to high, and the thirds stay level', () => {
    for (const id of Object.keys(S.TREE_LIGHTS)) {
      const p = partsFor(id, XMAS);
      const tags = Object.entries(p.tags);
      expect(tags.every(([, g]) => ['1', '2', '3', 't'].includes(g)), id).toBe(true);
      const counts = [1, 2, 3].map((g) => tags.filter(([, x]) => x === String(g)).length);
      expect(Math.max(...counts) - Math.min(...counts), id).toBeLessThanOrEqual(1);
      expect(Math.min(...counts), id).toBeGreaterThan(8);
    }
    const t = S.TREE_LIGHTS.park[0];
    const b = T.spiralBulbs(t);
    expect(b[0].third).toBe(1); expect(b[b.length - 1].third).toBe(3);
    for (let i = 1; i < b.length; i++) { expect(b[i].third).toBeGreaterThanOrEqual(b[i - 1].third); expect(b[i].y).toBeGreaterThan(b[i - 1].y); }
  });
  it('setLit lights the tree bulbs with the place\'s strings, third by third', () => {
    setHolidayOverride({ holiday: 'christmas', night: 0 });
    let r;
    try { r = dress('woods', new THREE.Scene(), {}, { pick: 'auto', now: at(12, 20) }); } finally { setHolidayOverride(null); }
    const m = r.meshes.find((x) => x.name === 'holidayGlow');
    const bulbs = m.userData.bulbs;
    expect(bulbs.length).toBeGreaterThan(60);
    const col = (b) => [m.geometry.attributes.color.getX(b.start), m.geometry.attributes.color.getY(b.start), m.geometry.attributes.color.getZ(b.start)];
    const lit = (b) => col(b).every((v, i) => Math.abs(v - b.lit[i]) < 1e-6);
    for (let n = 0; n <= 3; n++) { setLit(r, n); for (const b of bulbs) expect(lit(b), `thirds ${n} third ${b.g}`).toBe(b.g <= n); }
  });
});

describe('the Fairground rides', () => {
  it('its copied numbers equal the rides\' own', () => {
    expect(S.FAIR_RIDES.wheel).toEqual({ R: FERRIS.R, half: FERRIS.half });
    expect(S.FAIR_RIDES.merryGoRound).toEqual({ canopyR: MGR.canopyR, canopyY: MGR.canopyY });
    const h = S.FAIR_RIDES.helter;
    expect([h.x, h.z, h.yaw]).toEqual([FAIR.HELTER_AT.x, FAIR.HELTER_AT.z, FAIR.HELTER_YAW]);
    expect([h.baseR, h.topR, h.towerH, h.doorHalf, h.doorH]).toEqual([HELTER.baseR, HELTER.topR, HELTER.towerH, HELTER.doorHalf, HELTER.doorH]);
  });
  const built = () => { const scene = new THREE.Scene(); const area = FAIR.build(scene); return { scene, area }; };
  it('the wheel\'s and the carousel\'s bulbs are children of their turning groups, tagged in thirds; the helter and coaster bulbs are in the glow mesh', () => {
    const { scene, area } = built();
    const r = dress('fair', scene, area, { pick: 'auto', now: at(12, 20) });
    const wheel = r.meshes.find((m) => m.userData.holidayRide === 'wheel'), mgr = r.meshes.find((m) => m.userData.holidayRide === 'merryGoRound');
    expect(wheel.parent).toBe(area.rides.wheel.turn);
    expect(mgr.parent).toBe(area.rides.merryGoRound.turn);
    expect(area.rides.wheel.axis).toBe('z'); expect(area.rides.merryGoRound.axis).toBe('y'); // the walk turns exactly these groups
    for (const m of [wheel, mgr]) {
      expect(new Set(m.userData.bulbs.map((b) => b.g))).toEqual(new Set([1, 2, 3]));
      expect(m.userData.noMerge).toBe(true);
    }
    // bulbs stay on the rim: in the turn group's own frame, whatever its angle
    const pos = wheel.geometry.attributes.position;
    let far = 0;
    for (let i = 0; i < pos.count; i += 6) far = Math.max(far, Math.hypot(pos.getX(i), pos.getY(i)));
    expect(far).toBeGreaterThan(FERRIS.R - 0.3); expect(far).toBeLessThan(FERRIS.R + 0.5);
    // they turn with the group
    area.rides.wheel.turn.rotation.z = Math.PI / 2;
    area.rides.wheel.turn.updateMatrixWorld(true);
    const v = new THREE.Vector3(pos.getX(0), pos.getY(0), pos.getZ(0)).applyMatrix4(wheel.matrixWorld);
    const u = new THREE.Vector3(pos.getX(0), pos.getY(0), pos.getZ(0)).applyMatrix4(new THREE.Matrix4().identity()).add(area.rides.wheel.group.position);
    expect(v.distanceTo(u)).toBeGreaterThan(1);
    // setLit lights the ride bulbs with the rest
    setLit(r, 1);
    const lit = (m, b) => { const a = m.geometry.attributes.color; return Math.abs(a.getX(b.start) - b.lit[0]) < 1e-6; };
    for (const b of wheel.userData.bulbs) expect(lit(wheel, b)).toBe(b.g <= 1);
    const helter = T.helterBulbs(); const track = T.coasterBulbs(area.rides.coaster.track.points);
    expect(helter.length).toBeGreaterThan(15); expect(track).toHaveLength(24);
    expect(r.meshes.find((m) => m.name === 'holidayGlow').userData.bulbs.length).toBeGreaterThan(helter.length + track.length);
  });
  it('the existing dusk glow is exactly as it was: setFairGlow drives the same material, lamps and clock with the decor on', () => {
    const a = built(), b = built();
    const rd = dress('fair', b.scene, b.area, { pick: 'auto', now: at(12, 20) });
    expect(rd).toBeTruthy();
    for (const t of [0, 0.6, 1]) {
      FAIR.setFairGlow(a.area, t); FAIR.setFairGlow(b.area, t);
      expect(b.area.glow.material.emissiveIntensity).toBe(a.area.glow.material.emissiveIntensity);
      expect(b.area.glow.level).toBe(a.area.glow.level);
      expect(b.area.glow.lamps.map((m) => m.emissiveIntensity)).toEqual(a.area.glow.lamps.map((m) => m.emissiveIntensity));
    }
    // the decor never reaches the fair's own bulb material or meshes
    const names = new Set(); a.scene.traverse((o) => o.name && names.add(o.name));
    b.scene.traverse((o) => { if (o.name && !o.userData.holidayDecor) expect(names.has(o.name), o.name).toBe(true); });
    expect(rd.meshes.every((m) => m.material !== b.area.glow.material)).toBe(true);
  });
});

describe('budgets and laziness', () => {
  const MAKE = {};
  for (const id of AREAS) MAKE[id] = async () => (await import(`../src/world/${id}.js`)).build;
  it('every area with tree lights stays under its triangle and mesh ceilings with the most decor on', async () => {
    const rows = [];
    for (const row of BUDGETS) {
      if (!(S.TREE_LIGHTS[row.name]?.length || row.name === 'fair')) continue;
      const scene = new THREE.Scene();
      const area = (await MAKE[row.name]())(scene);
      let bare = 0, meshes = 0;
      scene.traverse((o) => { if (o.isMesh) { bare += triOf(o.geometry); meshes++; } });
      const p = partsFor(row.name, BOTH, { track: area?.rides?.coaster?.track?.points });
      let decor = 0;
      for (const g of [...p.solid, ...p.glow]) decor += g.attributes.position.count / 3;
      let ride = 0, rideMeshes = 0;
      if (row.name === 'fair') {
        setHolidayOverride({ holiday: 'christmas', night: 0 });
        try { for (const m of dress('fair', scene, area, { pick: 'auto', now: at(12, 20) }).meshes) if (m.userData.holidayRide) { ride += triOf(m.geometry); rideMeshes++; } } finally { setHolidayOverride(null); }
      }
      rows.push([row.name, Math.round(bare), Math.round(decor + ride), row.triangles, meshes, row.meshes]);
      expect(bare + decor + ride, row.name).toBeLessThanOrEqual(row.triangles);
      expect(meshes + (p.solid.length ? 1 : 0) + (p.glow.length ? 1 : 0) + rideMeshes, row.name).toBeLessThanOrEqual(row.meshes);
    }
    if (process.env.BUDGET_LOG) writeFileSync(process.env.BUDGET_LOG, JSON.stringify(rows));
    expect(rows.length).toBeGreaterThanOrEqual(10);
  }, 240000);
  it('the decor chunk stays lazy: the new module imports only the table, and no decor file imports three', () => {
    for (const f of ['src/world/holidaydecor.js', 'src/world/holidayspots.js', 'src/world/holidaytrees.js']) expect(readSource(f)).not.toMatch(/from\s+['"]three['"]/);
    expect(readSource('src/world/holidaytrees.js').match(/^import .*$/gm)).toEqual(["import { TREE_LIGHTS, FAIR_RIDES } from './holidayspots.js';"]);
    expect(decor.NEEDS).not.toContain('InstancedMesh');
  });
});
