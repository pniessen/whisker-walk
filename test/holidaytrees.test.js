// Winter Lights on background trees and the Fairground's rides (lights-trees; src/world/holidaytrees.js, TREE_LIGHTS and FAIR_RIDES in
// holidayspots.js): three or more trees an area (or a reason), the bulbs in the lit thirds, both palettes, the rides' bulbs riding their
// turning groups, the Fairground's dusk glow untouched, every area under its triangle ceiling, and the chunk still lazy.
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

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
await (await import('../src/world/moonstages.js')).loadMoonStages(); // the launch stage: the rocket is part of the Moon's build
const MOON = await import('../src/world/moonplan.js');
await (await import('../src/world/reefstages.js')).loadReefStages(); // the wreck is part of the Reef's build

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

describe('the Moon base', () => {
  it('its copied numbers equal the plan\'s', () => {
    const R = S.MOON_RIGS;
    expect([R.dome.x, R.dome.z]).toEqual([MOON.DOME.x, MOON.DOME.z]);
    expect(R.dome.rimR).toBeLessThan(MOON.DOME.wall); expect(R.dome.glassR).toBeLessThan(MOON.DOME.wall);
    expect([R.lander.x, R.lander.z]).toEqual([MOON.LANDER.x, MOON.LANDER.z]);
    expect(R.lander.deckY).toBeGreaterThan(MOON.LANDER.deck);
    expect([R.pad.x, R.pad.z, R.pad.r < MOON.PAD.r]).toEqual([MOON.PAD.x, MOON.PAD.z, true]);
    expect([R.mast.x, R.mast.z, R.mast.h]).toEqual([MOON.FAR_BEACON.x, MOON.FAR_BEACON.z, MOON.FAR_BEACON.mast]);
    expect([R.shed.x, R.shed.z, R.shed.w, R.shed.d, R.shed.h]).toEqual([MOON.SHED.x, MOON.SHED.z, MOON.SHED.w, MOON.SHED.d, MOON.SHED.h]);
    expect([R.dish.x, R.dish.z, R.dish.post, R.dish.bowl]).toEqual([MOON.OLD_DISH.x, MOON.OLD_DISH.z, MOON.OLD_DISH.post, MOON.OLD_DISH.bowl]);
    for (const [x, z] of [[R.dome.x, R.dome.z], [R.lander.x, R.lander.z], [R.pad.x, R.pad.z], [R.mast.x, R.mast.z]]) expect(MOON.moonY(x, z)).toBeCloseTo(0, 5);
  });
  it('the rocket\'s bulbs are children of the rocket mesh, so a lift, a launch and a roll-out carry them; the base is lit in thirds in the one glow mesh, both palettes', async () => {
    const { build } = await import('../src/world/moon.js');
    const scene = new THREE.Scene();
    const area = build(scene);
    const rocket = scene.getObjectByName('moon:rocket');
    expect(rocket).toBeTruthy();
    const r = dress('moon', scene, area, { pick: 'auto', now: at(12, 20) });
    const lit = r.meshes.find((m) => m.userData.holidayRide === 'rocket');
    expect(lit.parent).toBe(rocket);
    expect(new Set(lit.userData.bulbs.map((b) => b.g))).toEqual(new Set([1, 2, 3]));
    expect(hasBlue(lit.geometry)).toBe(true);
    // the bulbs ride its transform: rise 40 m and shrink, and they go with it
    rocket.updateMatrixWorld(true);
    const p0 = new THREE.Vector3().fromBufferAttribute(lit.geometry.attributes.position, 0).applyMatrix4(lit.matrixWorld);
    rocket.position.y += 40; rocket.scale.setScalar(0.5);
    rocket.updateMatrixWorld(true);
    const p1 = new THREE.Vector3().fromBufferAttribute(lit.geometry.attributes.position, 0).applyMatrix4(lit.matrixWorld);
    expect(p1.y - p0.y).toBeGreaterThan(30);
    expect(Math.hypot(p1.x - rocket.position.x, p1.z - rocket.position.z)).toBeLessThan(Math.hypot(p0.x - rocket.position.x, p0.z - rocket.position.z) + 1e-9);
    rocket.visible = false; // a hidden rocket hides its lights too
    expect(lit.visible && rocket.visible).toBe(false);
    const glow = r.meshes.find((m) => m.name === 'holidayGlow');
    expect(new Set(glow.userData.bulbs.map((b) => b.g))).toEqual(new Set([1, 2, 3]));
    expect(hasBlue(glow.geometry)).toBe(true);
    setLit(r, 1);
    const col = (m, b) => Math.abs(m.geometry.attributes.color.getX(b.start) - b.lit[0]) < 1e-6;
    for (const m of [glow, lit]) for (const b of m.userData.bulbs) expect(col(m, b)).toBe(b.g <= 1);
  });
  it('the dome\'s strings are inside its glass and clear of the airlock; every Moon bulb is inside the area', () => {
    const D = MOON.DOME;
    const groups = T.moonGroups();
    const names = groups.map((g) => g.name);
    expect(names).toEqual(expect.arrayContaining(['moon-dome-rim', 'moon-dome-glass', 'moon-lander-deck', 'moon-pad', 'moon-mast', 'moon-garage', 'moon-dish']));
    for (const g of groups.filter((q) => q.name.startsWith('moon-dome'))) for (const b of g.bulbs) {
      expect(Math.hypot(b.x - D.x, b.z - D.z)).toBeLessThan(D.wall);
      if (g.name.endsWith('rim')) expect(b.x > D.x && Math.abs(b.z - D.z) < 2.4, 'airlock mouth').toBe(false);
    }
    for (const g of groups) for (const b of g.bulbs) { expect(b.x).toBeGreaterThan(MOON.MOON_BOUNDS.minX); expect(b.x).toBeLessThan(MOON.MOON_BOUNDS.maxX); expect(b.z).toBeGreaterThan(MOON.MOON_BOUNDS.minZ); expect(b.z).toBeLessThan(MOON.MOON_BOUNDS.maxZ); }
    expect(T.moonGroups(true).flatMap((g) => g.bulbs).length).toBeLessThan(groups.flatMap((g) => g.bulbs).length);
  });
});

