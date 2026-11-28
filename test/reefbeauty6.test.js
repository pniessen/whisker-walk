import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
stubCanvasDocument();
const { loadReefStages } = await import('../src/world/reefstages.js');
await loadReefStages();
const B = await import('../src/world/reefbeauty6.js');
const B2 = await import('../src/world/reefbeauty2.js');
const B3 = await import('../src/world/reefbeauty3.js');
const B5 = await import('../src/world/reefbeauty5.js');
const P = await import('../src/world/reefplan.js');
const { createReefLife } = await import('../src/world/reeflife.js');
const { festivalOf } = await import('../src/world/marketfest.js');
const { build } = await import('../src/world/reef.js');
const { measureWithLife } = await import('./helpers/lifebudget.js');
const { createReefCritters } = await import('../src/world/reefcritters.js');
const { bus } = await import('../src/events.js');
const { scatterTufts } = await import('../src/world/reefdecor.js');
const require_tufts = () => scatterTufts();

const cat = (x, z, dy = 0) => ({ x, y: P.reefY(x, z) + dy, z });
const lit = (b) => { const c = b.points.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.getW(i) > 0.01) n++; return n; };
const day = (y, m, d, h = 12) => new Date(y, m - 1, d, h, 0);
const mkScene = () => { const s = new THREE.Scene(); s.fog = new THREE.Fog(0x3a88a8, 6, 40); s.add(new THREE.HemisphereLight(0xcdeeff, 0x2a5a60, 1.6)); return s; };
const withCeil = (scene) => { const m = new THREE.MeshBasicMaterial({ color: 0xdffcf8 }); const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); c.name = 'reef:shimmer'; scene.add(c); return c; };
const withShaft = (scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ opacity: 0.25, transparent: true })); m.name = 'reef:shaft'; scene.add(m); return m; };
afterEach(() => vi.useRealTimers());

describe('reef beauty pass 6: the festive rule is the game\'s own', () => {
  it('festOf gives the same answer as the Market\'s festivalOf (apart from the harvest fair) on every day of the year and every setting', () => {
    for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
      for (let m = 1; m <= 12; m++) for (const d of [1, 5, 12, 20, 24, 26, 28]) {
        const now = day(2026, m, d); const a = B.festOf(pick, now); let f = festivalOf(pick, now, 'summer');
        if (f?.kind === 'harvest') f = null;
        expect(a ? { k: a.kind, n: a.night } : null).toEqual(f ? { k: f.kind, n: f.night } : null);
      }
    }
  });
  it('off dresses nothing, even on 24 December; auto and christmas dress the Sealab and the coral tree', () => {
    const now = day(2026, 12, 24, 22);
    const mk = (decor) => B.createReefBeauty6({ scene: mkScene(), now, holidayDecor: decor, weather: 'calm' });
    const off = mk('off'); off.update(1 / 30, cat(0, 20)); expect(off.fest).toBe(null); expect(off.counts.lights).toBe(0); expect(lit(off)).toBe(0); off.dispose();
    const xm = mk('auto'); xm.update(1 / 30, cat(0, 20)); expect(xm.fest.kind).toBe('christmas'); expect(xm.counts.bulbs).toBe(24); expect(lit(xm)).toBeGreaterThanOrEqual(26); xm.dispose();
    const t = B.treeSpot(); expect(t).not.toBe(null); expect(t.y).toBeGreaterThan(P.reefY(t.x, t.z) + 0.8);
  });
  it('the star is Christmas only; Hanukkah lights one lantern a night; summer shows nothing', () => {
    const lights = (now, decor = 'auto') => { const b = B.createReefBeauty6({ scene: mkScene(), now, holidayDecor: decor, weather: 'calm' }); b.update(1 / 30, null); const n = b.counts.lights; b.dispose(); return n; };
    expect(lights(day(2026, 12, 4))).toBe(24 + 2 + 2); // the first night of Hanukkah 2026 is inside Christmas's window too: both: one lantern (glow + core) and the star (glow + star)
    expect(lights(day(2026, 12, 11))).toBe(24 + 2 * 8 + 2); // night 8
    expect(lights(day(2027, 1, 3))).toBe(24); // Winter Lights only: the string, no star
    expect(lights(day(2026, 12, 20))).toBe(24 + 2); // Christmas week: the star and its halo
    expect(lights(day(2026, 12, 20), 'hanukkah')).toBe(24 + 2); // (hanukkah not in its window: automatic)
    expect(lights(day(2026, 7, 4))).toBe(0);
  });
  it('reduced motion lights are one steady level at 12:00 and at 22:00 and on 24 December', () => {
    const read = (hour) => { vi.useFakeTimers(); vi.setSystemTime(day(2026, 12, 24, hour)); const b = B.createReefBeauty6({ scene: mkScene(), reducedMotion: true, holidayDecor: 'auto' }); const w = b.weather; for (let i = 0; i < 5; i++) b.update(1 / 30, cat(0, 20), null, hour === 22 ? 1 : 0); const a = Array.from(b.points.geometry.attributes.color.array); b.dispose(); vi.useRealTimers(); return { a, w }; };
    const d = read(12); const n = read(22);
    expect(n.a).toEqual(d.a);
  });
});

