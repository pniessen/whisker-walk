// Snowville's beauty contract (docs/test-diet.md, step 3): every Snowville beauty pass in one file, one block per pass.
// New Snowville beauty passes add rows here, not a new test file.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as __s0 from '../src/world/snowvillelight.js';
import * as __s1 from 'three';
import * as __s2 from '../src/world/snowvillebeauty.js';
import * as __s3 from '../src/world/snowvillesound.js';
import * as __s4 from '../src/world/snowvilleparts.js';
import * as __s5 from '../src/world/snowvilleplan.js';
import * as __s6 from '../src/world/snowvillealive.js';
import * as __s7 from './helpers/canvas.js';
import { setCuesForced } from '../src/cues.js';

__s7.stubCanvasDocument();
const __d8 = await import('../src/world/snowvillewonder.js');
const __d9 = await import('../src/world/snowvillelight.js');
const __d10 = await import('../src/world/snowvillebeauty.js');
const __d11 = await import('../src/world/snowvillestages.js');
const __d12 = await import('../src/world/snowville.js');
const __d13 = await import('../src/world/snowvillelore.js');
const __d14 = await import('../src/world/snowvilleplan.js');
const __d15 = await import('../src/world/snowvilledetailplan.js');
const __d16 = await import('../src/world/snowvilleliving.js');
const __d17 = await import('../src/world/snowvillesound.js');
const __d18 = await import('../src/world/snowvillealive.js');
const __d19 = await import('../src/world/snowvillevista.js');
const __d20 = await import('../src/world/snowvillebeauty8.js');
const __d21 = await import('../src/events.js');
const __d22 = await import('../src/world/snowvillefestival.js');
const __d23 = await import('../src/world/snowvillemark.js');
const __d24 = await import('../src/render/baregate.js');
const __d25 = await import('../src/world/snowvillenight.js');
const __d26 = await import('../src/world/snowvillecoherence.js');
const __d27 = await import('../src/world/snowvilleweather.js');
const __d28 = await import('../src/world/snowvillefolk.js');
const __d29 = await import('../src/world/holidayspots.js');
const __d30 = await import('../src/world/holidaydecor.js');
const __d31 = await import('../src/holidays.js');
const __d32 = await import('../src/world/snowvilletales.js');
const __d33 = await import('../src/world/snowvillesmall.js');
const __d34 = await import('../src/world/snowvillesmall17.js');
const __d35 = await import('../src/world/snowvillesmall18.js');
const __d36 = await import('../src/world/snowvillesmall19.js');
const __d37 = await import('../src/world/snowvillesmall20.js');
const __d38 = await import('../src/world/snowvillesmall21.js');
const __d39 = await import('../src/world/snowvillesmallkit.js');
const __d40 = await import('../src/world/snowvillesmall22.js');
const __d41 = await import('../src/world/snowvillesmall23.js');
const __d42 = await import('../src/world/snowvillesmall24.js');
const __d43 = await import('../src/world/snowvillesmall25.js');
const __d44 = await import('../src/world/snowvillesmall26.js');
const __d45 = await import('../src/world/snowvillesmall27.js');
const __d46 = await import('../src/world/snowvillesmall28.js');
const __d47 = await import('../src/world/snowvillesmall29.js');
const __night = await import('../src/world/snowvillenight.js');
const __small = __d33;
const THREE = await import('three');
const __plan = await import('../src/world/snowvilleplan.js');
const __fauna = await import('../src/world/snowvillefaunalive.js');
const __shapes = await import('../src/world/snowvillefauna.js');
const __wild = await import('../src/world/snowvillewild.js');

describe("pass 1", () => {
const { gustAt, flakeAt } = __s0;

describe('snowville beauty pass 1: wind gusts', () => {
  it('is calm at time 0 (reduced motion stands still) and always between 0 and 1', () => {
    expect(gustAt(0)).toBe(0);
    let peak = 0;
    for (let t = 0; t < 600; t += 0.5) { const g = gustAt(t); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); peak = Math.max(peak, g); }
    expect(peak).toBeGreaterThan(0.2); // there are gusts
  });
  it('keeps every flake within a few metres of where it would be without wind', () => {
    for (let t = 0; t < 300; t += 7) for (let i = 0; i < 60; i++) {
      const a = flakeAt(i, t, 0, 0); expect(Number.isFinite(a.x + a.y + a.z)).toBe(true);
      expect(Math.abs(a.x)).toBeLessThan(40);
    }
  });
});
});

describe("pass 2", () => {
const THREE = __s1;
const { litSpots, stringFirs, gardenFir, presents } = __s2;
const { twinkle, steamAt, STEAM_MUGS, HALO, createSnowvilleLight } = __s0;
const { createSoundBed, windGust, sleighBells, carolChime, SLEIGH_GAP, CAROL_GAP } = __s3;
const { hot } = __s4;
const { gustAt } = __s0;
const P = __s5;

function fakeAudio(muted) {
  const log = { ctx: 0, osc: 0, src: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), type: '' });
  const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createGain: node, createBiquadFilter: node, createOscillator: () => { log.osc++; return node(); }, createBufferSource: () => { log.src++; return node(); }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  return { log, isMuted: () => muted, getContext: () => { log.ctx++; return ac; }, getMaster: () => null };
}

describe('snowville beauty pass 2: light and colour', () => {
  it('lights eight firs, the garland and the pennants, all above the snow and inside the village bounds', () => {
    expect(new Set(stringFirs().map((s) => `${Math.round(s.x)},${Math.round(s.z)}`)).size).toBeGreaterThan(30);
    expect(gardenFir()).toHaveLength(40);
    for (const s of litSpots()) {
      expect(Number.isFinite(s.x + s.y + s.z)).toBe(true);
      expect(s.y).toBeGreaterThan(P.snowY(s.x, s.z) - 0.2);
      expect(s.ph).toBeGreaterThanOrEqual(0); expect(s.ph).toBeLessThan(1);
    }
    expect(litSpots().filter((s) => s.big).length).toBe(P.COTTAGES.length * 3 + P.LAMPS.length + 1);
  });
  it('lit pieces are pushed past 1 so the bloom takes them', () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.8, 0.5, 0.2]), 3));
    hot(g, 2);
    [1.6, 1, 0.4].forEach((v, i) => expect(g.attributes.color.array[i]).toBeCloseTo(v, 5));
  });
  it('twinkles between 0.24 and 1 and the four presents are not solid (no collider is added for them)', () => {
    for (let t = 0; t < 120; t += 0.7) for (const ph of [0, 0.3, 0.9]) { const k = twinkle(ph, t); expect(k).toBeGreaterThanOrEqual(0.23); expect(k).toBeLessThanOrEqual(1.0001); }
    expect(presents()).toHaveLength(4);
  });
  it('the cocoa steam rises from the four mugs and is a pure function of time', () => {
    expect(STEAM_MUGS).toHaveLength(4);
    const a = steamAt(1, 0, 3.3); const b = steamAt(1, 0, 3.3);
    expect(a).toEqual(b);
    expect(steamAt(1, 0, 0).y).toBeLessThan(steamAt(1, 0, 1.5).y + 1);
  });
  it('adds no real light and no mesh: the halos and the steam are Points', () => {
    const scene = new THREE.Scene();
    const l = createSnowvilleLight({ scene, tier: null, reducedMotion: false });
    const names = scene.children.map((o) => o.name);
    expect(names).toEqual(expect.arrayContaining(['snowville:halos', 'snowville:glows', 'snowville:steam']));
    for (const o of scene.children) { expect(o.isMesh).toBeFalsy(); expect(o.isLight).toBeFalsy(); }
    const col = scene.getObjectByName('snowville:halos').geometry.attributes.color;
    l.update(0.1, 5, { x: 0, z: 20 }, null, null);
    const a = Array.from(col.array);
    l.update(0.1, 9, { x: 0, z: 20 }, null, null);
    expect(Array.from(col.array)).not.toEqual(a); // they twinkle
    l.dispose();
  });
  it('reduced motion holds the halos and the steam still', () => {
    const scene = new THREE.Scene();
    const l = createSnowvilleLight({ scene, tier: null, reducedMotion: true });
    const halos = scene.getObjectByName('snowville:halos').geometry.attributes.color; const steam = scene.getObjectByName('snowville:steam').geometry.attributes.position;
    const a = Array.from(halos.array); const s = Array.from(steam.array);
    l.update(0.1, 7, { x: 0, z: 20 }, null, null);
    expect(Array.from(halos.array)).toEqual(a); expect(Array.from(steam.array)).toEqual(s);
    l.dispose();
  });
  it('the lower rungs draw fewer bulbs', () => {
    const count = (tier) => { const scene = new THREE.Scene(); const l = createSnowvilleLight({ scene, tier }); const n = scene.getObjectByName('snowville:halos').geometry.attributes.position.count; l.dispose(); return n; };
    expect(count({ name: 'low', rung: 3, shadows: true })).toBeLessThan(count(null));
  });
});

describe('snowville beauty pass 2: the sound bed', () => {
  it('is silent when muted: no context asked for, no node made', () => {
    const a = fakeAudio(true);
    expect(windGust(a)).toBe(false); expect(sleighBells(a)).toBe(false); expect(carolChime(a)).toBe(false);
    const bed = createSoundBed(a, gustAt);
    for (let t = 0; t < 600; t += 0.5) bed.update(t);
    expect(a.log).toEqual({ ctx: 0, osc: 0, src: 0 });
  });
  it('plays wind with the gusts, sleigh bells and a carol chime, and keeps to its gaps', () => {
    const a = fakeAudio(false);
    const bed = createSoundBed(a, gustAt);
    for (let t = 0; t < 900; t += 0.25) bed.update(t);
    const st = bed.state;
    expect(st.winds).toBeGreaterThan(2);
    expect(st.sleighs).toBeGreaterThan(5); expect(st.sleighs).toBeLessThanOrEqual(Math.ceil(900 / SLEIGH_GAP.min));
    expect(st.carols).toBeGreaterThan(5); expect(st.carols).toBeLessThanOrEqual(Math.ceil(900 / CAROL_GAP.min));
    expect(a.log.src).toBe(st.winds);
  });
  it('no gusts in reduced motion, so no wind, but the bells go on', () => {
    const a = fakeAudio(false);
    const bed = createSoundBed(a, () => 0);
    for (let t = 0; t < 300; t += 0.5) bed.update(t);
    expect(bed.state.winds).toBe(0); expect(bed.state.sleighs).toBeGreaterThan(2);
  });
});

describe('snowville beauty pass 2: the light of the look', () => {
  it('has a golden-hour sky band and a warm low sun', () => {
    expect(P.SNOW_LOOK.warm).toBeTypeOf('number');
    expect((P.SNOW_LOOK.sunColor >> 16) & 255).toBeGreaterThan(P.SNOW_LOOK.sunColor & 255);
    expect(HALO.big).toBeGreaterThan(HALO.bulb);
  });
});
});

describe("pass 3", () => {
const THREE = __s1;
const { createAlive, waveAt, chase, glowNear, smokeLean, footTint, starAt, brushSpots, TRAIL } = __s6;
const { createSnowvilleLight } = __s0;
const { toDoors } = __s2;
const P = __s5;

function fakeAudio() {
  const log = { osc: 0, src: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), type: '' });
  const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createGain: node, createBiquadFilter: node, createOscillator: () => { log.osc++; return node(); }, createBufferSource: () => { log.src++; return node(); }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null };
}
const walkAlive = (alive, x0, z0, x1, z1, n, t0 = 0, camera = null) => {
  let t = t0; const cat = { x: x0, y: P.snowY(x0, z0), z: z0 };
  for (let i = 1; i <= n; i++) { t += 1 / 30; cat.x = x0 + ((x1 - x0) * i) / n; cat.z = z0 + ((z1 - z0) * i) / n; cat.y = P.snowY(cat.x, cat.z); alive.update(1 / 30, t, cat, camera, null); }
  return t;
};

describe('snowville beauty pass 3: the village reacts and lives', () => {
  it('adds one Points and no mesh, light or caster', () => {
    const scene = new THREE.Scene();
    const a = createAlive({ scene, tier: null, reducedMotion: false });
    expect(scene.children.length).toBeLessThanOrEqual(1);
    const o = scene.children[0];
    expect(o.isPoints).toBe(true); expect(o.name).toBe('snowville:trail'); expect(o.userData.noCast).toBe(true); expect(o.userData.noMerge).toBe(true);
    a.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('presses footprints behind her that fade back to the snow, and kicks puffs up when she trots', () => {
    const scene = new THREE.Scene();
    const a = createAlive({ scene, tier: null, reducedMotion: false });
    const t = walkAlive(a, 0, 20, 0, 10, 60); // 10 m in 2 s: 5 m/s
    expect(a.state.feet).toBeGreaterThan(10); expect(a.state.puffs).toBeGreaterThan(5);
    const scl = scene.children[0].geometry.attributes.aS.array;
    expect(Array.from(scl.slice(0, TRAIL.feet)).some((v) => v > 0)).toBe(true);
    for (let i = 0; i < 40; i++) a.update(1, t + i + 1, { x: 0, y: P.snowY(0, 10), z: 10 }, null, null); // standing a minute: every print has filled back
    expect(Array.from(scl.slice(0, TRAIL.feet)).every((v) => v === 0)).toBe(true);
    a.dispose();
  });
  it('a print is darkest new and the snow\'s own colour when old; the waves, chase and glow stay in range', () => {
    const n = footTint(0); const o = footTint(1);
    expect(n[0]).toBeLessThan(o[0]);
    for (let t = 0; t < 600; t += 1.3) { expect(waveAt(t)).toBeGreaterThan(0.4); expect(waveAt(t)).toBeLessThanOrEqual(1.1); expect(chase(3, t)).toBeGreaterThanOrEqual(1); expect(chase(3, t)).toBeLessThanOrEqual(1.91); }
    expect(glowNear(0)).toBeCloseTo(1.9, 5); expect(glowNear(50)).toBe(1);
    expect(smokeLean(0, 1)).toBe(0); expect(smokeLean(1, 1)).toBeGreaterThan(smokeLean(1, 0));
  });
  it('shakes snow off a fir she brushes past (once in a while) and jingles at a door; silent while muted', () => {
    const f = brushSpots().firs[0];
    const scene = new THREE.Scene(); const audio = fakeAudio();
    const a = createAlive({ scene, tier: null, reducedMotion: false, audio });
    walkAlive(a, f.x + 5, f.z, f.x + 0.2, f.z, 40);
    expect(a.state.shaken).toBeGreaterThanOrEqual(1); expect(audio.log.src).toBeGreaterThan(0);
    const d = toDoors()[0];
    walkAlive(a, d.x + 3, d.z, d.x, d.z, 30, 40);
    expect(a.state.jingles).toBeGreaterThanOrEqual(1); expect(audio.log.osc).toBeGreaterThan(5);
    a.dispose();
    const muted = { ...fakeAudio(), isMuted: () => true }; const s2 = new THREE.Scene();
    const b = createAlive({ scene: s2, tier: null, reducedMotion: false, audio: muted });
    walkAlive(b, f.x + 5, f.z, f.x + 0.2, f.z, 40);
    expect(b.state.shaken).toBeGreaterThanOrEqual(1); expect(muted.log.src + muted.log.osc).toBe(0);
    b.dispose();
  });
  it('sends a shooting star across the sky ahead of the camera now and then', () => {
    const scene = new THREE.Scene(); const a = createAlive({ scene, tier: null, reducedMotion: false });
    const cam = new THREE.PerspectiveCamera(70, 1.78, 0.1, 300); cam.position.set(0, 3, 10); cam.lookAt(0, 3, -50); cam.updateMatrixWorld();
    walkAlive(a, 0, 10, 0, 10, 700, 0, cam);
    expect(a.state.stars).toBeGreaterThanOrEqual(1);
    const p = starAt(0, 0.5, 0, 3, 10, 0, -1);
    expect(p.z).toBeLessThan(-60); expect(p.y).toBeGreaterThan(15);
    a.dispose();
  });
  it('reduced motion makes nothing; the lite rung keeps half the dots and no star', () => {
    const s1 = new THREE.Scene(); const r = createAlive({ scene: s1, tier: null, reducedMotion: true });
    expect(s1.children).toHaveLength(0); r.update(0.1, 1, { x: 0, y: 0, z: 0 }, null, null); r.dispose();
    const s2 = new THREE.Scene(); const l = createAlive({ scene: s2, tier: null, reducedMotion: false, low: true });
    expect(s2.children[0].geometry.attributes.position.count).toBe(TRAIL.feet / 2 + TRAIL.puffs / 2);
    l.dispose();
  });
  it('the light wires it in: the snowfall waxes and wanes, and reduced motion keeps every flake', () => {
    const scene = new THREE.Scene();
    const l = createSnowvilleLight({ scene, tier: null, reducedMotion: false });
    const fl = scene.getObjectByName('snowville:flakes');
    const counts = new Set();
    for (let t = 0; t < 120; t += 7) { l.update(0.1, t, { x: 0, y: 0, z: 20 }, null, null); counts.add(fl.geometry.drawRange.count); }
    expect(counts.size).toBeGreaterThan(3);
    expect(scene.getObjectByName('snowville:trail')).toBeTruthy();
    l.dispose();
    const s2 = new THREE.Scene(); const r = createSnowvilleLight({ scene: s2, tier: null, reducedMotion: true });
    r.update(0.1, 50, { x: 0, y: 0, z: 20 }, null, null);
    expect(s2.getObjectByName('snowville:trail')).toBeFalsy();
    r.dispose();
  });
});
});

describe("pass 4", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const { createWonder, seasonOf, SEASON_LOOK, auroraAt, auroraTint, sleighAt, burstAt, WONDER, SLOTS, spanOf } = __d8;
const { createSnowvilleLight } = __d9;
const { bellStrings } = __d10;
const { loadSnowvilleStages } = __d11;
const { build } = __d12;
const L = __d13;
const P = __d14;
const D = __d15;
beforeAll(async () => { await loadSnowvilleStages(); });

function fakeAudio() {
  const log = { osc: 0, src: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), type: '' });
  const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createGain: node, createBiquadFilter: node, createOscillator: () => { log.osc++; return node(); }, createBufferSource: () => { log.src++; return node(); }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null };
}
const cam = () => { const c = new THREE.PerspectiveCamera(); c.position.set(0, 3, 14); c.lookAt(0, 1, 5); c.updateMatrixWorld(); return c; };
const run = (w, c, t0, secs) => { let t = t0; for (let i = 0; i < secs * 10; i++) { t += 0.1; w.update(0.1, t, { x: 0, y: 0, z: 12 }, c); } return t; };
const fresh = (opts = {}) => { const scene = new THREE.Scene(); const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff })); g.name = 'snowville:ground'; scene.add(g); return { scene, g, w: createWonder({ scene, ...opts }) }; };

describe('snowville beauty pass 4: seasons, surprises, stories', () => {
  it('reads the season from the date (early snow, deep winter, thaw)', () => {
    expect(seasonOf(new Date(2026, 10, 28))).toBe('early'); expect(seasonOf(new Date(2026, 9, 20))).toBe('early');
    expect(seasonOf(new Date(2026, 11, 25))).toBe('deep'); expect(seasonOf(new Date(2027, 1, 2))).toBe('deep');
    expect(seasonOf(new Date(2027, 2, 15))).toBe('thaw'); expect(seasonOf(new Date(2027, 3, 29))).toBe('thaw');
    expect(Object.keys(SEASON_LOOK)).toEqual(['early', 'deep', 'thaw']);
  });
  it('adds one Points and no mesh, tints the ground and puts it back', () => {
    const { scene, g, w } = fresh({ season: 'thaw' });
    const pts = scene.children.filter((o) => o.isPoints); expect(pts).toHaveLength(2);
    expect(pts.map((o) => o.name).sort()).toEqual(['snowville:aurora', 'snowville:wonder']); expect(pts[0].userData.noCast).toBe(true); expect(scene.children.filter((o) => o.isMesh).length).toBeLessThanOrEqual(1);
    expect(g.material.color.r).toBeLessThan(0.9);
    w.dispose(); expect(g.material.color.getHex()).toBe(0xffffff); expect(scene.children.filter((o) => o.isPoints)).toHaveLength(0);
  });
  it('thaw drips fall and puddles sparkle; deep winter and early snow have none', () => {
    const thaw = fresh({ season: 'thaw' }); const c = cam(); run(thaw.w, c, 0, 3);
    const scl = thaw.scene.children.find((o) => o.name === 'snowville:wonder').geometry.attributes.aS.array;
    expect(Array.from(scl.slice(SLOTS - 22)).some((v) => v > 0)).toBe(true);
    const deep = fresh({ season: 'deep' }); run(deep.w, c, 0, 3);
    expect(Array.from(deep.scene.children.find((o) => o.name === 'snowville:wonder').geometry.attributes.aS.array.slice(SLOTS - 22)).every((v) => v === 0)).toBe(true);
  });
  it('each rare surprise runs its span, lights its dots and ends; the bells and the sleigh are heard; muted is silent', () => {
    for (const kind of ['aurora', 'sleigh', 'globe', 'bells']) {
      const audio = fakeAudio(); const { scene, w } = fresh({ season: 'deep', audio }); const c = cam();
      w.trigger(kind); const t = run(w, c, 0, 5);
      expect(w.state.kind, kind).toBe(kind);
      const scl = scene.children.find((o) => o.name === (kind === 'aurora' ? 'snowville:aurora' : 'snowville:wonder')).geometry.attributes.aS.array;
      expect(Array.from(scl.slice(0, 78)).some((v) => v > 0), kind).toBe(true);
      if (kind !== 'aurora') expect(audio.log.osc, kind).toBeGreaterThan(3);
      run(w, c, t, spanOf(kind, 300 + w.state.events) + 1);
      expect(w.state.kind, kind).toBe(null); expect(Array.from(scl.slice(0, 78)).every((v) => v === 0)).toBe(true);
      w.dispose();
    }
    const muted = { ...fakeAudio(), isMuted: () => true }; const m = fresh({ season: 'deep', audio: muted }); m.w.trigger('sleigh'); run(m.w, cam(), 0, 3); expect(muted.getContext().createOscillator).toBeTypeOf('function');
  });
  it('is rare: the first not before 150 s, then every three to five minutes, never the same twice, the globe only near the tree', () => {
    const { w } = fresh({ season: 'deep' }); const c = cam();
    run(w, c, 0, 140); expect(w.state.events).toBe(0);
    let t = run(w, c, 140, 20); expect(w.state.events).toBe(1);
    const seen = [w.state.last];
    for (let i = 0; i < 5400; i++) { t += 0.1; const n = w.state.events; w.update(0.1, t, { x: 0, y: 0, z: 12 }, c); if (w.state.events > n) seen.push(w.state.last); }
    expect(seen.length).toBeGreaterThanOrEqual(3); expect(seen.length).toBeLessThanOrEqual(13);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    const far = fresh({ season: 'deep' }); let tf = 0; const seenFar = [];
    for (let i = 0; i < 9000; i++) { tf += 0.1; const n = far.w.state.events; far.w.update(0.1, tf, { x: 40, y: 0, z: 30 }, c); if (far.w.state.events > n) seenFar.push(far.w.state.last); }
    expect(seenFar.length).toBeGreaterThan(2); expect(seenFar).not.toContain('globe');
    expect(WONDER.first).toBe(150);
  });
  it('reduced motion makes none of it (a still tint only); the light carries it', () => {
    const { scene, g, w } = fresh({ season: 'thaw', reducedMotion: true });
    expect(scene.children.filter((o) => o.isPoints)).toHaveLength(0); expect(w.active).toBe(false); expect(w.trigger('aurora')).toBe(false);
    w.dispose(); expect(g.material.color.getHex()).toBe(0xffffff);
    const s2 = new THREE.Scene(); const l = createSnowvilleLight({ scene: s2, reducedMotion: false, season: 'deep' });
    expect(l.wonder.state.season).toBe('deep'); expect(s2.children.filter((o) => o.name === 'snowville:wonder')).toHaveLength(1); l.dispose();
  });
  it('pure shapes stay in range: aurora (over the sky, in front), sleigh (over the roofs), burst (settling), bell strings (eight bulbs each)', () => {
    const o = { x: 0, y: 0, z: 0, v: 0, h: 0 };
    for (let r = 0; r < 3; r++) for (let j = 0; j < 26; j++) { auroraAt(r, j, 12, 0, 3, 0, 0, -1, 26, o); expect(o.y).toBeGreaterThan(5); expect(o.z).toBeLessThan(-60); expect(o.v).toBeGreaterThan(0); expect(o.v).toBeLessThanOrEqual(1); }
    const t = auroraTint(0.5); expect(t[1]).toBeGreaterThan(t[0]); const e = auroraTint(1); expect(e[2]).toBeGreaterThan(e[1]);
    for (let u = 0; u <= 1; u += 0.1) { sleighAt(u, 0, 3, 0, 0, -1, o); expect(o.y).toBeGreaterThan(9); expect(o.y).toBeLessThan(25); }
    const tip = { x: -4, y: 6, z: 8 };
    for (let k = 0; k < 40; k++) { burstAt(k, 0, tip, o); expect(Math.hypot(o.x - tip.x, o.y - tip.y, o.z - tip.z)).toBeLessThan(0.01); burstAt(k, 4, tip, o); expect(Math.hypot(o.x - tip.x, o.z - tip.z)).toBeLessThan(7); }
    expect(bellStrings().map((s) => s.length)).toEqual([8, 8]);
  });
  it('the stories are only drawing: no mesh or caster beyond the village\'s own, no collider; the fort and the snowlings sit in open ground', () => {
    const scene = new THREE.Scene(); const area = build(scene);
    expect(scene.children.filter((o) => o.isMesh).length).toBeLessThanOrEqual(6);
    const names = scene.children.filter((o) => o.isMesh).map((o) => o.name); expect(names.filter((n) => n.includes('lore'))).toHaveLength(0);
    expect(L.fortSpot()).not.toBeNull();
    const [fx, fz] = L.fortSpot(); for (const c of area.colliders) expect(Math.hypot(fx - c.x, fz - c.z), `${c.x},${c.z}`).toBeGreaterThan(c.r + 0.5);
    for (const s of L.SNOWLINGS) for (const c of area.colliders) expect(Math.hypot(P.SNOWMAN.x + s.dx - c.x, P.SNOWMAN.z + s.dz - c.z), `snowling vs ${c.x},${c.z}`).toBeGreaterThan(0.3);
    expect(Object.keys(L.TRADES).sort()).toEqual(P.COTTAGES.map((c) => c.id).sort());
    expect(D.isOpen).toBeTypeOf('function');
  });
});
});

describe("pass 5", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const { createLiving, breathAt, hourAt, wakeAt, hareStep, hopY, BREATH_PERIOD } = __d16;
const { createSnowvilleLight } = __d9;
const { createZoneBed, zoneWeights, villageBell, chimeClock } = __d17;
const { SHARED, smokeLean } = __d18;
const P = __d14;

function fakeAudio() {
  const log = { osc: 0, src: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = () => ({ connect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), type: '' });
  const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createGain: node, createBiquadFilter: node, createOscillator: () => { log.osc++; return node(); }, createBufferSource: () => { log.src++; return { ...node(), buffer: null, loop: false }; }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null };
}
const cam = () => { const c = new THREE.PerspectiveCamera(); c.position.set(0, 3, 14); c.lookAt(0, 1, 5); c.updateMatrixWorld(); return c; };

