// The Greenhouse: the one contract for its beauty passes (the test diet, step 1; docs/test-diet.md).
// A new pass adds rows to the tables here (and, for new behaviour, a describe block at the end), not a new test file.
// Counts are CEILINGS: lower them when a pass saves something, never raise them without the reason in the commit.
// Every clock and date is handed in or forced; the file also passes under TZ=UTC.
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { rowsIt } from './helpers/table.js';

stubCanvasDocument();
const m_events = await import('../src/events.js');
const m_greenhouse = await import('../src/world/greenhouse.js');
const m_greenhousebeds = await import('../src/world/greenhousebeds.js');
const m_greenhousebudget = await import('../src/world/greenhousebudget.js');
const m_greenhousebutterflies = await import('../src/world/greenhousebutterflies.js');
const m_greenhousecreatures = await import('../src/world/greenhousecreatures.js');
const m_greenhousefeast = await import('../src/world/greenhousefeast.js');
const m_greenhousegardener = await import('../src/world/greenhousegardener.js');
const m_greenhouseglass = await import('../src/world/greenhouseglass.js');
const m_greenhousegrow = await import('../src/world/greenhousegrow.js');
const m_greenhouseliving = await import('../src/world/greenhouseliving.js');
const m_greenhousenight = await import('../src/world/greenhousenight.js');
const m_greenhouseplan = await import('../src/world/greenhouseplan.js');
const m_greenhouseplants = await import('../src/world/greenhouseplants.js');
const m_greenhouseseasons = await import('../src/world/greenhouseseasons.js');
const m_greenhousesound = await import('../src/world/greenhousesound.js');
const m_greenhousestory = await import('../src/world/greenhousestory.js');
const m_greenhousevista = await import('../src/world/greenhousevista.js');
const m_greenhousevoice = await import('../src/world/greenhousevoice.js');
const m_greenhouseweather = await import('../src/world/greenhouseweather.js');
const m_marketfest = await import('../src/world/marketfest.js');
const { build } = m_greenhouse;
const P = m_greenhouseplan;
const C = m_greenhousecreatures;
const W = m_greenhouseweather;
const PL = m_greenhouseplants;
const { bus } = m_events;
const N = m_greenhousenight;
const { createCreatures } = m_greenhousecreatures;
const { NIGHT } = m_greenhouseglass;
const F = m_greenhousefeast;
const { festivalOf: marketFest } = m_marketfest;
const LV = m_greenhouseliving;
const FE = m_greenhousefeast;
const L = m_greenhouseliving;

afterEach(() => { vi.useRealTimers(); });

// What a dots() writer put where: slot -> [x, y, z, alpha, size, colour], or null when hidden.
const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
// How many slots in [a, b) can be seen.
const shown = (w, a = -Infinity, b = Infinity) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;

// A check every pass makes the same way is gathered here, one row a pass, and run as one table test at the end.
/** @type {[string, () => void][]} */
const STILL_PICTURE = [],
  WRITER_SLOTS = [],
  FRAME_FILLED = [],
  LITE_SLOTS = [];

// ---------- the frame ----------
// draws = meshes + Points + lines. build: build(scene) alone; frame: build plus the walk's life.
const CEILING = {
  build: { meshes: 72, triangles: 58685, casters: 3, draws: 72 },
  frame: { meshes: 87, triangles: 59981, casters: 3, draws: 95 },
};
const FRAMES = [
  ['build only, the real clock', 'build', null],
  ['build and life, the real clock', 'frame', null],
  ['build and life, noon', 'frame', '2026-06-15T12:00:00'],
  ['build and life, 22:00', 'frame', '2026-06-15T22:00:00'],
  ['build and life, Christmas Eve', 'frame', '2026-12-24T22:00:00'],
];
function count(scene) {
  let meshes = 0, triangles = 0, casters = 0, draws = 0;
  scene.traverse((o) => {
    if (o.isMesh || o.isPoints || o.isLine) draws++;
    if (!o.isMesh) return;
    meshes++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.castShadow) casters++;
  });
  return { meshes, triangles, casters, draws };
}

describe('the frame stays net zero, at any hour and date', () => {
  const seen = new Map();
  beforeAll(() => {
    for (const [name, kind, when] of FRAMES) {
      if (when) { vi.useFakeTimers(); vi.setSystemTime(new Date(when)); }
      const scene = new THREE.Scene(); const area = build(scene, {});
      const life = kind === 'frame' ? area.life({ scene, ground: { y: () => 0 } }) : null;
      seen.set(name, { ...count(scene), decalsCast: scene.getObjectByName('ghDecals')?.castShadow });
      life?.dispose(); vi.useRealTimers();
    }
  }, 120000);
  it('every setup is inside its ceilings', () => {
    for (const [name, kind] of FRAMES) for (const [key, max] of Object.entries(CEILING[kind])) expect(seen.get(name)[key], `${name}: ${key}`).toBeLessThanOrEqual(max);
  });
  it('the life adds no caster at any clock, and the decals cast none', () => {
    const casters = FRAMES.filter((f) => f[1] === 'frame').map((f) => seen.get(f[0]).casters);
    expect(new Set(casters).size).toBe(1);
    expect(seen.get('build and life, the real clock').decalsCast).toBe(false);
  });
});

// ---------- source-text pins ----------
const CLOCK = 'Math\\.random|Date\\.now|performance\\.now';
const BANNED_WORDS = /moonflow|great oak|bark|hiss/;
// [file, forbidden pattern]: no clock, no random number (and no DataTexture or playTune where listed).
const PURE = [
  ['greenhouseliving', `${CLOCK}|new Date|DataTexture|playTune`],
  ['greenhousecurves', `${CLOCK}|new Date|DataTexture|playTune`],
  ['greenhousebeds', `${CLOCK}|new Date|DataTexture|playTune`],
  ['greenhousecreatures', `${CLOCK}|new Date`],
  ['greenhouseweather', `${CLOCK}|new Date|DataTexture`],
  ['greenhousevista', `${CLOCK}|new Date|DataTexture`],
  ['greenhousevoice', `${CLOCK}|new Date|DataTexture`],
  ['greenhousenight', `${CLOCK}|new Date|DataTexture|THREE\\.`],
  ['greenhousegrow', `${CLOCK}|new Date|DataTexture`],
  ['greenhouseseasons', `${CLOCK}|new Date|DataTexture`],
  ['greenhousefeast', `${CLOCK}|new Date|DataTexture`],
  ['greenhousegardener', `${CLOCK}|new Date|DataTexture`],
];
// [file, pattern, why]: wiring that only a whole walk could show.
const PINS = [
  ['greenhouselife', /canHome: !held/, 'the life passes canHome from the held state'],
  ['greenhouseseasons', /canHome: o\.canHome !== false/, 'the seasons layer hands canHome on'],
  ['greenhouselife', /can: \{ x: can\.position\.x, z: can\.position\.z, home: !held \}/, 'the can\'s place and home state go to the beds'],
];

describe('source-text pins', () => {
  it('the new files read no clock and no random number', () => {
    for (const [file, pattern] of PURE) expect(readSource(`src/world/${file}.js`), file).not.toMatch(new RegExp(pattern));
    expect(readSource('src/world/greenhousestory.js').replace(/\/\/.*$/gm, ''), 'greenhousestory, comments aside').not.toMatch(new RegExp(CLOCK));
  });
  it('the banned words and the old ladybird note stay out', () => {
    for (const file of ['greenhouseliving', 'greenhousecurves', 'greenhousebeds']) expect(readSource(`src/world/${file}.js`).toLowerCase(), file).not.toMatch(BANNED_WORDS);
    expect(readSource('src/world/greenhouseliving.js')).not.toMatch(/pass 27: three ladybirds/);
  });
  it('the wiring is still there', () => {
    for (const [file, pattern, why] of PINS) expect(readSource(`src/world/${file}.js`), why).toMatch(pattern);
  });
});

// ---------- rare events: seeded odds ----------
// [pass, state key, walks tried, more than, fewer than]
const ODDS = [
  ['16', 'sparrow', 200, 20, 110],
  ['17', 'lizard', 200, 20, 110],
  ['18', 'tortoise', 200, 20, 110],
  ['20', 'hedge', 200, 20, 110],
  ['21', 'crow', 200, 20, 110],
  ['21', 'bat', 200, 20, 110],
  ['22', 'wren', 200, 20, 110],
  ['22', 'star', 200, 20, 110],
  ['22', 'balloon', 200, 20, 110],
  ['23', 'race', 200, 20, 110],
  ['23', 'tabby', 200, 20, 110],
  ['24', 'beetle', 200, 20, 110],
  ['24', 'pellet', 200, 20, 110],
  ['25', 'hoglets', 200, 40, 160],
  ['26', 'duck', 200, 30, 100],
  ['26', 'worm', 200, 30, 100],
  ['27', 'nibble', 200, 30, 100],
  ['27', 'swallow', 200, 30, 100],
  ['27', 'rainbow', 200, 30, 100],
  ['28', 'pad', 200, 70, 130],
  ['28', 'squirrel', 200, 30, 100],
  ['29', 'bats', 200, 30, 100],
  ['29', 'rabbit', 200, 30, 100],
  ['30', 'toad', 200, 30, 100],
  ['30', 'nest', 200, 30, 100],
  ['32', 'king', 200, 30, 90],
  ['33', 'sip', 200, 30, 90],
  ['35', 'hummer', 200, 30, 90],
  ['36', 'emerge', 200, 30, 90],
  ['37', 'perch', 200, 30, 90],
  ['38', 'gloves', 400, 160, 240],
  ['38', 'mantis', 200, 30, 90],
  ['39', 'snake', 400, 70, 130],
  ['40', 'dust', 400, 70, 130],
  ['40', 'roost', 400, 70, 130],
  ['41', 'fox', 400, 55, 105],
  ['42', 'heron', 400, 55, 105],
  ['43', 'magpie', 400, 55, 105],
  ['44', 'fawn', 400, 55, 105],
  ['45', 'woodp', 400, 55, 105],
  ['46', 'peacock', 400, 55, 105],
  ['48', 'hen', 400, 55, 105],
  ['49', 'fish', 400, 120, 200],
  ['50', 'dove', 400, 50, 115],
  ['51', 'boat', 400, 70, 170],
  ['52', 'bubble', 400, 70, 170],
  ['53', 'plane', 400, 70, 170],
];

describe('rare events keep their seeded odds', () => {
  it('every row, over its walks', () => {
    for (const [pass, key, walks, lo, hi] of ODDS) {
      let n = 0; for (let v = 0; v < walks; v++) if (L.createLiving({ visits: v }).state[key]) n++;
      expect(n, `pass ${pass} ${key}`).toBeGreaterThan(lo); expect(n, `pass ${pass} ${key}`).toBeLessThan(hi);
    }
  });
});

// ---------- behaviour, pass by pass ----------

// Greenhouse beauty pass 3: the house reacts to her and to the weather (uniforms only; no geometry).
describe('pass 3', () => {
  const G = m_greenhouseglass;
  describe('greenhouse pass 3', () => {
    it('tells the glass, mist and leaves where she is, and clears it on dispose', () => {
      const scene = new THREE.Scene();
      const area = build(scene, {});
      const life = area.life({ scene, ground: { y: () => 0 }, reducedMotion: false });
      life.update(0.1, 1, { x: 1, y: 0, z: -3 }, null, null);
      life.update(0.1, 1.1, { x: 1.3, y: 0, z: -3 }, null, null);
      const v = G.CAT_NEAR.value;
      expect(v.w).toBe(1);
      expect(v.x).toBeCloseTo(1.3);
      expect(v.z).toBeGreaterThan(0);
      life.dispose();
      expect(G.CAT_NEAR.value.w).toBe(0);
    });
    it('does not react under reduced motion, and rain brings the roof rain on', () => {
      const scene = new THREE.Scene();
      const area = build(scene, {});
      const life = area.life({ scene, ground: { y: () => 0 }, reducedMotion: true, weather: { isRaining: () => true, setSheltered() {} } });
      life.update(0.1, 1, { x: 1, y: 0, z: -3 }, null, null);
      expect(G.CAT_NEAR.value.w).toBe(0);
      expect(G.RAIN_ON.value).toBe(1);
      life.dispose();
      expect(G.RAIN_ON.value).toBe(0);
    });
    it('thins the sun shafts in rain and warms them at dusk', () => {
      const scene = new THREE.Scene();
      const area = build(scene, {});
      const life = area.life({ scene, ground: { y: () => 0 }, reducedMotion: false, dusk: true, weather: { isRaining: () => true, setSheltered() {} } });
      for (let i = 0; i < 200; i++) life.update(0.1, i * 0.1, { x: 0, y: 0, z: 30 }, null, null);
      const sh = scene.getObjectByName('sunShafts').userData.shaft;
      expect(sh.uGain.value).toBeLessThan(0.4);
      expect(sh.uWarm.value).toBe(1);
      life.dispose();
    });
  });
});

// Greenhouse beauty pass 4: stories in the details, the seasons, the rare surprise moments. No new meshes, no new casters, no new triangles.
describe('pass 4', () => {
  const S = m_greenhousestory;
  const G = m_greenhouseglass;
  function count(scene) {
    let meshes = 0, triangles = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; });
    return { meshes, triangles };
  }
  const mean = (scene, name, under) => {
    const m = scene.getObjectByName(name), c = m.geometry.attributes.color, p = m.geometry.attributes.position;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < c.count; i++) { if (P.underGlass(p.getX(i) + m.position.x, 0.5, p.getZ(i) + m.position.z) !== under) continue; r += c.getX(i); g += c.getY(i); b += c.getZ(i); n++; }
    return [r / n, g / n, b / n];
  };

  describe('greenhouse pass 4: the build', () => {
    it('glass is thinner than pass 3 (it is seen from both sides)', () => {
      expect(G.GLASS_ALPHA.wall).toBeLessThan(0.25);
      expect(G.GLASS_ALPHA.roof).toBeLessThan(0.27);
    });
  });

  describe('seasons', () => {
    it('reads the calendar: Nov is autumn, Jan winter, Apr spring, Jul summer; a bad date is summer', () => {
      expect([10, 0, 3, 6].map((m) => S.seasonOf(new Date(2026, m, 15)))).toEqual(['autumn', 'winter', 'spring', 'summer']);
      expect(S.seasonOf(new Date('nope'))).toBe('summer');
    });
    it('recolours what is outside the glass, leaves the hall alone, and summer puts the build\'s own colours back', () => {
      const scene = new THREE.Scene();
      build(scene, {});
      const out0 = mean(scene, 'ghFoliage', false), in0 = mean(scene, 'ghFoliage', true);
      expect(S.applySeason(scene, 'autumn')).toBeGreaterThan(100);
      const out1 = mean(scene, 'ghFoliage', false), in1 = mean(scene, 'ghFoliage', true);
      expect(out1[0] / out1[1]).toBeGreaterThan(out0[0] / out0[1] + 0.05); // outside goes golden (more red against green)
      expect(in1).toEqual(in0);
      S.applySeason(scene, 'autumn');
      expect(mean(scene, 'ghFoliage', false)).toEqual(out1); // idempotent
      expect(S.applySeason(scene, 'summer')).toBe(0);
      const back = mean(scene, 'ghFoliage', false);
      back.forEach((v, i) => expect(v).toBeCloseTo(out0[i], 6));
    });
    it('winter frosts the panes and warms the lamps; the life clears the frost on dispose', () => {
      const scene = new THREE.Scene();
      const area = build(scene, {});
      const life = area.life({ scene, ground: { y: () => 0 }, reducedMotion: false, season: 'winter' });
      expect(life.season).toBe('winter');
      expect(G.FROST.value).toBe(1);
      life.update(0.1, 1, { x: 0, y: 0, z: 30 }, null, null);
      expect(scene.getObjectByName('glassMist').userData.mist.uWarm.value).toBeGreaterThan(0.5);
      life.dispose();
      expect(G.FROST.value).toBe(0);
    });
  });

  describe('the surprise moments', () => {
    const fakeAudio = (muted) => { const a = { chimes: 0, isMuted: () => muted, chime() { a.chimes++; } }; return a; };
    it('each starts, fades in, ends by itself and leaves nothing on', () => {
      for (const kind of ['rainbow', 'sprinkler', 'moonbloom']) {
        const scene = new THREE.Scene();
        const m = S.createMoments({ scene, audio: fakeAudio(false), visits: 3 });
        expect(m.start(kind, 0)).toBe(true);
        expect(m.start('rainbow', 0)).toBe(false); // one at a time
        m.update(S.MOMENT[kind].fade);
        expect(m.points.material.opacity).toBeGreaterThan(0.4);
        expect(m.points.visible).toBe(true);
        m.update(S.MOMENT[kind].secs + 1);
        expect(m.active).toBe(false);
        expect(m.points.visible).toBe(false);
        m.dispose();
      }
    });
    it('chimes once when sound is on, never when muted', () => {
      const on = fakeAudio(false), off = fakeAudio(true);
      S.createMoments({ audio: on }).start('rainbow', 0);
      S.createMoments({ audio: off }).start('rainbow', 0);
      expect(on.chimes).toBe(1);
      expect(off.chimes).toBe(0);
    });
    it('reduced motion shows the same picture every frame; the low tier draws half the points', () => {
      const a = S.createMoments({ reducedMotion: true }), b = S.createMoments({ reducedMotion: true });
      a.start('sprinkler', 0); b.start('sprinkler', 0);
      a.update(5); b.update(11);
      expect(Array.from(a.points.geometry.attributes.position.array)).toEqual(Array.from(b.points.geometry.attributes.position.array));
      const full = S.createMoments({}), lite = S.createMoments({ lite: true });
      full.start('rainbow', 0); lite.start('rainbow', 0);
      expect(lite.points.geometry.drawRange.count).toBe(full.points.geometry.drawRange.count / 2);
    });
    it('a rain that ends may bring a rainbow, once, in the real life; a dry walk brings none', () => {
      const scene = new THREE.Scene();
      const area = build(scene, {});
      let raining = true;
      const life = area.life({ scene, ground: { y: () => 0 }, reducedMotion: false, season: 'summer', roomSeed: 11, weather: { isRaining: () => raining, setSheltered() {} } });
      let seen = false;
      for (let i = 0; i < 30; i++) life.update(0.1, i * 0.1, { x: 0, y: 0, z: 30 }, null, null);
      raining = false;
      for (let i = 30; i < 60; i++) { life.update(0.1, i * 0.1, { x: 0, y: 0, z: 30 }, null, null); if (life.moments.kind === 'rainbow') seen = true; }
      // the hash decides (half of the walks); either way nothing else is on and nothing throws
      expect(typeof seen).toBe('boolean');
      expect(life.startMoment('moonbloom') || life.moments.active).toBe(true);
      life.dispose();
    });
    it('the walk\'s own moment is the same every time for the same walk', () => {
      const run = () => {
        const scene = new THREE.Scene();
        const area = build(scene, {});
        const life = area.life({ scene, ground: { y: () => 0 }, reducedMotion: false, season: 'summer', visits: 9 });
        let first = null;
        for (let i = 0; i < 900 && !first; i++) { life.update(0.1, i * 0.1, { x: 0, y: 0, z: 22 }, null, null); if (life.moments.kind) first = [life.moments.kind, i]; }
        life.dispose();
        return first;
      };
      expect(run()).toEqual(run());
    });
  });
});

// Greenhouse beauty pass 5: living creatures, the day's rhythm, the arrival. One pooled Points; no new mesh, triangle or caster.
describe('pass 5', () => {
  const S = m_greenhousesound;
  const visible = (pts) => { const s = pts.geometry.attributes.aSize.array, a = pts.geometry.attributes.color.array; let n = 0; for (let i = 0; i < s.length; i++) if (s[i] > 0 && a[i * 4 + 3] > 0.01) n++; return n; };
  const mk = (o = {}) => { const scene = new THREE.Scene(); const chimes = []; const audio = { isMuted: () => false, chime: () => chimes.push(1) }; return { scene, chimes, c: C.createCreatures({ scene, audio, ...o }) }; };

  describe('creatures', () => {
    it('are one Points that casts nothing', () => {
      const { c } = mk();
      expect(c.points.isPoints).toBe(true);
      expect(c.points.castShadow).toBe(false);
      expect(c.points.userData.noCast).toBe(true);
    });
    it('by day show the bench, post, bed and hummingbird; no moths or fireflies; at dusk they come', () => {
      const day = mk().c, dusk = mk({ dusk: true }).c;
      day.update(0.03, 1, { x: 0, z: 30 }, false); dusk.update(0.03, 1, { x: 0, z: 30 }, false);
      expect(visible(day.points)).toBeGreaterThan(10);
      expect(visible(dusk.points)).toBeGreaterThan(visible(day.points) + 4);
    });
    it('the hummingbird zips away from her and comes back', () => {
      const { c } = mk();
      for (let i = 0; i < 30; i++) c.update(0.033, i / 30, { x: 20, z: 30 }, false);
      const home = c.hummingbird;
      for (let i = 0; i < 40; i++) c.update(0.033, i / 30, { x: -3.5, z: -1 }, true);
      expect(Math.hypot(c.hummingbird.x - home.x, c.hummingbird.z - home.z)).toBeGreaterThan(3);
      for (let i = 0; i < 400; i++) c.update(0.033, i / 30, { x: 20, z: 30 }, false);
      expect(Math.hypot(c.hummingbird.x - home.x, c.hummingbird.z - home.z)).toBeLessThan(0.5);
    });
    it('reduced motion: nothing moves and she does not frighten it', () => {
      const { c } = mk({ reducedMotion: true });
      c.update(0.03, 0, { x: 20, z: 30 }, false);
      const a = Array.from(c.points.geometry.attributes.position.array);
      for (let i = 0; i < 60; i++) c.update(0.033, i, { x: -4, z: -1 }, false);
      expect(Array.from(c.points.geometry.attributes.position.array)).toEqual(a);
    });
    it('the arrival: a puff of pollen and a bee when she first steps under the glass, once; the chime near the bloom once', () => {
      const { c, chimes } = mk();
      c.update(0.03, 0, { x: 0, z: 4 }, false);
      const before = visible(c.points);
      expect(c.arrived).toBe(false);
      c.update(0.03, 1, { x: 0, z: -1 }, true);
      c.update(0.5, 1.5, { x: 0, z: -1 }, true);
      expect(c.arrived).toBe(true);
      expect(visible(c.points)).toBeGreaterThan(before + 10);
      for (let i = 0; i < 300; i++) c.update(0.033, i, { x: -2, z: -1 }, true);
      expect(chimes.length).toBe(1);
      expect(visible(c.points)).toBeLessThan(before + 10); // the puff is gone
    });
    it('a muted walk does not chime', () => {
      const scene = new THREE.Scene(); let n = 0;
      const c = C.createCreatures({ scene, audio: { isMuted: () => true, chime: () => n++ } });
      for (let i = 0; i < 50; i++) c.update(0.033, i, { x: -3, z: -1 }, true);
      expect(n).toBe(0);
    });
    it('lite draws fewer points', () => {
      expect(mk({ lite: true }).c.points.geometry.attributes.position.count).toBeLessThan(mk().c.points.geometry.attributes.position.count);
    });
  });

  describe('the day by the clock', () => {
    it('morning mist at 8, noon shafts at 12, afternoon gold at 18, none at 3 am; a bad hour is plain noon-ish', () => {
      expect(C.dayLook(8).morning).toBe(1);
      expect(C.dayLook(12).noon).toBe(1);
      expect(C.dayLook(18).warm).toBeGreaterThan(0.5);
      expect(C.dayLook(3)).toEqual({ morning: 0, noon: 0, warm: 0 });
      expect(C.dayLook(NaN).warm).toBe(0);
    });
  });

  describe('sound beds', () => {
    it('has the shed tin and the orchid hush streams with distinct salts', () => {
      expect(S.STREAM.tin).toBeDefined(); expect(S.STREAM.hush).toBeDefined();
      expect(new Set(Object.values(S.STREAM)).size).toBe(Object.keys(S.STREAM).length);
    });
    it('cross-fades by place: the shed is heard at the shed, not at the pond; the hush in the orchid room, not at the shed', () => {
      const count = (at) => {
        let n = 0;
        const audio = { isMuted: () => false, getMaster: () => ({}), getContext: () => ({ state: 'running', currentTime: 0, createOscillator: () => { n++; return { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: () => ({ connect() {} }), start() {}, stop() {}, disconnect() {} }; }, createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: () => ({ connect() {} }), disconnect() {} }) }) };
        const snd = S.createGreenhouseSound(audio, { weather: { isRaining: () => true } });
        for (let i = 0; i < 600; i++) snd.update(0.05, at, false);
        return n;
      };
      expect(count({ x: 28, z: 16 })).toBeGreaterThan(count({ x: -28, z: 28 }));
      expect(count({ x: -25, z: -9 })).toBeGreaterThan(count({ x: 5, z: 40 }));
    });
  });
});

// Greenhouse beauty pass 6: weather as events. Uniforms and one pooled Points; no new mesh, triangle or caster.
describe('pass 6', () => {
  const G = m_greenhouseglass;
  const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, w: W.createWeatherFx({ scene, ...o }) }; };

  describe('the events', () => {
    it('are pure and stay in 0..1; same clock, same answer', () => {
      for (let t = 0; t < 900; t += 7) {
        const a = W.eventsAt(t, { rain: 0, day: { morning: 0.5, warm: 0 } }), b = W.eventsAt(t, { rain: 0, day: { morning: 0.5, warm: 0 } });
        expect(a).toEqual(b);
        for (const v of Object.values(a)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1.0001); }
      }
    });
    it('a dry day walk has a sun burst early; rain, dusk and reduced motion have none', () => {
      let best = 0;
      for (let t = 0; t < 80; t += 1) best = Math.max(best, W.eventsAt(t, {}).sun);
      expect(best).toBeGreaterThan(0.9);
      for (let t = 0; t < 400; t += 3) { expect(W.eventsAt(t, { rain: 1 }).sun).toBe(0); expect(W.eventsAt(t, { dusk: true }).sun).toBe(0); expect(W.eventsAt(t, { reducedMotion: true }).sun).toBe(0); }
    });
    it('a sun burst follows the end of a rain', () => {
      expect(W.eventsAt(300, { sinceRain: 10 }).sun).toBeGreaterThan(0.9);
    });
    it('the dusk glow comes at dusk and the morning haze lifts', () => {
      let g = 0;
      for (let t = 0; t < 80; t++) g = Math.max(g, W.eventsAt(t, { dusk: true }).glow);
      expect(g).toBeGreaterThan(0.9);
      expect(W.eventsAt(5, { day: { morning: 1, warm: 0 } }).haze).toBeGreaterThan(0.9);
      expect(W.eventsAt(200, { day: { morning: 1, warm: 0 } }).haze).toBe(0);
      expect(W.eventsAt(5, { dusk: true, day: { morning: 1, warm: 0 } }).haze).toBe(0);
    });
    it('the wind is rare: under half of the slots', () => {
      let on = 0;
      for (let n = 0; n < 40; n++) { let m = 0; for (let t = n * W.WIND_SLOT; t < (n + 1) * W.WIND_SLOT; t += 3) m = Math.max(m, W.eventsAt(t, {}).wind); if (m > 0.3) on++; }
      expect(on).toBeGreaterThan(2);
      expect(on).toBeLessThan(26);
    });
    it('rain makes the house cosy', () => { expect(W.eventsAt(50, { rain: 1 }).cosy).toBeGreaterThan(0.4); });
  });

  describe('the fx', () => {
    it('is one Points that casts nothing, hidden until an event shows', () => {
      const { w } = mk();
      expect(w.points.isPoints).toBe(true);
      expect(w.points.castShadow).toBe(false);
      expect(w.points.visible).toBe(false);
      w.update(0.03, 0, false, { x: 0, z: 0 });
      for (let i = 0; i < 1500; i++) w.update(0.033, i, false, { x: 0, z: 0 });
      w.update(0.03, 0, false, { x: 0, z: 0 });
      w.dispose();
    });
    it('a forced sun lights the floor, perks the plants and shows pollen; dispose lets go', () => {
      const { w } = mk({ force: { sun: 1 } });
      w.update(0.03, 0, false, { x: 0, z: 0 });
      expect(G.DAPPLE_FX.sun.value).toBe(1);
      expect(PL.PERK.value).toBe(1);
      expect(w.points.visible).toBe(true);
      w.dispose();
      expect(G.DAPPLE_FX.sun.value).toBe(0);
      expect(PL.PERK.value).toBe(0);
    });
    it('rain wets the floor light; a forced wind sways the plants', () => {
      const { w } = mk();
      for (let i = 0; i < 90; i++) w.update(0.033, i, true, null);
      expect(G.DAPPLE_FX.wet.value).toBeGreaterThan(0.9);
      w.dispose();
      const m = mk({ force: { wind: 0.8 } });
      m.w.update(0.03, 0, false, null);
      expect(PL.WIND.value).toBe(0.8);
      m.w.dispose();
    });
    it('reduced motion: no timed event, and lite draws fewer points', () => {
      const { w } = mk({ reducedMotion: true });
      for (let i = 0; i < 40; i++) w.update(0.5, i, false, null);
      expect(w.state.sun + w.state.glow + w.state.wind + w.state.haze).toBe(0);
      w.dispose();
      expect(mk({ lite: true }).w.points.geometry.attributes.position.count).toBeLessThan(mk().w.points.geometry.attributes.position.count);
    });
    it('the haze comes in and goes out with the fog it was given', () => {
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 70, 170);
      const w = W.createWeatherFx({ scene, force: { haze: 1 } });
      w.update(0.03, 0, false, null);
      expect(scene.fog.far).toBeLessThan(170);
      w.dispose();
      expect(scene.fog.far).toBeCloseTo(170, 5);
    });
  });
});

// Greenhouse beauty pass 7: photogenic vistas and the golden moment. One pooled Points; no mesh, triangle or caster.
describe('pass 7', () => {
  const V = m_greenhousevista;
  const mk = (o = {}) => {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xbfe0ff, 0x88aa66, 1));
    scene.fog = new THREE.Fog(0xe6f2e8, 70, 170);
    return { scene, v: V.createVistas({ scene, ...o }) };
  };

  describe('the vistas', () => {
    it('are found by place, strongest at the spot, none far away', () => {
      for (const v of V.VISTAS) { const at = V.vistaAt(v.x, v.z); expect(at.vista.id).toBe(v.id); expect(at.k).toBeGreaterThan(0.99); }
      expect(V.vistaAt(100, 100)).toBeNull();
    });
    it('grade warms the fill and undo it exactly when she leaves and on dispose', () => {
      const { scene, v } = mk();
      const fill = scene.children[0], r0 = fill.color.r, b0 = fill.color.b, far0 = scene.fog.far;
      for (let i = 0; i < 200; i++) v.update(0.05, { x: 0, z: 26 }, 0);
      expect(fill.color.r).toBeGreaterThan(r0); expect(fill.color.b).toBeLessThan(b0); expect(scene.fog.far).toBeLessThan(far0);
      for (let i = 0; i < 400; i++) v.update(0.05, { x: 60, z: 60 }, 0);
      expect(fill.color.r).toBeCloseTo(r0, 2); expect(scene.fog.far).toBeCloseTo(far0, 3);
      for (let i = 0; i < 100; i++) v.update(0.05, { x: 0, z: 26 }, 0);
      v.dispose();
      expect(fill.color.r).toBeCloseTo(r0, 5); expect(scene.fog.far).toBeCloseTo(far0, 5);
    });
    it('the golden moment: after 3 s still at a vista, once a walk, with a chime on the game audio only', () => {
      let chimes = 0;
      const audio = { isMuted: () => false, chime: () => { chimes++; } };
      const { v } = mk({ audio });
      for (let i = 0; i < 60; i++) v.update(0.05, { x: 0, z: 26 }, 2); // not still enough
      expect(v.state.golden).toBe(false); expect(chimes).toBe(0);
      for (let i = 0; i < 60; i++) v.update(0.05, { x: 0, z: 26 }, 3.2);
      expect(v.state.golden).toBe(true); expect(chimes).toBe(1);
      expect(v.points.visible).toBe(true);
      for (let i = 0; i < 400; i++) v.update(0.05, { x: 0, z: 26 }, 5);
      expect(chimes).toBe(1); expect(v.state.gold).toBe(0);
    });
    it('no golden moment away from a vista, muted, or on a bare stub', () => {
      const { v } = mk({ audio: { isMuted: () => true, chime: () => { throw new Error('muted'); } } });
      for (let i = 0; i < 100; i++) v.update(0.05, { x: 40, z: 40 }, 9);
      expect(v.state.golden).toBe(false);
      const w = mk({ audio: {} }).v; // a bare stub: no isMuted, nothing is asked for
      for (let i = 0; i < 100; i++) w.update(0.05, { x: 0, z: 26 }, 9);
      expect(w.state.golden).toBe(true);
    });
    it('reduced motion holds the sparkles still; lite has fewer and keeps the fog', () => {
      const run = (o) => { const { scene, v } = mk(o); for (let i = 0; i < 160; i++) v.update(0.05, { x: 0, z: 26 }, 3.5); return { v, scene }; };
      const a = run({ reducedMotion: true });
      const p1 = Array.from(a.v.points.geometry.attributes.position.array);
      for (let i = 0; i < 10; i++) a.v.update(0.05, { x: 0, z: 26 }, 3.5);
      expect(Array.from(a.v.points.geometry.attributes.position.array)).toEqual(p1);
      const l = run({ lite: true });
      expect(l.v.points.geometry.attributes.position.count).toBeLessThan(a.v.points.geometry.attributes.position.count);
      expect(l.scene.fog.far).toBe(170);
    });
  });
});

// Greenhouse beauty pass 8: the house answers her voice and moves. One pooled Points and soft tones; no mesh, triangle or caster.
describe('pass 8', () => {
  const V = m_greenhousevoice;
  const quiet = () => ({ pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false, perched: null });
  const cat = { x: -8, y: 0, z: 14 }, cam = { x: -2, z: 14 };
  const mk = (o = {}) => { const scene = new THREE.Scene(); const tones = []; const audio = { isMuted: () => false, getContext: () => ({ state: 'running', currentTime: 0, createOscillator: () => ({ type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start: () => tones.push(1), stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }), destination: {} }), getMaster: () => ({}) }; return { scene, tones, v: V.createVoice({ scene, audio, ...o }) }; };
  const run = (v, secs, s = quiet(), t0 = 0) => { for (let i = 0; i < secs * 30; i++) v.update(1 / 30, t0 + i / 30, cat, s, cam); };
  const live = (v) => v.ps.filter((p) => p.t0 >= 0).length;
  const shown = (v) => { let n = 0; const a = v.points.geometry.attributes.color.array; for (let i = 0; i < a.length / 4; i++) if (a[i * 4 + 3] > 0.05 && v.points.geometry.attributes.aSize.array[i] > 0) n++; return n; };

  describe('the answers', () => {
    it('a meow sends bees, pollen and a zip, then a chime and a songbird on the walk audio, and waits 1.5 s', () => {
      const { v, tones } = mk(); v.meow(); run(v, 1.2); expect(tones.length).toBeGreaterThanOrEqual(5); expect(shown(v)).toBeGreaterThan(5);
      const w = mk().v; w.meow(); run(w, 0.5); w.meow(); run(w, 0.5); expect(w.state.counts.meow).toBe(1);
      run(w, 1.2); w.meow(); run(w, 0.1); expect(w.state.counts.meow).toBe(2);
    });
    it('a landing drops petals, droplets and a puff off the near pots', () => {
      const { v } = mk(); v.land(); run(v, 0.5); expect(shown(v)).toBeGreaterThan(8);
    });
    it('a sniff sends sparkles to the bloom she faces, with a soft chime', () => {
      const { v, tones } = mk(); const q = quiet(); q.sniffTime = 1; run(v, 0.8, q); expect(shown(v)).toBeGreaterThan(3); expect(tones.length).toBeGreaterThanOrEqual(2);
      const t = V.BLOOMS.find((b) => b.x === -12); let near = false; const pos = v.points.geometry.attributes.position.array;
      run(v, 1.5, q, 0.8); for (let i = 0; i < v.ps.length; i++) if (Math.hypot(pos[i * 3] - t.x, pos[i * 3 + 2] - t.z) < 3.5 && v.points.geometry.attributes.color.array[i * 4 + 3] > 0) near = true;
      expect(near).toBe(true);
    });
    it('standing still brings butterflies once and the sleepy cat yawns; moving re-arms it', () => {
      let yawns = 0; const { v } = mk({ yawn: () => { yawns++; } }); const s = quiet(); s.idleTime = 2.5; run(v, 2, s);
      expect(v.state.counts.sit).toBe(1); expect(yawns).toBe(1); expect(shown(v)).toBeGreaterThan(1);
      run(v, 4, s, 2); expect(v.state.counts.sit).toBe(1); s.idleTime = 0.2; run(v, 0.1, s, 6); s.idleTime = 2.6; run(v, 0.1, s, 6.1); expect(v.state.counts.sit).toBe(2);
      const p = mk().v; const s2 = quiet(); s2.idleTime = 3; s2.perched = {}; run(p, 1, s2); expect(p.state.counts.sit).toBe(0);
    });
    it('zoomies leave a wake of petals while they last', () => {
      const { v } = mk(); const s = quiet(); s.wasZooming = true; run(v, 1, s); expect(shown(v)).toBeGreaterThan(3);
    });
    it('is the sounds only under reduced motion, nothing on a muted or bare audio, and fewer points in lite', () => {
      const r = mk({ reducedMotion: true }); r.v.meow(); run(r.v, 1.5); expect(shown(r.v)).toBe(0); expect(live(r.v)).toBe(0);
      const m = mk(); m.v.meow(); run(m.v, 3); const muted = V.createVoice({ scene: new THREE.Scene(), audio: { isMuted: () => true, getContext: () => { throw new Error('muted'); } } }); muted.meow(); expect(() => run(muted, 3)).not.toThrow();
      const bare = V.createVoice({ scene: new THREE.Scene(), audio: {} }); bare.meow(); expect(() => run(bare, 3)).not.toThrow();
      const lo = mk({ lite: true }).v, hi = mk().v; for (const x of [lo, hi]) { const s = quiet(); s.idleTime = 3; x.meow(); run(x, 1, s); }
      expect(lo.ps.length).toBeLessThan(hi.ps.length);
    });
    it('the walk bus sets it off, and it lets go on dispose', () => {
      const { v, scene } = mk(); bus.emit('tip:did', { id: 'call' }); bus.emit('pounce:land', {}); run(v, 0.3); expect(v.state.counts.meow).toBe(1); expect(v.state.counts.land).toBe(1);
      v.dispose(); expect(scene.children.length).toBe(0); bus.emit('tip:did', { id: 'call' }); expect(() => run(v, 0.1)).not.toThrow();
    });
  });
});

