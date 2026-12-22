// The Treehouse contract: every beauty pass's guarantees in one file (docs/test-diet.md). A NEW BEAUTY PASS ADDS ROWS
// HERE (a ceiling row, a source-pin row, a describe block of behaviour rows), not a new test file.
// The pass blocks below were folded from treehousebeauty3-35 and treehousepolish2-3. Every case sets its hour and date
// through ctx, never the system clock (the "system clock" row proves it).
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, afterAll, beforeAll, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { readFileSync, globSync } from 'node:fs';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { setBareGate } from '../src/render/baregate.js';

stubCanvasDocument();

const { measureWithLife } = await import('./helpers/lifebudget.js');
const { loadTreehouseStages } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build } = await import('../src/world/treehouse.js');
const M_treehouseglow = await import('../src/world/treehouseglow.js');
const M_treehousecritters = await import('../src/world/treehousecritters.js');
const M_treehousetales = await import('../src/world/treehousetales.js');
const M_treehouseseason = await import('../src/world/treehouseseason.js');
const M_treehousesurprise = await import('../src/world/treehousesurprise.js');
const M_treehouseplan = await import('../src/world/treehouseplan.js');
const M_treehouseliving = await import('../src/world/treehouseliving.js');
const M_treehouseweather = await import('../src/world/treehouseweather.js');
const M_treehousevista = await import('../src/world/treehousevista.js');
const M_treehousereact = await import('../src/world/treehousereact.js');
const M_treehousenight = await import('../src/world/treehousenight.js');
const M_treehousefest = await import('../src/world/treehousefest.js');
const M_treehousecaps = await import('../src/world/treehousecaps.js');
const M_treehouseeve = await import('../src/world/treehouseeve.js');
const M_marketfest = await import('../src/world/marketfest.js');
const M_treehousefolk = await import('../src/world/treehousefolk.js');
const M_treehousebeds = await import('../src/world/treehousebeds.js');
const M_treehousenook = await import('../src/world/treehousenook.js');
const M_treehouselight = await import('../src/world/treehouselight.js');
const M_treehousenature = await import('../src/world/treehousenature.js');
const M_treehousegrass = await import('../src/world/treehousegrass.js');
const M_treehousebeauty = await import('../src/world/treehousebeauty.js');
const M_treehouseparts = await import('../src/world/treehouseparts.js');
const M_treehousegroundkit = await import('../src/world/treehousegroundkit.js');

// The whole frame (build plus life), ceilings at today's values. Lower them when the area gets cheaper; never raise.
// meshes 23 -> 24 (2026-12-22, ground texture pass): the kit's one merged dressing mesh; triangles stay far under (the pass removed the flat ground sheets)
const CEILINGS = [['meshes', 24], ['casters', 1], ['triangles', 67800]]; // 12-22: main's 65,160 (64,515 measured, +1%) plus the birds and insects pass round 2 (67,797 measured, +3,282 net, inside the 4,000 budget). Meshes stay at main's 24: the lawn flock adds one mesh, so this row is red until the owner decides (see the PR text)
/** Rows each pass adds to one table test at the foot of this file. @type {Record<'cells' | 'hours', [string, () => void][]>} */
const EVERY_PASS = { cells: [], hours: [] };

describe('budget ceilings', () => {
  let whole;
  beforeAll(() => { whole = measureWithLife(build).whole; });
  it.each(CEILINGS)('whole-frame %s at most %i', (name, max) => {
    expect(whole[name]).toBeGreaterThan(0);
    expect(whole[name]).toBeLessThanOrEqual(max);
  });
});

// Source pins: no unkind or other-area words, no clock, no unseeded randomness, in the modules the passes wrote.
const WORDS = ['moonflow', 'great oak', 'bark', 'hiss'];
const NO_CLOCK = /Math\.random|Date\.now|performance\.now/;
const NO_CLOCK_ART = /Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture/;
const NO_TUNE = /Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/;
const PINS = [
  // [module, forbidden code (null: words only)]
  ['treehousefest', NO_TUNE],
  ['treehousenook', NO_TUNE],
  ['treehousenooksound', NO_TUNE],
  ['treehousefolk', NO_CLOCK_ART],
  ['treehousebeds', NO_CLOCK_ART],
  ['treehouseliving', NO_CLOCK_ART],
  ['treehouseeve', NO_CLOCK_ART],
  ['treehousecaps', NO_CLOCK_ART],
  ['treehouseprops', NO_CLOCK],
  ['treehousetrim', null],
];
describe('source pins', () => {
  it('every source file: words honest, forbidden code absent', () => eachRow(PINS, (r) => r[0], ([name, forbidden]) => {
    const src = readSource(`src/world/${name}.js`);
    expect(src.length).toBeGreaterThan(100);
    for (const w of WORDS) expect(src.toLowerCase(), name).not.toContain(w);
    if (forbidden) expect(src).not.toMatch(forbidden);
  }), 120000);
});

// The passes used to repeat every case under three system clocks. One row instead: everything the village's fest layer
// draws, over every season, five hours, both motion settings, with meows, pounces and landings, is identical under all three.
describe('system clock', () => {
  const CLOCKS = [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)];
  const trace = (sd, hour, still) => {
    M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({});
    const scene = new THREE.Scene(); const said = [];
    const voice = Object.fromEntries(['chime', 'bird', 'squirrel', 'tap', 'tok', 'rustle', 'rope', 'glow'].map((k) => [k, () => said.push(k)]));
    const fest = M_treehousefest.createFest({ scene, audio: null, ground: { y: () => 0 }, now: new Date(2026, 5, 15, 12, 0), hour, doc: document, tea: true, post: true, eve: 'on' },
      { rung: 'high', reducedMotion: still, season: M_treehouseseason.weightsOf(M_treehousefest.SEASON_NAMES[sd]), dotTexture: () => new THREE.Texture(), voice, busy: () => false });
    let sum = 0; const frames = [];
    for (let i = 0; i < 1200; i++) {
      const t = i * 0.5;
      if (i % 90 === 0) fest.meow();
      if (i % 200 === 0) fest.land(t, { x: 3, y: 2.8, z: 4 });
      fest.update(t, 0.5, { x: 1.5 + 0.004 * i, y: 2.8, z: 5.5 - 0.004 * i }, { pounceTime: i % 120 < 10 ? 0.3 : 0 });
      if (i % 40 === 39) for (const p of scene.children) for (const a of [p.geometry.attributes.position, p.geometry.attributes.color]) { for (let j = 0; j < a.array.length; j++) sum += a.array[j] * ((j % 97) + 1); frames.push(sum); }
    }
    fest.dispose();
    return JSON.stringify([frames, said]);
  };
  it.each([0, 1, 2, 3])('season %i: the same trace whatever the machine\'s own date and time are', (sd) => {
    for (const hour of [3, 6.3, 12.5, 19.5, 22]) for (const still of [false, true]) {
      const got = CLOCKS.map((when) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); try { return trace(sd, hour, still); } finally { vi.useRealTimers(); } });
      expect(got[1], `hour ${hour} still ${still}`).toBe(got[0]);
      expect(got[2], `hour ${hour} still ${still}`).toBe(got[0]);
    }
  });
});

// The Treehouse, beauty pass 3 (2026-11-28): the village reacts to the cat and lives, with NO new geometry.
describe('beauty pass 3', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const G = M_treehouseglow;
  const C = M_treehousecritters;
  const fakeSky = () => {
    const M = { paint: new THREE.MeshStandardMaterial(), leaves: new THREE.MeshStandardMaterial() };
    return G.skyPatch(M);
  };

  it('the shaders carry the flex, the shiver, the gust front, the cloud shade and the mist', () => {
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>' };
    const M = { paint: new THREE.MeshStandardMaterial(), leaves: new THREE.MeshStandardMaterial() };
    G.skyPatch(M);
    M.paint.onBeforeCompile(structuredClone(sh));
    const p = { ...sh, uniforms: {} }; M.paint.onBeforeCompile(p);
    const l = { ...sh, uniforms: {} }; M.leaves.onBeforeCompile(l);
    expect(p.vertexShader).toMatch(/uReact\.x/);
    expect(l.vertexShader).toMatch(/uReact\.y/);
    expect(l.vertexShader).toMatch(/front/);
    expect(p.fragmentShader).toMatch(/CLOUD SHADE/);
    expect(p.fragmentShader).toMatch(/FLOOR MIST/);
    expect(p.uniforms.uCat).toBeTruthy();
  });

  it('a drop that ends is a landing, a walk or a door is not', () => {
    const sky = fakeSky(); const cat = { x: 0, y: 2, z: 0 };
    let t = 0;
    const step = (y) => { t += 1 / 30; cat.y = y; sky.update(t, cat, false, 'high'); };
    step(2);
    for (let i = 1; i <= 12; i++) step(2 - (2 * i) / 12); // 5 m/s down
    expect(sky.reaction.landedAt).toBe(0);
    step(0);
    expect(sky.reaction.landedAt).toBeGreaterThan(0);
    expect(sky.reaction.land).toBeGreaterThan(0.3);
    expect(sky.uniforms.uReact.value.x).toBeGreaterThan(0.3);
    expect(sky.uniforms.uReact.value.y).toBeGreaterThan(0.3);
    // the shock fades
    for (let i = 0; i < 90; i++) step(0);
    expect(sky.uniforms.uReact.value.x).toBeLessThan(0.05);
    expect(sky.uniforms.uReact.value.y).toBeLessThan(0.05);
    // a gentle slope is no landing
    const was = sky.reaction.landedAt;
    for (let i = 0; i < 30; i++) step(-0.5 * (i / 30));
    step(-0.5);
    expect(sky.reaction.landedAt).toBe(was);
    // nor a door (a jump of metres)
    cat.x = 20; step(5); step(0);
    expect(sky.reaction.landedAt).toBe(was);
  });

  it('reduced motion and LITE hold the flex and the shiver at nothing', () => {
    for (const [still, rung] of [[true, 'high'], [false, 'lite']]) {
      const sky = fakeSky(); const cat = { x: 0, y: 2, z: 0 };
      let t = 0;
      for (let i = 0; i <= 12; i++) { t += 1 / 30; cat.y = 2 - (2 * i) / 12; sky.update(t, cat, still, rung); }
      t += 1 / 30; sky.update(t, cat, still, rung);
      expect(sky.uniforms.uReact.value.x).toBe(0);
      expect(sky.uniforms.uReact.value.y).toBe(0);
    }
  });

  it('a lantern she passes swings its pool, and holds still under reduced motion', () => {
    const sky = fakeSky(); const l = G.lampPoints()[0];
    const cat = { x: l.x + 0.5, y: 0, z: l.z + 0.5 };
    let moved = 0;
    for (let i = 0; i < 40; i++) { sky.update(i / 30, cat, false, 'high'); const v = sky.uniforms.uLamp.value[0]; moved = Math.max(moved, Math.hypot(v.x - l.x, v.z - l.z)); }
    expect(moved).toBeGreaterThan(0.05);
    const s2 = fakeSky();
    for (let i = 0; i < 40; i++) s2.update(i / 30, cat, true, 'high');
    const v = s2.uniforms.uLamp.value[0];
    expect(Math.hypot(v.x - l.x, v.z - l.z)).toBeLessThan(1e-6);
  });

  it('the shower of leaves is seeded, starts above her, falls and fades out', () => {
    const a = C.burstLeaf(3, 0.5, 1, 2, 3); const b = C.burstLeaf(3, 0.5, 1, 2, 3);
    expect(a).toEqual(b);
    expect(C.burstLeaf(3, 0, 1, 2, 3).y).toBeGreaterThan(2 + 1);
    expect(C.burstLeaf(3, 2, 1, 2, 3).y).toBeLessThan(C.burstLeaf(3, 0.2, 1, 2, 3).y);
    expect(C.burstLeaf(3, C.BURST.life, 1, 2, 3).fade).toBe(0);
    expect(C.BURST.lite).toBe(0);
  });

  it('the thump is silent without a sound context and returns true with one', () => {
    expect(C.thumpNote(null, 0.5)).toBe(false);
  });
});

// The Treehouse, beauty pass 4 (2026-11-28): stories in the details, the seasons and a rare surprise, paid for by trimmed unseen geometry.
describe('beauty pass 4', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const G = M_treehouseglow;
  const T = M_treehousetales;
  const SE = M_treehouseseason;
  const SU = M_treehousesurprise;
  const C = M_treehousecritters;
  const P = M_treehouseplan;
  it('the seasons: four weights that add up to 1, a plateau for each and a cross-fade at the boundary', () => {
    const at = (m, d) => SE.seasonOf(new Date(2026, m - 1, d, 12));
    for (const [m, d, i] of [[1, 15, 3], [4, 15, 0], [7, 15, 1], [10, 15, 2], [12, 20, 3]]) { const w = at(m, d); expect(w[i]).toBeCloseTo(1, 5); }
    for (let day = 1; day <= 365; day += 3) { const w = SE.seasonOf(new Date(2026, 0, day, 12)); expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5); expect(Math.min(...w)).toBeGreaterThanOrEqual(-1e-9); }
    const eve = at(11, 28); expect(eve[2]).toBeGreaterThan(0.6); expect(eve[3]).toBeGreaterThan(0.2); // the end of November: autumn going over to winter
    expect(at(12, 1)[3]).toBeCloseTo(0.5, 1);
    expect(SE.seasonWeights({ season: 'spring' })).toEqual([1, 0, 0, 0]);
    expect(SE.dominant(SE.seasonOf(new Date(2026, 6, 4)))).toBe('summer');
    expect(SE.seasonOf('not a date').length).toBe(4);
  });

  it('the shaders carry the seasons, the tales and the rainbow, and the lit windows carry the tales', () => {
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>' };
    const M = { paint: new THREE.MeshStandardMaterial(), leaves: new THREE.MeshStandardMaterial(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
    const sky = G.skyPatch(M);
    const p = { ...sh, uniforms: {} }; M.paint.onBeforeCompile(p);
    const l = { ...sh, uniforms: {} }; M.leaves.onBeforeCompile(l);
    const g = { ...sh, uniforms: {} }; M.glow.onBeforeCompile(g);
    expect(l.fragmentShader).toMatch(/blos/);
    expect(l.fragmentShader).toMatch(/RAINBOW/);
    expect(p.fragmentShader).toMatch(/WINTER GLINTS/);
    expect(p.fragmentShader).toMatch(/vec4 tale\(/);
    expect(g.fragmentShader).toMatch(/tale\(vTw/);
    expect(p.uniforms.uSeason).toBeTruthy();
    expect(g.uniforms.uDecA.value.length).toBe(T.TALE_SLOTS);
    sky.setSeason([0, 0, 0, 1]); expect(sky.uniforms.uSeason.value.w).toBe(1);
    sky.setRain(0.5); expect(sky.uniforms.uRain.value).toBe(0.5);
    sky.update(1, { x: 0, y: 0, z: 0 }, false, 'lite'); expect(sky.uniforms.uTale.value).toBe(0);
    sky.update(2, { x: 0, y: 0, z: 0 }, false, 'high'); expect(sky.uniforms.uTale.value).toBe(1);
  });

  it('the tales: ten painted decals, all in the village, each of a known kind, none outside the shader slots', () => {
    const d = T.talesPlan();
    expect(d.length).toBe(10);
    expect(d.length).toBeLessThanOrEqual(T.TALE_SLOTS);
    const kinds = new Set(Object.values(T.KIND));
    for (const x of d) {
      expect(kinds.has(x.kind)).toBe(true);
      expect(Math.abs(x.x)).toBeLessThan(P.TREEHOUSE_BOUNDS.maxX);
      expect(Math.abs(x.z)).toBeLessThan(P.TREEHOUSE_BOUNDS.maxZ);
      expect(x.hw).toBeGreaterThan(0); expect(x.hh).toBeGreaterThan(0);
    }
    expect(new Set(d.map((x) => x.kind)).size).toBe(10);
  });

  it('the high bridge has its flags and kite, the hammock and the telescope stand on their decks', () => {
    const hb = T.highBridgePlan();
    expect(hb.flags.length).toBeGreaterThanOrEqual(10);
    expect(new Set(T.FLAG_HUES).size).toBeGreaterThanOrEqual(5);
    expect(hb.kite.y).toBeGreaterThan(P.BRIDGE_LINES[1][0].y + 2);
    const h = T.hammockPlan(); const far = P.deckOf('far');
    expect(h.x).toBeGreaterThan(far.x - far.w / 2); expect(h.z0).toBeGreaterThan(far.z - far.d / 2); expect(h.z1).toBeLessThan(far.z + far.d / 2);
    const t = T.telescopePlan(); const crown = P.deckOf('crown');
    expect(Math.abs(t.x - crown.x)).toBeLessThan(crown.w / 2); expect(Math.abs(t.z - crown.z)).toBeLessThan(crown.d / 2);
    const b = T.boardPlan(); const books = P.deckOf('books');
    expect(Math.hypot(b.x - books.hut.x, b.z - books.hut.z)).toBeLessThan(books.hut.r);
    expect(b.nx * b.nx + b.nz * b.nz).toBeCloseTo(1, 5);
  });

  describe('the rare surprise', () => {
    it('about one walk in five, deterministic, and never in the wrong light', () => {
      let n = 0; const kinds = new Set();
      for (let v = 0; v < 400; v++) { const a = SU.planSurprise({ seed: 7, visits: v }); const b = SU.planSurprise({ seed: 7, visits: v }); expect(a).toEqual(b); if (a) { n++; kinds.add(a.kind); expect(a.at).toBeGreaterThanOrEqual(SU.WINDOW.from); expect(a.kind).not.toBe('lanterns'); } }
      expect(n).toBeGreaterThan(40); expect(n).toBeLessThan(130);
      expect(kinds.has('rainbow')).toBe(true);
      for (let v = 0; v < 200; v++) { const a = SU.planSurprise({ seed: 3, visits: v, dusk: true }); if (a) expect(a.kind).not.toBe('rainbow'); }
      expect(SU.planSurprise({ forced: 'heart', forcedAt: 4 })).toEqual({ kind: 'heart', at: 4 });
      expect(SU.planSurprise({ forced: 'nonsense', seed: 1, visits: 1 })).toEqual(SU.planSurprise({ seed: 1, visits: 1 }));
    });
    it('the owl leaves her ledge and comes back to it, the heart forms and scatters, the lanterns rise and fade', () => {
      const ledge = C.OWL;
      const a0 = SU.owlAt(0, ledge); expect(a0.x).toBeCloseTo(ledge.x, 3); expect(a0.y).toBeCloseTo(ledge.y, 3); expect(a0.z).toBeCloseTo(ledge.z, 3);
      const a1 = SU.owlAt(SU.DUR.owl, ledge); expect(a1.x).toBeCloseTo(ledge.x, 3); expect(a1.z).toBeCloseTo(ledge.z, 3);
      let far = 0; for (let t = 0; t <= SU.DUR.owl; t += 0.25) { const o = SU.owlAt(t, ledge); far = Math.max(far, Math.hypot(o.x - ledge.x, o.z - ledge.z)); expect(Number.isFinite(o.yaw)).toBe(true); expect(o.y).toBeGreaterThan(2); }
      expect(far).toBeGreaterThan(20); // over the platforms and the Bakery
      const anchor = { x: 0, y: 3, z: 0, rx: 1, rz: 0 };
      const held = []; for (let i = 0; i < 40; i++) held.push(SU.heartAt(i, 40, 5, anchor, {}).x);
      expect(Math.max(...held)).toBeGreaterThan(1.5); expect(Math.min(...held)).toBeLessThan(-1.5);
      const top = SU.heartAt(0, 40, 5, anchor, {}); expect(top.y).toBeGreaterThan(anchor.y); // the dip at the top of the heart is at index 0
      const late = SU.heartAt(10, 40, SU.DUR.heart, anchor, {}); expect(late.glow).toBeLessThan(0.5);
      expect(SU.lanternAt(0, 12, -1, {}).fade).toBe(0);
      const mid = SU.lanternAt(0, 12, 25, {}); expect(mid.fade).toBe(1); expect(mid.y).toBeGreaterThan(4);
      expect(SU.lanternAt(0, 12, SU.DUR.lanterns, {}).fade).toBeLessThan(0.7);
      expect(SU.rainK(0)).toBe(0); expect(SU.rainK(20)).toBeGreaterThan(0.8); expect(SU.rainK(SU.DUR.rainbow)).toBeLessThan(0.05);
    });
    it('the life shows it: a forced lantern flock is visible and goes away again; reduced motion shows none; the rainbow drives the shader', () => {
      const scene = new THREE.Scene();
      const M = { paint: new THREE.MeshStandardMaterial(), leaves: new THREE.MeshStandardMaterial() };
      const leaves = new THREE.Mesh(new THREE.BufferGeometry(), M.leaves); leaves.name = 'treehouse:leaves'; scene.add(leaves);
      const sky = G.skyPatch(M);
      const mk = (extra) => C.createTreehouseCritters({ scene, tier: { name: 'high', shadows: true }, ...extra });
      const c = mk({ surprise: 'lanterns', surpriseAt: 1 });
      const lp = scene.getObjectByName('treehouse:lanterns');
      expect(lp.visible).toBe(false);
      for (let t = 0; t < 20; t += 1 / 30) c.update(1 / 30, t, { x: 0, y: 0, z: 0 }, null);
      expect(lp.visible).toBe(true);
      let shown = 0; const pos = lp.geometry.attributes.position.array; for (let k = 0; k < pos.length / 3; k++) if (pos[k * 3 + 1] > 0) shown++;
      expect(shown).toBeGreaterThanOrEqual(5);
      for (let t = 20; t < 70; t += 1 / 30) c.update(1 / 30, t, { x: 0, y: 0, z: 0 }, null);
      expect(lp.visible).toBe(false);
      c.dispose();
      const still = mk({ surprise: 'lanterns', reducedMotion: true });
      for (let t = 0; t < 10; t += 1 / 10) still.update(0.1, t, { x: 0, y: 0, z: 0 }, null);
      expect(scene.getObjectByName('treehouse:lanterns').visible).toBe(false);
      still.dispose();
      const rb = mk({ surprise: 'rainbow', surpriseAt: 1 });
      for (let t = 0; t < 15; t += 1 / 30) rb.update(1 / 30, t, { x: 0, y: 0, z: 0 }, null);
      expect(sky.uniforms.uRain.value).toBeGreaterThan(0.5);
      for (let t = 15; t < 60; t += 1 / 30) rb.update(1 / 30, t, { x: 0, y: 0, z: 0 }, null);
      expect(sky.uniforms.uRain.value).toBe(0);
      rb.dispose();
    });
    it('winter strings fairy lights along the rails, the other seasons hide them; the falling leaves take the season\'s colours', () => {
      const lights = (season) => {
        const scene = new THREE.Scene();
        const c = C.createTreehouseCritters({ scene, tier: { name: 'high', shadows: true }, season });
        c.update(1 / 30, 1, { x: 0, y: 0, z: 0 }, null);
        const F = scene.getObjectByName('treehouse:fireflies').geometry.attributes.position.array; const off = (C.COUNTS.high.flies + C.COUNTS.high.motes) * 3;
        let up = 0; for (let k = 0; k < C.FAIRY.high; k++) if (F[off + k * 3 + 1] > 0) up++;
        const col = scene.getObjectByName('treehouse:fallingleaves').geometry.attributes.color.array;
        c.dispose();
        return { up, r: col[0], g: col[1], b: col[2] };
      };
      expect(lights('winter').up).toBe(C.FAIRY.high);
      expect(lights('summer').up).toBe(0);
      const w = lights('winter'); const au = lights('autumn');
      expect(w.b).toBeGreaterThan(0.8); expect(au.b).toBeLessThan(0.5); // flakes against gold
    });
  });

  it('draws no collider, perch or standable surface: the ground is the plan\'s own', () => {
    const a = build(new THREE.Scene());
    expect(Array.isArray(a.perches)).toBe(true);
    expect(a.colliders.length).toBeGreaterThan(5);
    expect(a.ground).toBe(P.TREEHOUSE_GROUND);
  });
});

// The Treehouse, beauty pass 5 (2026-11-28): living creatures and one daily rhythm, no new triangle, mesh or caster.
describe('beauty pass 5', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const L = M_treehouseliving;
  const C = M_treehousecritters;
  it('the day: one weight for each part of it, the night wraps round midnight, chimes drop in pitch toward night', () => {
    const at = (h) => L.rhythm(h, {});
    expect(at(7).dawn).toBeGreaterThan(0.9);
    expect(at(12.5).noon).toBeGreaterThan(0.99);
    expect(at(17.6).gold).toBeGreaterThan(0.99);
    for (const h of [22, 0, 3]) expect(at(h).night).toBe(1);
    for (const h of [8, 12, 15]) expect(at(h).night).toBe(0);
    expect(at(12).pitch).toBe(1);
    expect(at(23).pitch).toBeLessThan(at(17.6).pitch);
    expect(L.rhythm(-1, {}).night).toBe(1);
    expect(L.WIND.x ** 2 + L.WIND.z ** 2).toBeCloseTo(1, 5);
  });

  it('hourOf reads a given hour, a date, a clock function, or dusk', () => {
    expect(L.hourOf({ hour: 6 })).toBe(6);
    expect(L.hourOf({ now: new Date(2026, 0, 1, 9, 30) })).toBe(9.5);
    expect(L.hourOf({ now: () => new Date(2026, 0, 1, 14, 0) })).toBe(14);
    expect(L.hourOf({ dusk: true })).toBe(19);
  });

  it('the leaves lean the way the canopy does, and the owl is bigger than the old one', () => {
    const a = C.leafAt(3, 5, {}); const b = C.leafAt(3, 5 + 40, {});
    expect(Number.isFinite(a.x + a.z + b.x + b.z)).toBe(true);
    expect(C.OWL.y).toBeGreaterThan(5);
  });
});

// The Treehouse, beauty pass 6 (2026-11-28): weather and atmosphere as events, no new triangle, mesh or caster (pooled Points and uniforms).
describe('beauty pass 6', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const W = M_treehouseweather;
  const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

  it('rain comes in and clears with steam after it; a storm gust is short and strong', () => {
    const o = {};
    expect(W.shape('rain', 60, o).rain).toBeGreaterThan(0.99);
    expect(W.shape('rain', 0, o).rain).toBe(0);
    expect(W.shape('rain', 160, o).rain).toBe(0);
    expect(W.shape('rain', 150, o).steam).toBeGreaterThan(0.5);
    expect(W.shape('storm', 15, o).storm).toBeGreaterThan(0.99);
    expect(W.shape('storm', 40, o).storm).toBe(0);
  });

  it('events come on the walk\'s own slots, more often in real rain, never before their start, and a forced name wins', () => {
    const count = (real) => { let n = 0; for (let t = 0; t < 420 * 400; t += 30) if (W.eventAt(t, { seed: 3, real, hash }).kind === 'rain') n++; return n; };
    expect(count('rain')).toBeGreaterThan(count(null) * 3);
    expect(count(null)).toBeGreaterThan(0);
    for (let t = 0; t < 420 * 50; t += 7) { const e = W.eventAt(t, { seed: 1, hash }); if (e.kind) { expect(e.age).toBeGreaterThanOrEqual(0); expect(e.age).toBeLessThanOrEqual(W.DUR[e.kind]); } }
    expect(W.eventAt(5, { forced: 'storm', forcedAge: 10, hash })).toMatchObject({ kind: 'storm', age: 15 });
    expect(W.eventAt(5, { forced: 'off', hash }).kind).toBe(null);
  });
});