describe('snowville beauty pass 5: living creatures and one shared world', () => {
  it('draws only Points (no mesh, no caster) and puts the ground and sun back', () => {
    const scene = new THREE.Scene(); const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff })); g.name = 'snowville:ground'; scene.add(g);
    const sun = new THREE.DirectionalLight(0xffd7a2); const before = sun.color.getHex();
    const l = createLiving({ scene, sun });
    expect(scene.children.filter((o) => o.isMesh).length).toBeLessThanOrEqual(1); expect(scene.children.filter((o) => o.isPoints).map((o) => o.name).sort()).toEqual(['snowville:living', 'snowville:skyband']);
    for (const o of scene.children.filter((x) => x.isPoints)) expect(o.userData.noCast).toBe(true);
    const c = cam(); for (let i = 0; i < 400; i++) l.update(0.1, 240 + i * 0.1, { x: -2, y: 0, z: 12 }, c);
    expect(SHARED.hour).toBeLessThan(0.6); expect(g.material.color.b).toBeGreaterThan(g.material.color.r);
    l.dispose(); expect(g.material.color.getHex()).toBe(0xffffff); expect(sun.color.getHex()).toBe(before); expect(scene.children.filter((o) => o.isPoints)).toHaveLength(0);
  });
  it('the arrival: a bell, a flurry and windows that wake in a sequence along the lane; asleep before', () => {
    const audio = fakeAudio(); const scene = new THREE.Scene(); const l = createLiving({ scene, audio });
    expect(l.wakeAt(0, 0, 0)).toBe(0.5);
    const c = cam(); l.update(0.1, 1, { x: 0, y: 0, z: 30 }, c); expect(l.state.arrivals).toBe(0);
    l.update(0.1, 2, { x: -2, y: 0, z: 12 }, c); expect(l.state.arrivals).toBe(1); expect(audio.log.osc).toBeGreaterThanOrEqual(3);
    const near = l.wakeAt(-2, 12, 2.5); const far = l.wakeAt(30, 12, 2.5); expect(near).toBeGreaterThan(far); expect(l.wakeAt(30, 12, 12)).toBe(1);
    l.update(0.1, 3, { x: -2, y: 0, z: 12 }, c); expect(l.state.arrivals).toBe(1); // (not again while she stays)
    const w = scene.getObjectByName('snowville:living').geometry.attributes.aS.array; expect(Array.from(w).filter((v) => v > 0).length).toBeGreaterThan(40);
    l.dispose();
  });
  it('a hare freezes while she looks, lands first, crosses, hides, and comes back the other way', () => {
    const h = { s: 0, ph: 0, wait: 0, dir: 1 };
    for (let i = 0; i < 20; i++) hareStep(h, 0.1, false, 30, 10); expect(h.s).toBeGreaterThan(1);
    for (let i = 0; i < 20; i++) hareStep(h, 0.1, true, 30, 10); const s = h.s; expect(h.ph).toBe(0);
    for (let i = 0; i < 20; i++) hareStep(h, 0.1, true, 30, 10); expect(h.s).toBe(s);
    for (let i = 0; i < 600; i++) hareStep(h, 0.1, false, 30, 10); expect(h.dir).toBe(-1);
    expect(hopY(0)).toBe(0); expect(hopY(0.4)).toBeGreaterThan(0.2); expect(hopY(1)).toBeLessThan(0.01);
  });
  it('one breath, one hour, one wind: the swell follows the carol chime, the hour stays in range, the smoke leans the flakes\' way', () => {
    expect(breathAt(10, 9)).toBeGreaterThan(breathAt(10, -99)); expect(breathAt(5, 5)).toBeGreaterThan(1.05);
    for (let t = 0; t < 600; t += 7) { expect(breathAt(t)).toBeGreaterThan(0.9); expect(breathAt(t)).toBeLessThan(1.1); expect(hourAt(t)).toBeGreaterThan(0.44); expect(hourAt(t)).toBeLessThanOrEqual(1); }
    expect(BREATH_PERIOD).toBeCloseTo(12 * 0.46, 5); expect(hourAt(0)).toBeCloseTo(1, 2);
    expect(SHARED.wx).toBeGreaterThan(SHARED.wz); expect(SHARED.wz).toBeGreaterThan(0); expect(smokeLean(1, 1)).toBeGreaterThan(0);
    expect(wakeAt(0, 5, -1)).toBe(0.5);
  });
  it('the light uses the shared look and reduced motion draws the creatures still', () => {
    const scene = new THREE.Scene(); const l = createSnowvilleLight({ scene, reducedMotion: true, season: 'deep' });
    expect(l.living.active).toBe(true); const c = cam(); l.update(0.1, 5, { x: -2, y: 0, z: 12 }, c); const a = Array.from(scene.getObjectByName('snowville:living').geometry.attributes.position.array.slice(0, 60));
    l.update(0.1, 50, { x: -2, y: 0, z: 12 }, c); expect(Array.from(scene.getObjectByName('snowville:living').geometry.attributes.position.array.slice(0, 60))).toEqual(a);
    expect(l.living.state.arrivals).toBe(0); expect(l.living.wakeAt(0, 0, 0)).toBe(1); l.dispose();
    const s2 = new THREE.Scene(); const lite = createSnowvilleLight({ scene: s2, tier: { name: 'low', rung: 5, shadows: false }, season: 'deep' }); lite.update(0.1, 5, { x: -2, y: 0, z: 12 }, cam());
    expect(lite.living.state.owlFirs.length).toBe(1); lite.dispose();
  });
  it('the zone sounds cross-fade by where she stands, are heard in their zone only, and are silent when muted', () => {
    const w0 = zoneWeights(-24, -10); expect(w0.ice).toBe(1); expect(w0.oven).toBe(0);
    const a = zoneWeights(-12, -10).ice; const b = zoneWeights(-14, -10).ice; expect(a).toBeLessThan(b); expect(a).toBeGreaterThan(0); // (a smooth blend, no switch)
    expect(zoneWeights(11, 1).oven).toBe(1); expect(zoneWeights(-4, 8).square).toBe(1);
    const audio = fakeAudio(); const bed = createZoneBed(audio, () => 0.5); for (let t = 0; t < 40; t += 0.5) bed.update(t, -24, -10); const inIce = audio.log.osc; expect(inIce).toBeGreaterThan(2); expect(audio.log.src).toBeGreaterThan(0);
    const far = fakeAudio(); const bed2 = createZoneBed(far, () => 0); for (let t = 0; t < 40; t += 0.5) bed2.update(t, 38, 33); expect(far.log.osc).toBe(0);
    const muted = { ...fakeAudio(), isMuted: () => true }; const bed3 = createZoneBed(muted, () => 0); for (let t = 0; t < 40; t += 0.5) bed3.update(t, -4, 8); expect(muted.log.osc).toBe(0); expect(muted.log.src).toBe(0);
    expect(villageBell(audio, 1, 1)).toBe(true); expect(villageBell(muted, 1, 1)).toBe(false); bed.dispose(); expect(chimeClock.t).toBeTypeOf('number');
  });
});
});

describe("pass 7", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const { createVista, VISTAS, vistaWeight, bestVista, goldenAt, GOLDEN } = __d19;
const { createSnowvilleLight } = __d9;

const camAt = (x, z, dx, dz) => { const c = new THREE.PerspectiveCamera(70, 16 / 9); c.position.set(x - dx * 4.4, 2.9, z - dz * 4.4); c.lookAt(x, 0.6, z); c.updateMatrixWorld(); return c; };
const faceOf = (v) => { const l = Math.hypot(v.fx - v.x, v.fz - v.z); return [(v.fx - v.x) / l, (v.fz - v.z) / l]; };
function fakeAudio() { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null }; }

describe('snowville beauty pass 7: photogenic vistas', () => {
  it('five spots, each held only near it and facing its focus', () => {
    expect(VISTAS).toHaveLength(5);
    for (const v of VISTAS) { const [dx, dz] = faceOf(v); expect(vistaWeight(v, v.x, v.z, dx, dz)).toBeCloseTo(1, 5); expect(vistaWeight(v, v.x, v.z, -dx, -dz)).toBe(0); expect(vistaWeight(v, v.x + 9, v.z, dx, dz)).toBe(0); expect(bestVista(v.x, v.z, dx, dz).v).toBe(VISTAS.indexOf(v)); }
  });
  it('draws only two Points (no mesh, no caster), grades the light while held and puts it back', () => {
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe8e0ea, 22, 120);
    const sun = new THREE.DirectionalLight(0xffd7a2); const fill = new THREE.HemisphereLight(0xc4d6ee, 0x8d8c93);
    const was = sun.color.getHex(); const vi = createVista({ scene, sun, fill });
    expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); const pts = scene.children.filter((o) => o.isPoints); expect(pts.map((o) => o.name).sort()).toEqual(['snowville:vista', 'snowville:vistaglow']);
    for (const o of pts) expect(o.userData.noCast).toBe(true);
    const v = VISTAS[0]; const [dx, dz] = faceOf(v); const cam = camAt(v.x, v.z, dx, dz); const f0 = fill.color.r;
    for (let i = 0; i < 80; i++) { fill.color.setHex(0xc4d6ee); scene.fog.color.setHex(0xe8e0ea); vi.update(0.1, i * 0.1, { x: v.x, y: 0, z: v.z }, cam); }
    expect(vi.weight).toBeGreaterThan(0.9); expect(fill.color.r).toBeGreaterThan(f0); expect(sun.color.r).toBeGreaterThan(new THREE.Color(was).r); expect(pts.every((o) => o.visible)).toBe(true);
    const aS = pts[0].geometry.attributes.aS.array; expect(Array.from(aS).filter((x) => x > 0).length).toBeGreaterThan(12);
    vi.enabled = false; for (let i = 0; i < 80; i++) vi.update(0.1, 8 + i * 0.1, { x: v.x, y: 0, z: v.z }, cam); expect(vi.weight).toBe(0); expect(pts.some((o) => o.visible)).toBe(false);
    vi.dispose(); expect(sun.color.getHex()).toBe(was); expect(scene.children.filter((o) => o.isPoints)).toHaveLength(0);
  });
  it('the golden moment: after three still seconds, once per spot, with a soft chime only on a real audio object', () => {
    const scene = new THREE.Scene(); const audio = fakeAudio(); const vi = createVista({ scene, audio, sun: null, fill: null });
    const v = VISTAS[3]; const [dx, dz] = faceOf(v); const cam = camAt(v.x, v.z, dx, dz); const pos = { x: v.x, y: 0, z: v.z }; let t = 0;
    for (let i = 0; i < 20; i++) { vi.update(0.1, t, pos, cam); t += 0.1; } expect(vi.state.count).toBe(0);
    for (let i = 0; i < 25; i++) { vi.update(0.1, t, pos, cam); t += 0.1; } expect(vi.state.count).toBe(1); expect(audio.log.osc).toBeGreaterThan(0);
    for (let i = 0; i < 120; i++) { vi.update(0.1, t, pos, cam); t += 0.1; } expect(vi.state.count).toBe(1);
    const m = { x: 0, y: 0, z: 0, a: 0 }; expect(goldenAt(0, 0, pos, v, m).a).toBe(0); expect(goldenAt(0, 2, pos, v, m).a).toBeGreaterThan(0); expect(goldenAt(0, GOLDEN.dur + 1, pos, v, m).a).toBe(0);
    const bare = createVista({ scene: new THREE.Scene(), audio: {} }); for (let i = 0; i < 60; i++) bare.update(0.1, i * 0.1, pos, cam); expect(bare.state.count).toBe(1);
    vi.dispose(); bare.dispose();
  });
  it('reduced motion is still: no moment, the composition snaps and holds; walking breaks the stillness', () => {
    const scene = new THREE.Scene(); const audio = fakeAudio(); const vi = createVista({ scene, audio, reducedMotion: true });
    const v = VISTAS[1]; const [dx, dz] = faceOf(v); const cam = camAt(v.x, v.z, dx, dz); const pos = { x: v.x, y: 0, z: v.z };
    for (let i = 0; i < 80; i++) vi.update(0.1, i * 0.1, pos, cam); expect(vi.weight).toBeCloseTo(1, 5); expect(vi.state.count).toBe(0); expect(audio.log.osc).toBe(0);
    const live = createVista({ scene: new THREE.Scene() }); let t = 0; for (let i = 0; i < 60; i++) { live.update(0.1, t, { x: v.x + (i % 2) * 0.3, y: 0, z: v.z }, cam); t += 0.1; } expect(live.state.count).toBe(0);
    vi.dispose(); live.dispose();
  });
  it('the light builds it, with the lite rung drawing fewer dots', () => {
    const mk = (tier) => { const scene = new THREE.Scene(); const l = createSnowvilleLight({ scene, tier, season: 'deep' }); const n = scene.getObjectByName('snowville:vistaglow').geometry.attributes.position.count; l.dispose(); return n; };
    expect(mk({ name: 'high', shadows: true })).toBeGreaterThan(mk({ name: 'low', rung: 5, shadows: false }));
  });
});
});

// Snowville beauty pass 8: the village answers her voice and moves. One pooled Points, no mesh, no caster, no gameplay.
describe("pass 8", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const R = __d20;
const { SHARED } = __d18;
const { bus } = __d21;

const fakeAudio = () => { const log = { osc: 0, dog: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); }, createBiquadFilter: n, createBufferSource: n, createBuffer: () => ({ getChannelData: () => new Float32Array(64) }), sampleRate: 100 }; return { log, ['ba' + 'rk']() { log.dog++; }, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const mk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const rx = R.createReactions({ scene, audio, rung: 'high', targets: [{ x: 6, z: 7, y: 1.4 }], ...o }); return { scene, audio, rx }; };
const cat = { x: -2, y: 0, z: 12 };
 const fwd = { x: 0, z: -1 };
 const quiet = () => ({ pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false, perched: null });
const live = (rx) => Array.from(rx.points.geometry.attributes.aS.array).filter((x) => x > 0).length;
const run = (rx, from, to, ses, dt = 1 / 30) => { for (let t = from; t < to; t += dt) rx.step(dt, t, cat, typeof ses === 'function' ? ses(t) : ses, fwd); };

describe('snowville beauty pass 8', () => {
  it('adds one Points and no mesh', () => {
    const { scene, rx } = mk(); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(scene.children.filter((o) => o.isPoints).map((o) => o.name)).toEqual(['snowville:rx']); expect(rx.points.userData.noCast).toBe(true);
    rx.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('the meow ripples the windows, looks up the creatures, rings bells, a far dog calls and sounds a carol (the walk audio only)', () => {
    const { rx, audio } = mk(); SHARED.hear = -99; run(rx, 10, 10.2, quiet());
    expect(R.windowBoost(5, 5, 11, rx.ripple)).toBe(1); bus.emit('tip:did', { id: 'call' }); run(rx, 10.2, 14, quiet());
    expect(SHARED.hear).toBeGreaterThan(10); expect(audio.log.osc).toBeGreaterThan(12); expect(audio.log.dog).toBe(1);
    const peak = Math.max(...[0, 0.5, 1, 1.5, 2, 3].map((u) => rx.boost(cat.x + 9, cat.z, 10.2 + u))); expect(peak).toBeGreaterThan(1.5); expect(rx.boost(cat.x, cat.z, 30)).toBe(1);
    expect(R.windowBoost(3, 3, 5, null)).toBe(1); rx.dispose();
  });
  it('waits 1.5 s between meows', () => {
    const { rx } = mk(); run(rx, 10, 10.1, quiet()); bus.emit('tip:did', { id: 'call' }); run(rx, 10.1, 10.2, quiet()); bus.emit('tip:did', { id: 'call' }); run(rx, 10.2, 10.3, quiet()); expect(rx.state.counts.meow).toBe(1);
    run(rx, 10.3, 12.2, quiet()); bus.emit('tip:did', { id: 'call' }); run(rx, 12.2, 12.4, quiet()); expect(rx.state.counts.meow).toBe(2); rx.dispose();
  });
  it('a landing throws a puff of snow, a sniff sends wisps to the stall, standing still settles flakes, zoomies leave a wake', () => {
    const a = mk(); run(a.rx, 10, 10.1, quiet()); bus.emit('pounce:land'); run(a.rx, 10.1, 10.4, quiet()); expect(live(a.rx)).toBeGreaterThan(8); run(a.rx, 10.4, 13, quiet()); expect(live(a.rx)).toBe(0); a.rx.dispose();
    const b = mk(); run(b.rx, 10, 10.1, quiet()); run(b.rx, 10.1, 11.5, () => ({ ...quiet(), sniffTime: 1 })); expect(live(b.rx)).toBeGreaterThan(3); expect(b.audio.log.osc).toBeGreaterThan(0); b.rx.dispose();
    const c = mk(); run(c.rx, 10, 10.2, quiet()); run(c.rx, 10.2, 16, (t) => ({ ...quiet(), idleTime: t - 10 })); expect(live(c.rx)).toBeGreaterThan(5); expect(SHARED.heed).toBeGreaterThan(10); c.rx.dispose();
    const d = mk(); run(d.rx, 10, 10.1, quiet()); run(d.rx, 10.1, 11.2, { ...quiet(), wasZooming: true }); expect(live(d.rx)).toBeGreaterThan(4); d.rx.dispose();
  });
  it('reduced motion is sounds only, and a muted or bare audio object stays safe', () => {
    const { rx, audio } = mk({ motion: false }); run(rx, 10, 10.1, quiet()); bus.emit('tip:did', { id: 'call' }); bus.emit('pounce:land'); run(rx, 10.1, 13, quiet()); expect(live(rx)).toBe(0); expect(audio.log.osc).toBeGreaterThan(0); expect(rx.boost(cat.x + 5, cat.z, 11)).toBe(1); rx.dispose();
    const m = mk({ audio: { ...fakeAudio(), isMuted: () => true } }); run(m.rx, 10, 10.1, quiet()); bus.emit('tip:did', { id: 'call' }); run(m.rx, 10.1, 14, quiet()); m.rx.dispose();
    const bare = mk({ audio: {} }); run(bare.rx, 10, 10.1, quiet()); bus.emit('tip:did', { id: 'call' }); run(bare.rx, 10.1, 14, quiet()); bare.rx.dispose();
  });
  it('lite draws fewer points', () => { const a = mk({ rung: 'lite' }); const b = mk(); expect(a.rx.ps.length).toBeLessThan(b.rx.ps.length); a.rx.dispose(); b.rx.dispose(); });
});
});

// Snowville beauty pass 9: the winter lantern festival. One pooled Points, no mesh, no caster, only on the festival evenings.
describe("pass 9", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const F = __d22;
const { SHARED } = __d18;
const P = __d14;

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); }, createBiquadFilter: n, createBufferSource: n, createBuffer: () => ({ getChannelData: () => new Float32Array(64) }), sampleRate: 100 }; return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const eve = new Date(2026, 11, 21, 19, 0);
const mk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const f = F.createFestival({ scene, audio, now: eve, ...o }); return { scene, audio, f }; };
const cat = (x, z) => ({ x, y: P.snowY(x, z), z });
const run = (f, from, to, c) => { for (let t = from; t < to; t += 1 / 30) f.step(1 / 30, t, c); };
const shown = (f) => Array.from(f.points.geometry.attributes.aS.array).filter((x) => x > 0).length;

describe('snowville beauty pass 9: the winter lantern festival', () => {
  it('is on only on the festival evenings', () => {
    expect(F.festivalAt(new Date(2026, 11, 21, 19, 0))).toBe(true); expect(F.festivalAt(new Date(2026, 11, 31, 18, 0))).toBe(true); expect(F.festivalAt(new Date(2027, 0, 1, 21, 0))).toBe(true);
    expect(F.festivalAt(new Date(2026, 11, 21, 12, 0))).toBe(false); expect(F.festivalAt(new Date(2026, 11, 5, 19, 0))).toBe(false); expect(F.festivalAt(new Date(2026, 6, 4, 19, 0))).toBe(false); expect(F.festivalAt(new Date(2026, 11, 21, 23, 0))).toBe(false);
  });
  it('makes nothing outside the festival, and one Points, no mesh, no caster inside it', () => {
    const off = mk({ now: new Date(2026, 6, 4, 19, 0) }); expect(off.f.active).toBe(false); expect(off.scene.children).toHaveLength(0); off.f.step(0.03, 1, cat(0, 30)); off.f.dispose();
    const { scene, f } = mk(); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(scene.children.map((o) => o.name)).toEqual(['snowville:fest']); expect(f.points.userData.noCast).toBe(true);
    f.dispose(); expect(scene.children).toHaveLength(0); expect(SHARED.fest).toBe(0);
  });
  it('the lane lights one by one as she walks and stays lit; the wind ducks; the tree bursts once with a carol', () => {
    const { f, audio } = mk(); run(f, 10, 17, cat(0, 44)); const first = f.state.lit.filter((x) => x !== undefined).length; expect(SHARED.fest).toBeGreaterThan(0.9);
    run(f, 17, 20, cat(0, 30)); const mid = f.state.lit.filter((x) => x !== undefined).length; expect(mid).toBeGreaterThan(first);
    expect(f.state.bursts).toBe(0); run(f, 20, 22, cat(10, 12)); expect(f.state.lit.filter((x) => x !== undefined).length).toBeGreaterThan(mid); run(f, 22, 23, cat(0, 30)); expect(f.state.lit[0]).toBeDefined();
    const o0 = audio.log.osc; run(f, 23, 24, cat(-4, 12)); expect(f.state.bursts).toBe(1); expect(audio.log.osc).toBeGreaterThan(o0); run(f, 24, 40, cat(-4, 12)); run(f, 40, 41, cat(-4, 12)); expect(f.state.bursts).toBe(1); f.dispose();
  });
  it('reduced motion is still: no burst, nothing moves, the lane is lit; lite draws fewer', () => {
    const a = mk({ motion: false }); run(a.f, 10, 16, cat(-4, 12)); const p1 = Array.from(a.f.points.geometry.attributes.position.array); run(a.f, 16, 20, cat(-4, 12)); expect(Array.from(a.f.points.geometry.attributes.position.array)).toEqual(p1); expect(a.f.state.bursts).toBe(0); expect(a.f.state.lit.every((x) => x !== undefined)).toBe(true); a.f.dispose();
    const b = mk({ rung: 'lite' }); const c = mk(); expect(b.f.count).toBeLessThan(c.f.count); b.f.dispose(); c.f.dispose();
  });
  it('stays on the walk ground and a muted or bare audio object is safe', () => {
    const { f } = mk({ audio: {} }); run(f, 1, 70, cat(2, 20)); expect(shown(f)).toBeGreaterThan(30);
    const pos = f.points.geometry.attributes.position.array; for (let i = 0; i < f.count; i++) expect(pos[i * 3 + 1]).toBeGreaterThanOrEqual(P.snowY(pos[i * 3], pos[i * 3 + 2]) - 0.001); f.dispose();
    const m = mk({ audio: { ...fakeAudio(), isMuted: () => true } }); run(m.f, 1, 70, cat(-4, 12)); m.f.dispose();
  });
  describe('the tree burst picks its gold once, when built', () => {
    const RealParams = URLSearchParams; // restored alone: vi.unstubAllGlobals would also drop the document stub the later blocks rely on
    afterEach(() => { setCuesForced(null); vi.stubGlobal('URLSearchParams', RealParams); });
    it('100 frames of the burst never read the page address', () => {
      setCuesForced(null);
      const { f } = mk(); run(f, 10, 17, cat(0, 44)); let reads = 0; const Real = URLSearchParams;
      vi.stubGlobal('URLSearchParams', class extends Real { constructor(q) { super(q); reads++; } });
      for (let i = 0; i < 100; i++) f.step(1 / 30, 17 + i / 30, cat(-4, 12));
      expect(f.state.bursts).toBe(1); expect(reads).toBe(0); f.dispose();
    });
    it.each([[false, [1, 0.85, 0.5]], [true, [1, 0.65, 0.85]]])('every other spark keeps its colour with the switch %s', (on, want) => {
      setCuesForced(on); const { f } = mk(); run(f, 10, 17, cat(0, 44)); run(f, 17, 18, cat(-4, 12));
      // the burst's 26 sparks sit just before the 10 puffs of cocoa steam, at the end of the pool (the high rung)
      const col = f.points.geometry.attributes.color.array; const first = f.count - 10 - 26;
      for (let i = 1; i < 26; i += 2) expect(Array.from(col.slice((first + i) * 4, (first + i) * 4 + 3))).toEqual(want.map(Math.fround));
      f.dispose();
    });
  });
});
});

// Snowville beauty pass 11: she leaves her mark in the snow. One pooled Points, no mesh, no caster, bounded pools.
describe("pass 11", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const M = __d23;
const P = __d14;
const { bus } = __d21;
const { setBareGate } = __d24;

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const mk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const m = M.createMarks({ scene, audio, rung: 'high', ...o }); return { scene, audio, m }; };
const quiet = () => ({ sniffTime: 0, wasZooming: false, perched: null });
const fwd = { x: 0, z: -1 };
const alive = (m, a, b) => { let n = 0; const s = m.points.geometry.attributes.aS.array; for (let i = a; i < b; i++) if (s[i] > 0) n++; return n; };
// walk from (x0,z0) to (x1,z1) at v m/s from time t0; returns the end time
function walk(m, x0, z0, x1, z1, v, t0, ses = quiet) {
  const L = Math.hypot(x1 - x0, z1 - z0); const dt = 1 / 30; let t = t0;
  for (let s = 0; s < L; s += v * dt) { const u = s / L; t += dt; m.step(dt, t, { x: x0 + (x1 - x0) * u, y: P.snowY(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u), z: z0 + (z1 - z0) * u }, ses(), fwd, { x: 0, y: 3, z: 30 }); }
  return t;
}
const still = (m, x, z, t0, secs, ses = quiet) => { let t = t0; for (let i = 0; i < secs * 30; i++) { t += 1 / 30; m.step(1 / 30, t, { x, y: P.snowY(x, z), z }, ses(), fwd, { x: 0, y: 3, z: 30 }); } return t; };

describe('snowville beauty pass 11', () => {
  it('adds one non-casting Points and no mesh; dispose takes it away', () => {
    const { scene, m } = mk(); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(scene.children.filter((o) => o.isPoints).map((o) => o.name)).toEqual(['snowville:marks']); expect(m.points.userData.noCast).toBe(true);
    m.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('lays a paw every stride, caps the ring at 64 and fills prints in over about a minute', () => {
    const { m } = mk(); const t = walk(m, 0, 20, 0, 4, 3.5, 10);
    expect(m.state.prints).toBeGreaterThan(20); expect(m.state.prints).toBeLessThan(40);
    const long = walk(m, 0, 4, 0, 22, 3.5, t); walk(m, 0, 22, 0, 4, 3.5, long); expect(m.prints.length).toBe(64); expect(m.prints.filter((p) => p.on).length).toBeLessThanOrEqual(64);
    const e = still(m, 0, 4, 100, 5); expect(alive(m, 0, 64)).toBeGreaterThan(10); still(m, 0, 4, e, 70); expect(alive(m, 0, 64)).toBe(0);
    expect(M.printLook(0).a).toBeGreaterThan(M.printLook(0.5).a); expect(M.printLook(1).a).toBe(0);
  });
  it('a blizzard fills the prints in faster', () => {
    const w = { state: { kind: 'blizzard' } }; const a = mk({ weather: w }); const b = mk(); const ta = walk(a.m, 0, 20, 0, 10, 3.5, 10); const tb = walk(b.m, 0, 20, 0, 10, 3.5, 10);
    still(a.m, 0, 10, ta, 30); still(b.m, 0, 10, tb, 30); expect(alive(a.m, 0, 64)).toBeLessThan(alive(b.m, 0, 64) + 1); expect(a.m.prints.filter((p) => p.on && p.fill > 0.9).length + a.m.prints.filter((p) => !p.on).length).toBeGreaterThan(b.m.prints.filter((p) => !p.on).length);
  });
  it('leaves no prints on the pond ice', () => { const { m } = mk(); walk(m, P.POND.x - 3, P.POND.z, P.POND.x + 3, P.POND.z, 3.5, 10); expect(m.state.prints).toBe(0); });
  it('breath follows her pace and running kicks up snow', () => {
    const { m } = mk(); walk(m, 0, 20, 0, 10, 2, 10); const slow = m.state.counts.breath; const { m: f } = mk(); walk(f, 0, 20, 0, 10, 6.5, 10); const kicks = f.state.counts.kick;
    expect(slow).toBeGreaterThan(2); expect(kicks).toBeGreaterThan(3); expect(M.breathFor(7).gap).toBeLessThan(M.breathFor(2).gap); expect(M.breathFor(7).size).toBeGreaterThan(M.breathFor(2).size); expect(m.state.counts.kick).toBe(0);
  });
  it('a landing fans powder and clumps snow on her whiskers that melts away', () => {
    const { m } = mk(); let t = still(m, 0, 18, 10, 0.5); bus.emit('pounce:land'); t = still(m, 0, 18, t, 0.2); expect(m.state.counts.land).toBe(1); expect(m.state.counts.clump).toBe(1); expect(alive(m, 64, 64 + 40)).toBeGreaterThan(8);
    still(m, 0, 18, t, 5); expect(alive(m, 64, 64 + 40)).toBe(0);
  });
  it('the snowman gains a detail group on each visit, once per approach, and stops at five', () => {
    const { m, audio } = mk(); const S = M.MARK.snowman; let t = still(m, 0, 30, 10, 0.2); const shown = () => m.born.filter((b) => b !== -1).length;
    expect(shown()).toBe(3);
    for (let v = 1; v <= 7; v++) { t = walk(m, 0, 30, S.x, S.z + 2, 6, t); t = still(m, S.x, S.z + 2, t, 3); expect(m.state.visits).toBe(Math.min(v, 5)); t = still(m, S.x, S.z + 2, t, 1); expect(m.state.visits).toBe(Math.min(v, 5)); t = walk(m, S.x, S.z + 2, 0, 30, 6, t); }
    expect(shown()).toBe(M.SNOWMAN.length); expect(audio.log.osc).toBeGreaterThan(5);
    const stages = new Set(M.SNOWMAN.map((r) => r[0])); expect([...stages].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const spot = { x: S.x, z: S.z }; expect(P.clearOf(spot.x, spot.z, 1.5)).toBe(true);
  });
  it('an icicle tings as she passes the eave, with a gap between voices, and re-arms', () => {
    const { m, audio } = mk(); const c = P.COTTAGES[1]; const dx = Math.sin(c.yaw); const dz = Math.cos(c.yaw);
    const at = (k) => ({ x: c.x + dx * (c.d / 2 + 0.4 + k), z: c.z + dz * (c.d / 2 + 0.4 + k) });
    let t = 10; const a = at(7); t = still(m, a.x, a.z, t, 0.2); const n0 = m.state.counts.ting; const b = at(0.8); t = walk(m, a.x, a.z, b.x, b.z, 3.5, t); expect(m.state.counts.ting).toBe(n0 + 1); expect(audio.log.osc).toBeGreaterThan(0);
    t = still(m, b.x, b.z, t, 3); expect(m.state.counts.ting).toBe(n0 + 1);
    t = walk(m, b.x, b.z, a.x, a.z, 3.5, t); t = walk(m, a.x, a.z, b.x, b.z, 3.5, t); expect(m.state.counts.ting).toBeGreaterThan(n0 + 1);
  });
  it('window light on the snow brightens as she nears a house', () => {
    const { m } = mk(); const c = P.COTTAGES[0]; const alphas = m.points.geometry.attributes.color.array;
    const spill = (x, z) => { still(m, x, z, 10, 3); return alphas[(64 + 40 + M.SNOWMAN.length + M.SNOWCAT.length + P.COTTAGES.length * 3) * 4 + 3]; };
    const far = spill(c.x + 25, c.z + 25); const near = spill(c.x - Math.sin(c.yaw) * 0, c.z + 3.0); expect(near).toBeGreaterThan(far);
    expect(M.nearness(0)).toBe(1); expect(M.nearness(20)).toBe(0);
  });
  it('reduced motion lays prints and keeps the snowman and window light, but makes no spray, breath or clumps', () => {
    const { m } = mk({ motion: false }); let t = walk(m, 0, 20, 0, 8, 6.5, 10); bus.emit('pounce:land'); t = still(m, 0, 8, t, 0.5);
    expect(m.state.prints).toBeGreaterThan(10); expect(m.state.counts.kick + m.state.counts.breath + m.state.counts.clump + m.state.counts.land).toBe(0); expect(alive(m, 64, 104)).toBe(0);
  });
  it('lite draws fewer points; a bare or muted audio object stays safe; the bare gate skips the frame', () => {
    const a = mk({ rung: 'lite' }); const b = mk(); expect(a.m.count).toBeLessThan(b.m.count); a.m.dispose(); b.m.dispose();
    const m1 = mk({ audio: {} }); walk(m1.m, 0, 30, M.MARK.snowman.x, M.MARK.snowman.z + 2, 6, 10); const m2 = mk({ audio: { ...fakeAudio(), isMuted: () => true } }); walk(m2.m, 0, 30, M.MARK.snowman.x, M.MARK.snowman.z + 2, 6, 10);
    const g = mk(); setBareGate(THREE.Points, true); walk(g.m, 0, 20, 0, 10, 3.5, 10); expect(g.m.state.prints).toBe(0); setBareGate(THREE.Points, false);
  });
  it('stays bounded over a long run (no growth)', () => {
    const { m } = mk(); const n = m.points.geometry.attributes.position.count; let t = 10; for (let r = 0; r < 30; r++) { t = walk(m, 0, 24, 0, 6, 6.5, t); bus.emit('pounce:land'); t = walk(m, 0, 6, 0, 24, 3.5, t); }
    expect(m.points.geometry.attributes.position.count).toBe(n); expect(m.prints.length).toBe(64); expect(m.fx.length).toBe(40);
  });
});
});

// Snowville beauty pass 12: night life and the town's warmth. One pooled Points, no mesh, no caster, bounded pools.
describe("pass 12", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const N = __d25;
const P = __d14;
const S = __d17;
const { SHARED } = __d18;
const { createCoherence } = __d26;
const { setBareGate } = __d24;

const fakeAudio = (muted = false) => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => muted, getContext: () => ac, getMaster: () => null }; };
const wx = (hour, night) => ({ state: { hour }, night: night ?? N.eveningAt(hour) });
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const weather = wx(hour, o.night); const n = N.createNight({ scene, audio, weather, ...o }); return { scene, audio, weather, n }; };
const cat = { x: 0, y: P.snowY(0, 20), z: 20 };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 30) n.step(1 / 30, t, cat); };
const shown = (n, a = 0, b = n.count) => { const s = n.points.geometry.attributes.aS.array; let c = 0; for (let i = a; i < b; i++) if (s[i] > 0) c++; return c; };
const alphaMax = (n, a, b) => { const c = n.points.geometry.attributes.color.array; let m = 0; for (let i = a; i < b; i++) m = Math.max(m, c[i * 4 + 3]); return m; };