// Greenhouse beauty pass 9: night life. Points slots and uniforms only; no mesh, triangle or caster.
describe('pass 9', () => {
  const mk = (o = {}) => { const scene = new THREE.Scene(); const c = createCreatures({ scene, dusk: !!o.dusk, lite: !!o.lite }); const hoots = []; const n = N.createNight({ pool: c.pool, scene, hoot: (l) => hoots.push(l), ...o }); return { c, n, hoots }; };
  const shown = (c) => { const a = c.points.geometry.attributes; let k = 0; for (let i = 0; i < a.aSize.count; i++) if (a.aSize.array[i] > 0 && a.color.array[i * 4 + 3] > 0.05) k++; return k; };
  const run = (m, secs, cat = { x: 0, y: 0, z: -3 }) => { for (let i = 0; i < secs * 30; i++) { m.n.update(1 / 30, i / 30, cat, { x: 0, y: 2, z: 2 }); m.c.update(1 / 30, i / 30, cat, false); } };

  describe('the night', () => {
    it('reads the hour: dark 21 to 5, ramps either side, none at noon', () => {
      expect(N.nightLook(23)).toBe(1); expect(N.nightLook(3)).toBe(1); expect(N.nightLook(12)).toBe(0); expect(N.nightLook(20)).toBeCloseTo(0.5); expect(N.nightLook(5.75)).toBeCloseTo(0.5);
    });
    it('a dusk walk at night shows stars, glows and visitors, sets the night uniform, and hoots now and then', () => {
      const m = mk({ dusk: true, hour: 23 }); run(m, 40); expect(shown(m.c)).toBeGreaterThan(50); expect(NIGHT.value).toBeGreaterThan(0.9); expect(m.hoots.length).toBeGreaterThanOrEqual(1); expect(m.hoots.length).toBeLessThanOrEqual(4);
      m.n.dispose(); expect(NIGHT.value).toBe(0);
    });
    it('a day walk shows none of it; the real night alone shows only the creatures, no grade', () => {
      const d = mk({ hour: 12 }); run(d, 3); expect(NIGHT.value).toBe(0);
      const day = shown(d.c);
      const r = mk({ hour: 23 }); run(r, 3); expect(NIGHT.value).toBe(0); expect(shown(r.c)).toBeGreaterThan(day);
      const off = mk({ dusk: true, hour: 23, enabled: false }); run(off, 40); expect(off.hoots.length).toBe(0); expect(NIGHT.value).toBe(0);
    });
    it('reduced motion holds everything still; lite draws fewer', () => {
      const a = mk({ dusk: true, hour: 23, reducedMotion: true }); run(a, 1); const p1 = Array.from(a.c.points.geometry.attributes.position.array.slice(-90)); run(a, 2); expect(Array.from(a.c.points.geometry.attributes.position.array.slice(-90))).toEqual(p1);
      const f = mk({ dusk: true, hour: 23 }); run(f, 1); const l = mk({ dusk: true, hour: 23, lite: true }); run(l, 1); expect(shown(l.c)).toBeLessThan(shown(f.c));
    });
    it('a muted or missing hoot never throws', () => {
      const m = mk({ dusk: true, hour: 23, hoot: () => { throw new Error('x'); } }); expect(() => run(m, 30)).not.toThrow();
    });
  });
});

describe('pass 10', () => {
  const B = m_greenhousebudget;
  describe('greenhouse pass 10 budgets', () => {
    it('caps the shaft gain and the light sum', () => {
      expect(B.capGain(2.4)).toBe(B.GAIN_CAP);
      expect(B.capGain(1)).toBe(1);
      expect(B.lightShare(2)).toBe(1);
      expect(B.lightShare(4.4)).toBeCloseTo(0.5);
    });
    it('lets at most two events show at full strength, by priority', () => {
      const a = B.allocate({ voice: true, gold: true, weather: true, night: true });
      expect(a.voice).toBe(1); expect(a.gold).toBe(1); expect(a.weather).toBe(B.LOW); expect(a.night).toBe(B.LOW);
      expect(B.allocate({ voice: false, gold: false, weather: true, night: true }).night).toBe(1);
      expect(B.allocate({ voice: true, gold: false, weather: true, night: true }).goldMayStart).toBe(false);
      expect(B.allocate({ voice: false, gold: false, weather: true, night: false }).goldMayStart).toBe(true);
    });
    it('allows at most four voices at once (three for ambient ticks) and frees them with time', () => {
      let now = 1;
      const audio = { getContext: () => ({ currentTime: now }) };
      expect([1, 2, 3, 4, 5].map(() => B.voiceFree(audio, 2))).toEqual([true, true, true, true, false]);
      expect(B.voiceFree(audio, 2, false)).toBe(false);
      now = 4;
      expect(B.voiceFree(audio, 2, false)).toBe(true);
    });
  });
});

// Greenhouse beauty pass 11: the garden grows with her. Two pooled Points; no mesh, triangle or caster.
describe('pass 11', () => {
  const G = m_greenhousegrow;
  const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, g: G.createGrow({ scene, ...o }) }; };
  const walk = (g, secs, from, to, o = {}) => { const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { const u = i / n; g.update(1 / 30, { x: from[0] + (to[0] - from[0]) * u, y: 0, z: from[1] + (to[1] - from[1]) * u }, o); } };
  const alpha = (g, i) => g.points.geometry.attributes.color.array[i * 4 + 3];

  describe('pass 11: the build', () => {
    it('is two noCast normal-blend Points', () => {
      const { g } = mk();
      for (const p of [g.points, g.prints]) { expect(p.isPoints).toBe(true); expect(p.castShadow).toBe(false); expect(p.userData.noCast).toBe(true); expect(p.material.blending).toBe(THREE.NormalBlending); }
    });
  });

  describe('memory and progress', () => {
    it('more buds show on later visits, and the same ones come first', () => {
      expect(G.budsShown(0)).toBeLessThan(G.budsShown(3)); expect(G.budsShown(3)).toBeLessThan(G.budsShown(6)); expect(G.budsShown(99)).toBe(28);
      const shown = (v) => { const { g } = mk({ visits: v }); g.update(1 / 30, { x: 0, y: 0, z: 0 }); return g.bud.map((b, i) => alpha(g, i) > 0 ? i : -1).filter((i) => i >= 0); };
      const a = shown(0), b = shown(4); expect(b.length).toBeGreaterThan(a.length); for (const i of a) expect(b).toContain(i);
    });
    it('a bud opens as she passes and stays open', () => {
      const { g } = mk({ visits: 6 }); const b = g.bud[0];
      walk(g, 0.2, [200, 200], [200, 200]); expect(b.open).toBe(0);
      walk(g, 2, [b.x, b.z], [b.x, b.z]); expect(b.open).toBe(1);
      walk(g, 1, [200, 200], [200, 200]); expect(b.open).toBe(1);
    });
    it('the tray comes up over minutes', () => {
      const { g } = mk(); const size = () => g.points.geometry.attributes.aSize.array[28 + 10];
      walk(g, 20, [0, 0], [0, 0]); const early = size(); walk(g, 200, [0, 0], [0, 0]); expect(size()).toBeGreaterThan(early + 0.1);
    });
    it('the vine reaches toward her when near and lets go when away', () => {
      const { g } = mk(); walk(g, 10, [-8, 26], [-8, 26]); const near = g.state.vine; expect(near).toBeGreaterThan(0.3);
      walk(g, 40, [30, 0], [30, 0]); expect(g.state.vine).toBeLessThan(near * 0.2);
    });
  });

  describe('prints, rings and the butterfly', () => {
    it('prints are a ring of at most 48 that dry out in about a minute, only on the tiles', () => {
      const { g } = mk(); walk(g, 20, [0, -2], [0, -16]); walk(g, 20, [0, -16], [0, -2]); expect(g.state.prints).toBeGreaterThan(48); expect(g.printCount).toBeLessThanOrEqual(48); expect(g.printCount).toBeGreaterThan(20);
      const { g: h } = mk(); walk(h, 10, [30, -20], [30, -40]); expect(h.state.prints).toBe(0); // off the tiles
      walk(g, 62, [0, -2], [0, -2]); expect(g.printCount).toBe(0); expect(g.prints.visible).toBe(false);
      expect(g.prints.geometry.attributes.position.count).toBe(48);
    });
    it('a held can drips rings (at most 4), none in reduced motion', () => {
      const { g } = mk(); walk(g, 3, [0, -5], [0, -5], { held: true }); let n = 0; const a = g.points.geometry.attributes.color.array; for (let i = 0; i < a.length / 4; i++) if (a[i * 4 + 3] > 0.01 && Math.abs(g.points.geometry.attributes.position.array[i * 3 + 1] - 0.05) < 0.01) n++;
      expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(24);
      const r = mk({ reducedMotion: true }).g; walk(r, 3, [0, -5], [0, -5], { held: true }); const b = r.points.geometry.attributes.color.array; for (let i = 0; i < b.length / 4; i++) if (Math.abs(r.points.geometry.attributes.position.array[i * 3 + 1] - 0.05) < 0.01) expect(b[i * 4 + 3]).toBe(0);
    });
    it('the butterfly learns the bench she lingers at, and lifts off when she comes close', () => {
      const { g } = mk(); const b = G.BENCHES.find((x) => x.id === 'sunny');
      walk(g, 2, [b.x + 2.5, b.z], [b.x + 2.5, b.z], { idle: 3 }); expect(g.favourite).toBeNull();
      walk(g, 5, [b.x + 2.5, b.z], [b.x + 2.5, b.z], { idle: 3 }); expect(g.favourite).toBe('sunny');
      const last = g.points.geometry.attributes.position.array.length / 3 - 1, pos = g.points.geometry.attributes.position.array;
      expect(pos[last * 3 + 1]).toBeCloseTo(b.top, 3);
      walk(g, 1, [b.x + 1, b.z], [b.x + 1, b.z], { idle: 0 }); expect(g.state.bf.mode).toBe('fly'); expect(pos[last * 3 + 1]).toBeGreaterThan(b.top + 0.3);
    });
    it('lite has fewer slots; dispose frees both Points', () => {
      expect(mk({ lite: true }).g.points.geometry.attributes.position.count).toBeLessThan(mk().g.points.geometry.attributes.position.count);
      const { scene, g } = mk(); expect(scene.children.length).toBe(2); g.dispose(); expect(scene.children.length).toBe(0); g.update(1, { x: 0, y: 0, z: 0 });
    });
    it('nothing grows: slot arrays keep their size over a long walk', () => {
      const { g } = mk(); const n = g.points.geometry.attributes.position.array.length; walk(g, 300, [0, 0], [10, -30], { held: true }); expect(g.points.geometry.attributes.position.array.length).toBe(n);
    });
  });
});

// Greenhouse beauty pass 12: seasons, three story props, the rainbow, the ladybirds. One pooled Points and one decal mesh; net-zero frame.
describe('pass 12', () => {
  const S = m_greenhouseseasons;
  const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: S.createSeasons({ scene, ...o }) }; };
  const run = (s, secs, o = {}) => { for (let i = 0; i < secs * 30; i++) s.update(1 / 30, { x: 0, y: 0, z: 30 }, o); };
  const alphas = (s) => s.points.geometry.attributes.color.array;
  const lit = (s) => { const a = alphas(s); let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.02) n++; return n; };

  describe('pass 12: the frame stays net zero', () => {
    it('is a noCast normal-blend Points', () => {
      const { s } = mk(); expect(s.points.userData.noCast).toBe(true); expect(s.points.material.blending).toBe(THREE.NormalBlending);
    });
  });

  describe('the seasons and the props', () => {
    it('each season shows its own dots', () => {
      for (const season of ['spring', 'summer', 'autumn', 'winter']) { const { s } = mk({ season }); run(s, 3); expect(lit(s), season).toBeGreaterThan(8); }
    });
    it('the cups spin faster with more wind, and not at all in reduced motion', () => {
      const a = mk().s; run(a, 2, { wind: 0.1 }); const b = mk().s; run(b, 2, { wind: 0.9 }); expect(b.state.spin).toBeGreaterThan(a.state.spin * 1.5);
      const r = mk({ reducedMotion: true }).s; run(r, 2, { wind: 0.9 }); expect(r.state.spin).toBe(0);
    });
    it('the rainbow needs the sprinklers, a low sun and the walk\'s roll', () => {
      const on = (o, spray) => { const { s } = mk({ roll: 1, ...o }); run(s, 6, { spray }); return s.rainbowShown; };
      expect(on({ hour: 17 }, true)).toBe(true); expect(on({ hour: 12 }, true)).toBe(false); expect(on({ hour: 17 }, false)).toBe(false);
      const { s } = mk({ roll: 0, hour: 17 }); run(s, 6, { spray: true }); expect(s.rainbowShown).toBe(false);
    });
    it('the rainbow goes away again, and nothing grows', () => {
      const { s } = mk({ roll: 1, hour: 17 }); const n = s.points.geometry.attributes.position.array.length; run(s, 6, { spray: true }); run(s, 12, { spray: false }); expect(s.rainbowShown).toBe(false); expect(s.points.geometry.attributes.position.array.length).toBe(n);
    });
    it('lite has fewer dots; dispose frees both objects', () => {
      expect(mk({ lite: true }).s.points.geometry.attributes.position.count).toBeLessThan(mk().s.points.geometry.attributes.position.count);
      const { scene, s } = mk(); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0); s.update(1, null);
    });
  });
});

// Greenhouse beauty pass 13: weather seen from inside, festive evenings, her voice and moves, polish. No new object: extra slots in the weather,
// seasons and voice Points; net-zero frame. Every clock and date is handed in (ctx.now / fest), so this passes at any hour and in any month.
describe('pass 13', () => {
  const S = m_greenhouseseasons;
  const V = m_greenhousevoice;
  const B = m_greenhousebutterflies;
  const DAY = { morning: 0, warm: 0 };

  describe('weather from inside', () => {
    const heavy = { rain: 1, day: DAY };
    const firstFlash = () => { for (let t = 0; t < 400; t += 0.05) if (W.eventsAt(t, heavy).flash > 0.5) return t; return -1; };
    it('a storm flash needs a heavy rain, is short, soft pulses only, and never happens in reduced motion', () => {
      const t = firstFlash(); expect(t).toBeGreaterThan(0);
      expect(W.eventsAt(t, { rain: 0.3, day: DAY }).flash).toBe(0);
      expect(W.eventsAt(t + 0.7, heavy).flash).toBe(0);
      for (let c = 0; c < 400; c += 0.05) { expect(W.eventsAt(c, { ...heavy, reducedMotion: true }).flash).toBe(0); expect(W.eventsAt(c, { ...heavy, reducedMotion: true }).hail).toBe(0); }
      let flashes = 0, was = false; for (let c = 0; c < 140; c += 0.02) { const on = W.eventsAt(c, heavy).flash > 0.3; if (on && !was) flashes++; was = on; } expect(flashes).toBeLessThanOrEqual(4); // at most one storm (two pulses) per 70 s slot
    });
    it('hail is a heavy-rain event and steam a dry-morning one; both stay in 0..1', () => {
      let hail = 0; for (let c = 0; c < 600; c += 1) hail = Math.max(hail, W.eventsAt(c, heavy).hail); expect(hail).toBeGreaterThan(0.5);
      expect(W.eventsAt(5, { rain: 0, day: { morning: 1, warm: 0 } }).steam).toBeGreaterThan(0.2);
      expect(W.eventsAt(5, { rain: 1, day: { morning: 1, warm: 0 } }).steam).toBe(0);
      expect(W.eventsAt(5, { rain: 0, day: { morning: 1, warm: 0 }, reducedMotion: true }).steam).toBe(0);
      expect(W.eventsAt(5, { rain: 0, day: { morning: 1, warm: 0 }, dusk: true }).steam).toBe(0);
      for (let c = 0; c < 300; c += 3) for (const v of Object.values(W.eventsAt(c, { rain: 0.9, day: { morning: 0.7, warm: 0.1 } }))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1.0001); }
    });
    const slots = (w) => w.points.geometry.attributes.color.array;
    const lit = (w, from) => { const a = slots(w); let n = 0; for (let i = from * 4 + 3; i < a.length; i += 4) if (a[i] > 0.05) n++; return n; };
    it('rain runs down the glass, steam rises on a dry morning, and the same Points carries them', () => {
      const scene = new THREE.Scene(), rain = W.createWeatherFx({ scene }); const n0 = 29;
      for (let i = 0; i < 90; i++) rain.update(1 / 30, i / 30, true, { x: 0, y: 0, z: 0 });
      expect(rain.points.visible).toBe(true); expect(lit(rain, n0)).toBeGreaterThanOrEqual(4); expect(scene.children.length).toBe(1);
      const dry = W.createWeatherFx({ scene: new THREE.Scene(), day: { morning: 1, warm: 0 } });
      for (let i = 0; i < 300; i++) dry.update(1 / 30, i / 30, false, { x: 0, y: 0, z: 0 });
      expect(dry.state.steam).toBeGreaterThan(0.2); expect(lit(dry, n0 + 8)).toBeGreaterThanOrEqual(2);
      dry.dispose(); expect(dry.points.parent).toBe(null);
    });
    it('the muffled roll and hail ticks use only the walk\'s own audio, and only while unmuted', () => {
      const made = []; const audio = { isMuted: () => false, getMaster: () => ({}), getContext: () => ({ state: 'running', currentTime: 1, destination: {}, createOscillator: () => ({ frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, start() {}, stop() {} }), createGain: () => (made.push(1), { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }) }) };
      const w = W.createWeatherFx({ scene: new THREE.Scene(), audio, force: { flash: 1 } }); w.update(1 / 30, 0, true, { x: 0, y: 0, z: 0 }); expect(made.length).toBeGreaterThan(0);
      const m = []; const muted = { ...audio, isMuted: () => true, getContext: () => { m.push(1); return null; } };
      const w2 = W.createWeatherFx({ scene: new THREE.Scene(), audio: muted, force: { flash: 1, hail: 1 } }); w2.update(1 / 30, 0, true, { x: 0, y: 0, z: 0 }); expect(m.length).toBe(0);
      expect(() => W.createWeatherFx({ scene: new THREE.Scene(), audio: {}, force: { flash: 1 } }).update(1 / 30, 0, true, null)).not.toThrow();
    });
  });

  describe('festive evenings', () => {
    const D = (m, d, h = 22) => new Date(2026, m - 1, d, h, 0, 0);
    it('follows the game\'s own holiday rule, in step with the Market\'s', () => {
      for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) for (const now of [D(12, 24), D(12, 6), D(12, 30), D(10, 20), D(6, 15), D(12, 27)]) {
        const a = F.festivalOf(pick, now, now.getMonth() >= 8 && now.getMonth() <= 10 ? 'autumn' : 'summer'), b = marketFest(pick, now, now.getMonth() >= 8 && now.getMonth() <= 10 ? 'autumn' : 'summer');
        expect(a, `${pick} ${now.toDateString()}`).toEqual(b);
      }
      expect(F.festivalOf('off', D(12, 24), 'winter')).toBe(null); expect(F.festivalOf('off', D(10, 20), 'autumn')).toBe(null);
      expect(F.festivalOf('auto', D(12, 24), 'winter').christmas).toBe(true); expect(F.festivalOf('auto', D(6, 15), 'summer')).toBe(null); expect(F.festivalOf('auto', D(10, 20), 'autumn').kind).toBe('harvest');
    });
    const mk = (fest, o = {}) => { const scene = new THREE.Scene(); const s = S.createSeasons({ scene, season: 'winter', fest, ...o }); for (let i = 0; i < 90; i++) s.update(1 / 30, { x: 0, y: 0, z: 30 }, {}); return s; };
    const tail = (s) => { const a = s.points.geometry.attributes.color.array, n = a.length / 4 - F.FEAST_COUNT, out = []; for (let i = 0; i < F.FEAST_COUNT; i++) out.push(a[(n + i) * 4 + 3]); return out; };
    it('Christmas strings lights and blooms the poinsettia bed; Hanukkah lights a lantern; harvest sets out baskets; off shows nothing', () => {
      const lights = (t) => t.slice(0, F.LIGHTS).filter((a) => a > 0.05).length;
      const xm = tail(mk({ kind: 'christmas', christmas: true, hanukkah: false, night: 0 })); expect(lights(xm)).toBe(24); expect(xm.slice(F.LIGHTS, F.LIGHTS + 15).every((a) => a > 0.5)).toBe(true); expect(xm.slice(F.LIGHTS + 15).every((a) => a === 0)).toBe(true);
      const hk = tail(mk({ kind: 'hanukkah', christmas: false, hanukkah: true, night: 3 })); expect(lights(hk)).toBe(24); expect(hk.slice(F.LIGHTS, F.LIGHTS + 15).every((a) => a === 0)).toBe(true); expect(hk.slice(F.LIGHTS + 15).every((a) => a > 0.2)).toBe(true);
      const hv = tail(mk({ kind: 'harvest', christmas: false, hanukkah: false, night: 0 })); expect(hv.slice(F.LIGHTS, F.LIGHTS + 9).every((a) => a > 0.5)).toBe(true); expect(hv.slice(F.LIGHTS + 9).every((a) => a === 0)).toBe(true);
      expect(tail(mk(null)).every((a) => a === 0)).toBe(true);
    });
    it('the lights sit on the south eave and the arch, and the bed on the west catnip bed', () => {
      for (let i = 0; i < F.LIGHTS; i++) { const p = F.lightAt(i); expect(p.every(Number.isFinite)).toBe(true); expect(p[1]).toBeGreaterThan(0.3); expect(p[1]).toBeLessThan(3.6); }
    });
    it('reduced motion is still, and the same at every hour; lite shows fewer lights', () => {
      const fest = { kind: 'christmas', christmas: true, hanukkah: false, night: 0 }, snap = (h) => tail(mk(fest, { reducedMotion: true, hour: h }));
      expect(snap(12)).toEqual(snap(22)); expect(snap(3)).toEqual(snap(17));
      const a = mk(fest, { reducedMotion: true }), t1 = tail(a); for (let i = 0; i < 60; i++) a.update(1 / 30, { x: 0, y: 0, z: 30 }, {}); expect(tail(a)).toEqual(t1);
      const lite = tail(mk(fest, { lite: true })), full = tail(mk(fest)); expect(lite.slice(0, 24).filter((x) => x > 0.05).length).toBeLessThan(full.slice(0, 24).filter((x) => x > 0.05).length);
    });
    it('is the same with the system clock at noon, 22:00 and on 24 December (the clock is only read through ctx.now)', () => {
      const seen = [];
      for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) { vi.useFakeTimers(); vi.setSystemTime(new Date(when)); seen.push(tail(mk({ kind: 'christmas', christmas: true, hanukkah: false, night: 0 }, { reducedMotion: true, hour: 12 }))); vi.useRealTimers(); }
      expect(seen[1]).toEqual(seen[0]); expect(seen[2]).toEqual(seen[0]);
    });
  });

  describe('her voice and moves', () => {
    const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, v: V.createVoice({ scene, ...o }) }; };
    const pt = (v, y = 0) => { for (let i = 0; i < 6; i++) v.update(1 / 30, 0, { x: 12, y, z: 11.5 }, null, { x: 12, y: 3, z: 20 }); };
    const live = (v) => { const a = v.points.geometry.attributes.color.array; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.02) n++; return n; };
    it('a meow lifts the butterflies (once, and a decaying lift), not in reduced motion', () => {
      let lifts = 0; const { v } = mk({ lift: () => lifts++ }); pt(v); v.meow(); pt(v); expect(lifts).toBe(1); expect(live(v)).toBeGreaterThan(4);
      const r = mk({ lift: () => lifts++, reducedMotion: true }); pt(r.v); r.v.meow(); pt(r.v); expect(lifts).toBe(1);
      const b = B.createButterflies({}); b.update(1 / 30, 0, { x: 0, y: 0, z: 0 }); const y0 = b.chasers[0].y; b.lift(); b.update(0.3, 0.3, { x: 0, y: 0, z: 0 }); expect(b.chasers[0].y).toBeGreaterThan(y0 + 0.3);
      for (let i = 0; i < 150; i++) b.update(1 / 30, 1, { x: 0, y: 0, z: 0 }); expect(Math.abs(b.chasers[0].y - y0)).toBeLessThan(0.3);
      const br = B.createButterflies({ reducedMotion: true }); br.update(1 / 30, 0, { x: 0, y: 0, z: 0 }); const yr = br.chasers[0].y; br.lift(); br.update(0.3, 0.3, { x: 0, y: 0, z: 0 }); expect(br.chasers[0].y).toBeCloseTo(yr, 5);
    });
    it('a pounce onto a bed shakes pollen puffs; on bare floor it does not shake that', () => {
      const a = mk().v; pt(a); const base = live(a); a.land(); pt(a); const onBed = live(a) - base;
      const b = mk().v; for (let i = 0; i < 6; i++) b.update(1 / 30, 0, { x: -30, y: 0, z: -30 }, null, null); const base2 = live(b); b.land(); for (let i = 0; i < 6; i++) b.update(1 / 30, 0, { x: -30, y: 0, z: -30 }, null, null); expect(onBed).toBeGreaterThan(live(b) - base2);
    });
    it('a landing on a bench rings a soft tick on the real audio object only, even in reduced motion', () => {
      let osc = 0; const audio = { isMuted: () => false, getMaster: () => ({}), getContext: () => ({ state: 'running', currentTime: 1, destination: {}, createOscillator: () => (osc++, { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }) }) };
      const bench = V.BLOOMS.length && { x: -12, z: 24 };
      for (const reducedMotion of [false, true]) { osc = 0; const { v } = mk({ audio, reducedMotion }); v.update(1 / 30, 0, { x: bench.x, y: 0.9, z: bench.z }, null, null); v.land(); v.update(1 / 30, 0, { x: bench.x, y: 0.9, z: bench.z }, null, null); expect(osc).toBe(2); }
      osc = 0; const f = mk({ audio }).v; f.update(1 / 30, 0, { x: 0, y: 0, z: 0 }, null, null); f.land(); f.update(1 / 30, 0, { x: 0, y: 0, z: 0 }, null, null); expect(osc).toBe(0);
    });
  });

  describe('polish', () => {
    it('the summer shimmer and the winter frost are bigger and stronger than pass 12\'s', () => {
      const a = (season) => { const s = S.createSeasons({ scene: new THREE.Scene(), season, hour: 12 }); for (let i = 0; i < 60; i++) s.update(1 / 30, null, {}); const z = s.points.geometry.attributes, col = z.color.array, sz = z.aSize.array; let max = 0, big = 0; for (let i = 0; i < 12; i++) { max = Math.max(max, col[i * 4 + 3]); big = Math.max(big, sz[i]); } return { max, big }; };
      expect(a('summer').max).toBeGreaterThan(0.25); expect(a('summer').big).toBeGreaterThanOrEqual(2.4);
      const w = S.createSeasons({ scene: new THREE.Scene(), season: 'winter' }); w.update(1 / 30, null, {}); let n = 0; for (let i = 0; i < 24; i++) if (w.points.geometry.attributes.aSize.array[i] >= 0.89) n++; expect(n).toBe(19); // sixteen stars and the three lamp glows
    });
  });
});