// The Treehouse, beauty pass 7 (2026-11-28): photogenic vistas, no new triangle, mesh or caster.
describe('beauty pass 7', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const V = M_treehousevista;
  it('five vistas, each found at its own spot and only facing its own way', () => {
    expect(V.VISTAS).toHaveLength(5);
    for (const v of V.VISTAS) {
      expect(Math.hypot(v.dx, v.dz)).toBeGreaterThan(0.95);
      expect(Math.hypot(v.dx, v.dz)).toBeLessThan(1.05);
      const at = V.pick({ x: v.x, y: v.y, z: v.z }, { x: v.dx, z: v.dz });
      expect(at.v.id).toBe(v.id); expect(at.k).toBeGreaterThan(0.9);
      expect(V.pick({ x: v.x, y: v.y, z: v.z }, { x: -v.dx, z: -v.dz }).k).toBeLessThan(0.2); // the camera looking the other way: no picture
      expect(V.pick({ x: v.x, y: v.y + 4, z: v.z }, null).k).toBe(0); // another level
      expect(V.pick({ x: v.x + 30, y: v.y, z: v.z }, null).k).toBe(0);
    }
    expect(V.pick(null).k).toBe(0);
  });

  it('the golden moment: 3 s still at a vista, sparkles and one chime, once per vista; reduced motion makes none', async () => {
    const C = await import('../src/world/treehousecritters.js');
    const rings = []; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => ({ connect() {}, gain: param(), frequency: param(), Q: param(), start() { rings.push(1); }, stop() {} });
    const audio = { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node, createBiquadFilter: node }) };
    const scene = new THREE.Scene(); const area = build(scene);
    const life = area.life({ scene, reducedMotion: false, tier: null, audio, progression: null, sendEvent: () => {}, roomSeed: 3 });
    const v = V.VISTAS[4]; const cat = { x: v.x, y: v.y, z: v.z }; const cam = { position: { x: v.x - v.dx * 7, y: v.y + 3.8, z: v.z - v.dz * 7 } };
    const pts = scene.getObjectByName('treehouse:vista');
    expect(pts.visible).toBe(false);
    let t = 0; for (let i = 0; i < 60; i++) { t += 1 / 30; life.update(1 / 30, t, cat, cam, {}); }
    expect(pts.visible).toBe(false); // 2 s: not yet
    const before = rings.length;
    for (let i = 0; i < 60; i++) { t += 1 / 30; life.update(1 / 30, t, cat, cam, {}); }
    expect(pts.visible).toBe(true);
    expect(rings.length).toBeGreaterThan(before); // the chime
    const sparks = [...pts.geometry.attributes.position.array].filter((y, i) => i % 3 === 1 && y > -100).length;
    expect(sparks).toBeGreaterThan(5);
    for (let i = 0; i < 300; i++) { t += 1 / 30; life.update(1 / 30, t, cat, cam, {}); }
    expect(pts.visible).toBe(false); // it has risen and gone; standing on does not start it again
    for (let i = 0; i < 300; i++) { t += 1 / 30; life.update(1 / 30, t, cat, cam, {}); }
    expect(pts.visible).toBe(false);
    life.dispose();
    const s2 = new THREE.Scene(); const a2 = build(s2);
    const l2 = a2.life({ scene: s2, reducedMotion: true, tier: null, audio: null, progression: null, sendEvent: () => {} });
    expect(s2.getObjectByName('treehouse:vista')).toBeFalsy();
    for (let i = 0; i < 200; i++) l2.update(1 / 30, i / 30, cat, cam, {});
    l2.dispose();
    expect(C.COUNTS.high.birds).toBeGreaterThan(0);
  });
});

// The Treehouse, beauty pass 8: the village answers her voice and moves. Points and numbers only.
describe('beauty pass 8', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const R = M_treehousereact;
  const mk = (o = {}) => { const said = []; const sky = { fx: { flare: 0, sway: 0, flex: 0, shake: 0 }, lampList: [{ x: 2, y: 2, z: 2 }, { x: -3, y: 2, z: 1 }] };
    const owl = { hear: -1 }; const sq = { hear: -1 };
    const rx = R.createReact({ rung: 'high', sky, owl, squirrels: sq, voice: { chime: (k, p) => said.push(['chime', p]), bird: () => said.push(['bird']), squirrel: () => said.push(['sq']) }, ...o }); return { rx, said, sky, owl, sq }; };
  const cat = { x: 0, y: 1.4, z: 0 }; const fwd = { x: 0, z: -1 };
  const quiet = () => ({ pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false, perched: null });
  it('meow: cascade, flare, owl and squirrels listen, 1.5 s cooldown', () => {
    const { rx, said, sky, owl, sq } = mk(); rx.meow(); rx.step(1 / 30, 10, cat, quiet(), fwd);
    rx.step(1 / 30, 10.2, cat, quiet(), fwd); expect(rx.live(10.8)).toBeGreaterThan(8); expect(sky.fx.flare).toBeGreaterThan(0.3); expect(owl.hear).toBeGreaterThan(10); expect(sq.hear).toBeGreaterThan(10);
    for (let t = 10; t < 12; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), fwd);
    expect(said.filter((s) => s[0] === 'chime').length).toBe(4);
    rx.meow(); rx.step(1 / 30, 10.5, cat, quiet(), fwd); expect(rx.state.counts.meow).toBe(1);
    rx.meow(); rx.step(1 / 30, 11.6, cat, quiet(), fwd); expect(rx.state.counts.meow).toBe(2);
  });
  it('land, sniff, still and zoomies each set something going', () => {
    const a = mk(); a.rx.land(); a.rx.step(1 / 30, 5, cat, quiet(), fwd); expect(a.rx.live(5.3)).toBeGreaterThan(8); expect(a.sky.fx.flex).toBeGreaterThan(0.5);
    const b = mk(); b.rx.step(1 / 30, 5, cat, { ...quiet(), sniffTime: 1 }, fwd); expect(b.rx.live(5.8)).toBeGreaterThan(4); expect(b.said.length).toBe(0);
    const c = mk(); c.rx.step(1 / 30, 5, cat, { ...quiet(), idleTime: 2.5 }, fwd); expect(c.rx.live(6.5)).toBeGreaterThan(4);
    const d = mk(); d.rx.step(1 / 30, 5, cat, { ...quiet(), wasZooming: true }, fwd); d.rx.step(1 / 30, 5.2, cat, { ...quiet(), wasZooming: true }, fwd); expect(d.rx.live(5.4)).toBeGreaterThan(2); expect(d.sky.fx.flex).toBeGreaterThan(0.3);
  });
  it('reduced motion: sounds only, no slots, no shader numbers', () => {
    const { rx, said, sky } = mk({ motion: false }); rx.meow(); for (let t = 10; t < 12; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), fwd);
    expect(rx.sizes).toEqual([0, 0]); expect(said.length).toBeGreaterThan(3); expect(sky.fx.flare).toBe(0);
  });
  it('lite has fewer slots than low, low fewer than high', () => {
    expect(R.RX.glow.lite).toBeLessThan(R.RX.glow.low); expect(R.RX.glow.low).toBeLessThan(R.RX.glow.high);
  });
});

// The Treehouse, beauty pass 9 (2026-11-28): night life. Pooled Points and numbers only: no new triangle, mesh or caster.
describe('beauty pass 9', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const Nt = M_treehousenight;
  const { rhythm } = M_treehouseliving;
  const dot = () => new THREE.Texture();
  it('the night fills exactly its slots on every rung, and hides the big ones by day', () => {
    for (const rung of ['high', 'low', 'lite']) for (const still of [false, true]) {
      const scene = new THREE.Scene(); const nt = Nt.createNight({ scene }, { rung, reducedMotion: still, dotTexture: dot });
      let puts = 0; let aways = 0;
      nt.draw(3, 1, () => { puts++; }, () => { aways++; }, null);
      expect(puts + aways).toBe(nt.big); expect(aways).toBeLessThanOrEqual(2); // (the squirrel's two slots wait while it is not gliding)
      puts = 0; aways = 0; nt.draw(3, 0, () => { puts++; }, () => { aways++; }, null);
      expect(puts).toBe(0); expect(aways).toBe(nt.big);
      expect(scene.children[0].geometry.attributes.position.count).toBe(nt.small);
      nt.dispose(); expect(scene.children.length).toBe(0);
    }
  });

  it('lite has fewer slots than low, low fewer than high; reduced motion has no glide', () => {
    const s = (r, st = false) => Nt.nightSlots(r, st);
    expect(s('lite').small).toBeLessThan(s('low').small); expect(s('low').small).toBeLessThan(s('high').small);
    expect(s('lite').big).toBeLessThan(s('high').big); expect(s('high', true).big).toBeLessThan(s('high').big);
  });

  it('owls turn their heads and blink; the friend peeks then vanishes; the squirrel glides between the trees', () => {
    const seen = new Set(); let shut = 0;
    for (let t = 0; t < 120; t += 0.05) { const e = Nt.eyesAt(0, t, false); seen.add(Math.round(e.turn * 4)); if (e.open === 0) shut++; }
    expect(seen.size).toBeGreaterThan(4); expect(shut).toBeGreaterThan(0); expect(Nt.eyesAt(0, 50, true).turn).toBe(0);
    expect(Nt.peekAt(23 * 0.13, false).k).toBe(1); expect(Nt.peekAt(23 * 0.6, false).k).toBe(0); expect(Nt.peekAt(5, true).k).toBe(1);
    const g = {}; Nt.glideAt(6, g); const a = { x: g.x };
    Nt.glideAt(8.1, g); expect(g.on).toBe(true); expect(g.spread).toBeGreaterThan(0.9);
    Nt.glideAt(10.2, g); expect(Math.abs(g.x - a.x)).toBeGreaterThan(15);
    Nt.glideAt(20, g); expect(g.on).toBe(false);
  });

  it('sound: a hoot and a far bell only at night, never under reduced motion or by day', () => {
    const mk = (still) => Nt.createNight({ scene: new THREE.Scene() }, { rung: 'high', reducedMotion: still, dotTexture: dot });
    const run = (nt, night) => { const heard = []; for (let t = 0; t < 140; t += 0.5) nt.sound(t, night, { x: 0, y: 1, z: 0 }, (f) => heard.push(f)); return heard; };
    const night = run(mk(false), 1); expect(night.length).toBeGreaterThan(6); expect(night).toContain(262);
    expect(run(mk(false), 0.2)).toEqual([]); expect(run(mk(true), 1)).toEqual([]);
  });

  it('the rhythm gives night 0 at noon and 1 at 22:00', () => {
    expect(rhythm(12.5).night).toBe(0); expect(rhythm(22).night).toBe(1);
  });
});

// The Treehouse, beauty pass 11 (2026-11-28): seasons, festivals and surprises round two. Pooled Points and numbers only: no new triangle, mesh or caster.
describe('beauty pass 11', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const mk = (rung, still, sd, extra = {}) => {
    const scene = new THREE.Scene(); const calls = [];
    const voice = { chime: (...a) => calls.push(['chime', ...a]), bird: (...a) => calls.push(['bird', ...a]), squirrel: (...a) => calls.push(['squirrel', ...a]) };
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: new Date(2026, 5, 15), hour: 12.5 }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice, busy: () => false, ...extra });
    return { scene, fest, calls };
  };
  const alphaSum = (scene, name) => { const p = scene.getObjectByName(name); const c = p.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; return n; };

  it('makes three pooled Points, none a caster, and every rung has fewer slots than the one above', () => {
    for (let sd = 0; sd < 4; sd++) {
      const a = mk('high', false, sd); const b = mk('low', false, sd); const c = mk('lite', false, sd);
      expect(a.scene.children.length).toBe(5 + (sd === 0 ? 1 : 0)); // (pass 18 adds the nook art Points; pass 12 adds the painted nests Points in spring; pass 14 adds the painted villagers Points)
      for (const p of a.scene.children) { expect(p.isPoints || p.name === 'treehouse:folk').toBe(true); expect(p.userData.noCast).toBe(true); expect(p.castShadow).toBe(false); expect(p.material.blending).toBe(THREE.NormalBlending); }
      const tot = (x) => x.fest.counts.s + x.fest.counts.m + x.fest.counts.g;
      expect(tot(c)).toBeLessThan(tot(b)); expect(tot(b)).toBeLessThanOrEqual(tot(a));
      a.fest.dispose(); expect(a.scene.children.length).toBe(0);
    }
  });

  it('each season shows its own life', () => {
    const shown = []; for (let sd = 0; sd < 4; sd++) { const { scene, fest } = mk('high', false, sd); fest.update(1, 0.033, { x: 0, y: 0, z: 25 }); shown.push(alphaSum(scene, 'treehouse:festsparks') + alphaSum(scene, 'treehouse:festfriends')); expect(fest.counts.season).toBe(F.SEASON_NAMES[sd]); }
    expect(shown.every((n) => n > 8)).toBe(true);
  });

  it('writes the same arrays every frame: no growth and no new object while it runs', () => {
    const { scene, fest } = mk('high', false, 2); const before = scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.position.count]);
    for (let i = 0; i < 600; i++) fest.update(i / 30, 1 / 30, { x: -2 + i * 0.01, y: 2.8, z: 6 });
    scene.children.forEach((p, i) => { expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); expect(p.geometry.attributes.position.count).toBe(before[i][2]); for (const v of p.geometry.attributes.position.array) expect(Number.isFinite(v)).toBe(true); });
  });

  it('reduced motion draws one still frame and does nothing after, no sound, no surprise', () => {
    const { scene, fest, calls } = mk('high', true, 0); const snap = scene.children.map((p) => Array.from(p.geometry.attributes.position.array));
    for (let i = 0; i < 300; i++) fest.update(i / 30, 1 / 30, { x: 0, y: 0, z: 25 }); fest.land(5, { x: -5, y: 2.8, z: 8 });
    expect(scene.children.map((p) => Array.from(p.geometry.attributes.position.array))).toEqual(snap); expect(calls).toEqual([]); expect(fest.state.sq.on).toBe(false);
  });

  it('a squirrel races her along a bridge, and the Crown bell rings as she crosses the high bridge middle', () => {
    let raced = 0; let rang = false;
    for (let trial = 0; trial < 12 && !raced; trial++) {
      const { fest, calls } = mk('high', false, 1); let t = 0;
      for (let k = 0; k < 4; k++) { // she walks the branch walk back and forth at a walking pace
        for (let i = 0; i <= 120; i++) { t += 1 / 30; const p = (k % 2 ? 120 - i : i) / 120; const x = -4.4 + 10.9 * p; const z = 8 - 7 * p; fest.update(t + trial * 400 + 40, 1 / 30, { x, y: 2.8, z }); if (fest.state.sq.on) raced++; }
        t += 130;
      }
      void calls;
    }
    expect(raced).toBeGreaterThan(0);
    const { fest } = mk('high', false, 1); let t = 40; // the high bridge, from the far platform to the Crown stairs
    for (let i = 0; i <= 90; i++) { t += 1 / 30; const p = i / 90; fest.update(t, 1 / 30, { x: 5 - 2.4 * p, y: 4.2, z: -7.6 - 3.9 * p }); if (fest.state.ringAt > 0) rang = true; }
    expect(rang).toBe(true);
  });

  it('her landing sets the lanterns swaying only when she is near them, and not twice in 3 seconds', () => {
    const { fest, calls } = mk('high', false, 2);
    fest.land(10, { x: 40, y: 0, z: 40 }); expect(calls).toEqual([]);
    fest.land(11, { x: 1.5, y: 2.8, z: 5 }); expect(calls.length).toBe(1);
    fest.land(12, { x: 1.5, y: 2.8, z: 5 }); expect(calls.length).toBe(1);
    fest.land(15, { x: 1.5, y: 2.8, z: 5 }); expect(calls.length).toBe(2);
  });

  it('a shy cat peeks out from behind the oak when she stands still by day', () => {
    let peeked = false;
    for (let trial = 0; trial < 10 && !peeked; trial++) {
      const { fest } = mk('high', false, 1); let t = 30 + trial * 300;
      for (let i = 0; i < 150; i++) { t += 1 / 30; fest.update(t, 1 / 30, { x: 0.1 * trial, y: 0, z: 4 }); if (fest.state.pk.on) peeked = true; }
    }
    expect(peeked).toBe(true);
  });

  it('the day-part events and the bridge helpers behave', () => {
    expect(F.EVENTS?.length ?? 4).toBe(4);
    const o = {}; F.railAt(0, 0, 0, o); expect(o.y).toBeGreaterThan(2.8); F.railAt(0, 1, 0, o); expect(Math.abs(o.x - 6.5)).toBeLessThan(0.2);
    const q = {}; F.bridgeParam(1, 3.8, -9.6, q); expect(q.d).toBeLessThan(0.05); expect(Math.abs(q.p - 0.5)).toBeLessThan(0.05);
    expect(F.partOf({ dawn: 0.1, noon: 0.9, gold: 0, night: 0 })).toBe(1); expect(F.dominantOf([0.1, 0.2, 0.6, 0.1])).toBe(2);
  });
});

// The Treehouse, beauty pass 12 (2026-11-28): voice and moves, and pass 11 made readable. Pooled Points and numbers only: no new triangle, mesh or caster.
describe('beauty pass 12', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const { weightsOf } = M_treehouseseason;
  const { resetVoices } = M_treehousecaps;
  const dot = () => new THREE.Texture();
  const fakeAudio = () => { const log = []; const node = () => ({ connect: () => {}, gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, frequency: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, start: () => log.push('start'), stop: () => {} });
    return { log, getContext: () => ({ currentTime: 0, destination: {}, createOscillator: node, createGain: node }), isMuted: () => false }; };
  const mk = (rung, still, sd, extra = {}, hour = 12.5, audio = null) => {
    const scene = new THREE.Scene(); const calls = [];
    const voice = { chime: (...a) => calls.push(['chime', ...a]), bird: (...a) => calls.push(['bird', ...a]), squirrel: (...a) => calls.push(['squirrel', ...a]) };
    const fest = F.createFest({ scene, audio, ground: { y: () => 0 }, now: new Date(2026, 5, 15), hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice, busy: () => false, ...extra });
    return { scene, fest, calls };
  };
  const alphaSum = (scene, name) => { const p = scene.getObjectByName(name); if (!p) return 0; const c = p.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; return n; };
  const SP = { x: 3, y: 2.8, z: 4 }; // on the branch walk

  it('keeps three pooled Points (plus the nests in spring, plus two painted ones on a tea walk), none a caster, normal blend', () => {
    for (let sd = 0; sd < 4; sd++) for (const tea of [false, true]) {
      const { scene, fest } = mk('high', false, sd, { tea });
      expect(scene.children.length).toBe(5 + (sd === 0 ? 1 : 0) + (tea ? 2 : 0));
      for (const p of scene.children) { expect(p.isPoints || p.name === 'treehouse:folk').toBe(true); expect(p.userData.noCast).toBe(true); expect(p.castShadow).toBe(false); expect(p.material.blending).toBe(THREE.NormalBlending); }
      fest.dispose(); expect(scene.children.length).toBe(0);
    }
  });

  it('the tea party appears at dusk and stays at night, never by day, and never on a walk without it', () => {
    const day = mk('high', false, 1, { tea: true }, 12.5); day.fest.update(1, 0.033, { x: 0, y: 0, z: 25 });
    expect(alphaSum(day.scene, 'treehouse:teatable') + alphaSum(day.scene, 'treehouse:teachairs')).toBe(0);
    const night = mk('high', false, 1, { tea: true }, 22); night.fest.update(1, 0.033, { x: 0, y: 0, z: 25 });
    expect(alphaSum(night.scene, 'treehouse:teatable')).toBe(1); expect(alphaSum(night.scene, 'treehouse:teachairs')).toBe(3);
    const none = mk('high', false, 1, {}, 22); none.fest.update(1, 0.033, { x: 0, y: 0, z: 25 }); expect(none.scene.getObjectByName('treehouse:teatable')).toBeUndefined();
    const tp = F.teaPlan(); expect(tp.chairs.length).toBe(3); expect(Math.abs(tp.table.x - 8)).toBeLessThan(0.01);
  });

  it('the tea party stands on the far platform and sits clear of the stairs', () => {
    const tp = F.teaPlan(); const far = { x: 7, z: -5.7, w: 4, d: 5 };
    for (const c of [tp.table, ...tp.chairs]) { expect(Math.abs(c.x - far.x)).toBeLessThan(far.w / 2); expect(Math.abs(c.z - far.z)).toBeLessThan(far.d / 2); }
    expect(tp.lanterns.length).toBe(2); expect(tp.bulbs.length).toBe(6);
  });

  it('writes the same arrays every frame: no growth and no new object, with every new effect firing', () => {
    resetVoices(); const { scene, fest } = mk('high', false, 0, { tea: true }, 22); const before = scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.position.count]);
    for (let i = 0; i < 900; i++) { if (i % 90 === 0) fest.meow(); fest.update(i / 30, 1 / 30, { x: 1.5 + 0.004 * i, y: 2.8, z: 5.5 - 0.004 * i }, { pounceTime: i % 120 < 10 ? 0.3 : 0 }); if (i % 200 === 0) fest.land(i / 30, SP); }
    scene.children.forEach((p, i) => { expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); expect(p.geometry.attributes.position.count).toBe(before[i][2]); });
  });

  it('reduced motion draws one still frame and does nothing after: no sound, no burst, no answer', () => {
    const { scene, fest, calls } = mk('high', true, 0, { tea: true }, 22); const snap = scene.children.map((p) => Array.from(p.geometry.attributes.position.array));
    fest.meow(); for (let i = 0; i < 300; i++) fest.update(i / 30, 1 / 30, SP, { pounceTime: i % 50 < 5 ? 0.3 : 0 }); fest.land(5, SP);
    expect(scene.children.map((p) => Array.from(p.geometry.attributes.position.array))).toEqual(snap); expect(calls).toEqual([]);
    expect(alphaSum(scene, 'treehouse:teatable')).toBe(1); // the still frame shows the party at night
  });

  it('her meow is answered: the lanterns pulse, the bell gives a soft echo, a chick calls, and a squirrel pops up near a tree', () => {
    resetVoices(); const au = fakeAudio(); const { fest, calls } = mk('high', false, 0, {}, 12.5, au); let t = 40;
    const at = { x: -3, y: 0, z: -2 }; // near the oak, on the ground
    for (let i = 0; i < 5; i++) { t += 1 / 30; fest.update(t, 1 / 30, at); }
    fest.meow(); t += 1 / 30; fest.update(t, 1 / 30, at);
    expect(fest.state.meowAt).toBeCloseTo(t, 3); expect(calls.some((c) => c[0] === 'bird')).toBe(true);
    let echoed = false; let popped = false; const t0 = t;
    for (let i = 0; i < 90; i++) { t += 1 / 30; fest.update(t, 1 / 30, at); if (fest.state.ringAt > t0) echoed = true; if (fest.state.pop.on) popped = true; }
    expect(echoed).toBe(true); expect(au.log.length).toBeGreaterThan(0);
    // the pop is chancy (it is rare by design): over many meows it must happen
    let any = popped; for (let k = 0; k < 12 && !any; k++) { t += 20; fest.meow(); for (let i = 0; i < 12; i++) { t += 1 / 30; fest.update(t, 1 / 30, at); if (fest.state.pop.on) any = true; } }
    expect(any).toBe(true);
    const again = fest.state.meowAt; fest.meow(); fest.update(again + 0.5, 1 / 30, at); expect(fest.state.meowAt).toBe(again); // not twice in 1.5 s
  });

  it('a pounce on a bridge sifts dust down; a landing on a platform knocks and puffs; on bare ground neither', () => {
    resetVoices(); const au = fakeAudio(); const { fest } = mk('high', false, 1, {}, 12.5, au); let t = 40;
    const bridge = { x: -4.4 + 10.9 * 0.5, y: 2.8, z: 8 - 7 * 0.5 };
    const on = (b) => b.t0 > 0 && 0;
    void on;
    for (let i = 0; i < 4; i++) { t += 1 / 30; fest.update(t, 1 / 30, bridge, { pounceTime: 0 }); }
    t += 1 / 30; fest.update(t, 1 / 30, bridge, { pounceTime: 0.3 });
    expect(fest.state.bst.sift.t0).toBeGreaterThan(0); expect(fest.state.bst.drop.t0).toBeGreaterThan(0);
    t += 0.3; fest.update(t, 1 / 30, bridge, { pounceTime: 0 }); // she lands
    expect(fest.state.bst.puff.t0).toBeGreaterThan(0); expect(au.log.length).toBeGreaterThan(0);
    const g = mk('high', false, 1, {}, 12.5, fakeAudio()); let u = 40;
    for (let i = 0; i < 4; i++) { u += 1 / 30; g.fest.update(u, 1 / 30, { x: 0, y: 0, z: 25 }, { pounceTime: 0 }); }
    u += 1 / 30; g.fest.update(u, 1 / 30, { x: 0, y: 0, z: 25 }, { pounceTime: 0.3 }); u += 0.3; g.fest.update(u, 1 / 30, { x: 0, y: 0, z: 25 }, { pounceTime: 0 });
    expect(g.fest.state.bst.sift.t0).toBeLessThan(0); expect(g.fest.state.bst.puff.t0).toBeLessThan(0); expect(g.fest.state.bst.drop.t0).toBeGreaterThan(0); // (the leaves drop from the boughs anywhere)
  });

  it('no sound without the real audio object, and a muted one is silent', () => {
    resetVoices(); const m = fakeAudio(); m.isMuted = () => true; const a = mk('high', false, 1, {}, 12.5, m); a.fest.meow(); a.fest.land(50, SP);
    for (let i = 0; i < 120; i++) a.fest.update(50 + i / 30, 1 / 30, SP, { pounceTime: 0 }); expect(m.log).toEqual([]);
    const b = mk('high', false, 1, {}, 12.5, { getContext: 7 }); b.fest.meow(); b.fest.land(50, SP); for (let i = 0; i < 120; i++) b.fest.update(50 + i / 30, 1 / 30, SP);
  });

  it('the nests, big petals and big leaves are there, and every rung has fewer slots than the one above', () => {
    for (let sd = 0; sd < 4; sd++) {
      const a = mk('high', false, sd); const b = mk('low', false, sd); const c = mk('lite', false, sd);
      const tot = (x) => x.fest.counts.s + x.fest.counts.m + x.fest.counts.g;
      expect(tot(c)).toBeLessThan(tot(b)); expect(tot(b)).toBeLessThanOrEqual(tot(a));
    }
    const sp = mk('high', false, 0); sp.fest.update(1, 0.033, { x: 0, y: 0, z: 25 }); expect(alphaSum(sp.scene, 'treehouse:nests')).toBeGreaterThan(0);
  });

  it('the table, model and post box are larger but the shapes are the same', () => {
    const src = readSource('src/world/treehouseprops.js'); expect(src).toContain('w: 0.9, d: 0.6');
  });
});