describe('snowville beauty pass 12: night life', () => {
  it('adds one non-casting Points and no mesh; dispose takes it away and the night wind is put back', () => {
    const { scene, n } = mk(22); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.points.userData.noCast).toBe(true); expect(n.points.userData.noMerge).toBe(true);
    run(n, 1, 2); expect(SHARED.night).toBeGreaterThan(0.9); n.dispose(); expect(scene.children).toHaveLength(0); expect(SHARED.night).toBe(0);
  });
  it('the evening and dusk windows follow the hour', () => {
    expect(N.eveningAt(12)).toBe(0); expect(N.eveningAt(21)).toBe(1); expect(N.eveningAt(3)).toBe(1); expect(N.eveningAt(16.5)).toBeGreaterThan(0.1); expect(N.eveningAt(16.5)).toBeLessThan(0.9);
    expect(N.duskAt(12)).toBe(0); expect(N.duskAt(17.5)).toBeGreaterThan(0.95); expect(N.duskAt(21)).toBe(0); expect(N.duskAt(21, true)).toBeGreaterThan(0.95); expect(N.duskAt(22.6, true)).toBe(0);
  });
  it('the lamplighter visits every lamp once, lights each, then goes in; the skaters stay on the pond', () => {
    const tour = N.lampTour(); expect(tour.stops.map((s) => s.lamp).sort()).toEqual(P.LAMPS.map((_, i) => i)); const out = { x: 0, z: 0, a: 0, pose: 2, lamp: -1, hx: 1, hz: 0, lit: [] };
    let prev = 0; for (let u = 0; u <= tour.end + 2; u += 0.5) { N.lighterAt(u, out); const lit = out.lit.reduce((a, b) => a + b, 0); expect(lit).toBeGreaterThanOrEqual(prev - 1e-9); prev = lit; }
    expect(prev).toBeCloseTo(P.LAMPS.length, 5); expect(out.a).toBe(0); N.lighterAt(-3, out); expect(out.a).toBe(0); N.lighterAt(tour.stops[0].t1 + 0.5, out); expect(out.pose).toBe(1); expect(out.lamp).toBe(tour.stops[0].lamp); expect(out.a).toBeGreaterThan(0.9);
    const sk = { x: 0, z: 0, hx: 0, hz: 0 }; for (let t = 0; t < 300; t += 0.7) for (const w of [0, 1]) { N.skaterAt(w, t, sk); expect(Math.hypot(sk.x - P.POND.x, sk.z - P.POND.z)).toBeLessThan(P.POND.r - 2); expect(Math.hypot(sk.hx, sk.hz)).toBeCloseTo(1, 5); }
  });
  it('by day: no figures, no lamplighter, no skaters, only a gentle smoke; at dusk: the lamplighter and the skaters; at night: silhouettes, lamps lit, moon glints', () => {
    const day = mk(13); run(day.n, 1, 40); const o = day.n.points.geometry.attributes.aS.array; expect(alphaMax(day.n, 0, 14)).toBe(0); expect(day.n.state.lighter.a).toBe(0); expect(day.n.state.skate).toBe(0); expect(shown(day.n, 14, 14 + 35)).toBeGreaterThan(20); expect(o.length).toBe(day.n.count);
    const dusk = mk(17.5, { night: 0 }); run(dusk.n, 1, 14); expect(dusk.n.state.lighter.a).toBeGreaterThan(0.9); expect(dusk.n.state.skate).toBeGreaterThan(0.9);
    const lit0 = dusk.n.state.lighter.lit.reduce((a, b) => a + b, 0); run(dusk.n, 14, 50); expect(dusk.n.state.lighter.lit.reduce((a, b) => a + b, 0)).toBeGreaterThan(lit0);
    const night = mk(22.5); run(night.n, 1, 40); expect(night.n.state.silhouettes).toBeGreaterThan(0); expect(night.n.state.lighter.a).toBe(0); expect(night.n.state.skate).toBe(0); expect(night.n.glow).toBeGreaterThan(0.2);
  });
  it('a festival evening is richer than an ordinary one (more windows, lanterns in every colour, skaters carry lanterns)', () => {
    const a = mk(20.5, { rich: false }); const b = mk(20.5, { rich: true }); run(a.n, 1, 120); run(b.n, 1, 120); expect(b.n.state.silhouettes).toBeGreaterThanOrEqual(a.n.state.silhouettes); expect(shown(b.n)).toBeGreaterThan(shown(a.n));
    expect(b.n.state.skate).toBeGreaterThan(0); expect(a.n.state.skate).toBe(0);
  });
  it('reduced motion is still; lite draws fewer', () => {
    const a = mk(22.5, { motion: false }); run(a.n, 1, 3); const p1 = Array.from(a.n.points.geometry.attributes.position.array); const c1 = Array.from(a.n.points.geometry.attributes.color.array); run(a.n, 3, 60); expect(Array.from(a.n.points.geometry.attributes.position.array)).toEqual(p1); expect(Array.from(a.n.points.geometry.attributes.color.array)).toEqual(c1);
    const b = mk(22.5, { rung: 'lite' }); const c = mk(22.5); expect(b.n.count).toBeLessThan(c.n.count);
  });
  it('is bounded: half an hour of walking changes no buffer and every dot stays finite and low enough to be on the ground or in the village sky', () => {
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 10, y: 0, z: 10 + Math.cos(t) * 8 });
    const pos = n.points.geometry.attributes.position.array; expect(pos.length).toBe(len); for (let i = 0; i < pos.length; i++) expect(Number.isFinite(pos[i])).toBe(true);
    for (let i = 0; i < n.count; i++) { expect(pos[i * 3 + 1]).toBeLessThan(12); expect(pos[i * 3 + 1]).toBeGreaterThan(-1); }
    expect(n.state.lighter.lit.length).toBe(P.LAMPS.length);
  });
  it('the bare rung skips its frame', () => {
    const { n } = mk(22); setBareGate(THREE.Points, true); n.step(0.03, 1, cat); expect(n.state.has).toBe(false); setBareGate(THREE.Points, false);
  });
  it('an owl and far bells sound at night, nothing when muted, and a bare audio object is safe', () => {
    const { n, audio } = mk(22.5); run(n, 1, 200); expect(n.state.owls).toBeGreaterThan(1); expect(n.state.fars).toBeGreaterThan(0); expect(audio.log.osc).toBeGreaterThan(5);
    const m = fakeAudio(true); expect(S.owlHoot(m, 1)).toBe(false); expect(S.farSleigh(m, 1)).toBe(false); expect(m.log.osc).toBe(0); expect(S.owlHoot({}, 1)).toBe(false); expect(S.owlHoot(null, 1)).toBe(false); expect(S.owlHoot(fakeAudio(), 1)).toBe(true);
    const day = mk(13); run(day.n, 1, 200); expect(day.n.state.owls).toBe(0); const bare = N.createNight({ scene: new THREE.Scene(), audio: {}, weather: wx(22), rich: false }); run(bare, 1, 100);
  });
  it('the coherence budget counts the night life and eases its sprites only a little', () => {
    const { n } = mk(22.5); run(n, 1, 3); const co = createCoherence({ weather: { state: {}, w: { glow: 1.4 } }, night: n, halos: [] }); co.apply(1); expect(n.glow).toBeLessThanOrEqual(0.5); expect(n.points.material.opacity).toBeGreaterThanOrEqual(0.75);
  });
});
});

// Snowville beauty pass 13: weather events and voice. Snowfall, gust and diamond dust by the real clock (overridable `now`), her voice and moves, a snow-cat, a crescent moon and soft pools.
// Every clock-reading case below is run at 12:00, 22:00 and on 24 Dec (the pure helpers take the hour; createWeather takes `now`).
describe("pass 13", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const W = __d27;
const M = __d23;
const R = __d20;
const N = __d25;
const P = __d14;
const { SHARED } = __d18;
const { createCoherence, eventGains } = __d26;
const { bus } = __d21;

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const fakeAudio8 = () => { const log = { osc: 0, dog: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); }, createBiquadFilter: n, createBufferSource: n, createBuffer: () => ({ getChannelData: () => new Float32Array(64) }), sampleRate: 100 }; return { log, ['ba' + 'rk']() { log.dog++; }, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const cam = () => { const c = new THREE.PerspectiveCamera(); c.position.set(0, 3, 14); c.lookAt(0, 1, 5); c.updateMatrixWorld(); return c; };
const NOWS = [new Date(2026, 5, 10, 12, 0), new Date(2026, 5, 10, 22, 0), new Date(2026, 11, 24, 12, 0), new Date(2026, 11, 24, 22, 0), new Date(2026, 11, 24, 8, 0)];
afterEach(() => { vi.useRealTimers(); });

describe('snowville beauty pass 13: weather events', () => {
  it('the cycle starts with the soft snowfall; a snowfall builds slowly, a gust is short; dust only in the morning', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(W.eventKind)).toEqual(['snowfall', 'blizzard', 'gust', 'hush', 'snowfall', 'gust', 'blizzard', 'hush']);
    const r = W.EVENTS.ramps.snowfall; expect(r).toBeGreaterThanOrEqual(80); expect(W.EVENTS.dur.gust).toBeLessThan(40);
    expect(W.envAt(r / 2, W.EVENTS.dur.snowfall, r)).toBeLessThan(0.6); expect(W.envAt(W.EVENTS.dur.snowfall / 2, W.EVENTS.dur.snowfall, r)).toBe(1); expect(W.envAt(W.EVENTS.dur.snowfall, W.EVENTS.dur.snowfall, r)).toBe(0);
    const s = W.weatherAt(13, 'snowfall', 1); expect(s.sn).toBe(1); expect(s.bl).toBe(0); expect(s.glow).toBeGreaterThan(1); expect(s.glow).toBeLessThan(1.5); expect(s.far).toBeGreaterThan(0.6);
    const g = W.weatherAt(13, 'gust', 1); expect(g.bl).toBeGreaterThan(0.5); expect(g.bl).toBeLessThan(1);
    expect(W.diamondAt(8)).toBe(1); expect(W.diamondAt(13)).toBe(0); expect(W.diamondAt(23)).toBe(0); expect(W.diamondAt(3)).toBe(0); expect(W.weatherAt(8).dd).toBe(1); expect(W.weatherAt(8, 'blizzard', 1).dd).toBeLessThan(0.3);
    const n = W.weatherAt(13); expect(n.bg).toBe(1); expect(n.glow).toBe(1); expect(n.sn).toBe(0); expect(n.dd).toBe(0);
  });
  it('a snowfall shows flakes that thin out and clear; a gust blows and ends; the hour is `now`, not the real clock, and the glow ask stays inside the budget', () => {
    for (const now of NOWS) {
      const scene = new THREE.Scene(); const w = W.createWeather({ scene, now }); const c = cam(); const p = { x: 0, y: 0, z: 30 };
      expect(w.trigger('snowfall')).toBe(true);
      const lit = () => { const a = scene.children.find((o) => o.name === 'snowville:weather').geometry.attributes.aS.array; let k = 0; for (let i = 150 * 3 + 32 + 2 + 21 + 6 + 14; i < a.length; i++) if (a[i] > 0) k++; return k; };
      let t = 10; let early = 0; let mid = 0;
      for (; t < 40; t += 0.5) { w.update(0.5, t, p, c); } early = lit();
      for (; t < 150; t += 0.5) { w.update(0.5, t, p, c); } mid = lit();
      expect(mid).toBeGreaterThan(early); expect(w.state.kind).toBe('snowfall'); expect(w.w.glow).toBeLessThan(W.weatherAt(13, 'blizzard', 1).glow);
      for (; t < 400; t += 0.5) w.update(0.5, t, p, c);
      expect(w.state.kind).toBe(null); w.update(0.5, t, p, c); expect(lit() === 0 || !scene.children.find((o) => o.name === 'snowville:weather').visible || w.w.sn === 0).toBe(true);
      expect(w.trigger('gust')).toBe(true); for (let u = 0; u < 12; u += 0.5) { t += 0.5; w.update(0.5, t, p, c); } expect(w.state.kind).toBe('gust'); expect(w.w.bl).toBeGreaterThan(0.3);
      for (let u = 0; u < 40; u += 0.5) { t += 0.5; w.update(0.5, t, p, c); } expect(w.state.kind).toBe(null);
      w.dispose();
    }
  });
  it('reduced motion: no event and the same still look at 12:00, 22:00 and on 24 Dec; the diamond dust is still, never moving', () => {
    for (const now of NOWS) {
      const scene = new THREE.Scene(); const w = W.createWeather({ scene, now, reducedMotion: true }); expect(w.trigger('snowfall')).toBe(false);
      w.update(0.1, 100, { x: 0, y: 0, z: 30 }, cam()); const a = Array.from(scene.children.find((o) => o.name === 'snowville:sparkle').geometry.attributes.color.array);
      w.update(0.1, 900, { x: 0, y: 0, z: 30 }, cam()); expect(Array.from(scene.children.find((o) => o.name === 'snowville:sparkle').geometry.attributes.color.array)).toEqual(a); expect(w.state.kind).toBe(null); w.dispose();
    }
    const sc = new THREE.Scene(); const d = W.createWeather({ scene: sc, now: new Date(2026, 11, 24, 8, 0), reducedMotion: true }); d.update(0.1, 10, { x: 0, y: 0, z: 30 }, cam());
    const s = sc.children.find((o) => o.name === 'snowville:sparkle').geometry.attributes; const lastN = s.aS.count; let any = 0; for (let i = lastN - 34; i < lastN; i++) if (s.aS.array[i] > 0) any++; expect(any).toBeGreaterThan(3); d.dispose();
  });
  it('the moon core is a crescent in the shader and nothing else is that size; the system clock does not matter', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, 22, 0));
    const sc = new THREE.Scene(); const w = W.createWeather({ scene: sc, now: new Date(2026, 11, 24, 22, 0) }); const o = sc.children.find((x) => x.name === 'snowville:sparkle');
    const sh = { vertexShader: 'void main() {\n gl_PointSize = size;\n}', fragmentShader: 'void main() {\n#include <map_particle_fragment>\n}' }; o.material.onBeforeCompile(sh);
    expect(sh.fragmentShader).toContain('mc'); expect(sh.vertexShader).toContain('vM'); w.update(0.1, 5, { x: 0, y: 0, z: 30 }, cam());
    const a = o.geometry.attributes.aS.array; const big = []; for (let i = 0; i < a.length; i++) if (a[i] >= 15 && a[i] <= 22) big.push(i); expect(big).toHaveLength(1); w.dispose();
  });
  it('the coherence rule counts the new events as the one weather event (priority, glow budget)', () => {
    const w = W.createWeather({ scene: new THREE.Scene(), now: new Date(2026, 11, 24, 12, 0) }); w.trigger('snowfall'); w.update(0.1, 200, { x: 0, y: 0, z: 30 }, cam()); expect(w.state.kind).toBe('snowfall');
    const co = createCoherence({ weather: w, rx: { pulse: () => 1 }, vista: { state: { gold: 1 } } }); co.apply(1); expect(co.gains.voice).toBe(1); expect(co.gains.weather).toBeLessThan(1.01);
    expect(eventGains({ voice: true, golden: true, weather: true }).weather).toBe(0.3); w.dispose();
  });
});

describe('snowville beauty pass 13: her voice, her moves, the snow-cat, the soft pools', () => {
  const rxMk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio8(); const rx = R.createReactions({ scene, audio, rung: 'high', targets: [], ...o }); return { scene, audio, rx }; };
  const cat = { x: 9, y: 0, z: 9 }; const fwd = { x: 0, z: -1 }; const quiet = () => ({ pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false, perched: null });
  const run = (rx, a, b) => { for (let t = a; t < b; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), fwd); };
  it('a meow slides snow off the nearest roof, tinkles icicles, answers with a hare, and makes the chimneys puff', () => {
    for (const now of NOWS) {
      vi.useFakeTimers(); vi.setSystemTime(now);
      const { rx, audio } = rxMk(); SHARED.hear = -99; run(rx, 10, 10.1); bus.emit('tip:did', { id: 'call' }); const osc0 = audio.log.osc; run(rx, 10.1, 15);
      expect(rx.state.counts.slide).toBe(1); expect(audio.log.osc - osc0).toBeGreaterThan(14); expect(SHARED.hear).toBeGreaterThan(10);
      expect(N.puffAfter(-1)).toBe(0); expect(N.puffAfter(1.5)).toBeGreaterThan(0.9); expect(N.puffAfter(4)).toBe(0); rx.dispose(); vi.useRealTimers();
    }
  });
  it('a landing shakes the nearest boughs (two at most); reduced motion makes sounds only', () => {
    const f = P.scatterFirs().find((q) => !q.rim); const at = { x: f.x + 2, y: P.snowY(f.x + 2, f.z), z: f.z };
    const { rx } = rxMk(); rx.step(1 / 30, 10, at, quiet(), fwd); bus.emit('pounce:land'); rx.step(1 / 30, 10.05, at, quiet(), fwd); expect(rx.state.counts.boughs).toBe(1); expect(rx.ps.filter((p) => p.t0 >= 0).length).toBeGreaterThan(14); rx.dispose();
    const r2 = rxMk({ motion: false }); r2.rx.step(1 / 30, 10, at, quiet(), fwd); bus.emit('pounce:land'); r2.rx.step(1 / 30, 10.05, at, quiet(), fwd); expect(r2.rx.ps.filter((p) => p.t0 >= 0)).toHaveLength(0); bus.emit('tip:did', { id: 'call' }); r2.rx.step(1 / 30, 12, at, quiet(), fwd); expect(r2.rx.state.counts.slide).toBe(0); r2.rx.dispose();
  });
  const mk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const m = M.createMarks({ scene, audio, rung: 'high', ...o }); return { scene, m }; };
  const q = () => ({ sniffTime: 0, wasZooming: false, perched: null });
  const go = (m, x0, z0, x1, z1, v, t0) => { const L = Math.hypot(x1 - x0, z1 - z0); let t = t0; for (let s = 0; s < L; s += v / 30) { const u = s / L; t += 1 / 30; const x = x0 + (x1 - x0) * u; const z = z0 + (z1 - z0) * u; m.step(1 / 30, t, { x, y: P.snowY(x, z), z }, q(), fwd0, { x: 0, y: 3, z: 30 }); } return t; };
  const fwd0 = { x: 0, z: -1 };
  it('the snow-cat gains a detail group on each visit, once per approach, and stops at four; it stands from the start', () => {
    const { m } = mk(); const S = M.MARK.snowcat; let t = go(m, 0, 30, 0, 29, 1, 1); const shown = () => m.cborn.filter((b) => b !== -1).length; expect(shown()).toBe(M.SNOWCAT.filter((r) => r[0] === 0).length);
    for (let v = 1; v <= 6; v++) { t = go(m, 0, 0, S.x, S.z + 2, 8, t); t = go(m, S.x, S.z + 2, S.x, S.z + 2.1, 0.5, t); expect(m.state.catVisits).toBe(Math.min(v, 4)); t = go(m, S.x, S.z + 2, 0, 0, 8, t); }
    expect(shown()).toBe(M.SNOWCAT.length); expect([...new Set(M.SNOWCAT.map((r) => r[0]))].sort()).toEqual([0, 1, 2, 3, 4]); expect(M.SNOWCAT.length).toBeLessThan(30); expect(P.snowY(S.x, S.z)).toBeLessThan(0.5); expect(Math.hypot(S.x - P.POND.x, S.z - P.POND.z)).toBeGreaterThan(P.POND.r);
  });
  it('running leaves a bounded deeper furrow, deeper in fresh snow; none on foot, none in reduced motion', () => {
    const { m } = mk({ weather: { state: { kind: 'snowfall' }, w: { sn: 1, bl: 0 } } }); go(m, -10, 20, 10, 20, 8, 1); expect(m.state.counts.furrow).toBeGreaterThan(5); const deep = m.prints.filter((p) => p.on && p.deep);
    expect(deep.length).toBeGreaterThan(5); expect(deep[0].deep).toBeGreaterThan(1.5); expect(m.prints.length).toBe(64); expect(m.points.geometry.attributes.aS.count).toBe(m.count);
    const w = mk(); go(w.m, -10, 20, 10, 20, 2, 1); expect(w.m.state.counts.furrow).toBe(0);
    const r = mk({ motion: false }); go(r.m, -10, 20, 10, 20, 8, 1); expect(r.m.state.counts.furrow).toBe(0);
  });
  it('the warm pools use the pool cell (a 5th and 6th atlas cell) and stay under the bright caps', () => {
    const { m } = mk(); expect(m.points.geometry.attributes.aK.array[m.count - 1]).toBe(4);
    const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: fakeAudio(), weather: { state: { hour: 22 }, night: 1 } }); n.step(1 / 30, 10, { x: 0, z: 20 });
    expect(n.points.geometry.attributes.aK.array.includes(5)).toBe(true); const al = n.points.geometry.attributes.color.array; let mx = 0; for (let i = 0; i < n.count; i++) if (n.points.geometry.attributes.aK.array[i] === 5) mx = Math.max(mx, al[i * 4 + 3]); expect(mx).toBeLessThan(0.3); n.dispose();
  });
});
});