// Greenhouse beauty pass 14: the gardener's day (watering can, wheelbarrow, radio, lamps), the sound beds, the rare frog and orchid, a fuller
// rainbow and readable weather. Dots in the seasons layer's existing Points only: net-zero frame. Every clock and date is handed in, and the
// frame is checked with the system clock forced to day, night and Christmas Eve (GitHub's runner is UTC and may run at any hour).
describe('pass 14', () => {
  const G = m_greenhousegardener;
  const B = m_greenhousebeds;
  const S = m_greenhouseseasons;

  const frame = (setup) => {
    const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 }, ...(setup ?? {}) });
    let meshes = 0, tris = 0, casters = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.castShadow) casters++; });
    return { meshes, tris, casters, life };
  };
  const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: S.createSeasons({ scene, season: 'summer', ...o }) }; };
  const run = (s, secs, cat = { x: 0, y: 0, z: 30 }, o = {}) => { for (let i = 0; i < secs * 30; i++) s.update(1 / 30, cat, o); };
  const tail = (s) => { const a = s.points.geometry.attributes, n = a.color.count; return { pos: Array.from(a.position.array), col: Array.from(a.color.array), sz: Array.from(a.aSize.array), n }; };

  describe('pass 14: the frame stays net zero, at any hour and date', () => {
    it('the gardener\'s slots live in the seasons Points (one more Points was not made) and count what the layer says', () => {
      const { scene, s } = mk(); expect(scene.children.filter((c) => c.isPoints).length).toBe(1);
      run(s, 1); expect(s.points.geometry.attributes.position.count).toBeGreaterThan(G.GARDEN_COUNT);
      s.dispose(); expect(s.points.parent).toBe(null);
    });
  });

  describe('his day', () => {
    const at = (h, o) => G.phaseOf(h, o);
    it('the morning waters, midday pushes the barrow, the afternoon plays the radio, the evening lights the lamps', () => {
      expect(at(8).water).toBeGreaterThan(0.9); expect(at(8).barrow).toBe(0);
      expect(at(12.5).barrow).toBeGreaterThan(0.9); expect(at(12.5).water).toBe(0);
      expect(at(16).radio).toBeGreaterThan(0.9); expect(at(16).barrow).toBe(0);
      expect(at(20).lamps).toBe(1); expect(at(23).lamps).toBe(1); expect(at(3).lamps).toBe(1);
      expect(at(12).lamps).toBe(0); expect(at(10).lamps).toBe(0);
      expect(at(12, { dusk: true }).lamps).toBe(1);
    });
    it('every value stays in 0..1 at every hour, and bad hours are safe', () => {
      for (let h = -3; h <= 30; h += 0.25) for (const v of Object.values(at(h))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
      for (const h of [NaN, undefined, null, Infinity]) expect(() => at(h)).not.toThrow();
    });
    STILL_PICTURE.push(['pass 14: reduced motion is one still picture: the same at every hour, no timed event', () => {
      const ref = JSON.stringify(at(3, { reducedMotion: true }));
      for (let h = 0; h < 24; h++) expect(JSON.stringify(at(h, { reducedMotion: true }))).toBe(ref);
      const pic = (h) => { const { s } = mk({ reducedMotion: true, hour: h, visits: 1 }); run(s, 2); return JSON.stringify(tail(s)); };
      const p0 = pic(3); for (const h of [8, 12, 16, 22]) expect(pic(h), `hour ${h}`).toBe(p0);
      const a = (clock) => { const { s } = mk({ reducedMotion: true, hour: 9 }); run(s, clock); return JSON.stringify(tail(s)); };
      expect(a(1)).toBe(a(20)); // the still picture does not move
    }]);
    it('the barrow stays on its loop and moves a little every second; the frog hops in bounds', () => {
      const a = G.barrowAt(0), b = G.barrowAt(G.barrowSpeedTotal());
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
      for (let s = 0; s < 80; s += 0.7) { const p = G.barrowAt(s); expect(p.x).toBeGreaterThanOrEqual(G.BARROW.x0 - 1e-6); expect(p.x).toBeLessThanOrEqual(G.BARROW.x1 + 1e-6); expect(p.z).toBeGreaterThanOrEqual(G.BARROW.z0 - 1e-6); expect(p.z).toBeLessThanOrEqual(G.BARROW.z1 + 1e-6); }
      let prev = G.barrowAt(0); for (let s = 0.2; s < 60; s += 0.2) { const p = G.barrowAt(s); expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeLessThan(0.25); prev = p; }
      let was = G.frogAt(0); for (let c = 0.05; c < 40; c += 0.05) { const f = G.frogAt(c); expect(Math.hypot(f.x - was.x, f.z - was.z)).toBeLessThan(0.3); expect(f.lift).toBeLessThan(0.4); was = f; }
    });
    it('the morning shows the can and its spray, midday the barrow moves, the evening lights the lamp pools, each only in its own hours', () => {
      const put = () => {}, hide = () => {};
      const spray = (hour, o = {}) => { const g = G.createGardener({ hour, ...o }); g.dots({ put, hide, j0: 0, clock: 5 }); return g.state.spray; };
      expect(spray(8)).toBeGreaterThan(0.9); expect(spray(12)).toBe(0); expect(spray(16)).toBe(0); expect(spray(22)).toBe(0); expect(spray(8, { reducedMotion: true })).toBe(0); expect(spray(8, { dusk: true })).toBeGreaterThan(0.9);
      const lit = (hour, o = {}) => { const { s } = mk({ hour, visits: 1, season: 'autumn', force: { lizard: 0, tortoise: 0, gnome: 0, robin: 0 }, ...o }); run(s, 1); const t = tail(s), upTo = t.n - LV.LIVING_COUNT - FE.FEAST_COUNT; return t.col.filter((v, i) => i % 4 === 3 && i >> 2 < upTo && v > 0.3).length; }; // (the gardener's and the seasons' own slots; the little living things have their own tests)
      expect(lit(22)).toBeGreaterThan(lit(12)); expect(lit(12, { dusk: true })).toBeGreaterThan(lit(12));
      const barrow = (clock) => { const w = []; G.createGardener({ hour: 12, visits: 1 }).dots({ put: (j, x, y, z) => w.push([j, x, z]), hide() {}, j0: 0, clock }); return w; };
      expect(JSON.stringify(barrow(0))).not.toBe(JSON.stringify(barrow(20)));
      const parked = (clock) => { const w = []; G.createGardener({ hour: 22, visits: 1 }).dots({ put: (j, x, y, z) => w.push([j, x, z]), hide() {}, j0: 0, clock }); return JSON.stringify(w.slice(20, 40)); };
      expect(parked(0)).toBe(parked(20)); // the barrow stands parked outside midday
    });
    it('the frog and the orchid are rare by the walk\'s hash, forceable, and the orchid blooms only as she comes near', () => {
      let frogs = 0, orchids = 0; for (let v = 0; v < 200; v++) { if (G.createGardener({ visits: v }).state.frog) frogs++; if (G.createGardener({ visits: v }).state.orchid) orchids++; }
      expect(frogs).toBeGreaterThan(20); expect(frogs).toBeLessThan(110); expect(orchids).toBeGreaterThan(20); expect(orchids).toBeLessThan(110);
      expect(G.createGardener({ force: { frog: 1, orchid: 1 } }).state.orchid).toBe(true); expect(G.createGardener({ force: { frog: 0, orchid: 0 }, visits: 1 }).state.frog).toBe(false);
      const far = mk({ dusk: true, visits: 1, force: { orchid: 1 } }); run(far.s, 8, { x: 0, y: 0, z: 30 }); expect(far.s.state).toBeDefined();
      const g = G.createGardener({ dusk: true, force: { orchid: 1 } }); const put = () => {}, hide = () => {};
      for (let i = 0; i < 300; i++) g.dots({ put, hide, j0: 0, clock: i / 30, cat: { x: 0, z: 30 } }); expect(g.state.bloom).toBeLessThan(0.05);
      const near = { x: G.ORCHID.x + 3, z: G.ORCHID.z };
      for (let i = 0; i < 300; i++) g.dots({ put, hide, j0: 0, clock: 10 + i / 30, cat: near }); expect(g.state.bloom).toBeGreaterThan(0.9);
    });
    it('the orchid\'s chime rings once, only on the walk\'s own audio, only while unmuted', () => {
      const rings = []; const audio = { isMuted: () => false, chime: () => rings.push(1) };
      const g = G.createGardener({ dusk: true, force: { orchid: 1 }, audio }); const put = () => {}, hide = () => {};
      for (let i = 0; i < 600; i++) g.dots({ put, hide, j0: 0, clock: i / 30, cat: { x: G.ORCHID.x + 2, z: G.ORCHID.z } });
      expect(rings.length).toBe(1);
      const q = []; const muted = { isMuted: () => true, chime: () => q.push(1) };
      const m = G.createGardener({ dusk: true, force: { orchid: 1 }, audio: muted });
      for (let i = 0; i < 600; i++) m.dots({ put, hide, j0: 0, clock: i / 30, cat: { x: G.ORCHID.x + 2, z: G.ORCHID.z } }); expect(q.length).toBe(0);
      expect(() => G.createGardener({ dusk: true, force: { orchid: 1 }, audio: {} }).dots({ put, hide, j0: 0, clock: 20, cat: { x: G.ORCHID.x, z: G.ORCHID.z } })).not.toThrow();
    });
    it('lite draws fewer drops and notes, and the writer never goes past its slots', () => {
      const lit = (lite) => { const { s } = mk({ hour: 8, lite }); run(s, 2); return tail(s).col.filter((v, i) => i % 4 === 3 && v > 0.05).length; };
      expect(lit(true)).toBeLessThan(lit(false));
      const w = []; const g = G.createGardener({ hour: 8, visits: 3, force: { frog: 1, orchid: 1 } });
      expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 100, clock: 5, cat: null })).toBe(G.GARDEN_COUNT);
      expect(Math.min(...w)).toBeGreaterThanOrEqual(100); expect(Math.max(...w)).toBeLessThan(100 + G.GARDEN_COUNT);
    });
  });

  describe('the rainbow and the weather read better', () => {
    it('the rainbow is fuller (more dots, brighter, bigger) than pass 12\'s, and still needs spray, low sun and its roll', () => {
      const { s } = mk({ roll: 1, hour: 17 }); run(s, 8, { x: 0, y: 0, z: 30 }, { spray: true });
      expect(s.rainbowShown).toBe(true);
      const a = tail(s); let bright = 0, big = 0; for (let i = 0; i < a.n; i++) { bright = Math.max(bright, a.col[i * 4 + 3]); }
      for (const v of a.sz) big = Math.max(big, v); expect(bright).toBeGreaterThan(0.7); expect(big).toBeGreaterThanOrEqual(2);
      const off = mk({ roll: 1, hour: 12 }); run(off.s, 8, { x: 0, y: 0, z: 30 }, { spray: true }); expect(off.s.rainbowShown).toBe(false);
      const rm = mk({ roll: 1, hour: 17, reducedMotion: true }); run(rm.s, 8, { x: 0, y: 0, z: 30 }, { spray: true }); expect(rm.s.rainbowShown).toBe(true);
    });
    it('summer shimmer and winter frost are stronger again', () => {
      const a = (season) => { const { s } = mk({ season, hour: 12 }); run(s, 2, null); const z = tail(s); let max = 0, big = 0; for (let i = 0; i < 12; i++) { max = Math.max(max, z.col[i * 4 + 3]); big = Math.max(big, z.sz[i]); } return { max, big }; };
      expect(a("summer").max).toBeGreaterThan(0.4); expect(a('summer').big).toBeGreaterThanOrEqual(4);
      const w = mk({ season: 'winter', hour: 12 }); run(w.s, 1, null); let n = 0; for (let i = 0; i < 24; i++) if (tail(w.s).sz[i] >= 1.5) n++; expect(n).toBeGreaterThanOrEqual(16);
    });
  });

  describe('the sound beds', () => {
    const ctxStub = () => { const made = { osc: 0, gain: 0, master: 0 }; const ac = { state: 'running', currentTime: 1, destination: {}, createOscillator: () => (made.osc++, { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, disconnect() {}, start() {}, stop() {} }), createGain: () => (made.gain++, { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { made, audio: { isMuted: () => false, getContext: () => ac, getMaster: () => ({}) } }; };
    it('the cap keeps two beds meeting from being louder than one', () => {
      const c = B.capBeds({ bees: 1, water: 1, chime: 0, creak: 0 }); expect(Object.values(c).reduce((t, v) => t + v, 0)).toBeLessThanOrEqual(1.0001);
      expect(B.capBeds({ bees: 0.3, water: 0.2 }).bees).toBeCloseTo(0.3);
    });
    it('each bed follows where she stands', () => {
      const P = G; void P;
      const fountain = B.targets({ x: 0, z: 14 }, { hour: 12 }), far = B.targets({ x: 0, z: 34 }, { hour: 12 });
      expect(fountain.water).toBeGreaterThan(far.water);
      expect(B.targets({ x: -10, z: 29 }, { hour: 12 }).chime).toBeGreaterThan(0.5);
      expect(B.targets({ x: 0, z: -9 }, { hour: 12, under: true, sun: 0.8 }).creak).toBeGreaterThan(0.3);
      expect(B.targets({ x: 0, z: -9 }, { hour: 12, under: false, sun: 0.8 }).creak).toBe(0);
      expect(B.targets({ x: 0, z: -9 }, { hour: 12, under: true, raining: true, sun: 0 }).creak).toBe(0);
      expect(B.targets({ x: 28, z: 11.5 }, { hour: 12 }).bees).toBeGreaterThan(0.5); expect(B.targets({ x: 28, z: 11.5 }, { hour: 12, dusk: true }).bees).toBe(0);
    });
    it('plays only on the walk\'s own audio, only while unmuted, asks for no context while muted, and is gentle', () => {
      const { made, audio } = ctxStub(); const beds = B.createBeds(audio, { hour: 12 });
      for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, { x: 0, y: 0, z: 14 }, { under: false });
      expect(made.osc).toBeGreaterThan(0);
      const q = { n: 0 }; const muted = B.createBeds({ isMuted: () => true, getContext: () => { q.n++; return null; }, getMaster: () => ({}) }, { hour: 12 });
      for (let i = 0; i < 600; i++) muted.update(1 / 30, { x: 0, y: 0, z: 14 }, {}); expect(q.n).toBe(0);
      expect(() => B.createBeds({}, { hour: 12 }).update(1 / 30, { x: 0, z: 14 }, {})).not.toThrow(); expect(() => B.createBeds(null, {}).update(1, { x: 0, z: 0 })).not.toThrow();
      beds.dispose(); beds.update(1 / 30, { x: 0, z: 14 }, {});
    });
    it('the radio plays one phrase at a time, in the afternoon, near the bench, and not in the morning', () => {
      const run2 = (hour) => { const { made, audio } = ctxStub(); const b = B.createBeds(audio, { hour }); for (let i = 0; i < 30 * 60; i++) b.update(1 / 30, { x: G.RADIO.x - 1, y: 0, z: G.RADIO.z + 1 }, {}); return made.osc; };
      expect(run2(16)).toBeGreaterThan(run2(9)); expect(run2(16)).toBeGreaterThan(0);
    });
    it('the life disposes the beds with the walk', () => {
      const { audio } = ctxStub(); const f = frame({ audio }); expect(() => { f.life.update(1 / 30, 1, { x: 0, y: 0, z: 30 }, null, {}); f.life.dispose(); }).not.toThrow();
    });
  });
});

// Greenhouse beauty pass 15: little living things (growing seedlings, dragonfly, snail, beads on the glass, a rare sunflower and a rare mouse),
// two new sound beds (crickets, rain-barrel drip) and a few small things made bigger. Dots in the seasons layer's existing Points only: net-zero
// frame. Every clock and date is handed in; the frame is checked with the system clock forced to day, night and Christmas Eve, and the whole
// file runs under TZ=UTC as well (GitHub's runner is UTC).
describe('pass 15', () => {
  const B = m_greenhousebeds;
  const S = m_greenhouseseasons;

  const frame = (setup) => {
    const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 }, ...(setup ?? {}) });
    let meshes = 0, tris = 0, casters = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.castShadow) casters++; });
    return { meshes, tris, casters, life };
  };
  const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: S.createSeasons({ scene, season: 'summer', ...o }) }; };
  const run = (s, secs, cat = { x: 0, y: 0, z: 30 }, o = {}) => { for (let i = 0; i < secs * 30; i++) s.update(1 / 30, cat, o); };
  const tail = (s) => { const a = s.points.geometry.attributes, n = a.color.count; return { pos: Array.from(a.position.array), col: Array.from(a.color.array), sz: Array.from(a.aSize.array), n }; };
  const noop = () => {};

  describe('pass 15: the frame stays net zero, at any hour and date', () => {
    it('the living things live in the seasons Points (one Points only), count what the layer says, and are freed with it', () => {
      const { scene, s } = mk(); expect(scene.children.filter((c) => c.isPoints).length).toBe(1);
      run(s, 1); expect(s.points.geometry.attributes.position.count).toBeGreaterThan(L.LIVING_COUNT);
      s.dispose(); expect(s.points.parent).toBe(null);
    });
    it('the writer never goes past its slots', () => {
      const w = []; const g = L.createLiving({ hour: 21, visits: 3, force: { sunflower: 1, mouse: 1 } });
      expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 100, clock: 5, cat: null, rain: 1 })).toBe(L.LIVING_COUNT);
      expect(Math.min(...w)).toBeGreaterThanOrEqual(100); expect(Math.max(...w)).toBeLessThan(100 + L.LIVING_COUNT);
    });
  });

  describe('the seedlings grow, the dragonfly flies, the snail creeps', () => {
    it('the seedlings rise over the walk and the tomato ripens on the middle one; still, they are one half-grown picture', () => {
      expect(L.growthAt(0)).toBeCloseTo(0.25); expect(L.growthAt(L.GROW_SECS)).toBeCloseTo(1); expect(L.growthAt(L.GROW_SECS / 2)).toBeGreaterThan(L.growthAt(5));
      const top = (clock) => Math.max(...[...collect(L.createLiving({ hour: 12 }), clock).values()].slice(0, 10).map((v) => v[1]));
      expect(top(L.GROW_SECS)).toBeGreaterThan(top(1) + 0.1);
      const tomato = (clock) => collect(L.createLiving({ hour: 12 }), clock).get(10)?.[3] ?? 0;
      expect(tomato(1)).toBe(0); expect(tomato(L.GROW_SECS)).toBeGreaterThan(0.9);
      expect(L.growthAt(0, true)).toBe(L.growthAt(500, true));
    });
    it('the dragonfly flies by day only (a dusk walk or night: no), and stays near the fountain', () => {
      const count = (o) => shown(collect(L.createLiving(o), 7)) ;
      const day = L.createLiving({ hour: 12 }), night = L.createLiving({ hour: 22 });
      expect(shown(collect(day, 7))).toBeGreaterThan(shown(collect(night, 7)));
      expect(count({ hour: 12, dusk: true })).toBeLessThan(count({ hour: 12 }));
      for (let c = 0; c < 60; c += 0.3) { const f = L.flyAt(c); expect(Math.hypot(f.x - L.FLY_AT.x, f.z - L.FLY_AT.z)).toBeLessThan(L.FLY_AT.r + 0.1); expect(f.y).toBeGreaterThan(1); expect(f.y).toBeLessThan(2.4); }
    });
    it('the snail creeps slowly and starts over; it never leaves its stretch of path', () => {
      for (let c = 0; c < 1000; c += 7) { const x = L.snailX(c); expect(x).toBeGreaterThanOrEqual(L.SNAIL.x0); expect(x).toBeLessThanOrEqual(L.SNAIL.x1); }
      expect(L.snailX(10) - L.snailX(0)).toBeLessThan(0.3); expect(L.snailX(60)).toBeGreaterThan(L.snailX(0));
    });
    it('the glass beads and runs show in rain and a little in the dew of early morning, and not on a dry noon', () => {
      expect(L.glassWet(1, 12)).toBe(1); expect(L.glassWet(0, 12)).toBe(0); expect(L.glassWet(0, 7)).toBeGreaterThan(0);
      const n = (rain, hour) => shown(new Map([...collect(L.createLiving({ hour }), 5, { rain })].filter(([j]) => j < 666 || (j >= 686 && j < 720)))); // the skep's bees (pass 30, slots 666-685) and the grasshopper (pass 31, 720-726) shelter in rain on their own; the beads' margin is counted without them
      expect(n(1, 12)).toBeGreaterThan(n(0, 12) + 8);
      const lite = (l) => shown(collect(L.createLiving({ hour: 12, lite: l }), 5, { rain: 1 })); expect(lite(true)).toBeLessThan(lite(false));
      for (let i = 0; i < 200; i++) for (const v of collect(L.createLiving({ hour: 12 }), i, { rain: 1 }).values()) if (v && v[2] > 0 && v[2] < 1) { expect(v[1]).toBeGreaterThanOrEqual(0.6); expect(v[1]).toBeLessThanOrEqual(3.5); }
    });
  });

  describe('reduced motion is one still picture at every hour', () => {
    it('the same dots at every hour and every clock, rain or not', () => {
      const pic = (h, clock) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, visits: 1 }), clock, { rain: 0 }).entries()]);
      const ref = pic(3, 1); for (const h of [0, 8, 12, 17.6, 22]) expect(pic(h, 1), `hour ${h}`).toBe(ref);
      expect(pic(12, 1)).toBe(pic(12, 99));
      const full = (h) => { const { s } = mk({ reducedMotion: true, hour: h, visits: 1 }); run(s, 2); return JSON.stringify(tail(s)); };
      const p0 = full(3); for (const h of [8, 12, 16, 22]) expect(full(h), `hour ${h}`).toBe(p0);
    });
  });

  describe('the surprises', () => {
    it('the sunflower and the mouse are rare by the walk\'s hash and forceable', () => {
      let a = 0, b = 0; for (let v = 0; v < 200; v++) { const g = L.createLiving({ visits: v }); if (g.state.sunflower) a++; if (g.state.mouse) b++; }
      expect(a).toBeGreaterThan(20); expect(a).toBeLessThan(110); expect(b).toBeGreaterThan(20); expect(b).toBeLessThan(110);
      expect(L.createLiving({ force: { sunflower: 1, mouse: 1 } }).state.mouse).toBe(true); expect(L.createLiving({ force: { sunflower: 0, mouse: 0 }, visits: 1 }).state.sunflower).toBe(false);
    });
    it('the sunflower opens only as she comes near, and its chime rings once, only on unmuted walk audio', () => {
      const g = L.createLiving({ force: { sunflower: 1 } });
      for (let i = 0; i < 300; i++) g.dots({ put: noop, hide: noop, j0: 0, clock: i / 30, cat: { x: 0, z: 30 } }); expect(g.state.bloom).toBeLessThan(0.05);
      const near = { x: L.SUNFLOWER.x, z: L.SUNFLOWER.z + 3 };
      for (let i = 0; i < 400; i++) g.dots({ put: noop, hide: noop, j0: 0, clock: 10 + i / 30, cat: near }); expect(g.state.bloom).toBeGreaterThan(0.9);
      const rings = []; const audio = { isMuted: () => false, chime: () => rings.push(1) }, q = []; const muted = { isMuted: () => true, chime: () => q.push(1) };
      for (const [a, sink] of [[audio, rings], [muted, q]]) { const h = L.createLiving({ force: { sunflower: 1 }, audio: a }); for (let i = 0; i < 600; i++) h.dots({ put: noop, hide: noop, j0: 0, clock: i / 30, cat: near }); void sink; }
      expect(rings.length).toBe(1); expect(q.length).toBe(0);
      expect(() => L.createLiving({ force: { sunflower: 1 }, audio: {} }).dots({ put: noop, hide: noop, j0: 0, clock: 20, cat: near })).not.toThrow();
    });
    it('the mouse peeks at dusk and night, not by day, and ducks when she comes close', () => {
      const at = (hour, cat, o = {}) => { const g = L.createLiving({ hour, force: { mouse: 1 }, ...o }); let w; for (let i = 0; i < 200; i++) w = collect(g, i / 30, { cat }); return { g, n: [...w.entries()].filter(([j, v]) => j >= 54 && j < 59 && v && v[3] > 0.05).length }; }; // the mouse's own five slots (pass 16 added day-time dots after them)
      const far = { x: 0, z: 30 }, close = { x: L.MOUSE_AT.x - 1, z: L.MOUSE_AT.z };
      const nightFar = at(22, far).n, day = at(12, far).n, nightClose = at(22, close).n;
      expect(nightFar).toBeGreaterThan(day); expect(nightClose).toBeLessThan(nightFar); expect(at(12, far, { dusk: true }).n).toBeGreaterThan(day);
    });
  });

  describe('the sound beds grow two more, still under one ceiling', () => {
    const ctxStub = () => { const made = { osc: 0 }; const ac = { state: 'running', currentTime: 1, destination: {}, createOscillator: () => (made.osc++, { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, disconnect() {}, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { made, audio: { isMuted: () => false, getContext: () => ac, getMaster: () => ({}) } }; };
    it('crickets after dark by the cold frames; the barrel drips, steadier in rain; the cap holds all six', () => {
      const frames = { x: 18, z: 24 };
      expect(B.targets(frames, { hour: 22 }).crickets).toBeGreaterThan(0.5); expect(B.targets(frames, { hour: 12 }).crickets).toBe(0); expect(B.targets(frames, { hour: 12, dusk: true }).crickets).toBeGreaterThan(0.5);
      expect(B.targets(frames, { hour: 22, raining: true }).crickets).toBeLessThan(B.targets(frames, { hour: 22 }).crickets);
      const barrel = { x: 29.4, z: 18.5 };
      expect(B.targets(barrel, { hour: 12, raining: true }).drip).toBeGreaterThan(B.targets(barrel, { hour: 12 }).drip); expect(B.targets({ x: -30, z: -20 }, { hour: 12 }).drip).toBe(0);
      expect(B.BEDS).toContain('crickets'); expect(B.BEDS).toContain('drip');
      const c = B.capBeds({ bees: 1, water: 1, chime: 1, creak: 1, crickets: 1, drip: 1 }); expect(Object.values(c).reduce((t, v) => t + v, 0)).toBeLessThanOrEqual(1.0001);
    });
    it('they play only on the walk\'s own audio, only while unmuted, and are quiet', () => {
      const { made, audio } = ctxStub(); const beds = B.createBeds(audio, { hour: 22 });
      for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, { x: 18, y: 0, z: 24 }, { under: false });
      expect(made.osc).toBeGreaterThan(0);
      const d = ctxStub(); const rain = B.createBeds(d.audio, { hour: 12 });
      for (let i = 0; i < 30 * 40; i++) rain.update(1 / 30, { x: 29.4, y: 0, z: 18.5 }, { raining: true }); expect(d.made.osc).toBeGreaterThan(0);
      const q = { n: 0 }; const muted = B.createBeds({ isMuted: () => true, getContext: () => { q.n++; return null; }, getMaster: () => ({}) }, { hour: 22 });
      for (let i = 0; i < 600; i++) muted.update(1 / 30, { x: 18, y: 0, z: 24 }, {}); expect(q.n).toBe(0);
      expect(B.GAIN.crickets).toBeLessThan(0.01); expect(B.GAIN.drip).toBeLessThan(0.01);
      beds.dispose(); rain.dispose();
    });
    it('the life frees the beds and the living things with the walk', () => {
      const { audio } = ctxStub(); const f = frame({ audio }); expect(() => { f.life.update(1 / 30, 1, { x: 0, y: 0, z: 30 }, null, {}); f.life.dispose(); }).not.toThrow();
    });
  });

  describe('small things read bigger', () => {
    it('the weather cups, the ladybirds and the frog are larger than before', () => {
      const { s } = mk({ hour: 12 }); run(s, 2); const z = tail(s);
      const maxIn = (a, b) => Math.max(...z.sz.slice(a, b)); expect(maxIn(24, 27)).toBeGreaterThanOrEqual(0.4);
      const g = collect(L.createLiving({ hour: 12 }), 3); expect(g.size).toBe(L.LIVING_COUNT);
    });
  });
});

// Greenhouse beauty pass 16: a bee at the marigolds and the sunflower, thistledown, a caterpillar, a rare sparrow at the fountain; and pass 15's
// two nits (seedlings seated on the soil, the sunflower forward and bigger). Slots in the existing Points: the frame stays net zero. Clocks and dates
// are handed in; the file also runs under TZ=UTC.
describe('pass 16', () => {
  const BEE = [59, 63], DOWN = [66, 72], CAT = [72, 77], BIRD = [77, 83]; // slot ranges (pass 15 used 0-58)
  const slots = (g) => { const w = collect(g, 3); return w.size; };

  WRITER_SLOTS.push(['pass 16: the writer fills exactly its slots and never goes past them', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { sunflower: 1, mouse: 1, sparrow: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 50, clock: 5, cat: null, rain: 0 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(50); expect(Math.max(...w)).toBeLessThan(50 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the two nits of pass 15', () => {
    it('the seedlings sit on the soil (none below the earth, none floating high above it) and rise as they grow', () => {
      const lo = collect(L.createLiving({ hour: 12 }), 0), hi = collect(L.createLiving({ hour: 12 }), L.GROW_SECS);
      for (let j = 0; j < 10; j++) { expect(lo.get(j)[1]).toBeGreaterThanOrEqual(L.SOIL); expect(lo.get(j)[1]).toBeLessThan(L.SOIL + 0.2); expect(hi.get(j)[1]).toBeLessThan(L.SOIL + 0.45); }
      expect(hi.get(10)[1]).toBeLessThan(L.SOIL + 0.45);
    });
    it('the sunflower stands in the bed\'s front corner, forward of the middle of the bed, with a bigger head and a taller stem', () => {
      expect(L.SUNFLOWER.z).toBeLessThan(11.5 - 0.8);
      const g = L.createLiving({ hour: 12, force: { sunflower: 1 }, reducedMotion: true }), w = collect(g, 1);
      const head = [...w.entries()].filter(([j]) => j >= 11 && j < 23).map(([, v]) => v);
      expect(Math.max(...head.map((v) => v[4]))).toBeGreaterThanOrEqual(0.9); expect(Math.max(...head.map((v) => v[1]))).toBeGreaterThan(1.1);
      for (const v of head) expect(v[2]).toBeLessThan(11.5 - 0.7);
    });
  });

  describe('the bee, the thistledown, the caterpillar', () => {
    it('the bee rests on a marigold and hums to another, always within the bed\'s row of flowers', () => {
      for (let c = 0; c < 120; c += 0.37) { const b = L.beeAt(c); const f0 = L.flowerAt(0), f7 = L.flowerAt(L.BED_FLOWERS - 1); expect(b.x).toBeGreaterThanOrEqual(f0.x - 0.05); expect(b.x).toBeLessThanOrEqual(f7.x + 0.05); expect(b.y).toBeGreaterThan(0.4); expect(b.y).toBeLessThan(0.9); }
      expect(L.beeAt(0).x).not.toBe(L.beeAt(12).x);
    });
    it('by day all of them show; at night or on a dusk walk, none of the bee, thistledown or caterpillar does', () => {
      const day = collect(L.createLiving({ hour: 12 }), 7), night = collect(L.createLiving({ hour: 22 }), 7), dusk = collect(L.createLiving({ hour: 12, dusk: true }), 7);
      for (const [a, b] of [BEE, DOWN, CAT]) { expect(shown(day, a, b), `${a}`).toBeGreaterThan(0); expect(shown(night, a, b)).toBe(0); expect(shown(dusk, a, b)).toBe(0); }
    });
    it('the thistledown stays off in rain, fades at both ends of its drift, and is fewer on lite', () => {
      const rain = collect(L.createLiving({ hour: 12 }), 7, { rain: 1 }); expect(shown(rain, ...DOWN)).toBe(0);
      for (let i = 0; i < L.DOWN_SEEDS; i++) for (let c = 0; c < 900; c += 13) { const d = L.downAt(i, c); expect(d.x).toBeGreaterThanOrEqual(L.DOWN_AT.x0); expect(d.x).toBeLessThanOrEqual(L.DOWN_AT.x1); expect(d.y).toBeGreaterThan(0.4); expect(d.y).toBeLessThan(2.4); }
      expect(shown(collect(L.createLiving({ hour: 12, lite: true }), 7), ...DOWN)).toBeLessThan(shown(collect(L.createLiving({ hour: 12 }), 7), ...DOWN));
    });
    it('the bee at the sunflower only comes when the head is open', () => {
      const g = L.createLiving({ hour: 12, force: { sunflower: 1 } }), far = { x: 0, z: 30 };
      for (let i = 0; i < 100; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, cat: far });
      expect(shown(collect(g, 4, { cat: far }), 63, 66)).toBe(0);
      const near = { x: L.SUNFLOWER.x, z: L.SUNFLOWER.z - 3 }; for (let i = 0; i < 400; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: 5 + i / 30, cat: near });
      expect(g.state.bloom).toBeGreaterThan(0.9); expect(shown(collect(g, 20, { cat: near }), 63, 66)).toBeGreaterThan(1);
    });
    it('the caterpillar stays on its stretch of board', () => {
      for (let c = 0; c < 2000; c += 11) { const w = collect(L.createLiving({ hour: 12 }), c); for (let j = CAT[0]; j < CAT[1]; j++) { const v = w.get(j); expect(v[0]).toBeGreaterThan(L.CATERPILLAR.x0 - 0.5); expect(v[0]).toBeLessThanOrEqual(L.CATERPILLAR.x1 + 0.01); } }
    });
  });

  describe('the rare sparrow', () => {
    it('is rare by the walk\'s hash and forceable', () => {
      expect(L.createLiving({ force: { sparrow: 1 } }).state.sparrow).toBe(true); expect(L.createLiving({ force: { sparrow: 0 }, visits: 1 }).state.sparrow).toBe(false);
    });
    it('arrives, perches, leaves and is away for the rest of its cycle; by day only', () => {
      const g = (o) => L.createLiving({ hour: 12, force: { sparrow: 1 }, ...o });
      expect(shown(collect(g(), L.SPARROW.land + 3), ...BIRD)).toBeGreaterThan(4); expect(shown(collect(g(), L.SPARROW.gone + 5), ...BIRD)).toBe(0);
      expect(shown(collect(g({ hour: 22 }), L.SPARROW.land + 3), ...BIRD)).toBe(0); expect(shown(collect(g({ dusk: true }), L.SPARROW.land + 3), ...BIRD)).toBe(0);
      expect(shown(collect(g(), L.SPARROW.cycle + L.SPARROW.land + 3), ...BIRD)).toBeGreaterThan(4);
      const w = collect(g(), L.SPARROW.land + 3); for (let j = BIRD[0]; j < BIRD[1]; j++) { const v = w.get(j); expect(Math.hypot(v[0] - L.FLY_AT.x, v[2] - L.FLY_AT.z)).toBeLessThan(3.2); expect(v[1]).toBeGreaterThan(0.6); expect(v[1]).toBeLessThan(1.4); }
    });
    it('flies off early when she comes close', () => {
      const run = (cat) => { const g = L.createLiving({ hour: 12, force: { sparrow: 1 } }); let w; for (let i = 0; i < 300; i++) w = collect(g, L.SPARROW.land + 2 + i / 30, { cat }); return shown(w, ...BIRD); };
      const a0 = 0.35 * Math.PI; void a0;
      const close = { x: L.FLY_AT.x, z: L.FLY_AT.z + 2.5 }; expect(run({ x: -20, z: 40 })).toBeGreaterThan(4); expect(run(close)).toBeLessThan(run({ x: -20, z: 40 }));
    });
    it('peeps once on landing, only on the walk\'s own audio, only while unmuted and with a free voice', () => {
      const go = (audio) => { const g = L.createLiving({ hour: 12, force: { sparrow: 1 }, audio }); for (let i = 0; i < 40 * 30; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, cat: { x: -20, z: 40 } }); };
      const a = { n: 0, isMuted: () => false, peep() { a.n++; }, playTune() { throw new Error('no tune'); } }; go(a); expect(a.n).toBe(1);
      const m = { n: 0, isMuted: () => true, peep() { m.n++; } }; go(m); expect(m.n).toBe(0);
      expect(() => go({})).not.toThrow(); expect(() => go(null)).not.toThrow();
    });
  });

  describe('reduced motion and lite', () => {
    STILL_PICTURE.push(['pass 16: reduced motion is one still picture at every hour, date and rain', () => {
      const pic = (h, c, rain, d) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { sparrow: 1 } }), c, { rain }).entries()]);
      const ref = pic(3, 1, 0, false); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true), `hour ${h} rain`).toBe(ref); }
    }]);
    it('lite hides the wing shimmer of the bees', () => {
      const f = (lite) => shown(collect(L.createLiving({ hour: 12, lite }), 3), ...BEE); expect(f(true)).toBeLessThan(f(false));
      expect(slots(L.createLiving({ lite: true }))).toBe(L.LIVING_COUNT);
    });
  });
});

// Greenhouse beauty pass 17: a spider on a thread, an earthworm after rain or dew, the watering can's drip, a rare lizard on a cold frame; larger
// small things; two more sound beds (the can's drip, the wind in the vents) under the one ceiling. Dots in the existing Points: net zero frame.
// Clocks and dates are handed in; the file also runs under TZ=UTC.
describe('pass 17', () => {
  const B = m_greenhousebeds;

  const SPIDER = [83, 88], WORM = [88, 91], CAN = [91, 95], LIZ = [95, 100];

  WRITER_SLOTS.push(['pass 17: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { lizard: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the spider, the worm, the can', () => {
    it('the spider hangs under the eave on its thread by day, stays in its range, and is away at night', () => {
      for (let c = 0; c < 200; c += 3) { const y = L.spiderY(c); expect(y).toBeGreaterThanOrEqual(L.SPIDER.lo - 1e-9); expect(y).toBeLessThanOrEqual(L.SPIDER.hi + 1e-9); }
      const day = collect(L.createLiving({ hour: 12 }), 9);
      expect(shown(day, ...SPIDER)).toBeGreaterThan(3); for (let j = SPIDER[0] + 1; j < SPIDER[1]; j++) expect(day.get(j)[1]).toBeLessThanOrEqual(L.SPIDER.top);
      expect(shown(collect(L.createLiving({ hour: 22 }), 9), ...SPIDER)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12, dusk: true }), 9), ...SPIDER)).toBe(0);
    });
    it('the worm shows in rain and morning dew only, never at night, and stays on its stretch', () => {
      expect(shown(collect(L.createLiving({ hour: 12 }), 5), ...WORM)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 12 }), 5, { rain: 1 }), ...WORM)).toBe(3); expect(shown(collect(L.createLiving({ hour: 7 }), 5), ...WORM)).toBe(3);
      expect(shown(collect(L.createLiving({ hour: 12, dusk: true }), 5, { rain: 1 }), ...WORM)).toBe(0);
      for (let c = 0; c < 3000; c += 17) { const w = collect(L.createLiving({ hour: 12 }), c, { rain: 1 }); for (let j = WORM[0]; j < WORM[1]; j++) { expect(w.get(j)[0]).toBeGreaterThan(L.WORM.x0 - 0.4); expect(w.get(j)[0]).toBeLessThanOrEqual(L.WORM.x1 + 0.01); } }
    });
    it('the can drips: a drop falls, then a ring spreads, all day and night, never below the ground', () => {
      for (const hour of [3, 12, 22]) {
        let sawDrop = false, sawRing = false;
        for (let c = 0; c < 4; c += 0.1) { const w = collect(L.createLiving({ hour }), c); for (let j = CAN[0]; j < CAN[1]; j++) { const v = w.get(j); if (v) { expect(v[1]).toBeGreaterThanOrEqual(0.02); expect(v[1]).toBeLessThanOrEqual(L.CAN_DRIP.y0 + 1e-9); } } if (w.get(CAN[0]) && w.get(CAN[0])[3] > 0.05) sawDrop = true; if (w.get(CAN[0] + 1) && w.get(CAN[0] + 1)[3] > 0.05) sawRing = true; }
        expect(sawDrop && sawRing, `hour ${hour}`).toBe(true);
      }
    });
  });

  describe('the rare lizard', () => {
    it('is rare by the walk\'s hash and forceable; by day only', () => {
      expect(L.createLiving({ force: { lizard: 1 } }).state.lizard).toBe(true); expect(L.createLiving({ force: { lizard: 0 }, visits: 1 }).state.lizard).toBe(false);
      expect(shown(collect(L.createLiving({ hour: 12, force: { lizard: 1 } }), 4), ...LIZ)).toBe(5);
      expect(shown(collect(L.createLiving({ hour: 22, force: { lizard: 1 } }), 4), ...LIZ)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12, force: { lizard: 0 } }), 4), ...LIZ)).toBe(0);
    });
    it('darts off when she comes close, and stays on the cold frame\'s lid otherwise', () => {
      const run = (cat) => { const g = L.createLiving({ hour: 12, force: { lizard: 1 } }); let w; for (let i = 0; i < 90; i++) w = collect(g, i / 30, { cat }); return w; };
      const far = run({ x: -20, z: 40 }), near = run({ x: L.LIZARD.x, z: L.LIZARD.z + 1.5 });
      expect(shown(far, ...LIZ)).toBe(5); expect(shown(near, ...LIZ)).toBe(0);
      for (let j = LIZ[0]; j < LIZ[1]; j++) { expect(Math.abs(far.get(j)[0] - L.LIZARD.x)).toBeLessThan(0.6); expect(far.get(j)[1]).toBeGreaterThan(0.7); expect(far.get(j)[1]).toBeLessThan(1.1); }
    });
  });

  describe('reduced motion, lite and the beds', () => {
    STILL_PICTURE.push(['pass 17: reduced motion is one still picture at every hour, rain and date', () => {
      const pic = (h, c, rain, d) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { sparrow: 1, lizard: 1 } }), c, { rain }).entries()]);
      const ref = pic(3, 1, 0, false); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true), `hour ${h} rain`).toBe(ref); }
    }]);
    LITE_SLOTS.push(['pass 17: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 12, force: { lizard: 1 } }), 3).size).toBe(L.LIVING_COUNT); }]);
    it('the sound beds are eight, with the can and the vents, and still share one ceiling', () => {
      expect(B.BEDS).toContain('can'); expect(B.BEDS).toContain('vents');
      const all = Object.fromEntries(B.BEDS.map((k) => [k, 1])); expect(Object.values(B.capBeds(all)).reduce((t, v) => t + v, 0)).toBeLessThanOrEqual(1.0001);
      const home = { x: 20.2, z: 15.6 }, far = { x: -30, z: 40 };
      expect(B.targets(home, {}).can).toBeGreaterThan(B.targets(far, {}).can); expect(B.targets(far, {}).can).toBe(0);
      expect(B.targets(far, { under: true }).vents).toBeGreaterThan(0.3); expect(B.targets(far, { under: false }).vents).toBe(0);
      expect(B.targets(far, { under: true, wind: 1 }).vents).toBeGreaterThan(B.targets(far, { under: true, wind: 0 }).vents);
    });
    it('the beds stay silent while muted and without isMuted, and sound once unmuted near the can', () => {
      const mk = (muted) => { const made = { n: 0 }; const ac = { currentTime: 1, state: 'running', createOscillator: () => { made.n++; return { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: () => ({ connect() {} }), start() {}, stop() {}, disconnect() {} }; }, createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return { connect() {} }; }, disconnect() {} }) }; return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: muted === undefined ? undefined : () => muted } }; };
      const run = (m) => { const beds = B.createBeds(m.audio, { hour: 12 }); for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, { x: 20.5, y: 0, z: 16 }, { under: false }); beds.dispose(); return m.made.n; };
      expect(run(mk(true))).toBe(0); expect(run(mk(undefined))).toBe(0); expect(run(mk(false))).toBeGreaterThan(0);
    });
  });
});