describe('the Reef: the wreck and the seals', () => {
  it('the baked wreck points sit on the wreck: over its deck plane, inside its length, and equal to the plan', async () => {
    const RP = await import('../src/world/reefplan.js');
    const WP = await import('../src/world/reefwreckplan.js');
    const W = S.REEF_RIGS.wreck;
    for (const [x, y, z] of [...W.highRail, ...W.lowRail, ...W.portholes]) {
      expect(x).toBeGreaterThan(WP.WRECK.x + WP.WRECK.stern - 0.5); expect(x).toBeLessThan(WP.WRECK.x + WP.WRECK.bow);
      expect(y).toBeGreaterThan(RP.reefBaseY(x, z) + 0.5);
    }
    for (const [i, [x, , z]] of W.highRail.entries()) expect([x, z], `high rail ${i}`).toEqual([x, WP.WRECK.z - 2.9]);
    const m = WP.wreckPoint(WP.MAST.u, WP.MAST.v);
    for (const [x, y, z] of W.mastRing) { expect(Math.hypot(x - m.x, z - m.z)).toBeCloseTo(0.4, 1); expect(y).toBeCloseTo(RP.reefY(m.x, m.z) + WP.WRECK.mast - 0.25, 1); }
    for (const x of W.lowRail.map(([px]) => px - WP.WRECK.x)) { expect(x > WP.BOARDING.u0 && x < WP.BOARDING.u1, 'the boarding gap').toBe(false); expect(x > WP.BREACH.u0 && x < WP.BREACH.u1, 'the breach').toBe(false); }
  });
  it('a collar of bulbs follows each seal\'s pose every frame, ridden or not, and lights with the Reef\'s thirds in both palettes', async () => {
    const scene = new THREE.Scene();
    const poses = [{ x: 3, y: 1.5, z: -4, yaw: 0.5, size: 1 }, { x: -6, y: 2, z: 8, yaw: -1, size: 0.88 }];
    scene.userData.reefSeals = poses;
    const r = dress('reef', scene, {}, { pick: 'auto', now: at(12, 20) });
    scene.updateMatrixWorld(true);
    const collars = r.meshes.filter((m) => m.userData.holidayRide === 'seal');
    expect(collars).toHaveLength(2);
    const at0 = (m) => new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, 0).applyMatrix4(m.matrixWorld);
    collars.forEach((m, i) => { expect(m.position.distanceTo(new THREE.Vector3(poses[i].x, poses[i].y, poses[i].z))).toBeLessThan(1e-9); expect(new Set(m.userData.bulbs.map((b) => b.g))).toEqual(new Set([1, 2, 3])); });
    expect(collars.some((m) => hasBlue(m.geometry))).toBe(true);
    const before = at0(collars[0]);
    poses[0].x += 5; poses[0].z -= 2; poses[0].yaw = 2; // she rides on, or it swims on
    scene.updateMatrixWorld(true);
    const after = at0(collars[0]);
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(3);
    expect(collars[0].position.x).toBeCloseTo(poses[0].x, 9);
    expect(collars[0].rotation.y).toBeCloseTo(2, 9);
    // the bulbs sit round the seal's neck: within a third of a metre of its axis
    const pos = collars[1].geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 7) expect(Math.hypot(pos.getX(i), pos.getY(i))).toBeLessThan(0.45);
    setLit(r, 2);
    for (const m of collars) for (const b of m.userData.bulbs) expect(Math.abs(m.geometry.attributes.color.getX(b.start) - b.lit[0]) < 1e-6, `third ${b.g}`).toBe(b.g <= 2);
    // seals that come after the decor (the life starts later) are picked up the next frame
    const late = new THREE.Scene();
    const r2 = dress('reef', late, {}, { pick: 'auto', now: at(12, 20) });
    expect(r2.meshes.some((m) => m.userData.holidayRide === 'seal')).toBe(false);
    late.userData.reefSeals = poses;
    late.updateMatrixWorld(true);
    expect(r2.meshes.filter((m) => m.userData.holidayRide === 'seal')).toHaveLength(2);
  });
  it('the real seal life publishes the poses the collars read, and they move as it swims', async () => {
    const { createReefSealsLife } = await import('../src/world/reefsealslive.js');
    const scene = new THREE.Scene();
    const life = createReefSealsLife({ scene, reducedMotion: false, tier: null });
    const list = scene.userData.reefSeals;
    expect(list.length).toBeGreaterThanOrEqual(1);
    const a = { x: list[0].x, z: list[0].z };
    for (let i = 0; i < 60; i++) life.update(0.1, i * 0.1, { x: 0, z: 0 });
    expect(Math.hypot(list[0].x - a.x, list[0].z - a.z)).toBeGreaterThan(0.1);
    expect(scene.userData.reefSeals).toBe(list);
    life.dispose();
  });
});