describe('reef beauty pass 6: the weather above', () => {
  it('a 3-hour block of the date picks calm, a shower or a storm, the same every time; all three come up', () => {
    const seen = new Set(); for (let b = 0; b < 400; b++) seen.add(B.weatherOf(new Date(b * B.WEATHER.block)));
    expect([...seen].sort()).toEqual(['calm', 'rain', 'storm']);
    const t = day(2026, 3, 3); expect(B.weatherOf(t)).toBe(B.weatherOf(new Date(t.getTime())));
    let calm = 0; for (let b = 0; b < 1000; b++) if (B.weatherOf(new Date(b * B.WEATHER.block)) === 'calm') calm++;
    expect(calm).toBeGreaterThan(500);
  });
  it('rain and storm grey the water, ring the surface and drop little bubbles; calm brightens the shafts; the light never swings more than a few per cent', () => {
    const run = (weather) => {
      const scene = mkScene(); const ceil = withCeil(scene); const shaft = withShaft(scene); const sun = new THREE.DirectionalLight(0xfff2d0, 2.4); const hemi = scene.children.find((o) => o.isHemisphereLight);
      const b = B.createReefBeauty6({ scene, weather, sun, now: day(2026, 6, 10), holidayDecor: 'off' });
      let lo = 9; let hi = 0; let drops = 0;
      for (let i = 0; i < 600; i++) { hemi.intensity = 1.6; sun.intensity = 2.4; shaft.material.opacity = 0.25; ceil.material.color.setHex(0xdffcf8); b.update(1 / 30, cat(0, 20)); if (i > 400) { lo = Math.min(lo, hemi.intensity); hi = Math.max(hi, hemi.intensity); } }
      const out = { hemi: hemi.intensity, shaft: shaft.material.opacity, ceil: ceil.material.color.g, rain: b.uniforms.uRain.value, storm: b.uniforms.uStorm.value, spread: (hi - lo) / hi, live: lit(b) };
      b.dispose(); return out;
    };
    const c = run('calm'); const r = run('rain'); const s = run('storm');
    expect(c.shaft).toBeGreaterThan(0.3); expect(r.shaft).toBeLessThan(0.25); expect(s.shaft).toBeLessThan(r.shaft);
    expect(c.hemi).toBeGreaterThan(r.hemi); expect(r.hemi).toBeGreaterThan(s.hemi); expect(s.hemi).toBeGreaterThan(0.8);
    expect(c.rain).toBe(0); expect(r.rain).toBeGreaterThan(0.9); expect(s.storm).toBeGreaterThan(0.9);
    expect(r.live).toBeGreaterThan(0); expect(c.live).toBe(0);
    expect(s.spread).toBeLessThan(0.1); expect(s.ceil).toBeLessThan(c.ceil);
  });
  it('reduced motion shows no weather at any hour or date', () => {
    const read = (when, w) => { vi.useFakeTimers(); vi.setSystemTime(when); const scene = mkScene(); const shaft = withShaft(scene); const hemi = scene.children.find((o) => o.isHemisphereLight); const sun = new THREE.DirectionalLight(0xffffff, 2); const b = B.createReefBeauty6({ scene, reducedMotion: true, weather: w, sun, holidayDecor: 'off' }); for (let i = 0; i < 90; i++) b.update(1 / 30, cat(0, 20)); const o = [hemi.intensity, sun.intensity, shaft.material.opacity, b.uniforms.uRain.value, b.uniforms.uStorm.value, lit(b)]; b.dispose(); vi.useRealTimers(); return o; };
    for (const when of [day(2026, 6, 10, 12), day(2026, 6, 10, 22), day(2026, 12, 24, 12), day(2026, 12, 24, 22)]) for (const w of [null, 'calm', 'rain', 'storm']) expect(read(when, w)).toEqual([1.6, 2, 0.25, 0, 0, 0]);
  });
  it('the ceiling shader gets rings, roil and glitter, and gives the hooks back in order', () => {
    const scene = mkScene(); const ceil = withCeil(scene); const m = ceil.material; const orig = m.onBeforeCompile;
    const five = B5.createReefBeauty5({ scene, night: false, turtle: false }); const six = B.createReefBeauty6({ scene, now: day(2026, 6, 10), weather: 'rain', holidayDecor: 'off' });
    const sh = { uniforms: {}, vertexShader: '', fragmentShader: '#include <common>\n#include <map_fragment>\n' }; m.onBeforeCompile(sh, null);
    expect(sh.fragmentShader).toContain('uRain'); expect(sh.fragmentShader).toContain('uMoon'); expect(Object.keys(sh.uniforms)).toEqual(expect.arrayContaining(['uMoon', 'uRain', 'uStorm', 'uClear', 'uW']));
    expect(m.customProgramCacheKey()).toContain('weather6'); expect(m.customProgramCacheKey()).toContain('night');
    six.dispose(); five.dispose();
    expect(m.onBeforeCompile).toBe(orig);
  });
  it('dusk keeps the sun: halfway to night the sun is still most of its day strength, full night and day are as before', () => {
    expect(B5.dusk(0)).toBe(0); expect(B5.dusk(1)).toBe(1); expect(B5.dusk(0.5)).toBeCloseTo(0.5, 5); expect(B5.dusk(0.3)).toBeLessThan(0.22);
    const sunAt = (ni) => { const scene = mkScene(); const sun = new THREE.DirectionalLight(0xfff2d0, 2.4); const b = B5.createReefBeauty5({ scene, night: ni >= 1, sun, turtle: false }); for (let i = 0; i < 4000 && ni > 0 && ni < 1 && false; i++) b.update(1 / 30, null); b.update(0.0001, null); const v = sun.intensity; b.dispose(); return v; };
    expect(sunAt(0)).toBeCloseTo(2.4, 4); expect(sunAt(1)).toBeCloseTo(2.4 * 0.04, 3);
    const at = (f) => 2.4 * (1 - (1 - B5.NIGHT_LOOK.sun) * f); expect(at(B5.dusk(0.4))).toBeGreaterThan(at(0.4) + 0.1); expect(at(B5.dusk(0.4))).toBeGreaterThan(2.4 * 0.6);
  });
});