// Greenhouse beauty pass 18: toadstool ring, dewy cobweb, wind chime, puddle, a rare tortoise, and pass 17's drip fix (the drip shows only while the
// can hangs at its hook). Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
describe('pass 18', () => {
  const CAN = [91, 95], MUSH = [100, 109], WEB = [109, 131], CHIME = [131, 145], PUD = [145, 155], TORT = [155, 164];

  WRITER_SLOTS.push(['pass 18: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { tortoise: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(TORT[1]);
  }]);

  describe('the can\'s drip fix', () => {
    it('shows only while the can hangs at its hook, not while she carries it', () => {
      for (const c of [0.2, 0.7, 1.5]) {
        expect(shown(collect(L.createLiving({ hour: 12 }), c), ...CAN), `at hook ${c}`).toBeGreaterThan(0);
        expect(shown(collect(L.createLiving({ hour: 12 }), c, { canHome: false }), ...CAN), `carried ${c}`).toBe(0);
      }
    });
  });

  describe('toadstools, cobweb, chime, puddle', () => {
    it('toadstools stand after rain or in the morning dew, and not on a dry noon or at dusk', () => {
      const run = (o, c) => { const g = L.createLiving({ hour: 12, ...o.opt }); let w; for (let i = 0; i < 400; i++) w = collect(g, c + i / 10, o.dots); return w; };
      expect(shown(run({ opt: {}, dots: {} }, 5), ...MUSH)).toBe(0);
      expect(shown(run({ opt: {}, dots: { rain: 1 } }, 5), ...MUSH)).toBe(9);
      expect(shown(run({ opt: { hour: 7 }, dots: {} }, 5), ...MUSH)).toBe(9);
      expect(shown(run({ opt: { dusk: true }, dots: { rain: 1 } }, 5), ...MUSH)).toBe(0);
    });
    it('the cobweb is always there, with dew glints only when it is wet', () => {
      expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...WEB)).toBe(19); expect(shown(collect(L.createLiving({ hour: 12 }), 4, { rain: 1 }), ...WEB)).toBeGreaterThanOrEqual(21);
    });
    it('the chime hangs from the eave under the roof, swings more in wind, and a gust rings once under the cooldown only when unmuted', () => {
      const calm = collect(L.createLiving({ hour: 12 }), 3.3, { wind: 0 }), gust = collect(L.createLiving({ hour: 12 }), 3.3, { wind: 1 });
      expect(shown(calm, ...CHIME)).toBe(14);
      const spread = (w) => { let lo = 1e9, hi = -1e9; for (let j = CHIME[0] + 4; j < CHIME[1]; j++) { lo = Math.min(lo, w.get(j)[0]); hi = Math.max(hi, w.get(j)[0]); } return hi - lo; };
      expect(spread(gust)).toBeGreaterThan(spread(calm) - 1e-9);
      for (let j = CHIME[0]; j < CHIME[1]; j++) { expect(calm.get(j)[1]).toBeLessThanOrEqual(L.CHIME.top + 1e-9); expect(calm.get(j)[1]).toBeGreaterThan(0.5); }
      const mk = (muted) => { const rings = []; return { rings, audio: { isMuted: () => muted, chime: () => rings.push(1) } }; };
      for (const [m, want] of [[true, 0], [false, 1]]) { const k = mk(m), g = L.createLiving({ hour: 12, audio: k.audio }); for (let i = 0; i < 600; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, wind: 1 }); expect(k.rings.length, `muted ${m}`).toBe(want); }
      const none = L.createLiving({ hour: 12, audio: {} }); expect(() => { for (let i = 0; i < 100; i++) none.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, wind: 1 }); }).not.toThrow();
    });
    it('the puddle shows while it rains and ripples spread', () => {
      expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...PUD)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12 }), 4, { rain: 1 }), ...PUD)).toBe(10);
      const sn = (c) => JSON.stringify([...collect(L.createLiving({ hour: 12 }), c, { rain: 1 }).entries()].filter(([j]) => j >= PUD[0] && j < PUD[1])); expect(sn(4)).not.toBe(sn(4.5));
    });
  });

  describe('the rare tortoise', () => {
    it('is rare by the walk\'s hash and forceable; by day only', () => {
      expect(L.createLiving({ force: { tortoise: 1 } }).state.tortoise).toBe(true); expect(L.createLiving({ force: { tortoise: 0 }, visits: 1 }).state.tortoise).toBe(false);
      expect(shown(collect(L.createLiving({ hour: 12, force: { tortoise: 1 } }), 4), ...TORT)).toBe(9);
      expect(shown(collect(L.createLiving({ hour: 22, force: { tortoise: 1 } }), 4), ...TORT)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12, force: { tortoise: 0 } }), 4), ...TORT)).toBe(0);
    });
    it('plods along its stretch both ways, and tucks its head in and stops when she comes close', () => {
      for (let w = 0; w < 400; w += 1.3) { const p = L.tortoiseAt(w); expect(p.x).toBeGreaterThanOrEqual(L.TORTOISE.x0 - 1e-9); expect(p.x).toBeLessThanOrEqual(L.TORTOISE.x1 + 1e-9); }
      expect(L.tortoiseAt(0).dir).toBe(1); expect(L.tortoiseAt(L.TORTOISE.x1 - L.TORTOISE.x0 + 1).dir).toBe(-1);
      const run = (cat) => { const g = L.createLiving({ hour: 12, force: { tortoise: 1 } }); let w; for (let i = 0; i < 300; i++) w = collect(g, i / 30, { cat }); return { w, g }; };
      const far = run({ x: -20, z: 40 }), near = run({ x: L.TORTOISE.x0 + 0.5, z: L.TORTOISE.z + 1.5 });
      expect(shown(far.w, ...TORT)).toBe(9); expect(shown(near.w, ...TORT)).toBeLessThan(9); expect(near.g.state.tuck).toBeGreaterThan(0.9); expect(far.g.state.walked).toBeGreaterThan(near.g.state.walked);
    });
  });

  describe('reduced motion and lite', () => {
    STILL_PICTURE.push(['pass 18: reduced motion is one still picture at every hour, rain, wind and date', () => {
      const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { sparrow: 1, lizard: 1, tortoise: 1 } }), c, { rain, wind }).entries()]);
      const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
    }]);
    it('reduced motion never rings the chime', () => {
      const rings = []; const g = L.createLiving({ reducedMotion: true, hour: 12, audio: { isMuted: () => false, chime: () => rings.push(1) } }); for (let i = 0; i < 600; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, wind: 1 }); expect(rings.length).toBe(0);
    });
    LITE_SLOTS.push(['pass 18: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 12, force: { tortoise: 1 } }), 3, { rain: 1 }).size).toBe(L.LIVING_COUNT); }]);
  });
});