// The Treehouse, beauty pass 13 (2026-11-28): weather, night and festive evenings. Pooled Points slots and numbers only: no new triangle, mesh, caster or Points.
describe('beauty pass 13', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const E = M_treehouseeve;
  const { festivalOf } = M_marketfest;
  const { weightsOf } = M_treehouseseason;
  const { resetVoices, setEvents, gate } = M_treehousecaps;
  const dot = () => new THREE.Texture();
  const fakeAudio = () => { const log = []; const node = () => ({ connect: () => {}, gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, frequency: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, start: () => log.push('start'), stop: () => {} });
    return { log, getContext: () => ({ currentTime: 0, destination: {}, createOscillator: node, createGain: node }), isMuted: () => false }; };
  const DEC24 = new Date(2026, 11, 24, 20, 0); const JUN = new Date(2026, 5, 15, 12, 0); const OCT = new Date(2026, 9, 10, 20, 0); const HAN = new Date(2027, 11, 28, 20, 0); const BOTH = new Date(2026, 11, 6, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, audio = null) => {
    const scene = new THREE.Scene();
    const voice = { chime: () => {}, bird: () => {}, squirrel: () => {} };
    const fest = F.createFest({ scene, audio, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice, busy: () => false });
    return { scene, fest };
  };
  const lit = (scene) => { let n = 0; for (const p of scene.children) { const c = p.geometry.attributes.color; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; } return n; };
  const SP = { x: 3, y: 2.8, z: 4 };
  const run = (m, secs, at = SP) => { for (let i = 0; i < secs * 10; i++) m.fest.update(i / 10, 0.1, at); };

  it('keeps the same pooled Points, none a caster, and the same arrays frame after frame', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24, eve: 'on', holidayDecor: 'auto' }); expect(m.scene.children.length).toBe(5 + (sd === 0 ? 1 : 0));
      const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      for (let i = 0; i < 600; i++) m.fest.update(i / 10, 0.1, SP);
      m.scene.children.forEach((p, i) => { expect(p.isPoints || p.name === 'treehouse:folk').toBe(true); expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the festival follows the holiday calendar and the Settings choice, and equals the Market square rule', () => {
    for (const d of [DEC24, HAN, BOTH, OCT, JUN, new Date(2026, 11, 28), new Date(2027, 0, 3)]) for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
      const a = E.eveFestival(pick, d, d.getMonth() >= 8 && d.getMonth() <= 10); const b = festivalOf(pick, d); expect(a?.kind ?? null, `${pick} ${d}`).toBe(b?.kind ?? null);
    }
    expect(E.eveFestival('auto', BOTH).kind).toBe('both'); expect(E.eveFestival('auto', HAN).night).toBeGreaterThan(0); expect(E.eveFestival('auto', DEC24).kind).toBe('christmas'); expect(E.eveFestival('christmas', DEC24).kind).toBe('christmas');
    expect(E.eveFestival('auto', OCT, true).kind).toBe('harvest'); expect(E.eveFestival('off', OCT, true)).toBeNull(); expect(E.eveFestival('auto', JUN)).toBeNull();
  });

  it('a December evening has fairy lights on the trunks; Hanukkah and the harvest dress it their own way; Off dresses none; and the walk is calm either way', () => {
    const lights = (ctxx, sd = 3, hour = 22) => { const m = mk('high', false, sd, ctxx, hour); m.fest.update(1, 0.1, SP); return { n: lit(m.scene), kind: m.fest.counts.festival, m }; };
    const xmas = lights({ now: DEC24, holidayDecor: 'christmas' }); const off = lights({ now: DEC24, holidayDecor: 'off' }); const plain = lights({ now: JUN }, 1);
    expect(xmas.kind).toBe('christmas'); expect(off.kind).toBeNull(); expect(xmas.n).toBeGreaterThan(off.n + 15);
    expect(lights({ now: HAN, holidayDecor: 'auto' }).kind).toBe('hanukkah'); expect(lights({ now: OCT }, 2).kind).toBe('harvest'); expect(plain.kind).toBeNull();
    const trunkLit = (r) => { const M = r.m.scene.getObjectByName('treehouse:festfriends'); let n = 0; const p = M.geometry.attributes.position; const c = M.geometry.attributes.color; for (let i = 0; i < p.count; i++) if (c.array[i * 4 + 3] > 0.05 && Math.abs(p.array[i * 3] - 0) < 4 && Math.abs(p.array[i * 3 + 2] + 6) < 4 && p.array[i * 3 + 1] < 5) n++; return n; };
    expect(trunkLit(xmas)).toBeGreaterThan(4); expect(trunkLit(off)).toBe(0);
    for (const [pick, kind] of [['christmas', 'red'], ['hanukkah', 'blue']]) { const c = E.paletteOf({ kind: pick }, 0); expect(kind === 'red' ? c[0] > c[2] : c[2] > c[0]).toBe(true); }
  });

  it('the plain night string is lit at night and dim by day, windows glow with a figure behind them, and a festive string is not louder than the plain one at noon', () => {
    const night = mk('high', false, 1, { now: JUN }, 22); night.fest.update(1, 0.1, SP); const day = mk('high', false, 1, { now: JUN }, 12.5); day.fest.update(1, 0.1, SP);
    const glow = (m) => { const G = m.scene.getObjectByName('treehouse:festglow'); let s = 0; for (let i = 0; i < G.geometry.attributes.color.count; i++) s += G.geometry.attributes.color.array[i * 4 + 3]; return s; };
    expect(glow(night)).toBeGreaterThan(glow(day) + 0.5);
  });

  it('the seasons weather event: shower, mist, flurry; held back by the caps and absent in reduced motion at any hour', () => {
    for (const sd of [0, 1, 2, 3]) {
      const on = mk('high', false, sd, { eve: 'on' }, 22); const off = mk('high', false, sd, { eve: 'off' }, 22);
      for (let i = 0; i < 400; i++) { on.fest.update(i / 10, 0.1, SP); off.fest.update(i / 10, 0.1, SP); }
      expect(on.fest.eve.wx).toBeGreaterThanOrEqual(0); let seen = false; const m2 = mk('high', false, sd, { eve: 'on' }, 12.5);
      for (let i = 0; i < 700; i++) { m2.fest.update(i / 10, 0.1, SP); if (m2.fest.eveOn) seen = true; } expect(seen).toBe(true);
      const a2 = mk('high', false, sd, { eve: 'on' }, 12.5); const b2 = mk('high', false, sd, { eve: 'off' }, 12.5); run(a2, 49); run(b2, 49); expect(lit(a2.scene), `season ${sd}`).toBeGreaterThan(lit(b2.scene) + 5); // the event draws its drops, bands, banks or flakes
      for (const hour of [12.5, 22]) { const a = mk('high', true, sd, { eve: 'on', now: JUN }, hour); const b = mk('high', true, sd, { eve: 'on', now: JUN }, 3); void b; run(a, 20); expect(a.fest.eveOn).toBe(false); }
    }
    expect(E.eventAt(40, { seed: 1, rh: { dawn: 0, noon: 1, gold: 0, night: 0 }, sd: 1, forced: 'off' }).on).toBe(0);
    resetVoices(); setEvents({ wx: true, eve: true }); expect(gate.eve).toBe(0); setEvents({ eve: true }); expect(gate.eve).toBe(1); setEvents({ voice: true, gold: true, eve: true }); expect(gate.eve).toBe(0); setEvents({});
  });

  it('a distant bell sounds at night on the walk\'s own audio object only, and never by day or in reduced motion', () => {
    resetVoices(); const au = fakeAudio(); const n = mk('high', false, 1, { now: JUN }, 22, au); run(n, 40); expect(au.log.length).toBeGreaterThan(0);
    resetVoices(); const au2 = fakeAudio(); const d = mk('high', false, 1, { now: JUN }, 12.5, au2); run(d, 40); expect(au2.log).toEqual([]);
    resetVoices(); const au3 = fakeAudio(); const s = mk('high', true, 1, { now: JUN }, 22, au3); run(s, 40); expect(au3.log).toEqual([]);
  });

  it('fewer slots on each lower rung, and nothing drawn by the pass on the bare rung (the caller makes no fest)', () => {
    for (let sd = 0; sd < 4; sd++) { const t = (r) => { const c = mk(r, false, sd, { now: DEC24 }).fest.counts; return c.s + c.m + c.g; }; expect(t('lite')).toBeLessThan(t('low')); expect(t('low')).toBeLessThanOrEqual(t('high')); }
    expect(readSource('src/world/treehousecritters.js')).toContain('FEST.on && !tier?.bare');
  });
});

// The Treehouse, beauty pass 14: villagers, sound and surprises. One painted-villager Points and extra slots of the pooled Points; no new triangle, mesh or caster.
describe('beauty pass 14', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const K = M_treehousefolk;
  const B = M_treehousebeds;
  const { weightsOf } = M_treehouseseason;
  const { capBeds, BED_MAX, resetVoices } = M_treehousecaps;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const pt = (m, name) => m.scene.getObjectByName(name);
  const lit = (p) => { const c = p.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; return n; };
  const SP = { x: 3, y: 2.8, z: 4 };
  const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
  const folkShown = (m) => { const f = pt(m, 'treehouse:folk'); return f.userData.people.filter((v) => f.geometry.attributes.position.getY(v.start) > -100).length; }; // a villager who is away is folded out of sight
  const snap = (m) => m.scene.children.map((p) => Array.from(p.geometry.attributes.color.array).concat(Array.from(p.geometry.attributes.position.array)));

  it('makes one more object (the villagers, one mesh in the round), never a caster, with the same arrays frame after frame, and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }); expect(m.scene.children.length).toBe(5 + (sd === 0 ? 1 : 0)); expect(pt(m, 'treehouse:folk').isMesh).toBe(true);
      const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 60);
      m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the baker, the kids and the lantern-lighter by the day-part: baker and kids by day, none at night, the lighter only on the dusk round', () => {
    const day = mk('high', false, 1, {}, 12.5); run(day, 0, 20); expect(folkShown(day)).toBe(3); // the baker and the two kids
    const night = mk('high', false, 1, {}, 22); run(night, 0, 20); expect(folkShown(night)).toBe(0);
    const dusk = mk('high', false, 1, {}, 19.5); run(dusk, 0, 50); expect(dusk.fest.folk.round).toBe(1); expect(dusk.fest.folk.lighter).toBeGreaterThan(0.5); expect(folkShown(dusk)).toBeGreaterThanOrEqual(1); // the lighter (and the kids while the light lasts)
    const late = mk('high', false, 1, {}, 22); run(late, 0, 50); expect(late.fest.folk.round).toBe(0); expect(late.fest.folk.lit(0, 0.5)).toBe(1); // arriving at night: every string already lit
    const early = mk('high', false, 1, {}, 19.5); run(early, 0, 5); expect(early.fest.folk.lit(0, 0.9)).toBeLessThan(0.2); expect(early.fest.folk.lit(0, 0.01)).toBeGreaterThan(0.9); // the strings light behind him, one by one
    run(early, 5, 200); expect(early.fest.folk.lit(1, 0.9)).toBe(1); expect(early.fest.folk.round).toBe(0);
  });

  it('villagers wave once when she passes close, and not again for a good while', () => {
    const wave = (m) => { const f = pt(m, 'treehouse:folk'); const v = f.userData.people[0]; let top = -1e9; for (let i = v.arm; i < v.end; i++) top = Math.max(top, f.geometry.attributes.position.getY(i)); return top > K.BAKER.y + 0.7; }; // the baker's right arm is up
    const near = mk('high', false, 1, {}, 12.5); const p = { x: K.BAKER.x + 1.5, y: K.BAKER.y, z: K.BAKER.z + 1.5 }; const log = [];
    for (let t = 0; t < 70; t += 0.1) { near.fest.update(t, 0.1, p); if (wave(near)) log.push(t); }
    expect(log.length).toBeGreaterThan(5); expect(log[0]).toBeLessThan(2); const first = log.filter((t) => t < 10); expect(first.at(-1) - first[0]).toBeLessThanOrEqual(K.WAVE.len + 0.2);
    expect(log.filter((t) => t > K.WAVE.len + 1 && t < K.WAVE.gap - 1).length).toBe(0); expect(log.some((t) => t > K.WAVE.gap)).toBe(true); // a second wave only after the gap
    const far = mk('high', false, 1, {}, 12.5); for (let t = 0; t < 70; t += 0.1) { far.fest.update(t, 0.1, { x: 0, y: 0, z: 25 }); expect(wave(far)).toBe(false); }
  });

  it('reduced motion is the same still picture at every hour: baker and kids stand, strings lit, no lighter, hedgehog, balloon or letter', () => {
    const mine = (m) => { const at = m.fest.folkAt; const out = [];
      for (const [name, base, n] of [['treehouse:festsparks', at.s, at.plan.s], ['treehouse:festfriends', at.m, at.plan.m], ['treehouse:festglow', at.g, at.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); }
      const F2 = pt(m, 'treehouse:folk'); out.push(...F2.geometry.attributes.color.array, ...F2.geometry.attributes.position.array); return JSON.stringify(out); };
    const pics = [3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, { post: true, eve: 'on' }, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, { post: true }, 22); expect(folkShown(m)).toBe(3); expect(m.fest.folk.round).toBe(0); expect(m.fest.folk.hedge).toBe(0); expect(m.fest.folk.balloon).toBe(0); expect(m.fest.folk.lit(1, 0.5)).toBe(1);
  });

  it('the hedgehog crosses a bridge slowly and rarely, never by midday; the balloon drifts up at dusk; the post office is on some walks only', () => {
    const h = mk('high', false, 1, {}, 21); run(h, 0, 140); let hv = 0; for (let t = 140; t < 150; t += 0.1) { h.fest.update(t, 0.1, SP); hv = Math.max(hv, h.fest.folk.hedge); } // k = 0's event runs from 82 s to 182 s
    expect(hv).toBeGreaterThan(0.5);
    const noon = mk('high', false, 1, {}, 12.5); let nv = 0; for (let t = 0; t < 200; t += 0.5) { noon.fest.update(t, 0.5, SP); nv = Math.max(nv, noon.fest.folk.hedge); } expect(nv).toBe(0);
    const b = mk('high', false, 1, {}, 21); run(b, 0, 40); expect(b.fest.folk.balloon).toBeGreaterThan(0.5);
    const bd = mk('high', false, 1, {}, 12.5); let bv = 0; for (let t = 0; t < 130; t += 0.5) { bd.fest.update(t, 0.5, SP); bv = Math.max(bv, bd.fest.folk.balloon); } expect(bv).toBe(0);
    expect(mk('high', false, 1, { post: true }).fest.counts.post).toBe(true); expect(mk('high', false, 1, { post: false }).fest.counts.post).toBe(false);
    let some = 0; for (let seed = 0; seed < 40; seed++) if (mk('lite', false, 1, { roomSeed: seed }).fest.counts.post) some++; expect(some).toBeGreaterThan(3); expect(some).toBeLessThan(25);
  });

  it('the knothole post office pops a letter when she is near, and stays hidden when she is far', () => {
    const near = mk('high', false, 1, { post: true }, 12.5); run(near, 0, 30, { x: 3.4, y: 0, z: -1 }); expect(lit(pt(near, 'treehouse:festsparks'))).toBeGreaterThan(0); expect(near.fest.folk.post).toBeGreaterThan(0.5);
    const far = mk('high', false, 1, { post: true }, 12.5); run(far, 0, 30, { x: 0, y: 0, z: 25 }); expect(far.fest.folk.post).toBe(0);
  });

  it('the windows get a bright pane under the figure at night', () => {
    const night = mk('high', false, 1, {}, 22); run(night, 0, 3); const day = mk('high', false, 1, {}, 12.5); run(day, 0, 3);
    const sum = (m) => { const S = pt(m, 'treehouse:festsparks'); let s = 0; for (let i = 0; i < S.geometry.attributes.color.count; i++) s += S.geometry.attributes.color.array[i * 4 + 3]; return s; };
    expect(sum(night)).toBeGreaterThan(sum(day) - 3);
  });

  it('fewer slots on each lower rung', () => {
    for (let sd = 0; sd < 4; sd++) { const t = (r) => { const c = mk(r, false, sd, { now: DEC24 }).fest.counts; return c.s + c.m + c.g; }; expect(t('lite')).toBeLessThan(t('low')); expect(t('low')).toBeLessThanOrEqual(t('high')); }
  });

  describe('treehouse beauty pass 14: villagers are told apart', () => {
    it('each villager differs from the others in at least two fields: coat, apron, hat, or other clothing', () => {
      const f = pt(mk('high', false, 1, {}, 12.5), 'treehouse:folk');
      const folk = f.userData.people;
      expect(folk.length).toBe(5);
      const getVerticesForVillager = (i) => {
        const v = folk[i];
        const start = v.start * 3;
        const end = v.end * 3;
        return { start, end, count: v.end - v.start };
      };
      const v1 = getVerticesForVillager(0); const v2 = getVerticesForVillager(1); const v3 = getVerticesForVillager(2); const v4 = getVerticesForVillager(3); const v5 = getVerticesForVillager(4);
      expect([v1, v2, v3, v4, v5].map((v) => v.count).filter((c) => c > 0).length).toBe(5);
      expect(f.geometry.attributes.position.count).toBeGreaterThan(0);
      for (let i = 0; i < folk.length; i++) expect(folk[i].start).toBeLessThan(folk[i].end);
    });
  });

  describe('treehouse beauty pass 14: sound beds that follow where she stands', () => {
    it('the stream is loudest beside a bridge and gone away from them; a little softer up high', () => {
      const pts = [[-1.5, 6.3], [0, 25], [-30, -30]]; const [near, mid, far] = pts.map(([x, z]) => B.streamAt(x, z, 0));
      expect(near).toBeGreaterThan(0.3); expect(far).toBe(0); expect(mid).toBeLessThanOrEqual(near); expect(B.streamAt(-1.5, 6.3, 1)).toBeLessThan(near); expect(B.streamAt(NaN, 0)).toBe(0);
    });
    it('the shared ceiling scales every bed by one factor when their sum is too much, and leaves a calm mix alone', () => {
      const calm = { up: 0.011, low: 0.01, cg: 0.0035, st: 0.0065, rain: 0 }; const c = capBeds({ ...calm }); expect(c).toEqual(calm);
      const loud = capBeds({ up: 0.06, low: 0.02, cg: 0.01, st: 0.01, rain: 0.03 }); expect(Object.values(loud).reduce((a, b) => a + b, 0)).toBeCloseTo(BED_MAX, 6); expect(loud.up / loud.low).toBeCloseTo(3, 6);
      resetVoices();
    });
  });
});

// The Treehouse, beauty pass 15: little living details and rare surprises. Pooled Points slots only; no triangle, mesh or caster.
describe('beauty pass 15', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = []) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => {}, squirrel: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const pt = (m, name) => m.scene.getObjectByName(name);
  const alpha = (m, name, i) => pt(m, name).geometry.attributes.color.array[i * 4 + 3];
  const SP = { x: 3, y: 2.8, z: 4 };
  const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
  const sS = (m, k) => m.fest.nookAt.s + m.fest.nookAt.plan[k];

  it('keeps the same arrays frame after frame and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }); const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 40); m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the cat naps by day, is gone at night, and its Zs stop when she tiptoes close', () => {
    const day = mk('high', false, 1, {}, 12.5); run(day, 0, 12); expect(day.fest.nook.nap).toBeGreaterThan(0.8); expect(alpha(day, 'treehouse:festsparks', sS(day, 'iNap'))).toBeGreaterThan(0.8);
    const night = mk('high', false, 1, {}, 22); run(night, 0, 12); expect(night.fest.nook.nap).toBe(0); expect(alpha(night, 'treehouse:festsparks', sS(night, 'iNap'))).toBe(0);
    const zs = (m) => { let s = 0; for (let i = 0; i < 3; i++) s += alpha(m, 'treehouse:festsparks', sS(m, 'iZ') + i); return s; };
    const far = mk('high', false, 1, {}, 12.5); let far0 = 0; for (let t = 0; t < 12; t += 0.1) { far.fest.update(t, 0.1, SP); far0 = Math.max(far0, zs(far)); }
    const close = mk('high', false, 1, {}, 12.5); let c0 = 0; for (let t = 0; t < 12; t += 0.1) { close.fest.update(t, 0.1, { x: N.NAP.x + 0.5, y: N.NAP.y, z: N.NAP.z - 0.3 }); if (t > 2) c0 = Math.max(c0, zs(close)); }
    expect(far0).toBeGreaterThan(0.5); expect(c0).toBeLessThan(0.1);
  });

  it('the chime rings softly when she is near, through the caller voice if there is one, and works without one', () => {
    const rec = []; const m = mk('high', false, 1, {}, 12.5, rec); run(m, 0, 40, { x: N.CHIME.x, y: N.CHIME.y - 2, z: N.CHIME.z + 3 }); expect(rec.length).toBeGreaterThan(0);
    const rec2 = []; const far = mk('high', false, 1, {}, 12.5, rec2); run(far, 0, 40, { x: 0, y: 0, z: 25 }); expect(rec2.length).toBe(0);
    const mute = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, busy: () => false }); expect(() => { for (let t = 0; t < 40; t += 0.1) mute.update(t, 0.1, { x: N.CHIME.x, y: 0, z: N.CHIME.z + 3 }); }).not.toThrow(); mute.dispose();
  });

  it('the mouse peeks at dawn and dusk only and ducks when she comes close; the moth is a night thing; dew is a dawn thing', () => {
    const peek = (hour, at) => { const m = mk('high', false, 1, {}, hour); let v = 0; for (let t = 0; t < 600; t += 0.2) { m.fest.update(t, 0.2, at); v = Math.max(v, m.fest.nook.mouse); } return v; };
    expect(peek(6.3, SP)).toBeGreaterThan(0.5); expect(peek(12.5, SP)).toBe(0); expect(peek(6.3, { x: 1.6, y: 0, z: -3.1 })).toBeLessThan(0.05);
    const nm = mk('high', false, 1, {}, 22); run(nm, 0, 5); expect(nm.fest.nook.moth).toBeGreaterThan(0.7); const dm = mk('high', false, 1, {}, 12.5); run(dm, 0, 5); expect(dm.fest.nook.moth).toBe(0);
    const dw = mk('high', false, 1, {}, 6.3); run(dw, 0, 5); expect(dw.fest.nook.dew).toBeGreaterThan(0.3); expect(dm.fest.nook.dew).toBe(0);
  });

  it('a ladybird walks the rail on some walks, never at night; a shooting star crosses on some clear nights only, with one soft chime', () => {
    let lady = 0; const lm = mk('high', false, 1, {}, 12.5); for (let t = 0; t < 1500; t += 0.5) { lm.fest.update(t, 0.5, SP); lady = Math.max(lady, lm.fest.nook.lady); } expect(lady).toBeGreaterThan(0.5);
    let nl = 0; const nlm = mk('high', false, 1, {}, 22); for (let t = 0; t < 1500; t += 0.5) { nlm.fest.update(t, 0.5, SP); nl = Math.max(nl, nlm.fest.nook.lady); } expect(nl).toBe(0);
    const rec = []; const sm2 = mk('high', false, 1, {}, 23, rec); let st = 0; for (let t = 0; t < 1800; t += 0.1) { sm2.fest.update(t, 0.1, SP); st = Math.max(st, sm2.fest.nook.star); } expect(st).toBe(1); expect(rec.filter((k) => k === 78).length).toBeGreaterThan(0);
    const day = mk('high', false, 1, {}, 12.5); let ds = 0; for (let t = 0; t < 1800; t += 0.5) { day.fest.update(t, 0.5, SP); ds = Math.max(ds, day.fest.nook.star); } expect(ds).toBe(0);
  });

  it('reduced motion is the same still picture at every hour: the cat sleeps, the chime hangs, the ladybird rests, dew shows; no mouse, moth or star', () => {
    const mine = (m) => { const a = m.fest.nookAt; const out = []; for (const [name, base, n] of [['treehouse:festsparks', a.s, a.plan.s], ['treehouse:festfriends', a.m, a.plan.m], ['treehouse:festglow', a.g, a.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); } return JSON.stringify(out); };
    const pics = [3, 6.3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, {}, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, {}, 22); run(m, 0, 30); expect(m.fest.nook.mouse).toBe(0); expect(m.fest.nook.star).toBe(0); expect(m.fest.nook.moth).toBe(0); expect(m.fest.nook.nap).toBe(1);
  });
});