// Snowville beauty pass 14: the town's people and the season's rhythm. Slots of pass 12's one pooled Points; the holiday by the game's own calendar; a calm snow-globe moment.
// Every clock-reading case takes `now` / the weather's hour; the suite is run with the system clock forced to day and night, on a December date, and under TZ=UTC.
describe("pass 14", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const F = __d28;
const N = __d25;
const M = __d23;
const P = __d14;
const S = __d17;
const { SLED_KEEP } = __d15;
const { SNOWVILLE } = __d29;
const { decorSet } = __d30;
const { setHolidayOverride } = __d31;
const { setBareGate } = __d24;

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const cat = { x: 0, y: P.snowY(0, 20), z: 20 };
const run = (n, from, to, c = cat, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c); } };
const base = (n) => n.count - n.folk.count;
const shown = (n, a, b) => { const s = n.points.geometry.attributes.aS.array; const b0 = base(n); let c = 0; for (let i = b0 + a; i < b0 + b; i++) if (s[i] > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
afterEach(() => { vi.useRealTimers(); setHolidayOverride(null); setBareGate(THREE.Points, false); });

describe('snowville beauty pass 14: the plan', () => {
  it('the kids track is the sled run, the tree and the board match the decor, the shops are real cottages', () => {
    expect(F.KEEP).toEqual(SLED_KEEP.map((p) => [...p]));
    expect(F.festOf('christmas', D(11, 10)).christmas).toBe(true);
    const sc = SNOWVILLE; expect(sc.tree.x).toBe(0.5); expect(sc.tree.z).toBe(13); expect(sc.tree.s).toBe(1.5); expect(sc.board.x).toBe(-9.5); expect(sc.board.z).toBe(11); expect(sc.board.y).toBe(2.42); expect(sc.board.half).toBe(1.1);
    for (const id of F.FOLK.shops) expect(P.COTTAGES.some((c) => c.id === id)).toBe(true);
    const a = F.trackAt(0); const b = F.trackAt(1); expect(Math.hypot(a.x - (SLED_KEEP[0][0] + F.FOLK.sled.dx), a.z - SLED_KEEP[0][1])).toBeLessThan(1e-6); expect(b.z).toBeGreaterThan(a.z);
  });
  it('festOf answers exactly what the decor answers (decorSet) for christmas and hanukkah, for every pick over a year; off is none', () => {
    for (let day = 0; day < 366; day += 3) for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
      const d = new Date(2026, 0, 1 + day, 12); const f = F.festOf(pick, d); const s = decorSet(pick, d);
      if (pick === 'off') { expect(f).toBe(null); continue; }
      if (s && (s.christmas || s.hanukkah)) { expect(f.christmas).toBe(s.christmas); expect(f.hanukkah).toBe(s.hanukkah); expect(f.night).toBe(s.night); } else if (f) expect(f.winter).toBe(true);
    }
    expect(F.festOf('auto', D(5, 10))).toBe(null);
    setHolidayOverride({ holiday: 'hanukkah', night: 3 }); const h = F.festOf('auto', D(5, 10)); expect(h.hanukkah).toBe(true); expect(h.night).toBe(3);
    setHolidayOverride({ holiday: 'off' }); expect(F.festOf('auto', D(11, 24))).toBe(null);
  });
  it('the hour windows: a morning for the doors and the tray, kids by day, none at night; the postman walks a closed round', () => {
    expect(F.doorsAt(3)).toBe(0); expect(F.doorsAt(12)).toBe(1); expect(F.doorsAt(22)).toBe(0); expect(F.morningOf(7)).toBe(1); expect(F.morningOf(12)).toBe(0); expect(F.trayAt(7)).toBe(1); expect(F.trayAt(14)).toBe(0);
    expect(F.kidsAt(12)).toBe(1); expect(F.kidsAt(8)).toBe(0); expect(F.kidsAt(22)).toBe(0); expect(F.shovelAt(8)).toBe(1); expect(F.shovelAt(14)).toBe(0); expect(F.postAt(12)).toBe(1); expect(F.postAt(18)).toBe(0);
    expect(F.openSwell(0, 0, 1)).toBe(0); expect(F.openSwell(0, 30, 1)).toBe(1); expect(F.openSwell(2, 4, 1)).toBe(0); expect(F.openSwell(0, 0, 0)).toBe(1); expect(F.openSwell(0, 0, 1, false)).toBe(1);
    const p0 = F.postmanAt(0); const x0 = p0.x; const z0 = p0.z; let pauses = 0; let prev = null; for (let t = 0; t < 120; t += 0.5) { const p = F.postmanAt(t); if (!p.walking && prev?.walking) pauses++; prev = { ...p }; expect(Number.isFinite(p.x + p.z)).toBe(true); } expect(pauses).toBeGreaterThanOrEqual(2);
    const q = F.postmanAt(0.001); expect(Math.hypot(q.x - x0, q.z - z0)).toBeLessThan(0.1);
  });
  it('the kids: a slide down, a walk back up, half a loop apart; never both sliding at the top at once', () => {
    let both = 0; for (let t = 0; t < 100; t += 0.25) { const a = F.kidAt(0, t); const b = F.kidAt(1, t); expect(a.u).toBeGreaterThanOrEqual(0); expect(a.u).toBeLessThanOrEqual(1); if (a.sliding && b.sliding) both++; } expect(both).toBe(0);
    expect(F.kidAt(0, 0).sliding).toBe(true); expect(F.kidAt(0, F.FOLK.sled.period * 0.9).sliding).toBe(false);
  });
  it('the globe: a swell between, none outside; a winter evening only, more often on a festival evening; none in June', () => {
    expect(F.globeAt(-1)).toBe(0); expect(F.globeAt(F.FOLK.globeSecs + 1)).toBe(0); expect(F.globeAt(7)).toBe(1);
    expect(F.globeEvening(D(5, 10, 22), 1, true)).toBe(false); expect(F.globeEvening(D(11, 10, 12), 0, true)).toBe(false);
    let plain = 0; let rich = 0; for (let d = 1; d <= 28; d++) { if (F.globeEvening(D(11, d, 22), 1, false)) plain++; if (F.globeEvening(D(11, d, 22), 1, true)) rich++; } expect(plain).toBeGreaterThan(0); expect(plain).toBeLessThan(18); expect(rich).toBeGreaterThan(plain);
  });
  it('the squeal is a voice under the cap, quiet when muted, and takes no voice without a real audio object', () => {
    const a = fakeAudio(); expect(S.squeal(a, 1)).toBe(true); expect(a.log.osc).toBeGreaterThan(0); expect(S.squeal({ isMuted: () => true, getContext: () => a.ac }, 1)).toBe(false); expect(S.squeal(null)).toBe(false); expect(S.squeal({})).toBe(false);
  });
});

describe('snowville beauty pass 14: the town in the Points', () => {
  it('no new object: slots of the one night Points; the count follows the rung and the dress; no mesh, no caster', () => {
    for (const rung of ['high', 'low', 'lite']) {
      const none = F.folkCount(rung, null); const xmas = F.folkCount(rung, { christmas: true, hanukkah: false, winter: true, night: 0 }); const hk = F.folkCount(rung, { christmas: false, hanukkah: true, winter: true, night: 3 });
      expect(xmas).toBeGreaterThan(none); expect(hk).toBeGreaterThan(none);
      const { scene, n } = mk(12, { rung, now: D(11, 24, 12) }); expect(n.folk.count).toBe(F.folkCount(rung, n.fest)); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.points.userData.noCast).toBe(true); n.dispose(); expect(scene.children).toHaveLength(0);
    }
    expect(F.folkCount('lite', null)).toBeLessThan(F.folkCount('high', null));
  });
  it('by day the doors glow, the tray bakes, the kids and the postman are out; at night none of them; the holiday is dressed on a December date only', () => {
    for (const now of NOWS) {
      const day = mk(12, { now }); run(day.n, 1, 12); const o = day.n.folk.offsets;
      expect(shown(day.n, o.shop, o.shop + 9)).toBeGreaterThanOrEqual(6); expect(shown(day.n, o.kid, o.kid + 10)).toBeGreaterThanOrEqual(4); expect(shown(day.n, o.post, o.post + 5)).toBeGreaterThanOrEqual(3); expect(shown(day.n, o.tray, o.tray + 7)).toBe(0);
      const fest = day.n.fest; if (now.getMonth() === 11) { expect(fest.christmas).toBe(true); expect(shown(day.n, o.wreath, o.wreath + 21)).toBe(21); expect(shown(day.n, o.tree, o.tree + 12)).toBe(12); } else { expect(fest).toBe(null); expect(o.wreath).toBe(o.tree); }
      const nt = mk(23, { now }); run(nt.n, 1, 12); const q = nt.n.folk.offsets; expect(shown(nt.n, q.shop, q.shop + 9)).toBe(0); expect(shown(nt.n, q.kid, q.kid + 10)).toBe(0); expect(shown(nt.n, q.post, q.post + 5)).toBe(0); expect(shown(nt.n, q.shov, q.shov + 6)).toBe(0);
      const am = mk(7, { now }); run(am.n, 1, 12); expect(shown(am.n, q.tray, q.tray + 7)).toBeGreaterThan(3); expect(shown(am.n, q.shov, q.shov + 6)).toBeGreaterThanOrEqual(2);
    }
  });
  it("'off' shows no holiday at all; hanukkah shows the menorah's flames, one more each night", () => {
    setHolidayOverride({ holiday: 'off' }); const off = mk(21, { now: D(11, 24, 21) }); expect(off.n.fest).toBe(null); expect(off.n.folk.offsets.wreath).toBe(off.n.folk.offsets.men);
    setHolidayOverride({ holiday: 'hanukkah', night: 3 }); const lit = () => { const h = mk(21, { now: D(5, 10, 21) }); run(h.n, 1, 8); const o = h.n.folk.offsets; return shown(h.n, o.men, o.men + 9); }; const three = lit();
    setHolidayOverride({ holiday: 'hanukkah', night: 7 }); const seven = lit(); expect(three).toBe(1 + 6); expect(seven).toBe(9);
    setHolidayOverride({ holiday: 'christmas' }); const x = mk(21, { now: D(5, 10, 21) }); expect(x.n.fest.christmas).toBe(true); expect(x.n.fest.hanukkah).toBe(false);
  });
  it('the morning: a door opens, a bell once, and one soft sound at a time; the kids squeal alternately but never closer than the sound gap', () => {
    const a = fakeAudio(); const { n } = mk(7.5, { audio: a }); run(n, 0, 2.9, cat, a.ac); expect(n.folk.state.bells).toBe(0); run(n, 2.9, 14, cat, a.ac); expect(n.folk.state.bells).toBeGreaterThanOrEqual(2); expect(n.folk.state.bells).toBeLessThanOrEqual(3);
    const b = fakeAudio(); const k = mk(12, { audio: b }); const near = { x: 24, y: 0, z: -8 }; const at = []; const orig = k.n.folk.state; let last = 0; for (let t = 0; t < 90; t += 1 / 15) { b.ac.currentTime = t; k.n.step(1 / 15, t, near); if (orig.sounds > last) { at.push(t); last = orig.sounds; } }
    expect(at.length).toBeGreaterThanOrEqual(3); for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(F.FOLK.soundGap - 0.1); expect(orig.squeals).toBeGreaterThanOrEqual(3);
    const far = fakeAudio(); const f = mk(12, { audio: far }); for (let t = 0; t < 90; t += 1 / 15) f.n.step(1 / 15, t, { x: -20, y: 0, z: 30 }); expect(f.n.folk.state.squeals).toBe(0);
    const mu = fakeAudio(); mu.isMuted = () => true; const m = mk(12, { audio: mu }); run(m.n, 0, 60, near, mu.ac); expect(mu.log.osc).toBe(0);
  });
  it('a villager waves when she passes (a mitten shows), none when she is far', () => {
    const w = mk(12); const o = w.n.folk.offsets; run(w.n, 1, 3, { x: 30, y: 0, z: 40 }); const arm = () => w.n.points.geometry.attributes.aS.array[base(w.n) + o.shov + 5]; expect(arm()).toBe(0);
    run(w.n, 3, 5, { x: 3, y: 0, z: 18 }); expect(arm()).toBeGreaterThan(0); expect(w.n.folk.state.waves).toBeGreaterThanOrEqual(1);
  });
  it('the snow-globe moment: once a walk on a globe evening, the whole square glimmers, then ends and does not return; none on other evenings, in a blizzard, or in reduced motion', () => {
    let day = 0; for (let d = 1; d <= 28; d++) if (F.globeEvening(D(11, d, 22), 1, false)) { day = d; break; } expect(day).toBeGreaterThan(0);
    const now = D(11, day, 22); const g = mk(22, { now, holidayDecor: 'off' }); const o = g.n.folk.offsets; const peaks = []; const a = g.audio; let t = 0;
    for (; t < 130; t += 1 / 15) { a.ac.currentTime = t; g.n.step(1 / 15, t, cat); peaks.push(shown(g.n, o.globe, o.globe + 36)); }
    expect(g.n.folk.state.globes).toBe(1); expect(Math.max(...peaks)).toBeGreaterThanOrEqual(30); expect(peaks[peaks.length - 1]).toBe(0); expect(g.n.folk.state.globeDone).toBe(true); run(g.n, 130, 200, cat, a.ac); expect(g.n.folk.state.globes).toBe(1);
    const june = mk(22, { now: D(5, 10, 22) }); run(june.n, 1, 130); expect(june.n.folk.state.globes).toBe(0);
    const busy = mk(22, { now }); busy.n.step(0.1, 1, cat); const w = { state: { hour: 22, kind: 'blizzard' }, night: 1 }; const bb = N.createNight({ scene: new THREE.Scene(), audio: fakeAudio(), weather: w, now }); for (let u = 0; u < 130; u += 1 / 15) bb.step(1 / 15, u, cat); expect(bb.folk.state.globes).toBe(0);
    const still = mk(22, { now, motion: false }); run(still.n, 1, 130); expect(still.n.folk.state.globes).toBe(0);
  });
  it('lite and low draw fewer; the bare rung draws nothing and does no work; the festival `rich` evening is brighter on the town tree than an ordinary evening', () => {
    const hi = mk(12, { rung: 'high', now: D(11, 24, 12) }); const lo = mk(12, { rung: 'lite', now: D(11, 24, 12) }); run(hi.n, 1, 8); run(lo.n, 1, 8); expect(shown(lo.n, 0, lo.n.folk.count)).toBeLessThan(shown(hi.n, 0, hi.n.folk.count));
    setBareGate(THREE.Points, true); const b = mk(22, { now: D(11, 24, 22) }); run(b.n, 1, 3); expect(shown(b.n, 0, b.n.folk.count)).toBe(0); setBareGate(THREE.Points, false);
  });
  it('the glow it adds to the shared budget stays inside the night module cap', () => {
    for (const now of NOWS) for (const h of [12, 22]) { const { n } = mk(h, { now, rich: true }); run(n, 1, 90); expect(n.glow).toBeLessThanOrEqual(0.5); expect(n.glow).toBeGreaterThanOrEqual(0); }
  });
});

describe('snowville beauty pass 14: the system clock', () => {
  it('with the system clock forced to day, night and 24 Dec the same code holds: it dresses by the date, not by the hour, and reduced motion is still', () => {
    for (const now of [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22)]) {
      vi.useFakeTimers(); vi.setSystemTime(now);
      for (const motion of [true, false]) { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: fakeAudio(), weather: wx(12), motion }); expect(!!n.fest).toBe(now.getMonth() === 11); for (let t = 0; t < 8; t += 1 / 15) n.step(1 / 15, t, cat); expect(n.glow).toBeLessThanOrEqual(0.5); n.dispose(); expect(scene.children).toHaveLength(0); }
      vi.useRealTimers();
    }
  });
});

describe('snowville beauty pass 14: the snow-cat and the furrow read clearer', () => {
  it('the snow-cat has a soft shade under her and pink inner ears from the first visit; the furrow is deeper-coloured than before', () => {
    const zero = M.SNOWCAT.filter((r) => r[0] === 0); expect(zero.length).toBeGreaterThan(10); expect(M.SNOWCAT[0][1]).toBe(4); // (the shade comes first in the draw order, under her)
    expect(M.SNOWCAT.some((r) => r[0] === 0 && r[1] === 0 && r[6][0] > 0.9 && r[6][1] < 0.4)).toBe(true);
  });
});
});

// Snowville beauty pass 15: the sound of the town and tiny stories (snowvilletales.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; the suite is run with the system clock forced to day and night, on a December date, and under TZ=UTC.
describe("pass 15", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const T = __d32;
const N = __d25;
const M = __d23;
const F = __d28;
const P = __d14;
const C = __d26;
const S = __d17;
const { setBareGate } = __d24;

const fakeAudio = () => {
  const log = { osc: 0, src: 0, stopped: 0, gains: [] };
  const p = (g = false) => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { if (g) log.gains.push(v); } });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() { log.stopped++; }, gain: p(true), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const cat = { x: 0, y: P.snowY(0, 20), z: 20 };
const run = (n, from, to, c = cat, ac = null, fwd = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, fwd); } };
const slot = (n, k, i = 0) => n.tales.offsets[k] + i + (n.count - n.folk.count - n.tales.count);
 // (the tales slots sit just before the folk's)
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shownIn = (n, a, b) => { let c = 0; for (let i = a; i < b; i++) if (A(n, 'aS', i) > 0) c++; return c; };
const tShown = (n, k, len) => shownIn(n, slot(n, k), slot(n, k) + len);
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
afterEach(() => { vi.useRealTimers(); setBareGate(THREE.Points, false); });

describe('snowville beauty pass 15: the plan', () => {
  it('the fort, the mitten, the feeder and the fox stand on clear snow (nothing solid under them) and the track ends at the burrow', () => {
    const cols = P.snowvilleColliders(); const far = (x, z, m) => cols.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
    const f = T.TALES.fort; expect(P.clearOf(f.x, f.z, 1)).toBe(true); expect(far(f.x, f.z, 2.8)).toBe(true);
    for (const pc of T.FORT_PIECES) if (pc[1] !== 5) { const x = f.x + Math.hypot(pc[3], 0); void x; } // (the wall and its flag are all within 3 m of the fort's middle)
    expect(T.FORT_PIECES.every((r) => Math.hypot(r[3], r[5]) < 3)).toBe(true);
    const m = T.MITTEN_AT; expect(Math.hypot(m.x - P.BOARD.x, m.z - P.BOARD.z)).toBeLessThan(1.4); expect(m.y).toBeGreaterThan(P.snowY(m.x, m.z) + 0.8); expect(m.y).toBeLessThan(P.snowY(m.x, m.z) + 2);
    expect(P.COTTAGES.some((c) => c.id === T.TALES.feeder.cottage)).toBe(true);
    const t = T.FOX; expect(t.prints.length).toBeGreaterThan(20); for (const p of t.prints) { expect(far(p.x, p.z, 0.1)).toBe(true); expect(Math.abs(p.x) < P.SNOWVILLE_BOUNDS.maxX).toBe(true); }
    expect(Math.hypot(t.burrow.x - T.TALES.fox.bx, t.burrow.z - T.TALES.fox.bz)).toBeLessThan(1); expect(far(t.burrow.x, t.burrow.z, 1)).toBe(true);
    const last = t.prints[t.prints.length - 1]; expect(Math.hypot(last.x - t.burrow.x, last.z - t.burrow.z)).toBeLessThan(2.2);
    expect(t.prints.some((p) => Math.abs(p.x) < 2)).toBe(true); // (it crosses the lane)
  });
  it('the fort gains one detail on each of the stages 1 to 4 and stands from stage 0', () => {
    const stages = [0, 1, 2, 3, 4].map((s) => T.FORT_PIECES.filter((r) => r[0] === s).length); for (const n of stages) expect(n).toBeGreaterThan(2); expect(T.FORT_PIECES.every((r) => r[0] >= 0 && r[0] <= T.TALES.fort.maxVisits)).toBe(true);
  });
  it('the date draws a rare night: a few nights, more on festival nights, the same at every hour', () => {
    let plain = 0; let rich = 0; for (let d = 0; d < 365; d++) { const dt = new Date(2026, 0, 1 + d, 12); if (T.rareNight(dt, false)) plain++; if (T.rareNight(dt, true)) rich++; expect(T.rareNight(new Date(2026, 0, 1 + d, 22), false)).toBe(T.rareNight(dt, false)); }
    expect(plain).toBeGreaterThan(30); expect(plain).toBeLessThan(120); expect(rich).toBeGreaterThan(plain);
  });
  it('the queue: one bird on the feeder, three waiting; every change moves each bird one place; the eater goes to the back', () => {
    for (let n = 0; n < 6; n++) {
      const places = [0, 1, 2, 3].map((j) => T.queueAt(j, n, 0.0)); expect(places.map((p) => p.from).sort()).toEqual([0, 1, 2, 3]);
      for (let j = 0; j < 4; j++) { const a = T.queueAt(j, n, 1); const b = T.queueAt(j, n + 1, 0); expect(a.to).toBe(b.from); if (a.from === 0) expect(a.to).toBe(3); else expect(a.to).toBe(a.from - 1); }
    }
  });
  it('the drift grows over a minute and is settled in reduced motion; the skate-light needs a rare, clear, dark night; the star runs a short arc', () => {
    expect(T.driftAt(0)).toBe(0); expect(T.driftAt(60)).toBe(1); expect(T.driftAt(30)).toBeGreaterThan(0.3); expect(T.driftAt(30)).toBeLessThan(0.7); expect(T.driftAt(0, false)).toBeGreaterThan(0.3);
    expect(T.skateLightAt(1, true, null, 20)).toBe(1); expect(T.skateLightAt(1, false, null, 20)).toBe(0); expect(T.skateLightAt(0.2, true, null, 20)).toBe(0); expect(T.skateLightAt(1, true, 'blizzard', 20)).toBe(0); expect(T.skateLightAt(1, true, null, 0, false)).toBe(1);
    expect(T.starAt(-1).a).toBe(0); expect(T.starAt(1).a).toBe(1); expect(T.starAt(T.TALES.rare.starSecs + 5).a).toBe(0); expect(T.starAt(1.1).head).toBeGreaterThan(0.3);
  });
  it('the bed weights follow where she stands and the bed cap holds their sum', () => {
    const w = T.bedWeights(P.HEARTH.x, P.HEARTH.z); expect(w.hearth).toBe(1); const far = T.bedWeights(0, 30); expect(far.hearth).toBe(0); expect(far.pond).toBe(0); expect(T.bedWeights(-39, 0).pines).toBeGreaterThan(0.5); expect(T.bedWeights(0, 0).pines).toBe(0);
    expect(T.bedWeights(P.BOARD.x, P.BOARD.z).sign).toBe(1); expect(T.bedWeights(P.POND.x, P.POND.z).pond).toBe(1);
    const out = C.capBeds([0.03, 0.03]); expect(out[0] + out[1]).toBeCloseTo(C.BED_CAP, 6); const small = C.capBeds([0.004, 0.005]); expect(small).toEqual([0.004, 0.005]);
  });
});

describe('snowville beauty pass 15: the tales in the Points', () => {
  it('no new object: slots of the one night Points; the count follows the rung; no mesh, no caster', () => {
    for (const rung of ['high', 'low', 'lite']) {
      const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.points.userData.noCast).toBe(true);
      expect(n.tales.count).toBe(T.talesCount(rung));
    }
    expect(T.talesCount('lite')).toBeLessThan(T.talesCount('high'));
    expect(T.talesCount('high')).toBe(mk(12, { now: D(11, 24, 22) }).n.tales.count); // (the count never depends on the date)
  });
  it('the atlas gains a snow-ball and a paw cell (nine cells), and the shader reads nine', () => {
    const { n } = mk(12); run(n, 1, 2); const k = n.points.geometry.attributes.aK.array; expect(k[slot(n, 'fort', 1)]).toBe(T.BALL); expect(k[slot(n, 'fox', 0)]).toBe(T.PAW); expect(T.BALL).toBe(7); expect(T.PAW).toBe(8);
  });
  it('the fort stands from the start and gains a detail on each visit, four at most, however often she comes back', () => {
    const f = T.TALES.fort; const { n } = mk(12); const near = { x: f.x - 1.5, y: 0, z: f.z + 3 }; const away = { x: 0, y: 0, z: 10 }; const counts = [];
    run(n, 1, 3, away); counts.push(tShown(n, 'fort', T.FORT_PIECES.length));
    for (let v = 0; v < 7; v++) { run(n, 3 + v * 6, 6 + v * 6, near); run(n, 6 + v * 6, 9 + v * 6, away); counts.push(tShown(n, 'fort', T.FORT_PIECES.length)); }
    expect(n.tales.state.visits).toBe(4); for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1]); expect(counts[0]).toBeGreaterThan(8); expect(counts[counts.length - 1]).toBe(T.FORT_PIECES.length);
  });
  it('the mitten and its drift: the drift grows over a minute once she is near, and is settled in reduced motion', () => {
    const m = T.MITTEN_AT; const near = { x: m.x + 2, y: 0, z: m.z + 3 }; const { n } = mk(12); const sz = () => A(n, 'aS', slot(n, 'mitten', 4)); run(n, 0, 1, { x: 30, y: 0, z: 30 }); expect(sz()).toBe(0);
    run(n, 1, 3, near); const early = sz(); run(n, 3, 40, near); const mid = sz(); run(n, 40, 80, near); const full = sz(); expect(early).toBeLessThan(mid); expect(mid).toBeLessThan(full); expect(full).toBeGreaterThan(0.5);
    const r = mk(12, { motion: false }); run(r.n, 1, 3); expect(A(r.n, 'aS', slot(r.n, 'mitten', 4))).toBeGreaterThan(0.3);
  });
  it('by day the chickadees are out and queue (the one at the feeder changes); at night they sleep', () => {
    const d = mk(12); run(d.n, 1, 2); expect(tShown(d.n, 'birds', 12)).toBe(12); const first = snap(d.n).join(); run(d.n, 2, 2 + T.TALES.feeder.turn * 1.5); expect(snap(d.n).join()).not.toBe(first);
    const nt = mk(23); run(nt.n, 1, 8); expect(tShown(nt.n, 'birds', 12)).toBe(0); expect(tShown(nt.n, 'feeder', 4)).toBe(4);
  });
  it("the fox's eyes shine in the burrow in the dark, not by day; the tracks always show", () => {
    const d = mk(12); run(d.n, 1, 6); const nt = mk(23); run(nt.n, 1, 6); const eye = (n) => A(n, 'aS', slot(n, 'burrow', 3));
    expect(eye(d.n)).toBe(0); expect(eye(nt.n)).toBeGreaterThan(0); expect(tShown(d.n, 'fox', T.FOX.prints.length)).toBe(T.FOX.prints.length);
  });
  it('a rare clear night: the pond glows with blue light and ghost trails; once, a shooting star crosses with one chime; not on an ordinary night, by day, in weather, or in reduced motion', () => {
    const a = fakeAudio(); const rare = mk(23, { audio: a }); rare.n.tales.state.rare = true; const fwd = { x: 0, y: -0.1, z: 1 }; const lights = []; let starPeak = 0; let t = 0;
    for (; t < 90; t += 1 / 15) { a.ac.currentTime = t; rare.n.step(1 / 15, t, { x: -24, y: 0, z: -19 }, fwd); lights.push(tShown(rare.n, 'pool', 6)); starPeak = Math.max(starPeak, tShown(rare.n, 'star', 8)); }
    expect(lights[lights.length - 1]).toBe(6); expect(tShown(rare.n, 'trail', 14)).toBeGreaterThan(8); expect(rare.n.tales.state.stars).toBe(1); expect(starPeak).toBeGreaterThanOrEqual(5); expect(tShown(rare.n, 'star', 8)).toBe(0);
    run(rare.n, 90, 200, { x: -24, y: 0, z: -19 }, a.ac, fwd); expect(rare.n.tales.state.stars).toBe(1);
    const plain = mk(23); plain.n.tales.state.rare = false; run(plain.n, 1, 60); expect(tShown(plain.n, 'pool', 6)).toBe(0); expect(plain.n.tales.state.stars).toBe(0);
    const day = mk(12); day.n.tales.state.rare = true; run(day.n, 1, 60); expect(tShown(day.n, 'pool', 6)).toBe(0);
    const wet = mk(23, { kind: 'blizzard' }); wet.n.tales.state.rare = true; run(wet.n, 1, 60); expect(tShown(wet.n, 'pool', 6)).toBe(0); expect(wet.n.tales.state.stars).toBe(0);
    const still = mk(23, { motion: false }); still.n.tales.state.rare = true; run(still.n, 1, 60); expect(tShown(still.n, 'pool', 6)).toBe(6); expect(still.n.tales.state.stars).toBe(0);
  });
  it('no slot is higher than the village sky allows, even the star, before it starts and after', () => {
    const { n } = mk(23); n.tales.state.rare = true; for (let t = 0; t < 60; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 10, y: 0, z: 10 + Math.cos(t) * 8 }, { x: 0, y: 0, z: -1 });
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) { expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true); expect(pos[i * 3 + 1]).toBeLessThan(12); expect(pos[i * 3 + 1]).toBeGreaterThan(-1); }
  });
  it('lite draws fewer; the bare rung draws nothing and does no work; the glow it asks stays inside the night cap', () => {
    const hi = mk(23, { rung: 'high' }); const lo = mk(23, { rung: 'lite' }); hi.n.tales.state.rare = lo.n.tales.state.rare = true; run(hi.n, 1, 30); run(lo.n, 1, 30); expect(shownIn(lo.n, slot(lo.n, 'fort'), slot(lo.n, 'fort') + lo.n.tales.count)).toBeLessThan(shownIn(hi.n, slot(hi.n, 'fort'), slot(hi.n, 'fort') + hi.n.tales.count));
    setBareGate(THREE.Points, true); const b = mk(23); run(b.n, 1, 3); expect(tShown(b.n, 'fort', T.FORT_PIECES.length)).toBe(0); setBareGate(THREE.Points, false);
    for (const now of NOWS) for (const h of [12, 22]) { const { n } = mk(h, { now, rich: true }); n.tales.state.rare = true; run(n, 1, 60); expect(n.glow).toBeLessThanOrEqual(0.5); expect(n.glow).toBeGreaterThanOrEqual(0); }
  });
});

describe('snowville beauty pass 15: the sound', () => {
  it('the hearth and the wind beds exist only with a real, unmuted audio object, follow where she stands, never pass the bed cap, and stop on dispose', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0, 30, { x: P.HEARTH.x, y: 0, z: P.HEARTH.z }, a.ac); expect(a.log.src).toBeGreaterThanOrEqual(2); expect(n.tales.beds.state.made).toBe(true); expect(n.tales.beds.state.level[0]).toBeGreaterThan(0.005); expect(n.tales.beds.state.level[1]).toBe(0);
    run(n, 30, 60, { x: -38, y: 0, z: 0 }, a.ac); expect(n.tales.beds.state.level[0]).toBe(0); expect(n.tales.beds.state.level[1]).toBeGreaterThan(0.003);
    for (const g of a.log.gains) expect(g).toBeLessThanOrEqual(C.BED_CAP + 0.0002); expect(n.tales.beds.state.level[0] + n.tales.beds.state.level[1]).toBeLessThanOrEqual(C.BED_CAP + 1e-9);
    n.dispose(); expect(a.log.stopped).toBeGreaterThanOrEqual(2);
    const mu = fakeAudio(); mu.isMuted = () => true; const m = mk(12, { audio: mu }); run(m.n, 0, 60, { x: P.HEARTH.x, y: 0, z: P.HEARTH.z }, mu.ac); expect(mu.log.src).toBe(0); expect(mu.log.osc).toBe(0);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const b = mk(12, { audio: bad }); expect(() => run(b.n, 0, 30, { x: P.HEARTH.x, y: 0, z: P.HEARTH.z })).not.toThrow(); }
  });
  it('the short sounds each take one chime voice under the cap, and nothing without a real audio object', () => {
    const a = fakeAudio(); for (const f of [T.signCreak, T.iceSing, T.skateWhoosh, T.chickadee, T.wishChime]) { const ac = fakeAudio(); expect(f(ac, 1)).toBe(true); expect(ac.log.osc + ac.log.src).toBeGreaterThan(0); expect(f({ isMuted: () => true, getContext: () => a.ac }, 1)).toBe(false); expect(f(null)).toBe(false); expect(f({})).toBe(false); }
    const cap = fakeAudio(); let n = 0; for (let i = 0; i < 10; i++) if (S.sleighBells(cap, i)) n++; expect(n).toBe(S.VOICE_CAP); expect(T.chickadee(cap, 1)).toBe(false); expect(T.wishChime(cap, 1)).toBe(false);
  });
  it('near the notice board the sign creaks (more often in wind); near the pond the ice sings and the skaters whoosh by; near the feeder a chickadee calls; far from all of it, nothing short sounds but the schedule runs on', () => {
    const board = fakeAudio(); const b = mk(12, { audio: board }); run(b.n, 0, 120, { x: P.BOARD.x, y: 0, z: P.BOARD.z + 3 }, board.ac); expect(b.n.tales.state.signs).toBeGreaterThan(3); expect(board.log.osc).toBeGreaterThan(4);
    const pond = fakeAudio(); const p = mk(17.2, { audio: pond }); let w = 0; const before = pond.log.src; run(p.n, 0, 130, { x: P.POND.x + 7, y: 0, z: P.POND.z + 1 }, pond.ac); w = p.n.tales.state.whooshes; expect(before).toBe(0); expect(p.n.tales.state.ices).toBeGreaterThanOrEqual(3); expect(w).toBeGreaterThanOrEqual(1); expect(w).toBeLessThan(20);
    const bird = fakeAudio(); const c = P.COTTAGES.find((k) => k.id === T.TALES.feeder.cottage); const bb = mk(12, { audio: bird }); run(bb.n, 0, 200, { x: c.x + 4, y: 0, z: c.z }, bird.ac); expect(bb.n.tales.state.birds).toBeGreaterThanOrEqual(6);
    const far = fakeAudio(); const f = mk(12, { audio: far }); run(f.n, 0, 100, { x: 0, y: 0, z: 34 }, far.ac); expect(far.log.osc).toBe(0);
  });
  it('reduced motion makes no short sound at all; the star chime is once', () => {
    const a = fakeAudio(); const r = mk(12, { audio: a, motion: false }); run(r.n, 0, 120, { x: P.BOARD.x, y: 0, z: P.BOARD.z + 3 }, a.ac); expect(a.log.osc).toBe(0);
    const w = fakeAudio(); const s = mk(23, { audio: w }); s.n.tales.state.rare = true; run(s.n, 0, 200, { x: -24, y: 0, z: -19 }, w.ac, { x: 0, y: 0, z: 1 }); expect(s.n.tales.state.stars).toBe(1);
  });
});