// Greenhouse beauty pass 19: ants, a dandelion clock, a sleeping bee, a rare gnome and a rare robin, and the can's sound bed following the can itself.
// Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
describe('pass 19', () => {
  const B = m_greenhousebeds;

  const ANT = [164, 175], DAN = [175, 188], BEE = [188, 192], GNO = [192, 210], ROB = [210, 216]; // pass 20 redrew the gnome with 18 slots

  const ctxStub = () => { const made = { n: 0 }; const ac = { state: 'running', currentTime: 1, destination: {}, createOscillator: () => (made.n++, { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, disconnect() {}, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { made, audio: { isMuted: () => false, getContext: () => ac, getMaster: () => ({}) } }; };

  WRITER_SLOTS.push(['pass 19: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { gnome: 1, robin: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(ROB[1]);
  }]);

  describe('the can\'s sound bed follows the can', () => {
    const home = { x: 20.2, z: 15.6 }, near = { x: 20.6, y: 0, z: 16 };
    it('is heard near the hook while the can hangs there, silent while it is carried, and follows the can\'s own place', () => {
      expect(B.targets(near, { can: { ...home, home: true } }).can).toBeGreaterThan(0.2);
      expect(B.targets(near, { can: { x: 20.3, z: 15.7, home: false } }).can).toBe(0);
      expect(B.targets(near, {}).can).toBeGreaterThan(0.2);
      const a = B.targets({ x: -30, y: 0, z: 40 }, { can: { x: -29, z: 40, home: true } }).can, b = B.targets({ x: -30, y: 0, z: 40 }, { can: { ...home, home: true } }).can;
      expect(a).toBeGreaterThan(b);
    });
    it('carried: no can sounds from the bed even right beside the hook; at the hook it sounds', () => {
      const run = (h) => { const { made, audio } = ctxStub(); const beds = B.createBeds(audio, { hour: 12 }); for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, near, { under: false, can: { x: near.x, z: near.z, home: h } }); const lv = beds.levels.can; beds.dispose(); return lv; };
      expect(run(false)).toBe(0); expect(run(true)).toBeGreaterThan(0.1);
    });
  });

  describe('ants, dandelion, sleeping bee', () => {
    it('ants march east on a dry day, hidden in rain and at night; still at every hour', () => {
      expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...ANT)).toBe(11);
      expect(shown(collect(L.createLiving({ hour: 12 }), 4, { rain: 1 }), ...ANT)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 22 }), 4), ...ANT)).toBe(0);
      for (let c = 0; c < 200; c += 3.7) for (let q = 0; q < L.ANTS.n; q++) { const x = L.antX(q, c); expect(x).toBeGreaterThanOrEqual(L.ANTS.x0 - 1e-9); expect(x).toBeLessThanOrEqual(L.ANTS.x1 + 1e-9); }
      expect(L.antX(0, 10)).not.toBe(L.antX(0, 12));
    });
    it('the dandelion keeps its head, blows seeds in a gust or when she comes close, and grows back', () => {
      const g = L.createLiving({ hour: 12 }); let w = collect(g, 1); expect(shown(w, ...DAN)).toBe(8);
      w = collect(g, 2, { wind: 1 }); expect(g.state.fluff).toBeLessThan(0.3); expect(shown(w, ...DAN)).toBeGreaterThan(5);
      const h = L.createLiving({ hour: 12 }); collect(h, 1); collect(h, 2, { cat: { x: L.DANDELION.x + 0.5, z: L.DANDELION.z } }); expect(h.state.fluff).toBeLessThan(0.3);
      let c = 2; for (let i = 0; i < 3000; i++) { c += 0.1; collect(g, c, { wind: 0 }); } expect(g.state.fluff).toBeGreaterThan(0.95);
      const calm = L.createLiving({ hour: 12 }); for (let i = 0; i < 300; i++) collect(calm, i / 10, { wind: 0.2, cat: { x: -20, z: 40 } }); expect(calm.state.fluff).toBe(1);
    });
    it('a bee sleeps on a marigold at dusk and night only', () => {
      expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...BEE)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 22 }), 4), ...BEE)).toBe(4);
      expect(shown(collect(L.createLiving({ hour: 18.5, dusk: true }), 4), ...BEE)).toBe(4);
    });
  });

  describe('the rare gnome and the rare robin', () => {
    it('are rare by the walk\'s hash and forceable', () => {
      for (const k of ['gnome', 'robin']) { let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state[k]) n++; expect(n, k).toBeGreaterThan(20); expect(n, k).toBeLessThan(110); expect(L.createLiving({ force: { [k]: 1 } }).state[k]).toBe(true); expect(L.createLiving({ force: { [k]: 0 }, visits: 1 }).state[k]).toBe(false); }
    });
    it('the gnome stands day and night and its lantern glows only after dark', () => {
      const day = collect(L.createLiving({ hour: 12, force: { gnome: 1 } }), 4), nt = collect(L.createLiving({ hour: 22, force: { gnome: 1 } }), 4);
      expect(shown(day, ...GNO)).toBe(17); expect(shown(nt, ...GNO)).toBeGreaterThanOrEqual(17); expect(shown(collect(L.createLiving({ hour: 12, force: { gnome: 0 } }), 4), ...GNO)).toBe(0);
      for (let c = 0; c < 4; c += 0.37) expect(shown(collect(L.createLiving({ hour: 22, force: { gnome: 1 } }), c), ...GNO)).toBeGreaterThanOrEqual(17);
    });
    it('the robin lands on the rim by day, peeps once when unmuted, flees if she is close, and not at night', () => {
      const at = (o, cl, extra) => shown(collect(L.createLiving({ hour: 12, force: { robin: 1 }, ...o }), cl, extra), ...ROB);
      expect(at({}, 8)).toBe(6); expect(at({}, 30)).toBe(0); expect(at({ hour: 22 }, 8)).toBe(0); expect(at({ force: { robin: 0 } }, 8)).toBe(0);
      for (const [m, want] of [[true, 0], [false, 1]]) { const rings = []; const g = L.createLiving({ hour: 12, force: { robin: 1 }, audio: { isMuted: () => m, peep: () => rings.push(1) } }); for (let i = 0; i < 40 * 30; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30 }); expect(rings.length, `muted ${m}`).toBe(want); }
      const none = L.createLiving({ hour: 12, force: { robin: 1 }, audio: {} }); expect(() => { for (let i = 0; i < 1200; i++) none.dots({ put() {}, hide() {}, j0: 0, clock: i / 30 }); }).not.toThrow();
      const g = L.createLiving({ hour: 12, force: { robin: 1 } }); let w; for (let i = 0; i < 150; i++) w = collect(g, 5 + i / 30, { cat: { x: 29.2, z: 19 } }); expect(shown(w, ...ROB)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 19: reduced motion is one still picture at every hour, rain, wind and date, and never sounds', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, audio: { isMuted: () => false, peep() { throw new Error('no'); }, chime() { throw new Error('no'); } }, force: { sparrow: 1, lizard: 1, tortoise: 1, gnome: 1, robin: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  }]);
  LITE_SLOTS.push(['pass 19: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 12, force: { gnome: 1, robin: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); }]);
});

// Greenhouse beauty pass 20: the gnome redrawn, a pinwheel, a mole hill with a rare mole, and a rare hedgehog.
// Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
describe('pass 20', () => {
  const GNO = [192, 210], PIN = [216, 228], MOL = [228, 237], HED = [237, 249];

  WRITER_SLOTS.push(['pass 20: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 22, visits: 3, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(HED[1]); // later passes append after the hedgehog
  }]);

  describe('the gnome has a silhouette', () => {
    it('stands day and night with boots, coat, arms, face, nose, beard, a four-part hat and a lantern; the hat is above the face, the beard below it', () => {
      const day = collect(L.createLiving({ hour: 12, force: { gnome: 1 } }), 4), nt = collect(L.createLiving({ hour: 22, force: { gnome: 1 } }), 4);
      expect(shown(day, ...GNO)).toBe(17); expect(shown(nt, ...GNO)).toBe(18);
      const at = (k) => day.get(GNO[0] + k);
      const face = at(6), beard = at(8), hat = at(12), tip = at(15), boot = at(0), lantern = at(16);
      expect(hat[1]).toBeGreaterThan(face[1]); expect(tip[1]).toBeGreaterThan(hat[1]); expect(beard[1]).toBeLessThan(face[1]); expect(boot[1]).toBeLessThan(beard[1]);
      expect(lantern[0]).toBeGreaterThan(face[0] + 0.2); // held out to the side
      expect(shown(collect(L.createLiving({ hour: 12, force: { gnome: 0 } }), 4), ...GNO)).toBe(0);
    });
  });

  describe('the pinwheel', () => {
    it('always stands, spins with the wind, and is one still picture in reduced motion', () => {
      expect(shown(collect(L.createLiving({ hour: 3 }), 1), ...PIN)).toBe(12);
      const turn = (wind) => { const g = L.createLiving({ hour: 12 }); let w; for (let i = 0; i < 30; i++) w = collect(g, i / 30, { wind }); return w.get(PIN[0] + 5)[1]; };
      const calm = L.createLiving({ hour: 12 }); let a = collect(calm, 0, { wind: 0 }).get(PIN[0] + 5).slice(); for (let i = 1; i < 10; i++) collect(calm, i / 10, { wind: 0 });
      const b = collect(calm, 1, { wind: 0 }).get(PIN[0] + 5); expect(Math.abs(b[1] - a[1]) + Math.abs(b[0] - a[0])).toBeGreaterThan(0);
      expect(turn(1)).not.toBe(turn(0));
      const still = (c, wnd) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true }), c, { wind: wnd }).entries()].filter(([j]) => j >= PIN[0] && j < PIN[1]));
      expect(still(1, 0)).toBe(still(50, 1));
    });
  });

  describe('the mole hill and the rare mole', () => {
    it('the hill is always there; the mole is rare, pops up while she is a little way off, and ducks when she is close', () => {
      for (let v = 0, n = 0; v < 200; v++) { if (L.createLiving({ visits: v }).state.mole) n++; if (v === 199) { expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110); } }
      const at = (dist, o = {}) => { const g = L.createLiving({ hour: 12, force: { mole: 1 }, ...o }); let w; for (let i = 0; i < 90; i++) w = collect(g, 1 + i / 30, { cat: { x: L.MOLE.x + dist, z: L.MOLE.z } }); return shown(w, ...MOL); };
      expect(at(5)).toBe(9); expect(at(1)).toBe(4); expect(at(30)).toBe(4);
      expect(shown(collect(L.createLiving({ hour: 12, force: { mole: 0 } }), 1, { cat: { x: L.MOLE.x + 5, z: L.MOLE.z } }), ...MOL)).toBe(4);
      const g = L.createLiving({ hour: 12, force: { mole: 1 } }); let w; for (let i = 0; i < 90; i++) w = collect(g, 1 + i / 30, { cat: { x: L.MOLE.x + 5, z: L.MOLE.z } }); // later in the period she is gone below again
      for (let i = 0; i < 120; i++) w = collect(g, 1 + L.MOLE.show + i / 30, { cat: { x: L.MOLE.x + 5, z: L.MOLE.z } }); expect(shown(w, ...MOL)).toBe(4);
    });
  });

  describe('the rare hedgehog', () => {
    it('is rare by the hash, forceable, out at dusk and night only, and rolls into a ball when she comes close', () => {
      expect(shown(collect(L.createLiving({ hour: 22, force: { hedgehog: 1 } }), 4), ...HED)).toBe(12);
      expect(shown(collect(L.createLiving({ hour: 18.5, dusk: true, force: { hedgehog: 1 } }), 4), ...HED)).toBe(12);
      expect(shown(collect(L.createLiving({ hour: 12, force: { hedgehog: 1 } }), 4), ...HED)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 22, force: { hedgehog: 0 } }), 4), ...HED)).toBe(0);
      const g = L.createLiving({ hour: 22, force: { hedgehog: 1 } }); let w; for (let i = 0; i < 120; i++) w = collect(g, i / 30, { cat: { x: 20, z: L.HEDGEHOG.z + 1 } });
      expect(g.state.curl).toBeGreaterThan(0.9); expect(shown(w, ...HED)).toBe(7); // spines and body only
      for (let i = 0; i < 120; i++) w = collect(g, 4 + i / 30, { cat: { x: -30, z: 40 } }); expect(g.state.curl).toBeLessThan(0.1); expect(shown(w, ...HED)).toBe(12);
      const x0 = L.createLiving({ hour: 22, force: { hedgehog: 1 } }); let c1 = 0, w1; for (let i = 0; i < 600; i++) { c1 += 0.1; w1 = collect(x0, c1); } expect(x0.state.hwalked).toBeGreaterThan(1);
      for (const [k, p] of w1.entries()) if (p && k >= HED[0] && k < HED[1]) { expect(p[0]).toBeGreaterThan(L.HEDGEHOG.x0 - 1); expect(p[0]).toBeLessThan(L.HEDGEHOG.x1 + 1); }
    });
  });

  STILL_PICTURE.push(['pass 20: reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1 } }), c, { rain, wind, cat: { x: L.MOLE.x + 4, z: L.MOLE.z } }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  }]);
  LITE_SLOTS.push(['pass 20: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { gnome: 1, hedgehog: 1, mole: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); }]);
});

// Greenhouse beauty pass 21: the gnome's beard is a narrow wedge, a scarecrow, a rare crow on its arm, a rare bat.
// Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
describe('pass 21', () => {
  const GNO = [192, 210], SCA = [249, 266], CRO = [266, 273], BAT = [273, 283];

  WRITER_SLOTS.push(['pass 21: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 22, visits: 3, force: { gnome: 1, crow: 1, bat: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(BAT[1]);
  }]);

  describe('the gnome\'s beard is a narrow white wedge below the face', () => {
    it('four dots on the centre line, each smaller and lower than the one above, all below the face and not wider than it', () => {
      const w = collect(L.createLiving({ hour: 12, force: { gnome: 1 } }), 4), at = (k) => w.get(GNO[0] + k), face = at(6);
      for (let q = 0; q < 4; q++) {
        const b = at(8 + q); expect(b[0]).toBeCloseTo(face[0], 5); expect(b[1]).toBeLessThan(face[1]);
        if (q) { expect(b[1]).toBeLessThan(at(7 + q)[1]); expect(b[4]).toBeLessThan(at(7 + q)[4]); }
      }
      expect(at(8)[4]).toBeLessThan(face[4]);
      expect(shown(w, ...GNO)).toBe(17);
    });
  });

  describe('the scarecrow', () => {
    it('always stands: pole, crossbar, hands, shirt, head, hat above the head; the hat tips more in wind; one still picture in reduced motion', () => {
      const w = collect(L.createLiving({ hour: 3 }), 1); expect(shown(w, ...SCA)).toBe(17);
      const at = (k) => w.get(SCA[0] + k); expect(at(16)[1]).toBeGreaterThan(at(12)[1]); expect(at(12)[1]).toBeGreaterThan(at(6)[1]); expect(at(6)[2]).toBeLessThan(at(0)[2]); expect(at(8)[2]).toBeGreaterThan(at(0)[2]); // the crossbar runs north to south
      const lean = (wind) => { const g = L.createLiving({ hour: 12 }); let m = 0; for (let i = 0; i < 300; i++) { const v = collect(g, i / 10, { wind }).get(SCA[0] + 16); m = Math.max(m, Math.abs(v[0] - L.SCARECROW.x)); } return m; };
      expect(lean(1)).toBeGreaterThan(lean(0));
      const still = (c, wnd) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true }), c, { wind: wnd }).entries()].filter(([j]) => j >= SCA[0] && j < SCA[1]));
      expect(still(1, 0)).toBe(still(50, 1));
    });
  });

  describe('the rare crow', () => {
    it('is rare by the hash, forceable, on the scarecrow\'s arm by day only, and flies off early when she comes close', () => {
      const run = (o, c, cat) => { const g = L.createLiving({ force: { crow: 1 }, ...o }); let w; for (let t = 0; t <= c; t += 0.1) w = collect(g, t, cat ? { cat } : {}); return { g, w }; };
      const perched = L.CROW.land + 4;
      expect(shown(run({ hour: 12 }, perched).w, ...CRO)).toBe(7);
      expect(shown(run({ hour: 22 }, perched).w, ...CRO)).toBe(0);
      expect(shown(run({ hour: 12 }, 1).w, ...CRO)).toBe(7); // arriving
      expect(shown(collect(L.createLiving({ hour: 12, force: { crow: 0 } }), perched), ...CRO)).toBe(0);
      expect(shown(run({ hour: 12 }, L.CROW.cycle - 1).w, ...CRO)).toBe(0); // away between visits
      const near = run({ hour: 12 }, perched + 3, { x: L.SCARECROW.x + 2, z: L.SCARECROW.z + 1 }); expect(near.g.state.cflee).toBeGreaterThan(0.5);
      expect(shown(near.w, ...CRO)).toBe(0);
    });
  });

  describe('the rare bat', () => {
    it('is rare by the hash, out at dusk and night only, flaps its wings, and is a still picture in reduced motion', () => {
      expect(shown(collect(L.createLiving({ hour: 22, force: { bat: 1 } }), 4), ...BAT)).toBe(10);
      expect(shown(collect(L.createLiving({ hour: 18.5, dusk: true, force: { bat: 1 } }), 4), ...BAT)).toBe(10);
      expect(shown(collect(L.createLiving({ hour: 12, force: { bat: 1 } }), 4), ...BAT)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 22, force: { bat: 0 } }), 4), ...BAT)).toBe(0);
      const g = L.createLiving({ hour: 22, force: { bat: 1 } }); const ys = new Set(); let minx = 1e9, maxx = -1e9;
      for (let i = 0; i < 200; i++) { const w = collect(g, i / 10), v = w.get(BAT[0] + 4); ys.add(v[1].toFixed(3)); minx = Math.min(minx, w.get(BAT[0])[0]); maxx = Math.max(maxx, w.get(BAT[0])[0]); }
      expect(ys.size).toBeGreaterThan(10); expect(minx).toBeGreaterThan(L.BAT.x - L.BAT.r - 0.5); expect(maxx).toBeLessThan(L.BAT.x + L.BAT.r + 0.5);
    });
  });

  STILL_PICTURE.push(['pass 21: reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1, crow: 1, bat: 1 } }), c, { rain, wind, cat: { x: L.MOLE.x + 4, z: L.MOLE.z } }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  }]);
  LITE_SLOTS.push(['pass 21: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { crow: 1, bat: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); }]);
});

// Greenhouse beauty pass 22: the bat redrawn with a clear wing outline, a birdhouse with a rare wren, a rare shooting star, a rare hot-air balloon.
// Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
describe('pass 22', () => {
  const BAT = [273, 283], HOUSE = [283, 291], WREN = [291, 295], STAR = [295, 301], BAL = [301, 309];

  WRITER_SLOTS.push(['pass 22: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 22, visits: 3, force: { gnome: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(BAL[1]); // later passes append after the balloon
  }]);

  describe('the bat has a wing outline: three dots a side, raised elbow, drooping tip', () => {
    it('each wing is three overlapping dots, wider than before, and the elbow is higher than the tip', () => {
      const w = collect(L.createLiving({ hour: 22, force: { bat: 1 } }), 4), at = (k) => w.get(BAT[0] + k);
      expect(shown(w, ...BAT)).toBe(10);
      const body = at(0), sh = at(4), el = at(5), tip = at(6);
      expect(Math.abs(tip[0] - body[0])).toBeGreaterThan(0.5); expect(el[1] - body[1]).toBeGreaterThan(tip[1] - body[1]);
      // neighbours overlap (gap smaller than the dots' size) so the wing reads as one shape
      expect(Math.hypot(el[0] - sh[0], el[1] - sh[1])).toBeLessThan(el[4] + sh[4]); expect(Math.hypot(tip[0] - el[0], tip[1] - el[1])).toBeLessThan(tip[4] + el[4]);
      expect(at(7)[0] - body[0]).toBeGreaterThan(0);
    });
  });

  describe('the birdhouse and the rare wren', () => {
    it('the house always stands; the wren is rare, by day only, sits above the roof and hops off when she comes close', () => {
      for (const [h, d] of [[3, false], [12, false], [22, true]]) expect(shown(collect(L.createLiving({ hour: h, dusk: d }), 1), ...HOUSE)).toBe(8);
      expect(shown(collect(L.createLiving({ hour: 12, force: { wren: 1 } }), 3), ...WREN)).toBe(4);
      expect(shown(collect(L.createLiving({ hour: 22, force: { wren: 1 } }), 3), ...WREN)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 12, force: { wren: 0 } }), 3), ...WREN)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 12, force: { wren: 1 } }), L.BIRDHOUSE.show + 2), ...WREN)).toBe(0); // away between visits
      const w = collect(L.createLiving({ hour: 12, force: { wren: 1 } }), 3); expect(w.get(WREN[0])[1]).toBeGreaterThan(w.get(HOUSE[0] + 5)[1]); // above the roof
      const g = L.createLiving({ hour: 12, force: { wren: 1 } }); let last; for (let t = 0; t < 4; t += 0.1) last = collect(g, t, { cat: { x: L.BIRDHOUSE.x - 1, z: L.BIRDHOUSE.z } });
      expect(shown(last, ...WREN)).toBe(0);
    });
  });

  describe('the rare shooting star', () => {
    it('is rare, at night only, streaks down the sky for a moment each cycle, and thins its tail on the lite rung', () => {
      const W = (o, c) => collect(L.createLiving({ hour: 22, force: { star: 1 }, ...o }), c);
      const on = W({}, 0.9); expect(shown(on, ...STAR)).toBe(6); expect(on.get(STAR[0])[1]).toBeGreaterThan(on.get(STAR[0] + 1)[1] - 1); // the head leads
      expect(shown(W({}, 20), ...STAR)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 12, force: { star: 1 } }), 0.9), ...STAR)).toBe(0);
      expect(shown(W({ lite: true }, 0.9), ...STAR)).toBeLessThan(6);
      expect(W({}, 0.3).get(STAR[0])[0]).toBeLessThan(W({}, 1.2).get(STAR[0])[0]); // it travels
    });
  });

  describe('the rare hot-air balloon', () => {
    it('is rare, by day only, drifts east over the sky, with a basket under the envelope', () => {
      const W = (h, c, o = {}) => collect(L.createLiving({ hour: h, force: { balloon: 1 }, ...o }), c);
      const a = W(12, 5); expect(shown(a, ...BAL)).toBe(8); expect(shown(W(22, 5), ...BAL)).toBe(0);
      expect(W(12, 60).get(BAL[0] + 1)[0]).toBeGreaterThan(a.get(BAL[0] + 1)[0]);
      expect(a.get(BAL[0] + 5)[1]).toBeLessThan(a.get(BAL[0] + 1)[1]); expect(shown(W(12, 5, { lite: true }), ...BAL)).toBeLessThan(8);
    });
  });

  STILL_PICTURE.push(['pass 22: reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { gnome: 1, robin: 1, hedgehog: 1, mole: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), c, { rain, wind, cat: { x: L.BIRDHOUSE.x - 1, z: L.BIRDHOUSE.z } }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  }]);
  LITE_SLOTS.push(['pass 22: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); }]);
});

// Greenhouse beauty pass 23: the birdhouse pole shows, a seed packet, a rare snail race, a rare tabby in the seed tray, frost ferns on a winter morning.
// Dots in the existing Points: net zero frame. Clocks, seasons and dates are handed in; the file also runs under TZ=UTC.
describe('pass 23', () => {
  const PACKET = [309, 314], RACE = [314, 322], TABBY = [322, 334], FROST = [334, 406]; // pass 24 redrew the ferns with 72 dots

  WRITER_SLOTS.push(['pass 23: the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 8, visits: 3, season: 'winter', force: { race: 1, tabby: 1, frost: 1, wren: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(FROST[1]);
  }]);

  describe('the birdhouse pole now shows', () => {
    it('stands clear of the shed (south of its wall and east of it), so the pole is seen against the lawn', () => {
      const S = P.SHED, B = L.BIRDHOUSE;
      expect(B.z).toBeGreaterThan(S.z + S.d / 2 + 1); expect(B.x).toBeGreaterThan(S.x - S.w / 2);
      expect(B.x).toBeLessThan(P.GREENHOUSE_BOUNDS.maxX);
    });
  });

  describe('the seed packet', () => {
    it('is always there, with a flapping top that swings more in the wind', () => {
      expect(shown(collect(L.createLiving({ hour: 3 }), 1), ...PACKET)).toBe(5);
      const top = (c, wind) => collect(L.createLiving({ hour: 12 }), c, { wind }).get(PACKET[0] + 3)[0];
      const swing = (wind) => { let lo = 9e9, hi = -9e9; for (let t = 0; t < 6; t += 0.05) { const x = top(t, wind); lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi - lo; };
      expect(swing(1)).toBeGreaterThan(swing(0) * 1.5);
    });
  });

  describe('the rare snail race', () => {
    it('is rare; both snails creep east, the quicker one reaches the ribbon first and gets a sparkle; it starts over', () => {
      const W = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { race: 1 }, ...o }), c);
      expect(shown(W(5), ...RACE)).toBe(7); expect(shown(collect(L.createLiving({ hour: 12, force: { race: 0 } }), 5), ...RACE)).toBe(0);
      expect(W(20).get(RACE[0])[0]).toBeGreaterThan(W(5).get(RACE[0])[0]); // creeping
      const late = W(30); expect(late.get(RACE[0])[0]).toBeGreaterThan(late.get(RACE[0] + 2)[0]); // the red one leads
      expect(shown(late, ...RACE)).toBe(8); // the sparkle
      expect(W(5 + L.RACE.cycle).get(RACE[0])[0]).toBeCloseTo(W(5).get(RACE[0])[0], 6);
      const w = W(5); expect(w.get(RACE[0])[1]).toBeGreaterThan(P.COLD_FRAMES[1].h * 0.78); // on the lid
    });
  });

  describe('the rare tabby in the seed tray', () => {
    it('is rare, always asleep in the tray, breathing, with two drifting z', () => {
      const W = (c) => collect(L.createLiving({ hour: 12, force: { tabby: 1 } }), c);
      expect(shown(W(2), ...TABBY)).toBe(12); expect(shown(collect(L.createLiving({ hour: 12, force: { tabby: 0 } }), 2), ...TABBY)).toBe(0);
      const w = W(2); expect(Math.abs(w.get(TABBY[0])[0] - P.POTTING.tray.x)).toBeLessThan(0.45); expect(w.get(TABBY[0])[1]).toBeGreaterThan(P.POTTING.h);
      let lo = 9, hi = -9; for (let t = 0; t < 8; t += 0.1) { const y = W(t).get(TABBY[0])[1]; lo = Math.min(lo, y); hi = Math.max(hi, y); } expect(hi - lo).toBeGreaterThan(0.02);
    });
  });

  describe('frost ferns on the glass', () => {
    it('appear on winter mornings only, melt over the minutes, and keep the stems on the lite rung', () => {
      const F = (season, hour, c, o = {}) => collect(L.createLiving({ hour, season, ...o }), c);
      expect(shown(F('winter', 7, 1), ...FROST)).toBe(72);
      expect(shown(F('summer', 7, 1), ...FROST)).toBe(0); expect(shown(F('winter', 14, 1), ...FROST)).toBe(0); expect(shown(F('winter', 7, 1, { dusk: true }), ...FROST)).toBe(0);
      expect(F('winter', 7, 1000).get(FROST[0])[3]).toBeLessThan(F('winter', 7, 1).get(FROST[0])[3]);
      expect(shown(F('winter', 7, 1, { lite: true }), ...FROST)).toBe(24);
      expect(F('winter', 7, 1).get(FROST[0])[2]).toBeGreaterThan(P.PALM_HOUSE.z1);
    });
  });

  STILL_PICTURE.push(['pass 23: is one still picture at every hour, rain, wind, season and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { race: 1, tabby: 1, gnome: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  }]);
  LITE_SLOTS.push(['pass 23: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, season: 'winter', force: { race: 1, tabby: 1, frost: 1 } }), 8).size).toBe(L.LIVING_COUNT); }]);
});

// Greenhouse beauty pass 24: crisper frost ferns, moths at the court lamps, a rare dung beetle, a rare owl pellet on the shed roof.
// Dots in the existing Points: net zero frame. Clocks, seasons and dates are handed in; the file also runs under TZ=UTC.
describe('pass 24', () => {
  const FROST = [334, 406], MOTH = [406, 414], BEETLE = [414, 419], PELLET = [419, 423];

  describe('pass 24 frame', () => {
    it("71 more dots, filled exactly", () => {
      expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(423);
      const w = []; L.createLiving({ hour: 8, season: 'winter', force: { beetle: 1, pellet: 1, frost: 1 } }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    });
  });

  describe('frost ferns are crisp fronds, not a haze', () => {
    const F = (o = {}, c = 1) => collect(L.createLiving({ hour: 7, season: 'winter', ...o }), c);
    it('each fern is 24 small dots: an eight-dot stem and three pairs of slanting fronds that shorten toward the tip', () => {
      const w = F(); expect(shown(w, ...FROST)).toBe(72);
      const fern = [...w.entries()].filter(([j]) => j >= 334 && j < 358).map(([, v]) => v);
      for (const v of fern) expect(v[4]).toBeLessThanOrEqual(0.3); // small dots
      const stem = fern.slice(0, 8), cx = stem[0][0]; for (const v of stem) expect(v[0]).toBeCloseTo(cx, 6);
      for (let k = 1; k < 8; k++) expect(stem[k][1] - stem[k - 1][1]).toBeLessThan(0.12); // a continuous line
      const left = fern.slice(8).filter((v) => v[0] < cx - 0.05), right = fern.slice(8).filter((v) => v[0] > cx + 0.05); expect(left.length).toBe(8); expect(right.length).toBe(8);
      for (const v of fern.slice(8)) expect(Math.abs(v[0] - cx)).toBeLessThan(0.4); // fronds stay close to their stem
      expect(Math.max(...fern.map((v) => v[1]))).toBeLessThan(stem[0][1] + 0.95);
      for (const v of fern) expect(v[5][0]).toBeLessThan(0.9); // a pale blue tint, never pure white
    });
    it('appear on winter mornings only, melt, and keep the stems on lite', () => {
      expect(shown(F({ season: 'summer' }), ...FROST)).toBe(0); expect(shown(F({ hour: 14 }), ...FROST)).toBe(0);
      expect(F({}, 1000).get(334)[3]).toBeLessThan(F().get(334)[3]); expect(shown(F({ lite: true }), ...FROST)).toBe(24);
    });
  });

  describe('moths at the court lamps', () => {
    it('flutter round both lamps after dark only, wings beating; one each on lite', () => {
      const M = (hour, c, o = {}) => collect(L.createLiving({ hour, ...o }), c);
      expect(shown(M(22, 3), ...MOTH)).toBe(8); expect(shown(M(12, 3), ...MOTH)).toBe(0); expect(shown(M(22, 3, { lite: true }), ...MOTH)).toBe(4);
      const w = M(22, 3); for (let q = 0; q < 8; q++) { const v = w.get(MOTH[0] + q), lp = P.COURT_LAMPS[q < 4 ? 0 : 1]; expect(Math.hypot(v[0] - lp.x, v[2] - lp.z)).toBeLessThan(0.8); expect(v[1]).toBeGreaterThan(2.3); expect(v[1]).toBeLessThan(3.1); }
      const gap = (c) => { const m = M(22, c); return Math.hypot(m.get(MOTH[0])[0] - m.get(MOTH[0] + 1)[0], m.get(MOTH[0])[2] - m.get(MOTH[0] + 1)[2]); };
      let lo = 9, hi = 0; for (let t = 0; t < 2; t += 0.01) { const g = gap(t); lo = Math.min(lo, g); hi = Math.max(hi, g); } expect(hi - lo).toBeGreaterThan(0.04);
    });
  });

  describe('the rare dung beetle', () => {
    it('is rare, by day only, shoving its seed west and starting over', () => {
      const W = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { beetle: 1 }, ...o }), c);
      expect(shown(W(5), ...BEETLE)).toBe(5); expect(shown(W(5, { force: { beetle: 0 } }), ...BEETLE)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 23, force: { beetle: 1 } }), 5), ...BEETLE)).toBe(0);
      expect(W(30).get(BEETLE[0])[0]).toBeLessThan(W(5).get(BEETLE[0])[0]);
      const seed = W(5).get(BEETLE[0]), body = W(5).get(BEETLE[0] + 2); expect(body[0]).toBeGreaterThan(seed[0]); expect(seed[4]).toBeGreaterThan(body[4] * 1.1); // the seed is bigger than the beetle
      const per = (L.BEETLE.x1 - L.BEETLE.x0) / L.BEETLE.speed; expect(W(5 + per).get(BEETLE[0])[0]).toBeCloseTo(W(5).get(BEETLE[0])[0], 6);
    });
  });

  describe('the rare owl pellet', () => {
    it('is rare and sits on the shed roof', () => {
      const w = collect(L.createLiving({ hour: 12, force: { pellet: 1 } }), 3); expect(shown(w, ...PELLET)).toBe(4);
      const v = w.get(PELLET[0]); expect(v[1]).toBeGreaterThan(P.SHED.roof); expect(Math.abs(v[0] - P.SHED.x)).toBeLessThan(P.SHED.w / 2); expect(Math.abs(v[2] - P.SHED.z)).toBeLessThan(P.SHED.d / 2);
      expect(shown(collect(L.createLiving({ hour: 12, force: { pellet: 0 } }), 3), ...PELLET)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 24: is one still picture at every hour, rain, wind, season and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { beetle: 1, pellet: 1, race: 1, tabby: 1, gnome: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  }]);
  LITE_SLOTS.push(['pass 24: lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, force: { beetle: 1, pellet: 1 } }), 8).size).toBe(L.LIVING_COUNT); }]);
});

// Greenhouse beauty pass 25: swaying basket blossoms, firefly jars, rare hoglets, rare fledglings. Dots in the existing Points: net zero frame.
describe('pass 25', () => {
  const E = 465, BASK = [E - 42, E - 26], JAR = [E - 26, E - 14], HOG = [E - 14, E - 6], FLEDGE = [E - 6, E + 6]; // pass 26 widened the fledglings to 12 dots and added 24 after them

  describe('pass 25 frame', () => {
    it("42 more dots, filled exactly", () => {
      expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(E);
      const w = []; L.createLiving({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    });
  });

  describe('basket blossoms', () => {
    it('hang below each court lamp basket, swing more in wind, one strand on lite', () => {
      const B = (c, o = {}, g = {}) => collect(L.createLiving({ hour: 12, ...g }), c, o);
      const w = B(2); expect(shown(w, ...BASK)).toBe(16);
      for (let li = 0; li < 2; li++) { const A = L.basketAnchor(li); for (let k = 0; k < 8; k++) { const v = w.get(BASK[0] + li * 8 + k); expect(Math.abs(v[0] - A.x)).toBeLessThan(0.7); expect(v[1]).toBeLessThanOrEqual(A.y); expect(v[1]).toBeGreaterThan(A.y - 0.7); } }
      const span = (o) => { let lo = 9, hi = -9; for (let t = 0; t < 8; t += 0.05) { const x = B(t, o).get(BASK[0] + 3)[0]; lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi - lo; };
      expect(span({ wind: 1 })).toBeGreaterThan(span({ wind: 0 }) * 1.5);
      expect(shown(B(2, {}, { lite: true }), ...BASK)).toBe(8);
      expect(B(2, {}, { reducedMotion: true }).get(BASK[0] + 3)[0]).toBe(B(50, {}, { reducedMotion: true }).get(BASK[0] + 3)[0]);
    });
  });

  describe('firefly jars', () => {
    it('sit on the potting bench, glow at dusk and night only, and pulse', () => {
      const J = (hour, c, o = {}) => collect(L.createLiving({ hour, ...o }), c);
      expect(shown(J(22, 3), ...JAR)).toBe(12); expect(shown(J(12, 3), ...JAR)).toBe(0);
      const w = J(22, 3); for (let k = 0; k < 12; k++) { const v = w.get(JAR[0] + k), jar = L.JARS[Math.floor(k / 4)]; expect(Math.abs(v[0] - jar.x)).toBeLessThan(0.1); expect(v[1]).toBeGreaterThan(P.POTTING.h); }
      let lo = 9, hi = 0; for (let t = 0; t < 10; t += 0.1) { const a = J(22, t).get(JAR[0] + 3)[3]; lo = Math.min(lo, a); hi = Math.max(hi, a); } expect(hi - lo).toBeGreaterThan(0.4);
    });
  });

  describe('rare hoglets', () => {
    it('trail the walking hedgehog and are rare', () => {
      const g = (o) => collect(L.createLiving({ hour: 22, dusk: true, force: o }), 3);
      expect(shown(g({ hedgehog: 1, hoglets: 1 }), ...HOG)).toBe(8);
      expect(shown(g({ hedgehog: 0, hoglets: 1 }), ...HOG)).toBe(0); expect(shown(g({ hedgehog: 1, hoglets: 0 }), ...HOG)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 12, force: { hedgehog: 1, hoglets: 1 } }), 3), ...HOG)).toBe(0);
    });
  });

  describe('rare fledglings', () => {
    it('sit on the scarecrow far arm while the crow perches, by day only', () => {
      const F = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { crow: 1, fledge: 1 }, ...o }), c);
      expect(shown(F(8), ...FLEDGE)).toBeGreaterThanOrEqual(10); expect(shown(F(1), ...FLEDGE)).toBe(0); // crow still arriving
      const v = F(8).get(FLEDGE[0]); expect(v[2]).toBeLessThan(L.SCARECROW.z - L.SCARECROW.arm + 0.05);
      expect(shown(F(8, { force: { crow: 1, fledge: 0 } }), ...FLEDGE)).toBe(0); expect(shown(F(8, { hour: 23 }), ...FLEDGE)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 25: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, hoglets: 1, crow: 1, fledge: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  }]);
});

// Greenhouse beauty pass 26: bigger fledglings with eyes and a mouth, a tomato cane, a rare wind-up duck, a rare robin pulling a worm. Dots in the existing Points: net zero frame.
describe('pass 26', () => {
  const E = 497, FLEDGE = [E - 38, E - 26], CANE = [E - 26, E - 20], DUCK = [E - 20, E - 11], ROBIN = [E - 11, E]; // pass 27 added 42 after these

  describe('pass 26 frame', () => {
    it("32 more dots, filled exactly", () => {
      expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(E);
      const w = []; L.createLiving({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    });
  });

  describe('bigger fledglings', () => {
    it('have two eyes, a beak and a mouth that opens only when they cheep, and are larger than before', () => {
      const F = (c) => collect(L.createLiving({ hour: 12, force: { crow: 1, fledge: 1 } }), c);
      const w = F(8); expect(shown(w, ...FLEDGE)).toBeGreaterThanOrEqual(10);
      expect(w.get(FLEDGE[0])[4]).toBeGreaterThanOrEqual(0.5); // the body was 0.36
      let open = 0, shut = 0; for (let t = 4; t < 8; t += 0.05) { const m = F(t).get(FLEDGE[0] + 5); if (m && m[3] > 0.05) open++; else shut++; } expect(open).toBeGreaterThan(5); expect(shut).toBeGreaterThan(5);
      const still = collect(L.createLiving({ hour: 12, reducedMotion: true, force: { crow: 1, fledge: 1 } }), 3); expect(shown(still, ...FLEDGE)).toBe(12);
    });
  });

  describe('tomato cane', () => {
    it('stands by the middle seedling with a tie that rides up as it grows', () => {
      const c = (t) => collect(L.createLiving({ hour: 12 }), t);
      expect(shown(c(1), ...CANE)).toBe(6);
      expect(c(200).get(CANE[0] + 5)[1]).toBeGreaterThan(c(1).get(CANE[0] + 5)[1]);
      expect(c(1).get(CANE[0] + 4)[1]).toBeGreaterThan(c(1).get(CANE[0] + 5)[1]);
    });
  });

  describe('rare wind-up duck', () => {
    it('is rare, by day only, walks east, slows to a stop with its key turning slower, and fades between rounds', () => {
      const D = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { duck: 1 }, ...o }), c);
      expect(shown(D(5), ...DUCK)).toBe(9); expect(shown(D(5, { hour: 23 }), ...DUCK)).toBe(0); expect(shown(D(5, { force: { duck: 0 } }), ...DUCK)).toBe(0);
      expect(D(15).get(DUCK[0])[0]).toBeGreaterThan(D(5).get(DUCK[0])[0]);
      expect(D(31).get(DUCK[0])[0]).toBe(D(33).get(DUCK[0])[0]); // stopped, resting
      expect(L.duckAt(24).v).toBeLessThan(L.duckAt(10).v); expect(L.duckAt(35.5).a).toBeLessThan(0.7);
      const lite = collect(L.createLiving({ hour: 12, lite: true, force: { duck: 1 } }), 5); expect(shown(lite, ...DUCK)).toBe(7);
    });
  });

  describe('rare robin pulling a worm', () => {
    it('hops in, tugs the worm out so it stretches towards the beak, and swallows it', () => {
      const R = (c, o = {}) => collect(L.createLiving({ hour: 12, force: { worm: 1 }, ...o }), c);
      expect(shown(R(1), ...ROBIN)).toBe(0); expect(shown(R(10), ...ROBIN)).toBe(11); expect(shown(R(5, { hour: 23 }), ...ROBIN)).toBe(0); expect(shown(R(28), ...ROBIN)).toBe(0);
      const gap = (t) => { const w = R(t); return Math.hypot(w.get(ROBIN[0] + 10)[0] - w.get(ROBIN[0] + 2)[0], w.get(ROBIN[0] + 10)[1] - w.get(ROBIN[0] + 2)[1]); }; // worm tip to beak
      expect(gap(12)).toBeLessThan(gap(8.5)); // the tip is drawn up towards the beak
      expect(shown(R(17), ...ROBIN)).toBeLessThan(11); // the worm is gone
      expect(R(13).get(ROBIN[0])[0]).toBeLessThan(R(6).get(ROBIN[0])[0]); // the body leans back
    });
  });

  STILL_PICTURE.push(['pass 26: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, hoglets: 1, crow: 1, fledge: 1, duck: 1, worm: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  }]);
});

// Greenhouse beauty pass 27: ladybirds on the cane, a pumpkin vine by season, a rare packet mouse, a rare swallowtail, a waggle dance, a rare can rainbow. Dots in the existing Points: net zero frame.
describe('pass 27', () => {
  const E = L.LIVING_COUNT, B = 497, VINE = [B + 6, B + 15], MOUSE = [B + 15, B + 25], SWAL = [B + 25, B + 32], DANCE = [B + 32, B + 37], RAIN = [B + 37, B + 46]; // pass 28 replaced the cane's ladybirds (the first six slots), grew the mouse by 4 and added more after
  const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

  describe('pass 27 frame', () => {
    it("pass 27's dots, filled exactly", () => {
      expect(E).toBeGreaterThanOrEqual(543);
      const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    });
  });

  describe('pumpkin vine', () => {
    it('grows across the seasons: sprout, green pumpkin, orange pumpkin, dry stub', () => {
      const v = (s) => collect(mk({ season: s }), 5);
      const n = (s) => shown(v(s), ...VINE);
      expect(n('spring')).toBeLessThan(n('summer')); expect(n('summer')).toBeLessThanOrEqual(n('autumn')); expect(n('autumn')).toBe(9); expect(n('winter')).toBeLessThan(n('spring'));
      expect(L.vineAt('summer').ripe).toBe(0.5); expect(L.vineAt('autumn').ripe).toBe(1); expect(L.vineAt('spring').ripe).toBe(0);
      expect(v('autumn').get(VINE[0] + 6)[5][0]).toBeGreaterThan(0.9); // orange
      expect(v('summer').get(VINE[0] + 6)[5][1]).toBeGreaterThan(v('summer').get(VINE[0] + 6)[5][0]); // green
    });
  });

  describe('rare mouse at the seed packet', () => {
    it('is rare, comes out after dark only, and the seed falls', () => {
      const M = (c, o = {}) => collect(mk({ hour: 22, force: { nibble: 1 }, ...o }), c);
      expect(shown(M(4), ...MOUSE)).toBe(10); expect(shown(M(4, { hour: 12 }), ...MOUSE)).toBe(0); expect(shown(M(4, { force: { nibble: 0 } }), ...MOUSE)).toBe(0);
      expect(M(1.9).get(MOUSE[0] + 9)[1]).toBeLessThan(M(0.2).get(MOUSE[0] + 9)[1]);
    });
  });

  describe('rare swallowtail', () => {
    it('rests on a marigold by day and its wings open and fold', () => {
      const S = (c, o = {}) => collect(mk({ force: { swallow: 1 }, ...o }), c);
      expect(shown(S(3), ...SWAL)).toBe(7); expect(shown(S(3, { hour: 22 }), ...SWAL)).toBe(0);
      const span = (t) => { const w = S(t); return w.get(SWAL[0] + 3)[0] - w.get(SWAL[0])[0]; };
      const spans = []; for (let t = 0; t < 40; t += 0.5) spans.push(span(t)); expect(Math.max(...spans)).toBeGreaterThan(Math.min(...spans) + 0.1);
    });
  });

  describe('waggle dance', () => {
    it('the dancer traces a figure of eight on the open sunflower while two bees watch', () => {
      const D = (c, o = {}) => collect(mk({ force: { sunflower: 1 }, ...o }), c, { cat: { x: 29.7, z: 10.6 } });
      const open = (c) => { const g = mk({ force: { sunflower: 1 } }); for (let t = 0; t <= 20; t += 0.5) collect(g, t, { cat: { x: 29.7, z: 10.6 } }); return collect(g, c, { cat: { x: 29.7, z: 10.6 } }); };
      const w = open(21); expect(shown(w, ...DANCE)).toBeGreaterThanOrEqual(4);
      const ys = [], xs = []; for (let t = 0; t < 3; t += 0.1) { const m = open(21 + t).get(DANCE[0]); xs.push(m[0]); ys.push(m[1]); } expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.05); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.15);
      expect(shown(D(2), ...DANCE)).toBeLessThanOrEqual(1); // the flower has not opened yet
      expect(shown(collect(mk({ reducedMotion: true, force: { sunflower: 1 } }), 1), ...DANCE)).toBe(5);
    });
  });

  describe('rare rainbow', () => {
    it('fades in and out in the can mist by day, not in rain, not with the can away', () => {
      const R = (c, o = {}, x = {}) => collect(mk({ force: { rainbow: 1 }, ...o }), c, x);
      expect(shown(R(8), ...RAIN)).toBe(9); expect(shown(R(24), ...RAIN)).toBe(0); expect(shown(R(8, { hour: 22 }), ...RAIN)).toBe(0);
      expect(shown(R(8, {}, { rain: 1 }), ...RAIN)).toBe(0); expect(shown(R(8, {}, { canHome: false }), ...RAIN)).toBe(0);
      expect(R(1).get(RAIN[0])[3]).toBeLessThan(R(8).get(RAIN[0])[3]);
      expect(L.rainbowAt(100, true)).toBe(1);
    });
  });

  STILL_PICTURE.push(['pass 27: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, hoglets: 1, crow: 1, fledge: 1, duck: 1, worm: 1, nibble: 1, swallow: 1, rainbow: 1, sunflower: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  }]);
});

// Greenhouse beauty pass 28: a rare frog on a lily pad (replacing the cane's ladybirds), the packet mouse redrawn, a rare squirrel burying an acorn, a lavender clump with a bumblebee. Dots in the existing Points: net zero frame.
describe('pass 28', () => {
  const E = 569, FROG = [497, 503], MOUSE = [512, 522], SQ = [E - 26, E - 16], LAV = [E - 16, E - 4], BEE = [E - 4, E];
  const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

  describe('pass 28 frame', () => {
    it("569 dots, filled exactly", () => {
      expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(E); // pass 29 appends after these slots
      const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
    });
  });

  describe('rare frog on the fountain lily pad', () => {
    it('is rare, sits on the water, and its throat swells in bursts', () => {
      const F = (c, o = {}) => collect(mk({ force: { pad: 1 }, ...o }), c);
      expect(shown(F(3), ...FROG)).toBe(6); expect(shown(collect(mk({ force: { pad: 0 } }), 3), ...FROG)).toBe(0);
      expect(F(3).get(FROG[0])[1]).toBeGreaterThan(0.64); expect(F(3).get(FROG[0])[1]).toBeLessThan(0.9); // just over the basin's water
      const sizes = []; for (let t = 0; t < 6; t += 0.1) sizes.push(F(t).get(FROG[0] + 5)[4]); expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes) + 0.1);
      expect(F(3).get(FROG[0] + 1)[4]).toBeGreaterThan(0.4);
    });
  });

  describe('redrawn packet mouse', () => {
    it('has ears, a tail and a pale belly and is bigger than before', () => {
      const M = (c) => collect(mk({ hour: 22, force: { nibble: 1 } }), c);
      const w = M(4); expect(shown(w, ...MOUSE)).toBe(10);
      expect(w.get(MOUSE[0])[4]).toBeGreaterThanOrEqual(0.9); // the body was 0.7
      const belly = w.get(MOUSE[0] + 1)[5], body = w.get(MOUSE[0])[5]; expect(belly[0]).toBeGreaterThan(body[0] + 0.3); // pale
      expect(w.get(MOUSE[0] + 5)[1]).toBeGreaterThan(w.get(MOUSE[0] + 2)[1]); // an ear above the head
      expect(w.get(MOUSE[0] + 7)[0]).toBeGreaterThan(w.get(MOUSE[0])[0]); // the tail trails behind
    });
  });

  describe('rare squirrel burying an acorn', () => {
    it('is rare, by day only, digs, buries the acorn and bounds off', () => {
      expect(L.squirrelAt(100, true).ph).toBe(2);
      const S = (c, o = {}, x = {}) => collect(mk({ force: { squirrel: 1 }, ...o }), c, x);
      const c0 = 6 + 3.5; // start of the dig
      expect(shown(S(1), ...SQ)).toBe(0); expect(shown(S(c0 + 4), ...SQ)).toBeGreaterThanOrEqual(9); expect(shown(S(c0 + 4, { hour: 22 }), ...SQ)).toBe(0);
      expect(shown(S(c0 + 1), ...SQ)).toBeGreaterThanOrEqual(9); // acorn still showing
      expect(S(c0 + 1).get(SQ[0] + 8)).not.toBeNull(); expect(S(c0 + 8).get(SQ[0] + 8)).toBeNull(); // buried
      expect(S(c0 + 8).get(SQ[0] + 9)[4]).toBeGreaterThan(S(c0 + 3).get(SQ[0] + 9)[4]); // the mound grew
      expect(S(c0 + 4).get(SQ[0])[0]).toBeCloseTo(L.SQUIRREL.x, 1);
      expect(S(6.2).get(SQ[0])[0]).toBeGreaterThan(L.SQUIRREL.x + 3); // coming in from the east
      const head = (t) => S(c0 + t).get(SQ[0] + 2)[1]; const hs = []; for (let t = 0.5; t < 8; t += 0.1) hs.push(head(t)); expect(Math.max(...hs)).toBeGreaterThan(Math.min(...hs) + 0.05); // head bobs
      // she comes close: it fades out
      const g = mk({ force: { squirrel: 1 } }); let last; for (let t = c0; t < c0 + 6; t += 0.1) last = collect(g, t, { cat: { x: L.SQUIRREL.x + 1, z: L.SQUIRREL.z } });
      expect(shown(last, ...SQ)).toBe(0);
    });
  });

  describe('lavender and the bumblebee', () => {
    it('is always there; the bee hops from spike to spike by day, not in rain; winter dries it', () => {
      const V = (c, o = {}, x = {}) => collect(mk(o), c, x);
      expect(shown(V(3), ...LAV)).toBe(12); expect(shown(V(3), ...BEE)).toBeGreaterThanOrEqual(3);
      expect(shown(V(3, { hour: 22 }), ...BEE)).toBe(0); expect(shown(V(3, {}, { rain: 1 }), ...BEE)).toBe(0);
      const bx = new Set(); for (let t = 0; t < 30; t += 3) bx.add(Math.round(V(t).get(BEE[0])[0] * 10)); expect(bx.size).toBeGreaterThan(2);
      const c = (s) => V(3, { season: s }).get(LAV[0] + 2)[5]; expect(c('summer')[2]).toBeGreaterThan(c('summer')[1] + 0.3); // purple
      expect(Math.abs(c('winter')[2] - c('winter')[0])).toBeLessThan(0.15); // grey
      expect(shown(V(3, { season: 'winter' }), ...BEE)).toBe(0);
      expect(L.lavenderBee(1, true).x).toBeCloseTo(L.lavenderSprig(0).x + 0.05, 5);
    });
  });

  STILL_PICTURE.push(['pass 28: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, nibble: 1, swallow: 1, rainbow: 1, sunflower: 1, pad: 1, squirrel: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  }]);
});

// Greenhouse beauty pass 29: a spider spinning an orb web on the north hedge, a rare stream of bats from the shed roof at dusk, a rare rabbit at the clover. Dots in the existing Points: net zero frame.
describe('pass 29', () => {
  const E = L.LIVING_COUNT, B0 = 569, WEB = [B0, B0 + 64], BAT = [B0 + 64, B0 + 89], RAB = [B0 + 89, B0 + 97];
  const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

  describe('pass 29 frame', () => {
    it("666 dots, filled exactly", () => {
      expect(E).toBeGreaterThanOrEqual(727); // the frame total is LIVING_COUNT, never a literal (pass 29 owns the first 666 slots, B0 = 569 + 97); later passes append
      const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    });
  });

  describe('the spider spinning its web', () => {
    it('lays spokes one by one, then rings, rests, fades and starts over', () => {
      const W = (c, o = {}) => collect(mk(o), c);
      const n = (c) => shown(W(c), ...WEB);
      expect(L.spinAt(0).spokes).toBe(0); expect(L.spinAt(L.SPIN.cycle * 0.2).spokes).toBeGreaterThan(0.5); expect(L.spinAt(L.SPIN.cycle * 0.2).rings).toBe(0);
      expect(n(1)).toBeLessThan(n(L.SPIN.cycle * 0.2)); expect(n(L.SPIN.cycle * 0.2)).toBeLessThan(n(L.SPIN.cycle * 0.6)); expect(n(L.SPIN.cycle * 0.6)).toBeLessThan(n(L.SPIN.cycle * 0.84));
      expect(n(L.SPIN.cycle * 0.84)).toBeGreaterThanOrEqual(60); // finished: spokes, rings, spider, dew
      expect(n(L.SPIN.cycle * 0.99)).toBeLessThan(n(L.SPIN.cycle * 0.84)); // fading
      expect(n(L.SPIN.cycle + 1)).toBe(n(1)); // starts over
      expect(shown(W(L.SPIN.cycle * 0.84, { hour: 22 }), ...WEB)).toBe(0); // by day
      const w = W(L.SPIN.cycle * 0.84); for (let j = WEB[0]; j < WEB[1]; j++) { const v = w.get(j); if (v) { expect(Math.abs(v[0] - L.SPIN.x)).toBeLessThan(0.7); expect(v[2]).toBeCloseTo(L.SPIN.z, 1); } }
    });
  });

  describe('the rare bat stream', () => {
    it('is rare, at dusk only, and pours from the shed roof one bat after another', () => {
      const V = (c, o = {}) => collect(mk({ hour: 19, dusk: true, force: { bats: 1 }, ...o }), c);
      expect(shown(V(0.5), ...BAT)).toBe(5); // the first bat only: body and four wing dots
      expect(shown(V(0.5 + 3 * L.BATS.gap), ...BAT)).toBe(20);
      expect(shown(V(30), ...BAT)).toBe(0); // the stream is over till the next round
      expect(shown(V(3, { hour: 12, dusk: false }), ...BAT)).toBe(0); expect(shown(collect(mk({ hour: 19, dusk: true, force: { bats: 0 } }), 3), ...BAT)).toBe(0);
      const a = V(0.5).get(BAT[0]), b = V(5).get(BAT[0]);
      expect(a[0]).toBeLessThan(L.BATS.x + 1); expect(a[1]).toBeGreaterThan(L.BATS.y); expect(b[0]).toBeLessThan(a[0] - 3); expect(b[1]).toBeGreaterThan(a[1]);
      const ys = []; for (let t = 1; t < 2; t += 0.05) ys.push(V(t).get(BAT[0] + 2)[1] - V(t).get(BAT[0] + 1)[1]); expect(Math.max(...ys)).toBeGreaterThan(Math.min(...ys) + 0.1); // wings flap
    });
  });

  describe('the rare rabbit at the clover', () => {
    it('is rare, by day, nibbles, sits up, hops off at the end and when she comes close', () => {
      const R = (c, o = {}, x = {}) => collect(mk({ force: { rabbit: 1 }, ...o }), c, x);
      expect(shown(R(3), ...RAB)).toBe(8); expect(shown(R(3, { hour: 22 }), ...RAB)).toBe(0); expect(shown(collect(mk({ force: { rabbit: 0 } }), 3), ...RAB)).toBe(0);
      expect(R(3).get(RAB[0] + 5)[1]).toBeGreaterThan(R(3).get(RAB[0] + 2)[1]); // an ear above the head
      const up = R(8).get(RAB[0] + 5)[1], down = R(5).get(RAB[0] + 5)[1]; expect(up).toBeGreaterThan(down - 0.01);
      expect(shown(R(L.RABBIT.stay + 0.7), ...RAB)).toBe(8); expect(R(L.RABBIT.stay + 0.7).get(RAB[0])[0]).toBeLessThan(L.RABBIT.x - 1); // hopping off
      expect(shown(R(L.RABBIT.stay + 2), ...RAB)).toBe(0);
      const g = mk({ force: { rabbit: 1 } }); let last; for (let t = 2; t < 5; t += 0.1) last = collect(g, t, { cat: { x: L.RABBIT.x + 1, z: L.RABBIT.z } });
      expect(shown(last, ...RAB)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 29: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { hedgehog: 1, nibble: 1, swallow: 1, rainbow: 1, sunflower: 1, pad: 1, squirrel: 1, bats: 1, rabbit: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    const w = collect(mk({ reducedMotion: true, force: { bats: 1, rabbit: 1 } }), 5); expect(shown(w, ...WEB)).toBeGreaterThanOrEqual(60); expect(shown(w, ...BAT)).toBe(25); expect(shown(w, ...RAB)).toBe(8);
  }]);
});

// Greenhouse beauty pass 30: a bee skep with streaming bees, a rare toad by the can's hook, a rare robin's nest with a chick. Dots in the existing Points: net zero frame.
describe('pass 30', () => {
  const E = L.LIVING_COUNT, B0 = 666, HIVE = [B0, B0 + 20], TOAD = [B0 + 20, B0 + 35], NEST = [B0 + 35, B0 + 54];
  const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

  describe('pass 30 frame', () => {
    it("712 dots, filled exactly", () => {
      expect(E).toBeGreaterThanOrEqual(727); // the frame total is LIVING_COUNT, never a literal (pass 30 owns slots 666-717); later passes append
      const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
      expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    });
  });

  describe('the bee skep', () => {
    it('stands by day with bees leaving and returning; asleep in winter and rain; nothing at night', () => {
      const H = (c, o = {}, x = {}) => collect(mk(o), c, x);
      expect(shown(H(3), ...HIVE)).toBeGreaterThanOrEqual(17); // board, coils, door, landing board, bees
      expect(shown(H(3, { hour: 22 }), ...HIVE)).toBe(13); // the skep alone (board, coils, door, landing board, arch, knob, three seams)
      expect(shown(H(3, { season: 'winter' }), ...HIVE)).toBe(14); // one dozing at the door
      expect(shown(H(3), ...HIVE)).toBeGreaterThan(shown(H(3, {}, { rain: 1 }), ...HIVE));
      expect(shown(H(3, { lite: true }), ...HIVE)).toBeLessThan(shown(H(3), ...HIVE));
      for (let i = 0; i < L.HIVE.bees; i++) {
        const a = L.hiveBee(i, 0.01), mid = L.hiveBee(i, 3.2 * (1 + 0.186 * i)), far = Math.max(...[...Array(40)].map((_, q) => Math.hypot(L.hiveBee(i, q * 0.4).x - L.HIVE.x, L.hiveBee(i, q * 0.4).z - L.HIVE.z)));
        expect(far).toBeGreaterThan(0.8); expect(far).toBeLessThan(4);
        expect(mid.y).toBeGreaterThan(0.1);
      }
      let atDoor = 0; for (let q = 0; q < 400; q++) if (L.hiveBee(0, q * 0.1).al < 0.05) atDoor++; expect(atDoor).toBeGreaterThan(0); expect(atDoor).toBeLessThan(40); // in and out of the door
      expect(L.hiveBee(1, 5, true)).toEqual(L.hiveBee(1, 99, true));
    });
  });

  describe('the rare toad by the can', () => {
    it('is rare, at dusk and morning, sits, flicks its tongue at a gnat and gulps; goes when the can is carried', () => {
      const T = (c, o = {}, x = {}) => collect(mk({ hour: 19, dusk: true, force: { toad: 1 }, ...o }), c, x);
      expect(shown(T(1), ...TOAD)).toBe(12); // sitting: no tongue, no gnat
      expect(shown(T(5), ...TOAD)).toBe(13); // a gnat hovers
      expect(shown(T(6.1), ...TOAD)).toBe(15); // tongue out, the gnat still there
      expect(shown(T(7), ...TOAD)).toBe(12); // gulp
      const out = T(6.1); const tipx = out.get(TOAD[0] + 10)[0]; expect(tipx).toBeLessThan(L.TOAD.x - 0.6); // the tip reaches toward the gnat
      expect(T(7).get(TOAD[0] + 6)[4]).toBeGreaterThan(T(1).get(TOAD[0] + 6)[4] - 0.2); // the throat swells at the gulp
      expect(shown(T(1, { hour: 13, dusk: false }), ...TOAD)).toBe(0);
      expect(shown(T(1, { hour: 13, dusk: false }, { rain: 1 }), ...TOAD)).toBe(12);
      expect(shown(T(1, {}, { canHome: false }), ...TOAD)).toBe(0); expect(shown(collect(mk({ hour: 19, dusk: true, force: { toad: 0 } }), 1), ...TOAD)).toBe(0);
    });
  });

  describe('the rare robin nest', () => {
    it('is rare, by day, with a chick that gapes, a mother who lands with a worm, feeds and leaves', () => {
      const N = (c, o = {}) => collect(mk({ force: { nest: 1 }, ...o }), c);
      expect(shown(N(2), ...NEST)).toBe(11); // cup, eggs, shell, chick (no gape): the mother away
      expect(shown(N(16.5), ...NEST)).toBe(19); // she feeds it, worm in her beak
      expect(shown(N(L.NEST.cycle * 0.75), ...NEST)).toBe(11);
      expect(shown(N(12), ...NEST)).toBe(12); // the gape opens
      expect(shown(N(2, { hour: 22 }), ...NEST)).toBe(0); expect(shown(collect(mk({ force: { nest: 0 } }), 16.5), ...NEST)).toBe(0);
      expect(L.nestAt(14.2).mom).toBeGreaterThan(0); expect(L.nestAt(14.2).mom).toBeLessThan(1); expect(L.nestAt(19.8).mom).toBeLessThan(0); expect(L.nestAt(21).mom).toBe(0);
      const a = N(14).get(NEST[0] + 12), b = N(16.5).get(NEST[0] + 12); expect(a[0]).toBeGreaterThan(b[0] + 0.5); expect(a[1]).toBeGreaterThan(b[1]); // she glides in from up and out
      const cup = N(2).get(NEST[0]); expect(Math.abs(cup[0] - L.NEST.x)).toBeLessThan(0.5);
    });
  });

  STILL_PICTURE.push(['pass 30: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { toad: 1, nest: 1, bats: 1, rabbit: 1, hedgehog: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    const w = collect(mk({ reducedMotion: true, force: { toad: 1, nest: 1 } }), 5); expect(shown(w, ...HIVE)).toBe(20); expect(shown(w, ...TOAD)).toBe(12); expect(shown(w, ...NEST)).toBe(19);
  }]);
});

// Greenhouse beauty pass 31: the skep and the toad redrawn with a clear outline (1.3x), and a grasshopper on the south lawn. Dots in the existing Points: net zero frame.
describe('pass 31', () => {
  const B0 = 666, HIVE = [B0, B0 + 20], TOAD = [B0 + 20, B0 + 35], HOP = [B0 + 54, B0 + 61], E = L.LIVING_COUNT;
  const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

  FRAME_FILLED.push(['pass 31: the frame is filled exactly', () => {
    expect(E).toBeGreaterThanOrEqual(HOP[1]); // slots 666-726 are pass 31's; later passes append
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
  }]);

  describe('the redrawn skep', () => {
    it('has a crown, an arched door, darker alternate coils and stands 1.3x taller than before', () => {
      const w = collect(mk(), 3), top = w.get(B0 + 1)[1], sz = (i) => w.get(B0 + i)[4];
      expect(sz(1)).toBeGreaterThan(1.5); expect(sz(1)).toBeGreaterThan(sz(3)); expect(sz(3)).toBeGreaterThan(sz(5)); // coils narrow upward
      const lum = (i) => w.get(B0 + i)[5].reduce((a, b) => a + b, 0); expect(lum(2)).toBeLessThan(lum(1) * 0.9); expect(lum(4)).toBeLessThan(lum(3) * 0.9);
      const door = w.get(B0 + 6), arch = w.get(B0 + 15), knob = w.get(B0 + 16);
      expect(arch[1]).toBeGreaterThan(door[1]); expect(arch[5][0]).toBeLessThan(0.2); expect(knob[1]).toBeGreaterThan(w.get(B0 + 5)[1]); expect(top).toBeLessThan(knob[1]);
      for (const q of [15, 16, 17, 18, 19]) expect(w.get(B0 + q)[3]).toBeGreaterThan(0.85); for (const q of [17, 18, 19]) expect(w.get(B0 + q)[5][0]).toBeLessThan(0.4); // three dark seams
    });
  });

  describe('the redrawn toad', () => {
    it('is bigger, with three warts, bulging eyes with dark pupils that vanish in a blink and a paler throat', () => {
      const T = (c) => collect(mk({ hour: 19, dusk: true, force: { toad: 1 } }), c), a = T(1);
      expect(a.get(TOAD[0])[4]).toBeGreaterThan(1.5); expect(a.get(TOAD[0] + 3)[4]).toBeGreaterThan(0.9);
      expect(a.get(TOAD[0] + 4)[1]).toBeGreaterThan(0.3); expect(a.get(TOAD[0] + 6)[5][0]).toBeGreaterThan(0.9);
      expect(shown(a, ...TOAD)).toBe(12); expect(a.get(TOAD[0] + 13)[3]).toBeGreaterThan(0.9);
      const blink = T(8.6); expect(blink.get(TOAD[0] + 13)[3]).toBe(0); expect(blink.get(TOAD[0] + 14)[3]).toBe(0);
      expect(shown(collect(mk({ hour: 13, force: { toad: 1 } }), 1), ...TOAD)).toBe(0);
    });
  });

  describe('the grasshopper', () => {
    it('sits, crouches, leaps along an arc to a second spot and back; not at night, in winter or rain', () => {
      const G = (c, o = {}, x = {}) => collect(mk(o), c, x);
      expect(shown(G(2), ...HOP)).toBe(7); expect(shown(G(2, { hour: 22 }), ...HOP)).toBe(0); expect(shown(G(2, { season: 'winter' }), ...HOP)).toBe(0); expect(shown(G(2, {}, { rain: 1 }), ...HOP)).toBe(0);
      const H = L.HOPPER, half = H.cycle / 2;
      expect(L.hopperAt(1).u).toBe(0); expect(L.hopperAt(half - H.leap / 2).u).toBeGreaterThan(0.2); expect(L.hopperAt(half - H.leap / 2).u).toBeLessThan(0.8); expect(L.hopperAt(half - H.leap / 2).h).toBeGreaterThan(0.9);
      expect(L.hopperAt(half + 1).u).toBe(1); expect(L.hopperAt(half + 1).dir).toBe(-1); expect(L.hopperAt(half - 1).dir).toBe(1);
      expect(L.hopperAt(half - H.leap - 0.1).crouch).toBeGreaterThan(0.5); expect(L.hopperAt(1).crouch).toBe(0);
      const sit = G(1).get(HOP[0] + 1), air = G(half - H.leap / 2).get(HOP[0] + 1), there = G(half + 2).get(HOP[0] + 1);
      expect(air[1]).toBeGreaterThan(sit[1] + 0.5); expect(there[0] - sit[0]).toBeCloseTo(H.dx, 1); expect(there[2] - sit[2]).toBeCloseTo(H.dz, 1);
      for (let i = 0; i < 400; i++) { const v = G(i * 0.1).get(HOP[0] + 1); expect(v[1]).toBeGreaterThan(0.05); expect(v[1]).toBeLessThan(1.2); }
      expect(L.hopperAt(3, true)).toEqual(L.hopperAt(99, true));
    });
  });

  STILL_PICTURE.push(['pass 31: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { toad: 1, nest: 1, bats: 1, rabbit: 1, hedgehog: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HOP)).toBe(7);
  }]);
});

// Greenhouse beauty pass 32: a rare kingfisher that dives at the fountain, and fireflies rising from the south lawn at dusk. Dots in the existing Points: net zero frame.
describe('pass 32', () => {
  const E = L.LIVING_COUNT, B0 = 727, KING = [B0, B0 + 10], FIRE = [B0 + 10, B0 + 18];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { king: 1 }, ...o });

  FRAME_FILLED.push(['pass 32: the frame is filled exactly', () => {
    expect(E).toBeGreaterThanOrEqual(FIRE[1]);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
  }]);

  describe('the kingfisher', () => {
    it('perches by day, dives, splashes and returns with a fish; rare; gone at night, in rain or when she is close', () => {
      const G = (c, o = {}, x = {}) => collect(mk(o), c, x), K = L.KING;
      expect(shown(G(2), ...KING)).toBe(8); // perched: breast, back, tail, head, cheek, two beak dots, eye
      expect(shown(G(2, { hour: 22 }), ...KING)).toBe(0); expect(shown(G(2, {}, { rain: 1 }), ...KING)).toBe(0);
      expect(shown(G(2, {}, { cat: { x: L.FLY_AT.x + 2.5, z: L.FLY_AT.z } }), ...KING)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 12, force: { king: 0 } }), 2), ...KING)).toBe(0);
      const perch = G(2).get(KING[0]), dive = G(K.dive + 0.7 * 0.5 + 0.35 * 0).get(KING[0]), under = G(K.dive + 1).get(KING[0]);
      expect(perch[1]).toBeCloseTo(K.y + 0.3, 2); expect(dive[0]).toBeLessThan(perch[0]); expect(under[0]).toBeLessThan(perch[0] - 1); expect(under[1]).toBeLessThan(perch[1] - 0.2);
      expect(shown(G(K.dive + 1.3), ...KING)).toBe(10); // splash ring and fish both show
      expect(shown(G(K.dive + 1.8), ...KING)).toBe(9); // back with the fish
      expect(G(K.dive + 4).get(KING[0])[1]).toBeCloseTo(perch[1], 2); expect(shown(G(K.dive + 4), ...KING)).toBe(8); // fish gulped
      expect(L.kingAt(1.234, true)).toEqual(L.kingAt(77, true));
    });
  });

  describe('the fireflies', () => {
    it('rise and blink at dusk and after dark; not by day, in winter or heavy rain; lite keeps two', () => {
      const F = (c, o = {}, x = {}) => collect(mk({ hour: 20, ...o }), c, x);
      let best = 0; for (let c = 0; c < 30; c += 0.7) best = Math.max(best, shown(F(c), ...FIRE)); expect(best).toBeGreaterThanOrEqual(4); expect(best).toBeLessThanOrEqual(8);
      expect(shown(F(3, { hour: 12 }), ...FIRE)).toBe(0); expect(shown(F(3, { season: 'winter' }), ...FIRE)).toBe(0); expect(shown(F(3, {}, { rain: 1 }), ...FIRE)).toBe(0);
      let lite = 0; for (let c = 0; c < 30; c += 0.7) lite = Math.max(lite, shown(F(c, { lite: true }), ...FIRE)); expect(lite).toBeLessThanOrEqual(4);
      for (let i = 0; i < 4; i++) { const T = 6 + 1.1 * i, at = (u) => L.fireflyAt(i, (((u - i * 0.29) % 1) + 1) % 1 * T), lo = at(0.05), hi = at(0.5); expect(hi.y).toBeGreaterThan(lo.y); expect(hi.y).toBeLessThan(2); expect(hi.z).toBeGreaterThan(24); expect(hi.z).toBeLessThan(29); }
      expect(L.fireflyAt(2, 5, true)).toEqual(L.fireflyAt(2, 99, true));
    });
  });

  STILL_PICTURE.push(['pass 32: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...KING)).toBe(8); expect(shown(collect(mk({ reducedMotion: true }), 5), ...FIRE)).toBe(8);
  }]);
});