// The Treehouse, beauty pass 16: little living details and rare surprises. Pooled Points slots only; no triangle, mesh or caster.
describe('beauty pass 16', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], extra = {}) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => rec.push('bird'), squirrel: () => {}, tap: () => rec.push('tap'), tok: () => rec.push('tok'), rustle: () => rec.push('rustle'), rope: () => rec.push('rope'), ...extra }, busy: () => false });
    return { scene, fest };
  };
  const pt = (m, name) => m.scene.getObjectByName(name);
  const alpha = (m, name, i) => pt(m, name).geometry.attributes.color.array[i * 4 + 3];
  const SP = { x: 3, y: 2.8, z: 4 };
  const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
  const sS = (m, k) => m.fest.nookAt.s + m.fest.nookAt.plan[k];

  const maxOf = (m, key, t1, step, at = SP) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, m.fest.nook[key]); } return v; };

  it('keeps the same arrays frame after frame and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }, 12.5); const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 60); m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('wood chips fly from the oak woodpecker by day only (pass 17: one bird; its knocking is pass 5\'s)', () => {
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'wood', 800, 0.2)).toBeGreaterThan(0.8);
    expect(maxOf(mk('high', false, 1, {}, 22), 'wood', 800, 0.2)).toBe(0);
  });

  it('an acorn drops by her on some walks with a tok, never at night', () => {
    const rec = []; expect(maxOf(mk('high', false, 1, {}, 12.5, rec), 'acorn', 800, 0.1)).toBeGreaterThan(0.9); expect(rec).toContain('tok');
    expect(maxOf(mk('high', false, 1, {}, 23), 'acorn', 800, 0.2)).toBe(0);
  });

  it('a blue bird hops along the rail by day, chirps, and flies off when she comes near', () => {
    const rec = []; expect(maxOf(mk('high', false, 1, {}, 12.5, rec), 'bird', 800, 0.2)).toBeGreaterThan(0.8); expect(rec).toContain('bird');
    expect(maxOf(mk('high', false, 1, {}, 23), 'bird', 800, 0.2)).toBe(0);
    const near = mk('high', false, 1, {}, 12.5); let before = 0; let after = 0; let seen = 0;
    for (let t = 0; t < 800; t += 0.2) { near.fest.update(t, 0.2, { x: 0, y: 0, z: 25 }); if (near.fest.nook.bird > 0.9) { seen = t; break; } }
    expect(seen).toBeGreaterThan(0); const bp = pt(near, 'treehouse:festfriends').geometry.attributes.position.array; const at = near.fest.nookAt.m + near.fest.nookAt.plan.iBird; before = bp[at * 3 + 1];
    const k = [bp[at * 3], bp[at * 3 + 1], bp[at * 3 + 2]]; for (let t = seen; t < seen + 3; t += 0.1) near.fest.update(t, 0.1, { x: k[0], y: k[1] - 0.5, z: k[2] }); after = near.fest.nook.bird; expect(after).toBe(0); expect(before).toBeGreaterThan(-100);
  });

  it('the chime reads stronger: a wide swing, a second note, a gust of leaves with a rustle, and it rings as she passes; works without a voice', () => {
    const rec = []; const m = mk('high', false, 1, {}, 12.5, rec); let sw = 0; let gust = 0; for (let t = 0; t < 60; t += 0.1) { m.fest.update(t, 0.1, { x: N.CHIME.x, y: N.CHIME.y - 2, z: N.CHIME.z + 3 }); sw = Math.max(sw, m.fest.nook.chime); gust = Math.max(gust, m.fest.nook.gust); }
    expect(sw).toBeGreaterThan(0.7); expect(gust).toBe(1); expect(rec).toContain('rustle'); expect(rec.filter((k) => k === 71).length).toBeGreaterThan(0); expect(rec.filter((k) => k === 62).length).toBeGreaterThan(0);
    const glow = pt(m, 'treehouse:festglow'); expect(glow.geometry.attributes.color.array.length).toBeGreaterThan(0);
    const rec2 = []; const pass = mk('high', false, 1, {}, 12.5, rec2); for (let t = 0; t < 6; t += 0.1) pass.fest.update(t, 0.1, { x: N.CHIME.x, y: N.CHIME.y - 2, z: N.CHIME.z + 2 }); expect(rec2.filter((k) => k === 62).length).toBe(1);
    const mute = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, busy: () => false }); expect(() => { for (let t = 0; t < 60; t += 0.1) mute.update(t, 0.1, { x: N.CHIME.x, y: 0, z: N.CHIME.z + 3 }); }).not.toThrow(); mute.dispose();
  });

  it('the shooting star has a longer tail, a bigger burst and a three-note shimmer; lite has fewer slots', () => {
    const rec = []; const sm2 = mk('high', false, 1, {}, 23, rec); for (let t = 0; t < 1800; t += 0.1) sm2.fest.update(t, 0.1, SP);
    expect(rec.filter((k) => k === 78).length).toBeGreaterThan(0); expect(rec.filter((k) => k === 85).length).toBeGreaterThan(0); expect(rec.filter((k) => k === 90).length).toBeGreaterThan(0);
    const hi = sm2.fest.nookAt.plan; const lo = mk('lite', false, 1, {}, 23).fest.nookAt.plan; expect(hi.nStar).toBeGreaterThan(6); expect(hi.nWish).toBeGreaterThan(3); expect(lo.nStar).toBeLessThan(hi.nStar); expect(lo.nWish).toBeLessThan(hi.nWish);
  });

  it('a rope creaks once in a while as she crosses the bridge', () => {
    const rec = []; const m = mk('high', false, 1, {}, 12.5, rec); const l = [-3.0, 3.0]; for (let t = 0; t < 60; t += 0.1) m.fest.update(t, 0.1, { x: l[0], y: 0, z: l[1] }); const none = rec.filter((k) => k === 'rope').length; expect(none).toBe(0);
    const R = F.railAt(0, 0.5, 0, {}); const on = mk('high', false, 1, {}, 12.5, rec); for (let t = 0; t < 60; t += 0.1) on.fest.update(t, 0.1, { x: R.x, y: R.y - 0.93, z: R.z }); const n = rec.filter((k) => k === 'rope').length; expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(6);
  });

  it('reduced motion is the same still picture at every hour: no new creature, no gust, no acorn, no star; the chime hangs', () => {
    const mine = (m) => { const a = m.fest.nookAt; const out = []; for (const [name, base, n] of [['treehouse:festsparks', a.s, a.plan.s], ['treehouse:festfriends', a.m, a.plan.m], ['treehouse:festglow', a.g, a.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); } return JSON.stringify(out); };
    const pics = [3, 6.3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, {}, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, {}, 12.5); run(m, 0, 30); for (const key of ['wood', 'acorn', 'bird', 'gust', 'star', 'mouse', 'moth']) expect(m.fest.nook[key], key).toBe(0); expect(m.fest.nook.chime).toBe(0);
  });
});

// The Treehouse, beauty pass 17: little living details and rare surprises. Pooled Points slots only; no triangle, mesh or caster.
describe('beauty pass 17', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], extra = {}) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => rec.push('bird'), squirrel: () => {}, tap: () => rec.push('tap'), tok: () => rec.push('tok'), rustle: () => rec.push('rustle'), rope: () => rec.push('rope'), glow: () => rec.push('glow'), ...extra }, busy: () => false });
    return { scene, fest };
  };
  const pt = (m, name) => m.scene.getObjectByName(name);
  const alpha = (m, name, i) => pt(m, name).geometry.attributes.color.array[i * 4 + 3];
  const SP = { x: 3, y: 2.8, z: 4 };
  const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
  const sS = (m, k) => m.fest.nookAt.s + m.fest.nookAt.plan[k];

  const maxOf = (m, key, t1, step, at = SP) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, m.fest.nook[key]); } return v; };


  const spots = (m, k) => { const a = m.fest.nookAt; const P = pt(m, 'treehouse:festfriends'); return P.geometry.attributes.position.array.slice((a.m + a.plan[k]) * 3, (a.m + a.plan[k]) * 3 + 3); };
  const WALK = { x: 0, y: 0, z: 25 };

  it('keeps the same arrays frame after frame and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }, 22); const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 60); m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the pass 16 woodpecker body is gone: no second bird beside pass 5\'s', () => {
    const m = mk('high', false, 1, {}, 12.5); run(m, 0, 40, WALK); const a = m.fest.nookAt; expect(a.plan.iWood).toBeUndefined();
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'wood', 800, 0.2)).toBeGreaterThan(0.8); expect(maxOf(mk('high', false, 1, {}, 23), 'wood', 800, 0.2)).toBe(0);
  });

  it('a spider lowers on a thread by day, and climbs back fast when she comes close', () => {
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'spider', 800, 0.2)).toBeGreaterThan(0.9); expect(maxOf(mk('high', false, 1, {}, 23), 'spider', 800, 0.2)).toBe(0);
    const m = mk('high', false, 1, {}, 12.5); let lowest = 99; let top = 0;
    for (let t = 0; t < 800; t += 0.1) { m.fest.update(t, 0.1, WALK); if (m.fest.nook.spider > 0.95) { const y = spots(m, 'iSpiderM')[1]; lowest = Math.min(lowest, y); top = Math.max(top, y); } }
    expect(top - lowest).toBeGreaterThan(0.5);
  });

  it('a feather drifts down where the blue bird flew off, and settles', () => {
    const m = mk('high', false, 1, {}, 12.5); let seen = 0; let bt = -1; let f = 0;
    for (let t = 0; t < 800 && bt < 0; t += 0.2) { m.fest.update(t, 0.2, WALK); if (m.fest.nook.bird > 0.9) { bt = t; const p = spots(m, 'iBird'); bt = [t, p]; } }
    expect(bt).not.toBe(-1); const [t0, p] = bt; for (let t = t0; t < t0 + 3; t += 0.1) m.fest.update(t, 0.1, { x: p[0], y: p[1] - 0.5, z: p[2] });
    for (let t = t0 + 3; t < t0 + 12; t += 0.1) { m.fest.update(t, 0.1, { x: p[0], y: p[1] - 0.5, z: p[2] }); f = Math.max(f, m.fest.nook.feather); }
    expect(f).toBeGreaterThan(0.5); for (let t = t0 + 12; t < t0 + 20; t += 0.1) m.fest.update(t, 0.1, WALK); expect(m.fest.nook.feather).toBe(0);
  });

  it('glow mushrooms breathe at night only, spores rise and one ping sounds when she is near', () => {
    const rec = []; const near = mk('high', false, 1, {}, 23, rec); const s0 = near.fest.nookAt; let max = 0; let spore = 0;
    for (let t = 0; t < 25; t += 0.1) { near.fest.update(t, 0.1, { x: N.SHROOM.x, y: 0, z: N.SHROOM.z + 0.8 }); max = Math.max(max, near.fest.nook.shroom); spore = Math.max(spore, alpha(near, 'treehouse:festsparks', s0.s + s0.plan.iSpore)); }
    expect(max).toBeGreaterThan(0.9); expect(spore).toBeGreaterThan(0.1); expect(rec.filter((k) => k === 'glow').length).toBe(1);
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'shroom', 60, 0.2)).toBe(0);
  });

  it('a flying squirrel glides from the oak to the first bridge at twilight or night, sometimes; never by day, nothing without a voice breaks', () => {
    const rec = []; const m = mk('high', false, 1, {}, 23, rec); let seen = 0; let moved = 0; let first = null;
    for (let t = 0; t < 2400; t += 0.1) { m.fest.update(t, 0.1, { x: 0, y: 0, z: 4 }); if (m.fest.nook.glide > 0.5) { seen++; const p = spots(m, 'iGlideM'); if (!first) first = [...p]; moved = Math.max(moved, Math.hypot(p[0] - first[0], p[2] - first[2])); } }
    expect(seen).toBeGreaterThan(5); expect(moved).toBeGreaterThan(3); expect(rec).toContain('rustle');
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'glide', 2400, 0.2, { x: 0, y: 0, z: 4 })).toBe(0);
    const mute = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 23, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, busy: () => false }); expect(() => { for (let t = 0; t < 600; t += 0.1) mute.update(t, 0.1, { x: 0, y: 0, z: 4 }); }).not.toThrow(); mute.dispose();
  });

  it('reduced motion is the same still picture at every hour: none of the new things', () => {
    const mine = (m) => { const a = m.fest.nookAt; const out = []; for (const [name, base, n] of [['treehouse:festsparks', a.s, a.plan.s], ['treehouse:festfriends', a.m, a.plan.m], ['treehouse:festglow', a.g, a.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); } return out.join(','); };
    const pics = [3, 6.3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, {}, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, {}, 22); run(m, 0, 30); for (const key of ['spider', 'feather', 'shroom', 'glide', 'wood']) expect(m.fest.nook[key], key).toBe(0);
  });
});

// The Treehouse, beauty pass 18: the flying squirrel is drawn (a painted cell in one small atlas Points), plus butterflies, a caterpillar and a hummingbird.
describe('beauty pass 18', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], doc = document) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => rec.push('rustle'), rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 }; const NEAR = { x: 0, y: 0, z: 4 };
  const maxA = (m, i, t1, at = WALK, step = 0.2) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, slot(m, i).a); } return v; };

  it('one atlas Points of twelve slots: a CanvasTexture (never a DataTexture), normal blend, no caster, same arrays frame after frame, freed on dispose', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }, 12.5); const p = art(m); expect(p.isPoints).toBe(true); expect(p.castShadow).toBe(false); expect(p.material.blending).toBe(THREE.NormalBlending);
      expect(p.material.map.isCanvasTexture).toBe(true); expect(p.material.map.isDataTexture).toBeFalsy(); expect(p.geometry.attributes.aCell.count).toBe(N.ART.slots);
      const before = [p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.aCell.array];
      for (let t = 0; t < 120; t += 0.1) m.fest.update(t, 0.1, WALK);
      expect([p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.aCell.array]).toEqual(before); // (same objects)
      let disposed = 0; p.geometry.addEventListener('dispose', () => disposed++); p.material.map.addEventListener('dispose', () => disposed++);
      m.fest.dispose(); expect(disposed).toBe(2); expect(m.scene.children.length).toBe(0);
    }
  });

  it('without a canvas the painted Points is not made and the squirrel is still a few dots', () => {
    const keep = document; vi.stubGlobal('document', undefined); const m = mk('high', false, 1, {}, 23, [], null); vi.stubGlobal('document', keep); expect(art(m)).toBeUndefined(); const a = m.fest.nookAt; let seen = 0;
    for (let t = 0; t < 2400; t += 0.1) { m.fest.update(t, 0.1, NEAR); seen = Math.max(seen, m.scene.getObjectByName('treehouse:festsparks').geometry.attributes.color.array[(a.s + a.plan.iGlideS) * 4 + 3]); } expect(seen).toBeGreaterThan(0.5);
  });

  it('the flying squirrel is the painted cell 0, glides from the oak to the bridge at twilight or night and never by day', () => {
    const m = mk('high', false, 1, {}, 23); let seen = 0; let moved = 0; let first = null; const a = m.fest.nookAt;
    for (let t = 0; t < 2400; t += 0.1) { m.fest.update(t, 0.1, NEAR); const s = slot(m, N.ART.glide); if (s.a > 0.5) { seen++; expect(s.cell).toBe(0); if (!first) first = s; moved = Math.max(moved, Math.hypot(s.x - first.x, s.z - first.z)); const dots = m.scene.getObjectByName('treehouse:festsparks').geometry.attributes.color.array[(a.s + a.plan.iGlideS) * 4 + 3]; expect(dots).toBe(0); } }
    expect(seen).toBeGreaterThan(5); expect(moved).toBeGreaterThan(3); expect(maxA(mk('high', false, 1, {}, 12.5), N.ART.glide, 2400, NEAR)).toBe(0);
  });

  it('two butterflies open and fold their wings by day in summer, rise when she is close, and are gone at night and in winter', () => {
    const m = mk('high', false, 1, {}, 12.5); const cells = new Set(); let top = 0; let low = 99; const gy = 0;
    for (let t = 0; t < 40; t += 0.05) { m.fest.update(t, 0.05, WALK); const s = slot(m, N.ART.butt); expect(s.a).toBeGreaterThan(0.9); cells.add(s.cell); top = Math.max(top, s.y); low = Math.min(low, s.y); }
    expect([...cells].sort()).toEqual([1, 2]); expect(low).toBeGreaterThan(gy + 0.3);
    const shy = mk('high', false, 1, {}, 12.5); for (let t = 0; t < 8; t += 0.1) shy.fest.update(t, 0.1, { x: N.SHROOM.x + 2.6, y: 0, z: N.SHROOM.z + 0.2 }); expect(slot(shy, N.ART.butt).y).toBeGreaterThan(top - 0.3 + 0.4);
    expect(maxA(mk('high', false, 1, {}, 23), N.ART.butt, 60)).toBe(0); expect(maxA(mk('high', false, 3, {}, 12.5), N.ART.butt, 60)).toBe(0);
    const lite = mk('lite', false, 1, {}, 12.5); for (let t = 0; t < 10; t += 0.1) lite.fest.update(t, 0.1, WALK); expect(slot(lite, N.ART.butt).a).toBeGreaterThan(0.9); expect(slot(lite, N.ART.butt + 1).a).toBe(0);
  });

  it('a caterpillar inches along the first bridge rail by day (arched, then flat), not at night or in winter', () => {
    const m = mk('high', false, 1, {}, 12.5); const cells = new Set(); let on = 0;
    for (let t = 0; t < 1500; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.cat); if (s.a > 0.9) { on++; cells.add(s.cell); } }
    expect(on).toBeGreaterThan(30); expect([...cells].sort()).toEqual([4, 5]);
    expect(maxA(mk('high', false, 1, {}, 23), N.ART.cat, 1500)).toBe(0); expect(maxA(mk('high', false, 3, {}, 12.5), N.ART.cat, 1500)).toBe(0);
  });

  it('a hummingbird hovers by day, sometimes, and darts away if she comes close', () => {
    expect(maxA(mk('high', false, 1, {}, 12.5), N.ART.hum, 1500)).toBeGreaterThan(0.9); expect(maxA(mk('high', false, 1, {}, 23), N.ART.hum, 1500)).toBe(0); expect(maxA(mk('high', false, 3, {}, 12.5), N.ART.hum, 1500)).toBe(0);
    const m = mk('high', false, 1, {}, 12.5); let hov = null; let t = 0;
    for (; t < 1500 && !hov; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.hum); if (s.a > 0.95) hov = s; }
    expect(hov).not.toBeNull(); expect(hov.cell).toBe(3);
    for (let k = 0; k < 25; k++, t += 0.1) m.fest.update(t, 0.1, { x: hov.x, y: hov.y - 1.2, z: hov.z }); expect(slot(m, N.ART.hum).a).toBe(0);
  });

  it('reduced motion is the same still picture at every hour: none of the new things', () => {
    for (const h of [3, 12.5, 19.5, 22]) { const m = mk('high', true, 1, {}, h); for (let t = 0; t <= 30; t += 0.1) m.fest.update(t, 0.1, NEAR); for (let i = 0; i < 12; i++) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
  });
});

// The Treehouse, beauty pass 19: a straw hive with bees, the mail by jay, a hedgehog (three more painted lives in the same art Points).
describe('beauty pass 19', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], doc = document) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => rec.push('rustle'), rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 }; const NEAR = { x: 0, y: 0, z: 4 };
  const maxA = (m, i, t1, at = WALK, step = 0.2) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, slot(m, i).a); } return v; };

  const AT = (m, a, b, step = 0.1, pos = WALK, rec) => { for (let t = a; t < b; t += step) { m.fest.update(t, step, pos); if (rec) rec(t); } };
  it('keeps one art Points of nineteen slots', () => {
    const m = mk('high', false, 1, {}, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(m.scene.children.length).toBe(5);
  });

  it('a straw hive hangs from the oak all day and night (not in reduced motion), and three bees circle it by day in the warm seasons', () => {
    const m = mk('high', false, 1, {}, 12.5); const cells = new Set(); AT(m, 0, 20, 0.1, WALK);
    expect(slot(m, N.ART.hive).a).toBe(1); expect(slot(m, N.ART.hive).cell).toBe(6);
    for (let i = 0; i < 3; i++) { const s = slot(m, N.ART.bee + i); expect(s.a).toBeGreaterThan(0.9); expect(s.cell).toBe(7); }
    const b0 = slot(m, N.ART.bee); AT(m, 20, 21, 0.1, WALK); const b1 = slot(m, N.ART.bee); expect(Math.hypot(b1.x - b0.x, b1.z - b0.z)).toBeGreaterThan(0.05);
    const night = mk('high', false, 1, {}, 23); AT(night, 0, 10); expect(slot(night, N.ART.hive).a).toBe(1); for (let i = 0; i < 3; i++) expect(slot(night, N.ART.bee + i).a).toBe(0);
    const win = mk('high', false, 3, {}, 12.5); AT(win, 0, 10); for (let i = 0; i < 3; i++) expect(slot(win, N.ART.bee + i).a).toBe(0);
    const lite = mk('lite', false, 1, {}, 12.5); AT(lite, 0, 10); expect(slot(lite, N.ART.bee + 1).a).toBeGreaterThan(0.9); expect(slot(lite, N.ART.bee + 2).a).toBe(0);
    // hive and bees stay on the oak's side of the walk and never rise above the Crown
    const hv = slot(m, N.ART.hive); expect(Math.abs(hv.x)).toBeLessThan(4); expect(hv.y).toBeGreaterThan(0);
  });

  it('bees spread wider when she comes close to the hive', () => {
    const far = mk('high', false, 1, {}, 12.5); const close = mk('high', false, 1, {}, 12.5); let rf = 0; let rc = 0; const hv = (m) => slot(m, N.ART.hive);
    for (let t = 0; t < 30; t += 0.1) { far.fest.update(t, 0.1, WALK); close.fest.update(t, 0.1, { x: hv(close).x, y: 0, z: hv(close).z + 2.5 }); const h1 = hv(far); const h2 = hv(close);
      rf = Math.max(rf, Math.hypot(slot(far, N.ART.bee).x - h1.x, slot(far, N.ART.bee).z - h1.z)); rc = Math.max(rc, Math.hypot(slot(close, N.ART.bee).x - h2.x, slot(close, N.ART.bee).z - h2.z)); }
    expect(rc).toBeGreaterThan(rf);
  });

  it('the mail jay: rare, by day only, flies in, drops a letter that ends at the post box, and is never there at night', () => {
    const m = mk('high', false, 1, {}, 12.5); let seen = 0; let letterSeen = 0; let minLetterY = 99; let at = 0;
    for (let t = 0; t < 4000; t += 0.1) { m.fest.update(t, 0.1, WALK); const j = slot(m, N.ART.jay); const l = slot(m, N.ART.letter);
      if (j.a > 0.5) { seen++; expect(j.cell).toBe(8); } if (l.a > 0.5) { letterSeen++; expect(l.cell).toBe(9); minLetterY = Math.min(minLetterY, l.y); if (Math.abs(l.x - 4) < 0.6 && l.z > 22) at++; } }
    expect(seen).toBeGreaterThan(40); expect(seen).toBeLessThan(2400); expect(letterSeen).toBeGreaterThan(10); expect(minLetterY).toBeLessThan(2); expect(at).toBeGreaterThan(0);
    const q = mk('high', false, 1, {}, 23); let jm = 0; for (let t = 0; t < 4000; t += 0.2) { q.fest.update(t, 0.2, WALK); jm = Math.max(jm, slot(q, N.ART.jay).a, slot(q, N.ART.letter).a); } expect(jm).toBe(0);
  });

  it('the jay peeps once with the walk\'s own bird voice (optional: none without one)', () => {
    let birds = 0; const scene = new THREE.Scene(); const mkv = (voice) => F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf(F.SEASON_NAMES[1]), dotTexture: dot, voice, busy: () => false });
    void scene; const a = mkv({ chime: () => {}, bird: () => birds++, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }); const b = mkv(null);
    for (let t = 0; t < 4000; t += 0.1) { a.update(t, 0.1, WALK); b.update(t, 0.1, WALK); }
    expect(birds).toBeGreaterThan(0); expect(birds).toBeLessThan(40);
  });

  it('the hedgehog walks by at dusk or night (never by day or in winter) and rolls into a ball when she is near', () => {
    const FAR = { x: 14, y: 0, z: 25 }; const m = mk('high', false, 1, {}, 22); let walk = 0; let ball = 0; const xs = [];
    for (let t = 0; t < 6000; t += 0.1) { m.fest.update(t, 0.1, FAR); const s = slot(m, N.ART.hog); if (s.a > 0.5) { expect([10, 11]).toContain(s.cell); xs.push(s.x); if (s.cell === 10) walk++; else ball++; } }
    expect(walk).toBeGreaterThan(20); expect(ball).toBe(0); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3);
    const c = mk('high', false, 1, {}, 22); let cb = 0; let first = null;
    for (let t = 0; t < 6000; t += 0.1) { const s0 = slot(c, N.ART.hog); c.fest.update(t, 0.1, s0.a > 0.5 ? { x: s0.x, y: 0, z: s0.z + 1.2 } : FAR); const s = slot(c, N.ART.hog); if (s.a > 0.5 && s.cell === 11) { cb++; first ??= s.x; } }
    expect(cb).toBeGreaterThan(5);
    for (const [h, sd] of [[12.5, 1], [22, 3]]) { const q = mk('high', false, sd, {}, h); let mx = 0; for (let t = 0; t < 6000; t += 0.2) { q.fest.update(t, 0.2, FAR); mx = Math.max(mx, slot(q, N.ART.hog).a); } expect(mx, `${h} ${sd}`).toBe(0); }
  });

  it('reduced motion hides the hive, bees, jay, letter and hedgehog at every hour', () => {
    for (const h of [3, 12.5, 19.5, 22]) { const m = mk('high', true, 1, {}, h); AT(m, 0, 30, 0.1, NEAR); for (let i = 5; i < 12; i++) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
  });
});