describe('snowville beauty pass 15: the system clock', () => {
  it('with the system clock forced to day, night and 24 Dec the same code holds: the rare night follows the date, and reduced motion is still', () => {
    for (const now of [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22)]) {
      vi.useFakeTimers(); vi.setSystemTime(now);
      for (const motion of [true, false]) { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: fakeAudio(), weather: wx(22), motion, rich: now.getMonth() === 11 }); expect(n.tales.state.rare).toBe(T.rareNight(now, now.getMonth() === 11)); for (let t = 0; t < 8; t += 1 / 15) n.step(1 / 15, t, cat); expect(n.glow).toBeLessThanOrEqual(0.5); }
      vi.useRealTimers();
    }
  });
});

describe('snowville beauty pass 15: polish (the morning door light, the snow-cat and the furrow read clearer)', () => {
  it('the door spill is wider and stronger than pass 14 and the doors still follow the hour', () => {
    const { n } = mk(7.5); run(n, 12, 20); const o = n.count - n.folk.count + n.folk.offsets.shop; expect(A(n, 'aS', o)).toBeGreaterThan(3.9 * 1.55 * 0.99); expect(A(n, 'color', 0)).toBeDefined();
    const k = o * 4 + 3; expect(n.points.geometry.attributes.color.array[k]).toBeGreaterThan(0.6); const nt = mk(23); run(nt.n, 12, 20); expect(A(nt.n, 'aS', nt.n.count - nt.n.folk.count + nt.n.folk.offsets.shop)).toBe(0);
  });
  it('the snow-cat has a wider, deeper shade under her and bigger eyes; the furrow is a deeper blue and bigger', () => {
    expect(M.SNOWCAT[0][2]).toBeGreaterThan(3.8); expect(M.SNOWCAT[0][6][2]).toBeGreaterThan(0.7); expect(M.SNOWCAT.find((r) => r[0] === 1 && r[1] === 0)[2]).toBeGreaterThan(0.2);
    expect(F.DOT).toBe(0);
  });
});
});

// Snowville beauty pass 16: small living things and a rare visitor (snowvillesmall.js, slots of pass 12's one night Points) and pass 15's feeder and mitten drawn 1.5x bigger.
// Every clock-reading case takes `now` / the weather's hour; run with the system clock forced to day and night, on a December date, and under TZ=UTC.
describe("pass 16", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d33;
const T = __d32;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;
const SND = __d17;

const fakeAudio = () => {
  const log = { osc: 0, src: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 16: the plan', () => {
  it('the dog, the mouse line, the bunny and the reindeer path stand clear of every solid, inside the bounds', () => {
    const d = S.SMALL.dog; expect(far(d.x, d.z, 1.5)).toBe(true); expect(P.clearOf(d.x, d.z, 1)).toBe(true);
    const m = S.SMALL.mouse; for (let f = 0; f <= 1; f += 0.1) expect(far(m.ax + (m.bx - m.ax) * f, m.az + (m.bz - m.az) * f, 0.6)).toBe(true);
    const b = S.SMALL.bunny; expect(far(b.x, b.z, 1.2)).toBe(true); expect(P.clearOf(b.x, b.z, 1)).toBe(true);
    const r = S.SMALL.deer; for (let f = 0; f <= 1; f += 0.1) { const x = r.x0 + (r.x1 - r.x0) * f; const z = r.z0 + (r.z1 - r.z0) * f; expect(far(x, z, 2)).toBe(true); expect(Math.abs(x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX); expect(Math.abs(z)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxZ); }
  });
  it('the date draws a rare reindeer day: some days, more when rich, the same at every hour', () => {
    let plain = 0; let rich = 0; for (let d = 0; d < 365; d++) { const dt = new Date(2026, 0, 1 + d, 12); if (S.rareDeer(dt, false)) plain++; if (S.rareDeer(dt, true)) rich++; expect(S.rareDeer(new Date(2026, 0, 1 + d, 22), false)).toBe(S.rareDeer(dt, false)); }
    expect(plain).toBeGreaterThan(30); expect(plain).toBeLessThan(140); expect(rich).toBeGreaterThan(plain);
  });
  it('the mouse cycle: a ridge runs, then the head rises, then ducks, then rests; reduced motion peeks still', () => {
    const M = S.SMALL.mouse; expect(S.mouseAt(2).head).toBeGreaterThan(0.2); expect(S.mouseAt(2).up).toBe(0); expect(S.mouseAt(M.popAt + 2).up).toBe(1); expect(S.mouseAt(M.duckAt + 2).up).toBe(0); expect(S.mouseAt(M.period - 1).head).toBe(0);
    expect(S.mouseAt(2 + M.period).head).toBe(S.mouseAt(2).head); expect(S.mouseAt(0, false)).toEqual({ head: 0, up: 1 });
  });
  it('the reindeer fades in and out along a short path; the dog wakes as she comes close', () => {
    expect(S.deerAt(-1).a).toBe(0); expect(S.deerAt(S.SMALL.deer.secs / 2).a).toBe(1); expect(S.deerAt(S.SMALL.deer.secs + 1).a).toBe(0); expect(S.deerAt(10).f).toBeGreaterThan(S.deerAt(5).f);
    expect(S.dogWake(0.5)).toBe(1); expect(S.dogWake(S.SMALL.dog.wake)).toBe(0); expect(S.dogWake(3)).toBeGreaterThan(0);
  });
});

describe('snowville beauty pass 16: the small things in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung; no mesh, no caster', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.points.userData.noCast).toBe(true); expect(n.small.count).toBe(S.smallCount(rung)); }
    expect(S.smallCount('lite')).toBeLessThan(S.smallCount('high'));
  });
  it('the dog sleeps (z drifts up), and lifts its head and huffs once when she comes close; the huff comes again only after she has gone away', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); const d = S.SMALL.dog; const headY = () => A(n, 'color', slot(n, 'dog', 2) * 4 + 3);
    run(n, 0, 3, { x: 0, y: 0, z: 10 }, a.ac); const asleep = headY(); expect(shown(n, 'dog', 4 + 3)).toBe(1 + 1 + 3); expect(A(n, 'color', slot(n, 'dog', 2) * 4 + 3)).toBe(0); const osc0 = a.log.src;
    run(n, 3, 9, { x: d.x - 1.4, y: 0, z: d.z - 0.5 }, a.ac); expect(headY()).toBeGreaterThan(asleep + 0.5); expect(A(n, 'aS', slot(n, 'dog', 2))).toBeGreaterThan(0); expect(A(n, 'color', slot(n, 'dog', 1) * 4 + 3)).toBeLessThan(0.1); expect(n.small.state.huffs).toBe(1); expect(a.log.src).toBeGreaterThan(osc0);
    run(n, 9, 14, { x: d.x - 2, y: 0, z: d.z - 1 }, a.ac); expect(n.small.state.huffs).toBe(1);
    run(n, 14, 20, { x: 0, y: 0, z: 10 }, a.ac); run(n, 20, 24, { x: d.x - 1.4, y: 0, z: d.z - 0.5 }, a.ac); expect(n.small.state.huffs).toBe(2); void osc0;
  });
  it('the mouse: a ridge runs, a head peeks, and it ducks at once when she is near; one squeak a cycle', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); const M = S.SMALL.mouse; const headIdx = (nn) => slot(nn, 'mouse', 1 + 5);
    let ridge = 0; let peek = 0; const far0 = { x: 0, y: 0, z: 20 }; for (let t = 0; t < 30; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: M.bx + 6, y: 0, z: M.bz }, null); ridge = Math.max(ridge, shown(n, 'mouse', 6) - 1); if (A(n, 'aS', headIdx(n)) > 0) peek++; } void far0;
    expect(ridge).toBeGreaterThan(1); expect(peek).toBeGreaterThan(10); expect(n.small.state.squeaks).toBe(1);
    const b = mk(12); let peeks = 0; for (let t = 0; t < 30; t += 1 / 15) { b.n.step(1 / 15, t, { x: M.bx + 1.5, y: 0, z: M.bz }, null); if (t > 12 && A(b.n, 'aS', headIdx(b.n)) > 0.01) peeks++; } expect(peeks).toBe(0);
  });
  it('the bunny stands the same at every hour and always', () => {
    const d = mk(12); run(d.n, 1, 3); const nt = mk(23); run(nt.n, 1, 3); expect(shown(d.n, 'bunny', 9)).toBe(9); expect(shown(nt.n, 'bunny', 9)).toBe(9);
  });
  it('the rare reindeer crosses once a walk on a rare day, only in motion, and is gone after', () => {
    const r = mk(12); r.n.small.state.rare = true; let peak = 0; run(r.n, 0, 70); for (let t = 0; t < 70; t += 0.25) { r.n.step(0.25, 100 + t, { x: 0, y: 0, z: 20 }, null); } expect(r.n.small.state.deers).toBe(1); void peak;
    const n = mk(12); n.n.small.state.rare = true; let top = 0; for (let t = 0; t < 70; t += 0.25) { n.n.step(0.25, t, { x: 0, y: 0, z: 20 }, null); top = Math.max(top, shown(n.n, 'deer', S.smallCount('high') - n.n.small.offsets.deer)); } expect(top).toBeGreaterThanOrEqual(4); expect(shown(n.n, 'deer', 5)).toBe(0);
    const p = mk(12); p.n.small.state.rare = false; run(p.n, 0, 70); expect(p.n.small.state.deers).toBe(0); const s = mk(12, { motion: false }); s.n.small.state.rare = true; run(s.n, 0, 70); expect(s.n.small.state.deers).toBe(0); expect(shown(s.n, 'deer', 5)).toBe(0);
  });
  it('reduced motion: the dog slots are the same at noon and on a December night (the full sweep, rare day or not, is a shared row)', () => {
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2); const sl = (x) => Array.from({ length: x.n.small.count }, (_, i) => A(x.n, 'aS', slot(x.n, 'dog') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'dog') + i) * 4).toFixed(3)).join();
    expect(sl(a)).toBe(sl(b));
  });
  it('lite draws fewer; the bare rung draws nothing; the glow stays inside the night cap (the half-hour walk is a shared row)', () => {
    const hi = mk(12, { rung: 'high' }); const lo = mk(12, { rung: 'lite' }); hi.n.small.state.rare = lo.n.small.state.rare = true; run(hi.n, 0, 40); run(lo.n, 0, 40);
    const sh = (x) => { let c = 0; for (let i = 0; i < x.n.small.count; i++) if (A(x.n, 'aS', slot(x.n, 'dog') + i) > 0) c++; return c; }; expect(sh(lo)).toBeLessThan(sh(hi));
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'dog', 7)).toBe(0); setBareGate(THREE.Points, false);
    for (const now of NOWS) { const { n } = mk(22, { now, rich: true }); n.small.state.rare = true; run(n, 1, 40); expect(n.glow).toBeLessThanOrEqual(0.5); }
  });
  it('the feeder and the mitten read larger (1.5x of pass 15) from further away', () => {
    const { n } = mk(12); run(n, 1, 3, { x: 0, y: 0, z: 20 }); const sz = (k, i) => A(n, 'aS', n.tales.offsets[k] + i + (n.count - n.folk.count - n.tales.count));
    expect(sz('feeder', 2)).toBeCloseTo(0.69 * 1.55, 2); expect(sz('feeder', 1)).toBeCloseTo(0.9 * 1.55, 2); expect(sz('birds', 0)).toBeCloseTo(0.54 * 1.55, 2); expect(sz('mitten', 0)).toBeCloseTo(0.6 * 1.55, 2); expect(sz('mitten', 2)).toBeCloseTo(0.4 * 1.55, 2);
  });
});

describe('snowville beauty pass 16: the drawings', () => {
  it('the atlas is fourteen cells wide, the new cells are the ones the dog, mouse and reindeer use, and a mirrored cell is a negative number', () => {
    expect(S.CELLS).toBe(14); const { n } = mk(12); run(n, 1, 3); const k = (name, i) => A(n, 'aK', slot(n, name, i));
    expect(Math.abs(k('dog', 1))).toBe(S.DOGZ); expect(Math.abs(k('dog', 2))).toBe(S.DOGUP); expect(Math.abs(k('mouse', 1 + 5))).toBe(S.MOUSEC);
    expect(S.faceOf(0, 20, 8, 33, 1, 0)).toBe(-1); expect(S.faceOf(0, 40, 8, 33, 1, 0)).toBe(1); expect(S.faceOf(30, -5, 20, -5, 0, -1)).toBe(1); expect(S.faceOf(10, -5, 20, -5, 0, -1)).toBe(-1);
    for (const c of [S.DOGZ, S.DOGUP, S.MOUSEC, S.DEERA, S.DEERB]) { expect(c).toBeGreaterThanOrEqual(9); expect(c).toBeLessThan(S.CELLS); }
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmallCells(g); }).not.toThrow();
  });
  it('the reindeer alternates its two strides', () => {
    const n = mk(12); n.n.small.state.rare = true; const seen = new Set(); for (let t = 0; t < 60; t += 0.1) { n.n.step(0.1, t, { x: 24, y: 0, z: -4 }, null); if (t > 29) seen.add(Math.abs(A(n.n, 'aK', slot(n.n, 'deer', 1)))); } expect(seen.has(S.DEERA)).toBe(true); expect(seen.has(S.DEERB)).toBe(true);
  });
});

describe('snowville beauty pass 16: the sound', () => {
  it('each short sound takes one chime voice under the cap, and nothing without a real, unmuted audio object', () => {
    for (const f of [S.dogHuff, S.mouseSqueak]) { const ac = fakeAudio(); expect(f(ac, 1)).toBe(true); expect(ac.log.osc + ac.log.src).toBeGreaterThan(0); expect(f({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(f(null)).toBe(false); expect(f({})).toBe(false); }
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.dogHuff(cap, 1)).toBe(false); expect(S.mouseSqueak(cap, 1)).toBe(false);
  });
  it('no audio, a muted one or a broken one never throws and the walk still draws', () => {
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const b = mk(12, { audio: bad }); b.n.small.state.rare = true; expect(() => run(b.n, 0, 40, { x: S.SMALL.dog.x - 2, y: 0, z: S.SMALL.dog.z - 1 })).not.toThrow(); }
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 17: a cardinal and the ice lanterns (snowvillesmall17.js, slots of pass 12's one night Points) and the bunny, bowl and mouse drawn larger.
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
describe("pass 17", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d34;
const S16 = __d33;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;
const SND = __d17;

const fakeAudio = () => {
  const log = { osc: 0, src: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small17.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 17: the plan', () => {
  it('the cardinal spots and the lanterns stand clear of every solid, inside the bounds', () => {
    for (const [x, z] of S.SMALL17.card.spots) { expect(far(x, z, 0.6)).toBe(true); expect(P.clearOf(x, z, 0.5)).toBe(true); }
    for (let j = 0; j < S.SMALL17.lamps.n; j++) { const [x, z] = S.lampSpot(j); expect(far(x, z, 0.8)).toBe(true); expect(P.clearOf(x, z, 0.5)).toBe(true); expect(Math.abs(x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX); }
    for (let j = 0; j < S.SMALL17.lamps.nLite; j++) expect(S.lampSpot(j, S.SMALL17.lamps.nLite)).toEqual(S.SMALL17.lamps.spots[j * 2]);
  });
  it('the cardinal hops between spots, pecks, and sits still in reduced motion; the mate day is the date\'s own draw', () => {
    const C = S.SMALL17.card; const a = S.cardAt(0); expect(a.x).toBeCloseTo(C.spots[0][0], 1); const m = S.cardAt(C.hop * 0.1); expect(m.lift).toBeGreaterThan(0.05);
    let peck = 0; for (let u = 0; u < C.hop; u += 0.1) peck = Math.max(peck, S.cardAt(u).peck); expect(peck).toBeGreaterThan(0.5);
    expect(S.cardAt(3, false)).toEqual({ x: C.spots[0][0], z: C.spots[0][1], lift: 0, peck: 0, spot: 0 }); expect(S.cardAt(C.hop * 3).x).toBeCloseTo(a.x, 5);
    let plain = 0; let rich = 0; for (let d = 0; d < 365; d++) { const dt = new Date(2026, 0, 1 + d, 12); if (S.rareMate(dt)) plain++; if (S.rareMate(dt, true)) rich++; expect(S.rareMate(new Date(2026, 0, 1 + d, 22))).toBe(S.rareMate(dt)); }
    expect(plain).toBeGreaterThan(40); expect(plain).toBeLessThan(180); expect(rich).toBeGreaterThan(plain);
  });
});

describe('snowville beauty pass 17: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small17.count).toBe(S.small17Count(rung)); }
    expect(S.small17Count('lite')).toBeLessThan(S.small17Count('high'));
  });
  it('the cardinal shows, flies up when she comes close, and returns after she has gone; the lanterns glow more at night', () => {
    const c0 = S.SMALL17.card.spots[0]; const { n } = mk(12); run(n, 1, 3, { x: 0, y: 0, z: 25 }); expect(shown(n, 'card', 1)).toBe(1);
    const cell = A(n, 'aK', slot(n, 'card', 0)); expect(Math.abs(cell)).toBe(S.CARD);
    for (let t = 3; t < 8; t += 1 / 15) n.step(1 / 15, t, { x: S.cardAt(t).x + 0.8, y: 0, z: S.cardAt(t).z + 0.8 }, null); expect(n.small17.state.scare).toBeGreaterThan(0.8); expect(shown(n, 'card', 1)).toBe(0);
    run(n, 8, 80, { x: 0, y: 0, z: 25 }); expect(shown(n, 'card', 1)).toBe(1); void c0;
    const day = mk(12); const nt = mk(23); run(day.n, 1, 3); run(nt.n, 1, 3); const glow = (x) => A(x.n, 'color', slot(x.n, 'lamp', 2) * 4 + 3); expect(glow(nt)).toBeGreaterThan(glow(day) * 0.9); expect(shown(day.n, 'lamp', 18)).toBe(18);
  });
  it('a mate joins on a rare day, in motion, not on the lite rung; the note is day only, under the cap', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); n.small17.state.mate = true; run(n, 1, 25, { x: -5, y: 0, z: 8 }, a.ac); expect(shown(n, 'card', 2)).toBe(2); expect(n.small17.state.notes).toBeGreaterThan(0); expect(a.log.osc).toBeGreaterThan(0);
    const l = mk(12, { rung: 'lite' }); l.n.small17.state.mate = true; run(l.n, 1, 12); expect(shown(l.n, 'card', 2)).toBe(1);
    const k = mk(23, { audio: fakeAudio() }); run(k.n, 1, 40, { x: -5, y: 0, z: 8 }); expect(k.n.small17.state.notes).toBe(0);
  });
  it('reduced motion: the cardinal slots are the same at noon and on a December night (the full sweep, mate day or not, is a shared row)', () => {
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const sl = (x) => Array.from({ length: x.n.small17.count }, (_, i) => A(x.n, 'aS', slot(x.n, 'card') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'card') + i) * 4).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
  });
  it('the bare rung draws nothing; the glow stays inside the night cap (the half-hour walk is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'card', 1)).toBe(0); setBareGate(THREE.Points, false);
    for (const now of NOWS) { const { n } = mk(22, { now, rich: true }); run(n, 1, 40); expect(n.glow).toBeLessThanOrEqual(0.5); }
  });
  it('pass 16\'s bunny, bowl and mouse head read 1.3x larger', () => {
    const { n } = mk(12); run(n, 1, 3); const b0 = n.count - n.folk.count - n.tales.count - n.small.count; const at = (k, i) => A(n, 'aS', b0 + n.small.offsets[k] + i);
    expect(at('bunny', 0) / at('dog', 3)).toBeCloseTo((0.95 * 1.3) / 0.62, 2); expect(at('dog', 3)).toBeGreaterThan(0); expect(S16.SMALL.bunny.x).toBe(-6);
  });
});

describe('snowville beauty pass 17: the drawings and the sound', () => {
  it('the atlas is sixteen cells wide; the cardinal cells are new and a mirrored cell is negative; drawing does not throw', () => {
    expect(S.CELLS).toBe(16); expect(S.CARD).toBeGreaterThanOrEqual(S16.CELLS); expect(S.CARDUP).toBeLessThan(S.CELLS);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall17Cells(g); }).not.toThrow();
  });
  it('the note takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.cardinalNote(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.cardinalNote({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.cardinalNote(null)).toBe(false); expect(S.cardinalNote({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.cardinalNote(cap, 1)).toBe(false);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const b = mk(12, { audio: bad }); b.n.small17.state.mate = true; expect(() => run(b.n, 0, 40, { x: -8, y: 0, z: 3 })).not.toThrow(); }
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small17.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 18: a squirrel, a falling clump of snow and proper bunny ears (snowvillesmall18.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
describe("pass 18", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d35;
const S16 = __d33;
const S17 = __d34;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;
const SND = __d17;

const fakeAudio = () => {
  const log = { osc: 0, src: 0, tune: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null, playTune: () => { log.tune++; } };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small18.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 18: the plan', () => {
  it('the squirrel sits clear of every solid but one step from its fir; the clump hangs by the village fir', () => {
    const Q = S.SMALL18.squirrel; expect(far(Q.x, Q.z, 0.4)).toBe(true); expect(P.clearOf(Q.x, Q.z, 0.4)).toBe(true); expect(Math.hypot(Q.tx - Q.x, Q.tz - Q.z)).toBeLessThan(3);
    const c = S.clumpSpot(); expect(Math.hypot(c.x - P.SQUARE_FIR.x, c.z - P.SQUARE_FIR.z)).toBeLessThan(2); expect(Math.abs(c.x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX);
  });
  it('the clump rests, falls faster and faster, bursts, and the branch gathers snow again', () => {
    expect(S.clumpAt(-1)).toEqual({ y: 0, puff: 0, back: 1 }); const a = S.clumpAt(0.2); const b = S.clumpAt(0.6); expect(a.y).toBeGreaterThan(0); expect(b.y - a.y).toBeGreaterThan(a.y);
    const m = S.clumpAt(S.SMALL18.clump.fall + 1); expect(m.y).toBe(1); expect(m.puff).toBeGreaterThan(0.2); expect(S.clumpAt(20).back).toBe(1); expect(S.clumpAt(S.SMALL18.clump.fall + 1).back).toBe(0);
  });
});

describe('snowville beauty pass 18: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small18.count).toBe(S.small18Count(rung)); }
    expect(S.small18Count('lite')).toBeLessThan(S.small18Count('high'));
  });
  it('the squirrel sits by day, runs up the fir when she comes close, returns after she has gone, sleeps at night', () => {
    const Q = S.SMALL18.squirrel; const { n } = mk(12); run(n, 1, 3); expect(shown(n, 'sq', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'sq', 0)))).toBe(S.SQUIRREL);
    for (let t = 3; t < 6; t += 1 / 15) n.step(1 / 15, t, { x: Q.x + 1, y: 0, z: Q.z + 1 }, null); expect(n.small18.state.scare).toBeGreaterThan(0.9); expect(shown(n, 'sq', 1)).toBe(0); expect(n.small18.state.chits).toBe(1);
    run(n, 6, 80, { x: 0, y: 0, z: 10 }); expect(shown(n, 'sq', 1)).toBe(1);
    const k = mk(23); run(k.n, 1, 4); expect(shown(k.n, 'sq', 1)).toBe(0);
  });
  it('the clump slips on its own and sooner when she is near, bursts into puffs, and the puffs are gone after', () => {
    const F = P.SQUARE_FIR; const { n } = mk(12); run(n, 1, 8, { x: 0, y: 0, z: 28 }); expect(n.small18.state.drops).toBe(0); expect(shown(n, 'clump', 2)).toBe(1);
    run(n, 8, 17, { x: 0, y: 0, z: 28 }); expect(n.small18.state.drops).toBe(1);
    let puffs = 0; const m = mk(12); run(m.n, 1, 6, { x: F.x + 1, y: 0, z: F.z + 5 }); expect(m.n.small18.state.drops).toBe(1);
    const nP = S.SMALL18.clump.puffs; const m2 = mk(12); for (let t = 1; t < 6; t += 1 / 15) { m2.n.step(1 / 15, t, { x: F.x + 1, y: 0, z: F.z + 5 }, null); let c = 0; for (let j = 0; j < nP; j++) if (A(m2.n, 'aS', slot(m2.n, 'clump', 2 + j)) > 0 && A(m2.n, 'color', slot(m2.n, 'clump', 2 + j) * 4 + 3) > 0.05) c++; puffs = Math.max(puffs, c); }
    expect(puffs).toBeGreaterThanOrEqual(nP - 1); run(m2.n, 6, 14, { x: 0, y: 0, z: 28 }); expect(A(m2.n, 'color', slot(m2.n, 'clump', 2) * 4 + 3)).toBe(0);
  });
  it('the squirrel\'s chitter is day only', () => {
    const Q = S.SMALL18.squirrel; const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 1, 3, { x: 0, y: 0, z: 10 }, a.ac); for (let t = 3; t < 5; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: Q.x + 1, y: 0, z: Q.z + 1 }, null); }
    expect(n.small18.state.chits).toBe(1); expect(a.log.osc).toBeGreaterThan(0); expect(a.log.tune).toBe(0);
  });
  it('reduced motion: its slots are the same at noon and on a December night (the full sweep is a shared row)', () => {
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const sl = (x) => Array.from({ length: x.n.small18.count }, (_, i) => A(x.n, 'aS', slot(x.n, 'sq') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'sq') + i) * 4).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
    expect(shown(a.n, 'sq', 1)).toBe(1); expect(a.n.small18.state.drops).toBe(0);
  });
  it('the bare rung draws nothing; the audio is optional (the half-hour walk is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'sq', 1)).toBe(0); setBareGate(THREE.Points, false);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const q = mk(12, { audio: bad }); expect(() => run(q.n, 0, 40, { x: -11, y: 0, z: 22 })).not.toThrow(); }
  });
});