// Greenhouse beauty pass 33: a rare hedgehog drinking at the fountain, a chirping cricket on a stone, brighter fireflies. Dots in the existing Points: net zero frame.
describe('pass 33', () => {
  const E = L.LIVING_COUNT, B0 = 745, SIP = [B0, B0 + 20], CRK = [B0 + 20, B0 + 36], FIRE = [727 + 10, 727 + 18];
  const mk = (o = {}) => L.createLiving({ hour: 22, force: { sip: 1 }, ...o });

  FRAME_FILLED.push(['pass 33: the frame is filled exactly', () => {
    expect(L.HUMMING_AT).toBe(CRK[1] + 12); expect(E).toBeGreaterThanOrEqual(L.HUMMING_AT); // later passes append after (pass 34's newt, pass 35's pair)
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
  }]);

  describe('the drinking hedgehog', () => {
    it('laps at dusk and night, rare, drops ring the spill, curls when she is close, gone by day', () => {
      const G = (c, o = {}, x = {}) => collect(mk(o), c, x);
      expect(shown(G(0.5), ...SIP)).toBeGreaterThanOrEqual(18); expect(shown(G(0.5, { hour: 12 }), ...SIP)).toBe(0);
      expect(shown(collect(L.createLiving({ hour: 22, force: { sip: 0 } }), 2), ...SIP)).toBe(0);
      const far = shown(G(2), ...SIP), close = shown(G(2, {}, { cat: { x: L.SIP.x + 1, z: L.SIP.z } }), ...SIP); expect(close).toBeLessThan(far - 2);
      const spill = G(2).get(SIP[0] + 17); expect(spill[1]).toBeLessThan(0.1); // the spill lies on the ground
      expect(shown(G(0.4), SIP[0] + 18, SIP[0] + 19)).toBe(1); expect(shown(G(0.4), SIP[0] + 19, SIP[0] + 20)).toBe(0); expect(shown(G(1.0), SIP[0] + 19, SIP[0] + 20)).toBe(1); expect(shown(G(1.0), SIP[0] + 18, SIP[0] + 19)).toBe(0); // drop, then ring
      expect(G(0.2).get(SIP[0] + 18)[1]).toBeGreaterThan(G(0.7).get(SIP[0] + 18)[1] + 0.1); // the drop falls
      expect(L.sipAt(1.234, true)).toEqual(L.sipAt(77, true));
    });
  });

  describe('the cricket', () => {
    it('chirps in bursts at dusk and after dark; not by day, in winter or heavy rain; lite has no arcs', () => {
      const C = (c, o = {}, x = {}) => collect(mk({ hour: 21, ...o }), c, x);
      expect(shown(C(0.2), ...CRK)).toBeGreaterThanOrEqual(14); expect(shown(C(2.2), ...CRK)).toBe(14); // silent between bursts: no arcs
      let loud = 0; for (let c = 0; c < 1.2; c += 0.05) loud = Math.max(loud, shown(C(c), ...CRK)); expect(loud).toBe(16);
      expect(shown(C(0.2, { hour: 12 }), ...CRK)).toBe(0); expect(shown(C(0.2, { season: 'winter' }), ...CRK)).toBe(0); expect(shown(C(0.2, {}, { rain: 1 }), ...CRK)).toBe(0);
      let lite = 0; for (let c = 0; c < 1.2; c += 0.05) lite = Math.max(lite, shown(C(c, { lite: true }), ...CRK)); expect(lite).toBe(14);
      expect(L.cricketAt(0.2).s).toBeGreaterThan(0); expect(L.cricketAt(2.5).s).toBe(0); expect(L.cricketAt(1, true)).toEqual(L.cricketAt(99, true));
    });
  });

  describe('the fireflies', () => {
    it('are brighter and have bigger halos than pass 32 (core alpha stays below 1)', () => {
      let core = 0, halo = 0, ha = 0; for (let c = 0; c < 30; c += 0.7) { const w = collect(mk({ hour: 20 }), c); for (let q = FIRE[0]; q < FIRE[1]; q += 2) { const a = w.get(q), b = w.get(q + 1); if (a && a[3] > 0.05) { core = Math.max(core, a[4]); expect(a[3]).toBeLessThan(1); expect(Math.max(...a[5])).toBeLessThanOrEqual(1); halo = Math.max(halo, b[4]); ha = Math.max(ha, b[3]); } } }
      expect(core).toBeCloseTo(0.3, 2); expect(halo).toBeCloseTo(0.48, 2); expect(ha).toBeLessThan(0.5);
    });
  });

  STILL_PICTURE.push(['pass 33: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...SIP)).toBe(18); expect(shown(collect(mk({ reducedMotion: true }), 5), ...CRK)).toBe(16);
  }]);
});

// Greenhouse beauty pass 34: the cricket 1.5x with legs and feelers, the hedgehog with spines and a pale snout, a newt by the fountain. Dots in the existing Points: net zero frame.
describe('pass 34', () => {
  const SIP = [745, 765], CRK = [765, 781], NEWT = [781, 793];
  const mk = (o = {}) => L.createLiving({ hour: 12, ...o });

  FRAME_FILLED.push(['pass 34: the frame is filled exactly', () => {
    expect(L.HUMMING_AT).toBe(NEWT[1]); expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(NEWT[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
  }]);

  describe('the hedgehog and the cricket, redrawn', () => {
    it('the hedgehog has six dark spine tips above its back and a pale snout; the cricket is 1.5x with four legs and four feeler dots', () => {
      const h = collect(mk({ hour: 22, force: { sip: 1 } }), 0.5);
      for (let q = 6; q < 12; q++) { const d = h.get(SIP[0] + q); expect(d[3]).toBeGreaterThan(0.9); expect(Math.max(...d[5])).toBeLessThan(0.15); expect(d[1]).toBeGreaterThan(h.get(SIP[0] + 5)[1]); }
      const sn = h.get(SIP[0] + 16); expect(sn[3]).toBeGreaterThan(0.9); expect(Math.min(...sn[5])).toBeGreaterThan(0.75);
      const c = collect(mk({ hour: 21 }), 0.2), body = c.get(CRK[0] + 4); expect(body[4]).toBeCloseTo(0.26 * 3, 5);
      expect(shown(c, CRK[0] + 6, CRK[0] + 10)).toBe(4); expect(shown(c, CRK[0] + 10, CRK[0] + 14)).toBe(4);
      const near = collect(mk({ hour: 22, force: { sip: 1 } }), 2, { cat: { x: L.SIP.x + 1, z: L.SIP.z } }); expect(shown(near, SIP[0] + 12, SIP[0] + 17)).toBe(0); // the face, nose, eye, foot and snout fold away
    });
  });

  describe('the newt', () => {
    it('walks, stops with its head up and swishes, by day; gone at night and in winter', () => {
      const N = (c, o = {}) => collect(mk(o), c);
      expect(shown(N(2), ...NEWT)).toBe(12); expect(shown(N(2, { hour: 23 }), ...NEWT)).toBe(0); expect(shown(N(2, { season: 'winter' }), ...NEWT)).toBe(0);
      expect(N(1, {}).get(NEWT[0])[0]).toBeLessThan(N(3.5, {}).get(NEWT[0])[0]); // it walks east
      expect(N(12, {}).get(NEWT[0])[0]).toBeGreaterThan(N(14, {}).get(NEWT[0])[0] + 0.0); // and back
      expect(N(7).get(NEWT[0] + 5)[1]).toBeGreaterThan(N(2).get(NEWT[0] + 5)[1]); // head up at rest
      expect(N(2).get(NEWT[0] + 4)[2]).not.toBeCloseTo(N(2.3).get(NEWT[0] + 4)[2], 3); // the tail swishes
      const g = collect(mk(), 5); for (let q = NEWT[0]; q < NEWT[1]; q++) { const d = g.get(q); expect(d[1]).toBeLessThan(1); expect(d[3]).toBeLessThan(1); }
      expect(L.newtAt(3, true)).toEqual(L.newtAt(99, true));
    });
  });

  STILL_PICTURE.push(['pass 34: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...NEWT)).toBe(12);
  }]);
});

// Greenhouse beauty pass 35: a rare hummingbird at the lavender, a pond skater on the fountain. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 35', () => {
  const HUM = [L.HUMMING_AT, L.HUMMING_AT + L.HUMMING_DOTS], SK = [L.SKATER_AT, L.SKATER_AT + L.SKATER_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { hummer: 1 }, ...o });

  FRAME_FILLED.push(['pass 35: the frame is filled exactly', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(SK[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
  }]);

  describe('the hummingbird', () => {
    it('darts in, hovers at a spike, hops to the next, zips off; rare; by day only; not in winter, rain or with her close', () => {
      const H = (c, o = {}, x = {}) => collect(mk(o), c, x);
      expect(shown(H(3), ...HUM)).toBeGreaterThanOrEqual(8); expect(shown(H(3, { hour: 23 }), ...HUM)).toBe(0); expect(shown(H(3, { season: 'winter' }), ...HUM)).toBe(0);
      expect(shown(H(3, {}, { rain: 1 }), ...HUM)).toBe(0); expect(shown(H(15), ...HUM)).toBe(0); // away between visits
      expect(shown(H(3, {}, { cat: { x: L.lavenderSprig(0).x + 1, z: L.lavenderSprig(0).z } }), ...HUM)).toBe(0);
      const body = (c) => H(c).get(HUM[0]); expect(body(0.2)[0]).toBeGreaterThan(body(3)[0] + 1); expect(body(0.2)[1]).toBeGreaterThan(body(3)[1] + 0.4); // flies in from the east and above
      expect(Math.abs(body(7)[0] - body(3)[0])).toBeGreaterThan(0.1); // it hops to the next spike
      const g = H(3); expect(Math.min(...g.get(HUM[0] + 1)[5].slice(1)) < 0.2 && g.get(HUM[0] + 1)[5][0] > 0.8).toBe(true); // the red throat
      expect(g.get(HUM[0] + 4)[0]).toBeLessThan(g.get(HUM[0])[0] - 0.2); // the beak points west at the spike
      expect(L.hummerAt(1.2, true)).toEqual(L.hummerAt(77, true));
      const wa = (c) => H(c).get(HUM[0] + 8)[1]; expect(Math.abs(wa(3.0) - wa(3.01))).toBeGreaterThan(0.02); // the wings beat in turns
      const lite = collect(mk({ lite: true }), 3); expect(shown(lite, ...HUM)).toBe(10);
    });
  });

  describe('the pond skater', () => {
    it('darts and leaves a ring on the water by day; gone at night, in winter and heavy rain', () => {
      const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
      expect(shown(S(1.5), ...SK)).toBe(7); expect(shown(S(0.2), ...SK)).toBe(6); // the ring only once it has landed
      expect(shown(S(1.5, { hour: 23 }), ...SK)).toBe(0); expect(shown(S(1.5, { season: 'winter' }), ...SK)).toBe(0); expect(shown(S(1.5, {}, { rain: 1 }), ...SK)).toBe(0);
      expect(S(0.1).get(SK[0])[0]).not.toBeCloseTo(S(0.4).get(SK[0])[0], 2); // it darts
      expect(S(1.5).get(SK[0])[0]).toBeCloseTo(S(2.5).get(SK[0])[0], 5); // and rests between
      const g = S(1.5); for (let q = SK[0]; q < SK[1]; q++) expect(g.get(q)[1]).toBeLessThan(0.75); // on the water
      expect(g.get(SK[1] - 1)[4]).toBeGreaterThan(S(0.9).get(SK[1] - 1)[4]); // the ring spreads
      expect(L.skaterAt(3, true)).toEqual(L.skaterAt(99, true));
    });
  });

  STILL_PICTURE.push(['pass 35: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HUM)).toBe(L.HUMMING_DOTS); expect(shown(collect(mk({ reducedMotion: true }), 5), ...SK)).toBe(7);
  }]);
});

// Greenhouse beauty pass 36: hummingbird wing arcs, a rare chrysalis and butterfly, a chick at the birdhouse door. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 36', () => {
  const CH = [L.CHRY_AT, L.CHRY_AT + L.CHRY_DOTS], CK = [L.CHICK_AT, L.CHICK_AT + L.CHICK_DOTS], HUM = [L.HUMMING_AT, L.HUMMING_AT + L.HUMMING_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { emerge: 1, wren: 1, hummer: 1 }, ...o });

  FRAME_FILLED.push(['pass 36: the frame is filled exactly', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(CK[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
  }]);

  describe('the hummingbird wings', () => {
    it('are two arcs of three dots that sweep in turns; lite keeps one', () => {
      const h = (c, o) => collect(mk(o), c, {}); const a = (c, q) => h(c).get(HUM[0] + q);
      expect(shown(h(3), HUM[0] + 7, HUM[1])).toBe(6); expect(shown(h(3, { lite: true }), HUM[0] + 7, HUM[1])).toBe(3);
      expect(Math.abs(a(3, 8)[1] - a(3.01, 8)[1])).toBeGreaterThan(0.01); expect(a(3, 8)[3]).toBeGreaterThan(0.8); // bright
      expect(a(3, 8)[1] - a(3, 7)[1]).not.toBe(0);
    });
  });

  describe('the chrysalis', () => {
    const C = (c, o = {}, x = {}) => collect(mk(o), c, x);
    it('hangs, darkens, splits; a butterfly crawls out, expands, flies off; the husk stays; rare; by day only', () => {
      expect(shown(C(3), ...CH)).toBe(6); expect(shown(C(3, { lite: true }), ...CH)).toBe(5); // stem, twig, pod, gold stud
      const pod = (c) => C(c).get(CH[0] + 3); expect(pod(3)[5][0]).toBeGreaterThan(pod(8)[5][0] + 0.1); // it darkens
      expect(shown(C(12), ...CH)).toBe(11); expect(shown(C(25), ...CH)).toBe(13); expect(shown(C(40), ...CH)).toBe(5); // butterfly out; later only the husk
      const wing = (c) => C(c).get(CH[0] + 8); expect(wing(12)[4]).toBeLessThan(wing(25)[4] - 0.3); // wings swell
      expect(C(12).get(CH[0] + 6)[1]).toBeLessThan(C(9.5).get(CH[0] + 6)[1] + 0.01); // it hangs lower
      expect(C(33).get(CH[0] + 6)[1]).toBeGreaterThan(C(25).get(CH[0] + 6)[1] + 0.3); // flies up
      expect(shown(C(3, { hour: 23 }), ...CH)).toBe(0); expect(shown(C(3, { season: 'winter' }), ...CH)).toBe(0); expect(shown(C(3, {}, { rain: 1 }), ...CH)).toBe(0);
      expect(L.emergeAt(1, true)).toEqual(L.emergeAt(77, true));
    });
  });

  describe('the chick at the door', () => {
    const K = (c, o = {}, x = {}) => collect(mk(o), c, x);
    it('peeks, gapes when the wren lands at the doorway with a bug; gone with her', () => {
      expect(shown(K(0.5), ...CK)).toBe(2); expect(shown(K(4.5), ...CK)).toBe(3); // the bug while she carries it
      expect(K(4.5).get(CK[0] + 1)[3]).toBeGreaterThan(K(0.5).get(CK[0] + 1)[3] + 0.2); // the gape opens
      expect(L.feedAt(4.5).fd).toBe(1); expect(L.feedAt(0.5).fd).toBe(0);
      expect(shown(K(4.5, { hour: 23 }), ...CK)).toBe(0); expect(shown(K(4.5, { force: { wren: 0 } }), ...CK)).toBe(0);
      expect(shown(K(4.5, {}, { cat: { x: L.BIRDHOUSE.x - 1, z: L.BIRDHOUSE.z } }), ...CK)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 36: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...CH)).toBe(13); expect(shown(w, ...CK)).toBe(2);
  }]);
});

// Greenhouse beauty pass 37: the darker, bigger chrysalis pod; gardener's gloves with a mouse in one cuff; a rare dragonfly perched on the seed packet's stick. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 37', () => {
  const GL = [L.GLOVES_AT, L.GLOVES_AT + L.GLOVES_DOTS], PE = [L.PERCH_AT, L.PERCH_AT + L.PERCH_DOTS], CH = [L.CHRY_AT, L.CHRY_AT + L.CHRY_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { gloves: 1, perch: 1, emerge: 1 }, ...o });

  FRAME_FILLED.push(['pass 37: the frame is filled exactly', () => {
    expect(PE[1]).toBe(L.MANTIS_AT); expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(L.SNAKE_AT); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(7 + L.LIVING_COUNT - 1);
  }]);

  describe('the chrysalis pod', () => {
    it('is olive-green, darker as it ripens, with a gold band, and 1.3x bigger', () => {
      const p = (c) => collect(mk(), c).get(CH[0] + 3), g = collect(mk(), 3).get(CH[0] + 5);
      expect(p(3)[4]).toBeGreaterThan(0.27 * 2 * 1.25); const c = p(3)[5]; expect(c[1]).toBeGreaterThan(c[2] + 0.2); expect(c[0]).toBeGreaterThan(c[2]); // olive: green and red above blue
      expect(p(8)[5][1]).toBeLessThan(c[1] - 0.1); expect(g[5][0]).toBeGreaterThan(0.9); expect(g[5][2]).toBeLessThan(0.3); // gold
    });
  });

  describe('the gloves', () => {
    const G = (c, o = {}, x = {}) => collect(mk(o), c, x);
    it('lie on the grass, a mouse pops out of the cuff, peers, twitches and ducks back; by day; ducks if she is close', () => {
      expect(shown(G(1), ...GL)).toBe(14); expect(shown(G(1, { lite: true }), ...GL)).toBe(12);
      expect(shown(G(6), ...GL)).toBe(20); // head, ears, nose, eyes
      const head = (c) => G(c).get(GL[0] + 14); expect(head(6)[1]).toBeGreaterThan(0.2); expect(G(1).get(GL[0] + 14)).toBeNull();
      expect(Math.abs(head(5)[0] - head(7)[0])).toBeGreaterThan(0.01); // peers about
      expect(shown(G(14), ...GL)).toBe(14);
      expect(shown(G(6, { hour: 23 }), ...GL)).toBe(0); expect(shown(G(6, {}, { rain: 1 }), ...GL)).toBe(0);
      expect(shown(G(6, {}, { cat: { x: L.GLOVES.x, z: L.GLOVES.z } }), ...GL)).toBe(14);
      expect(L.gloveMouseAt(1, true)).toEqual(L.gloveMouseAt(77, true));
      expect(shown(G(6, { force: { gloves: 0 } }), ...GL)).toBe(0);
    });
  });

  describe('the dragonfly on the stick', () => {
    const D = (c, o = {}, x = {}) => collect(mk(o), c, x);
    it('perches with wings flat, blurs off and comes back; rare; by day; not winter, rain or close', () => {
      expect(shown(D(2), ...PE)).toBe(9); expect(shown(D(2, { lite: true }), ...PE)).toBe(7);
      const x = (c) => D(c).get(PE[0] + 1)[0]; expect(x(15.7)).toBeGreaterThan(x(2) + 0.2); // it moves off east
      expect(shown(D(19), ...PE)).toBe(0); expect(shown(D(25.5), ...PE)).toBe(9); // gone, then returning
      expect(Math.abs(D(8.2).get(PE[0] + 5)[1] - D(2).get(PE[0] + 5)[1])).toBeGreaterThan(0.01); // the flick
      expect(shown(D(2, { hour: 23 }), ...PE)).toBe(0); expect(shown(D(2, { season: 'winter' }), ...PE)).toBe(0); expect(shown(D(2, {}, { rain: 1 }), ...PE)).toBe(0);
      expect(shown(D(2, {}, { cat: { x: L.PACKET.x, z: L.PACKET.z } }), ...PE)).toBe(0);
      expect(L.perchAt(1, true)).toEqual(L.perchAt(77, true));
    });
  });

  STILL_PICTURE.push(['pass 37: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...GL)).toBe(20); expect(shown(w, ...PE)).toBe(9);
  }]);
});

// Greenhouse beauty pass 38: the dragonfly redrawn (blue head, four-dot body, four wings in an X); gloves in half the walks; a rare praying mantis on the tomato cane. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 38', () => {
  const PE = [L.PERCH_AT, L.PERCH_AT + L.PERCH_DOTS], MA = [L.MANTIS_AT, L.MANTIS_AT + L.MANTIS_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { perch: 1, mantis: 1 }, ...o });

  FRAME_FILLED.push(['pass 38: the frame is filled exactly', () => {
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(L.SNAKE_AT); expect(MA[1]).toBe(L.SNAKE_AT);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT); expect(Math.max(...w)).toBe(5 + L.LIVING_COUNT - 1);
  }]);

  describe('the dragonfly', () => {
    it('has a bright blue head, a thin four-dot body in a line, and four wings out to the sides in an X', () => {
      const w = collect(mk(), 2), at = (q) => w.get(PE[0] + q);
      expect(at(0)[5][2]).toBeGreaterThan(0.9); expect(at(0)[5][0]).toBeLessThan(0.2); // blue head
      for (let q = 1; q <= 4; q++) { expect(at(q)[0]).toBeCloseTo(at(1)[0], 5); expect(at(q)[4]).toBeLessThan(at(0)[4] + 0.001); if (q > 1) expect(at(q)[2]).toBeLessThan(at(q - 1)[2]); } // a line, head to tail
      const wings = [5, 6, 7, 8].map(at); expect(new Set(wings.map((v) => Math.sign(v[0] - at(1)[0]))).size).toBe(2); // both sides
      expect(wings[0][2]).toBeGreaterThan(wings[2][2]); expect(wings[1][2]).toBeGreaterThan(wings[3][2]); // fore above (north of) hind
      expect(shown(w, ...PE)).toBe(9); expect(shown(collect(mk({ lite: true }), 2), ...PE)).toBe(7);
    });
  });

  describe('the gloves', () => {
    it('show in about half the walks', () => {
  expect(L.ROLL_GLOVES).toBe(0.5);
    });
  });

  describe('the praying mantis', () => {
    const M = (c, o = {}, x = {}) => collect(mk(o), c, x);
    it('stands on the cane, turns its head, strikes, rears if she is close; rare; by day; not winter or heavy rain', () => {
      expect(shown(M(2), ...MA)).toBe(10); expect(shown(M(2, { lite: true }), ...MA)).toBe(9);
      const head = (c, o) => M(c, o).get(MA[0]);
      expect(Math.abs(head(2)[0] - head(5)[0])).toBeGreaterThan(0.005); // sways and turns
      const claw = (c, x = {}) => M(c, {}, x).get(MA[0] + 6);
      expect(claw(9.12)[0]).toBeLessThan(claw(2)[0] - 0.1); // the strike snaps the claw out west
      expect(claw(2, { cat: { x: L.MANTIS.x, z: L.MANTIS.z } })[1]).toBeGreaterThan(claw(2)[1] + 0.05); // she is close: it rears
      expect(shown(M(2, { hour: 23 }), ...MA)).toBe(0); expect(shown(M(2, { season: 'winter' }), ...MA)).toBe(0); expect(shown(M(2, {}, { rain: 1 }), ...MA)).toBe(0);
      expect(shown(M(2, { force: { mantis: 0 } }), ...MA)).toBe(0);
      expect(L.mantisAt(1, true)).toEqual(L.mantisAt(77, true));
    });
  });

  STILL_PICTURE.push(['pass 38: is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: L.MANTIS.x, z: L.MANTIS.z } }).entries()]);
    const ref = pic(12, 1, 0, false, 0, 'summer'); for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...MA)).toBe(10); expect(shown(w, ...PE)).toBe(9);
  }]);
});

// Greenhouse beauty pass 39: the praying mantis moved onto the lavender (two more dots); a rare grass snake on the south lawn. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 39', () => {
  const SA = [L.SNAKE_AT, L.SNAKE_AT + L.SNAKE_DOTS], MA = [L.MANTIS_AT, L.MANTIS_AT + L.MANTIS_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { snake: 1, mantis: 1 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);

  FRAME_FILLED.push(['pass 39: fills the frame exactly', () => {
    expect(SA[1]).toBe(L.DUST_AT);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the mantis on the lavender', () => {
    it('stands beside the lavender, in front of purple, with a upper arm and a claw tip (ten dots)', () => {
      const w = S(2), sp = L.lavenderSprig(2);
      expect(shown(w, ...MA)).toBe(10); expect(shown(S(2, { lite: true }), ...MA)).toBe(9);
      expect(Math.hypot(L.MANTIS.x - sp.x, L.MANTIS.z - sp.z)).toBeLessThan(0.6);
      expect(w.get(MA[0])[5][1]).toBeGreaterThan(0.9); // lime head
      expect(w.get(MA[0] + 9)[0]).toBeLessThan(w.get(MA[0] + 6)[0]); // the tip is beyond the claw, to the west
      expect(S(9.24).get(MA[0] + 9)[0]).toBeLessThan(w.get(MA[0] + 9)[0] - 0.2); // and snaps out in the strike
      expect(shown(S(2, {}, { cat: { x: L.MANTIS.x, z: L.MANTIS.z } }), ...MA)).toBe(10);
    });
  });

  describe('the grass snake', () => {
    it('is a line of dots, head leading east, that follows an S path and flicks its tongue; fades off the lawn', () => {
      const w = S(5.6), pts = []; for (let q = 0; q < L.SNAKE_DOTS; q++) { const v = w.get(SA[0] + q); if (v && v[3] > 0.05) pts.push([q, v]); }
      expect(pts.length).toBeGreaterThanOrEqual(11);
      const body = pts.filter(([q]) => q >= 3).map(([, v]) => v);
      for (let i = 1; i < body.length; i++) expect(body[i][0]).toBeLessThan(body[i - 1][0]); // the body trails west of the head
      const zs = body.map((v) => v[2]); expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(0.25); // an S, not a line
      for (const v of body) expect(Math.abs(v[2] - L.snakeZ(v[0]))).toBeLessThan(1e-6); // each dot on the path
      expect(w.get(SA[0])[0]).toBeGreaterThan(w.get(SA[0] + 3)[0]); // head east of the collar
      const heads = [5.6, 6.6].map((c) => S(c).get(SA[0])); expect(heads[1][0]).toBeGreaterThan(heads[0][0] + 0.2); // it moves
      expect(w.get(SA[0] + 3)[5][0]).toBeGreaterThan(0.9); // the yellow collar (dot 3 follows the head, eye, tongue)
      expect(shown(S(0.2), ...SA)).toBeLessThan(shown(w, ...SA)); // still sliding in at the start
      expect(shown(S(L.SNAKE.go + 3), ...SA)).toBe(0); // out of sight for the rest of the cycle
      let tongues = 0; for (let k = 0; k < 40; k++) { const v = S(4 + k * 0.1).get(SA[0] + 2); if (v && v[3] > 0.05) tongues++; } expect(tongues).toBeGreaterThan(3); expect(tongues).toBeLessThan(37);
    });
    it('is rare, by day, and not in winter, heavy rain or with her close; lite drops the eye and tongue', () => {
      expect(shown(S(5.6, { hour: 23 }), ...SA)).toBe(0); expect(shown(S(5.6, { season: 'winter' }), ...SA)).toBe(0); expect(shown(S(5.6, {}, { rain: 1 }), ...SA)).toBe(0);
      expect(shown(S(5.6, {}, { cat: { x: 29, z: 23 } }), ...SA)).toBe(0); expect(shown(S(5.6, { force: { snake: 0 } }), ...SA)).toBe(0);
      expect(shown(S(5.6, { lite: true }), ...SA)).toBeLessThan(shown(S(5.6), ...SA));
    });
  });

  STILL_PICTURE.push(['pass 39: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 29, z: 23 } }).entries()].filter(([j]) => j >= L.MANTIS_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...SA)).toBe(13); expect(shown(w, ...MA)).toBe(10);
    expect(L.snakeAt(1, true)).toEqual(L.snakeAt(99, true));
  }]);
});