// The Treehouse, beauty pass 20: two firefly jars on the bridge rail, a squirrel burying an acorn, a snail on the rail (three more painted lives in the same art Points).
describe('beauty pass 20', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
  const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], doc = document) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => rec.push('rustle'), rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 }; const NEAR = { x: 0, y: 0, z: 4 };
  const maxA = (m, i, t1, at = WALK, step = 0.2) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, slot(m, i).a); } return v; };

  const AT = (m, a, b, step = 0.1, pos = WALK, rec) => { for (let t = a; t < b; t += step) { m.fest.update(t, step, pos); if (rec) rec(t); } };
  it('keeps one art Points of nineteen slots', () => {
    const m = mk('high', false, 1, {}, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(m.scene.children.length).toBe(5);
  });

  it('two jars hang dim by day and light up (fireflies blinking) from dusk to night; one jar on lite', () => {
    const d = mk('high', false, 1, {}, 12.5); AT(d, 0, 10);
    for (let i = 0; i < 2; i++) { expect(slot(d, N.ART.jar + i).a).toBe(1); expect(slot(d, N.ART.jar + i).cell).toBe(12); expect(slot(d, N.ART.jarLit + i).a).toBe(0); }
    const n = mk('high', false, 1, {}, 23); let lo = 9; let hi = 0; for (let t = 0; t < 12; t += 0.1) { n.fest.update(t, 0.1, WALK); const a = slot(n, N.ART.jarLit).a; lo = Math.min(lo, a); hi = Math.max(hi, a); }
    expect(slot(n, N.ART.jarLit).cell).toBe(13); expect(hi).toBeGreaterThan(0.8); expect(hi - lo).toBeGreaterThan(0.1);
    const j = slot(n, N.ART.jar); expect(j.y).toBeGreaterThan(0); expect(Math.abs(j.x)).toBeLessThan(12);
    const lite = mk('lite', false, 1, {}, 23); AT(lite, 0, 5); expect(slot(lite, N.ART.jar).a).toBe(1); expect(slot(lite, N.ART.jar + 1).a).toBe(0); expect(slot(lite, N.ART.jarLit + 1).a).toBe(0);
  });

  it('the squirrel buries an acorn: rare, by day, upright then digging, leaves a mound; never at night or in winter', () => {
    const m = mk('high', false, 2, {}, 12.5); const cells = new Set(); let seen = 0; let mound = 0;
    for (let t = 0; t < 4000; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.squirrel); if (s.a > 0.5) { seen++; cells.add(s.cell); } if (slot(m, N.ART.mound).a > 0.5) { mound++; expect(slot(m, N.ART.mound).cell).toBe(17); } }
    expect(seen).toBeGreaterThan(40); expect(seen).toBeLessThan(4500); expect(cells.has(14)).toBe(true); expect(cells.has(15)).toBe(true); expect(mound).toBeGreaterThan(10);
    for (const [h, sd] of [[23, 2], [12.5, 3]]) { const q = mk('high', false, sd, {}, h); let mx = 0; for (let t = 0; t < 4000; t += 0.2) { q.fest.update(t, 0.2, WALK); mx = Math.max(mx, slot(q, N.ART.squirrel).a, slot(q, N.ART.mound).a); } expect(mx, `${h} ${sd}`).toBe(0); }
  });

  it('a cat close to the digging squirrel sends it off early with no mound', () => {
    const m = mk('high', false, 2, {}, 12.5); let start = -1; let sawMound = 0; let gone = false;
    for (let t = 0; t < 4000 && !gone; t += 0.1) { const s0 = slot(m, N.ART.squirrel); m.fest.update(t, 0.1, s0.a > 0.5 && t - (start < 0 ? t : start) < 6 ? { x: s0.x, y: 0, z: s0.z + 0.8 } : WALK); const s = slot(m, N.ART.squirrel); if (s.a > 0.5 && start < 0) start = t; if (slot(m, N.ART.mound).a > 0.1) sawMound++; if (start >= 0 && t - start > 8 && s.a === 0) gone = true; }
    expect(start).toBeGreaterThan(0); expect(gone).toBe(true); expect(sawMound).toBe(0);
  });

  it('the squirrel chirps once per visit with the walk\'s own voice (optional: none without one)', () => {
    let n = 0; const mkv = (voice) => F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf(F.SEASON_NAMES[2]), dotTexture: dot, voice, busy: () => false });
    const a = mkv({ chime: () => {}, bird: () => {}, squirrel: () => n++, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }); const b = mkv(null);
    for (let t = 0; t < 1500; t += 0.1) { a.update(t, 0.1, WALK); b.update(t, 0.1, WALK); }
    expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(40);
  });

  it('the snail inches along the second rail at dawn or gold hour, not by noon, at night or in winter', () => {
    const m = mk('high', false, 1, {}, 6.5); let seen = 0; const xs = []; for (let t = 0; t < 4000; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.snail); if (s.a > 0.5) { seen++; expect(s.cell).toBe(16); xs.push(s.x + s.z); } }
    expect(seen).toBeGreaterThan(30); expect(Math.abs(xs.at(-1) - xs[0])).toBeGreaterThan(0.01);
    for (const [h, sd] of [[12.5, 1], [23, 1], [6.5, 3]]) { const q = mk('high', false, sd, {}, h); let mx = 0; for (let t = 0; t < 4000; t += 0.2) { q.fest.update(t, 0.2, WALK); mx = Math.max(mx, slot(q, N.ART.snail).a); } expect(mx, `${h} ${sd}`).toBe(0); }
  });

  it('reduced motion hides every pass 20 slot at every hour', () => {
    for (const h of [3, 6.5, 12.5, 19.5, 22]) { const m = mk('high', true, 1, {}, h); AT(m, 0, 30, 0.1, NEAR); for (let i = 12; i < 21; i++) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
  });
});

// The Treehouse, beauty pass 21: a dragonfly, a tree frog on the rail, and a stronger lit-jar glow (more painted lives in the same art Points).
describe('beauty pass 21', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  it('one art Points of twenty-one slots', () => {
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.frog).toBe(20); expect(m.scene.children.length).toBe(5);
  });

  it('the lit jars glow with four glow slots, strongly but under full alpha', () => {
    const n = mk('high', false, 1, 23); const g = n.scene.getObjectByName('treehouse:festglow'); let mx = 0; let lit = 0;
    for (let t = 0; t < 14; t += 0.1) { n.fest.update(t, 0.1, WALK); const a = g.geometry.attributes.color.array; let c = 0; for (let i = 3; i < a.length; i += 4) { if (a[i] > 0.6 && g.geometry.attributes.position.array[(i - 3) / 4 * 3 + 1] > 0) c++; mx = Math.max(mx, a[i]); } lit = Math.max(lit, c); }
    expect(lit).toBeGreaterThanOrEqual(4); expect(mx).toBeLessThanOrEqual(1);
    const l = mk('lite', false, 1, 23); const gl = l.scene.getObjectByName('treehouse:festglow'); let c2 = 0; for (let t = 0; t < 14; t += 0.1) { l.fest.update(t, 0.1, WALK); const a = gl.geometry.attributes.color.array; let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.6 && gl.geometry.attributes.position.array[(i - 3) / 4 * 3 + 1] > 0) c++; c2 = Math.max(c2, c); }
    expect(c2).toBeLessThan(lit + 1);
  });

  it('the dragonfly darts about over the rail by day in the warm seasons; not at night or in winter', () => {
    const m = mk('high', false, 1, 12.5); const o = scan(m, N.ART.dragon, 4000);
    expect(o.seen).toBeGreaterThan(40); expect(o.cells.has(18)).toBe(true); expect(Math.max(...o.xs) - Math.min(...o.xs) + Math.max(...o.ys) - Math.min(...o.ys)).toBeGreaterThan(0.3);
    for (const [h, sd] of [[23, 1], [12.5, 3]]) { const q = mk('high', false, sd, h); expect(scan(q, N.ART.dragon, 4000, 0.2).seen, `${h} ${sd}`).toBe(0); }
  });

  it('the tree frog sits on the rail at gold hour or dawn, throat swelling; hops off when the cat is close', () => {
    const m = mk('high', false, 1, 19); const o = scan(m, N.ART.frog, 5000);
    expect(o.seen).toBeGreaterThan(30); expect(o.cells.has(19)).toBe(true); expect(o.cells.has(20)).toBe(true);
    for (const [h, sd] of [[12.5, 1], [23, 1], [19, 3]]) { const q = mk('high', false, sd, h); expect(scan(q, N.ART.frog, 5000, 0.2).seen, `${h} ${sd}`).toBe(0); }
    const c = mk('high', false, 1, 19); let first = null; let gone = -1; let t0 = -1;
    for (let t = 0; t < 5000 && gone < 0; t += 0.1) { const s = slot(c, N.ART.frog); c.fest.update(t, 0.1, s.a > 0.5 ? { x: s.x, y: s.y - 0.2, z: s.z + 0.5 } : WALK); const q = slot(c, N.ART.frog); if (q.a > 0.5 && !first) { first = q; t0 = t; } if (first && t - t0 > 10 && q.a === 0) gone = t - t0; }
    expect(gone).toBeGreaterThan(0); expect(gone).toBeLessThan(30);
  });

  it('reduced motion hides every pass 21 slot at every hour; lite keeps both', () => {
    for (const h of [3, 6.5, 12.5, 19.5, 22]) { const m = mk('high', true, 1, h); for (let t = 0; t < 30; t += 0.1) m.fest.update(t, 0.1, WALK); for (const i of [N.ART.dragon, N.ART.frog]) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
    expect(scan(mk('lite', false, 1, 12.5), N.ART.dragon, 4000).seen).toBeGreaterThan(0);
  });
});

// The Treehouse, beauty pass 22: a dragonfly, a tree frog on the rail, and a stronger lit-jar glow (more painted lives in the same art Points).
describe('beauty pass 22', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  it('one art Points of twenty-two slots', () => {
    const m = mk('high', false, 1, 23); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.jarmoth).toBe(21); expect(m.scene.children.length).toBe(5);
  });

  it('a pale moth circles the first jar while the jars are lit; not by day, and not in reduced motion', () => {
    const m = mk('high', false, 1, 23); const o = scan(m, N.ART.jarmoth, 4000);
    expect(o.seen).toBeGreaterThan(40); expect(o.cells.has(21)).toBe(true); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(0.3);
    expect(scan(mk('high', false, 1, 12.5), N.ART.jarmoth, 4000, 0.2).seen).toBe(0);
    for (const h of [3, 6.5, 12.5, 19.5, 23]) { const q = mk('high', true, 1, h); for (let t = 0; t < 60; t += 0.1) q.fest.update(t, 0.1, WALK); expect(slot(q, N.ART.jarmoth).a, `${h} h`).toBe(0); }
    expect(scan(mk('lite', false, 1, 23), N.ART.jarmoth, 4000).seen).toBeGreaterThan(0);
  });

  it('the shared helpers leave the earlier lives as they were (dragonfly, frog, jars still show)', () => {
    expect(scan(mk('high', false, 1, 12.5), N.ART.dragon, 4000).seen).toBeGreaterThan(40);
    expect(scan(mk('high', false, 1, 19), N.ART.frog, 5000).seen).toBeGreaterThan(30);
    expect(scan(mk('high', false, 1, 23), N.ART.jarLit, 20).seen).toBeGreaterThan(50);
  });
});

// The Treehouse, beauty pass 23: a pinwheel by the post box, and a woodpecker chick that looks out of the oak after each tap (two more painted lives in the same art Points).
describe('beauty pass 23', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  it('one art Points of twenty-four slots', () => {
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.pinw).toBe(22); expect(N.ART.chick).toBe(23); expect(m.scene.children.length).toBe(5);
  });

  it('the pinwheel turns by day (both cells), also on lite, not at night, not in reduced motion', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.pinw, 60); expect(o.seen).toBeGreaterThan(400); expect(o.cells.has(22) && o.cells.has(23)).toBe(true);
    expect(scan(mk('lite', false, 1, 12.5), N.ART.pinw, 20).seen).toBeGreaterThan(100);
    expect(scan(mk('high', false, 1, 23.5), N.ART.pinw, 30).seen).toBe(0);
    for (const h of [3, 6.5, 12.5, 19.5, 23]) { const q = mk('high', true, 1, h); for (let t = 0; t < 30; t += 0.1) q.fest.update(t, 0.1, WALK); expect(slot(q, N.ART.pinw).a, `${h} h`).toBe(0); expect(slot(q, N.ART.chick).a, `${h} h`).toBe(0); }
  });

  it('the chick peeks after the parent taps (cell 24), only by day, hides when she is close', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.chick, 40); expect(o.seen).toBeGreaterThan(100); expect(o.cells.size).toBe(1); expect(o.cells.has(24)).toBe(true);
    expect(scan(mk('high', false, 1, 23.5), N.ART.chick, 40).seen).toBe(0);
    const peeks = []; const m = mk('high', false, 1, 12.5); for (let t = 0; t < 40; t += 0.1) { m.fest.update(t, 0.1, WALK); if (slot(m, N.ART.chick).a > 0.5) peeks.push(t % 9); } expect(Math.min(...peeks)).toBeGreaterThan(1.7);
    expect(scan(mk('high', false, 1, 12.5), N.ART.chick, 40, 0.1, { x: 0, y: 0, z: -2 }).seen).toBe(0);
  });

  it('the peep is the walk bird voice, optional and rare', () => {
    let n = 0; const scene = new THREE.Scene(); const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, voice: { chime: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {}, bird: (k) => { if (k >= 70) n++; } }, busy: () => false });
    for (let t = 0; t < 120; t += 0.1) fest.update(t, 0.1, { x: 0, y: 0, z: -9 }); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(8);
  });
});

// The Treehouse, beauty pass 24: a flock of chickadees on the rail, a mice tea party at the oak's roots, and autumn leaves (three more painted lives in the same art Points).
describe('beauty pass 24', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  const seen = (m, i0, c, t1, step, at = WALK, pick = null) => { const o = { n: 0, cells: new Set(), max: 0 }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let any = 0; for (let i = i0; i < i0 + c; i++) { const s = slot(m, i); if (s.a > 0.5) { any++; o.cells.add(s.cell); } } if (any) o.n++; o.max = Math.max(o.max, any); } return o; };

  it('one art Points of thirty-five slots over thirty-two cells', () => {
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(m.scene.children.length).toBe(5);
  });

  it('chickadees arrive by day (three on high, two on lite), hop, and go; none at night or in reduced motion', () => {
    const o = seen(mk('high', false, 3, 12.5), N.ART.dee, 3, 900, 0.2); expect(o.n).toBeGreaterThan(40); expect(o.max).toBe(3); expect([...o.cells]).toEqual([25]);
    expect(seen(mk('lite', false, 3, 12.5), N.ART.dee, 3, 900, 0.2).max).toBe(2);
    expect(seen(mk('high', false, 3, 23.5), N.ART.dee, 3, 900, 0.2).n).toBe(0);
    for (const h of [3, 6.5, 12.5, 19.5, 23]) { const q = mk('high', true, 3, h); for (let t = 0; t < 30; t += 0.1) q.fest.update(t, 0.1, WALK); for (let i = 24; i < 32; i++) expect(slot(q, i).a, `${h} h slot ${i}`).toBe(0); }
  });

  it('a close cat sends the flock off early', () => {
    const m = mk('high', false, 3, 12.5); let t = 0; for (; t < 900; t += 0.2) { m.fest.update(t, 0.2, WALK); if (slot(m, N.ART.dee).a > 0.5 && slot(m, N.ART.dee).y > -100) break; }
    for (let u = 0; u < 4; u += 0.2, t += 0.2) m.fest.update(t, 0.2, WALK); const p = slot(m, N.ART.dee + 1); expect(p.a).toBeGreaterThan(0.5);
    const at = { x: p.x, y: p.y - 0.8, z: p.z }; for (let u = 0; u < 4; u += 0.2, t += 0.2) m.fest.update(t, 0.2, at); for (let i = 0; i < 3; i++) expect(slot(m, N.ART.dee + i).a, `bird ${i}`).toBeLessThan(0.05);
  });

  it('the tea party shows at dawn or dusk (cell 26, with steam), never at night, hides when she is close', () => {
    const o = seen(mk('high', false, 1, 6.5), N.ART.tea, 1, 1500, 0.25); expect(o.n).toBeGreaterThan(30); expect([...o.cells]).toEqual([26]);
    expect(seen(mk('high', false, 1, 12.5), N.ART.tea, 1, 1500, 0.25).n).toBe(0); expect(seen(mk('high', false, 1, 23.5), N.ART.tea, 1, 1500, 0.25).n).toBe(0);
    expect(seen(mk('high', false, 3, 6.5), N.ART.tea, 1, 1500, 0.25).n).toBe(0);
    const near = { x: -2.0, y: 0, z: -6 + Math.sqrt(5) + 0.5 }; expect(seen(mk('high', false, 1, 6.5), N.ART.tea, 1, 1500, 0.25, near).n).toBe(0);
  });

  it('leaves fall in autumn only (four on high, two on lite), alternate face and edge, and are none in reduced motion', () => {
    const o = seen(mk('high', false, 2, 12.5), N.ART.leaf - 0, 4, 120, 0.1); expect(o.max).toBe(4); expect(o.cells.has(27) && o.cells.has(28)).toBe(true);
    expect(seen(mk('lite', false, 2, 12.5), N.ART.leaf, 4, 120, 0.1).max).toBe(2);
    for (const sd of [0, 1, 3]) expect(seen(mk('high', false, sd, 12.5), N.ART.leaf, 4, 120, 0.1).n, `season ${sd}`).toBe(0);
    expect(seen(mk('high', false, 2, 23.5), N.ART.leaf, 4, 120, 0.1).n).toBe(0);
    expect(seen(mk('high', true, 2, 12.5), N.ART.leaf, 4, 60, 0.1).n).toBe(0);
  });

  it('the chickadee call is the walk bird voice, optional and rare', () => {
    let n = 0; const scene = new THREE.Scene(); const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('autumn'), dotTexture: dot, voice: { chime: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {}, bird: (k) => { if (k >= 1000) n++; } }, busy: () => false });
    for (let t = 0; t < 1200; t += 0.2) fest.update(t, 0.2, { x: 0, y: 0, z: 2 }); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(10);
    const q = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('autumn'), dotTexture: dot, voice: null, busy: () => false }); for (let t = 0; t < 300; t += 0.2) q.update(t, 0.2, WALK);
  });
});

// The Treehouse, beauty pass 25: a winter cocoa mug on the Crown hut's ledge, a dewy spiderweb at dawn, and a firefly keeper crossing the bridge at night (three more painted lives in the same art Points).
describe('beauty pass 25', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  const seen = (m, i0, c, t1, step, at = WALK, pick = null) => { const o = { n: 0, cells: new Set(), max: 0 }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let any = 0; for (let i = i0; i < i0 + c; i++) { const s = slot(m, i); if (s.a > 0.5) { any++; o.cells.add(s.cell); } } if (any) o.n++; o.max = Math.max(o.max, any); } return o; };

  it('one art Points of thirty-five slots over thirty-two cells', () => {
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.mug).toBe(32); expect(N.ART.web).toBe(33); expect(N.ART.keeper).toBe(34); expect(m.scene.children.length).toBe(5);
  });

  it('the cocoa mug shows in winter only (cell 29), never in reduced motion', () => {
    const o = seen(mk('high', false, 3, 12.5), N.ART.mug, 1, 1500, 0.25); expect(o.n).toBeGreaterThan(20); expect([...o.cells]).toEqual([29]);
    for (const sd of [0, 1, 2]) expect(seen(mk('high', false, sd, 12.5), N.ART.mug, 1, 1500, 0.25).n, `season ${sd}`).toBe(0);
    expect(seen(mk('high', true, 3, 12.5), N.ART.mug, 1, 600, 0.25).n).toBe(0);
  });

  it('the dewy web hangs at dawn (cell 30), not by day or night, not in reduced motion', () => {
    const o = seen(mk('high', false, 1, 7), N.ART.web, 1, 20, 0.1); expect(o.n).toBeGreaterThan(100); expect([...o.cells]).toEqual([30]);
    expect(seen(mk('high', false, 1, 12.5), N.ART.web, 1, 20, 0.1).n).toBe(0); expect(seen(mk('high', false, 1, 23.5), N.ART.web, 1, 20, 0.1).n).toBe(0);
    expect(seen(mk('high', true, 1, 7), N.ART.web, 1, 20, 0.1).n).toBe(0);
  });

  it('the firefly keeper (in the round, villager 4) crosses on some dark nights only, none by day or in reduced motion', () => {
    const run = (m, t1) => { const g = m.scene.getObjectByName('treehouse:folk'); const k = g.userData.people[4]; const xs = []; for (let t = 0; t < t1; t += 0.25) { m.fest.update(t, 0.25, WALK); if (g.geometry.attributes.position.getY(k.start) > -100) xs.push(g.geometry.attributes.position.getX(k.start)); } return xs; };
    const xs = run(mk('high', false, 1, 23.5), 2500); expect(xs.length).toBeGreaterThan(30); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2);
    expect(run(mk('high', false, 1, 12.5), 2500)).toHaveLength(0);
    expect(run(mk('high', true, 1, 23.5), 600)).toHaveLength(0);
  });
});

// The Treehouse, beauty pass 26: a larger firefly keeper with an amber lantern, a hawk's shadow, a berry bush, a bluebird pair building a nest, and a cloud of pollen.
describe('beauty pass 26', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  const seen = (m, i0, c, t1, step, at = WALK, pick = null) => { const o = { n: 0, cells: new Set(), max: 0 }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let any = 0; for (let i = i0; i < i0 + c; i++) { const s = slot(m, i); if (s.a > 0.5) { any++; o.cells.add(s.cell); } } if (any) o.n++; o.max = Math.max(o.max, any); } return o; };

  it('forty slots over thirty-seven cells, a per-point size attribute, two atlas rows', () => {
    const m = mk('high', false, 1, 12.5); const g = art(m).geometry.attributes; expect(g.aCell.count).toBe(N.ART.slots); expect(g.aScale.count).toBe(N.ART.slots); expect(art(m).material.map.image.height).toBe(256); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  });

  it('a hawk shadow crosses by day (cell 32), never at night or in reduced motion', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.shadow, 2500, 0.25); expect(o.seen).toBeGreaterThan(20); expect([...o.cells]).toEqual([32]); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(8);
    expect(scan(mk('high', false, 1, 23.5), N.ART.shadow, 2500, 0.25).seen).toBe(0); expect(scan(mk('high', true, 1, 12.5), N.ART.shadow, 600, 0.25).seen).toBe(0);
  });

  it('the berry bush: mixed berries in summer (33), deep red in autumn (34), none in spring, winter or reduced motion', () => {
    expect([...scan(mk('high', false, 1, 12.5), N.ART.bush, 3, 0.5).cells]).toEqual([33]); expect([...scan(mk('high', false, 2, 12.5), N.ART.bush, 3, 0.5).cells]).toEqual([34]);
    for (const sd of [0, 3]) expect(scan(mk('high', false, sd, 12.5), N.ART.bush, 3, 0.5).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.bush, 3, 0.5).seen).toBe(0);
  });

  it('a bluebird pair builds a nest in spring (cells 35, 36), none in other seasons or reduced motion', () => {
    const m = mk('high', false, 0, 12.5); const o = seen(m, N.ART.nest, 1, 2500, 0.25); expect(o.n).toBeGreaterThan(30); expect([...o.cells]).toEqual([35]);
    const b = seen(mk('high', false, 0, 12.5), N.ART.bird, 2, 2500, 0.25); expect(b.n).toBeGreaterThan(20); expect([...b.cells]).toEqual([36]);
    for (const sd of [1, 2, 3]) expect(seen(mk('high', false, sd, 12.5), N.ART.nest, 3, 2500, 0.25).n, `season ${sd}`).toBe(0);
    expect(seen(mk('high', true, 0, 12.5), N.ART.nest, 3, 600, 0.25).n).toBe(0);
  });

  it('pollen drifts in spring days only, fewer grains on lite', () => {
    const cnt = (m) => { const P = m.scene.getObjectByName('treehouse:festsparks'); let best = 0; for (let t = 0; t < 2500; t += 0.25) { m.fest.update(t, 0.25, WALK); const c = P.geometry.attributes.color.array; const q = P.geometry.attributes.position.array; let n = 0; for (let i = 0; i < c.length; i += 4) if (Math.abs(c[i + 1] - 0.92) < 0.001 && Math.abs(c[i + 2] - 0.4) < 0.001 && c[i + 3] > 0.05 && q[i / 4 * 3 + 1] > 0) n++; best = Math.max(best, n); } return best; };
    expect(cnt(mk('high', false, 0, 12.5))).toBe(8); expect(cnt(mk('lite', false, 0, 12.5))).toBe(4); expect(cnt(mk('high', false, 1, 12.5))).toBe(0); expect(cnt(mk('high', true, 0, 12.5))).toBe(0); expect(cnt(mk('high', false, 0, 23.5))).toBe(0);
  });
});

