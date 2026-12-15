// Day and night on the world map (src/worldwalk/life/daylight.js): the hours, only colours and strengths changed and only when
// the clock says so, the night's brightness floor, the stars on the water, what lights up, and where it stays off.
import { describe, it, expect, afterEach } from 'vitest';
import { Color } from 'three';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { buildTerrain, createWorldScene, Soup } from '../src/worldwalk/scene.js';
import { boardScene } from '../src/worldwalk/boardstyle.js';
import { createDaylight, dayPhase, sunTimes, starSpots, LOOKS, STARS, BLEND_S } from '../src/worldwalk/life/daylight.js';
import { inside } from '../src/worldwalk/camera.js';
import { drawLandmark } from '../src/worldwalk/places.js'; // (the miniatures: handed in, as index.js does once their chunk loads)
import { COAST } from '../src/worldwalk/terrain.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { readSource } from './helpers/readsrc.js';
import { MAP_TRI_ALLOWANCE, MAP_TRI_CEILING } from './helpers/mapallowance.js';

const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, journal: { tngorgepark: 1 },
});
const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });
const at = (hour, month = 2, day = 21) => new Date(2026, month, day, Math.floor(hour), Math.round((hour % 1) * 60));
const flags = (on) => { setTele(on); setTreehouse(on); setJungle(on); };

/** The real scene with day and night on it, the clock in the test's hand. */
function rig({ hour = 12, reduced = false, make = createWorldScene } = {}) {
  const scene = make({ landmarks: drawLandmark, createRenderer: () => /** @type {any} */ (fake()) });
  scene.resize(800, 450);
  const model = walkMapModel(full(), CATALOG);
  scene.setModel(model);
  const clock = { date: at(hour), reads: 0 };
  const added = [];
  const api = { ...scene.api, lights: scene.api.lights, add: (o) => { added.push(o); scene.api.add(o); }, remove: (o) => { added.splice(added.indexOf(o), 1); scene.api.remove(o); } };
  const f = createDaylight(/** @type {any} */ ({ scene: api, now: () => { clock.reads++; return new Date(clock.date); }, reduced: () => reduced }));
  f.update?.(model, /** @type {any} */ (full()));
  let t = 0, moved = 0;
  const run = (seconds) => { const was = moved; for (let i = 0; i < Math.round(seconds * 60); i++) { t += 1 / 60; if (f.tick?.(1 / 60, t)) moved++; } return moved - was; };
  const seen = () => {
    const { hemi, sun, sky, seaMat } = scene.api.lights;
    return [sky, hemi.color, hemi.groundColor, sun.color, seaMat.color, scene.api.glowMat.emissive, scene.api.gateMat.emissive].map((c) => c.getHex()).concat(hemi.intensity, sun.intensity);
  };
  return { scene, model, f, clock, added, run, seen };
}