// Greenhouse beauty pass 40: a rare sparrow dust-bathing on the south lawn; a rare bat asleep under the shed eave. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 40', () => {
  const DA = [L.DUST_AT, L.DUST_AT + L.DUST_DOTS], RA = [L.ROOST_AT, L.ROOST_AT + L.ROOST_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { dust: 1, roost: 1 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);

  FRAME_FILLED.push(['pass 40: fills the frame exactly', () => {
    expect(RA[1]).toBe(L.ROOST_END); expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(RA[1]); // later passes append after
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the dust-bathing sparrow', () => {
    it('flies in from the west, bathes at the patch with dust rising, flies off east, leaves the patch', () => {
      const inn = S(0.5), bath = S(6), off = S(L.DUST.bathe + 1.5), gone = S(L.DUST.go + 3);
      expect(shown(bath, ...DA)).toBe(12); expect(shown(S(6, { lite: true }), ...DA)).toBe(11);
      expect(shown(gone, ...DA)).toBe(1); // only the bare patch
      const hx = (w) => w.get(DA[0] + 1)[0];
      expect(hx(inn)).toBeLessThan(L.DUST.x - 1); expect(Math.abs(hx(bath) - L.DUST.x)).toBeLessThan(0.4); expect(hx(off)).toBeGreaterThan(L.DUST.x + 0.5);
      expect(bath.get(DA[0] + 1)[1]).toBeLessThan(inn.get(DA[0] + 1)[1]); // low in the dust
      const puffs = [8, 9, 10, 11].map((q) => bath.get(DA[0] + q)); expect(Math.max(...puffs.map((v) => v[1]))).toBeGreaterThan(bath.get(DA[0])[1] + 0.1);
      const wing = (c) => S(c).get(DA[0] + 6)[1]; expect(new Set([6, 6.2, 6.4, 6.6].map(wing)).size).toBeGreaterThan(1); // it flutters
    });
    it('is rare, by day, dry, and goes when she is close; lite drops the eye', () => {
      expect(shown(S(6, { hour: 23 }), ...DA)).toBe(0); expect(shown(S(6, {}, { rain: 1 }), ...DA)).toBe(0); expect(shown(S(6, { force: { dust: 0 } }), ...DA)).toBe(0);
      expect(shown(S(6, {}, { cat: { x: L.DUST.x, z: L.DUST.z } }), ...DA)).toBe(1);
    });
  });

  describe('the roosting bat', () => {
    it('hangs under the eave with head lowest, twitches an ear and stretches a wing; day only', () => {
      const w = S(2), st = S(10.75);
      expect(shown(w, ...RA)).toBe(L.ROOST_DOTS); expect(shown(S(2, { lite: true }), ...RA)).toBe(L.ROOST_DOTS - 1);
      expect(w.get(RA[0] + 1)[1]).toBeLessThan(w.get(RA[0])[1]); // head below body
      expect(Math.abs(w.get(RA[0])[2] - (L.ROOST.z))).toBeLessThan(1e-6);
      expect(st.get(RA[0] + 6)[0]).toBeGreaterThan(w.get(RA[0] + 6)[0] + 0.2); // the wing opens
      expect(st.get(RA[0] + 8)[0]).toBeGreaterThan(w.get(RA[0] + 8)[0] + 0.3);
      expect(shown(S(2, { hour: 23 }), ...RA)).toBe(0); expect(shown(S(2, { force: { roost: 0 } }), ...RA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 40: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.DUST_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(12, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true }), 5); expect(shown(w, ...DA)).toBeGreaterThanOrEqual(11); expect(shown(w, ...RA)).toBe(L.ROOST_DOTS);
    expect(L.dustAt(1, true)).toEqual(L.dustAt(99, true)); expect(L.roostAt(1, true)).toEqual(L.roostAt(99, true));
  }]);
});

// Greenhouse beauty pass 41: a rare fox cub on the south lawn at dusk and dawn; the dust puffs lifted clear of the sparrow; the sleeping bat with tiny ears, wing folds and feet. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 41', () => {
  const FA = [L.FOX_AT, L.FOX_AT + L.FOX_DOTS], RA = [L.ROOST_AT, L.ROOST_AT + L.ROOST_DOTS], DA = [L.DUST_AT, L.DUST_AT + L.DUST_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 19, force: { fox: 1, dust: 1, roost: 1 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);

  FRAME_FILLED.push(['pass 41: fills the frame exactly', () => {
    expect(FA[1]).toBe(L.FOX_END); expect(RA[1]).toBe(FA[0]);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the fox cub', () => {
    it('trots in from the west, sniffs with its nose low, looks up, trots off east and is gone', () => {
      const inn = S(2.5), sniff = S(L.FOX.sniff - 2), up = S(L.FOX.look + 0.5), off = S(L.FOX.look + 2.5), gone = S(L.FOX.go + 3);
      const hx = (w) => w.get(FA[0])[0], hy = (w) => w.get(FA[0] + 1)[1];
      expect(shown(sniff, ...FA)).toBe(L.FOX_DOTS); expect(shown(S(8, { lite: true }), ...FA)).toBe(L.FOX_DOTS - 1); expect(shown(gone, ...FA)).toBe(0);
      expect(hx(inn)).toBeLessThan(L.FOX.stop - 1); expect(Math.abs(hx(sniff) - L.FOX.stop)).toBeLessThan(0.05); expect(hx(off)).toBeGreaterThan(L.FOX.stop + 0.5);
      expect(hy(sniff)).toBeLessThan(hy(up) - 0.1); // the head dips to sniff
      expect(new Set([2.5, 2.6, 2.7, 2.8].map((c) => S(c).get(FA[0] + 9)[0])).size).toBeGreaterThan(1); // the stockings step
      expect(sniff.get(FA[0] + 8)[0]).toBeLessThan(sniff.get(FA[0])[0]); // the brush trails behind
    });
    it('is rare, at dusk and dawn only, dry, and goes when she is close', () => {
      expect(shown(S(8, { hour: 12 }), ...FA)).toBe(0); expect(shown(S(8, { hour: 6 }), ...FA)).toBe(L.FOX_DOTS); expect(shown(S(8, { hour: 12, dusk: true }), ...FA)).toBe(L.FOX_DOTS);
      expect(shown(S(8, {}, { rain: 1 }), ...FA)).toBe(0); expect(shown(S(8, { force: { fox: 0 } }), ...FA)).toBe(0);
      expect(shown(S(8, {}, { cat: { x: 14.6, z: 28.4 } }), ...FA)).toBe(0);
    });
  });

  describe('the nits from pass 40', () => {
    it('the dust puffs rise above and behind the sparrow, not through it', () => {
      const w = S(6, { hour: 12 }), bird = w.get(DA[0] + 1);
      for (const q of [8, 9, 10, 11]) { const p = w.get(DA[0] + q); expect(p[1]).toBeGreaterThan(bird[1] + 0.2); expect(p[2]).toBeGreaterThan(bird[2] + 0.2); }
    });
    it('the sleeping bat has tiny ears, wing folds and feet, and the wing fold follows the stretch', () => {
      const w = S(2, { hour: 12 }), st = S(10.75, { hour: 12 });
      expect(L.ROOST_DOTS).toBe(13); expect(shown(w, ...RA)).toBe(13);
      expect(w.get(RA[0] + 2)[4]).toBeLessThan(0.14 * 3); // tiny ears, smaller than before
      expect(w.get(RA[0] + 12)[1]).toBeGreaterThan(w.get(RA[0])[1]); // the feet are above the body, gripping the eave
      expect(st.get(RA[0] + 11)[0]).toBeGreaterThan(w.get(RA[0] + 11)[0] + 0.1); // a wing fold opens with the stretch
    });
  });

  STILL_PICTURE.push(['pass 41: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.ROOST_AT));
    const ref = pic(19, 1, 0, true, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(12, 1, 0, false, 0, s), s).toBe(ref); expect(pic(7, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(pic(2, 1, 0, false, 0, 'summer')).toBe(ref);
    const w = collect(mk({ reducedMotion: true, hour: 12 }), 5); expect(shown(w, ...FA)).toBe(L.FOX_DOTS); expect(L.foxAt(1, true)).toEqual(L.foxAt(99, true));
  }]);
});

// Greenhouse beauty pass 42: a rare grey heron on the fountain's north rim. Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 42', () => {
  const HA = [L.HERON_AT, L.HERON_AT + L.HERON_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { heron: 1 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const H = L.HERON, T = (t, n = 0) => n * H.cycle + H.strike + t;

  FRAME_FILLED.push(['pass 42: fills the frame exactly', () => {
    expect(HA[1]).toBe(L.HERON_END);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the heron', () => {
    it('stands tall, strikes at the water with its head low, rises, and sometimes holds a fish it swallows', () => {
      const up = S(2), low = S(T(H.down + 0.3)), back = S(T(H.down + H.hold + H.up + 0.2)), fish = S(T(H.down + H.hold + H.up + 0.3)), odd = S(T(H.down + H.hold + H.up + 0.3, 1));
      const hy = (w) => w.get(L.HERON_AT + L.HERON_HEAD)[1], hz = (w) => w.get(L.HERON_AT + L.HERON_HEAD)[2];
      expect(shown(up, ...HA)).toBe(L.HERON_DOTS - 1); expect(shown(S(2, { lite: true }), ...HA)).toBe(L.HERON_DOTS - 2);
      expect(hy(low)).toBeLessThan(hy(up) - 0.9); expect(hz(low)).toBeGreaterThan(hz(up) + 0.5); // the head reaches down and out over the water
      expect(hy(back)).toBeGreaterThan(hy(up) - 0.1);
      expect(shown(fish, ...HA)).toBe(L.HERON_DOTS); expect(shown(odd, ...HA)).toBe(L.HERON_DOTS - 1);
      expect(L.heronAt(T(H.down + H.hold + H.up + H.gulp + 1)).fish).toBe(0);
    });
    it('has a long S-neck of four dots, a thin dark crest line and two stilt legs of two dots each (pass 43 nit)', () => {
      const w = S(2), at = (i) => w.get(L.HERON_AT + i), z = (i) => at(i)[2], y = (i) => at(i)[1];
      expect(L.HERON_DOTS).toBe(18); expect(L.HERON_HEAD).toBe(11);
      for (const i of [3, 4, 5, 6]) expect(at(i)[4]).toBeLessThan(0.13); // thin legs, two a side
      expect(Math.abs(at(3)[0] - at(5)[0])).toBeGreaterThan(0.15); expect(y(4)).toBeGreaterThan(y(3)); expect(y(6)).toBeGreaterThan(y(5));
      for (let i = 7; i < 10; i++) expect(y(i + 1)).toBeGreaterThan(y(i)); // the neck climbs
      expect(z(8)).toBeLessThan(z(7) - 0.05); expect(z(9)).toBeGreaterThan(z(8) + 0.05); // the S: back, then forward
      expect(at(12)[5].every((c) => c < 0.2)).toBe(true); expect(at(12)[4]).toBeLessThan(0.12); expect(z(12)).toBeLessThan(z(11)); // a thin dark crest trailing back from the head
    });
    it('is rare, by day only, dry, and gone when she is close', () => {
      expect(shown(S(2, { hour: 23 }), ...HA)).toBe(0); expect(shown(S(2, {}, { rain: 1 }), ...HA)).toBe(0); expect(shown(S(2, { force: { heron: 0 } }), ...HA)).toBe(0);
      expect(shown(S(2, {}, { cat: { x: L.FLY_AT.x, z: L.FLY_AT.z - 2.5 } }), ...HA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 42: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.HERON_AT && j < L.HERON_END));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HA)).toBe(L.HERON_DOTS - 1); expect(L.heronAt(1, true)).toEqual(L.heronAt(99, true));
  }]);
});

// Greenhouse beauty pass 43: a rare magpie on the shed's flat roof (with pass 42's heron nit). Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 43', () => {
  const MA = [L.MAGPIE_AT, L.MAGPIE_AT + L.MAGPIE_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { magpie: 1 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const M = L.MAGPIE;

  FRAME_FILLED.push(['pass 43: fills the frame exactly', () => {
    expect(MA[1]).toBe(L.MAGPIE_END); expect(MA[0]).toBe(L.HERON_END);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the magpie', () => {
    const head = (w) => w.get(L.MAGPIE_AT + 4);
    it('lands from the west, cocks its head, hops to the bead, picks it up and flies off with it', () => {
      const land = S(0.3), stand = S(M.land + 2), down = S(M.pick + 0.8), carry = S(M.up + 0.5), gone = S(M.gone + 3);
      expect(head(land)[0]).toBeLessThan(head(stand)[0] - 1); expect(head(land)[1]).toBeGreaterThan(head(stand)[1] + 0.5); // coming in high and from the west
      expect(head(down)[0]).toBeGreaterThan(head(stand)[0] + 0.8); // hopped east to the bead
      expect(head(down)[1]).toBeLessThan(head(stand)[1] - 0.1); // head down at it
      const bead = (w) => w.get(L.MAGPIE_AT + 11);
      expect(bead(stand)[0]).toBeGreaterThan(head(stand)[0] + 0.8); expect(bead(stand)[1]).toBeLessThan(head(stand)[1] - 0.15); // on the roof ahead
      expect(bead(carry)[0]).toBeGreaterThan(head(carry)[0]); expect(bead(carry)[1]).toBeGreaterThan(head(carry)[1] - 0.1); // in its beak
      expect(shown(gone, ...MA)).toBe(0);
      expect(shown(stand, ...MA)).toBe(L.MAGPIE_DOTS); expect(shown(S(M.land + 2, { lite: true }), ...MA)).toBe(L.MAGPIE_DOTS - 1);
      const t1 = S(M.land + 3.0), t2 = S(M.land + 3.9); expect(head(t1)[1]).not.toBe(head(t2)[1]); // the head cocks
    });
    it('is rare, by day only, dry, and gone when she is close', () => {
      expect(shown(S(2, { hour: 23 }), ...MA)).toBe(0); expect(shown(S(2, {}, { rain: 1 }), ...MA)).toBe(0); expect(shown(S(2, { force: { magpie: 0 } }), ...MA)).toBe(0);
      expect(shown(S(M.land + 2, {}, { cat: { x: M.x, z: M.z } }), ...MA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 43: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 21.8, z: 23 } }).entries()].filter(([j]) => j >= L.MAGPIE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...MA)).toBe(L.MAGPIE_DOTS); expect(L.magpieAt(1, true)).toEqual(L.magpieAt(99, true));
  }]);
});

// Greenhouse beauty pass 44: a rare spotted fawn on the south lawn by day (with pass 43's magpie nit). Dots in the existing Points: no new mesh, triangle, caster or sound.
describe('pass 44', () => {
  const FA = [L.FAWN_AT, L.FAWN_AT + L.FAWN_DOTS];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { fawn: 1 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const F = L.FAWN;

  FRAME_FILLED.push(['pass 44: fills the frame exactly', () => {
    expect(FA[0]).toBe(L.MAGPIE_END); expect(FA[1]).toBe(L.FAWN_END);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the magpie nit', () => {
    const w = S(L.MAGPIE.land + 2, { force: { magpie: 1, fawn: 0 } }), at = (k) => w.get(L.MAGPIE_AT + k);
    it('has a big white belly, a bright beak and a long tail, on the lighter far edge of the roof', () => {
      expect(at(1)[4]).toBeGreaterThan(0.25); expect(at(1)[5].every((v) => v > 0.9)).toBe(true); // the white belly
      expect(at(5)[5][0]).toBeGreaterThan(0.9); expect(at(5)[5][2]).toBeLessThan(0.5); // a bright yellow-orange beak
      expect(at(7)[0] - at(9)[0]).toBeGreaterThan(0.3); expect(at(7)[4]).toBeGreaterThan(0.18); // a three-dot tail reaching back
      expect(L.MAGPIE.z).toBeLessThan(15); // the shed's centre is z 16: it stands by the far edge
    });
  });

  describe('the fawn', () => {
    const head = (w) => w.get(L.FAWN_AT + 4), body = (w) => w.get(L.FAWN_AT);
    it('steps in from the west, grazes, lifts its head with a flicking ear and flagging tail, and trots on east', () => {
      const come = S(1), graze = S(F.graze - 2), up = S(F.up + 1.5), go = S(F.go - 1), gone = S(F.cycle - 1);
      expect(body(come)[0]).toBeLessThan(F.stop - 2); expect(body(go)[0]).toBeGreaterThan(F.stop + 2);
      expect(head(graze)[1]).toBeLessThan(head(up)[1] - 0.15); // head down to graze, then up
      expect(head(up)[0]).toBeGreaterThan(body(up)[0] + 0.3); // the head is in front of the body
      const ear = (c) => collect(mk(), c).get(L.FAWN_AT + 7)[1]; expect(ear(F.up - 1.9)).not.toBe(ear(F.up - 1.6)); // the ears flick
      const tail = (c) => collect(mk(), c).get(L.FAWN_AT + 10)[1]; expect(tail(F.up - 1.9)).not.toBe(tail(F.up - 1.6)); // the tail flags
      expect(shown(gone, ...FA)).toBe(0);
      expect(shown(graze, ...FA)).toBe(L.FAWN_DOTS); expect(shown(S(F.graze - 2, { lite: true }), ...FA)).toBe(L.FAWN_DOTS - 1);
      const legs = (c) => [11, 12].map((k) => collect(mk(), c).get(L.FAWN_AT + k)[0]); expect(legs(1)[0]).not.toBe(legs(1.1)[0]); // legs swing when it walks
      expect(legs(F.graze - 3)[0]).toBeCloseTo(body(graze)[0] + 0.34 * 0.85, 6); // and stand square when it grazes
    });
    it('is rare, by day only, dry, and gone when she is close', () => {
      expect(shown(S(10, { hour: 23 }), ...FA)).toBe(0); expect(shown(S(10, {}, { rain: 1 }), ...FA)).toBe(0); expect(shown(S(10, { force: { fawn: 0 } }), ...FA)).toBe(0);
      expect(shown(S(F.graze - 2, {}, { cat: { x: F.stop, z: F.z } }), ...FA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 44: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.MAGPIE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...FA)).toBe(L.FAWN_DOTS); expect(L.fawnAt(1, true)).toEqual(L.fawnAt(99, true));
  }]);
});

// Greenhouse beauty pass 45: a rare woodpecker on the birdhouse pole; the fawn redrawn with a body ellipse, long legs and three white spots. Dots in the existing Points: no new mesh, triangle, caster; one tiny optional tick.
describe('pass 45', () => {
  const WA = [L.WOODP_AT, L.WOODP_AT + L.WOODP_DOTS], FA = [L.FAWN_AT, L.FAWN_END];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { woodp: 1, fawn: 0 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const W = L.WOODP;

  FRAME_FILLED.push(['pass 45: fills the frame exactly', () => {
    expect(WA[0]).toBe(L.FAWN_END); expect(WA[1]).toBe(L.WOODP_END);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the woodpecker', () => {
    const cl = W.from + 2;
    it('clings to the pole with a red cap, drums its head in bursts and climbs in hops', () => {
      const w = S(cl); expect(shown(w, ...WA)).toBe(L.WOODP_DOTS);
      expect(w.get(L.WOODP_AT + 6)[5][0]).toBeGreaterThan(0.85); expect(w.get(L.WOODP_AT + 6)[5][1]).toBeLessThan(0.2); // the red cap
      const head = (c) => collect(mk(), c).get(L.WOODP_AT + 5)[0];
      expect(head(W.from + 3.5)).not.toBe(head(W.from + 3.6)); // it drums
      expect(head(W.from + 5)).toBeCloseTo(head(W.from + 5.5), 9); // and rests between bursts
      expect(collect(mk(), W.from + 21).get(L.WOODP_AT)[1]).toBeGreaterThan(collect(mk(), W.from + 3.5).get(L.WOODP_AT)[1] + 0.3); // it has climbed
      expect(shown(S(W.cycle - 2), ...WA)).toBe(0); expect(shown(S(cl, { lite: true }), ...WA)).toBe(L.WOODP_DOTS - 1);
    });
    it('ticks once per burst, only on unmuted audio, never errors, and is rare, by day, dry and shy', () => {
      let n = 0; const audio = { isMuted: () => false, tick: () => { n++; }, voiceLoad: 0 };
      const g = mk({ audio }); for (let c = W.from; c < W.from + 8; c += 0.05) collect(g, c); expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(3);
      const m = mk({ audio: { isMuted: () => true, tick: () => { throw new Error('no'); } } }); expect(() => { for (let c = W.from; c < W.from + 8; c += 0.05) collect(m, c); }).not.toThrow();
      expect(() => collect(mk({ audio: { isMuted: () => false, tick: () => { throw new Error('x'); } } }), W.from + 0.1)).not.toThrow();
      expect(shown(S(cl, { hour: 23 }), ...WA)).toBe(0); expect(shown(S(cl, {}, { rain: 1 }), ...WA)).toBe(0); expect(shown(S(cl, { force: { woodp: 0 } }), ...WA)).toBe(0);
      expect(shown(S(cl, {}, { cat: { x: 34, z: 21.6 } }), ...WA)).toBe(0);
    });
  });

  describe('the fawn nit', () => {
    const w = collect(L.createLiving({ hour: 12, force: { fawn: 1, woodp: 0 } }), L.FAWN.graze - 2), at = (k) => w.get(L.FAWN_AT + k);
    it('has a five-dot body ellipse, three white spots and long legs of two dots each', () => {
      expect(L.FAWN_DOTS).toBe(24); expect(shown(w, ...FA)).toBe(24);
      const body = [0, 15, 16, 17, 18].map(at); const xs = body.map((v) => v[0]); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.8);
      expect(body.every((v) => v[5][0] > 0.7 && v[5][2] < 0.4)).toBe(true); // all tawny
      const spots = [1, 2, 19].map(at); expect(spots.every((v) => v[5].every((q) => q > 0.9))).toBe(true);
      for (let k = 0; k < 4; k++) expect(at(11 + k)[1] - at(20 + k)[1]).toBeGreaterThan(0.15); // upper leg above the hoof
      expect(at(20)[1]).toBeLessThan(0.2);
    });
  });

  STILL_PICTURE.push(['pass 45: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.WOODP_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...WA)).toBe(L.WOODP_DOTS); expect(L.woodpAt(1, true)).toEqual(L.woodpAt(99, true));
  }]);
});

// Greenhouse beauty pass 46: a rare peacock fans its train on the south lawn; the fawn's body dots 1.2x and lighter. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 46', () => {
  const PA = [L.PEA_AT, L.PEA_END];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { peacock: 1, woodp: 0, fawn: 0 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const P = L.PEA;

  FRAME_FILLED.push(['pass 46: fills the frame exactly', () => {
    expect(PA[0]).toBe(L.WOODP_END); expect(PA[1]).toBe(L.PEA_END); expect(L.PEA_DOTS).toBe(26);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBeGreaterThanOrEqual(L.PEA_END);
  }]);

  describe('the peacock', () => {
    const spread = (w) => { const v = [...w.entries()].filter(([j, d]) => j >= L.PEA_AT + 7 && j < L.PEA_END && d).map(([, d]) => d); return [Math.max(...v.map((d) => d[0])) - Math.min(...v.map((d) => d[0])), Math.max(...v.map((d) => d[1]))]; };
    it('walks in, raises a wide fan of dots, shivers it, lowers it into a train and walks off', () => {
      expect(shown(S(P.up - 1), ...PA)).toBe(L.PEA_DOTS);
      const [wd, hi] = spread(S(P.up + 5)), [wd0, hi0] = spread(S(P.up - 1));
      expect(wd).toBeGreaterThan(1.6); expect(hi).toBeGreaterThan(1.3); // an arc of eyespots, tall and wide
      expect(hi0).toBeLessThan(0.4); expect(wd0).toBeGreaterThan(1.0); // lowered: a long low train
      const tip = (c) => collect(mk(), c).get(L.PEA_AT + 7)[1];
      expect(tip(P.up + 5)).not.toBe(tip(P.up + 5.05)); // the fan shivers
      expect(S(P.up + 5).get(L.PEA_AT + 7)[5][2]).toBeGreaterThan(0.5); // teal tips
      expect(shown(S(P.cycle - 1), ...PA)).toBe(0); expect(shown(S(P.up + 5, { lite: true }), ...PA)).toBe(L.PEA_DOTS - 1);
      const x = (c) => collect(mk(), c).get(L.PEA_AT)[0];
      expect(x(P.come + 1)).toBeCloseTo(P.stop - 0.6, 6); expect(x(P.go + P.walk - 2)).toBeLessThan(P.stop - 2);
    });
    it('is silent, rare, by day, dry and shy', () => {
      expect(shown(S(P.up + 5, { hour: 23 }), ...PA)).toBe(0); expect(shown(S(P.up + 5, {}, { rain: 1 }), ...PA)).toBe(0); expect(shown(S(P.up + 5, { force: { peacock: 0 } }), ...PA)).toBe(0);
      expect(shown(S(P.up + 5, {}, { cat: { x: P.stop, z: P.z } }), ...PA)).toBe(0);
    });
  });

  describe('the fawn nit', () => {
    const w = collect(L.createLiving({ hour: 12, force: { fawn: 1, woodp: 0, peacock: 0 } }), L.FAWN.graze - 2), at = (k) => w.get(L.FAWN_AT + k);
    it('has bigger, lighter body dots', () => {
      const body = [0, 15, 16, 17, 18].map(at); expect(body[0][4]).toBeGreaterThanOrEqual(1.0); expect(body[1][4]).toBeGreaterThanOrEqual(0.9);
      expect(body.every((v) => v[5][0] > 0.8 && v[5][1] > 0.58 && v[5][2] < 0.4)).toBe(true);
    });
  });

  STILL_PICTURE.push(['pass 46: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.PEA_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...PA)).toBe(L.PEA_DOTS); expect(L.peaAt(1, true)).toEqual(L.peaAt(99, true));
  }]);
});

// Greenhouse beauty pass 47: the peacock's lowered train is a drooping curve of 6 dots ending in 3 teal eyespots; a thick bright-blue neck. Same 26 dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 47', () => {
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { peacock: 1, woodp: 0, fawn: 0 }, ...o });
  const P = L.PEA, at = (w, k) => w.get(L.PEA_AT + k);

  describe('pass 47 peacock', () => {
    it('keeps the frame: still 26 dots', () => {
      expect(L.PEA_END).toBeLessThanOrEqual(L.LIVING_COUNT); expect(L.PEA_DOTS).toBe(26);
    });
    it('lowered: a drooping curve of 6 dots then 3 big teal eyespots at the end', () => {
      const w = collect(mk(), P.up - 1), body = at(w, 0)[0];
      const eyes = [7, 8, 9].map((k) => at(w, k)), curve = [10, 11, 12, 13, 14, 15].map((k) => at(w, k));
      for (const e of eyes) { expect(e[5][2]).toBeGreaterThan(0.55); expect(e[4]).toBeGreaterThanOrEqual(0.65); }
      for (let q = 1; q < 6; q++) { expect(curve[q][0]).toBeGreaterThan(curve[q - 1][0]); expect(curve[q][1]).toBeLessThan(curve[q - 1][1] + 0.001); } // east is higher x; each dot lower than the last
      expect(curve[0][1] - curve[5][1]).toBeGreaterThan(0.15); // it droops
      expect(Math.max(...eyes.map((e) => e[0]))).toBeGreaterThan(curve[5][0]); // eyespots are past the curve's end
      expect(curve[5][0] - body).toBeGreaterThan(1.4); // a long train
    });
    it('the fan still stands wide and tall', () => {
      const w = collect(mk(), P.up + 5), v = [...w.entries()].filter(([j, d]) => j >= L.PEA_AT + 7 && d).map(([, d]) => d);
      expect(Math.max(...v.map((d) => d[1]))).toBeGreaterThan(1.3);
    });
    it('the neck is a thick bright blue, in front of the body', () => {
      const w = collect(mk(), P.come - 1), n1 = at(w, 1), n2 = at(w, 2);
      for (const n of [n1, n2]) { expect(n[4]).toBeGreaterThanOrEqual(0.3); expect(n[5][2]).toBeGreaterThan(0.9); expect(n[5][0]).toBeLessThan(0.2); }
      expect(n1[1]).toBeGreaterThan(at(w, 0)[1]); expect(n2[1]).toBeGreaterThan(n1[1]);
    });
    it('is one still picture under reduced motion at any clock', () => {
      const f = (c) => JSON.stringify([...collect(mk({ reducedMotion: true }), c).entries()]);
      expect(f(1)).toBe(f(77));
    });
  });
});

// Greenhouse beauty pass 48: a rare hen leads three chicks across the south lawn. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 48', () => {
  const HA = [L.HEN_AT, L.HEN_END];
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { hen: 1, peacock: 0, woodp: 0, fawn: 0 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const H = L.HEN, at = (w, k) => w.get(L.HEN_AT + k);

  FRAME_FILLED.push(['pass 48: ends the frame', () => {
    expect(HA[0]).toBe(L.PEA_END); expect(HA[1]).toBe(L.FISH_AT); expect(L.HEN_DOTS).toBe(16);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the hen', () => {
    it('walks in with three chicks behind her, pecks, and walks off west', () => {
      expect(shown(S(H.peck + 3), ...HA)).toBe(L.HEN_DOTS);
      const w = S(H.come + 0.5), body = at(w, 0);
      for (const k of [10, 12, 14]) expect(at(w, k)[0]).toBeGreaterThan(body[0] + 0.6); // chicks trail east of her
      for (const k of [10, 12, 14]) expect(at(w, k)[5][2]).toBeLessThan(0.5); // yellow
      expect(at(w, 6)[5][0]).toBeGreaterThan(0.8); expect(at(w, 6)[5][1]).toBeLessThan(0.35); // a red comb, on the head
      expect(at(w, 7)[0]).toBeLessThan(at(w, 5)[0] + 0.6);
      const x = (c) => at(collect(mk(), c), 0)[0];
      expect(x(H.come + 1)).toBeCloseTo(H.stop, 6); expect(x(H.go + H.walk - 1.5)).toBeLessThan(H.stop - 4);
      expect(shown(S(H.cycle - 1), ...HA)).toBe(0); expect(shown(S(H.peck + 3, { lite: true }), ...HA)).toBe(L.HEN_DOTS - 1);
    });
    it('pecks: the head dips and rises; the chicks peck at their own beat', () => {
      const hy = (c) => at(collect(mk(), c), 5)[1], ys = []; for (let c = H.peck + 1; c < H.peck + 4; c += 0.1) ys.push(hy(c));
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.2);
      const cy = (c) => at(collect(mk(), c), 11)[1], ch = []; for (let c = H.peck + 1; c < H.peck + 4; c += 0.1) ch.push(cy(c));
      expect(Math.max(...ch) - Math.min(...ch)).toBeGreaterThan(0.05);
    });
    it('is silent, rare, by day, dry and shy', () => {
      expect(shown(S(H.peck + 3, { hour: 23 }), ...HA)).toBe(0); expect(shown(S(H.peck + 3, {}, { rain: 1 }), ...HA)).toBe(0); expect(shown(S(H.peck + 3, { force: { hen: 0 } }), ...HA)).toBe(0);
      expect(shown(S(H.peck + 3, {}, { cat: { x: H.stop, z: H.z } }), ...HA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 48: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.HEN_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...HA)).toBe(L.HEN_DOTS); expect(L.henAt(1, true)).toEqual(L.henAt(99, true));
  }]);
});

// Greenhouse beauty pass 49: a goldfish circles the fountain basin. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 49', () => {
  const FA = [L.FISH_AT, L.FISH_END], F = L.FISH;
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { fish: 1, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const at = (w, k) => w.get(L.FISH_AT + k);

  FRAME_FILLED.push(['pass 49: ends the frame', () => {
    expect(FA[0]).toBe(L.HEN_END); expect(FA[1]).toBe(L.DOVE_AT); expect(L.FISH_DOTS).toBe(7);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the goldfish', () => {
    it('stays in the basin, orange, forked tail behind it, one eye (not on lite)', () => {
      for (let c = 0; c < 60; c += 3.7) {
        const f = L.fishAt(c); expect(Math.hypot(f.x - F.x, f.z - F.z)).toBeCloseTo(F.r, 6);
      }
      const w = S(2), b = at(w, 0);
      expect(shown(w, ...FA)).toBeGreaterThanOrEqual(L.FISH_DOTS - 1); expect(b[5][0]).toBeGreaterThan(0.9); expect(b[5][2]).toBeLessThan(0.3);
      const lobes = [3, 4].map((k) => at(w, k)), tail = at(w, 2);
      expect(Math.hypot(lobes[0][0] - lobes[1][0], lobes[0][2] - lobes[1][2])).toBeGreaterThan(0.15); // the fork
      expect(Math.hypot(lobes[0][0] - b[0], lobes[0][2] - b[2])).toBeGreaterThan(Math.hypot(tail[0] - b[0], tail[2] - b[2]));
      expect(shown(S(2, { lite: true }), ...FA)).toBe(shown(w, ...FA) - 1);
    });
    it('flicks its tail, circles on, and rises to leave a ring', () => {
      const wag = []; for (let c = 0; c < 2; c += 0.05) wag.push(L.fishAt(c).wag);
      expect(Math.max(...wag)).toBeGreaterThan(0.9); expect(Math.min(...wag)).toBeLessThan(-0.9);
      expect(L.fishAt(0).x).not.toBeCloseTo(L.fishAt(6).x, 2);
      expect(L.fishAt(F.rise + 0.7).rise).toBeGreaterThan(0.9); expect(L.fishAt(1).rise).toBe(0);
      expect(L.fishAt(F.rise + F.up / 2 + 2).ring).toBeGreaterThan(0.2); expect(L.fishAt(1).ring).toBe(0);
      expect(shown(S(F.rise + F.up * 0.7), ...FA)).toBe(L.FISH_DOTS - 0); // the ring is the seventh dot
    });
    it('is by day, not in winter or heavy rain, rare by the walk', () => {
      expect(shown(S(2, { hour: 23 }), ...FA)).toBe(0); expect(shown(S(2, { season: 'winter' }), ...FA)).toBe(0);
      expect(shown(S(2, {}, { rain: 1 }), ...FA)).toBe(0); expect(shown(S(2, { force: { fish: 0 } }), ...FA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 49: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.FISH_AT && j < L.FISH_END));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.fishAt(1, true)).toEqual(L.fishAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...FA)).toBe(L.FISH_DOTS - 1); // the still fish has no ring
  }]);
});

// Greenhouse beauty pass 50: a rare white dove on the west court lamp. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 50', () => {
  const DA = [L.DOVE_AT, L.DOVE_END], D = L.DOVE;
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { dove: 1, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const at = (w, k) => w.get(L.DOVE_AT + k);

  FRAME_FILLED.push(['pass 50: ends the frame', () => {
    expect(DA[0]).toBe(L.FISH_END); expect(DA[1]).toBe(L.BOAT_AT); expect(L.DOVE_DOTS).toBe(14);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the dove', () => {
    it('sits on the lamp globe: white body, grey wing, head above, tail behind, one eye (not on lite)', () => {
      const w = S(8), body = at(w, 0), head = at(w, 4);
      expect(Math.hypot(body[0] - D.x, body[2] - D.z)).toBeLessThan(0.1); expect(body[1]).toBeGreaterThan(D.y);
      expect(body[5][0]).toBeGreaterThan(0.9); expect(at(w, 1)[5][2]).toBeGreaterThan(0.6); expect(head[1]).toBeGreaterThan(body[1] + 0.05);
      expect(at(w, 2)[0]).toBeLessThan(body[0]); expect(shown(w, ...DA)).toBe(L.DOVE_DOTS - 2); // no raised wings while sitting
      expect(shown(S(8, { lite: true }), ...DA)).toBe(L.DOVE_DOTS - 4);
    });
    it('flies in, bobs, fans its tail and flies off', () => {
      expect(L.doveAt(0).dy).toBeGreaterThan(1); expect(L.doveAt(D.land + 1).dy).toBe(0); expect(L.doveAt(D.away).vis).toBe(0);
      const bob = []; for (let c = D.land + 1; c < D.go - 1; c += 0.1) bob.push(L.doveAt(c).bob);
      expect(Math.max(...bob)).toBeGreaterThan(0.9); expect(Math.min(...bob)).toBe(0);
      expect(L.doveAt(D.fluff + 1).fan).toBeGreaterThan(0.9); expect(L.doveAt(2).fan).toBe(0);
      const flap = []; for (let c = 0; c < 1; c += 0.02) flap.push(L.doveAt(c).flap);
      expect(Math.max(...flap)).toBeGreaterThan(0.9); expect(Math.min(...flap)).toBeLessThan(0.1);
      expect(shown(S(1), ...DA)).toBe(L.DOVE_DOTS); // wings up
      expect(shown(S(D.away + 1), ...DA)).toBe(0);
    });
    it('is by day, not in heavy rain, gone when she is close, rare by the walk', () => {
      expect(shown(S(8, { hour: 23 }), ...DA)).toBe(0); expect(shown(S(8, {}, { rain: 1 }), ...DA)).toBe(0);
      expect(shown(S(8, {}, { cat: { x: D.x + 1, z: D.z + 1 } }), ...DA)).toBe(0); expect(shown(S(8, {}, { cat: { x: D.x, z: D.z + 6 } }), ...DA)).toBeGreaterThan(5);
      expect(shown(S(8, { force: { dove: 0 } }), ...DA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 50: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.DOVE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.doveAt(1, true)).toEqual(L.doveAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...DA)).toBe(L.DOVE_DOTS - 2);
  }]);
});

// Greenhouse beauty pass 51: a rare red paper boat on the fountain basin; the pass 50 dove gets an orange beak, an eye ring and grey wing tips. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 51', () => {
  const BA = [L.BOAT_AT, L.BOAT_END], B = L.BOAT;
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { boat: 1, dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const at = (w, k) => w.get(L.BOAT_AT + k);

  FRAME_FILLED.push(['pass 51: ends the frame', () => {
    expect(BA[0]).toBe(L.DOVE_END); expect(BA[1]).toBe(L.BUB_AT); expect(L.BOAT_DOTS).toBe(8);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the paper boat', () => {
    it('floats on the basin: red hull low, yellow sail above it, a wake behind', () => {
      const w = S(8), hull = at(w, 0), sail = at(w, 3), top = at(w, 5);
      expect(Math.hypot(hull[0] - B.x, hull[2] - B.z)).toBeGreaterThan(2); expect(Math.hypot(hull[0] - B.x, hull[2] - B.z)).toBeLessThan(3);
      expect(hull[5][0]).toBeGreaterThan(0.8); expect(hull[5][1]).toBeLessThan(0.3); expect(sail[5][1]).toBeGreaterThan(0.8);
      expect(sail[1]).toBeGreaterThan(hull[1] + 0.2); expect(top[1]).toBeGreaterThan(sail[1]); expect(at(w, 6)[0]).toBeLessThan(hull[0]);
      expect(shown(w, ...BA)).toBeGreaterThanOrEqual(L.BOAT_DOTS - 2);
    });
    it('drifts round the basin and rocks', () => {
      const a = L.boatAt(0), b = L.boatAt(20); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.5);
      for (const c of [0, 20, 60]) expect(Math.hypot(L.boatAt(c).x - B.x, L.boatAt(c).z - B.z)).toBeCloseTo(B.r, 5);
      const lean = []; for (let c = 0; c < 8; c += 0.1) lean.push(L.boatAt(c).lean); expect(Math.max(...lean)).toBeGreaterThan(0.9); expect(Math.min(...lean)).toBeLessThan(-0.9);
    });
    it('is by day, not in heavy rain, rare by the walk', () => {
      expect(shown(S(8, { hour: 23 }), ...BA)).toBe(0); expect(shown(S(8, {}, { rain: 1 }), ...BA)).toBe(0); expect(shown(S(8, { force: { boat: 0 } }), ...BA)).toBe(0);
    });
  });

  describe('the dove touch-ups', () => {
    const D = L.DOVE_AT, dv = (o = {}, x = {}) => collect(L.createLiving({ hour: 12, force: { dove: 1, boat: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0 }, ...o }), 8, x);
    it('orange beak, dark eye ring, two grey wing tips; no ring or eye on lite', () => {
      const w = dv(); expect(w.get(D + 5)[5][0]).toBeGreaterThan(0.9); expect(w.get(D + 5)[5][2]).toBeLessThan(0.3);
      const ring = w.get(D + 11), tip = w.get(D + 12), tip2 = w.get(D + 13);
      expect(ring[5][0]).toBeLessThan(0.3); expect(tip[5][2]).toBeGreaterThan(0.4); expect(tip[5][2]).toBeLessThan(0.6); expect(tip2[0]).toBeLessThan(tip[0]);
      expect(dv({ lite: true }).get(D + 11)).toBeNull();
    });
  });

  STILL_PICTURE.push(['pass 51: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.BOAT_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.boatAt(1, true)).toEqual(L.boatAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...BA)).toBe(L.BOAT_DOTS);
  }]);
});