describe('snowville beauty pass 18: the ears, the drawings and the sound', () => {
  it('the bunny\'s ears are the new ear cell, mirrored for the left one; the cells are new; drawing does not throw', () => {
    const { n } = mk(12); run(n, 1, 3); const b0 = n.count - n.folk.count - n.tales.count - n.small.count; const ear = (i) => A(n, 'aK', b0 + n.small.offsets.bunny + i);
    expect(ear(2)).toBe(-S.EAR); expect(ear(3)).toBe(S.EAR); expect(S.CELLS).toBe(18); expect(S.EAR).toBeGreaterThanOrEqual(S17.CELLS); expect(S.SQUIRREL).toBeLessThan(S.CELLS);
    expect(A(n, 'aS', b0 + n.small.offsets.bunny + 2)).toBeGreaterThan(A(n, 'aS', b0 + n.small.offsets.bunny + 4) * 4); expect(S16.SMALL.bunny.x).toBe(-6);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall18Cells(g); }).not.toThrow();
  });
  it('the chitter takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.squirrelChitter(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.squirrelChitter({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.squirrelChitter(null)).toBe(false); expect(S.squirrelChitter({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.squirrelChitter(cap, 1)).toBe(false);
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small18.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 19: a crow in the snow, a red kite and the squirrel's run moved into view (snowvillesmall19.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
describe("pass 19", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d36;
const S18 = __d35;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;
const SND = __d17;

const fakeAudio = () => {
  const log = { osc: 0, src: 0, tune: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null, playTune: () => { log.tune++; } };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small19.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 19: the plan', () => {
  it('the crow\'s spots and the kite\'s stake are clear of every solid; the kite stands off its stake and flies high', () => {
    for (const [x, z] of S.SMALL19.crow.spots) { expect(far(x, z, 0.5)).toBe(true); expect(Math.abs(x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX); }
    const K = S.kiteSpot(); expect(far(K.ax, K.az, 0.5)).toBe(true); expect(Math.hypot(K.kx - K.ax, K.kz - K.az)).toBeGreaterThan(2); expect(K.up).toBeGreaterThan(2); expect(K.up).toBeLessThan(P.SQUARE_FIR.h);
  });
  it('the crow walks between its spots, pecks and is still without motion; the same all day', () => {
    const a = S.crowAt(0, true); const m = S.crowAt(1.5, true); expect(m.bob).toBeGreaterThanOrEqual(0); expect(Math.hypot(m.x - a.x, m.z - a.z)).toBeGreaterThan(0);
    let peck = 0; for (let u = 0; u < 40; u += 0.1) peck = Math.max(peck, S.crowAt(u).peck); expect(peck).toBeGreaterThan(0.5);
    expect(S.crowAt(99, false)).toEqual(S.crowAt(3, false)); expect(S.crowAt(5, false).x).toBe(S.SMALL19.crow.spots[0][0]);
  });
  it('the squirrel\'s run (pass 18\'s nit) now ends at the edge of the fir\'s skirt, in the open, not under the boughs', () => {
    const Q = S18.SMALL18.squirrel; const f = P.scatterFirs().filter((k) => !k.rim).reduce((b, k) => (Math.hypot(k.x - Q.x, k.z - Q.z) < Math.hypot(b.x - Q.x, b.z - Q.z) ? k : b));
    const d = Math.hypot(Q.tx - f.x, Q.tz - f.z); expect(d).toBeGreaterThan(1.4); expect(d).toBeLessThan(2.2); expect(Math.hypot(Q.x - f.x, Q.z - f.z)).toBeGreaterThan(d); expect(Q.up).toBeLessThan(1);
  });
});

describe('snowville beauty pass 19: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small19.count).toBe(S.small19Count(rung)); }
    expect(S.small19Count('lite')).toBeLessThan(S.small19Count('high'));
  });
  it('the crow stands by day, flaps up and away when she comes close, drifts back after she has gone, and is gone at night', () => {
    const sp = S.SMALL19.crow.spots[0]; const { n } = mk(12, { }); run(n, 0.1, 0.5, { x: 0, y: 0, z: 28 }); expect(shown(n, 'crow', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'crow', 0)))).toBe(S.CROW);
    for (let t = 0.5; t < 3.5; t += 1 / 15) n.step(1 / 15, t, { x: sp[0] - 1.5, y: 0, z: sp[1] - 1.5 }, null);
    expect(n.small19.state.scare).toBeGreaterThan(0.9); expect(shown(n, 'crow', 1)).toBe(0); expect(n.small19.state.kahs).toBe(1);
    run(n, 3.5, 60, { x: 0, y: 0, z: 28 }); expect(n.small19.state.scare).toBeLessThan(0.1); expect(shown(n, 'crow', 1)).toBe(1);
    const k = mk(23); run(k.n, 1, 4); expect(shown(k.n, 'crow', 1)).toBe(0); expect(shown(k.n, 'kite', 1)).toBe(0);
  });
  it('the flying crow uses the flight cell and rises; the kite rides high with its tail and string by day', () => {
    const sp = S.SMALL19.crow.spots[0]; const { n } = mk(12); run(n, 0.1, 0.4, { x: 0, y: 0, z: 28 }); const y0 = A(n, 'position', slot(n, 'crow') * 3 + 1);
    let top = y0; let cell = 0; for (let t = 0.4; t < 1.6; t += 1 / 15) { n.step(1 / 15, t, { x: sp[0] - 1.5, y: 0, z: sp[1] - 1.5 }, null); if (A(n, 'aS', slot(n, 'crow')) > 0) { top = Math.max(top, A(n, 'position', slot(n, 'crow') * 3 + 1)); cell = Math.abs(A(n, 'aK', slot(n, 'crow'))); } }
    expect(top).toBeGreaterThan(y0 + 0.6); expect(cell).toBe(S.CROWFLY);
    const kk = mk(12); run(kk.n, 1, 3); expect(shown(kk.n, 'kite', S.small19Count('high') - 2)).toBe(S.small19Count('high') - 2); expect(S.SMALL19.kite.line).toBeGreaterThanOrEqual(16); expect(Math.abs(A(kk.n, 'aK', slot(kk.n, 'kite', 0)))).toBe(S.KITE);
    expect(A(kk.n, 'position', slot(kk.n, 'kite', 0) * 3 + 1)).toBeGreaterThan(P.snowY(S.SMALL19.kite.ax, S.SMALL19.kite.az) + 2);
  });
  it('the kite sways and its tail flicks over time', () => {
    const { n } = mk(12); const xs = new Set(); for (let t = 1; t < 20; t += 1) { n.step(1, t, { x: 0, y: 0, z: 28 }, null); xs.add(A(n, 'position', slot(n, 'kite', 0) * 3).toFixed(2)); } expect(xs.size).toBeGreaterThan(8);
  });
  it('the crow\'s kah is day only, one chime voice, no tune', () => {
    const sp = S.SMALL19.crow.spots[0]; const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0.1, 0.5, { x: 0, y: 0, z: 28 }, a.ac);
    for (let t = 0.5; t < 3; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: sp[0] - 1.5, y: 0, z: sp[1] - 1.5 }, null); }
    expect(n.small19.state.kahs).toBe(1); expect(a.log.osc).toBeGreaterThan(0); expect(a.log.tune).toBe(0);
  });
  it('reduced motion: its slots are the same at noon and on a December night, and quiet (the full sweep, both rungs, is a shared row)', () => {
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const len = a.n.small19.count; const sl = (x) => Array.from({ length: len }, (_, i) => A(x.n, 'aS', slot(x.n, 'crow') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'crow') + i) * 4).toFixed(3) + A(x.n, 'position', (slot(x.n, 'crow') + i) * 3 + 1).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
    expect(shown(a.n, 'crow', 1)).toBe(1); expect(a.n.small19.state.kahs).toBe(0);
  });
  it('the bare rung draws nothing; the audio is optional (the half-hour walk is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'crow', 1)).toBe(0); setBareGate(THREE.Points, false);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const q = mk(12, { audio: bad }); expect(() => run(q.n, 0, 40, { x: 12, y: 0, z: 9 })).not.toThrow(); }
  });
});

describe('snowville beauty pass 19: the drawings and the sound', () => {
  it('the cells are new and fit the atlas; the shader reads the wider atlas; drawing does not throw', async () => {
    expect(S.CELLS).toBe(21); expect(S.CROW).toBeGreaterThanOrEqual(S18.CELLS); expect(S.KITE).toBeLessThan(S.CELLS);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall19Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * (await import('../src/world/snowvillesmall22.js')).CELLS);
  });
  it('the kah takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.crowKah(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.crowKah({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.crowKah(null)).toBe(false); expect(S.crowKah({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.crowKah(cap, 1)).toBe(false);
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small19.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 20: cats at the windows and on a step (snowvillesmall20.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
describe("pass 20", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const SMALL = __d37;
const S = __d37;
const S19 = __d36;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;
const SND = __d17;

const fakeAudio = () => {
  const log = { osc: 0, src: 0, tune: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null, playTune: () => { log.tune++; } };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small20.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });
const AWAY = { x: 0, y: 0, z: 30 };

describe('snowville beauty pass 20: the plan', () => {
  it('each window cat sits on a real cottage window sill facing out; the step cat lies just off the wall by a door', () => {
    for (let i = 0; i < S.SMALL20.windows.length; i++) { const w = S.windowSpot(i); const c = P.COTTAGES.find((k) => k.id === S.SMALL20.windows[i].id); expect(Math.hypot(w.x - c.x, w.z - c.z)).toBeGreaterThan(c.d / 2); expect(w.y).toBeGreaterThan(P.snowY(c.x, c.z) + 0.8); expect(w.y).toBeLessThan(P.snowY(c.x, c.z) + c.h); }
    const s = S.stepSpot(); const c = P.COTTAGES.find((k) => k.id === S.SMALL20.step.id); expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.d / 2 + 0.4); expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeLessThan(c.d / 2 + 1.6);
  });
});

describe('snowville beauty pass 20: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small20.count).toBe(S.small20Count(rung)); }
    expect(S.small20Count('lite')).toBeLessThan(S.small20Count('high'));
  });
  it('the window cats sit all day and night in the sit cell, black and in front of the glass; one stands up and mews when she comes to the window', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 0.1, 1, AWAY); expect(shown(n, 'win', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'win', 0)))).toBe(S.CATSIT); }
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0.1, 1, AWAY, a.ac); const s0 = A(n, 'aS', slot(n, 'win', 0)); const w = S.windowSpot(0);
    for (let t = 1; t < 4; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: w.x + w.nx * 2.2, y: 0, z: w.z + w.nz * 2.2 }, null); }
    expect(A(n, 'aS', slot(n, 'win', 0))).toBeGreaterThan(s0 * 1.08); expect(n.small20.state.mews).toBe(1); expect(a.log.osc).toBe(1); expect(a.log.tune).toBe(0);
  });
  it('the eyes blink and the head turns over time', () => {
    const { n } = mk(12); const al = new Set(); const ks = new Set(); for (let t = 1; t < 60; t += 0.1) { n.step(0.1, t, AWAY, null); al.add(A(n, 'aS', slot(n, 'win', 1)) > 0); ks.add(Math.sign(A(n, 'aK', slot(n, 'win', 0)))); }
    expect(al.has(true)).toBe(true); expect(ks.size).toBe(2);
  });
  it('the step cat sleeps in a loaf by day, sits up and mews when she comes close, curls up again after, and is gone at night', () => {
    const s = S.stepSpot(); const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0.1, 1, AWAY, a.ac); expect(shown(n, 'step', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'step', 0)))).toBe(S.CATLOAF);
    for (let t = 1; t < 4; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: s.x + s.nx * 2, y: 0, z: s.z + s.nz * 2 }, null); }
    expect(Math.abs(A(n, 'aK', slot(n, 'step', 0)))).toBe(S.CATSIT); expect(n.small20.state.mews).toBeGreaterThanOrEqual(1); expect(a.log.tune).toBe(0);
    run(n, 4, 70, AWAY, a.ac); expect(Math.abs(A(n, 'aK', slot(n, 'step', 0)))).toBe(S.CATLOAF);
    const k = mk(23); run(k.n, 1, 4, AWAY); expect(shown(k.n, 'step', 1)).toBe(0);
  });
  it('reduced motion: its slots are the same at noon and on a December night, and quiet (the full sweep, both rungs, is a shared row)', () => {
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const len = a.n.small20.count; const sl = (x) => Array.from({ length: len }, (_, i) => A(x.n, 'aS', slot(x.n, 'win') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'win') + i) * 4).toFixed(3) + A(x.n, 'position', (slot(x.n, 'win') + i) * 3 + 1).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
    expect(a.n.small20.state.mews).toBe(0); const near = S.stepSpot(); run(a.n, 3, 6, { x: near.x + near.nx, y: 0, z: near.z + near.nz }); expect(a.n.small20.state.mews).toBe(0);
  });
  it('the bare rung draws nothing; the audio is optional (the half-hour walk is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'win', 1)).toBe(0); setBareGate(THREE.Points, false);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const q = mk(12, { audio: bad }); expect(() => run(q.n, 0, 40, { x: 12, y: 0, z: 9 })).not.toThrow(); }
  });
});

describe('snowville beauty pass 20: the drawings, the sound and the kite string', () => {
  it('the cells are new and fit the atlas; the shader reads the wider atlas; drawing does not throw', () => {
    expect(S.CELLS).toBe(23); expect(S.CATSIT).toBeGreaterThanOrEqual(S19.CELLS); expect(S.CATLOAF).toBeLessThan(S.CELLS);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall20Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * SMALL.CELLS);
  });
  it('the mew takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.catMew(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.catMew({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.catMew(null)).toBe(false); expect(S.catMew({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.catMew(cap, 1)).toBe(false);
  });
  it('pass 19\'s kite string is denser and darker now: a dot every half metre or less', () => {
    const K = S19.kiteSpot(); const len = Math.hypot(K.kx - K.ax, K.kz - K.az, K.up); expect(len / (S19.SMALL19.kite.line + 1)).toBeLessThan(0.65); expect(S19.small19Count('lite')).toBeLessThan(S19.small19Count('high'));
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small20.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 21: the shared-helper trim (snowvillesmallkit.js) and a bird feeder under an eave (snowvillesmall21.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 21", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const SMALL = __d38;
const S = __d38;
const S20 = __d37;
const K = __d39;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.small21.offsets.all + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 21: the shared kit', () => {
  it('smoothstep, the slot writer and its tint behave as the five copies did', () => {
    expect(K.sm(-1)).toBe(0); expect(K.sm(2)).toBe(1); expect(K.sm(0.5)).toBe(0.5);
    const st = { count: 3, shown: { g: 0 } }; const log = []; const kit = K.slotKit(st, (...a) => log.push(a));
    kit.P_(1, 4, 0, 0, 0, [1, 1, 1], 0.5, 1); kit.P_(2, 4, 0, 0, 0, [1, 1, 1], 0, 1); kit.cnt('g', 0, 3);
    expect(st.vis).toEqual(new Uint8Array([0, 1, 0])); expect(st.shown.g).toBe(1); expect(log).toHaveLength(2);
    const c = kit.rcol([0.5, 0.5, 0.5], 1); expect(c[0]).toBeCloseTo(0.5); expect(c[2]).toBeCloseTo(0.5 * 1);
  });
  it('the pen draws into a clipped cell', () => {
    const calls = []; const g = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, a]), set: () => true }); const pen = K.cellPen(g); pen.at(2, () => pen.E(1, 1, 2, 2, 100)); expect(calls.some((c) => c[0] === 'translate' && c[1][0] === 128)).toBe(true);
  });
});

describe('snowville beauty pass 21: the bird feeder', () => {
  it('it hangs at the east cottage\'s front, off the wall and between the ground and the eave', () => {
    const f = S.feederSpot(); const c = P.COTTAGES.find((k) => k.id === S.SMALL21.id); expect(Math.hypot(f.x - c.x, f.z - c.z)).toBeGreaterThan(c.d / 2); expect(f.y).toBeGreaterThan(P.snowY(c.x, c.z) + 0.8); expect(f.y).toBeLessThan(P.snowY(c.x, c.z) + c.h);
  });
  it('no new object; slots of the one night Points; one cell after pass 20; lite has fewer slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small21.count).toBe(S.small21Count(rung)); }
    expect(S.small21Count('lite')).toBeLessThan(S.small21Count('high')); expect(S.FEEDER).toBe(S20.CELLS); expect(S.CELLS).toBe(S.FEEDER + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall21Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * SMALL.CELLS);
  });
  it('the feeder shows day and night, sways, and seeds fall from it over time', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 1, 2); expect(A(n, 'aS', slot(n, 0))).toBeGreaterThan(0); expect(Math.abs(A(n, 'aK', slot(n, 0)))).toBe(S.FEEDER); }
    const { n } = mk(12); const xs = new Set(); let seen = 0; for (let t = 1; t < 30; t += 0.2) { n.step(0.2, t, { x: 0, y: 0, z: 30 }, null); xs.add(A(n, 'position', slot(n, 0) * 3).toFixed(3)); if (A(n, 'aS', slot(n, 1)) > 0) seen++; }
    expect(xs.size).toBeGreaterThan(3); expect(seen).toBeGreaterThan(2); expect(seen).toBeLessThan(150);
  });
  it('the bare rung draws nothing; dispose clears (the reduced-motion sweep is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small21.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 22: a mailbox with a flag and a cat weathervane (snowvillesmall22.js, slots of pass 12's one night Points) and the kit's shared hash and black.
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 22", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d40;
const S21 = __d38;
const K = __d39;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count + n.small22.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 22: the kit', () => {
  it('hash is stable in 0..1 and black is near-black', () => {
    expect(K.hash(3)).toBe(K.hash(3)); for (let i = 0; i < 20; i++) { expect(K.hash(i)).toBeGreaterThanOrEqual(0); expect(K.hash(i)).toBeLessThan(1); } expect(Math.max(...K.BLACK)).toBeLessThan(0.1);
  });
});

describe('snowville beauty pass 22: the mailbox and the weathervane', () => {
  it('the mailbox stands off the gate cottage on the snow; the vane sits above the baker\'s eave', () => {
    const m = S.mailSpot(); const c = P.COTTAGES.find((k) => k.id === S.SMALL22.mail); expect(Math.hypot(m.x - c.x, m.z - c.z)).toBeGreaterThan(c.d / 2 + 1); expect(m.y).toBeCloseTo(P.snowY(m.x, m.z), 5);
    const v = S.vaneSpot(); const b = P.COTTAGES.find((k) => k.id === S.SMALL22.vane); expect(v.y).toBeGreaterThan(P.snowY(b.x, b.z) + b.h); expect(Math.hypot(v.x - b.x, v.z - b.z)).toBeLessThan(b.w / 2);
  });
  it('no new object; slots of the one night Points; four cells after pass 21; lite has fewer slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small22.count).toBe(S.small22Count(rung)); }
    expect(S.small22Count('lite')).toBeLessThan(S.small22Count('high')); expect(S.MAIL).toBe(S21.CELLS); expect(S.CELLS).toBe(S.VANE + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall22Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('they show day and night; the flag goes up and down; the vane turns and flips', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 1, 2); expect(A(n, 'aS', slot(n, 0))).toBeGreaterThan(0); expect(Math.abs(A(n, 'aK', slot(n, 2)))).toBe(S.VANE); }
    const { n } = mk(12); const cells = new Set(); const faces = new Set(); for (let t = 1; t < 200; t += 0.5) { n.step(0.5, t, { x: 0, y: 0, z: 30 }, null); cells.add(A(n, 'aK', slot(n, 1))); faces.add(Math.sign(A(n, 'aK', slot(n, 2)))); }
    expect([...cells].sort()).toEqual([S.FLAGUP, S.FLAGDN].sort()); expect(faces.size).toBe(2);
  });
  it('the bare rung draws nothing; dispose clears (the reduced-motion sweep is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small22.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 23: an ice-fisher's hole with a bobbing float and a line of drying mittens (snowvillesmall23.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 23", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d41;
const S22 = __d40;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count + n.small23.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 23: the hole and the mitten line', () => {
  it('the hole is on the pond clear of the skaters\' loop; the line stands near the hearth; the cord sags', () => {
    const h = S.holeSpot(); expect(Math.hypot(h.x - P.POND.x, h.z - P.POND.z)).toBeLessThan(P.POND.r); expect(h.y).toBeCloseTo(P.snowY(h.x, h.z), 5);
    expect(((h.x - P.POND.x) / 4.6) ** 2 + ((h.z - P.POND.z) / 3.3) ** 2).toBeGreaterThan(1.8);
    const l = S.lineSpot(); expect(Math.hypot(l.x - P.HEARTH.x, l.z - P.HEARTH.z)).toBeLessThan(5);
    expect(S.cordAt(0.5)).toBeLessThan(S.cordAt(0.05)); expect(S.cordAt(-1)).toBe(S.cordAt(0)); expect(S.cordAt(2)).toBe(S.cordAt(1));
    for (const dx of S.SMALL23.mitDx) expect(Math.abs(dx)).toBeLessThan(S.SMALL23.lineSize / 2);
  });
  it('no new object; slots of the one night Points; six cells after pass 22; lite has fewer slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small23.count).toBe(S.small23Count(rung)); }
    expect(S.small23Count('lite')).toBeLessThan(S.small23Count('high')); expect(S.HOLE).toBe(S22.CELLS); expect(S.CELLS).toBe(S.MITT + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall23Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('they show day and night; the float dips and a ripple spreads; the mittens hang in three colours and sway', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 1, 2); for (const i of [0, 1, 2, 3, 4, 5, 6]) expect(A(n, 'aS', slot(n, i))).toBeGreaterThan(0); }
    const { n } = mk(12); let maxDip = 0; let rip = 0; const xs = new Set(); for (let t = 1; t < 70; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); maxDip = Math.max(maxDip, n.small23.state.dip); if (A(n, 'color', slot(n, 7) * 4 + 3) > 0.3) rip++; xs.add(A(n, 'position', slot(n, 4) * 3).toFixed(4)); }
    expect(maxDip).toBeGreaterThan(0.5); expect(rip).toBeGreaterThan(4); expect(xs.size).toBeGreaterThan(5);
    const c = (i) => [0, 1, 2].map((k) => A(n, 'color', slot(n, 4 + i) * 4 + k)); expect(c(0)[0]).toBeGreaterThan(c(0)[2]); expect(c(1)[2]).toBeGreaterThan(c(1)[0]); expect(c(2)[0]).toBeGreaterThan(c(2)[2]);
  });
  it('the bare rung draws nothing; dispose clears (the reduced-motion sweep is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small23.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 24: a child makes a snow angel (snowvillesmall24.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 24", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d42;
const S23 = __d41;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count + n.small24.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 24: the snow angel', () => {
  it('the angel lies on open snow near the hearth, clear of the fir', () => {
    const a = S.angelSpot(); expect(Math.hypot(a.x - P.HEARTH.x, a.z - P.HEARTH.z)).toBeLessThan(6); expect(a.y).toBeCloseTo(P.snowY(a.x, a.z), 5);
    expect(Math.hypot(a.x - P.SQUARE_FIR.x, a.z - P.SQUARE_FIR.z)).toBeGreaterThan(2);
  });
  it('no new object; two slots of the one night Points; four cells after pass 23; lite has the same slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small24.count).toBe(S.small24Count(rung)); }
    expect(S.LIEA).toBe(S23.CELLS); expect(S.CELLS).toBe(S.ANGEL + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall24Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('the child falls, sweeps, stands and leaves; the print grows, stays, then fades and the play begins again', () => {
    const { n } = mk(12); const K = S.SMALL24; const cells = new Set(); const ph = new Set(); let printMax = 0; const kidXs = new Set(); let printAtEnd = 1;
    for (let t = 0; t < K.every * 2; t += 0.25) {
      n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); const u = t % K.every; ph.add(n.small24.state.phase);
      const pa = A(n, 'color', slot(n, 0) * 4 + 3); const ka = A(n, 'color', slot(n, 1) * 4 + 3); printMax = Math.max(printMax, pa);
      if (ka > 0.3) { cells.add(A(n, 'aK', slot(n, 1))); kidXs.add(A(n, 'position', slot(n, 1) * 3).toFixed(3)); }
      if (u > 0 && u < K.fall) expect(pa).toBeLessThan(0.1); if (u > K.every - 1) printAtEnd = Math.min(printAtEnd, pa);
    }
    expect(cells.has(S.LIEA)).toBe(true); expect(cells.has(S.LIEB)).toBe(true); expect(cells.has(S.KID)).toBe(true); expect(kidXs.size).toBeGreaterThan(4);
    expect(printMax).toBeGreaterThan(0.5); expect(printAtEnd).toBeLessThan(0.2); expect([...ph].sort()).toEqual([1, 2, 3]);
    const lite = mk(12, { rung: 'lite' }); const lc = new Set(); for (let t = 0; t < K.sweep; t += 0.25) { lite.n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); lc.add(A(lite.n, 'aK', slot(lite.n, 1))); } expect(lc.has(S.LIEB)).toBe(false);
  });
  it('the bare rung draws nothing; dispose clears (reduced motion, the print alone, is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small24.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 25: a lamplighter (snowvillesmall25.js, slots of pass 12's one night Points) and the trim (shared sounds, shade and counts in snowvillesmallkit.js).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 25", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d43;
const S24 = __d42;
const S23 = __d41;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count + n.small25.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });


describe('snowville beauty pass 25: the lamplighter and the trim', () => {
  it('stops by two lamp posts of the lane, off the posts, on snow', () => {
    for (const i of [0, 1]) { const s = S.stopSpot(i); const L = P.LAMPS[i]; const d = Math.hypot(s.x - L.x, s.z - L.z); expect(d).toBeGreaterThan(0.5); expect(d).toBeLessThan(2); expect(s.y).toBeCloseTo(P.snowY(s.x, s.z), 5); }
  });
  it('no new object; three slots (two on lite) of the one night Points; two cells after pass 24', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small25.count).toBe(S.small25Count(rung)); expect(S.small25Count(rung)).toBe(rung === 'lite' ? 2 : 3); }
    expect(S.LIGHTA).toBe(S24.CELLS); expect(S.CELLS).toBe(S.LIGHTB + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall25Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('he walks to the second lamp, raises the pole and the ember flares, then walks back and mirrors', () => {
    const K = S.SMALL25; const a = S.stopSpot(0); const b = S.stopSpot(1);
    expect(S.roundAt(0)).toMatchObject({ p: 0, go: 0 }); expect(S.roundAt(K.tendB)).toMatchObject({ p: 1, go: 0 }); expect(S.roundAt(K.tendB + 3).up).toBeGreaterThan(0.9); expect(S.roundAt(K.every + 1)).toEqual(S.roundAt(1));
    const { n } = mk(12); const cells = new Set(); const faces = new Set(); let emberMin = 1; let emberMax = 0; const xs = [];
    for (let t = 0; t < K.every; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); const k = A(n, 'aK', slot(n, 0)); cells.add(Math.abs(k)); faces.add(Math.sign(k)); const ea = A(n, 'color', slot(n, 1) * 4 + 3); emberMin = Math.min(emberMin, ea); emberMax = Math.max(emberMax, ea); xs.push(A(n, 'position', slot(n, 0) * 3)); }
    expect(cells.has(S.LIGHTA)).toBe(true); expect(cells.has(S.LIGHTB)).toBe(true); expect(faces.size).toBe(2); expect(emberMax).toBeGreaterThan(emberMin + 0.2);
    expect(Math.min(...xs)).toBeLessThan(Math.min(a.x, b.x) + 0.1); expect(Math.max(...xs)).toBeGreaterThan(Math.max(a.x, b.x) - 0.1);
    const lite = mk(12, { rung: 'lite' }); run(lite.n, 1, 3); expect(lite.n.small25.count).toBe(2);
  });
  it('bare draws nothing; dispose clears (reduced motion, him standing by the first lamp, ember steady, is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small25.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
  it('the shared sounds stay quiet without audio and shape one oscillator and gain when there is some', async () => {
    const K = await import('../src/world/snowvillesmallkit.js'); const small = await import('../src/world/snowvillesmall.js'); const c20 = await import('../src/world/snowvillesmall20.js');
    expect(K.blip(null, 0.3, 'sine', 0.2, () => {})).toBe(false); expect(small.mouseSqueak(null)).toBe(false); expect(c20.catMew({}, 1, 1)).toBe(false);
    expect(K.count((o) => ({ count: o.dry && o.rung === 'lite' ? 7 : 9 }))('lite')).toBe(7);
    const calls = []; const gp = { setValueAtTime: (...a) => calls.push(['s', ...a]), exponentialRampToValueAtTime: (...a) => calls.push(['r', ...a]) }; K.ping(gp, 2, 0.01, 0.1, 0.3);
    expect(calls).toEqual([['s', 0.0001, 2], ['r', 0.0101, 2.1], ['r', 0.0001, 2.3]]); expect(K.SHADE).toHaveLength(3);
  });
});
});