describe('the hours', () => {
  it('dawn is about 6:30 and dusk 18:30 to 20:30, an hour either way by the month', () => {
    expect(sunTimes(at(12))).toEqual({ dawn: expect.closeTo(6.5, 0), dusk: expect.closeTo(19.5, 0) });
    const june = sunTimes(at(12, 5, 21)), december = sunTimes(at(12, 11, 21));
    expect(june.dawn).toBeCloseTo(5.5, 1); expect(june.dusk).toBeCloseTo(20.5, 1);
    expect(december.dawn).toBeCloseTo(7.5, 1); expect(december.dusk).toBeCloseTo(18.5, 1);
    for (let m = 0; m < 12; m++) {
      const s = sunTimes(at(12, m, 1));
      expect(s.dawn).toBeGreaterThanOrEqual(5.5); expect(s.dawn).toBeLessThanOrEqual(7.5);
      expect(s.dusk).toBeGreaterThanOrEqual(18.5); expect(s.dusk).toBeLessThanOrEqual(20.5);
    }
  });
  it('goes night, dawn, day, dusk, night, without a jump', () => {
    const part = (h) => { const p = dayPhase(at(h)); return p.k < 0.5 ? p.from : p.to; };
    expect([0, 3, 6.5, 12, 15, 19.5, 22, 23.9].map(part)).toEqual(['night', 'night', 'dawn', 'day', 'day', 'dusk', 'night', 'night']);
    // each minute is a small step on from the last: as weights of the four looks
    const w = (min) => { const p = dayPhase(new Date(2026, 5, 1, 0, min)); const o = { day: 0, dawn: 0, dusk: 0, night: 0 }; o[p.from] += 1 - p.k; o[p.to] += p.k; return o; };
    for (let m = 1; m < 24 * 60; m++) {
      const a = w(m - 1), b = w(m);
      for (const key of Object.keys(a)) expect(Math.abs(a[key] - b[key]), `minute ${m}`).toBeLessThan(0.02);
    }
  });
  it('the night never falls under 55% of the day\'s sky light', () => {
    const light = (hex, i) => { const c = new Color(hex); return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) * i; };
    const day = light(0xeef6ff, 1.25);
    for (const [name, l] of Object.entries(LOOKS)) expect(light(l.hemiSky, l.hemiI), name).toBeGreaterThanOrEqual(0.55 * day);
  });
});

describe('day and night on the picture', () => {
  it('by day it changes nothing and asks for no picture', () => {
    const r = rig({ hour: 12 });
    const day = r.seen();
    expect(r.run(130)).toBe(0);
    expect(r.seen()).toEqual(day);
    expect(r.added).toEqual([]);
  });
  it('by night it blends over two seconds, then rests; the clock is read once a minute', () => {
    const r = rig({ hour: 23 });
    const day = r.seen();
    const frames = r.run(10);
    expect(frames).toBeGreaterThanOrEqual(BLEND_S * 60 - 1);
    expect(frames).toBeLessThanOrEqual(BLEND_S * 60 + 2);
    const night = r.seen();
    expect(night).not.toEqual(day);
    expect(r.scene.api.lights.sky.getHex()).toBe(LOOKS.night.sky);
    expect(r.scene.api.glowMat.emissive.getHex()).toBe(LOOKS.night.glow);
    expect(r.scene.api.gateMat.emissive.getHex()).toBe(LOOKS.night.gate);
    const reads = r.clock.reads;
    expect(r.run(300)).toBe(0);
    expect(r.clock.reads - reads).toBeLessThanOrEqual(6);
    r.clock.date = at(12);
    r.run(70);
    expect(r.seen()).toEqual(day);
  });
  it('under reduced motion it snaps in one picture', () => {
    const r = rig({ hour: 23, reduced: true });
    expect(r.run(10)).toBe(1);
    expect(r.scene.api.lights.sky.getHex()).toBe(LOOKS.night.sky);
  });
  it('reads the clock again when the map comes back, and puts the day back when let go', () => {
    const r = rig({ hour: 12 });
    const day = r.seen();
    r.run(1);
    r.clock.date = at(23);
    r.f.attach?.();
    r.run(3);
    expect(r.seen()).not.toEqual(day);
    r.f.dispose?.();
    expect(r.seen()).toEqual(day);
  });
  it('never rebuilds or touches geometry', () => {
    const r = rig({ hour: 23 });
    r.scene.setOverview(true);
    const versions = () => [...r.scene.api.parts.values(), ...r.added].map((m) => `${m.geometry.uuid}:${m.geometry.attributes.position.version}`);
    r.run(0.1); for (let i = 0; i < 400; i++) r.scene.step(1 / 60);
    r.run(5);
    const was = versions();
    r.run(120);
    expect(versions()).toEqual(was);
  });
  it('the lighthouse lamp and the Snowville star shine too, also after the picture is built again', () => {
    flags(true);
    try {
      const r = rig({ hour: 23 });
      for (let n = 0; n < 2; n++) {
        for (const id of ['lighthouse:lamp', 'snowville:star']) expect(r.scene.api.parts.get(id)?.material, id).toBe(r.scene.api.glowMat);
        r.scene.setModel(r.model);
        r.f.update?.(r.model, /** @type {any} */ (full()));
      }
    } finally { flags(null); }
  });
  it('stays off under the board style', () => {
    const r = rig({ hour: 23, make: boardScene(null) });
    expect(r.f).toEqual({});
  });
  it('?hour= on the address shows that hour', () => {
    const had = globalThis.location;
    Object.defineProperty(globalThis, 'location', { value: { search: '?map=new&hour=22.5' }, configurable: true });
    try {
      const r = rig({ hour: 12, reduced: true });
      r.run(1);
      expect(r.scene.api.lights.sky.getHex()).toBe(LOOKS.night.sky);
    } finally { Object.defineProperty(globalThis, 'location', { value: had, configurable: true }); }
  });
});