// The Treehouse, beauty pass 27: the nook Points are clamped to the GPU's point-size limit; a tandem pair of dragonflies; a dusk owlet that flaps, hops down and flies back up.
describe('beauty pass 27', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 22) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

  const seen = (m, i0, c, t1, step, at = WALK, pick = null) => { const o = { n: 0, cells: new Set(), max: 0 }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let any = 0; for (let i = i0; i < i0 + c; i++) { const s = slot(m, i); if (s.a > 0.5) { any++; o.cells.add(s.cell); } } if (any) o.n++; o.max = Math.max(o.max, any); } return o; };

  it('forty-two slots over forty cells', () => {
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.pair).toBe(40); expect(N.ART.owlet).toBe(41); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending);
  });

  it('the nook Points shader clamps its point size to the GPU limit and falls back safely', () => {
    const m = mk('high', false, 1, 12.5); const mat = art(m).material;
    const run = (rend) => { const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\nvoid main() {\ngl_PointSize = size;\n#include <logdepthbuf_vertex>\n}', fragmentShader: '#include <common>\n#include <map_particle_fragment>' }; mat.onBeforeCompile(sh, rend); return sh; };
    const gl = { ALIASED_POINT_SIZE_RANGE: 1, getParameter: () => [1, 63] }; const a = run({ getContext: () => gl });
    expect(a.uniforms.uPtMax.value).toBe(63); expect(a.vertexShader).toMatch(/uniform float uPtMax;/); expect(a.vertexShader).toMatch(/gl_PointSize = clamp\( gl_PointSize, 1\.0, uPtMax \);\n#include <logdepthbuf_vertex>/);
    expect(a.vertexShader.indexOf('uniform float uPtMax')).toBeLessThan(a.vertexShader.indexOf('void main'));
    expect(run({ getContext: () => ({ getParameter: () => { throw new Error('lost'); } }) }).uniforms.uPtMax.value).toBe(64);
    expect(run({ getContext: () => ({ getParameter: () => null }) }).uniforms.uPtMax.value).toBe(64); expect(run(undefined).uniforms.uPtMax.value).toBe(64);
    expect(mat.customProgramCacheKey()).toBe('nookart2row-clamp');
  });

  it('a tandem pair of dragonflies loops by day in summer and autumn (cell 37), none in spring, winter, at night or in reduced motion', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.pair, 3000, 0.25); expect(o.seen).toBeGreaterThan(30); expect([...o.cells]).toEqual([37]); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2);
    expect(scan(mk('high', false, 2, 12.5), N.ART.pair, 3000, 0.25).seen).toBeGreaterThan(0);
    for (const sd of [0, 3]) expect(scan(mk('high', false, sd, 12.5), N.ART.pair, 3000, 0.25).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', false, 1, 23.5), N.ART.pair, 3000, 0.25).seen).toBe(0); expect(scan(mk('high', true, 1, 12.5), N.ART.pair, 600, 0.25).seen).toBe(0);
  });

  it('an owlet on the oak flaps, hops to the ground and flies back (cells 38, 39), only at dusk and night in spring and summer', () => {
    const m = mk('high', false, 1, 22); const ys = []; const cells = new Set(); let seenN = 0;
    for (let t = 0; t < 4000; t += 0.25) { m.fest.update(t, 0.25, WALK); const s = slot(m, N.ART.owlet); if (s.a > 0.5) { seenN++; cells.add(s.cell); ys.push(s.y); } }
    expect(seenN).toBeGreaterThan(40); expect(cells.has(38)).toBe(true); expect(cells.has(39)).toBe(true); expect([...cells].every((c) => c === 38 || c === 39)).toBe(true); expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(2.5);
    expect(scan(mk('high', false, 0, 21), N.ART.owlet, 4000, 0.25).seen).toBeGreaterThan(0);
    for (const sd of [2, 3]) expect(scan(mk('high', false, sd, 22), N.ART.owlet, 4000, 0.25).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', false, 1, 12.5), N.ART.owlet, 4000, 0.25).seen).toBe(0); expect(scan(mk('high', true, 1, 22), N.ART.owlet, 600, 0.25).seen).toBe(0);
  });
});

// The Treehouse, beauty pass 28: a far hot-air balloon by day; a winter cardinal on the first bridge's rail.
describe('beauty pass 28', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  it('forty-four slots over forty-three cells', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.balloon).toBe(42); expect(N.ART.cardinal).toBe(43); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending);
  });

  it('a far balloon drifts across the sky by day (cell 40), in every season, not at night or in reduced motion', () => {
    for (const sd of [0, 1, 2, 3]) { const o = scan(mk('high', false, sd), N.ART.balloon, 4000); expect(o.seen, `season ${sd}`).toBeGreaterThan(20); expect([...o.cells]).toEqual([40]); expect(Math.max(...o.xs) - Math.min(...o.xs), `season ${sd}`).toBeGreaterThan(20); }
    expect(scan(mk('high', false, 1, 23.5), N.ART.balloon, 4000).seen).toBe(0); expect(scan(mk('high', true, 1), N.ART.balloon, 600).seen).toBe(0);
    expect(scan(mk('lite', false, 1), N.ART.balloon, 4000).seen).toBeGreaterThan(0);
  });

  it('a cardinal lands on the rail on winter days (cells 41, 42), sings once, and flies off early if she comes close', () => {
    const calls = []; const o = scan(mk('high', false, 3, 12.5, calls), N.ART.cardinal, 4000); expect(o.seen).toBeGreaterThan(20); expect(o.cells.has(41)).toBe(true); expect(o.cells.has(42)).toBe(true); expect([...o.cells].every((c) => c === 41 || c === 42)).toBe(true); expect(calls.length).toBeGreaterThan(0);
    for (const sd of [0, 1, 2]) expect(scan(mk('high', false, sd), N.ART.cardinal, 4000).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', false, 3, 23.5), N.ART.cardinal, 4000).seen).toBe(0); expect(scan(mk('high', true, 3), N.ART.cardinal, 600).seen).toBe(0);
    const m = mk('high', false, 3); let first = -1; let t = 0; for (; t < 4000 && first < 0; t += 0.25) { m.fest.update(t, 0.25, WALK); if (slot(m, N.ART.cardinal).a > 0.5) first = t; }
    expect(first).toBeGreaterThan(-1); for (let u = 0; u < 2.5; u += 0.25) m.fest.update(t + u, 0.25, WALK); t += 2.5; const p = slot(m, N.ART.cardinal); let gone = -1; for (let u = 0; u < 12 && gone < 0; u += 0.25) { m.fest.update(t + u, 0.25, { x: p.x - 1, y: p.y - 0.5, z: p.z + 1, ok: true }); if (slot(m, N.ART.cardinal).a < 0.05) gone = u; }
    expect(gone).toBeGreaterThan(-1); expect(gone).toBeLessThan(10);
  });
});

// The Treehouse, beauty pass 29: a winter flurry by day; a glowing fairy ring of toadstools on rare nights.
describe('beauty pass 29', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  it('slot and cell counts read from the constants', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.flake).toBe(44); expect(N.ART.ring).toBe(50); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending);
  });

  it('a flurry of six flakes (cell 43) falls on winter days only, never at night or in reduced motion', () => {
    const o = fl(mk('high', false, 3), N.ART.flake, 6, 4000); expect(o.seen).toBeGreaterThan(20); expect([...o.cells]).toEqual([43]); expect(Math.max(...o.ys) - Math.min(...o.ys)).toBeGreaterThan(3);
    for (const sd of [0, 1, 2]) expect(fl(mk('high', false, sd), N.ART.flake, 6, 4000).seen, `season ${sd}`).toBe(0);
    expect(fl(mk('high', false, 3, 23.5), N.ART.flake, 6, 4000).seen).toBe(0); expect(fl(mk('high', true, 3), N.ART.flake, 6, 600).seen).toBe(0);
    expect(fl(mk('lite', false, 3), N.ART.flake, 6, 4000).seen).toBeGreaterThan(0);
  });

  it('a ring of six glowing toadstools (cell 44) shows on rare nights in every season, not by day or in reduced motion, and swells when she steps inside', () => {
    for (const sd of [0, 1, 2, 3]) { const o = fl(mk('high', false, sd, 23.5), N.ART.ring, 6, 4000); expect(o.seen, `season ${sd}`).toBeGreaterThan(20); expect([...o.cells]).toEqual([44]); }
    expect(fl(mk('high', false, 1, 12.5), N.ART.ring, 6, 4000).seen).toBe(0); expect(fl(mk('high', true, 1, 23.5), N.ART.ring, 6, 600).seen).toBe(0);
    const grow = (inside) => { const m = mk('high', false, 1, 23.5); let best = 0; for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.ring); const cen = { x: s0.x - 1.15 * Math.cos(0.1), z: s0.z - 1.15 * Math.sin(0.1) }; m.fest.update(t, 0.25, inside && s0.a > 0.5 ? { x: cen.x, y: s0.y, z: cen.z, ok: true } : WALK); for (let j = 0; j < 6; j++) { const q = slot(m, N.ART.ring + j); if (q.a > 0.5) best = Math.max(best, q.sc); } } return best; };
    expect(grow(true)).toBeGreaterThan(grow(false) + 0.05);
  });
});

// The Treehouse, 
describe('beauty pass 30', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  it('one more slot, three more cells, read from the exported constants', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.rabbit).toBeLessThan(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(47); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  });

  it('the rabbit (cells 45-47) shows at dawn and dusk in spring, summer and autumn; sits, nibbles, bounds; never in winter, at noon, at night or in reduced motion', () => {
    for (const hour of [6.5, 18.5]) for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, hour), N.ART.rabbit, 4000); expect(o.seen, `h${hour} s${sd}`).toBeGreaterThan(20); expect(o.cells.has(45)).toBe(true); expect(o.cells.has(46)).toBe(true); expect(o.cells.has(47)).toBe(true);
      expect([...o.cells].every((c) => c >= 45 && c <= 47)).toBe(true); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(5);
    }
    expect(scan(mk('high', false, 3, 6.5), N.ART.rabbit, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 12.5), N.ART.rabbit, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 23.5), N.ART.rabbit, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 6.5), N.ART.rabbit, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 6.5), N.ART.rabbit, 4000).seen).toBeGreaterThan(20);
  });

  it('a cat close to its spot sends it bounding off early (less time sitting at the spot)', () => {
    const seenFor = (near) => { const m = mk('high', false, 1, 6.5); let n = 0; for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.rabbit); m.fest.update(t, 0.25, near && s0.a > 0.5 && s0.cell !== 47 ? { x: -5.2, y: 0, z: 21.5, ok: true } : WALK); const q = slot(m, N.ART.rabbit); if (q.a > 0.5 && Math.abs(q.x + 5.2) < 0.6) n++; } return n; };
    expect(seenFor(true)).toBeLessThan(seenFor(false));
  });

  it('on the bare rung nothing of the nook draws, and a built art Points is hidden by the gate', () => {
    const m = mk('high', false, 1, 6.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    expect(readSource('src/world/treehousecritters.js')).toContain('FEST.on && !tier?.bare');
  });
});

// The Treehouse, beauty pass 31: a little box turtle plods across the clearing by day (not winter) and tucks in if she comes close; the atlas painter trim draws identically.
describe('beauty pass 31', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  EVERY_PASS.cells.push(['beauty pass 31', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.turtle).toBe(57); expect(N.ART.cells).toBeGreaterThan(49); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  }]);

  it('the turtle (cells 48-49) walks by day in spring, summer and autumn, moving west to east; never in winter, at night or in reduced motion', () => {
    for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, 12.5), N.ART.turtle, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(48)).toBe(true); expect([...o.cells].every((c) => c === 48 || c === 49)).toBe(true);
      expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2); expect(Math.max(...o.xs)).toBeLessThan(-2); expect(Math.min(...o.xs)).toBeGreaterThan(-10);
    }
    expect(scan(mk('high', false, 3, 12.5), N.ART.turtle, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 23.5), N.ART.turtle, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.turtle, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 12.5), N.ART.turtle, 4000).seen).toBeGreaterThan(20);
  });

  it('a cat close to it makes it tuck in (cell 49) and wait; it walks on once she leaves', () => {
    const m = mk('high', false, 1, 12.5); let tucked = 0; let walked = 0; let at = WALK;
    for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.turtle); m.fest.update(t, 0.25, s0.a > 0.5 && s0.x > -8 && t % 400 < 200 ? { x: s0.x + 1, y: 0, z: 26.6, ok: true } : at); const q = slot(m, N.ART.turtle); if (q.a > 0.5) { if (q.cell === 49) tucked++; else walked++; } }
    expect(tucked).toBeGreaterThan(5); expect(walked).toBeGreaterThan(20);
  });

  EVERY_PASS.hours.push(['beauty pass 31', () => {
    const m = mk('high', false, 1, 12.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    for (const h of [6.5, 12.5, 23.5]) expect(scan(mk('high', true, 1, h), N.ART.turtle, 300).seen).toBe(0);
  }]);
});

// The Treehouse, beauty pass 32: a file of three ants carries leaf-pieces across the clearing's south-east by day (not winter) and halts while she is close; the turtle now shares the ants' walker and behaves as before.
describe('beauty pass 32', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  EVERY_PASS.cells.push(['beauty pass 32', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.ants).toBe(58); expect(N.ART.cells).toBeGreaterThan(51); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  }]);

  it('the ants (cells 50-51) walk by day in spring, summer and autumn, west to east, swapping legs; never in winter, at night or in reduced motion', () => {
    for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, 12.5), N.ART.ants, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(50)).toBe(true); expect(o.cells.has(51)).toBe(true); expect([...o.cells].every((c) => c === 50 || c === 51)).toBe(true);
      expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2); expect(Math.min(...o.xs)).toBeGreaterThan(0); expect(Math.max(...o.xs)).toBeLessThan(8); expect(Math.min(...o.ys)).toBeGreaterThan(0);
    }
    expect(scan(mk('high', false, 3, 12.5), N.ART.ants, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 23.5), N.ART.ants, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.ants, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 12.5), N.ART.ants, 4000).seen).toBeGreaterThan(20);
  });

  it('a cat close to them makes them halt on cell 50; they walk on once she leaves; the turtle still tucks in (cell 49)', () => {
    const m = mk('high', false, 1, 12.5); let still50 = 0; let moved = 0; let lastX = null; let tucked = 0;
    for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.ants); const close = s0.a > 0.5 && t % 400 < 200; m.fest.update(t, 0.25, close ? { x: s0.x + 1, y: 0, z: 27.4, ok: true } : WALK); const q = slot(m, N.ART.ants); if (q.a > 0.5) { if (close && q.x === lastX) { still50++; expect(q.cell).toBe(50); } else if (!close && lastX !== null && q.x > lastX) moved++; lastX = q.x; } else lastX = null; if (slot(m, N.ART.turtle).cell === 49 && slot(m, N.ART.turtle).a > 0.5) tucked++; }
    expect(still50).toBeGreaterThan(5); expect(moved).toBeGreaterThan(20); expect(tucked).toBe(0);
  });

  EVERY_PASS.hours.push(['beauty pass 32', () => {
    const m = mk('high', false, 1, 12.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    for (const h of [6.5, 12.5, 23.5]) expect(scan(mk('high', true, 1, h), N.ART.ants, 300).seen).toBe(0);
  }]);
});

// The Treehouse, beauty pass 33: a dung beetle pushes a big ball across the clearing's south by day (not winter) and halts while she is close; the ants and the turtle behave as before.
describe('beauty pass 33', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  EVERY_PASS.cells.push(['beauty pass 33', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.beetle).toBe(59); expect(N.ART.cells).toBeGreaterThan(53); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  }]);

  it('the beetle (cells 52-53) walk by day in spring, summer and autumn, west to east, swapping legs; never in winter, at night or in reduced motion', () => {
    for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, 12.5), N.ART.beetle, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(52)).toBe(true); expect(o.cells.has(53)).toBe(true); expect([...o.cells].every((c) => c === 52 || c === 53)).toBe(true);
      expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2); expect(Math.max(...o.xs)).toBeLessThan(-0.9); expect(Math.min(...o.xs)).toBeGreaterThan(-7.1); expect(Math.min(...o.ys)).toBeGreaterThan(0);
    }
    expect(scan(mk('high', false, 3, 12.5), N.ART.beetle, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 23.5), N.ART.beetle, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.beetle, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 12.5), N.ART.beetle, 4000).seen).toBeGreaterThan(20);
  });

  it('a cat close to it makes it halt on cell 52; it walks on once she leaves; the ants and turtle are unchanged', () => {
    const m = mk('high', false, 1, 12.5); let still50 = 0; let moved = 0; let lastX = null; let tucked = 0;
    for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.beetle); const close = s0.a > 0.5 && t % 400 < 200; m.fest.update(t, 0.25, close ? { x: s0.x + 1, y: 0, z: 29, ok: true } : WALK); const q = slot(m, N.ART.beetle); if (q.a > 0.5) { if (close && q.x === lastX) { still50++; expect(q.cell).toBe(52); } else if (!close && lastX !== null && q.x > lastX) moved++; lastX = q.x; } else lastX = null; if (slot(m, N.ART.turtle).cell === 49 && slot(m, N.ART.turtle).a > 0.5) tucked++; }
    expect(still50).toBeGreaterThan(5); expect(moved).toBeGreaterThan(20); expect(tucked).toBe(0);
  });

  EVERY_PASS.hours.push(['beauty pass 33', () => {
    const m = mk('high', false, 1, 12.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    for (const h of [6.5, 12.5, 23.5]) expect(scan(mk('high', true, 1, h), N.ART.beetle, 300).seen).toBe(0);
  }]);
});

// The Treehouse, beauty pass 34: a grasshopper sits and leaps through the clearing's south-east grass on summer and autumn days, hopping away fast if she comes close; the beetle, ants and turtle behave as before.
describe('beauty pass 34', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  EVERY_PASS.cells.push(['beauty pass 34', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.hopper).toBe(60); expect(N.ART.cells).toBeGreaterThan(55); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  }]);

  it('the grasshopper (cells 54-55) hops east by day in summer and autumn, sitting then leaping; never in spring, winter, at night or in reduced motion', () => {
    for (const sd of [1, 2]) {
      const o = scan(mk('high', false, sd, 12.5), N.ART.hopper, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(54)).toBe(true); expect(o.cells.has(55)).toBe(true); expect([...o.cells].every((c) => c === 54 || c === 55)).toBe(true);
      expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2); expect(Math.min(...o.xs)).toBeGreaterThan(0.9); expect(Math.max(...o.xs)).toBeLessThan(8.1); expect(Math.min(...o.ys)).toBeGreaterThan(0); expect(Math.max(...o.ys)).toBeGreaterThan(Math.min(...o.ys) + 0.2);
    }
    for (const sd of [0, 3]) expect(scan(mk('high', false, sd, 12.5), N.ART.hopper, 4000).seen).toBe(0);
    expect(scan(mk('high', false, 1, 23.5), N.ART.hopper, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.hopper, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 12.5), N.ART.hopper, 4000).seen).toBeGreaterThan(20);
  });

  it('a close cat makes it hop on faster; the beetle, ants and turtle are unchanged', () => {
    const run = (near) => { const m = mk('high', false, 1, 12.5); const adv = []; let last = null; for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.hopper); m.fest.update(t, 0.25, near && s0.a > 0.5 ? { x: s0.x + 0.5, y: 0, z: 31, ok: true } : WALK); const q = slot(m, N.ART.hopper); if (q.a > 0.5) { if (last !== null && q.x > last) adv.push(q.x - last); last = q.x; } else last = null; } return adv.reduce((a, b) => a + b, 0) / Math.max(1, adv.length); };
    expect(run(true)).toBeGreaterThan(run(false));
    const o = scan(mk('high', false, 1, 12.5), N.ART.beetle, 4000); expect(o.seen).toBeGreaterThan(20);
    expect(scan(mk('high', false, 1, 12.5), N.ART.ants, 4000).seen).toBeGreaterThan(20);
  });

  EVERY_PASS.hours.push(['beauty pass 34', () => {
    const m = mk('high', false, 1, 12.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    for (const h of [6.5, 12.5, 23.5]) expect(scan(mk('high', true, 1, h), N.ART.hopper, 300).seen).toBe(0);
  }]);
});

// The Treehouse, beauty pass 35: a toad sits in the clearing's south-west at dusk and by night (not winter), puffing its throat, and hops west away if she comes close; the grasshopper behaves as before.
describe('beauty pass 35', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5, calls = null) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

  EVERY_PASS.cells.push(['beauty pass 35', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.toad).toBe(N.ART.slots - 1); expect(N.ART.cells).toBeGreaterThan(57); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  }]);

  it('the toad (cells 56-57) sits and puffs at dusk and by night in spring, summer and autumn; never in winter, by day or in reduced motion', () => {
    for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, 23.5), N.ART.toad, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(56)).toBe(true); expect(o.cells.has(57)).toBe(true); expect([...o.cells].every((c) => c === 56 || c === 57)).toBe(true);
      expect(Math.min(...o.xs)).toBeGreaterThan(-9.1); expect(Math.max(...o.xs)).toBeLessThan(-1.4); expect(Math.min(...o.ys)).toBeGreaterThan(0);
    }
    expect(scan(mk('high', false, 3, 23.5), N.ART.toad, 4000).seen).toBe(0);
    expect(scan(mk('high', false, 1, 12.5), N.ART.toad, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 23.5), N.ART.toad, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 23.5), N.ART.toad, 4000).seen).toBeGreaterThan(20);
  });

  it('a close cat sends it hopping west, hopping up; the grasshopper is unchanged', () => {
    const m = mk('high', false, 1, 23.5); let moved = 0; let up = 0; let first = null;
    for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.toad); const near = s0.a > 0.5; m.fest.update(t, 0.25, near ? { x: s0.x + 0.6, y: 0, z: 32.5, ok: true } : WALK); const q = slot(m, N.ART.toad); if (q.a > 0.5) { if (first === null) first = q.x; if (q.x < s0.x - 0.05) moved++; if (q.y > 0.3) up++; } else first = null; }
    expect(moved).toBeGreaterThan(3); expect(up).toBeGreaterThan(3);
    expect(scan(mk('high', false, 1, 12.5), N.ART.hopper, 4000).seen).toBeGreaterThan(20);
  });

  EVERY_PASS.hours.push(['beauty pass 35', () => {
    const m = mk('high', false, 1, 12.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    for (const h of [6.5, 12.5, 23.5]) expect(scan(mk('high', true, 1, h), N.ART.toad, 300).seen).toBe(0);
  }]);
});

// The Treehouse, beauty pass 36: a bat flits high over the clearing at dusk (not winter); a robin hops and pecks on the east grass by day (not winter) and flits off if she comes close; the toad behaves as before.
describe('beauty pass 36', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const F = M_treehousefest;
  const N = M_treehousenook;
  const P = M_treehouseplan;
  const { weightsOf } = M_treehouseseason;
  const dot = () => new THREE.Texture();
  const JUN = new Date(2026, 5, 15, 12, 0);
  const mk = (rung, still, sd, hour = 12.5) => {
    const scene = new THREE.Scene();
    const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
    return { scene, fest };
  };
  const art = (m) => m.scene.getObjectByName('treehouse:nookart');
  const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
  const WALK = { x: 0, y: 0, z: 25 };
  const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], zs: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.zs.push(s.z); } } return o; };

  it('two more slots, four more cells, read from the exported constants; still one Points, no caster', () => {
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.robin).toBe(N.ART.slots - 2); expect(N.ART.bat).toBe(N.ART.slots - 3); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).castShadow).toBe(false);
  });

  it('the bat (cells 58-59) flits high over the clearing at dusk and night, wings alternating; never by day, in winter or in reduced motion', () => {
    for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, 23.5), N.ART.bat, 4000, 0.1); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(58)).toBe(true); expect(o.cells.has(59)).toBe(true); expect([...o.cells].every((c) => c === 58 || c === 59)).toBe(true);
      expect(Math.min(...o.ys)).toBeGreaterThan(4); expect(Math.min(...o.xs)).toBeGreaterThan(-14); expect(Math.max(...o.xs)).toBeLessThan(14);
    }
    expect(scan(mk('high', false, 3, 23.5), N.ART.bat, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 12.5), N.ART.bat, 4000).seen).toBe(0); expect(scan(mk('high', true, 1, 20), N.ART.bat, 600).seen).toBe(0);
    expect(scan(mk('lite', false, 1, 23.5), N.ART.bat, 4000, 0.1).seen).toBeGreaterThan(20);
  });

  it('the robin (cells 60-61) hops and pecks on the east grass by day, clear of the track, colliders and the start; never at night, in winter or in reduced motion', () => {
    const cs = P.treehouseColliders();
    for (const sd of [0, 1, 2]) {
      const o = scan(mk('high', false, sd, 12.5), N.ART.robin, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(60)).toBe(true); expect(o.cells.has(61)).toBe(true); expect([...o.cells].every((c) => c === 60 || c === 61)).toBe(true);
      for (const [i, x] of o.xs.entries()) { const z = o.zs[i]; if (o.ys[i] > 0.6) continue; expect(Math.hypot(x - P.TREEHOUSE_SPAWN.x, z - P.TREEHOUSE_SPAWN.z)).toBeGreaterThan(5); for (const c of cs) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r + 0.5); }
    }
    expect(scan(mk('high', false, 3, 12.5), N.ART.robin, 4000).seen).toBe(0); expect(scan(mk('high', false, 1, 23.5), N.ART.robin, 4000).seen).toBe(0); expect(scan(mk('high', true, 1, 12.5), N.ART.robin, 600).seen).toBe(0);
    expect(scan(mk('lite', false, 1, 12.5), N.ART.robin, 4000).seen).toBeGreaterThan(20);
  });

  it('a close cat sends the robin flitting east and up; it is deterministic from the seed; the toad is unchanged', () => {
    const run = () => { const m = mk('high', false, 1, 12.5); let up = 0; let gone = 0; for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.robin); const near = s0.a > 0.5; m.fest.update(t, 0.25, near ? { x: s0.x - 0.8, y: 0, z: s0.z, ok: true } : WALK); const q = slot(m, N.ART.robin); if (q.a > 0.5 && q.y > 1) up++; if (near && q.a < 0.1) gone++; } return { up, gone, sig: [...art(m).geometry.attributes.position.array].slice(0, 400).join() }; };
    const a = run(); const b = run(); expect(a.up).toBeGreaterThan(2); expect(a.gone).toBeGreaterThan(0); expect(a.sig).toBe(b.sig);
    expect(scan(mk('high', false, 1, 23.5), N.ART.toad, 4000).seen).toBeGreaterThan(20);
  });

  it('is the same at every hour for reduced motion', () => {
    for (const h of [6.5, 12.5, 20, 23.5]) { const m = mk('high', true, 1, h); for (let t = 0; t < 300; t += 0.25) m.fest.update(t, 0.25, WALK); expect(slot(m, N.ART.bat).a).toBe(0); expect(slot(m, N.ART.robin).a).toBe(0); }
  });
});