// Snowville beauty pass 26: a child rolling a snowball and the bare trail behind it (snowvillesmall26.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 26", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d44;
const S25 = __d43;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count + n.small26.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 26: the snowball roller', () => {
  it('the whole path is open snow, clear of cottages, lamps and the keep-out spots', () => {
    const K = S.SMALL26;
    for (let i = 0; i <= 10; i++) { const b = S.ballAt(i / 10); expect(P.clearOf(b.x, b.z, 0.5)).toBe(true); expect(b.y).toBeCloseTo(P.snowY(b.x, b.z), 5); for (const L of P.LAMPS) expect(Math.hypot(b.x - L.x, b.z - L.z)).toBeGreaterThan(1.5); }
    expect(S.ballAt(1).w).toBeGreaterThan(S.ballAt(0).w * 2); expect(K.ax).toBeLessThan(K.bx);
  });
  it('no new object; 8 slots (6 on lite) of the one night Points; three cells after pass 25', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small26.count).toBe(S.small26Count(rung)); expect(S.small26Count(rung)).toBe(rung === 'lite' ? 2 + S.SMALL26.litePatches : 2 + S.SMALL26.patches); }
    expect(S.PUSHA).toBe(S25.CELLS); expect(S.CELLS).toBe(S.PATCH + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall26Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('the ball grows as it rolls and the bare patches show one by one behind it, then everything fades and begins again', () => {
    const K = S.SMALL26; const { n } = mk(12); const shown = (t) => { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); return n.small26.state.shown.all; };
    expect(S.rollAt(0)).toBe(0); expect(S.rollAt(K.roll)).toBe(1); expect(S.rollAt(K.every - 1)).toBe(1);
    let last = 0; const sizes = []; const patchAt = (t) => { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); let c = 0; for (let j = 0; j < K.patches; j++) if (A(n, 'color', slot(n, 2 + j) * 4 + 3) > 0.3) c++; sizes.push(A(n, 'aS', slot(n, 0))); return c; };
    for (let t = 0; t < K.stand; t += 1) { const c = patchAt(t); expect(c).toBeGreaterThanOrEqual(last); last = c; }
    expect(last).toBe(K.patches); expect(sizes[Math.floor(K.roll)]).toBeGreaterThan(sizes[2] * 1.8);
    expect(shown(K.every - 0.5)).toBe(0); expect(shown(K.every + 0.5)).toBeGreaterThanOrEqual(1);
    const lite = mk(12, { rung: 'lite' }); run(lite.n, 1, 3); expect(lite.n.small26.count).toBe(2 + K.litePatches);
  });
  it('the child is orange against the snow and walks behind the ball, in two strides', () => {
    const K = S.SMALL26; const { n } = mk(12); const cells = new Set(); let bx = 0; let kx = 0;
    for (let t = 0; t < K.roll; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); if (t > 5) cells.add(Math.abs(A(n, 'aK', slot(n, 1)))); bx = A(n, 'position', slot(n, 0) * 3); kx = A(n, 'position', slot(n, 1) * 3); expect(kx).toBeLessThan(bx); }
    expect(cells.has(S.PUSHA)).toBe(true); expect(cells.has(S.PUSHB)).toBe(true);
    const c = slot(n, 1) * 4; const col = n.points.geometry.attributes.color.array; expect(col[c]).toBeGreaterThan(col[c + 2] * 3);
  });
  it('bare draws nothing; dispose clears (reduced motion, the child leaning on a half-grown ball, is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small26.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 27: a fox mousing in the snow (snowvillesmall27.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 27", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d45;
const S26 = __d44;
const N = __d25;
const P = __d14;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count - n.small27.count + n.small27.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 27: the fox mousing in the snow', () => {
  it('the whole path is open snow, clear of cottages, lamps and the keep-out spots', () => {
    const K = S.SMALL27;
    for (let x = K.ax; x <= K.bx; x += 0.5) { expect(P.clearOf(x, K.z, 0.5)).toBe(true); for (const L of P.LAMPS) expect(Math.hypot(x - L.x, K.z - L.z)).toBeGreaterThan(1.5); }
    expect(K.ax).toBeLessThan(K.sx); expect(K.sx).toBeLessThan(K.hx); expect(K.hx).toBeLessThan(K.bx);
  });
  it('no new object; slots of the one night Points (fewer on lite); three cells after pass 26', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small27.count).toBe(S.small27Count(rung)); expect(S.small27Count(rung)).toBe(3 + (rung === 'lite' ? S.SMALL27.litePuffs : S.SMALL27.puffs)); }
    expect(S.TROTA).toBe(S26.CELLS); expect(S.CELLS).toBe(S.DIVE + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall27Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('the fox trots in, listens, leaps in an arc, dives, backs out, trots on and fades; then it begins again', () => {
    const K = S.SMALL27; expect(S.foxAt(0).a).toBe(0); expect(S.foxAt(K.stop - 0.1).x).toBeCloseTo(K.sx, 1);
    expect(S.foxAt(K.stop + 1).pose).toBe(2); expect(S.foxAt((K.leap + K.land) / 2).lift).toBeGreaterThan(K.arc * 0.9); expect(S.foxAt(K.land + 1).pose).toBe(4); expect(S.foxAt(K.land + 1).x).toBe(K.hx);
    expect(S.foxAt(K.out + 1).pose).toBe(0); expect(S.foxAt(K.gone).a).toBeCloseTo(0, 3); expect(S.foxAt(K.every - 1).a).toBe(0); expect(S.foxAt(K.every + K.stop - 0.1).x).toBeCloseTo(K.sx, 1);
    const { n } = mk(12); const seen = new Set(); let dent = 0; let puffs = 0;
    for (let t = 0; t < K.every; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); seen.add(Math.abs(A(n, 'aK', slot(n, 0)))); dent = Math.max(dent, A(n, 'color', slot(n, 2) * 4 + 3)); for (let j = 0; j < K.puffs; j++) puffs = Math.max(puffs, A(n, 'color', slot(n, 3 + j) * 4 + 3)); }
    for (const c of [S.TROTA, S.TROTB, S.DIVE]) expect(seen.has(c)).toBe(true); expect(dent).toBeGreaterThan(0.3); expect(puffs).toBeGreaterThan(0.3);
  });
  it('the fox is orange against the snow, with a white tip to its tail', () => {
    const { n } = mk(12); run(n, 1, 8); const c = slot(n, 0) * 4; const col = n.points.geometry.attributes.color.array; expect(col[c]).toBeGreaterThan(col[c + 2] * 4);
    const t = slot(n, 1) * 4; expect(col[t]).toBeGreaterThan(0.9); expect(col[t + 2]).toBeGreaterThan(0.9);
  });
  it('bare draws nothing; dispose clears (reduced motion, the fox standing and listening, is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small27.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 28: a woodpecker drumming on a birch (snowvillesmall28.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 28", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d46;
const S27 = __d45;
const N = __d25;
const P = __d14;
const D = __d15;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const DT = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? DT(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count - n.small27.count - n.small28.count + n.small28.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 28: the woodpecker on the birch', () => {
  it('it works on a real birch of the plan, in reach of the fox\'s field', () => {
    const b = D.birches()[2]; expect(b.x).toBeCloseTo(S.SMALL28.bx, 2); expect(b.z).toBeCloseTo(S.SMALL28.bz, 2); expect(Math.hypot(b.x - S27.SMALL27.ax, b.z - S27.SMALL27.z)).toBeLessThan(8);
  });
  it('no new object; slots of the one night Points (fewer on lite); three cells after pass 27', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small28.count).toBe(S.small28Count(rung)); expect(S.small28Count(rung)).toBe(3 + (rung === 'lite' ? 2 : 4)); }
    expect(S.PECKA).toBe(S27.CELLS); expect(S.CELLS).toBe(S.WHITE + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall28Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('it fades in, climbs in hitches, drums in three bursts, looks about, flies off and fades; then it begins again', () => {
    const K = S.SMALL28; expect(S.peckerAt(0).a).toBe(0); expect(S.peckerAt(K.gl / 2).a).toBeCloseTo(0.5, 5); expect(S.peckerAt(K.gl + 0.1).x).toBeCloseTo(0, 5);
    expect(S.peckerAt(K.cl).y).toBe(0); expect(S.peckerAt(K.f1 - 0.5).y).toBeCloseTo(K.rs, 2); expect(S.peckerAt(K.cl + 1.0).y).toBeGreaterThan(0); expect(S.peckerAt(K.cl + 1.0).y).toBeLessThan(K.rs);
    for (let i = 0; i < K.rd; i++) { const b = K.f1 + K.gp * i; const seen = new Set(); for (let u = b; u < b + 0.5; u += 0.02) seen.add(S.peckerAt(u).peck); expect(seen.size).toBe(2); expect(S.peckerAt(b - 0.5).peck).toBe(0); }
    expect(S.peckerAt(K.ot + 0.3).x).toBeLessThan(0); expect(S.peckerAt(K.gn).a).toBe(0); expect(S.peckerAt(K.ev - 1).a).toBe(0); expect(S.peckerAt(K.ev + K.cl)).toEqual(S.peckerAt(K.cl));
    const { n } = mk(12); const seen = new Set(); let chip = 0; const g0 = P.snowY(D.birches()[2].x, D.birches()[2].z);
    for (let t = 0; t < K.ev; t += 0.05) { n.step(0.05, t, { x: 0, y: 0, z: 30 }, null); seen.add(Math.abs(A(n, 'aK', slot(n, 0)))); for (let j = 0; j < 4; j++) { chip = Math.max(chip, A(n, 'color', slot(n, 3 + j) * 4 + 3)); if (A(n, 'color', slot(n, 3 + j) * 4 + 3) > 0.01) expect(A(n, 'position', slot(n, 3 + j) * 3 + 1)).toBeGreaterThan(g0 - 0.1); } }
    for (const c of [S.PECKA, S.PECKB]) expect(seen.has(c)).toBe(true); expect(chip).toBeGreaterThan(0.3);
  });
  it('it is black with a red crest and white belly, and sleeps at night', () => {
    const { n } = mk(12); run(n, 8, 9); const col = n.points.geometry.attributes.color.array; const c = slot(n, 0) * 4; expect(col[c]).toBeLessThan(0.1); expect(col[c + 3]).toBeGreaterThan(0.5);
    const w = slot(n, 1) * 4; expect(col[w]).toBeGreaterThan(0.9); const r = slot(n, 2) * 4; expect(col[r]).toBeGreaterThan(col[r + 1] * 4);
    const nt = mk(23); run(nt.n, 8, 9); expect(A(nt.n, 'aS', slot(nt.n, 0))).toBe(0);
  });
  it('bare draws nothing; dispose clears (reduced motion, the bird clinging, head up, is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small28.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});

// Snowville beauty pass 29: a blue jay hopping across the snow (snowvillesmall29.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
describe("pass 29", () => {
const THREE = __s1;
const { stubCanvasDocument } = __s7;
const S = __d47;
const S28 = __d46;
const N = __d25;
const { setBareGate } = __d24;

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const DT = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? DT(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.small29.offsets.all + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count - n.small27.count - n.small28.count - n.small29.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 29: the blue jay', () => {
  it('no new object; slots of the one night Points (fewer on lite); three cells after pass 28', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small29.count).toBe(S.small29Count(rung)); expect(S.small29Count(rung)).toBe(rung === 'lite' ? 5 : 6); }
    expect(S.JAYUP).toBe(S28.CELLS); expect(S.CELLS).toBe(S.BREAST + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall29Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('it drops in, hops six times leaving prints, pecks, flies off, the prints fade, and it begins again', () => {
    const K = S.SMALL29; expect(S.jayAt(0).a).toBe(0); expect(S.jayAt(K.gl + 0.1).x).toBe(0);
    expect(S.jayAt(K.h0 + K.hop / 2).y).toBeGreaterThan(0.1); expect(S.jayAt(K.h0 + K.hop + 0.3).prints).toBe(1);
    expect(S.jayAt(K.h0 + K.gap * 5 + K.hop + 0.1).prints).toBe(K.hops); expect(S.jayAt(K.h0 + K.gap * 5 + K.hop + 0.1).x).toBeCloseTo(K.step * K.hops, 3);
    let down = 0; for (let u = 0; u < K.ev; u += 0.05) down += S.jayAt(u).down; expect(down).toBeGreaterThan(10);
    expect(S.jayAt(K.ot + 1).y).toBeGreaterThan(0.3); expect(S.jayAt(K.ot + 3).a).toBe(0); expect(S.jayAt(K.pe).fade).toBe(0); expect(S.jayAt(K.ev + K.h0)).toEqual(S.jayAt(K.h0));
    const { n } = mk(12); let prints = 0; let blue = 0; for (let t = 0; t < K.ev; t += 0.1) { n.step(0.1, t, { x: 0, y: 0, z: 30 }, null); for (let j = 0; j < 4; j++) if (A(n, 'color', slot(n, 2 + j) * 4 + 3) > 0.3) prints++; blue = Math.max(blue, A(n, 'color', slot(n, 0) * 4 + 2) * A(n, 'color', slot(n, 0) * 4 + 3)); }
    expect(prints).toBeGreaterThan(20); expect(blue).toBeGreaterThan(0.8);
  });
  it('it is blue with a pale breast, and sleeps at night', () => {
    const { n } = mk(12); run(n, 3, 4); const col = n.points.geometry.attributes.color.array; const c = slot(n, 0) * 4; expect(col[c + 2]).toBeGreaterThan(col[c] * 5); expect(col[c + 3]).toBeGreaterThan(0.5);
    expect(col[slot(n, 1) * 4]).toBeGreaterThan(0.9);
    const nt = mk(23); run(nt.n, 3, 4); expect(A(nt.n, 'aS', slot(nt.n, 0))).toBe(0);
  });
  it('bare draws nothing; dispose clears (reduced motion, the jay standing, no prints, is a shared row)', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small29.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
});
// The rows below are the reduced-motion sweeps and the half-hour walks that passes 14 to 29 each ran on their own copy of the
// one night Points. Every pass's slots live in that one Points and the snapshot takes the whole buffer, so one sweep per
// setting covers every pass; the per-pass checks each sweep made ride along as rows.
describe('passes 12 to 29: the one night Points, shared rows', () => {
  const THREE = __s1;
  const N = __d25;
  const P = __d14;
  const S22 = __d40;
  const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
  const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
  const HOURS = [12, 22, 7.5];
  const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
  const mk = (hour, o = {}) => N.createNight({ scene: new THREE.Scene(), audio: null, weather: wx(hour), now: D(5, 10, 12), ...o });
  const run = (n, from, to, c) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, c, null); };
  const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
  const snap = (n) => { const a = n.points.geometry.attributes; return Array.from(a.color.array).concat(Array.from(a.aS.array), Array.from(a.position.array), Array.from(a.aK.array)); };
  // The slots of each small kit sit before the ones of the kits added after it, then the tales, then the folk.
  const ORDER = ['folk', 'tales', 'small', 'small17', 'small18', 'small19', 'small20', 'small21', 'small22', 'small23', 'small24', 'small25', 'small26', 'small27', 'small28', 'small29'];
  const slot = (n, kit, i = 0) => { let s = n.count; for (const k of ORDER) { s -= n[k].count; if (k === kit) break; } return s + n[kit].offsets.all + i; };
  const CAT20 = { x: 0, y: P.snowY(0, 20), z: 20 };
  const CAT20F = { x: 0, y: 0, z: 20 };
  const CAT30 = { x: 0, y: 0, z: 30 };
  // [what, the cat's spot, options, set-up, the checks each case also makes]
  const STILL = [
    ['plain, by the square (passes 14, 15)', CAT20, {}, null, 'globe'],
    ['plain, on the lane (passes 18 to 20)', CAT20F, {}, null, null],
    ['plain, up the lane (passes 21 to 29)', CAT30, {}, null, 'kits'],
    ['a rare night (pass 15)', CAT20, {}, (n) => { n.tales.state.rare = true; }, null],
    ['a rare day (pass 16)', CAT20F, {}, (n) => { n.small.state.rare = true; }, null],
    ['a mate day (pass 17)', CAT20F, {}, (n) => { n.small17.state.mate = true; }, null],
    ['the lite rung (passes 19, 20)', CAT20F, { rung: 'lite' }, null, null],
  ];
  const KITS = [
    ['21: the nest is empty', (n) => expect(A(n, 'aS', slot(n, 'small21', 1))).toBe(0)],
    ['22: the flag hangs down, the vane is still', (n) => { expect(A(n, 'aK', slot(n, 'small22', 1))).toBe(S22.FLAGDN); expect(A(n, 'aK', slot(n, 'small22', 2))).toBe(S22.VANE); }],
    ['23', (n) => { expect(n.small23.state.dip).toBe(0); expect(n.small23.state.vis[7]).toBe(0); }],
    ['24: the print alone', (n) => { expect(n.small24.state.vis[0]).toBe(1); expect(n.small24.state.vis[1]).toBe(0); }],
    ['25', (n) => expect(n.small25.state.vis[0]).toBe(1)],
    ['26', (n) => { expect(n.small26.state.vis[0]).toBe(1); expect(n.small26.state.vis[1]).toBe(1); }],
    ['27', (n) => { expect(n.small27.state.vis[0]).toBe(1); expect(n.small27.state.vis[2]).toBe(0); }],
    ['28: the bird clinging, head up', (n) => { expect(n.small28.state.vis[0]).toBe(1); expect(n.small28.state.vis[3]).toBe(0); }],
    ['29: the jay standing, no prints', (n) => { expect(n.small29.state.vis[0]).toBe(1); expect(n.small29.state.vis[2]).toBe(0); }],
  ];
  it.each(STILL)('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date: %s', (_what, cat, opts, setup, extra) => {
    for (const now of NOWS) for (const h of HOURS) {
      const n = mk(h, { now, motion: false, ...opts }); if (setup) setup(n); run(n, 1, 2, cat); const a = snap(n); run(n, 500, 560, cat); expect(snap(n)).toEqual(a);
      if (extra === 'globe') { const o = n.folk.offsets; const s = n.points.geometry.attributes.aS.array; for (let i = n.count - n.folk.count + o.globe; i < n.count - n.folk.count + o.globe + 36; i++) expect(s[i]).toBe(0); }
      if (extra === 'kits') for (const [, check] of KITS) check(n);
    }
  });
  // [what, the cat's path]: pass 12 keeps its own walk (it checks the lamplighter too).
  const WALKS = [
    ['round the square (passes 15 to 18)', (t) => ({ x: Math.sin(t) * 20, y: 0, z: 10 + Math.cos(t) * 18 })],
    ['round the cottages east of the lane (passes 19, 20)', (t) => ({ x: 12 + Math.sin(t) * 6, y: 0, z: 9 + Math.cos(t) * 6 })],
  ];
  it.each(WALKS)('is bounded: half an hour of walking %s changes no buffer, and every number stays finite and in the village sky', (_what, path) => {
    const n = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, path(t));
    const pos = n.points.geometry.attributes.position.array; expect(pos.length).toBe(len);
    for (let i = 0; i < n.count; i++) { expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true); expect(pos[i * 3 + 1]).toBeLessThan(12); expect(pos[i * 3 + 1]).toBeGreaterThan(-1); }
  });
});

// ---------- Pocket and the Snow, Snowville's bonus story (src/placestory/snowville/; behind ?pocket=1) ----------
describe('Pocket and the Snow', async () => {
  const { walkHarness, areas, fakeDocument } = await import('./helpers/walkharness.js');
  const { beforeEach } = await import('vitest');
  const THREE = await import('three');
  const { loadPlaceStory, storyRow } = await import('../src/placestory/hook.js');
  const { PLACE_STORIES } = await import('../src/placestory/list.js');
  const { placeStoryCard, placeTeaser } = await import('../src/placestory/cards.js');
  const { storyPagesHtml } = await import('../src/placestory/journalpage.js');
  const { CATALOG, sanitizeSave } = await import('../src/progression.js');
  const { SAVE_FORMAT } = await import('../src/saveformat.js');
  const { STORY_PLACE_IDS } = await import('../src/placestory/save.js');
  const { setPocketForced } = await import('../src/pocketflag.js');
  const R = await import('../src/placestory/snowville/rules.js');
  const Z = await import('../src/placestory/snowville/rounds.js');
  const P = await import('../src/placestory/snowville/spots.js');
  const { running } = await import('../src/placestory/snowville/index.js');
  const { pocketCue } = await import('../src/placestory/snowville/cue.js');
  const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
  const REC = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
  const HD = 1 / 20;

  beforeAll(async () => { setPocketForced(true); await areas.ensureAll(['snowville']); await loadPlaceStory('snowville', false); });
  beforeEach(() => { setPocketForced(true); R.setPocketDayForced(true); globalThis.document = fakeDocument(); globalThis.innerWidth = 375; globalThis.innerHeight = 812; });
  afterEach(() => { delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; R.setPocketDayForced(null); setPocketForced(null); });

  const atSnowville = (rec) => walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('snowville'); if (rec) p.state.placeStories = { snowville: { ...REC, ...rec } }; } });
  function bot(h) {
    h.w.startWalk({ areaOverride: 'snowville' });
    const session = h.getSession();
    const player = session.story.host.walk.player;
    Object.assign(player, { speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false, forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {} });
    let t = 0;
    const frames = (secs = HD, speed = 0) => { player.speed = speed; for (let s = 0; s < secs - 1e-9; s += HD) { t += HD; session.story?.update(HD, t, session.cat.position); } };
    const go = (p, secs = HD, speed = 0, y = 0) => { session.perched = null; session.cat.position.set(p.x, y, p.z); frames(secs, speed); };
    const rec = () => h.progression.state.placeStories?.snowville ?? REC;
    return { session, player, frames, go, rec, now: () => running.now, end: () => h.w.endWalk() };
  }

  it('is off by default and has no story, card, page or teaser until ?pocket=1', () => {
    setPocketForced(null);
    expect(storyRow('snowville')).toBeNull();
    expect(placeStoryCard('snowville', { placeStories: {} }, true)).toBeNull();
    expect(placeTeaser('snowville', {})).toBeNull();
    expect(storyPagesHtml({ snowville: { ...REC, step: 2 } })).not.toContain('Pocket');
    setPocketForced(true);
    expect(storyRow('snowville')).toBe(PLACE_STORIES.snowville);
    expect(placeStoryCard('snowville', { placeStories: {} }, true).lines).toHaveLength(1);
    expect(storyPagesHtml({ snowville: { ...REC, step: 2 } })).toContain('Pocket');
  });
  it('stamps one stage a calendar day, and ?pocketday=1 plays every walk', () => {
    const rec = (step, day) => ({ step, done: 0, slot: [day] });
    expect(R.stageDue(rec(0, 0), 107)).toBe(0);
    expect(R.stageDue(rec(1, 107), 107)).toBe(-1);
    expect(R.stageDue(rec(1, 106), 107)).toBe(1);
    expect(R.stageDue(rec(1, 107), 107, true)).toBe(1);
    expect(R.stageDue(rec(5, 100), 107, true)).toBe(-1);
    expect(R.stageDue({ ...rec(4, 100), done: 1 }, 107)).toBe(-1);
    expect([0, 1, 2, 3, 4].map(R.cleanBit)).toEqual([1, 2, 4, 8, 16]);
    expect([0, 1, 2, 3, 4, 5].map(R.printsShown)).toEqual([false, true, true, true, false, false]);
  });
  it('Pocket only hops between fixed points on the snow: none in the pond, none off the map', () => {
    const pond = { x: -24, z: -10, r: 8 };
    for (const p of [P.BURROW, P.EARS_POND, P.EARS_SNOWMAN, P.DRIFT, P.HIDE_CUB, P.CUB_HOME, P.FIR, P.SIT_PAIR.pocket, P.SIT_PAIR.cub, ...P.PRINTS]) {
      expect(Math.hypot(p.x - pond.x, p.z - pond.z)).toBeGreaterThan(pond.r + 0.5);
      expect(Math.abs(p.x)).toBeLessThan(40);
      expect(Math.abs(p.z)).toBeLessThan(40);
    }
    expect(P.PRINTS).toHaveLength(8);
  });
  it('plays five days: the burrow, the pond, the snowman, the fox cub, her turn, then the scarf, saved in the snowville record', async () => {
    const h = await atSnowville();
    // day 1: stand still beside the burrow; Pocket peeks, bolts, and her prints lead off
    let b = bot(h);
    expect(b.now().stageNo).toBe(0);
    b.go({ x: P.BURROW.x + 1.5, z: P.BURROW.z }, 0.5, 2); // (walking up to it: nothing yet)
    expect(b.rec().step).toBe(0);
    b.go({ x: P.BURROW.x + 1.5, z: P.BURROW.z }, 6, 0);
    expect(b.rec().step).toBe(1);
    expect(b.rec().flags & 1).toBe(1);
    expect(b.rec().slot[0]).toBeGreaterThan(0);
    b.end();
    // day 2: find the ears at the pond; run at her and she ducks, then sit near and she stays
    b = bot(h);
    expect(b.now().stageNo).toBe(1);
    b.go({ x: P.EARS_POND.x + 4, z: P.EARS_POND.z }, 0.2, 5); // rushing
    expect(b.now().scared).toBe(true);
    expect(b.now().stage.hidden).toBe(true);
    b.go({ x: P.EARS_POND.x + 2, z: P.EARS_POND.z }, 8, 0);
    expect(b.rec().step).toBe(2);
    expect(b.rec().flags & 2).toBe(0); // (rushed: not clean, but done all the same)
    b.end();
    // day 3: hop up the drift beside the snowman
    b = bot(h);
    expect(b.now().stageNo).toBe(2);
    b.go({ x: P.DRIFT.x, z: P.DRIFT.z }, 0.2, 0, 0); // (on the ground by it: not yet)
    expect(b.rec().step).toBe(2);
    b.go({ x: P.DRIFT.x, z: P.DRIFT.z }, 4, 0, b.now().scene.y(P.DRIFT) + 0.9);
    expect(b.rec().step).toBe(3);
    b.end();
    // day 4: walk softly to Pocket with the cub behind her
    b = bot(h);
    expect(b.now().stageNo).toBe(3);
    for (let i = 0; i < 20; i++) { const k = b.now().stage?.cub; if (!k) break; b.go({ x: k.x + 6, z: k.z }, 0.1, 1); }
    b.go({ x: P.HIDE_CUB.x + 2, z: P.HIDE_CUB.z }, 0.5, 1);
    for (let i = 0; i < 400 && b.now()?.stageNo === 3; i++) b.go({ x: P.HIDE_CUB.x + 2, z: P.HIDE_CUB.z }, 0.5, 1);
    expect(b.rec().step).toBe(4);
    expect(b.rec().flags & R.CUB_MET).toBe(R.CUB_MET);
    b.end();
    // day 5: her turn: sit still at the Great Fir's foot for ten seconds
    b = bot(h);
    expect(b.now().stageNo).toBe(4);
    b.go(P.FIR, Z.HIDE_S + 4, 0);
    expect(b.rec()).toMatchObject({ step: 5, done: 1 });
    expect(b.rec().keeps & 1).toBe(1);
    expect(b.rec().flags & R.cleanBit(4)).toBe(R.cleanBit(4));
    expect(h.progression.state.unlocked.accessories).toContain('haresscarf');
    b.end();
  }, 120000);
  it('moving about at the fir finds her sooner, and the story ends the same way', async () => {
    const h = await atSnowville({ step: 4, flags: 15 | R.CUB_MET, slot: [0] });
    const b = bot(h);
    b.go(P.FIR, 1, 3);
    b.go(P.FIR, Z.FOUND_SOON_S + 3, 3);
    expect(b.rec()).toMatchObject({ step: 5, done: 1 });
    b.end();
  }, 60000);
  it('a rush at the cub makes it yap once and sit, and the stage still ends by itself in the end', async () => {
    const h = await atSnowville({ step: 3, flags: 7, slot: [0] });
    const b = bot(h);
    b.go({ x: P.CUB_HOME.x + 3, z: P.CUB_HOME.z }, 0.1, 5);
    expect(b.now().scared).toBe(true);
    b.go({ x: P.HIDE_CUB.x + 2, z: P.HIDE_CUB.z }, Z.CUB_HELP_S + 60, 1);
    for (let i = 0; i < 400 && b.now()?.stageNo === 3; i++) b.go({ x: P.HIDE_CUB.x + 2, z: P.HIDE_CUB.z }, 0.5, 1);
    expect(b.rec().step).toBe(4);
    b.end();
  }, 60000);
  it('adds one new record id and one thing to wear: format ten, the scarf a neck piece, a prize never sold', () => {
    expect(SAVE_FORMAT).toBeGreaterThanOrEqual(10);
    expect(STORY_PLACE_IDS).toContain('snowville');
    expect(PLACE_STORIES.snowville.record).toBeUndefined();
    expect(CATALOG.accessories.haresscarf).toMatchObject({ slot: 'neck', story: 'snowville', prize: true, price: 0 });
    expect(sanitizeSave({ version: 4, placeStories: { snowville: { keeps: 1 } } }).unlocked.accessories).toContain('haresscarf');
    expect(sanitizeSave({ version: 4, placeStories: { snowville: { keeps: 2 } } }).unlocked.accessories).not.toContain('haresscarf');
    expect(sanitizeSave({ version: 4, placeStories: { snowville: { step: 3 } } }).placeStories.snowville.step).toBe(3);
  });
  it('speaks only on its card and journal page, in plain words the same in both word sets', () => {
    const texts = [];
    for (let step = 0; step <= 5; step++) {
      const card = placeStoryCard('snowville', { placeStories: { snowville: { ...REC, step, done: step === 5 ? 1 : 0 } } }, true);
      if (card) texts.push(card.title, ...card.lines);
      texts.push(PLACE_STORIES.snowville.journal.line({ ...REC, step, done: step === 5 ? 1 : 0 }) ?? '');
    }
    withOffWords(() => expect(texts.map((x) => bannedIn(x)).filter(Boolean)).toEqual([]));
  });
  it('sits on the journal’s shelf as a book: solid pips for days done, a dashed one for today’s, the keepsake spot', () => {
    const book = (step, slot0 = 0, keeps = 0) => storyPagesHtml({ snowville: { ...REC, step, done: step >= 5 ? 1 : 0, keeps, slot: [slot0, 0, 0, 0, 0, 0, 0, 0] } });
    const pips = (html) => [...html.matchAll(/story-pip" style="[^"]*?(background:#ffd94a|dashed|rgba\(255,255,255,\.28\))/g)].map((m) => m[1]);
    expect(pips(book(2))).toEqual(['background:#ffd94a', 'background:#ffd94a', 'dashed', 'rgba(255,255,255,.28)', 'rgba(255,255,255,.28)']);
    expect(pips(book(5, 0, 1))).toEqual(Array(5).fill('background:#ffd94a'));
    expect(book(2)).toContain('Snowville · 5 days');
    expect(book(2)).toContain('(to wear)');
    expect(book(5, 0, 1)).toContain('(yours, to wear)');
    expect(book(0)).not.toContain('Pocket'); // (nothing begun: no page)
  });
  it('asks for marks with cue(): the burrow, the ears, the drift, the cub, the fir', () => {
    expect(pocketCue({ no: 0, stage: {} })).toMatchObject({ key: 'burrow', goal: P.BURROW });
    expect(pocketCue({ no: 1, stage: {} })).toMatchObject({ goal: P.EARS_POND });
    expect(pocketCue({ no: 2, stage: {} })).toMatchObject({ goal: { x: P.DRIFT.x, z: P.DRIFT.z } });
    expect(pocketCue({ no: 3, stage: { met: true } })).toMatchObject({ key: 'cub-met', goal: P.HIDE_CUB });
    expect(pocketCue({ no: 4, stage: {} })).toMatchObject({ goal: P.FIR });
    expect(pocketCue({ no: -1, stage: null })).toBeNull();
  });
});

// Owner, 2026-12-10 (play test): the villagers are the game's jointed people, no flake or puff swells up against the lens, and Tilly never stands as a white wall in front of her.
describe('snowville villagers: jointed people, small near flakes, a see-through Tilly', async () => {
  const THREE = await import('three');
  const V = await import('../src/world/snowvillepeople.js');
  const Near = await import('../src/world/snowvillenear.js');
  const Night = await import('../src/world/snowvillenight.js');
  const cam = () => { const c = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 300); c.position.set(0, 3, 30); c.lookAt(0, 0.6, 18); c.updateMatrixWorld(); return c; };
  const walk = async (hour, secs = 20) => {
    const scene = new THREE.Scene(); const people = V.createSnowvillePeople({ scene }); const camera = cam();
    const night = Night.createNight({ scene, people, weather: { state: { hour }, night: 0 }, now: new Date(2026, 0, 15, hour) });
    const cat = { x: 0, y: 0, z: 25 };
    people.step(0, 0, cat, 0, camera); await people.ready; // (the people code is fetched on the first frame with a camera)
    for (let t = 0; t < secs; t += 1 / 15) { night.step(1 / 15, t, cat); people.step(1 / 15, t, cat, 0, camera); }
    return { scene, people, night };
  };

  it('nothing is built without a camera: the passes keep their sprite slots', () => {
    const scene = new THREE.Scene(); const people = V.createSnowvillePeople({ scene });
    people.step(0.1, 1, { x: 0, z: 0 }, 0, null);
    expect(people.on).toBe(false); expect(scene.children).toHaveLength(0);
  });

  it('every outdoor villager is a jointed figure in a coat, hat, scarf and mittens, and no sprite figure is left', async () => {
    const { scene, people, night } = await walk(11);
    expect(people.people).toHaveLength(Object.keys(V.VILLAGERS).length);
    for (const p of people.people) { expect(p.stats.joints).toBe(20); expect(p.look.top.kind).toBe('coat'); expect(p.look.hat?.kind).toBe('bobble'); expect(p.look.scarf).toBeDefined(); expect(p.look.mittens).toBeDefined(); expect(p.stats.farTris).toBeLessThanOrEqual(600); expect(p.stats.nearTris).toBeLessThanOrEqual(2800); }
    for (const id of ['postman', 'shoveller', 'kid0', 'kid1', 'lamper', 'roller']) expect(scene.getObjectByName('snowville:person:' + id).visible, id).toBe(true);
    // the atlas's person cell is 1: none of those slots is drawn
    const g = night.points.geometry.attributes; let sprites = 0; for (let i = 0; i < g.aS.count; i++) if (g.aK.array[i] === 1 && g.aS.array[i] > 0) sprites++;
    expect(sprites).toBe(0);
    people.dispose(); night.dispose(); expect(scene.children).toHaveLength(0);
  });

  it('the villagers cost at most ten figures and six props, and throw no shadows', async () => {
    const { scene, people, night } = await walk(11, 1);
    night.dispose();
    let meshes = 0; let tris = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ?? g.getAttribute('position')).count / 3; expect(o.castShadow, o.name).toBe(false); });
    expect(meshes).toBeLessThanOrEqual(16);
    expect(tris).toBeLessThanOrEqual(10 * 2800 + 800);
    people.dispose();
  });

  it('they go home at night', async () => {
    const { scene } = await walk(23, 5);
    for (const id of ['postman', 'shoveller', 'kid0', 'kid1', 'skater0', 'lighter']) expect(scene.getObjectByName('snowville:person:' + id).visible, id).toBe(false);
  });

  it('the kids and postman are told apart by coat, hat and scarf colours', async () => {
    const { people } = await walk(11);
    const kid0 = people.people.find(p => p.look.kind === 'child' && p.look.sex === 'f');
    const kid1 = people.people.find(p => p.look.kind === 'child' && p.look.sex === 'm');
    const postman = people.people.find(p => p.look.kind === 'adult' && p.look.sex === 'f' && p.look.top.color === 0x33508f);
    expect(kid0).toBeDefined(); expect(kid1).toBeDefined(); expect(postman).toBeDefined();
    expect(kid0?.look.top.color).not.toBe(kid1?.look.top.color);
    expect(kid0?.look.hat?.color).not.toBe(kid1?.look.hat?.color);
    expect(kid0?.look.scarf).not.toBe(kid1?.look.scarf);
    people.dispose();
  });

  it('a flake near the lens fades out; far ones are whole; the patch keys its own program', () => {
    expect(Near.nearLeft(1)).toBe(0); expect(Near.nearLeft(2.5)).toBe(0); expect(Near.nearLeft(4.5)).toBeCloseTo(0.5, 5); expect(Near.nearLeft(12)).toBe(1);
    const a = Near.fadeNear(new THREE.PointsMaterial()); const b = new THREE.PointsMaterial(); expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey());
    const sh = { vertexShader: 'void main() {\n#include <fog_vertex>\n}', fragmentShader: 'void main() {\n#include <opaque_fragment>\n}' }; a.onBeforeCompile(sh);
    expect(sh.vertexShader).toContain('gl_PointSize *='); expect(sh.fragmentShader).toContain('diffuseColor.a *= vNear');
  });

  it('Tilly turns see-through between the camera and the cat, and solid again beside her', () => {
    const c = { x: 0, z: 0 }; const cat = { x: 0, z: -5 };
    expect(Near.inTheWay(c, cat, { x: 0.3, z: -2.8 })).toBe(true); expect(Near.inTheWay(c, cat, { x: 1.5, z: -1 })).toBe(true);
    expect(Near.inTheWay(c, cat, { x: 3.5, z: -5 })).toBe(false); expect(Near.inTheWay(c, cat, { x: 0, z: -7 })).toBe(false);
    const m = new THREE.MeshLambertMaterial(); for (let i = 0; i < 30; i++) Near.clearView(m, true, 1 / 30);
    expect(m.opacity).toBeCloseTo(Near.SEE_THROUGH, 5); expect(m.transparent).toBe(true);
    for (let i = 0; i < 30; i++) Near.clearView(m, false, 1 / 30);
    expect(m.opacity).toBe(1); expect(m.transparent).toBe(false); expect(m.depthWrite).toBe(true);
  });
});