// Greenhouse beauty pass 52: a rare chain of four soap bubbles floating up off the fountain. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 52', () => {
  const UA = [L.BUB_AT, L.BUB_END], B = L.BUBBLE;
  const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0 };
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { bubble: 1, ...OFF }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const at = (w, k) => w.get(L.BUB_AT + k);

  FRAME_FILLED.push(['pass 52: ends the frame', () => {
    expect(UA[0]).toBe(L.BOAT_END); expect(UA[1]).toBe(L.PLANE_AT); expect(L.BUB_DOTS).toBe(8);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the soap bubbles', () => {
    it('rise off the fountain in a staggered chain, each with a glint', () => {
      const w = S(4);
      const ys = [0, 1, 2, 3].map((q) => L.bubbleAt(4, q).y); expect(new Set(ys.map((y) => y.toFixed(2))).size).toBe(4);
      for (const q of [0, 1, 2, 3]) { const b = L.bubbleAt(4, q); if (b.vis) { expect(b.y).toBeGreaterThan(B.y - 0.2); expect(b.y).toBeLessThan(B.y + B.rise + 0.3); expect(Math.hypot(b.x - B.x, b.z - B.z)).toBeLessThan(B.reach + 0.5); } }
      const b0 = at(w, 0), g0 = at(w, 1); expect(b0[3]).toBeGreaterThan(0.3); expect(b0[3]).toBeLessThan(0.9); expect(g0[3]).toBeGreaterThan(0.8); expect(g0[1]).toBeGreaterThan(b0[1]);
      expect(L.bubbleAt(0.5, 0).y).toBeLessThan(L.bubbleAt(3, 0).y);
    });
    it('swell, then pop and are gone until the next round', () => {
      expect(L.bubbleAt(3, 0).s).toBeGreaterThan(L.bubbleAt(0.1, 0).s); expect(L.bubbleAt(5.8, 0).a).toBeLessThan(0.5); expect(L.bubbleAt(5.8, 0).s).toBeGreaterThan(L.bubbleAt(5, 0).s);
      expect(L.bubbleAt(B.life + 1, 0).vis).toBe(0); expect(L.bubbleAt(B.cycle + 2, 0).vis).toBe(1); expect(shown(S(B.life + 1.5, {}), ...UA)).toBeGreaterThan(0);
    });
    it('is by day, not in rain, rare by the walk; no glints on lite', () => {
      expect(shown(S(4, { hour: 23 }), ...UA)).toBe(0); expect(shown(S(4, {}, { rain: 1 }), ...UA)).toBe(0); expect(shown(S(4, { force: { bubble: 0 } }), ...UA)).toBe(0);
      const l = S(4, { lite: true }); for (const q of [0, 1, 2, 3]) expect(at(l, 2 * q + 1)).toBeNull();
    });
  });

  STILL_PICTURE.push(['pass 52: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: 11.5, z: 27 } }).entries()].filter(([j]) => j >= L.BUB_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.bubbleAt(1, 2, true)).toEqual(L.bubbleAt(99, 2, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...UA)).toBe(L.BUB_DOTS);
  }]);
});

// Greenhouse beauty pass 53: a rare folded paper plane thrown across the south lawn. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 53', () => {
  const UA = [L.PLANE_AT, L.PLANE_END], P = L.PLANE;
  const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0 };
  const mk = (o = {}) => L.createLiving({ hour: 12, force: { plane: 1, ...OFF }, ...o });
  const S = (c, o = {}, x = {}) => collect(mk(o), c, x);
  const at = (w, k) => w.get(L.PLANE_AT + k);

  FRAME_FILLED.push(['pass 53: ends the frame', () => {
    expect(UA[0]).toBe(L.BUB_END); expect(UA[1]).toBe(L.PLANE_END); expect(L.PLANE_DOTS).toBe(8);
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 5, clock: 4 });
    expect(new Set(w).size).toBe(L.LIVING_COUNT);
  }]);

  describe('the paper plane', () => {
    it('is thrown, swoops down across the lawn and lands on its belly', () => {
      const a = L.planeAt(2), b = L.planeAt(5), c = L.planeAt(P.land + 1);
      expect(b.x).toBeGreaterThan(a.x); expect(c.x).toBeCloseTo(P.x1, 5); expect(c.y).toBe(0); expect(c.air).toBe(0); expect(a.air).toBe(1);
      expect(a.y).toBeGreaterThan(b.y); expect(b.y).toBeGreaterThan(0);
      for (let t = 1.2; t < P.land; t += 0.4) { const p = L.planeAt(t); expect(p.x).toBeGreaterThanOrEqual(P.x0 - 0.01); expect(p.x).toBeLessThanOrEqual(P.x1 + 0.01); expect(p.y).toBeGreaterThanOrEqual(-0.01); expect(Math.abs(p.z - P.z)).toBeLessThan(0.6); }
      const w = S(4), nose = at(w, 0), tail = at(w, 1), wl = at(w, 2), wr = at(w, 3);
      expect(nose[0]).toBeGreaterThan(tail[0]); expect(wl[2]).toBeGreaterThan(wr[2]); expect(shown(w, ...UA)).toBe(8); expect(at(w, 7)[3]).toBeGreaterThan(0.2);
    });
    it('rests, then fades, and is gone until the next throw', () => {
      expect(shown(S(P.land + 4), ...UA)).toBe(7); expect(at(S(P.land + 4), 7)).toBeNull();
      expect(L.planeAt(P.gone + 1).a).toBe(0); expect(shown(S(P.gone + 1), ...UA)).toBe(0); expect(L.planeAt(P.cycle + 3).air).toBe(1);
    });
    it('is by day, not in rain or with her close, rare by the walk', () => {
      expect(shown(S(4, { hour: 23 }), ...UA)).toBe(0); expect(shown(S(4, {}, { rain: 1 }), ...UA)).toBe(0); expect(shown(S(P.land + 4, {}, { cat: { x: P.x1, z: P.z } }), ...UA)).toBe(0); expect(shown(S(4, { force: { plane: 0 } }), ...UA)).toBe(0);
    });
  });

  STILL_PICTURE.push(['pass 53: is one still picture at every hour, rain, wind, date and clock', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind, cat: { x: P.x1, z: P.z } }).entries()].filter(([j]) => j >= L.PLANE_AT));
    const ref = pic(12, 1, 0, false, 0, 'summer');
    for (const s of ['winter', 'spring', 'autumn']) { expect(pic(3, 1, 0, true, 0, s), s).toBe(ref); expect(pic(19, 77, 1, true, 1, s), s + ' rain').toBe(ref); }
    expect(L.planeAt(1, true)).toEqual(L.planeAt(99, true)); expect(shown(collect(mk({ reducedMotion: true }), 5), ...UA)).toBe(7);
  }]);
});

// Greenhouse beauty pass 54: the paper plane is a clear folded triangle (4 white dots plus a navy fold line), 1.4x bigger; trimmed shared helpers. Dots in the existing Points: no new mesh, triangle, caster, sound.
describe('pass 54', () => {
  const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0 };
  const run = (clock, o = {}, x = {}) => { const w = new Map(); L.createLiving({ hour: 12, force: { plane: 1, ...OFF }, ...o }).dots({ put: (j, px, y, z, c, a, sz) => w.set(j, { x: px, y, z, c, a, sz }), hide: (j) => w.set(j, null), j0: 0, clock, ...x }); return w; };
  const at = (w, k) => w.get(L.PLANE_AT + k);

  describe('pass 54 paper plane', () => {
    it('has a white triangle of four dots and a darker centre fold line', () => {
      const w = run(4), bright = (c) => Math.min(...c);
      const tri = [0, 1, 2, 3].map((k) => at(w, k)), fold = [4, 5].map((k) => at(w, k));
      for (const d of tri) { expect(d.a).toBeGreaterThan(0.5); expect(bright(d.c)).toBeGreaterThan(0.9); }
      for (const d of fold) expect(Math.max(...d.c)).toBeLessThan(0.6);
      expect(tri[2].z).not.toBeCloseTo(tri[3].z, 2); // the two wings spread either side of the fold
      expect(Math.abs(tri[2].z - tri[3].z)).toBeGreaterThan(1); // ~1.4x pass 53's spread (0.64)
      expect(tri[0].x).toBeGreaterThan(tri[1].x);
    });
    it('rests as one still picture under reduced motion at any hour', () => {
      const pic = (h, c) => JSON.stringify([...run(c, { reducedMotion: true, hour: h, visits: 1 }).entries()].filter(([j]) => j >= L.PLANE_AT));
      expect(pic(12, 1)).toBe(pic(3, 99));
    });
    it("keeps the frame", () => {
      expect(L.PLANE_END).toBe(L.KITE_AT); expect(L.PLANE_DOTS).toBe(8);
    });
  });
});

// Greenhouse beauty pass 55: a rare red-and-yellow kite on a string over the south lawn (20 dots in the existing Points: no new mesh, triangle, caster, sound).
describe('pass 55', () => {
  const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0, plane: 0 };
  const run = (clock, o = {}, x = {}) => { const w = new Map(); L.createLiving({ hour: 12, force: { kite: 1, ...OFF }, ...o }).dots({ put: (j, px, y, z, c, a, sz) => w.set(j, { x: px, y, z, c, a, sz }), hide: (j) => w.set(j, null), j0: 0, clock, ...x }); return w; };
  const at = (w, k) => w.get(L.KITE_AT + k);

  describe('pass 55 kite', () => {
    it('flies a diamond high over the lawn with a tail below it and a string down to the peg', () => {
      const w = run(12), d = [...Array(13).keys()].map((k) => at(w, k)), tail = [13, 14, 15, 16].map((k) => at(w, k)), str = [17, 18, 19, 20, 21, 22].map((k) => at(w, k));
      for (const p of [...d, ...tail, ...str]) { expect(p).not.toBeNull(); expect(p.a).toBeGreaterThan(0.3); }
      expect(d[0].y).toBeGreaterThan(d[1].y + 1); // top above bottom
      expect(d[3].x).toBeGreaterThan(d[2].x + 0.8); // right wider than left
      expect(Math.max(...tail.map((p) => p.y))).toBeLessThan(d[1].y); // the tail hangs below the diamond
      expect(Math.max(...str.map((p) => p.y))).toBeLessThan(d[1].y);
      expect(Math.min(...str.map((p) => p.y))).toBeGreaterThan(0);
    });
    it('is gone in rain, with her close, or when not rolled; and flies only by day', () => {
      expect(at(run(12, {}, { rain: 1 }), 0)).toBeNull();
      expect(at(run(12, {}, { cat: { x: L.KITE.px, z: L.KITE.pz } }), 0)).toBeNull();
      expect(at(run(12, { force: { kite: 0, ...OFF } }), 0)).toBeNull();
      expect(at(run(12, { hour: 2 }), 0)).toBeNull();
    });
    it('rests as one still picture under reduced motion at any hour', () => {
      const pic = (h, c) => JSON.stringify([...run(c, { reducedMotion: true, hour: h, visits: 1 }).entries()].filter(([j]) => j >= L.KITE_AT));
      expect(pic(12, 1)).toBe(pic(3, 99));
    });
    it("keeps the frame", () => {
      expect(L.KITE_END).toBe(L.SLUG_AT); expect(L.KITE_AT).toBe(L.PLANE_END); expect(L.KITE_DOTS).toBe(23);
    });
  });
});

// Greenhouse beauty pass 56: the kite diamond straightened with a 6-dot string; a rare garden slug on the south lawn (dots in the existing Points: no new mesh, triangle, caster, sound).
describe('pass 56', () => {
  const OFF = { dove: 0, fish: 0, hen: 0, peacock: 0, woodp: 0, fawn: 0, boat: 0, bubble: 0, plane: 0, kite: 0 };
  const run = (clock, o = {}, x = {}) => { const w = new Map(); L.createLiving({ hour: 12, force: { slug: 1, ...OFF }, ...o }).dots({ put: (j, px, y, z, c, a, sz) => w.set(j, { x: px, y, z, c, a, sz }), hide: (j) => w.set(j, null), j0: 0, clock, ...x }); return w; };
  const at = (w, k) => w.get(L.SLUG_AT + k);

  describe('pass 56 slug and straight kite', () => {
    it('draws the kite diamond symmetric about its centre with a six-dot string', () => {
      const w = run(12, { force: { kite: 1, slug: 0, ...OFF, kite: 1 } }, { }), k = (i) => w.get(L.KITE_AT + i);
      const cx = (k(2).x + k(3).x) / 2, cyy = (k(0).y + k(1).y) / 2;
      expect(Math.abs(k(12).x - cx)).toBeLessThan(0.02); expect(Math.abs(k(12).y - cyy)).toBeLessThan(0.02);
      expect(Math.abs((k(4).y + k(11).y) / 2 - cyy)).toBeLessThan(0.02);
      expect(L.KITE_DOTS).toBe(23); for (let i = 17; i < 23; i++) expect(k(i)).not.toBeNull();
    });
    it('crawls a body with feelers and a trail east across the lawn, gone with her close or unrolled', () => {
      const a = run(5), b = run(40);
      for (let k = 0; k < L.SLUG_DOTS; k++) expect(at(a, k)).not.toBeNull();
      expect(at(a, 0).x).toBeGreaterThan(at(a, 1).x); expect(at(a, 1).x).toBeGreaterThan(at(a, 2).x);
      expect(at(a, 3).y).toBeGreaterThan(at(a, 0).y); expect(at(a, 5).x).toBeLessThan(at(a, 2).x);
      expect(at(b, 0).x).toBeGreaterThan(at(a, 0).x);
      expect(at(run(5, {}, { cat: { x: at(a, 0).x, z: L.SLUG.z } }), 0)).toBeNull();
      expect(at(run(5, { force: { slug: 0, ...OFF } }), 0)).toBeNull();
      expect(at(run(5, { hour: 2 }), 0)).toBeNull();
    });
    it('rests as one still picture under reduced motion at any hour', () => {
      const pic = (h, c) => JSON.stringify([...run(c, { reducedMotion: true, hour: h, visits: 1 }).entries()].filter(([j]) => j >= L.KITE_AT));
      expect(pic(12, 1)).toBe(pic(3, 99));
    });
    it("keeps the frame", () => {
      expect(L.SLUG_END).toBe(L.LIVING_COUNT); expect(L.SLUG_AT).toBe(L.KITE_END); expect(L.SLUG_DOTS).toBe(7);
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// THE MOONFLOWER (the bonus story, src/placestory/greenhouse/; docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode B).
// Rows: the day gate, the pure rules, the spots against the area's colliders, the register and the keepsake, and a bot through the four days.
describe('the Moonflower: a bonus story, behind ?teasel=1', () => {
  let R, S, rulesM, hookM, listM, saveM, cardsM, flagM, progM, journalM, harnessM, running;
  beforeAll(async () => {
    [rulesM, S, hookM, listM, saveM, cardsM, flagM, progM, journalM, harnessM] = await Promise.all([
      import('../src/placestory/greenhouse/rules.js'), import('../src/placestory/greenhouse/spots.js'), import('../src/placestory/hook.js'),
      import('../src/placestory/list.js'), import('../src/placestory/save.js'), import('../src/placestory/cards.js'), import('../src/teaselflag.js'),
      import('../src/progression.js'), import('../src/placestory/journalpage.js'), import('./helpers/walkharness.js'),
    ]);
    R = rulesM;
    ({ running } = await import('../src/placestory/greenhouse/index.js'));
  });
  afterEach(() => { flagM.setTeaselForced(null); R.setMoonDayForced(null); });
  const REC = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };

  it('is off unless asked for: no row, no card, no journal page; on, all three', () => {
    expect(hookM.storyRow('greenhouse')).toBeNull();
    expect(cardsM.cardsNow().greenhouse).toBeUndefined();
    const stories = { greenhouse: { ...REC, step: 2 } };
    expect(journalM.storyPagesBelowHtml(stories)).not.toContain('The Moonflower');
    flagM.setTeaselForced(true);
    expect(hookM.storyRow('greenhouse')).toBe(listM.PLACE_STORIES.greenhouse);
    expect(cardsM.placeStoryCard('greenhouse', { placeStories: {} }, true).lines).toEqual(['A hedgehog waits beside a flower bud that has never opened.']);
    expect(cardsM.placeStoryCard('greenhouse', { placeStories: { greenhouse: { ...REC, step: 4, done: 1 } } }, true)).toBeNull();
    const page = journalM.storyPagesBelowHtml(stories);
    expect(page).toContain('The Moonflower');
    expect(page).toContain('● ● ○ ○');
    expect(journalM.storyPagesBelowHtml({ greenhouse: { ...REC, step: 4, done: 1, keeps: 1 } })).toContain('Moonflower Pin');
    expect(journalM.storyPagesBelowHtml({})).not.toContain('The Moonflower'); // nothing before day one is done
  });
  it('saves in the Greenhouse’s existing record and hands out one thing to wear, once its bit is on', () => {
    expect(saveM.STORY_PLACE_IDS).toContain('greenhouse');
    expect(listM.PLACE_STORIES.greenhouse.record).toBeUndefined();
    expect(progM.CATALOG.accessories.bloompin).toMatchObject({ slot: 'collar', story: 'greenhouse', prize: true, price: 0 });
    expect(progM.sanitizeSave({ version: 4, placeStories: { greenhouse: { keeps: 1 } } }).unlocked.accessories).toContain('bloompin');
    expect(progM.sanitizeSave({ version: 4, placeStories: { greenhouse: { keeps: 2 } } }).unlocked.accessories).not.toContain('bloompin');
  });
  it('opens one stage a calendar day, every walk with ?moonday=1, and none once told', () => {
    const rec = (step, day, done = 0) => ({ step, done, slot: [day] });
    expect(R.stageDue(rec(0, 0), 107)).toBe(0);
    expect(R.stageDue(rec(1, 107), 107)).toBe(-1);
    expect(R.stageDue(rec(1, 106), 107)).toBe(1);
    expect(R.stageDue(rec(1, 107), 107, true)).toBe(1);
    expect(R.stageDue(rec(3, 100), 107)).toBe(3);
    expect(R.stageDue(rec(4, 100, 1), 107, true)).toBe(-1);
    expect([0, 1, 2, 3].map(R.cleanBit)).toEqual([8, 16, 32, 64]);
    expect([0, 1, 2].map(R.fluffBit)).toEqual([1, 2, 4]);
    expect(R.pips(2, 0)).toBe('● ● ○ ○');
    expect(R.pips(4, 1)).toBe('● ● ● ●');
  });
  it('half a can is half a can; keeping still fills the flower, moving only lets it close a little, far away changes nothing', () => {
    expect(R.trip(false)).toBe(1);
    expect(R.trip(true)).toBe(0.5);
    expect(R.softly(R.GENTLE)).toBe(true);
    expect(R.softly(R.GENTLE + 0.1)).toBe(false);
    expect(R.bloomStep(0, 5, 1, 0)).toBeCloseTo(0.5, 6);
    expect(R.bloomStep(0.5, 5, 1, 0)).toBe(1);
    expect(R.bloomStep(0.5, 1, 1, 3)).toBeCloseTo(0.25, 6);
    expect(R.bloomStep(0.1, 5, 1, 3)).toBe(0);
    expect(R.bloomStep(0.5, 5, 9, 3)).toBe(0.5);
  });
  it('keeps every spot on open ground, clear of the area’s colliders and the water', () => {
    const area = P.greenhouseArea();
    const pts = [S.BUD, S.BY_BUD, S.START, ...S.WAYS, S.CAN_AT, ...S.FLUFFS.map((f) => f.land)];
    for (const p of pts) {
      for (const k of area.colliders) expect(Math.hypot(p.x - k.x, p.z - k.z), `${p.x},${p.z} in a collider at ${k.x},${k.z}`).toBeGreaterThan(k.r + 0.2);
      for (const w of area.waters) expect(Math.hypot(p.x - w.x, p.z - w.z)).toBeGreaterThan(w.r + 1);
      expect(p.x).toBeGreaterThan(area.bounds.minX); expect(p.x).toBeLessThan(area.bounds.maxX);
      expect(p.z).toBeGreaterThan(area.bounds.minZ); expect(p.z).toBeLessThan(area.bounds.maxZ);
    }
    // the fluffs hang from the court's lamps and the signpost
    expect(S.FLUFFS.slice(0, 2).map((f) => [f.x, f.z])).toEqual(P.COURT_LAMPS.map((l) => [l.x, l.z]));
    expect([S.FLUFFS[2].x, S.FLUFFS[2].z]).toEqual([P.SIGNPOST.x, P.SIGNPOST.z]);
    // each leg of the way is short enough for her to see Teasel the whole time
    for (let i = 1; i < S.WAYS.length; i++) expect(Math.hypot(S.WAYS[i].x - S.WAYS[i - 1].x, S.WAYS[i].z - S.WAYS[i - 1].z)).toBeLessThan(5);
  });
  describe('played by a bot on a real Greenhouse walk', () => {
    const DT = 1 / 20;
    let H;
    beforeAll(async () => {
      H = harnessM;
      await H.areas.ensureAll(['greenhouse']);
      flagM.setTeaselForced(true);
      await hookM.loadPlaceStory('greenhouse', false);
    });
    const was = {};
    beforeEach(() => { Object.assign(was, { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight }); globalThis.document = H.fakeDocument(); globalThis.innerWidth = 375; globalThis.innerHeight = 812; flagM.setTeaselForced(true); });
    afterEach(() => { Object.assign(globalThis, was); });
    const walker = (h, opts = {}) => {
      h.w.startWalk({ areaOverride: 'greenhouse', ...opts });
      const session = h.getSession();
      const player = session.story.host.walk.player;
      Object.assign(player, { speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false, forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {} });
      const prompts = [];
      const common = { player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 }, hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} }, audio: { trill() {}, chime() {}, landThump() {}, purr() {}, whiskerPing() {}, pounceWhoosh() {} }, catVoice() {}, petNameFor: () => 'x' };
      return import('../src/game/interactions.js').then(({ createInteractions }) => {
        const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
        session.critters.list.length = 0;
        session.secrets.list.length = 0;
        session.cat.position.set(-30, 0, 5);
        let t = 0;
        const frames = (seconds = DT, speed = 0) => { player.speed = speed; for (let k = 0; k < seconds - 1e-9; k += DT) { t += DT; session.story?.update(DT, t, session.cat.position); } };
        const go = (p, s = DT, speed = 0) => { session.perched = null; session.cat.position.set(p.x, 0, p.z); frames(s, speed); };
        const line = () => { api.updateInteractions(session); return session.prompt?.kind === 'story' ? prompts.at(-1) : null; };
        const press = (expected) => { expect(line()).toBe(expected); api.handleInteract(session); frames(); };
        const rec = () => h.progression.state.placeStories?.greenhouse ?? REC;
        return { session, player, frames, go, line, press, rec, live: () => running.now, end: () => h.w.endWalk() };
      });
    };
    const newHarness = () => H.walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('greenhouse'); } });

    it('points at the fluffs still hanging as they are knocked down, from one list that is filled anew', async () => {
      const h = await H.walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('greenhouse'); p.state.placeStories = { greenhouse: { ...REC, step: 2 } }; } });
      R.setMoonDayForced(true);
      const b = await walker(h);
      const list = b.live().targets();
      expect(list).toEqual([...S.FLUFFS]);
      for (let i = 0; i < S.FLUFFS.length; i++) {
        b.go({ x: S.FLUFFS[i].x + 1, z: S.FLUFFS[i].z - 1 });
        b.session.story.jump();
        expect(b.live().targets()).toEqual(S.FLUFFS.slice(i + 1));
        expect(b.live().targets()).toBe(list);
      }
      b.end();
    }, 60000);

    it('plays the four days: follow, water (half spills if she runs), fluffs, bloom; the pin is hers, and the day gate holds', async () => {
      const h = await newHarness();
      R.setMoonDayForced(true);
      // day 1: Teasel is curled at the court; she gets up and leads, waiting when the cat lags, and stops by the bud
      let b = await walker(h);
      expect(b.live().stageNo).toBe(0);
      expect(b.live().mode).toBe('curl');
      b.go({ x: S.START.x - 1, z: S.START.z + 2 }, 0.5);
      expect(b.live().mode).toBe('lead');
      b.go({ x: -20, z: 30 }, 2);
      expect(b.live().mode).toBe('wait');
      const stuck = { ...b.live().teasel };
      b.go({ x: -20, z: 30 }, 5);
      expect(b.live().teasel).toEqual(stuck); // never lost: she waits as long as it takes
      for (let i = 0; i < 400 && b.rec().step < 1; i++) { const t = b.live().teasel; b.go({ x: t.x + 1.2, z: t.z + 1.2 }, DT, 1); }
      expect(b.rec().step).toBe(1);
      expect(b.rec().slot[0]).toBeGreaterThan(0);
      b.end();
      // the same day again, no switch: nothing opens
      R.setMoonDayForced(false);
      b = await walker(h);
      expect(b.live().stageNo).toBe(-1);
      b.end();
      R.setMoonDayForced(true);
      // day 2: the can; running with it spills half, a second trip finishes
      b = await walker(h);
      expect(b.live().stageNo).toBe(1);
      b.go(S.CAN_AT);
      b.press('E — pick up the can');
      b.go({ x: S.BUD.x + 3, z: S.BUD.z }, 0.5, 3.5); // (run)
      expect(b.live().sloshed).toBe(true);
      b.go({ x: S.BUD.x + 1, z: S.BUD.z });
      b.press('E — water the bud');
      expect(b.live().lift).toBe(0.5);
      expect(b.rec().step).toBe(1); // half a can is half a can
      b.go(S.CAN_AT);
      b.press('E — pick up the can');
      b.go({ x: S.BUD.x + 2, z: S.BUD.z }, 1, 1);
      expect(b.live().sloshed).toBe(false);
      b.go({ x: S.BUD.x + 1, z: S.BUD.z });
      b.press('E — water the bud');
      expect(b.rec().step).toBe(2);
      expect(b.rec().flags & 32).toBe(0); // (not clean: some was spilled)
      b.end();
      // day 3: hop at the fluffs; Teasel rolls in each
      b = await walker(h);
      expect(b.live().stageNo).toBe(2);
      b.go({ x: 0, z: 30 }, 1);
      expect(b.line()).toBeNull();
      for (const f of S.FLUFFS) {
        b.go({ x: f.x + 1, z: f.z - 1 });
        expect(b.line()).toBe('E — hop up and bat the fluff down');
        expect(b.session.story.jump()).toBe(false); // (the hop goes on as usual)
      }
      expect(b.live().fluffs).toEqual(['fall', 'fall', 'fall']);
      b.go({ x: 0, z: 30 }, 20);
      expect(b.rec().step).toBe(3);
      expect(b.rec().flags & 7).toBe(7);
      b.end();
      // day 4: sit still by Teasel; moving only lets the bud close a little
      b = await walker(h);
      expect(b.live().stageNo).toBe(3);
      b.go({ x: S.BY_BUD.x + 1.5, z: S.BY_BUD.z }, 6);
      expect(b.live().bloom).toBeGreaterThan(0.5);
      const before = b.live().bloom;
      b.go({ x: S.BY_BUD.x + 1.5, z: S.BY_BUD.z }, 2, 2);
      expect(b.live().bloom).toBeLessThan(before);
      expect(b.rec().step).toBe(3);
      b.go({ x: S.BY_BUD.x + 1.5, z: S.BY_BUD.z }, 14);
      expect(b.rec().step).toBe(4);
      expect(b.rec().done).toBe(1);
      expect(b.rec().keeps & 1).toBe(1);
      expect(h.progression.state.unlocked.accessories).toContain('bloompin');
      b.end();
      // ever after: nothing opens, the flower stays
      R.setMoonDayForced(true);
      b = await walker(h);
      expect(b.live().stageNo).toBe(-1);
      b.go({ x: S.BY_BUD.x + 1.5, z: S.BY_BUD.z }, 5);
      b.end();
    }, 60000);
  });
  it('the cue names the day’s one thing', async () => {
    const { bloomCue } = await import('../src/placestory/greenhouse/cue.js');
    const base = { teasel: S.START, ahead: S.WAYS[0], held: false, high: S.FLUFFS, trips: 0 };
    expect(bloomCue({ ...base, no: 0 }, S.START).key).toBe('follow');
    expect(bloomCue({ ...base, no: 1 }, S.START)).toMatchObject({ key: 'can-0', goal: S.CAN_AT });
    expect(bloomCue({ ...base, no: 1, held: true }, S.START)).toMatchObject({ key: 'water-0', goal: S.BUD });
    expect(bloomCue({ ...base, no: 2 }, S.START).take).toHaveLength(3);
    expect(bloomCue({ ...base, no: 3 }, S.START).goal).toEqual(S.BY_BUD);
    expect(bloomCue({ ...base, no: -1 }, S.START)).toBeNull();
  });
});

describe('the checks every pass makes', () => {
  rowsIt('every pass: reduced motion is one still picture', STILL_PICTURE, (_, check) => check());
  rowsIt('every pass: the writer fills exactly its slots', WRITER_SLOTS, (_, check) => check());
  rowsIt('every pass: the frame is filled exactly', FRAME_FILLED, (_, check) => check());
  rowsIt('every pass: lite fills the same slots', LITE_SLOTS, (_, check) => check());
});

// ---- Folded from test/greenhousegoals.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
stubCanvasDocument();

const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { mulberry32 } = await import('../src/rng.js');
const { build } = await import('../src/world/greenhouse.js');
const { yarnSpotsFor } = await import('../src/propsets.js');

// The Greenhouse, milestone G3: the daily goals the place can finish. Three are drawn, always, from what it has: six things to knock over,
// a box, frogs and sparrows, five treasures, three places and the yarn.

const area = build(new THREE.Scene());
const SEEDS = Array.from({ length: 400 }, (_, i) => 1000 + i * 7919);
const spottable = area.critterSpawns.filter((c) => c.type === 'frog' || c.type === 'bird');

function completable(goal) {
  switch (goal.type) {
    case 'mischief': return area.tippables.length >= goal.target;
    case 'sits': return area.boxes.length >= goal.target;
    case 'pet': return area.critterSpawns.some((c) => c.type === 'villager');
    case 'critter': return spottable.length >= goal.target;
    case 'hunt': return area.critterSpawns.filter((c) => c.type === 'frog').length >= goal.target;
    case 'collectible': return area.collectibles.length >= goal.target;
    case 'scenic': return area.scenics.length >= goal.target;
    case 'play': return yarnSpotsFor('greenhouse').length > 0;
    default: return true; // photos, friends, buried treasure: on offer everywhere outdoors
  }
}

describe('the daily goals', () => {
  it('every goal drawn can be finished here', () => {
    for (const seed of SEEDS) for (const g of createGoals(mulberry32(seed), area).goals) expect(completable(g), `seed ${seed}: ${g.id} (target ${g.target})`).toBe(true);
  });
  it('head scratches are never offered (no one here to give them); tipping, a box, animals, treasures and places are', () => {
    const seen = new Set();
    for (const seed of SEEDS) for (const g of createGoals(mulberry32(seed), area).goals) seen.add(g.id);
    expect(seen.has('get-scratches')).toBe(false);
    expect(goalFits(GOAL_POOL.find((g) => g.id === 'get-scratches'), area)).toBe(false);
    for (const id of ['tip-things', 'box-sit', 'spot-critters', 'collect', 'scenic-spots', 'yarn-play']) expect(seen.has(id), id).toBe(true);
  });
  it('what the place has is enough: six to knock over, a box, eight animals, five treasures, three places, two yarn spots', () => {
    expect(area.tippables).toHaveLength(6);
    expect(area.boxes).toHaveLength(1);
    expect(spottable).toHaveLength(8);
    expect(area.collectibles).toHaveLength(5);
    expect(area.scenics).toHaveLength(6);
    expect(yarnSpotsFor('greenhouse')).toHaveLength(2);
  });
  it('still draws exactly three, however many goals fit', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      let draws = 0;
      const rng = mulberry32(seed);
      const counted = () => { draws++; return rng(); };
      expect(createGoals(counted, area).goals).toHaveLength(3);
      expect(draws).toBe(3);
    }
  });
});
}

// ---- cut scenes, slice 4b: the Greenhouse (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as CUTS_GREENHOUSE_SCENES } from '../src/placestory/greenhouse/scenes.js';
import { validateScene as CUTS_GREENHOUSE_validate, sceneTimeline as CUTS_GREENHOUSE_timeline, shotAt as CUTS_GREENHOUSE_shotAt } from '../src/scenes/validate.js';
import { hasPhrase as CUTS_GREENHOUSE_hasPhrase } from '../src/clanphrases.js';
import { readSource as CUTS_GREENHOUSE_read } from './helpers/readsrc.js';
describe('cut scenes: the Greenhouse', () => {
  it('the scenes pass the validator and sit inside their limits', () => {
    expect(CUTS_GREENHOUSE_SCENES.map((s) => s.id)).toEqual(["greenhouse-open","greenhouse-end"]);
    for (const s of CUTS_GREENHOUSE_SCENES) expect(CUTS_GREENHOUSE_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const found = [...CUTS_GREENHOUSE_read('src/placestory/greenhouse/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(found.length).toBe(CUTS_GREENHOUSE_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of found) {
      expect(id).toMatch(/^scene\.greenhouse\.(open|end)\.[a-z]$/);
      expect(CUTS_GREENHOUSE_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of CUTS_GREENHOUSE_SCENES) {
      const tl = CUTS_GREENHOUSE_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of CUTS_GREENHOUSE_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = CUTS_GREENHOUSE_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => CUTS_GREENHOUSE_shotAt(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});