describe('the stars', () => {
  afterEach(() => flags(null));
  it('are on the water, in one mesh, by night and far out only', () => {
    const spots = starSpots(COAST);
    expect(spots).toHaveLength(STARS);
    for (const s of spots) expect(inside(COAST, s.x, s.z)).toBe(false);
    expect(starSpots(COAST)).toEqual(spots); // the same sky every time
    const r = rig({ hour: 23 });
    r.run(3);
    expect(r.added).toEqual([]); // (close up: none yet)
    r.scene.setOverview(true);
    for (let i = 0; i < 400; i++) r.scene.step(1 / 60);
    r.run(1);
    expect(r.added).toHaveLength(1);
    const [stars] = r.added;
    expect(stars.visible).toBe(true);
    expect(stars.material.opacity).toBeCloseTo(1, 3);
    expect(stars.geometry.getAttribute('position').count / 3).toBe(STARS * 2);
    r.scene.setOverview(false);
    for (let i = 0; i < 400; i++) r.scene.step(1 / 60);
    expect(r.run(1)).toBe(1);
    expect(stars.visible).toBe(false);
    r.f.dispose?.();
    expect(r.added).toEqual([]);
  });
  it('fit under the map\'s triangle ceiling on top of every slice\'s allowance', () => {
    flags(true);
    const parts = [];
    const main = buildTerrain(walkMapModel(full(), CATALOG), parts).getAttribute('position').count / 3;
    const moving = parts.reduce((n, p) => n + p.geometry.getAttribute('position').count / 3, 0);
    const added = Object.values(MAP_TRI_ALLOWANCE).reduce((a, b) => a + b, 0);
    expect(main + moving + added + STARS * 2).toBeLessThanOrEqual(MAP_TRI_CEILING);
  });
});

describe('what lights up, and what it is made of', () => {
  afterEach(() => flags(null));
  it('every window and lantern is in the glowing mesh, none left in the land', () => {
    flags(true);
    const lit = new Soup();
    const land = buildTerrain(walkMapModel(full(), CATALOG), [], lit).getAttribute('color').array;
    for (const hex of [0xffe9a0, 0xffd36a, 0xfff2b0]) {
      const c = new Color(hex);
      let n = 0;
      for (let i = 0; i < land.length; i += 3) if (Math.abs(land[i] - c.r) < 1e-4 && Math.abs(land[i + 1] - c.g) < 1e-4 && Math.abs(land[i + 2] - c.b) < 1e-4) n++;
      expect(n, hex.toString(16)).toBe(0);
    }
  });
  it('uses only three.js classes start-up has, and nothing of the walks\' skies', () => {
    const src = readSource('src/worldwalk/life/daylight.js');
    expect(src.match(/import \{([^}]*)\} from 'three'/)?.[1].split(',').map((s) => s.trim())).toEqual(['Color', 'Mesh', 'MeshLambertMaterial']);
    expect(src).not.toMatch(/houseglow|\.\.\/\.\.\/world\//);
  });
});