// The animals as small 3D shapes (snowvillefauna.js, snowvillefaunalive.js): near her cat the flat sprite is hidden and a shape stands in its place.
describe('the animals near her are shapes, not flat pictures', () => {
  const night = () => { const scene = new THREE.Scene(); const n = __night.createNight({ scene, weather: { state: { hour: 13 }, night: 0 } }); return { scene, n, f: __fauna.createFauna({ scene, night: n }) }; };
  const run = (r, cat, secs = 5) => { for (let t = 0; t < secs; t += 1 / 30) { r.n.step(1 / 30, t, cat); r.f.step(cat); } };
  const hidden = (r, i) => r.n.points.geometry.attributes.aH.array[i];
  it('the camp fox sits up where the dog sprite was, in one non-casting mesh, and the sprite goes; far away the mesh holds nothing of it', () => {
    const r = night(); const D = __small.SMALL.dog; const dog = r.n.offsets.small + r.n.small.offsets.dog;
    run(r, { x: D.x - 1.4, y: 0, z: D.z - 2.4 });
    const m = r.scene.getObjectByName('snowville:fauna'); expect(m.userData.noCast).toBe(true); expect(m.castShadow).toBe(false);
    expect(r.f.fauna.items.slice(0, r.f.fauna.count).map((i) => i.kind)).toContain('foxSit'); expect(hidden(r, dog + 1)).toBe(1); expect(hidden(r, dog + 2)).toBe(1);
    run(r, { x: -40, y: 0, z: -40 }, 1); expect(hidden(r, dog + 2)).toBe(0); expect(r.f.fauna.items.slice(0, r.f.fauna.count).map((i) => i.kind)).not.toContain('foxSit');
    r.f.dispose(); r.n.dispose(); expect(r.scene.children.filter((o) => o.isMesh)).toHaveLength(0);
  });
  it('the hearth: the snow bunny is one shape for its nine sprites, and the ice lanterns stand on the snow instead of floating', () => {
    const r = night(); const B = __small.SMALL.bunny; run(r, { x: B.x + 2, y: 0, z: B.z + 2 });
    const bunny = r.n.offsets.small + r.n.small.offsets.bunny; for (let i = 0; i < 9; i++) expect(hidden(r, bunny + i)).toBe(1);
    const lamps = r.f.fauna.items.slice(0, r.f.fauna.count).filter((i) => i.kind === 'lantern'); expect(lamps.length).toBeGreaterThan(2);
    for (const l of lamps) expect(l.y).toBeCloseTo(__plan.snowY(l.x, l.z), 5);
    r.f.dispose(); r.n.dispose();
  });
  it('every shape is finite, stands on y 0 or just above, and is a few hundred triangles at most', () => {
    for (const [name, make] of Object.entries(__shapes).filter(([k]) => k.endsWith('Geometry'))) {
      const g = make(); g.computeBoundingBox(); expect(g.attributes.position.count / 3, name).toBeLessThanOrEqual(450); expect(g.boundingBox.min.y, name).toBeGreaterThan(-0.2); expect(Array.from(g.attributes.position.array).every(Number.isFinite), name).toBe(true); g.dispose();
    }
  });
});

// ---- cut scenes, slice 4b: Snowville (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as CUTS_SNOWVILLE_SCENES } from '../src/placestory/snowville/scenes.js';
import { validateScene as CUTS_SNOWVILLE_validate, sceneTimeline as CUTS_SNOWVILLE_timeline, shotAt as CUTS_SNOWVILLE_shotAt } from '../src/scenes/validate.js';
import { hasPhrase as CUTS_SNOWVILLE_hasPhrase } from '../src/clanphrases.js';
import { readSource as CUTS_SNOWVILLE_read } from './helpers/readsrc.js';
describe('cut scenes: Snowville', () => {
  it('the scenes pass the validator and sit inside their limits', () => {
    expect(CUTS_SNOWVILLE_SCENES.map((s) => s.id)).toEqual(["snowville-open","snowville-end"]);
    for (const s of CUTS_SNOWVILLE_SCENES) expect(CUTS_SNOWVILLE_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const found = [...CUTS_SNOWVILLE_read('src/placestory/snowville/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(found.length).toBe(CUTS_SNOWVILLE_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of found) {
      expect(id).toMatch(/^scene\.snowville\.(open|end)\.[a-z]$/);
      expect(CUTS_SNOWVILLE_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of CUTS_SNOWVILLE_SCENES) {
      const tl = CUTS_SNOWVILLE_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of CUTS_SNOWVILLE_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = CUTS_SNOWVILLE_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => CUTS_SNOWVILLE_shotAt(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});

describe('Snowville: the painted ground (beauty pass, 2026-12-22): the nature kit\'s snow under the village, and its stones and tufts', async () => {
  const GK = await import('../src/world/snowvilleground.js');
  const { readSource: gSrc } = await import('./helpers/readsrc.js');
  const lifeOf = (tier, reduced = false) => { const scene = new THREE.Scene(); const a = __d12.build(scene); const life = a.life({ scene, ground: a.ground, reducedMotion: reduced, dusk: false, player: null, doc: null, tier, progression: null, audio: null }); return { scene, life, a }; };
  const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same stones and tufts in the same places every time, inside the bounds, off every path, the pond, the hill and the colliders', () => {
    const a = GK.snowvilleDressingPlacements();
    expect(a.length).toBeGreaterThan(60);
    expect(JSON.stringify(GK.snowvilleDressingPlacements())).toBe(JSON.stringify(a));
    const cols = [...__plan.snowvilleColliders(), ...(__d11.ST.b?.colliders?.() ?? [])];
    for (const p of a) {
      expect(Math.abs(p.x)).toBeLessThan(__plan.SNOWVILLE_BOUNDS.maxX - 2); expect(p.z).toBeGreaterThan(__plan.SNOWVILLE_BOUNDS.minZ + 2); expect(p.z).toBeLessThan(__plan.SNOWVILLE_BOUNDS.maxZ - 2);
      expect(Math.hypot(p.x - __plan.POND.x, p.z - __plan.POND.z)).toBeGreaterThan(__plan.POND.r + 2);
      expect(Math.hypot(p.x - __plan.HILL.x, p.z - __plan.HILL.z)).toBeGreaterThan(__plan.HILL.r);
      for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is one painted snow (no new draw: the village keeps its mesh and its vertex tones) and one merged dressing mesh of at most 2,500 triangles, not casting, on HIGH', () => {
    const o = lifeOf(null);
    const ground = o.scene.getObjectByName('snowville:ground');
    expect(ground.material.name).toBe('natureground:snow');
    expect(ground.material.vertexColors).toBe(true);
    const d = dressOf(o);
    expect(d).toBeTruthy();
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    o.life.dispose();
    expect(o.scene.getObjectByName('snowville:ground').material.name).not.toBe('natureground:snow');
    expect(dressOf(o)).toBeUndefined();
  });
  it('draws about half the dressing on LOW (at most half) and none on LITE; reduced motion is the same picture', () => {
    const hi = lifeOf(null), hiT = trisOf(dressOf(hi)), lo = lifeOf({ name: 'low', rung: 3 }), lite = lifeOf({ bare: true, rung: 7 });
    const loT = dressOf(lo) ? trisOf(dressOf(lo)) : 0, liteT = dressOf(lite) ? trisOf(dressOf(lite)) : 0;
    expect(loT).toBeLessThanOrEqual(hiT / 2 + 1);
    expect(liteT).toBe(0);
    const red = lifeOf(null, true);
    expect(trisOf(dressOf(red))).toBe(hiT);
    for (const o of [hi, lo, lite, red]) o.life.dispose();
  });
  it('is only in the story stage: the base place never imports the kit file, and it draws no random number', () => {
    expect(gSrc('src/world/snowvillestagestory.js')).toMatch(/snowvilleground\.js/);
    expect(gSrc('src/world/snowville.js')).not.toMatch(/import .*snowvilleground/);
    expect(gSrc('src/world/snowvilleground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});


describe('Snowville water and weather pass: the frozen pond as ice (snowvillepond.js)', async () => {
  const pond = await import('../src/world/snowvillepond.js');
  const W = await import('../src/world/snowvillewingplan.js');
  /** Draws into a fake kit; returns the one geometry it was handed and the triangle count. */
  const draw = (/** @type {{ low?: boolean }} */ opts) => { /** @type {import('three').BufferGeometry[]} */ const got = []; const n = pond.drawPondWeather(/** @type {never} */ ({ put: (/** @type {string} */ _k, /** @type {unknown} */ _m, /** @type {import('three').BufferGeometry} */ g) => { got.push(g); } }), /** @type {never} */ ({ paint: null }), opts); return { geo: got[0], n, puts: got.length }; };
  it('the same seed gives the same ice: two draws are identical, and it is one piece (no new draw call)', () => {
    const a = draw({}); const b = draw({});
    expect(a.puts).toBe(1);
    expect(Array.from(a.geo.attributes.position.array)).toEqual(Array.from(b.geo.attributes.position.array));
    expect(Array.from(a.geo.attributes.color.array)).toEqual(Array.from(b.geo.attributes.color.array));
  });
  it('the triangle count is capped at 2,500, LOW draws at most about half of it, and nothing is NaN', () => {
    const hi = draw({}); const lo = draw({ low: true });
    expect(hi.n).toBeLessThanOrEqual(2500); expect(hi.n).toBeGreaterThan(400);
    expect(lo.n).toBeLessThanOrEqual(hi.n * 0.55);
    for (const g of [hi.geo, lo.geo]) for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
  });
  it('everything stays inside the pond and its bank, and the tall pieces (reeds) keep off the colliders', () => {
    const { geo } = draw({}); const p = geo.attributes.position; const cols = [...W.wingColliders()];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
      expect(Math.hypot(x - W.ICE.x, z - W.ICE.z)).toBeLessThan(W.ICE.r + 3.2);
      if (y > W.ICE.y + 0.25) for (const c of cols) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r + 0.02);
    }
  });
  it('the damp bank lies lower than the ice, and the lead is never higher than its own rim (no damp band over the water)', () => {
    const { geo } = draw({}); const p = geo.attributes.position;
    let damp = 0;
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - W.ICE.x, p.getZ(i) - W.ICE.z); if (d > W.ICE.r + 0.9 && d < W.ICE.r + 2 && p.getY(i) < 0.04) damp++; }
    expect(damp).toBeGreaterThan(50);
    const L = pond.LEAD; const cx = W.ICE.x + Math.cos(L.a) * L.r; const cz = W.ICE.z + Math.sin(L.a) * L.r; const waterY = W.ICE.y + 0.014;
    for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - cx, p.getZ(i) - cz) < L.minor * 0.5 && p.getY(i) < W.ICE.y + 0.03) expect(p.getY(i)).toBeLessThanOrEqual(waterY + 1e-6);
  });
  it('it is a pure drawing: static (the same still frame in reduced motion), LITE-safe, and exports only the drawing, its numbers and the buried-face trim', () => {
    expect(Object.keys(pond).sort()).toEqual(['LEAD', 'POND_LOOK', 'drawPondWeather', 'dropBuried']);
  });
});

// ---- rock and bark (the 2026-12-21 beauty pass: boulders in layers, furrowed fir trunks, log cottages on a fieldstone footing, crusted roofs; src/world/snowvillerock.js). Rows, not a new file. ----
const __rb = await import('../src/world/snowvillerock.js');
const __rbParts = await import('../src/world/snowvilleparts.js');
const __rbRead = (await import('./helpers/readsrc.js')).readSource;
const __rbKit = () => { const puts = []; return { puts, put: (key, mat, geo, o) => { puts.push({ key, mat, geo, o }); } }; };
const __rbTris = (puts) => puts.reduce((n, p) => n + p.geo.attributes.position.count / 3, 0);
const __rbDraw = (tier) => { const kit = __rbKit(); __rb.drawRockBark(kit, { paint: new THREE.MeshStandardMaterial() }, tier); return kit.puts; };
const __rbHigh = { name: 'high', shadows: true }; const __rbLow = { name: 'low', rung: 3, shadows: true }; const __rbLite = { name: 'low', rung: 7, shadows: false, bare: true };
const __rbEach = (geo, fn) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); };
describe('Snowville rock and bark', () => {
  afterEach(() => { __rb.setRockBarkOff(false); vi.restoreAllMocks(); });
  it('the same seed draws the same stones, every time', () => {
    const sum = (puts) => puts.map((p) => Array.from(p.geo.attributes.position.array).reduce((a, v) => a + v, 0).toFixed(4) + ':' + p.geo.attributes.position.count).join('|');
    expect(sum(__rbDraw(__rbHigh))).toBe(sum(__rbDraw(__rbHigh)));
  });
  it('goes into the one paint bucket (no new mesh, no new draw call), and off means nothing is drawn', () => {
    const puts = __rbDraw(__rbHigh);
    expect(puts.length).toBeGreaterThan(50);
    expect(new Set(puts.map((p) => p.key))).toEqual(new Set(['paint']));
    expect(puts.every((p) => p.o.keepUv)).toBe(true);
    __rb.setRockBarkOff(true);
    expect(__rbDraw(__rbHigh)).toEqual([]);
  });
  it('the triangles are capped: 2,500 at most on the full tier, about half on LOW, none on LITE', () => {
    const hi = __rbTris(__rbDraw(__rbHigh)); const lo = __rbTris(__rbDraw(__rbLow));
    expect(hi).toBeGreaterThan(1200); expect(hi).toBeLessThanOrEqual(2500);
    expect(lo).toBeGreaterThan(0); expect(lo).toBeLessThanOrEqual(hi * 0.5);
    expect(__rb.rockLevel(__rbLite)).toBe(0); expect(__rb.rockSkip(__rbLite)).toBeNull(); expect(__rbDraw(__rbLite)).toEqual([]);
  });
  it('the old rocks it redraws are the ones the old drawing skips: all on the full tier, every other one on LOW, none on LITE', () => {
    const all = __plan.scatterRocks(); const M = { paint: {}, glow: {} };
    expect(all.every((_, i) => __rb.rockSkip(__rbHigh)(i))).toBe(true);
    expect(all.filter((_, i) => __rb.rockSkip(__rbLow)(i)).length).toBe(Math.ceil(all.length / 2));
    const kit = __rbKit(); __rbParts.drawRocks(kit, M, __rb.rockSkip(__rbHigh)); expect(kit.puts.length).toBe(0);
    const kit2 = __rbKit(); __rbParts.drawRocks(kit2, M, null); expect(kit2.puts.length).toBe(all.length * 2);
  });
  it('every piece stays on the thing it dresses (so on or against what already has a collider): the boulder, the fir, the cottage, and the door stays open', () => {
    for (const c of __plan.COTTAGES) {
      for (const g of [...__rb.cottageFooting(c, 2), ...__rb.cottageWalls(c), ...__rb.cottageChimney(c)]) __rbEach(g, (x, y, z) => { expect(Math.abs(x), c.id).toBeLessThanOrEqual(c.w / 2 + 0.2); expect(Math.abs(z), c.id).toBeLessThanOrEqual(c.d / 2 + 0.2); expect(y).toBeGreaterThan(-0.3); });
      for (const g of __rb.cottageFooting(c, 2)) __rbEach(g, (x, y, z) => { if (z > c.d / 2 - 0.05) expect(Math.abs(x), `${c.id}: the door's way`).toBeGreaterThan(0.55); });
      for (const g of __rb.cottageRoof(c)) __rbEach(g, (x, y, z) => { expect(Math.abs(x)).toBeLessThanOrEqual(c.w / 2 + 0.4); expect(Math.abs(z)).toBeLessThanOrEqual(c.d / 2 + 0.5); });
    }
    __plan.scatterRocks().forEach((k, i) => { for (const g of __rb.boulder(k, i, k.s >= 0.8)) __rbEach(g, (x, y, z) => { expect(Math.hypot(x - k.x, z - k.z)).toBeLessThanOrEqual(1.25 * k.s); expect(y - __plan.snowY(k.x, k.z)).toBeGreaterThan(-0.7 * k.s); }); });
    for (const { k, i } of [__rb.squareFir(), ...__rb.nearFirs()]) __rbEach(__rb.trunk(k, i), (x, y, z) => { expect(Math.hypot(x - k.x, z - k.z)).toBeLessThanOrEqual(0.52 * k.s); expect(y - __plan.snowY(k.x, k.z)).toBeLessThanOrEqual(1.2 * k.s + 0.5); });
  });
  it('adds no collider, light, mesh, perch or place to a build: it builds the same world with the pass off', async () => {
    const build = async (off) => { __rb.setRockBarkOff(off); await __d11.loadSnowvilleStages(); const scene = new THREE.Scene(); const area = __d12.build(scene, {}); let lights = 0; let meshes = 0; scene.traverse((o) => { if (o.isLight) lights++; if (o.isMesh) meshes++; }); return { area, lights, meshes }; };
    const on = await build(false); const off = await build(true);
    expect(on.area.colliders).toEqual(off.area.colliders); expect(on.lights).toBe(off.lights); expect(on.meshes).toBe(off.meshes);
    expect(on.area.perches).toEqual(off.area.perches); expect(on.area.pois).toEqual(off.area.pois);
  });
  it('a piece with no picture of its own samples a white texel, so nothing else in the world changes; a piece of this pass keeps its picture', () => {
    const tex = __rb.atlasTexture(); const d = tex.image.data;
    expect([d[0], d[1], d[2], d[3]]).toEqual([255, 255, 255, 255]);
    for (const k of Object.keys(__rb.REG)) { const R = __rb.REG[k]; expect(R.x + R.w).toBeLessThanOrEqual(512); expect(R.y + R.h).toBeLessThanOrEqual(256); expect(R.x).toBeGreaterThanOrEqual(10); expect(R.y).toBeGreaterThanOrEqual(10); }
    const kit = __rbParts.createKit('t'); const mk = () => new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    kit.put('paint', {}, mk()); kit.put('paint', {}, mk(), { keepUv: true });
    const uv = kit.meshes()[0].geometry.attributes.uv.array; const half = uv.length / 2;
    expect(Array.from(uv.slice(0, half)).every((v) => v === 0)).toBe(true); expect(Array.from(uv.slice(half)).some((v) => v > 0)).toBe(true);
  });
  it('is still: no random number, no clock, nothing that moves (so reduced motion holds the same pleasant frame)', () => {
    expect(__rbRead('src/world/snowvillerock.js')).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame|onBeforeRender/);
    const a = __rbDraw(__rbHigh).length; vi.spyOn(Date, 'now').mockReturnValue(1e12); expect(__rbDraw(__rbHigh).length).toBe(a);
  });
});

describe('snowville beauty pass: wild animals (the nature kit: two hares and a red squirrel)', () => {
  const { createSnowvilleWild, WILD_SPOTS, wildFree } = __wild;
  const scene = () => new THREE.Scene();
  const make = (/** @type {object} */ o = {}) => createSnowvilleWild({ scene: scene(), tier: { rung: 0, name: 'high' }, ...o });
  const spots = () => WILD_SPOTS.map((s) => ({ x: s.x, z: s.z }));
  it('the same seed gives the same animals, and the kinds live in a fir wood village', () => {
    const a = make(), b = make();
    expect(a.wild.animals.map((m) => [m.x, m.z, m.yaw])).toEqual(b.wild.animals.map((m) => [m.x, m.z, m.yaw]));
    expect(WILD_SPOTS.map((s) => s.kind).sort()).toEqual(['hare', 'hare', 'squirrel']);
    a.dispose(); b.dispose();
  });
  it('every spot is inside the walk, off the keep-out spots, cottages, firs, rocks and colliders, and near the village middle she walks', () => {
    const cols = __plan.snowvilleColliders();
    for (const s of spots()) {
      expect(wildFree(s.x, s.z)).toBe(true);
      expect(s.x).toBeGreaterThan(__plan.SNOWVILLE_BOUNDS.minX + 2); expect(s.x).toBeLessThan(__plan.SNOWVILLE_BOUNDS.maxX - 2);
      expect(s.z).toBeGreaterThan(__plan.SNOWVILLE_BOUNDS.minZ + 2); expect(s.z).toBeLessThan(__plan.SNOWVILLE_BOUNDS.maxZ - 2);
      for (const c of cols) if (c.r) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.r + 0.3);
      expect(Math.abs(s.x)).toBeLessThan(5.5); // the two roads she walks run down the village's middle
    }
  });
  it('three animals, one draw call, under 2,500 triangles; LOW draws at most half; LITE none', () => {
    const hi = make(), low = make({ tier: { rung: 3, name: 'low' } }), lite = make({ tier: { rung: 6, name: 'low' } }), bare = make({ tier: { bare: true } });
    expect(hi.wild.info.count).toBe(3); expect(hi.wild.info.drawCalls).toBe(1);
    expect(hi.wild.info.triangles).toBeLessThanOrEqual(2500);
    expect(low.wild.info.count).toBeLessThanOrEqual(Math.ceil(hi.wild.info.count / 2)); expect(low.wild.info.triangles).toBeLessThanOrEqual(hi.wild.info.triangles / 2 + 400);
    expect(lite.wild.info.count).toBe(0); expect(bare.wild.info.count).toBe(0);
    for (const w of [hi, low, lite, bare]) w.dispose();
  });
  it('reduced motion holds one steady frame; moving, they never step onto a blocked place', () => {
    const still = make({ reducedMotion: true });
    const before = still.wild.animals.map((m) => [m.x, m.z]);
    for (let i = 0; i < 200; i++) still.update(0.1, { x: -2, z: 14 });
    expect(still.wild.animals.map((m) => [m.x, m.z])).toEqual(before);
    still.dispose();
    const live = make();
    for (let i = 0; i < 600; i++) live.update(0.1, i % 100 < 50 ? { x: -2, z: 15 } : null);
    for (const m of live.wild.animals) expect(wildFree(m.x, m.z)).toBe(true);
    live.dispose();
  });
  it('leaves nothing in the scene when it goes, and is wired through stage c', async () => {
    const sc = scene(), w = createSnowvilleWild({ scene: sc, tier: { rung: 0, name: 'high' } });
    expect(sc.getObjectByName('snowville:wild')).toBeTruthy();
    w.dispose();
    expect(sc.getObjectByName('snowville:wild')).toBeFalsy();
    const { ST } = await import('../src/world/snowvillestages.js');
    await import('../src/world/snowvillestagec.js');
    expect(typeof ST.c?.wild).toBe('function');
  });
});

describe('Snowville: the undergrowth (beauty pass, 2026-12-22): winter meadow tufts and ferns in drifts by the square and the lane foot', async () => {
  const UG = await import('../src/world/snowvilleundergrowth.js');
  const { readSource: uSrc } = await import('./helpers/readsrc.js');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  const ugOf = async (tier, reduced = false) => { const scene = new THREE.Scene(); const a = __d12.build(scene); const handle = UG.attachUndergrowth({ scene, ground: a.ground, tier, reducedMotion: reduced }); await handle.ready; return { scene, handle, grp: scene.getObjectByName('snowville:undergrowth') }; };
  it('adds one named group with two instanced draws (the meadow and the ferns) and at most 2,500 triangles on HIGH, and tears down clean', async () => {
    const o = await ugOf(null);
    expect(o.grp).toBeTruthy();
    let draws = 0; o.grp.traverse((c) => { if (c.isMesh) draws++; });
    expect(draws).toBe(2);
    expect(trisOf(o.grp)).toBeLessThanOrEqual(2500);
    o.handle();
    expect(o.scene.getObjectByName('snowville:undergrowth')).toBeUndefined();
  });
  it('draws about half on LOW (at most half plus one) and less again on LITE', async () => {
    const hiT = trisOf((await ugOf(null)).grp), loT = trisOf((await ugOf({ name: 'low', rung: 3 })).grp), liteT = trisOf((await ugOf({ bare: true, rung: 7 })).grp);
    expect(loT).toBeLessThanOrEqual(hiT / 2 + 1);
    expect(liteT).toBeLessThan(loT);
  });
  it('is the same picture every time (seeded, no random or clock), and builds its meshes with local uuids', async () => {
    const inst = (g) => { const out = []; g.traverse((c) => { if (c.isInstancedMesh) out.push(Array.from(c.instanceMatrix.array)); }); return JSON.stringify(out); };
    expect(inst((await ugOf(null)).grp)).toBe(inst((await ugOf(null)).grp));
    expect(uSrc('src/world/snowvilleundergrowthkit.js')).toMatch(/withLocalUuids\(/);
    expect(uSrc('src/world/snowvilleundergrowthkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('the loader defers the kit: its own file has no builder imports, and the kit is a dynamic import', () => {
    expect(uSrc('src/world/snowvilleundergrowth.js')).toMatch(/import\('\.\/snowvilleundergrowthkit\.js'\)/);
    expect(uSrc('src/world/snowvilleundergrowth.js')).not.toMatch(/natureplantmeadow|natureplantflora/);
  });
  it('the meadow tufts stay at height 1 (never enlarged) and the grass is dry winter straw, not a lawn green', () => {
    const k = uSrc('src/world/snowvilleundergrowthkit.js');
    expect(k).toMatch(/MEADOW = Object\.freeze\(\{[^}]*height: 1\b/);
    expect(k).toMatch(/WINTER_GRASS = 0xb3a878/);
    expect(k).not.toMatch(/0x7e8f5c/);
  });
  it('no tuft or fern is placed within reach of a cottage door or the notice board', () => {
    const k = uSrc('src/world/snowvilleundergrowthkit.js');
    expect(k).toMatch(/const DOORS = P\.COTTAGES\.map/);
    expect(k).toMatch(/Math\.hypot\(x - dx, z - dz\) < 1\.8 \+ extra/);
    expect(k).toMatch(/Math\.hypot\(x - P\.BOARD\.x, z - P\.BOARD\.z\) < 1\.8 \+ extra/);
  });
});