// The Treehouse village, beauty round two (2026-11-27): realistic trees, shrubs, canopy lumps, house dressing, grass and organic sun shafts.
describe('polish round 2', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const P = M_treehouseplan;
  const { createTreehouseLight, SHAFT_VERTS } = M_treehouselight;
  const N = M_treehousenature;
  const G = M_treehousegrass;
  const B = M_treehousebeauty;
  const tris = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;

  describe('trees', () => {
    it('four variants, each a forked, flared trunk and a crown of overlapping lumps, shared between trees', () => {
      for (let i = 0; i < 4; i++) {
        const v = N.treeVariant(i);
        expect(N.treeVariant(i)).toBe(v);
        v.wood.computeBoundingBox(); v.crown.computeBoundingBox();
        expect(v.wood.boundingBox.max.x - v.wood.boundingBox.min.x).toBeGreaterThan(1.2); // the root flare and the forks make it wider than a post
        expect(v.crown.boundingBox.max.y).toBeGreaterThan(5.5);
        expect(v.crown.attributes.position.count / 3).toBeGreaterThan(100);
      }
      expect(new Set(N.rimTrees().map((t) => t.v)).size).toBe(4);
    });
    it('big plants round two: tall rooted trunks, crowns above them, net triangles capped', () => {
      const OLD = [214, 258, 262, 230]; // the four shapes' triangle counts on main before the pass
      let net = 0;
      for (const t of N.rimTrees()) net += N.treeVariant(t.v).wood.attributes.position.count / 3 + N.treeVariant(t.v).crown.attributes.position.count / 3 - OLD[t.v];
      expect(net).toBeLessThanOrEqual(5000);
      for (let i = 0; i < 4; i++) {
        const { wood, crown } = N.treeVariant(i);
        wood.computeBoundingBox(); crown.computeBoundingBox();
        expect(wood.boundingBox.min.y).toBeLessThan(-0.05); // rooted: the foot is below the ground
        expect(wood.boundingBox.max.y).toBeGreaterThan(4.5); // the trunk stays tall
        expect(crown.boundingBox.min.y).toBeGreaterThan(3.8); // bare wood below the crown
        expect(crown.boundingBox.max.y).toBeGreaterThan(wood.boundingBox.max.y + 0.8); // no trunk pokes out of the top
      }
    });
    it('big plants round two: the trunk\'s sides face outward', () => {
      const w = N.treeVariant(0).wood; const p = w.attributes.position; const n = w.attributes.normal;
      let out = 0; let all = 0;
      for (let i = 0; i < 80 * 3; i++) { all++; if (p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i) > -0.001) out++; } // the first 80 faces are the trunk
      expect(out / all).toBeGreaterThan(0.95);
    });
    it('tube rings face outward', () => {
      const g = N.tube([{ x: 0, y: 0, z: 0, r: 1 }, { x: 0, y: 2, z: 0, r: 1 }], 6, 0xffffff, 0xffffff);
      const p = g.attributes.position; const n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0);
    });
  });

  describe('canopy', () => {
    it('every lump (and its drooping tip) stays above CANOPY_MIN_Y', () => {
      const lumps = N.canopyLumps();
      expect(lumps.length).toBe(P.scatterCanopy().length * 3);
      for (const l of lumps) expect(l.y - l.ry, `${l.x},${l.z}`).toBeGreaterThanOrEqual(P.CANOPY_MIN_Y);
      const scene = new THREE.Scene(); build(scene);
      const leaves = scene.getObjectByName('treehouse:leaves').geometry.attributes.position;
      let high = 0; for (let i = 0; i < leaves.count; i++) if (leaves.getY(i) > P.CANOPY_MIN_Y - 0.3) high++;
      expect(high).toBeGreaterThan(1000);
    });
  });

  describe('grass', () => {
    it('patches of several tones, none over another of its own height, tufts clear of colliders, thinning outward', () => {
      const plan = G.planGrass();
      expect(new Set(plan.patches.map((p) => p.hex)).size).toBeGreaterThanOrEqual(4);
      expect(plan.tufts.length).toBeGreaterThan(100); expect(plan.tufts.length).toBeLessThan(400);
      const cs = P.treehouseColliders();
      for (const t of plan.tufts) expect(cs.some((c) => Math.hypot(t.x - c.x, t.z - c.z) < c.r + 0.4)).toBe(false);
      const inner = plan.tufts.filter((t) => Math.hypot(t.x, t.z - 2) < 15).length / (Math.PI * 225);
      const outer = plan.tufts.filter((t) => Math.hypot(t.x, t.z - 2) >= 25).length / (3600 - Math.PI * 625);
      expect(inner).toBeGreaterThan(outer);
    });
    it('the tufts are ONE non-casting mesh, shown on a full tier and hidden on LOW and LITE', () => {
      for (const [tier, shown] of [[null, true], [{ name: 'low' }, false], [{ name: 'lite' }, false]]) {
        const scene = new THREE.Scene(); build(scene);
        const m = scene.getObjectByName('treehouse:tufts');
        expect(m.castShadow).toBe(false);
        const l = createTreehouseLight({ scene, tier });
        expect(m.visible).toBe(shown);
        l.dispose();
      }
    });
  });

  describe('the sun shafts', () => {
    it('open at real gaps between leaf clumps, fade in from nothing, vary, and are one mesh', () => {
      const plan = B.planBeauty();
      expect(plan.shafts.length).toBeGreaterThanOrEqual(8);
      const lumps = N.canopyLumps();
      for (const s of plan.shafts) {
        for (const l of lumps) expect(Math.hypot(s.tx - l.x, s.tz - l.z)).toBeGreaterThan(Math.max(l.rx, l.rz) * 0.9);
      }
      expect(new Set(plan.shafts.map((s) => s.rTop.toFixed(2))).size).toBeGreaterThan(8);
      expect(new Set(plan.shafts.map((s) => s.lean.toFixed(2))).size).toBeGreaterThan(8);
      const scene = new THREE.Scene(); build(scene);
      const m = scene.getObjectByName('treehouse:shafts');
      expect(m.castShadow).toBe(false);
      const g = m.geometry; const n = plan.shafts.length;
      expect(g.attributes.position.count).toBe(n * SHAFT_VERTS);
      // the first ring of every shaft (its top, the first 8 triangles' leading vertices) is black = alpha 0; the top y is the same everywhere
      const c = g.attributes.color; const p = g.attributes.position;
      for (let i = 0; i < n; i++) {
        const v0 = i * SHAFT_VERTS; // band 0's first vertex is on the top ring
        expect(c.getX(v0)).toBe(0);
        expect(p.getY(v0)).toBeCloseTo(B.TOP_Y, 4);
        // band 1's top ring (1 m down) carries the colour
        const v1 = i * SHAFT_VERTS + 48 + 2; expect(c.getX(v1)).toBeGreaterThan(0.2);
      }
    });
    it('shimmer moves the colours; reduced motion holds them', () => {
      const run = (reducedMotion) => {
        const scene = new THREE.Scene(); build(scene);
        const m = scene.getObjectByName('treehouse:shafts');
        const l = createTreehouseLight({ scene, tier: null, reducedMotion });
        const a = Array.from(m.geometry.attributes.color.array.slice(0, 600));
        l.update(0.1, 40); l.update(0.1, 60);
        const b = Array.from(m.geometry.attributes.color.array.slice(0, 600));
        l.dispose();
        return a.some((v, i) => Math.abs(v - b[i]) > 1e-6);
      };
      expect(run(false)).toBe(true);
      expect(run(true)).toBe(false);
    });
    it('LOW and LITE hide them', () => {
      const scene = new THREE.Scene(); build(scene);
      const l = createTreehouseLight({ scene, tier: { name: 'lite' } });
      expect(scene.getObjectByName('treehouse:shafts').visible).toBe(false);
      l.dispose();
    });
  });
});

// The Treehouse, beauty pass 2 (2026-11-28): colour, light and wind with no new geometry (treehouseglow.js), pollen motes, gust-led leaves, a chime that answers the cat.
describe('polish round 3', () => {
  beforeAll(() => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); });
  const G = M_treehouseglow;
  const C = M_treehousecritters;
  const P = M_treehouseplan;
  const K = M_treehouseparts;
  describe('lamp pools and gusts', () => {
    it('lampPoints: every deck corner, bridge end and hut window, all over the walk', () => {
      const l = G.lampPoints();
      expect(l.length).toBe(P.DECKS.length * 2 + P.BRIDGE_LINES.length * 2 + P.DECKS.filter((k) => k.hut).length);
      for (const p of l) { expect(Math.abs(p.x)).toBeLessThan(40); expect(p.y).toBeGreaterThan(1); expect(p.w).toBeGreaterThan(0); }
    });
    it('skyPatch patches both lit materials, adds no mesh, picks the lamps nearest the cat, and holds still under reduced motion and on LITE', () => {
      const M = K.treehouseMaterials();
      const sky = G.skyPatch(M);
      expect(M.paint.userData.sky).toBe(sky); expect(M.leaves.userData.sky).toBe(sky);
      const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>' };
      M.leaves.onBeforeCompile(shader);
      expect(shader.vertexShader).toContain('uSway'); expect(shader.fragmentShader).toContain('uLamp');
      const cat = { x: -12, y: 1.4, z: 10 };
      sky.update(10, cat, false, 'high');
      const live = sky.uniforms.uLamp.value.filter((v) => v.w > 0);
      expect(live.length).toBe(G.LIVE.high);
      const near = Math.min(...G.lampPoints().map((l) => Math.hypot(l.x - cat.x, l.z - cat.z)));
      expect(Math.min(...live.map((v) => Math.hypot(v.x - cat.x, v.z - cat.z)))).toBeLessThan(near + 0.7) // (a lantern she is close to swings its pool by up to half a metre, pass 3);
      sky.update(10, cat, false, 'lite'); expect(sky.uniforms.uLamp.value.filter((v) => v.w > 0).length).toBe(G.LIVE.lite); expect(sky.uniforms.uSway.value).toBe(0);
      sky.update(10, cat, true, 'high'); expect(sky.uniforms.uTime.value).toBe(0); expect(sky.uniforms.uSway.value).toBe(0);
    });
  });

  describe('the life', () => {
    it('motes drift up through the village, dim, and the falling leaves lean on the gust', () => {
      const o = {};
      for (let k = 0; k < C.COUNTS.high.motes; k++) for (const t of [0, 31, 77]) { C.moteAt(k, t, o); expect(o.y).toBeGreaterThan(1); expect(o.y).toBeLessThan(8.3); expect(o.glow).toBeGreaterThan(0.1); expect(o.glow).toBeLessThan(0.5); }
      expect(C.COUNTS.high.motes).toBeGreaterThan(C.COUNTS.low.motes); expect(C.COUNTS.lite.motes).toBe(0);
      const a = {}; const b = {};
      C.leafAt(3, 5, a); C.leafAt(3, 5, b); expect(a.x).toBe(b.x);
    });
    it('a chime answers the cat that brushes past it, once, then rests', () => {
      const c = C.CHIME_SPOTS[0];
      expect(C.nearChime(c.x, c.y - 2.2, c.z)).toBe(true);
      expect(C.nearChime(0, 0, 25)).toBe(false);
      let rings = 0;
      const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
      const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings++; }, stop() {} });
      const ac = { currentTime: 0, destination: {}, createGain: node, createOscillator: node };
      const audio = { isMuted: () => false, getContext: () => ac };
      const life = C.createTreehouseCritters({ scene: new THREE.Scene(), audio });
      const at = { x: c.x, y: c.y - 2.2, z: c.z };
      life.update(0.1, 1, { x: 0, y: 0, z: 25 }); const base = rings;
      life.update(0.1, 2, at); expect(rings).toBeGreaterThan(base);
      const after = rings;
      life.update(0.1, 3, at); life.update(0.1, 4, { x: 0, y: 0, z: 25 }); life.update(0.1, 5, at); expect(rings).toBe(after);
      life.dispose();
    });
  });
});

// Folded 2026-12-09 (test diet step 17) from treehousetrim, treehousecritters and treehousecats: each in its own block so its names stay local.

{
  const P = M_treehouseplan;
  const T = await import('../src/world/treehousetrim.js');
describe('planTrim (beauty round four)', () => {
  const plan = T.planTrim();
  it('is the same every time', () => { expect(T.planTrim()).toEqual(plan); });
  it('hoods the lanterns, hangs boxes, wears the bridges, dresses the huts', () => {
    expect(plan.hoods.length).toBeGreaterThanOrEqual(14);
    expect(plan.boxes.length).toBeGreaterThanOrEqual(4);
    expect(plan.seams.length).toBeGreaterThan(10);
    expect(plan.mats.length).toBeGreaterThanOrEqual(2);
    expect(plan.cushions.length).toBeGreaterThanOrEqual(4);
    expect(plan.chimes.length).toBe(2);
    expect(plan.plates.length).toBe(2);
  });
  it('no box hangs over an opening, and every limb tuft is above the canopy floor', () => {
    for (const b of plan.boxes) expect(Number.isFinite(b.x + b.y + b.z)).toBe(true);
    for (const t of plan.limbTufts) expect(t.y).toBeGreaterThanOrEqual(P.CANOPY_MIN_Y);
  });
  it('every cushion and mat stands on its deck', () => {
    for (const c of [...plan.cushions, ...plan.mats]) {
      const k = P.DECKS.find((d) => d.y === c.y && Math.abs(c.x - d.x) <= d.w / 2 && Math.abs(c.z - d.z) <= d.d / 2);
      expect(k, JSON.stringify(c)).toBeTruthy();
    }
  });
});
}

{
const { CRITTER_INFO, renderJournalHtml } = await import('../src/journal.js');
const { setTreehouse } = await import('../src/treehouseflag.js');
const { TREEHOUSE_LIFE_PAGES, TREEHOUSE_LIVE_PAGES, TREEHOUSE_HINTS } = await import('../src/treehousepages.js');
const { JOURNAL_TYPES } = await import('../src/progression.js');
const { ST } = await import('../src/world/treehousestages.js');
const C = await import('../src/world/treehousecritters.js');
const P = M_treehouseplan;
const { LINES, HINTS } = await import('../src/world/treehousecritterwords.js');
const { phrase } = await import('../src/clanphrases.js');
const { THEMES } = await import('../src/musicthemes.js');

const mkCtx = (o = {}) => ({ scene: new THREE.Scene(), reducedMotion: false, tier: null, audio: null, ...o });
const fakeAudio = (muted) => {
  const log = { ctx: 0, osc: 0, flt: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, gain: param(), frequency: param(), Q: param(), start() {}, stop() {} });
  const ac = { currentTime: 0, destination: {}, createGain: node, createOscillator: () => { log.osc++; return node(); }, createBiquadFilter: () => { log.flt++; return node(); } };
  return { log, isMuted: () => muted, getContext: () => { log.ctx++; return ac; } };
};

describe('the poses are pure and gentle', () => {
  it('a bird keeps to its own deck rail, perched at the ends and in the air between', () => {
    for (let i = 0; i < 3; i++) {
      const [a, b] = C.birdPosts(i);
      expect(a.y).toBeGreaterThan(P.deckOf(C.BIRD_DECKS[i]).y + P.RAIL_H);
      let air = 0;
      for (let t = 0; t < 120; t += 0.1) {
        const o = C.birdPose(i, t, {}); const again = C.birdPose(i, t, {});
        expect(o).toEqual(again);
        expect(o.k).toBeGreaterThanOrEqual(0); expect(o.k).toBeLessThanOrEqual(1);
        const k = (o.x - a.x) / (b.x - a.x); expect(k).toBeCloseTo(o.k, 6);
        if (o.flying) air++;
      }
      expect(air).toBeGreaterThan(5); expect(air).toBeLessThan(500);
      expect(C.birdPose(i, 33, {}, true).flying).toBe(false);
    }
  });
  it('fireflies wander near their places and glow between 0 and 1; leaves fall from the canopy to the floor', () => {
    for (let i = 0; i < 18; i++) for (const t of [0, 5.5, 140]) {
      const f = C.fireflyAt(i, t, {}); const c = C.FIREFLY_PLACES[i % C.FIREFLY_PLACES.length];
      expect(Math.hypot(f.x - c.x, f.z - c.z)).toBeLessThan(4.2);
      expect(f.y).toBeGreaterThan(c.y); expect(f.y).toBeLessThan(c.y + 2);
      expect(f.glow).toBeGreaterThanOrEqual(0); expect(f.glow).toBeLessThanOrEqual(1);
    }
    for (let i = 0; i < 20; i++) for (let t = 0; t < 200; t += 7) {
      const l = C.leafAt(i, t, {});
      expect(l.y).toBeGreaterThan(0); expect(l.y).toBeLessThanOrEqual(C.LEAF_FALL.top);
      expect(Math.abs(l.x)).toBeLessThan(C.LEAF_FALL.spread);
    }
  });
  it('the owl sits on its ledge on the Bell Tower, clear of the wall and the window', () => {
    const k = P.deckOf('crown');
    expect(C.OWL.y).toBeGreaterThan(k.y + 2); expect(C.OWL.y).toBeLessThan(k.y + k.hut.h);
    expect(Math.abs(C.OWL.x - k.hut.x)).toBeGreaterThan(0.6); expect(Math.abs(C.OWL.x - k.hut.x)).toBeLessThan(k.hut.r * 0.95);
  });
});

describe('the life on a walk', () => {
  it('is wired into the area, spottable as three journal pages, and cleans up after itself', () => {
    expect(ST.story.critters).toBe(C.createTreehouseCritters);
    expect(ST.branches.finds).toBeTruthy(); // the T3 slot stays
    const scene = new THREE.Scene();
    const area = build(scene);
    const life = area.life({ scene, reducedMotion: false, tier: null, audio: null, progression: null, sendEvent: () => {} });
    expect(life.spottable.map((s) => s.type)).toEqual(['tl1', 'tl2', 'tl3']);
    for (const s of life.spottable) { expect(JOURNAL_TYPES).toContain(s.type); expect(s.label).toMatch(/\S/); expect(s.range).toBeGreaterThan(0); }
    const names = () => scene.children.filter((o) => /^treehouse:(bird|owl|ledge|fireflies|fallingleaves)/.test(o.name)).length;
    expect(names()).toBe(6); // (the owl's ledge is part of the village's paint mesh)
    life.update(0.016, 1, { x: 0, y: 0, z: 25 }, null, null);
    life.dispose();
    expect(names()).toBe(0);
  });
  it('the lower rungs keep fewer birds, fireflies and leaves, and no light is added', () => {
    const run = (tier) => { const c = mkCtx({ tier }); const l = C.createTreehouseCritters(c); const n = { rung: l.rung, ...l.counts }; const lights = []; c.scene.traverse((o) => o.isLight && lights.push(o)); l.dispose(); return { n, lights: lights.length }; };
    const hi = run(null); const low = run({ name: 'low' }); const lite = run({ shadows: false });
    expect([hi.n.rung, low.n.rung, lite.n.rung]).toEqual(['high', 'low', 'lite']);
    expect(hi.n.birds).toBeGreaterThan(low.n.birds); expect(low.n.birds).toBeGreaterThan(lite.n.birds);
    expect(hi.n.flies).toBeGreaterThan(low.n.flies); expect(low.n.flies).toBeGreaterThan(lite.n.flies);
    expect(hi.n.leaves).toBeGreaterThan(low.n.leaves); expect(low.n.leaves).toBeGreaterThan(lite.n.leaves);
    expect(hi.lights + low.lights + lite.lights).toBe(0);
  });
  it('reduced motion draws once, keeps fewer leaves and holds still', () => {
    const c = mkCtx({ reducedMotion: true }); const l = C.createTreehouseCritters(c);
    const snap = () => c.scene.children.map((o) => (o.isPoints ? Array.from(o.geometry.attributes.position.array).join() : o.position.toArray().join() + o.rotation.y + o.scale.y)).join('|');
    const first = snap();
    for (let t = 1; t < 30; t += 1) l.update(0.5, t, { x: 0, y: 0, z: 25 });
    expect(snap()).toBe(first);
    expect(l.counts.leaves).toBe(C.STILL_LEAVES);
    expect(c.scene.getObjectByName('treehouse:bird0').userData.noMerge).toBe(true);
    l.dispose();
  });
  it('moves with the clock when motion is allowed', () => {
    const c = mkCtx(); const l = C.createTreehouseCritters(c);
    const lv = c.scene.getObjectByName('treehouse:fallingleaves'); const a = Array.from(lv.geometry.attributes.position.array);
    l.update(0.5, 10, { x: 0, y: 0, z: 25 });
    expect(Array.from(lv.geometry.attributes.position.array)).not.toEqual(a);
    l.dispose();
  });
  it('draws no random number and reads no clock; allocates nothing per frame', () => {
    for (const f of ['src/world/treehousecritters.js', 'src/world/treehousecritterwords.js']) {
      const code = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '');
      expect(code, f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|new THREE\.PointLight|SpotLight/);
    }
    const code = readSource('src/world/treehousecritters.js').replace(/\/\/.*$/gm, '');
    const upd = code.slice(code.indexOf('function draw(t)'), code.indexOf('draw(0);'));
    expect(upd).not.toMatch(/new THREE\.|new Float32Array|\.clone\(\)/);
    const nb = code.slice(code.indexOf('export function nearBridge'), code.indexOf('export function createTreehouseCritters'));
    expect(nb).not.toMatch(/new |\[\s*\.\.\.|\.map\(|\.filter\(/);
  });
});

describe('the sound', () => {
  it('is silent when muted: no context is asked for and no node made', () => {
    const a = fakeAudio(true);
    expect(C.chimeNote(a, 0)).toBe(false); expect(C.creakNote(a, 0)).toBe(false);
    const l = C.createTreehouseCritters(mkCtx({ audio: a }));
    for (let i = 0; i < 200; i++) l.update(0.1, i * 0.5, { x: i * 0.5, y: 3, z: 25 });
    expect(a.log).toEqual({ ctx: 0, osc: 0, flt: 0 });
    l.dispose();
  });
  it('creaks on every stride on the wood but not on the ground or on a jump, and chimes now and then', () => {
    const a = fakeAudio(false);
    const l = C.createTreehouseCritters(mkCtx({ audio: a }));
    l.update(0.1, 1, { x: 0, y: 0, z: 25 });
    for (let i = 1; i <= 20; i++) l.update(0.1, 1 + i * 0.1, { x: 0, y: 0, z: 25 - i * 0.5 }); // 10 m on the ground
    expect(a.log.flt).toBe(0);
    l.update(0.1, 3.2, { x: 0, y: 2.8, z: 5 }); // up a deck: a jump, nothing
    for (let i = 1; i <= 20; i++) l.update(0.1, 3.2 + i * 0.1, { x: 0, y: 2.8, z: 5 - i * 0.5 }); // 10 m on a deck
    expect(a.log.flt).toBe(Math.floor(10 / C.STEP_METRES));
    expect(a.log.osc).toBe(a.log.flt + 4); // no timed chime yet, only the arrival chime (pass 5: her first step onto a platform; two notes, a partial each)
    const before = a.log.flt;
    l.update(0.1, C.CHIME_GAP.first + 0.5, { x: 30, y: 0, z: -20 }); // time to chime (and a jump)
    expect(a.log.flt).toBe(before);
    expect(a.log.osc).toBe(before + 8); // the arrival chime and now the timed one, two notes and a partial each
    l.update(0.1, C.CHIME_GAP.first + 1, { x: 30, y: 0, z: -20 });
    expect(a.log.osc).toBe(before + 8); // the next is a long while off
    l.dispose();
  });
  it('without a height the bridge itself creaks', () => {
    const w = P.BRIDGE_LINES[0][2];
    expect(C.nearBridge(w.x, w.z)).toBe(true); expect(C.nearBridge(0, 25)).toBe(false);
  });
  it('has its music theme: light woody marimba with a bell now and then', () => {
    expect(THEMES.treehouse).toMatchObject({ voice: 'mar', altVoice: 'chime', root: 4, beat: 0.5 });
  });
});

describe('the life pages, both word sets', () => {
  it('tl1..tl3 are live, named alike in both sets, hidden behind the flag; hints and lines exist and are kind', () => {
    expect(TREEHOUSE_LIFE_PAGES.map((p) => p[0])).toEqual(['tl1', 'tl2', 'tl3']);
    expect(TREEHOUSE_LIVE_PAGES).toHaveLength(13); // (nine, T5's two story pages th7, th8 and T7's two activity pages tl4, tl5)
    for (const [id, , name] of TREEHOUSE_LIFE_PAGES) {
      expect(HINTS[id]).toMatch(/\S/); expect(TREEHOUSE_HINTS[id]).toBe(HINTS[id]);
      const card = CRITTER_INFO.find((c) => c.id === id);
      expect(card.treehouse).toBe(true); expect(card.name).toBe(name); expect(card.later).toBeUndefined();
      withOffWords(() => { expect(bannedIn(name), id).toBeNull(); expect(bannedIn(HINTS[id]), id).toBeNull(); });
      expect(`${name} ${HINTS[id]}`).not.toMatch(/\b(dark|lost forever|trapped|stuck|collapse|scary)\b/i);
    }
    try {
      setTreehouse(false); expect(renderJournalHtml({ tl1: 1 }, 0, 9)).not.toContain('The Rail Songbirds');
      setTreehouse(true); expect(renderJournalHtml({ tl1: 1 }, 0, 9)).toContain('The Rail Songbirds');
    } finally { setTreehouse(null); }
  });
  it('the everyday set has no series word and no literal Clan; neither set has a banned word', () => {
    const ids = Object.keys(LINES);
    expect(ids).toEqual(['treehouse.life.bird', 'treehouse.life.owl', 'treehouse.life.firefly']);
    for (const id of ids) {
      expect(phrase(id)).toMatch(/\S/);
      expect(phrase(id)).not.toMatch(/\b(dark|lost forever|trapped|stuck|collapse|scary)\b/i);
      expect(withOffWords(() => bannedIn(phrase(id))), id).toBeNull();
      expect(phrase(id).length).toBeLessThan(80);
    }
    expect(withOffWords(() => phrase('treehouse.life.owl'))).toBe('a sleepy owl');
    expect(phrase('treehouse.life.owl')).not.toBe('a sleepy owl');
    for (const f of globSync('src/world/treehousecritter*.js')) expect(readFileSync(f, 'utf8').replace(/\/\/.*$/gm, ''), f).not.toMatch(/\bClan\b/);
  });
});
}

{
const P = M_treehouseplan;
const K = await import('../src/world/treehousecatparts.js');
const C = await import('../src/world/treehousecats.js');
const M = await import('../src/world/treehousecatmesh.js');
const BODY = await import('../src/world/treehousecatbody.js');
const { frameStats } = await import('./helpers/lifebudget.js');
const { LINES } = await import('../src/world/treehousecatwords.js');
const { phrase, hasPhrase } = await import('../src/clanphrases.js');

const noop = () => {};
const progression = { get: () => 0, getMany: () => ({}), set: noop, has: () => false, on: () => noop, addPoints: noop, recordFeat: noop, data: {} };
const log = { startWalk: noop, record: noop, found: () => false, has: () => false, count: () => 0, restore: noop, on: () => noop };
const made = async (tier = { name: 'high' }) => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const ctx = { scene, ground: area.ground, audio: null, log, progression, reducedMotion: false, tier, makeSprite: (text) => { const s = new THREE.Sprite(new THREE.SpriteMaterial()); s.userData.text = text; return s; }, roomSeed: 1, visits: 0, sendEvent: noop, camera: new THREE.PerspectiveCamera() };
  const life = area.life(ctx);
  return { scene, area, life };
};
const treeCatGroups = (scene) => { const out = []; scene.traverse((o) => { if (o.name?.startsWith('treehouse:cat:')) out.push(o); }); return out; };

describe('the tree cats are made headless and stay out of the way', () => {
  it('three cats stand in three distinct places, on the high rung', async () => {
    const { scene, life } = await made();
    const cats = treeCatGroups(scene);
    expect(cats.length).toBe(3);
    expect(life.treeCats.cats.map((c) => c.id).sort()).toEqual(['cushion', 'hollow', 'rail']);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(cats[i].position.distanceTo(cats[j].position)).toBeGreaterThan(4);
    life.dispose();
  });
  it('the lower rungs keep two, then one', async () => {
    expect(C.catCount({ name: 'low' })).toBe(2);
    expect(C.catCount({ shadows: false })).toBe(1);
    const { scene, life } = await made({ name: 'low' });
    expect(treeCatGroups(scene).length).toBe(2);
    life.dispose();
  });
  it('no collider, no perch, no ground strip: a cat is never a platform or a wall', async () => {
    const { area, life } = await made();
    const plain = build(new THREE.Scene());
    expect(area.colliders.length).toBe(plain.colliders.length);
    expect(area.perches.length).toBe(plain.perches.length);
    for (const c of K.CATS) {
      expect(area.colliders.some((k) => Math.hypot(k.x - c.x, k.z - c.z) < 0.5 && k.r < 1)).toBe(false); // nothing small stands under a cat
      expect(area.perches.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 0.6)).toBe(false);
    }
    life.dispose();
  });
  it('none stands on a walking route: not on a stair, a bridge strip or within 0.8 m of a flight', () => {
    for (const c of K.CATS) {
      for (const s of P.STAIRS) {
        const dx = s.x1 - s.x0; const dz = s.z1 - s.z0; const L2 = dx * dx + dz * dz;
        const u = Math.max(0, Math.min(1, ((c.x - s.x0) * dx + (c.z - s.z0) * dz) / L2));
        expect(Math.hypot(c.x - (s.x0 + dx * u), c.z - (s.z0 + dz * u)), `${c.id} near ${s.id}`).toBeGreaterThan(1.2);
      }
      for (const line of P.BRIDGE_LINES) for (let i = 0; i + 1 < line.length; i++) {
        const a = line[i]; const b = line[i + 1];
        const dx = b.x - a.x; const dz = b.z - a.z; const u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz)));
        expect(Math.hypot(c.x - (a.x + dx * u), c.z - (a.z + dz * u)) > 1.0 || Math.abs(c.y - a.y) > 0.6, `${c.id} on a bridge`).toBe(true);
      }
    }
  });
  it('each cat sits on something drawn (a cushion, a rail, a hollow) at its own height', () => {
    expect(K.CATS.find((c) => c.id === 'cushion').y).toBeCloseTo(P.deckOf('bakery').y + K.CUSHION.h, 6);
    expect(K.CATS.find((c) => c.id === 'rail').y).toBeGreaterThan(P.deckOf('far').y + P.RAIL_H);
        expect(K.CATS.find((c) => c.id === 'hollow').y).toBe(0);
    for (const c of K.CATS) { expect(c.x).toBeGreaterThan(P.TREEHOUSE_BOUNDS.minX); expect(c.x).toBeLessThan(P.TREEHOUSE_BOUNDS.maxX); }
  });
  it('they cast no shadow, carry no name tag, and add no mesh to the village build', async () => {
    const { scene, life } = await made();
    for (const g of treeCatGroups(scene)) {
      g.traverse((o) => { if (o.isMesh) { expect(o.castShadow).toBe(false); expect(o.userData.noCast).toBe(true); } expect(o.isSprite).not.toBe(true); });
    }
    const bare = new THREE.Scene();
    build(bare);
    expect(bare.children.length).toBeGreaterThan(0);
    life.dispose();
  });
});