describe('reef beauty pass 6: her voice and her moves', () => {
  const near = () => ({ scene: mkScene(), now: day(2026, 6, 10), weather: 'calm', holidayDecor: 'off' });
  it('a meow sends two rings of bubbles, startles the shoal and the fish and crabs, and lifts the turtle\'s head; reduced motion only hums', () => {
    const scene = mkScene(); const beauty = B2.createReefBeauty2({ scene }); const critters = createReefCritters({ scene, tier: { name: 'high' } }); const nl = B5.createReefBeauty5({ scene, night: false, turtle: false });
    const b = B.createReefBeauty6({ scene, now: day(2026, 6, 10), weather: 'calm', holidayDecor: 'off', beauty, critters, nightlife: nl });
    const c = cat(8, 22, 0.6);
    for (let i = 0; i < 5; i++) { critters.update(1 / 30, c); beauty.update(1 / 30, 1, c); b.update(1 / 30, c); }
    bus.emit('tip:did', { id: 'call' }); b.update(1 / 30, c);
    expect(b.state.meows).toBe(1); expect(lit(b)).toBeGreaterThanOrEqual(B.VOICE.ring / 2 - 1); expect(b.state.startled).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) b.update(1 / 30, c);
    expect(lit(b)).toBeGreaterThan(8);
    for (let i = 0; i < 100; i++) b.update(1 / 30, c); expect(lit(b)).toBe(0); // they fade out
    // a second meow inside the gap does nothing more
    bus.emit('tip:did', { id: 'call' }); bus.emit('tip:did', { id: 'call' }); b.update(0.05, c); expect(b.state.meows).toBe(2);
    b.dispose(); beauty.dispose(); critters.dispose(); nl.dispose();
    const rm = B.createReefBeauty6({ ...near(), reducedMotion: true }); bus.emit('tip:did', { id: 'call' }); rm.update(1 / 30, c); expect(rm.state.meows).toBe(1); expect(lit(rm)).toBe(0); rm.dispose();
  });
  it('the Sealab hums only through a real, un-muted audio object, nearer is louder', () => {
    const peaks = []; const node = () => ({ gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { peaks.push(v); } }, frequency: { value: 0 }, connect() {}, start() {}, stop() {} });
    const ac = { currentTime: 0, createGain: node, createOscillator: node, destination: {} };
    const audio = { getContext: () => ac, isMuted: () => false };
    expect(B.humNote(null, 1)).toBe(false); expect(B.humNote({}, 1)).toBe(false); expect(B.humNote({ ...audio, isMuted: () => true }, 1)).toBe(false); expect(B.humNote(audio, 0)).toBe(false);
    expect(B.humNote(audio, 1)).toBe(true); const loud = Math.max(...peaks); peaks.length = 0; B.humNote(audio, 0.3); expect(Math.max(...peaks)).toBeLessThan(loud);
    expect(B.humNote({ getContext: () => { throw new Error('x'); } }, 1)).toBe(false);
    const b = B.createReefBeauty6({ ...near(), audio, reducedMotion: true }); bus.emit('tip:did', { id: 'call' }); b.update(1 / 30, cat(9, -26)); expect(b.state.hums).toBe(1);
    const far = B.createReefBeauty6({ ...near(), audio }); bus.emit('tip:did', { id: 'call' }); far.update(1 / 30, cat(-45, 40)); expect(far.state.hums).toBe(0);
    b.dispose(); far.dispose();
  });
  it('a sudden rise off the sand is a jump: a crown and a column; walking and floating are not', () => {
    const b = B.createReefBeauty6(near()); let c = cat(0, 20, 0);
    for (let i = 0; i < 10; i++) b.update(1 / 30, c);
    for (let i = 0; i < 6; i++) { c = { ...c, y: c.y + 0.012 }; b.update(1 / 30, c); } // a slow float: 0.36 m/s
    expect(b.state.jumps).toBe(0);
    c = { ...c, y: c.y + 0.2 }; b.update(1 / 30, c); expect(b.state.jumps).toBe(1);
    for (let i = 0; i < 20; i++) b.update(1 / 30, c); expect(lit(b)).toBeGreaterThan(B.VOICE.crown);
    b.dispose();
  });
  it('a landed pounce closes the anemones within a metre and a half and puffs sand (pass 3\'s own)', () => {
    const scene = mkScene(); const tufts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 400); tufts.name = 'reef:tufts'; scene.add(tufts);
    const react = B3.createReefBeauty3({ scene }); const an = (() => { let a = null; for (const t of (require_tufts())) if (t.anem && !a) a = t; return a; })();
    const b = B.createReefBeauty6({ scene, now: day(2026, 6, 10), weather: 'calm', holidayDecor: 'off', react });
    const c = cat(an.x + 1.0, an.z, 0.1);
    for (let i = 0; i < 3; i++) b.update(1 / 30, c); const closes0 = react.state.closes;
    bus.emit('pounce:land', { water: false }); b.update(1 / 30, c);
    expect(b.state.lands).toBe(1); expect(react.state.closes).toBeGreaterThan(closes0); expect(react.state.puffs).toBeGreaterThan(0);
    b.dispose(); react.dispose();
  });
  it('the sleeping turtle lifts its head for a meow and goes back to sleep, no wake', () => {
    const scene = new THREE.Scene(); const g = new THREE.BoxGeometry(1, 1, 1); const nn = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nn * 3), 3)); const dm = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshBasicMaterial()); dm.name = 'reef:decor'; scene.add(dm);
    const nl = B5.createReefBeauty5({ scene, night: false }); const c = cat(B5.SITE.x + 6, B5.SITE.z + 6);
    const n0 = dm.geometry.attributes.position.count - nl.counts.turtleTris * 3; const head = () => { const p = dm.geometry.attributes.position; let m = -9; for (let v = n0; v < p.count; v++) m = Math.max(m, p.getY(v)); return m; };
    for (let i = 0; i < 40; i++) nl.update(1 / 30, c); const rest = head();
    nl.hear(); let top = 0; for (let i = 0; i < 40; i++) { nl.update(1 / 30, c); top = Math.max(top, head()); }
    expect(top).toBeGreaterThan(rest + 0.04); for (let i = 0; i < 60; i++) nl.update(1 / 30, c); expect(Math.abs(head() - rest)).toBeLessThan(0.03); expect(nl.state.turtle).toBe('sleep'); expect(nl.state.wakes).toBe(0);
    nl.dispose();
  });
});

describe('reef beauty pass 6: the whole place', () => {
  it('no new mesh, no caster and no triangle (71,216), one more Points', () => {
    const r = measureWithLife(build);
    expect(r.whole.meshes).toBeLessThanOrEqual(96); expect(r.whole.casters).toBeLessThanOrEqual(1); expect(r.whole.triangles).toBeLessThanOrEqual(71216);
  });
  it('is made in the walk, not on the bare rung, can be left out, and puts everything back on dispose', () => {
    const mk = (opts) => { const scene = mkScene(); const l = createReefLife({ scene, doc: null, now: day(2026, 12, 24, 22), tier: { name: 'high', shadows: true }, ...opts }); return { scene, l }; };
    const a = mk({}); expect(a.l.voice).toBeTruthy(); expect(a.scene.getObjectByName('reef:voice')).toBeTruthy(); a.l.update(1 / 30, 1, cat(0, 20), null); a.l.dispose(); expect(a.scene.getObjectByName('reef:voice')).toBeFalsy();
    expect(mk({ tier: { name: 'high', shadows: true, bare: true } }).l.voice).toBe(null);
    expect(mk({ pass6: false }).l.voice).toBe(null);
  });
});