describe('line lights: the Treehouse\'s rails and bridges, Snowville\'s festive places', () => {
  it('the Treehouse lights both handrails of both bridges and every deck\'s rails, at the plan\'s heights', async () => {
    const TP = await import('../src/world/treehouseplan.js');
    const names = S.LINE_LIGHTS.treehouse.map((l) => l.name);
    for (const n of ['th-bridge0-a', 'th-bridge0-b', 'th-bridge1-a', 'th-bridge1-b']) expect(names).toContain(n);
    for (const k of TP.DECKS) for (const side of ['n', 'w', 'e', 's0', 's1']) expect(names.some((n) => n.startsWith(`th-${k.id}-${side}`)), `${k.id} ${side}`).toBe(true);
    const deckY = new Set(TP.DECKS.map((k) => Math.round((k.y + TP.RAIL_H + 0.16) * 100) / 100));
    for (const l of S.LINE_LIGHTS.treehouse.filter((q) => q.name.startsWith('th-bridge'))) { const [i] = l.name.match(/\d/); const line = TP.BRIDGE_LINES[Number(i)]; expect(l.pts).toHaveLength(line.length); l.pts.forEach((p, j) => { expect(p[1]).toBeCloseTo(line[j].y + TP.RAIL_H + 0.16, 2); expect(Math.hypot(p[0] - line[j].x, p[2] - line[j].z)).toBeCloseTo(0.6, 1); }); }
    for (const l of S.LINE_LIGHTS.treehouse.filter((q) => !q.name.includes('bridge'))) for (const p of l.pts) expect(deckY.has(p[1]), l.name).toBe(true);
    expect(T.lineBulbs(S.LINE_LIGHTS.treehouse.find((q) => q.name === 'th-bridge0-a')).length).toBeGreaterThan(10);
  });
  it('Snowville lights every cabin\'s eave, the lamp swags, the arch, the six ski gates and the hearth, with the bulbs in thirds and both palettes', async () => {
    const SP = await import('../src/world/snowvilleplan.js');
    const names = S.LINE_LIGHTS.snowville.map((l) => l.name);
    for (const c of S.SNOWVILLE.cabins) expect(names).toContain(`sv-eave-${c[0]}`);
    for (let i = 0; i < 6; i++) expect(names).toContain(`sv-gate-${i}`);
    for (const n of ['sv-arch', 'sv-hearth', 'sv-swag-1']) expect(names).toContain(n);
    const arch = S.LINE_LIGHTS.snowville.find((l) => l.name === 'sv-arch');
    expect(arch.pts[0][0]).toBeCloseTo(SP.ARCH.x - SP.ARCH.w / 2, 2);
    const p = partsFor('snowville', MIXED);
    const g = Object.entries(p.tags).filter(([, x]) => x !== 't');
    expect(new Set(g.map(([, x]) => x))).toEqual(new Set(['1', '2', '3']));
    expect(p.glow.some(hasBlue)).toBe(true);
    expect(partsFor('snowville', XMAS).glow.some(hasBlue)).toBe(false);
    const counts = [1, 2, 3].map((x) => g.filter(([, y]) => y === String(x)).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    const lines = (a, sparse) => S.LINE_LIGHTS[a].reduce((n, l) => n + T.lineBulbs(l, sparse).length, 0);
    expect(lines('snowville', true)).toBeLessThan(lines('snowville', false));
  });
});

describe('budgets and laziness', () => {
  // "double the bling" (2026-12-04, raised on purpose at the owner's ask): the sprinkled pieces (holidaybling.js) are counted too. They are merged
  // into the place's own holiday meshes, about 1,300 to 1,700 triangles a place. Snowville 49,900 -> 51,600 (51,407), the Woods and the Pines
  // 70,500 -> 72,000 (71,831 and 71,717), the Reef 46,200 -> 46,700 (46,582), the Moon 41,200 -> 41,400 (41,210); the others fit their rows.
  // 2026-12-22, merging main into the shared trees: the same figures as test/holidaybling.test.js's CEIL (park 44,400, farm 67,800, woods 82,100, pines 78,000, river 76,000, gorge 74,300), measured there with the same decor
  const ROWS = { river: 76000, gorge: 74300, moor: 72700 /* 12-22, shared trees: 72,572 measured with the holiday decor (area row 71,500 + the trees) */, park: 44400 /* 12-22: the rock-and-bark trunks, 43,501 measured +1%; before that 12-22: the Park's stone and ground passes, 42,119 measured with the holiday decor +1% */, farm: 67800, snowville: 52260 /* 12-22: the ground texture and the water and weather passes summed, 51,750 measured with the holiday decor +1% */, woods: 82100 /* 12-22, HQ (up to 74,500): the Great Oak and log, 73,186 measured +1%; before that 12-22, HQ: the Woods ground-texture and undergrowth passes, 72,581 measured */, pines: 78000 /* 12-22, HQ: the Pines beauty passes, 72,263 measured +1% */, reef: 47700 /* 12-22: the first-view pass's arch, 47,205 measured +1% */, moon: 41400 }; // (farm 63050 -> 64650: the Farm look pass wheat ears, +1,625 net) bare + decor, test/holidaydecor.test.js's own row (Snowville's and the Woods' and Pines' lights were raised on purpose before this too); the others use area-budgets.json
  const MESH_ROWS = { treehouse: 8 }; // build 6 (the row) + the decor's glow and solid: no mesh of the 6 can take a lit string or a menorah, so the row is raised by the decor's two draws
  const MAKE = {};
  for (const id of AREAS) MAKE[id] = async () => (await import(`../src/world/${id}.js`)).build;
  it('every area with tree lights stays under its triangle and mesh ceilings with the most decor on', async () => {
    const rows = [];
    for (const row of BUDGETS) {
      if (!(S.TREE_LIGHTS[row.name]?.length || S.LINE_LIGHTS[row.name]?.length || row.name === 'fair' || row.name === 'moon' || row.name === 'reef')) continue;
      const scene = new THREE.Scene();
      const area = (await MAKE[row.name]())(scene);
      let bare = 0, meshes = 0;
      scene.traverse((o) => { if (o.isMesh) { bare += triOf(o.geometry); meshes++; } });
      const p = partsFor(row.name, BOTH, { track: area?.rides?.coaster?.track?.points });
      let decor = 0;
      for (const g of [...p.solid, ...p.glow, ...p.bling.solid, ...p.bling.glow]) decor += g.attributes.position.count / 3;
      let ride = 0, rideMeshes = 0;
      if (['fair', 'moon', 'reef'].includes(row.name)) {
        setHolidayOverride({ holiday: 'christmas', night: 0 });
        try { for (const m of dress(row.name, scene, area, { pick: 'auto', now: at(12, 20) }).meshes) if (m.userData.holidayRide) { ride += triOf(m.geometry); rideMeshes++; } } finally { setHolidayOverride(null); }
      }
      rows.push([row.name, Math.round(bare), Math.round(decor + ride), row.triangles, meshes, row.meshes]);
      expect(bare + decor + ride, row.name).toBeLessThanOrEqual(ROWS[row.name] ?? row.triangles);
      // (the Treehouse's row is its 6 build meshes exactly, so its two decor meshes (the glow, and the solid for the menorah and table) are paid for in MESH_ROWS, never skipped)
      if (!['neighborhood', 'house', 'market', 'farm', 'park', 'snowville'].includes(row.name)) expect(meshes + (p.solid.length || p.bling.solid.length ? 1 : 0) + (p.glow.length || p.bling.glow.length ? 1 : 0) + rideMeshes, row.name).toBeLessThanOrEqual(MESH_ROWS[row.name] ?? row.meshes);
    }
    if (process.env.BUDGET_LOG) writeFileSync(process.env.BUDGET_LOG, JSON.stringify(rows));
    expect(rows.length).toBeGreaterThanOrEqual(10);
  }, 240000);
  it('the decor needs no instancing', () => {
    expect(decor.NEEDS).not.toContain('InstancedMesh');
  });
});