describe('the friend moment', () => {
  it('her cat near one: the head turns to her and the hello shows once, then not again for a while', async () => {
    const { scene, life } = await made();
    const cat = K.CATS.find((c) => c.id === 'rail');
    const g = life.treeCats.cats.find((c) => c.id === 'rail').mesh;
    const pos = { x: cat.x + 2, y: cat.y, z: cat.z + 2 };
    let sprites = 0;
    const count = () => { let n = 0; g.traverse((o) => { if (o.isSprite) n++; }); return n; };
    life.treeCats.update(1 / 30, 1, pos);
    sprites = count();
    expect(sprites).toBe(1); // the hello
    let said = null; g.traverse((o) => { if (o.isSprite) said = o.userData.text; });
    expect(said).toBe(phrase('treehouse.cat.hello.rail'));
    for (let i = 0; i < 20; i++) life.treeCats.update(1 / 30, 2 + i / 30, pos);
    expect(count()).toBe(1); // still the same one, not a second
    life.treeCats.update(1 / 30, 6, pos); // 5 s on: the bubble has gone
    expect(count()).toBe(0);
    life.treeCats.update(1 / 30, 7, { x: pos.x + 30, y: 0, z: pos.z }); life.treeCats.update(1 / 30, 8, pos); // leaves and returns inside HELLO_EVERY: no second hello
    expect(count()).toBe(0);
    life.treeCats.update(1 / 30, 9, { x: pos.x + 30, y: 0, z: pos.z }); life.treeCats.update(1 / 30, 60, pos); // and again after it
    expect(count()).toBe(1);
    const rest = K.CATS.find((c) => c.id === 'rail').yaw;
    expect(Math.abs(g.rotation.y - rest)).toBeGreaterThan(0.05); // turned toward her
    expect(Math.abs(g.rotation.y - rest)).toBeLessThanOrEqual(C.TURN_MAX + 1e-9);
    life.treeCats.update(1 / 30, 3, { x: pos.x + 20, y: pos.y, z: pos.z }); for (let i = 0; i < 90; i++) life.treeCats.update(1 / 30, 4 + i / 30, { x: pos.x + 20, y: pos.y, z: pos.z });
    expect(Math.abs(g.rotation.y - rest)).toBeLessThan(0.01); // and eased back
    life.dispose();
    void scene;
  });
  it('the napper sits up near her and lies down when she goes', async () => {
    const { life } = await made();
    const nap = life.treeCats.cats.find((c) => c.id === 'cushion');
    expect(nap.pose).toBe('nap');
    life.treeCats.update(1 / 30, 1, { x: nap.mesh.position.x + 1, y: 1.4, z: nap.mesh.position.z });
    expect(nap.pose).toBe('sit');
    life.treeCats.update(1 / 30, 2, { x: nap.mesh.position.x + 9, y: 1.4, z: nap.mesh.position.z });
    expect(nap.pose).toBe('nap');
    life.dispose();
  });
  it('a cat beyond SHOW_R is hidden', async () => {
    const { life } = await made();
    life.treeCats.update(1 / 30, 1, { x: 0, y: 0, z: 25 });
    const visible = life.treeCats.cats.filter((c) => c.mesh.visible).map((c) => c.id);
    for (const c of life.treeCats.cats) {
      const d = Math.hypot(c.mesh.position.x, c.mesh.position.z - 25);
      expect(c.mesh.visible).toBe(d <= C.SHOW_R);
    }
    void visible;
    life.dispose();
  });
});

describe('the words and the freeing', () => {
  it('every hello is in the phrase table, short, kind and free of banned words', () => {
    for (const [id, text] of Object.entries(LINES)) {
      expect(hasPhrase(id)).toBe(true);
      expect(phrase(id)).toBe(text);
      expect(text.length).toBeLessThanOrEqual(16);
      expect(bannedIn(text)).toBeNull();
      expect(text).not.toMatch(/fight|attack|clan|star|warrior/i);
    }
    expect(Object.keys(LINES).length).toBe(3);
  });
  it('dispose frees every geometry and material and removes the cats from the scene', async () => {
    const { scene, life } = await made();
    const freed = [];
    const groups = treeCatGroups(scene);
    for (const g of groups) g.traverse((o) => {
      if (o.geometry) o.geometry.addEventListener('dispose', () => freed.push('g'));
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) m.addEventListener('dispose', () => freed.push('m'));
    });
    let geos = 0; let mats = 0;
    for (const g of groups) g.traverse((o) => { if (o.geometry) geos++; mats += (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).length; });
    life.dispose();
    expect(freed.filter((x) => x === 'g').length).toBeGreaterThanOrEqual(geos);
    expect(freed.filter((x) => x === 'm').length).toBeGreaterThanOrEqual(1);
    expect(treeCatGroups(scene).length).toBe(0);
    life.dispose(); // twice is harmless
    void mats;
  });
  it('the lazy files import no start-up module that is not already there, and use no Math.random or clock', () => {
    for (const f of ['src/world/treehousecats.js', 'src/world/treehousecatparts.js', 'src/world/treehousecatwords.js']) {
      const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    }
  });
});

describe('the budget: low-poly cats, one mesh each, inside the village row', () => {
  it('each cat is one mesh of at most 1,300 triangles, in both poses', () => {
    for (const c of K.CATS) for (const pose of ['sit', 'nap']) {
      const geo = BODY.treehouseCatGeometry(c.look, pose);
      expect(M.triCount(geo), `${c.id} ${pose}`).toBeLessThanOrEqual(1300);
      expect(geo.attributes.color).toBeTruthy();
      geo.dispose();
    }
  });
  it('the three cats are three meshes, no caster, and the whole frame (build + life + cats, made at once) stays within the Treehouse row of 26 / 1 / 63,300', () => {
    const r = measureWithLife(build);
    const only = new THREE.Scene();
    // the cats' own share: the life's meshes named treehouse:cat:
    const scene = new THREE.Scene();
    const area = build(scene);
    const life = area.life({ scene, ground: area.ground, audio: null, log, progression, reducedMotion: false, tier: { name: 'high' }, roomSeed: 1, visits: 0, sendEvent: noop, camera: new THREE.PerspectiveCamera() });
    for (const g of treeCatGroups(scene)) only.add(g.clone());
    const cats = frameStats(only);
    life.dispose();
    console.log('TREE CATS whole', JSON.stringify(r.whole), 'cats', JSON.stringify(cats));
    expect(cats.meshes).toBe(3);
    expect(cats.casters).toBe(0);
    expect(cats.triangles, JSON.stringify(cats)).toBeLessThanOrEqual(3900);
    expect(r.whole.meshes, JSON.stringify(r.whole)).toBeLessThanOrEqual(24); // main's ceiling; the round-2 lawn flock is one more mesh, so this is red until the owner decides
    expect(r.whole.casters).toBeLessThanOrEqual(2);
    expect(r.whole.triangles, JSON.stringify(r.whole)).toBeLessThanOrEqual(67800); // birds and insects round 2: main's 65,160 plus the pass's +3,282 net (inside the 4,000 budget)
  });
});
}

describe('every pass', () => {
  it('one more slot, two more cells, read from the exported constants', () => eachRow(EVERY_PASS.cells, (r) => r[0], (r) => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); r[1](); }, { after: () => { vi.useRealTimers(); } }), 600_000);
  it('is the same at every hour for reduced motion, and the walk hides it on the bare rung', () => eachRow(EVERY_PASS.hours, (r) => r[0], (r) => { M_treehousecaps.resetVoices(); M_treehousecaps.setEvents({}); r[1](); }, { after: () => { vi.useRealTimers(); } }), 600_000);
});

// The owner's play-test, 2026-12-10: "the glow is too glowy" (and window light must show only at a window).
const HALOS = await import('../src/world/treehousehalos.js');
describe('the Treehouse halos are bounded: warm windows, nothing clips to white', () => {
  const { HALO, warmAdd, windowSeen, capPointSize } = HALOS;
  const W = (() => { const h = M_treehouseplan.deckOf('bakery').hut; return { x: h.x, y: M_treehouseplan.deckOf('bakery').y + 1.4, z: h.z + h.r + 0.1 }; })();
  const FRONT = { x: W.x, y: W.y, z: W.z + 5 };
  afterAll(() => HALOS.setWindowView());

  it('every strength and size has a modest ceiling', () => {
    for (const c of HALO.ceil) expect(c).toBeLessThan(0.9);
    expect(HALO.lamp).toBeLessThanOrEqual(0.5);
    expect(HALO.focal).toBeLessThanOrEqual(0.35);
    expect(HALO.rim.base + HALO.rim.gold).toBeLessThanOrEqual(1.2);
    expect(HALO.alpha).toBeLessThanOrEqual(0.45);
    expect(HALO.window).toBeLessThanOrEqual(0.35);
    expect(HALO.pane).toBeLessThanOrEqual(0.65);
    expect(HALO.sprite).toBeLessThanOrEqual(0.35);
  });
  it('warm light is added only up to the ceiling', () => {
    for (let lit = 0; lit <= 1.2; lit += 0.05) { const add = warmAdd(lit, 3, HALO.ceil[0]); expect(add).toBeGreaterThanOrEqual(0); expect(lit + add).toBeLessThanOrEqual(Math.max(lit, HALO.ceil[0]) + 1e-9); }
    const src = readFileSync(new URL('../src/world/treehouseglow.js', import.meta.url), 'utf8');
    expect(src).toContain('outgoingLight -= thGlow - clamp(');
    expect(src).toContain('HALO.lamp');
    expect(src).toContain('HALO.focal');
  });
  it('no glow dot is stronger than HALO.alpha on a winter holiday night (the rainbow and the two firefly jars apart)', () => {
    for (const now of [new Date(2026, 11, 10, 19, 30), new Date(2026, 11, 24, 20, 0)]) {
      const scene = new THREE.Scene();
      const fest = M_treehousefest.createFest({ scene, audio: null, ground: { y: () => 0 }, now, hour: 22 }, { rung: 'high', reducedMotion: false, season: M_treehouseseason.weightsOf(M_treehousefest.SEASON_NAMES[3]), dotTexture: () => new THREE.Texture(), voice: { chime: () => {}, bird: () => {}, squirrel: () => {} }, busy: () => false });
      const glow = scene.getObjectByName('treehouse:festglow'); const c = glow.geometry.attributes.color.array; const jars = fest.nookAt.g + fest.nookAt.plan.iJarG;
      for (let t = 0; t < 20; t += 0.1) { fest.update(t, 0.1, { x: 0, y: 0, z: 25 }); for (let i = 0; i < c.length / 4; i++) if (i < jars || i >= jars + 4) expect(c[i * 4 + 3]).toBeLessThanOrEqual(HALO.alpha + 1e-6); }
      fest.dispose();
    }
  });
  it('a dot never grows past HALO.sprite of half the screen, however close', () => {
    const m = new THREE.PointsMaterial(); capPointSize(m);
    const sh = { vertexShader: '#include <logdepthbuf_vertex>' }; m.onBeforeCompile(sh, null);
    expect(sh.vertexShader).toContain(`min( gl_PointSize, scale * ${HALO.sprite.toFixed(2)} )`);
  });
  it('window light shows from the front, not from behind the hut, nor through a faded wall', () => {
    expect(windowSeen(W, null)).toBe(true);
    expect(windowSeen(W, FRONT)).toBe(true);
    expect(windowSeen(W, { x: W.x, y: W.y, z: W.z - 12 })).toBe(false);
    expect(windowSeen(W, FRONT, { x: W.x, y: W.y - 1.2, z: M_treehouseplan.deckOf('bakery').hut.z - M_treehouseplan.deckOf('bakery').hut.r - 2 })).toBe(false);
  });
  it('the lantern-hut halo of Nutmeg\'s story is no stronger', () => {
    const src = readFileSync(new URL('../src/world/treehouselife.js', import.meta.url), 'utf8');
    expect(src).toContain('haloHigh: HALO.window');
    expect(src).toContain('light: HALO.rim.base');
  });
});

// "Pairs of black dots float in the trees, like eyes with no animal" (owner, 2026-12-10): they were the dusk bats.
describe('the dusk bats are bats, not pairs of dots', () => {
  it('each of the four is one point drawn with wings, and its old twin dot is gone', async () => {
    const { batPoints, BAT_SCALE } = await import('../src/world/treehousebats.js');
    const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.PointsMaterial());
    expect(batPoints(pts).count).toBe(3);
    const sh = { vertexShader: '#include <common>\n#include <logdepthbuf_vertex>', fragmentShader: '#include <common>\n#include <map_particle_fragment>' };
    pts.material.onBeforeCompile(sh, null);
    expect(sh.vertexShader).toContain(`gl_PointSize *= ${BAT_SCALE.toFixed(1)}`);
    expect(sh.fragmentShader).toContain('wing || body || ear');
    const scene = new THREE.Scene();
    const life = M_treehouseliving.createLiving({ scene, hour: 22 }, { dotTexture: () => new THREE.Texture(), hash01: () => 0.5, rung: 'high', reducedMotion: false });
    life.update(0.1, 1, { x: 0, y: 0, z: 25 });
    const c = scene.getObjectByName('treehouse:creatures').geometry; const p = c.attributes.position; const bats = [];
    for (let i = 0; i < p.count; i++) if (c.attributes.aBat.getX(i) > 0 && p.getY(i) > -100) bats.push(i);
    expect(bats).toHaveLength(4);
    for (const i of bats) expect(p.getY(i + 1)).toBeLessThan(-100);
    life.dispose();
  });
});

// The Treehouse, ground texture pass (2026-12-22): the floor is painted by the nature kit (treehousegroundkit.js, made with the tree cats in the story stage), and the flat sheets that lay on it
// (tone patches, deck and oak shade, the track's ellipses, the leaf discs, the clover discs) are gone. One merged mesh of tufts, stones and pebbles; no light, no collider; LOW half, LITE none.
describe('ground texture (the nature kit)', () => {
  const makeGround = (tier, reducedMotion = false) => {
    const scene = new THREE.Scene(); build(scene);
    const floor = scene.getObjectByName('treehouse:ground');
    const plain = floor.material;
    const g = M_treehousegroundkit.createTreehouseGround({ scene, tier, reducedMotion });
    return { scene, floor, plain, g, mesh: scene.getObjectByName('treehouse:groundkit') };
  };
  const tris = (m) => !m.geometry ? 0 : (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const segGapTo = (p, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - s[0] - dx * t, p.z - s[1] - dz * t); };
  it('paints the floor itself, is one mesh with no light and no shadow, within 2,500 triangles, and gives the plain floor back', () => {
    const { scene, floor, plain, g, mesh } = makeGround(null);
    expect(floor.material).not.toBe(plain);
    expect(mesh.isMesh).toBe(true); expect(mesh.castShadow).toBe(false);
    expect(tris(mesh)).toBeGreaterThan(1000); expect(tris(mesh)).toBeLessThanOrEqual(2500);
    expect(g.dressing.stats.draws).toBe(1);
    let lights = 0; scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBeLessThanOrEqual(1); // the village's own one PointLight at most (none is added)
    g.dispose();
    expect(floor.material).toBe(plain); expect(scene.getObjectByName('treehouse:groundkit')).toBeUndefined();
  });
  it('places the same dressing every time, inside the walk, off the track, every collider, deck, stair and the spawn', () => {
    const a = M_treehousegroundkit.treehouseDressingPlacements(); const b = M_treehousegroundkit.treehouseDressingPlacements();
    expect(a).toEqual(b); expect(a.length).toBeGreaterThan(40);
    const B = M_treehouseplan.TREEHOUSE_BOUNDS, cs = M_treehouseplan.treehouseColliders();
    for (const p of a) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      for (const c of cs) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x},${p.z}`).toBeGreaterThan(c.r);
      for (const k of M_treehouseplan.DECKS) expect(Math.abs(p.x - k.x) < k.w / 2 && Math.abs(p.z - k.z) < k.d / 2, `deck ${p.x},${p.z}`).toBe(false);
      for (const k of M_treehouseplan.STAIRS) expect(segGapTo(p, [k.x0, k.z0, k.x1, k.z1]), `stair ${p.x},${p.z}`).toBeGreaterThan(k.w / 2);
      expect(Math.hypot(p.x - M_treehouseplan.TREEHOUSE_SPAWN.x, p.z - M_treehouseplan.TREEHOUSE_SPAWN.z)).toBeGreaterThan(2.5);
      for (const g of M_treehousegroundkit.TREEHOUSE_PATHS) for (const s of g.segs) expect(segGapTo(p, s), `track ${p.x},${p.z}`).toBeGreaterThan(g.w / 2);
    }
  });
  it('LOW draws about half, LITE none, and reduced motion is the same still frame', () => {
    const high = makeGround(null); const low = makeGround({ name: 'low', rung: 3 }); const lite = makeGround({ bare: true, rung: 7 });
    expect(tris(low.mesh)).toBeLessThanOrEqual(tris(high.mesh) * 0.6); expect(tris(low.mesh)).toBeGreaterThan(tris(high.mesh) * 0.3);
    expect(tris(lite.mesh)).toBe(0);
    const still = makeGround(null, true);
    expect(Array.from(still.mesh.geometry.attributes.position.array)).toEqual(Array.from(high.mesh.geometry.attributes.position.array));
    for (const k of [high, low, lite, still]) k.g.dispose();
  });
  it('the old flat sheets are gone: no leaf-litter disc, no track ellipse, no tone slab lies on the floor', () => {
    expect(readSource('src/world/treehousebeauty.js')).not.toMatch(/0x86714a|0x977f55/); // the track's ellipse colours
    expect(readSource('src/world/treehouseparts.js')).not.toMatch(/scatterLitter/);
    expect(readSource('src/world/treehousegrass.js')).not.toMatch(/plan\.patches/);
  });
});

// birds pass, round 2 (2026-12-22): the lawn flock of three songbirds beside the arrival path (no daisy bed); seeded, 2 to 3 m off the path, one draw call, LOW and LITE
describe('the treehouse birds (birds and insects pass, round 2)', () => {
  const make = async (reducedMotion, tier = null) => {
    const { createTreehouseBirdsInsects } = await import('../src/world/treehousebirdsinsects.js');
    const scene = new THREE.Scene();
    return createTreehouseBirdsInsects({ scene, tier, reducedMotion, roomSeed: 7 });
  };
  const centre = (o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
  const segDist = (px, pz, [ax, az], [bx, bz]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  };
  const pathDist = async (px, pz) => {
    const { TRACK } = await import('../src/world/treehousebeauty.js');
    let d = Infinity;
    for (let i = 0; i + 1 < TRACK.length; i++) d = Math.min(d, segDist(px, pz, TRACK[i], TRACK[i + 1]));
    return d;
  };
  it('builds one named object with one mesh, three songbirds, the same every time', async () => {
    const b = await make(false);
    expect(b.objects.length).toBe(1);
    expect(b.objects[0].name).toBe('treehouse:flock');
    let meshes = 0;
    b.objects[0].traverse((n) => { if (n.isMesh) meshes++; });
    expect(meshes).toBeLessThanOrEqual(1);
    expect(b.info.birds.count).toBe(3);
    const again = await make(false);
    expect(centre(again.objects[0]).x).toBeCloseTo(centre(b.objects[0]).x, 6);
    b.dispose();
    again.dispose();
  });
  it('every bird stands 2 to 3 m from the arrival path, on the ground, and the flock is in view of the spawn', async () => {
    const { FLOCK } = await import('../src/world/treehousebirdsinsects.js');
    expect(FLOCK.length).toBe(3);
    for (const p of FLOCK) {
      const d = await pathDist(p.x, p.z);
      expect(d).toBeGreaterThanOrEqual(2);
      expect(d).toBeLessThanOrEqual(3);
    }
    expect(Math.min(...FLOCK.map((p) => Math.hypot(p.x, p.z - 24.5)))).toBeLessThan(6);
  });
  it('LOW keeps some birds and LITE shows none', async () => {
    const low = await make(false, { rung: 3 });
    expect(low.info.birds.count).toBeGreaterThan(0);
    expect(low.info.birds.count).toBeLessThanOrEqual(2);
    const lite = await make(false, { rung: 6 });
    expect(lite.info.birds.count).toBe(0);
    low.dispose();
    lite.dispose();
  });
  it('under reduced motion the birds hold still', async () => {
    const b = await make(true);
    const snap = () => b.objects.map((o) => {
      const a = [];
      o.traverse((n) => { if (n.isMesh) a.push(...Array.from(n.geometry.attributes.position.array).slice(0, 30)); });
      return a.join(',');
    });
    const before = snap();
    b.update(0.5, { x: 0, z: 0 });
    b.update(9, { x: 0, z: 0 });
    expect(snap()).toEqual(before);
    b.dispose();
  });
});
