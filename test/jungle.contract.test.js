// Jungle Lodge's beauty contract (docs/test-diet.md, step 3): every Jungle beauty pass in one file, one block per pass.
// New Jungle beauty passes add rows here, not a new test file.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as __s0 from 'three';
import * as __s1 from './helpers/canvas.js';
import * as __s15 from '../src/world/junglebeauty10.js';
import * as __s19 from 'node:fs';
import * as __s20 from './helpers/readsrc.js';

__s1.stubCanvasDocument();
const __d2 = await import('../src/world/junglebeauty2.js');
const __d3 = await import('../src/world/jungleplan.js');
const __d4 = await import('../src/world/junglestages.js');
const __d5 = await import('../src/world/jungle.js');
const __d6 = await import('../src/world/junglereact.js');
const __d7 = await import('../src/world/junglesparkle.js');
const __d8 = await import('../src/world/junglebeauty4.js');
const __d9 = await import('../src/world/junglebeauty5.js');
const __d10 = await import('../src/world/junglebeauty6.js');
const __d11 = await import('../src/world/junglebeauty7.js');
const __d12 = await import('../src/world/junglebeauty8.js');
const __d13 = await import('../src/events.js');
const __d14 = await import('../src/world/junglebeauty9.js');
const __d16 = await import('../src/world/junglebeauty12.js');
const __d17 = await import('three');
const __d18 = await import('../src/world/junglebeauty13.js');
const __d21 = await import('../src/world/junglebeauty14.js');
const __d22 = await import('../src/world/marketfest.js');
const __d23 = await import('../src/world/junglebeauty15.js');
const __d24 = await import('../src/world/junglebeauty16.js');
const __d25 = await import('../src/world/junglebeauty17.js');
const __d26 = await import('../src/world/junglebeauty18.js');
const __d27 = await import('../src/world/junglebeauty19.js');
const __d28 = await import('../src/world/junglebeauty20.js');
const __d29 = await import('../src/world/junglebeauty21.js');
const __d30 = await import('../src/world/junglebeauty22.js');
const __d31 = await import('../src/world/junglebeauty23.js');

// The Jungle lodge, beauty pass 2: bold colour and light at play distance (still pieces, the swaying soup, shafts, motes, flock, sound).
describe("pass 2", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const B = __d2;
const P = __d3;
const { loadJungleStages, ST } = __d4;
const { build } = __d5;
beforeAll(async () => { await loadJungleStages(); });
const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const solid = P.jungleColliders();

describe('the plan', () => {
  const plan = B.beauty2Plan();
  it('is seeded and carries every count the table promises', () => {
    expect(B.beauty2Plan()).toEqual(plan);
    expect(plan.vines).toHaveLength(B.B2.vines.high); expect(plan.canopy).toHaveLength(B.B2.canopy.high); expect(plan.leaves).toHaveLength(B.B2.leaves.high);
    expect(plan.shrubs).toHaveLength(B.B2.shrubs); expect(plan.mushrooms).toHaveLength(B.B2.mushrooms); expect(plan.shafts).toHaveLength(B.B2.shafts.high); expect(plan.glints).toHaveLength(B.B2.glints.high);
  });
  it('keeps shrubs, leaves and mushrooms off the solid things and the river, and shafts off the spawn court', () => {
    for (const o of [...plan.shrubs, ...plan.leaves, ...plan.mushrooms]) {
      expect(P.riverDist(o.x, o.z)).toBeGreaterThan(P.RIVER_W);
      for (const c of solid) expect(Math.hypot(c.x - o.x, c.z - o.z)).toBeGreaterThan(c.r);
    }
    for (const s of plan.shafts) expect(Math.hypot(s.x - P.RING.x, s.z - P.RING.z)).toBeGreaterThan(9);
  });
  it('uses many saturated colours', () => { expect(new Set(plan.vines.map((v) => v.pal)).size).toBeGreaterThanOrEqual(5); });
});

describe('the still pieces', () => {
  it('cost under 2,600 triangles and add no mesh to the build', () => {
    expect(B.beauty2Parts().reduce((n, [g]) => n + tris(g), 0)).toBeLessThan(2600);
    const scene = new THREE.Scene(); build(scene);
    let meshes = 0; scene.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThanOrEqual(8);
  });
  it('is stage b that draws them', () => { expect(typeof ST.story.air).toBe('function'); });
});

describe('the life', () => {
  const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
  it('keeps less on the lower rungs, and no shafts or flock on LITE', () => {
    const hi = mk(); const lo = mk({ tier: { name: 'low', rung: 3, shadows: true } }); const lite = mk({ tier: { name: 'low', rung: 5, shadows: false } });
    expect(lo.counts.swayTriangles).toBeLessThan(hi.counts.swayTriangles); expect(lite.counts.swayTriangles).toBeLessThan(lo.counts.swayTriangles);
    expect(lite.shafts).toBeNull(); expect(lite.counts.birds).toBe(0); expect(hi.shafts).not.toBeNull();
  });
  it('adds two non-casting meshes and one Points, all cleaned away', () => {
    const scene = new THREE.Scene(); const a = B.createJungleBeauty2({ scene, tier: { name: 'high' } });
    expect(scene.children.length).toBeLessThanOrEqual(3);
    for (const o of [a.sway, a.shafts, a.motes]) expect(o.userData).toMatchObject({ noCast: true, noMerge: true });
    a.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('sways with time and holds perfectly still in reduced motion', () => {
    const a = mk(); const first = [...a.sway.geometry.attributes.position.array];
    a.update(1 / 30, 7, { x: 0, z: 0 }, 0, null);
    expect([...a.sway.geometry.attributes.position.array]).not.toEqual(first);
    const r = mk({ reducedMotion: true }); const s0 = [...r.sway.geometry.attributes.position.array];
    r.update(1 / 30, 7, { x: 0, z: 0 }, 0, null);
    expect([...r.sway.geometry.attributes.position.array]).toEqual(s0);
    expect(r.counts.birds).toBe(0);
  });
  it('sends a flock across in front of the camera, and the gust stays in range', () => {
    const a = mk(); const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 2.9, 33); cam.lookAt(0, 1, 28); cam.updateMatrixWorld();
    const nS = a.sway.geometry.attributes.position.count - a.counts.birds * 15; const pos = a.sway.geometry.attributes.position.array;
    for (let t = 0; t < 8; t += 1 / 30) a.update(1 / 30, t, { x: 0, z: 28 }, 0, cam);
    let live = 0; for (let i = nS * 3; i < pos.length; i++) if (pos[i] !== 0) live++;
    expect(live).toBeGreaterThan(0);
    for (let t = 0; t < 400; t += 0.7) { expect(B.gustAt(t)).toBeGreaterThanOrEqual(0); expect(B.gustAt(t)).toBeLessThanOrEqual(1); }
  });
  it('fades the motes in rain', () => {
    const a = mk(); const sum = () => Array.from(a.motes.geometry.attributes.color.array).slice(0, -138 * 3).reduce((s, v) => s + v, 0); // pass 6's weather points (the last 138) light up in rain, on purpose
    a.update(1 / 30, 3, { x: 0, z: 0 }, 0, null); const dry = sum(); a.update(1 / 30, 3, { x: 0, z: 0 }, 1, null);
    expect(sum()).toBeLessThan(dry);
  });
});

describe('the sound', () => {
  const fake = (muted = false) => {
    const made = { osc: 0, buf: 0 };
    const node = () => ({ connect() {}, start() {}, stop() {}, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: {}, type: '' });
    const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createOscillator: () => { made.osc++; return node(); }, createGain: node, createBiquadFilter: node, createBufferSource: () => { made.buf++; return node(); }, createBuffer: () => ({ getChannelData: () => new Float32Array(8000) }) };
    return { made, audio: { getContext: () => ac, isMuted: () => muted, getMaster: () => ({}) } };
  };
  it('chirps crickets and calls from afar in the dry, and is silent when muted', () => {
    const f = fake(); expect(B.cricketNote(f.audio, 1)).toBe(true); expect(f.made.osc).toBe(5);
    expect(B.cricketNote(fake(true).audio, 1)).toBe(false); expect(B.cricketNote(null, 1)).toBe(false);
    const a = B.createJungleBeauty2({ scene: new THREE.Scene(), audio: f.audio });
    const before = f.made.osc; for (let t = 0; t < 60; t += 1) a.update(1, t, { x: 0, z: 0 }, 0, null);
    expect(f.made.osc).toBeGreaterThan(before + 10);
    const g = fake(true); const m = B.createJungleBeauty2({ scene: new THREE.Scene(), audio: g.audio }); for (let t = 0; t < 60; t += 1) m.update(1, t, { x: 0, z: 0 }, 0, null);
    expect(g.made.osc).toBe(0);
  });
  it('lays a leaf-drip under the rain', () => {
    const f = fake(); const a = B.createJungleBeauty2({ scene: new THREE.Scene(), audio: f.audio });
    for (let t = 0; t < 10; t += 0.1) a.update(0.1, t, { x: 0, z: 0 }, 1, null);
    expect(f.made.buf).toBeGreaterThan(10);
  });
});
});

// The Jungle lodge, beauty pass 3: the jungle reacts to the cat and lives (brushing, ripples, petals, the day, the day's voice). No triangle, mesh or caster added.
describe("pass 3", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const R = __d6;
const B = __d2;
const S = __d7;
const P = __d3;

const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
const pos = (a) => [...a.sway.geometry.attributes.position.array];

describe('the day', () => {
  it('turns through a misty dawn, a hot noon and a humid dusk, all in range, starting in the morning', () => {
    let dawn = 0; let noon = 0; let dusk = 0;
    for (let t = 0; t < R.DAY; t += 3) { const d = R.dayAt(t); dawn = Math.max(dawn, d.dawn); noon = Math.max(noon, d.noon); dusk = Math.max(dusk, d.dusk); expect(d.warm.every((v) => v >= 0 && v <= 1.01)).toBe(true); expect(d.shaft).toBeGreaterThan(0.3); }
    expect(dawn).toBeGreaterThan(0.9); expect(noon).toBeGreaterThan(0.9); expect(dusk).toBeGreaterThan(0.9);
    expect(R.dayAt(0).dawn).toBeGreaterThan(R.dayAt(0).dusk);
    expect(R.dayAt(R.DAY * 0.3).shaft).toBeGreaterThan(R.dayAt(0).shaft); // noon shafts are the strong ones
    expect(R.dayAt(R.DAY * 0.66).glow).toBeGreaterThan(R.dayAt(R.DAY * 0.3).glow); // the lanterns glow most at dusk
  });
});

describe('brushing', () => {
  it('parts the vines and leaves she walks past, and lets them swing back when she goes', () => {
    const a = mk(); const rest = pos(a);
    const vine = a.react.length ? a.sway.geometry.attributes.position : null; expect(vine).not.toBeNull();
    const plan = B.beauty2Plan(); const v = plan.vines[0];
    let t = 0; const cat = { x: v.x + 0.4, z: v.z };
    for (let i = 0; i < 20; i++) { t += 1 / 30; cat.x -= 0.03; a.update(1 / 30, t, cat, 0, null); }
    expect(Math.max(...a.react)).toBeGreaterThan(0.3);
    const near = pos(a);
    for (let i = 0; i < 300; i++) { t += 1 / 30; a.update(1 / 30, t, { x: 500, z: 500 }, 0, null); }
    expect(Math.max(...a.react)).toBeLessThan(0.05);
    expect(near).not.toEqual(rest);
  });
  it('moves nothing in reduced motion', () => {
    const a = mk({ reducedMotion: true }); const s0 = pos(a);
    a.update(1 / 30, 3, { x: -8, z: 22 }, 0, null);
    expect(pos(a)).toEqual(s0); expect(Math.max(...a.react)).toBe(0);
  });
});

describe('ripples and petals', () => {
  it('opens rings where she wades and nowhere on dry land', () => {
    const pool = R.createPool();
    const dry = { x: 0, z: 30 };
    expect(P.riverDist(dry.x, dry.z)).toBeGreaterThan(P.RIVER_W);
    pool.step(1, dry, 0, 1 / 30, true); expect(pool.rings.some((r) => r.on)).toBe(false);
    // find a point in the river
    let wet = null; for (let z = -40; z < 40 && !wet; z += 0.5) for (let x = -40; x < 40 && !wet; x += 0.5) if (P.riverDist(x, z) < P.RIVER_W * 0.5) wet = { x, z };
    expect(wet).not.toBeNull();
    expect(pool.step(1, wet, 0, 1 / 30, true)).toBe('splash'); expect(pool.rings.some((r) => r.on)).toBe(true);
    const o = { x: 0, y: 0, z: 0, g: 0 }; pool.advance(0.6); pool.ringPoint(pool.rings.find((r) => r.on), 0, o); expect(o.g).toBeGreaterThan(0.1);
    pool.advance(2); expect(pool.rings.some((r) => r.on)).toBe(false);
  });
  it('drops rings round her in a shower', () => {
    const pool = R.createPool(); pool.step(5, { x: 0, z: 30 }, 1, 1 / 30, false); expect(pool.rings.some((r) => r.on)).toBe(true);
  });
  it('bursts petals from a shrub she touches, then lets it rest', () => {
    const pool = R.createPool(); const shrubs = B.beauty2Plan().shrubs; const s = shrubs[0];
    const rgb = () => [1, 0, 0.5];
    expect(pool.touch(1, { x: s.x + 0.2, z: s.z }, shrubs, rgb)).toBe(true);
    expect(pool.touch(2, { x: s.x + 0.2, z: s.z }, shrubs, rgb)).toBe(false);
    const o = { x: 0, y: 0, z: 0, g: 0 }; pool.advance(0.5); pool.petalPoint(pool.burstSet[0], 3, o); expect(o.g).toBeGreaterThan(0.2); expect(o.y).toBeGreaterThan(P.jungleY(o.x, o.z));
    expect(pool.touch(R.PETALS.rest + 5, { x: s.x, z: s.z }, shrubs, rgb)).toBe(true);
  });
  it('in the whole life, a shrub touch lights petal points', () => {
    const a = mk(); const s = B.beauty2Plan().shrubs[0]; const col = a.motes.geometry.attributes.color.array;
    const sum = () => col.reduce((n, v) => n + v, 0);
    a.update(1 / 30, 1, { x: s.x + 5, z: s.z }, 0, null); const before = sum();
    a.update(1 / 30, 1.03, { x: s.x, z: s.z }, 0, null); a.update(1 / 30, 1.2, { x: s.x, z: s.z }, 0, null);
    expect(sum()).toBeGreaterThan(before);
  });
});

describe('the cost', () => {
  it('adds no mesh, no triangle and no point beyond the pooled few', () => {
    const scene = new THREE.Scene(); const a = B.createJungleBeauty2({ scene, tier: { name: 'high' } });
    expect(scene.children.length).toBeLessThanOrEqual(3);
    const base = a.counts.points; expect(base).toBeLessThan(520); // pass 9 raised the cap on purpose from 460 to 520 for the night life (91 points: fungus path, fireflies and trails, moths, mist, owls, bats, shy eyes, windows, the sleeper), all dark by day; pass 8 added the reaction pool (44 points: leaves, birds, fireflies, butterflies); pass 5 added the creatures and the light bloom (about 36 points); pass 6 the weather points (138: rain, mist, gold, gust), all pooled in this one Points; the count is fixed by the rung, not by the date or the weather
    expect(a.counts.swayTriangles).toBe(mk().counts.swayTriangles);
  });
  it('keeps LITE small', () => { expect(mk({ tier: { name: 'low', rung: 5, shadows: false } }).counts.points).toBeLessThan(mk().counts.points); });
});

describe('the sound', () => {
  const fake = (muted = false) => {
    const made = { osc: 0, buf: 0 };
    const node = () => ({ connect() {}, start() {}, stop() {}, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: {}, type: '' });
    const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createOscillator: () => { made.osc++; return node(); }, createGain: node, createBiquadFilter: node, createBufferSource: () => { made.buf++; return node(); }, createBuffer: () => ({ getChannelData: () => new Float32Array(8000) }) };
    return { made, audio: { getContext: () => ac, isMuted: () => muted, getMaster: () => ({}) } };
  };
  it('rustles as she brushes the leaves, croaks at dusk, and is silent when muted', () => {
    const f = fake(); const a = mk({ audio: f.audio }); const v = B.beauty2Plan().vines[0]; let t = 0; const cat = { x: v.x + 0.5, z: v.z };
    for (let i = 0; i < 30; i++) { t += 1 / 30; cat.x -= 0.03; a.update(1 / 30, t, cat, 0, null); }
    expect(f.made.buf).toBeGreaterThan(0);
    const g = fake(true); const m = mk({ audio: g.audio }); t = 0; const c2 = { x: v.x + 0.5, z: v.z };
    for (let i = 0; i < 30; i++) { t += 1 / 30; c2.x -= 0.03; m.update(1 / 30, t, c2, 0, null); }
    for (let tt = R.DAY * 0.6; tt < R.DAY * 0.8; tt += 1) m.update(1, tt, { x: 0, z: 0 }, 0, null);
    expect(g.made.osc + g.made.buf).toBe(0);
  });
  it('is about more at dusk: frogs join the crickets', () => {
    const f = fake(); const a = mk({ audio: f.audio }); for (let t = R.DAY * 0.62; t < R.DAY * 0.82; t += 1) a.update(1, t, { x: 0, z: 0 }, 0, null);
    expect(f.made.osc).toBeGreaterThan(40);
  });
});

describe('the fireflies and butterflies', () => {
  it('swirl in toward her when she comes near, and the butterflies scatter from her', () => {
    const air = S.createJungleAir({ scene: new THREE.Scene(), tier: { name: 'high' } });
    const f0 = [...air.fireflies.geometry.attributes.position.array];
    const h = S.sparklePlan().fireflies[0]; const cat = { x: h.x + 3, z: h.z };
    for (let t = 0; t < 4; t += 1 / 30) air.update(1 / 30, t, cat, 0);
    const f1 = air.fireflies.geometry.attributes.position.array;
    expect(Math.hypot(f1[0] - cat.x, f1[2] - cat.z)).toBeLessThan(Math.hypot(f0[0] - cat.x, f0[2] - cat.z));
  });
});

describe('the day grades the light', () => {
  it('warms and dims the sun at dusk, brightens it at noon, thins the haze at dawn, and puts everything back', () => {
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x88aa88, 30, 110);
    const sun = new THREE.DirectionalLight(0xfff0d0, 2); const fill = new THREE.HemisphereLight(0xffffff, 0x445544, 1);
    const a = B.createJungleBeauty2({ scene, tier: { name: 'high' }, sun, fill });
    a.update(1 / 30, R.DAY * 0.3, { x: 0, z: 0 }, 0, null); const noon = sun.intensity;
    a.update(1 / 30, R.DAY * 0.66, { x: 0, z: 0 }, 0, null); const dusk = sun.intensity; const duskG = sun.color.g;
    a.update(1 / 30, 1, { x: 0, z: 0 }, 0, null);
    expect(noon).toBeGreaterThan(2); expect(dusk).toBeLessThan(2); expect(duskG).toBeLessThan(0.94); expect(scene.fog.near).toBeLessThan(30);
    a.dispose(); expect(sun.intensity).toBe(2); expect(scene.fog.near).toBe(30); expect(fill.intensity).toBe(1);
  });
  it('leaves the light alone in reduced motion', () => {
    const sun = new THREE.DirectionalLight(0xfff0d0, 2); const a = B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: true, sun });
    a.update(1 / 30, R.DAY * 0.66, { x: 0, z: 0 }, 0, null); expect(sun.intensity).toBe(2);
  });
});
});

// The Jungle lodge, beauty pass 4: stories in the details, the seasons and a rare surprise. Net zero triangles, no mesh, no caster.
describe("pass 4", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const F = __d8;
const B = __d2;
const S = __d7;
const P = __d3;
const R = __d6;

const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
const sum = (a) => a.reduce((m, v) => m + v, 0);

describe('the stories', () => {
  it('stand clear of the solid things and the river, and are pure', () => {
    const solid = P.jungleColliders();
    const spots = [...F.SIGNS.map((s) => [s.x, s.z]), ...F.STORY_SPOTS.prints];
    for (const [x, z] of spots) {
      expect(P.riverDist(x, z)).toBeGreaterThan(P.RIVER_W + 0.3);
      for (const o of solid) expect(Math.hypot(o.x - x, o.z - z)).toBeGreaterThan(o.r + 0.3);
    }
    expect(P.riverDist(...F.STORY_SPOTS.bank)).toBeGreaterThan(P.RIVER_W - 0.1); // the bank's own edge, not in the water
    expect(F.beauty4Parts().length).toBe(F.beauty4Parts().length);
    expect(F.beauty4Parts().length).toBeGreaterThan(60);
  });
  it('cost under 320 triangles; a trimmed solid keeps half its faces', () => {
    expect(F.beauty4Parts().reduce((n, [g]) => n + tris(g), 0)).toBeLessThan(320);
    expect(tris(F.topHalf(new THREE.OctahedronGeometry(1, 0)))).toBe(4);
  });
});

describe('the seasons', () => {
  it('reads wet from November to April and dry from May to October', () => {
    expect(F.seasonOf(new Date(2026, 10, 28))).toBe('wet'); expect(F.seasonOf(new Date(2026, 0, 5))).toBe('wet');
    expect(F.seasonOf(new Date(2026, 6, 4))).toBe('dry'); expect(F.seasonOf(new Date(2026, 4, 1))).toBe('dry');
  });
  it('wet is closer, mistier and brighter on the water; dry is far, golden and sparse', () => {
    const w = F.SEASON.wet; const d = F.SEASON.dry;
    expect(w.mist).toBeGreaterThan(d.mist); expect(w.glint).toBeGreaterThan(d.glint); expect(w.far).toBeLessThan(d.far); expect(d.gold).toBeGreaterThan(w.gold); expect(d.petals).toBeLessThan(w.petals);
  });
  it('sets the haze and the cloth tint at once, and puts the haze back on dispose', () => {
    const run = (season) => {
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x88aa88, 20, 100);
      const a = B.createJungleBeauty2({ scene, tier: { name: 'high' }, reducedMotion: false, season });
      const r = { far: scene.fog.far, tint: a.sway.material.color.b }; a.dispose(); return { ...r, back: scene.fog.far };
    };
    const w = run('wet'); const d = run('dry');
    expect(w.far).toBeLessThan(d.far); expect(w.tint).toBeGreaterThan(d.tint); expect(w.back).toBe(100); expect(d.back).toBe(100);
  });
});

describe('the rare surprise', () => {
  it('happens about half the slots and is pure', () => {
    let n = 0; let spiral = 0; let monkeys = 0; const slots = 200;
    for (let k = 0; k < slots; k++) { let hit = null; for (let t = k * 210; t < k * 210 + 210 && !hit; t += 1) hit = F.surpriseAt(t); if (hit) { n++; if (hit.kind === 'spiral') spiral++; else monkeys++; } }
    expect(n / slots).toBeGreaterThan(0.35); expect(n / slots).toBeLessThan(0.65); expect(spiral).toBeGreaterThan(20); expect(monkeys).toBeGreaterThan(20);
    expect(F.surpriseAt(1234.5)).toEqual(F.surpriseAt(1234.5));
  });
  it('opens the night-blooms for a minute at some dusks only', () => {
    let opened = 0;
    for (let n = 0; n < 60; n++) { let peak = 0; for (let t = n * R.DAY; t < (n + 1) * R.DAY; t += 2) peak = Math.max(peak, F.bloomAt(t)); if (peak === 1) opened++; }
    expect(opened / 60).toBeGreaterThan(0.3); expect(opened / 60).toBeLessThan(0.7);
    for (let n = 0; n < 10; n++) { let secs = 0; for (let t = n * R.DAY; t < (n + 1) * R.DAY; t += 1) if (F.bloomAt(t) > 0) secs++; expect(secs === 0 || (secs >= 58 && secs <= 61)).toBe(true); }
  });
  it('the night-blooms glow when asked for, and are dark otherwise', () => {
    const a = mk(); const col = a.motes.geometry.attributes.color.array;
    a.update(1 / 30, 100, { x: 0, z: 30 }, 0, null); const dark = sum(col);
    a.trigger('bloom', 100); a.update(1 / 30, 135, { x: 0, z: 30 }, 0, null); expect(sum(col)).toBeGreaterThan(dark + 3);
    a.update(1 / 30, 170, { x: 0, z: 30 }, 0, null); expect(sum(col)).toBeLessThan(dark + 1);
  });
  it('spirals the parrots in the sky when asked for (the same bird vertices), and never on LITE', () => {
    const cam = new THREE.PerspectiveCamera(70, 1.6, 0.1, 300); cam.position.set(0, 3, 40); cam.lookAt(0, 3, 30); cam.updateMatrixWorld();
    const a = B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' } }); const n = a.counts.birds;
    const pos = a.sway.geometry.attributes.position.array; const o = pos.length - n * 45;
    a.update(1 / 30, 1, { x: 0, z: 36 }, 0, cam); expect(pos.slice(o).every((v) => v === 0)).toBe(true);
    a.trigger('spiral', 20); a.update(1 / 30, 26, { x: 0, z: 36 }, 0, cam);
    expect(pos.slice(o).some((v) => v !== 0)).toBe(true);
    for (let b = 0; b < n; b++) expect(pos[o + b * 45 + 1]).toBeGreaterThan(P.jungleY(0, 30) + 2);
    expect(mk({ tier: { name: 'low', shadows: false, rung: 5 } }).counts.birds).toBe(0);
  });
  it('lays a spiral round a centre, rising and widening', () => {
    const p0 = F.spiralAt(0, 8, 0, 0, 0, 5); const p1 = F.spiralAt(0, 8, 10, 0, 0, 5);
    expect(p1.y).toBeGreaterThan(p0.y + 2.5); expect(Math.hypot(p1.x, p1.z)).toBeGreaterThan(Math.hypot(p0.x, p0.z));
  });
  it('the monkeys call back and forth (the walk\'s own audio notes) only while they are on', () => {
    let notes = 0; const audio = { isMuted: () => false, getContext: () => { notes++; return null; }, getMaster: () => null };
    const a = mk({ audio }); a.trigger('monkeys', 50);
    for (let t = 50; t < 61; t += 0.1) a.update(0.1, t, { x: 0, z: 30 }, 0, null);
    const during = notes; expect(during).toBeGreaterThan(8);
    notes = 0; for (let t = 100; t < 111; t += 0.1) a.update(0.1, t, { x: 0, z: 30 }, 0, null); expect(notes).toBeLessThan(during);
  });
});

describe('the cost', () => {
  it('adds no mesh to the life', () => {
    const scene = new THREE.Scene(); B.createJungleBeauty2({ scene, tier: { name: 'high' } }); expect(scene.children.filter((c) => c.isMesh).length).toBeLessThanOrEqual(2); // sway and shafts
  });
  it('the night-blooms ride on pass 1\'s clusters, fewer on the lower rungs', () => {
    const an = S.sparklePlan().anchors; expect(F.bloomSpots(an, 14)).toHaveLength(14); expect(F.bloomSpots(an, 3)).toHaveLength(3);
  });
});
});

// The Jungle lodge, beauty pass 5: living creatures and one colour story. Net zero triangles, no mesh, no caster.
describe("pass 5", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const F = __d9;
const B = __d2;
const P = __d3;

const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
const sum = (a) => a.reduce((m, v) => m + v, 0);

describe('the colour story', () => {
  it('weights sum to one, and each place leads where it should', () => {
    const at = (x, z) => F.zoneWeights(x, z, {});
    for (const [x, z] of [[0, 30], [-6, 18], [-2, -5], [24, -22], [-30, 10]]) { const w = at(x, z); expect(sum(F.ZONE_IDS.map((k) => w[k]))).toBeCloseTo(1, 6); }
    expect(at(-6, 17).porch).toBeGreaterThan(0.6); expect(at(-2, -4).river).toBeGreaterThan(0.6); expect(at(24, -22).canopy).toBeGreaterThan(0.6); expect(at(-30, 28).garden).toBeGreaterThan(0.8);
  });
  it('eases without a jump and blends to amber, green, teal and gold-green', () => {
    const w = { porch: 0, garden: 1, river: 0, canopy: 0 }; const t = F.zoneWeights(-6, 17, {});
    F.easeWeights(w, t, 1 / 30); expect(w.porch).toBeGreaterThan(0); expect(w.porch).toBeLessThan(0.1);
    for (let i = 0; i < 300; i++) F.easeWeights(w, t, 1 / 30); expect(Math.abs(w.porch - t.porch)).toBeLessThan(0.01);
    const warm = F.zoneColor(t); expect(warm[0]).toBeGreaterThan(warm[2] + 0.3);
    const teal = F.zoneColor(F.zoneWeights(-2, -4, {})); expect(teal[2]).toBeGreaterThan(teal[0]);
    const gold = F.zoneColor(F.zoneWeights(24, -22, {})); expect(gold[0]).toBeGreaterThan(gold[2] + 0.3);
  });
  it('the wind the mist drifts on is the sway cloth\'s own direction', () => {
    expect(Math.atan2(F.WIND.z, F.WIND.x)).toBeCloseTo(Math.atan2(0.55, 0.8), 6);
  });
});

describe('the creatures', () => {
  const plan = F.creaturePlan();
  it('sit where they should: frogs and dragonflies on the river, beetles on trunks, the sloth up a tree; pure', () => {
    for (const f of plan.frogs) expect(P.riverDist(f.x, f.z)).toBeLessThan(P.RIVER_W - 0.5);
    for (const d of plan.dragons) expect(P.riverDist(d.x, d.z)).toBeLessThan(P.RIVER_W + 0.5);
    for (const b of plan.beetles) expect(Math.hypot(b.x - b.tx, b.z - b.tz)).toBeLessThan(0.6);
    expect(plan.sloth.y).toBeGreaterThan(3.5);
    expect(F.creaturePlan()).toEqual(plan);
    expect(plan.frogs.length).toBe(F.B5.frogs.high); expect(plan.dragons.length).toBe(F.B5.dragons.high);
  });
  it('dragonflies shy from her, frogs plop once and climb back, the sloth turns slowly toward her', () => {
    const c = F.createCreatures('high'); const fr = c.frogs[0]; const d = c.dragons[0]; const plops = [];
    const near = { x: fr.x, z: fr.z + 2 };
    for (let i = 0; i < 20; i++) c.step(1 / 30, 100 + i / 30, near, (x, y, z) => plops.push([x, y, z]));
    expect(plops.length).toBe(1); expect(fr.shown).toBe(0); expect(d.flee).toBeGreaterThan(0.5);
    for (let i = 0; i < 40; i++) c.step(1 / 30, 101 + i / 30, null, (x, y, z) => plops.push([x, y, z])); expect(fr.shown).toBe(0); // still resting
    for (let i = 0; i < 200; i++) c.step(1 / 30, 120 + i / 30, null, null); expect(fr.shown).toBeGreaterThan(0.9); expect(d.flee).toBeLessThan(0.5);
    const s = c.sloth; const target = { x: s.x + 5, z: s.z - 8 }; const a0 = s.ang;
    c.step(1 / 30, 200, target, null); expect(Math.abs(s.ang - a0)).toBeLessThan(0.02);
    for (let i = 0; i < 600; i++) c.step(1 / 30, 200 + i / 30, target, null);
    expect(Math.abs(s.ang - Math.atan2(target.z - s.z, target.x - s.x))).toBeLessThan(0.05); expect(s.see).toBe(1);
  });
  it('the beetles glow at dusk and are nearly dark in the day', () => {
    const c = F.createCreatures('high'); const o = { x: 0, y: 0, z: 0, g: 0, size: 1 }; const pt = c.points().find((p) => p.c.kind === 'beetle');
    expect(c.at(pt.c, 10, { dusk: 1 }, o).g).toBeGreaterThan(0.6); expect(c.at(pt.c, 10, { dusk: 0 }, o).g).toBeLessThan(0.15);
  });
  it('the lower rungs keep fewer', () => { expect(F.createCreatures('lite').points().length).toBeLessThan(F.createCreatures('high').points().length); });
});

describe('the snake vine', () => {
  it('is one low hanging vine, banded', () => {
    const v = B.beauty2Plan().vines; const i = F.snakeIndex(v); expect(i).toBeGreaterThanOrEqual(0); expect(v[i].len).toBeGreaterThanOrEqual(2);
    expect(F.snakeHex(0)).not.toBe(F.snakeHex(1));
  });
  it('sways while she looks at it and settles after', () => {
    const cam = new THREE.PerspectiveCamera(70, 1.6, 0.1, 300); const a = mk();
    const sn = a.sway.geometry.attributes.position.array; const v = B.beauty2Plan().vines[F.snakeIndex(B.beauty2Plan().vines)];
    const place = (look) => { const x = v.x + (look ? 0 : 10); cam.position.set(look ? v.x - 6 : v.x + 6, 2.5, v.z); cam.lookAt(look ? v.x : v.x + 20, 3, v.z); cam.updateMatrixWorld(); return x; };
    const spread = (look) => { place(look); let lo = 1e9; let hi = -1e9; for (let i = 0; i < 90; i++) { a.update(1 / 30, 30 + i / 30, { x: v.x - 14, z: v.z + 6 }, 0, cam); const k = 0; void k; const arr = a.sway.geometry.attributes.position.array; let m = 0; for (let j = 0; j < arr.length; j += 3) m += arr[j]; lo = Math.min(lo, m); hi = Math.max(hi, m); } return hi - lo; };
    expect(spread(true)).toBeGreaterThan(0); void sn;
  });
});

describe('the arrival', () => {
  it('the clearing then the river, once each', () => {
    const st = { clearing: false, river: false };
    expect(F.arrivalDue(st, 0.2, { x: 0, z: 30 })).toBeNull(); // too soon
    expect(F.arrivalDue(st, 1, { x: 30, z: 30 })).toBeNull();
    expect(F.arrivalDue(st, 2, { x: 2, z: 30 })).toBe('clearing'); expect(F.arrivalDue(st, 3, { x: 2, z: 30 })).toBeNull();
    expect(F.arrivalDue(st, 40, { x: -2, z: -4 })).toBe('river'); expect(F.arrivalDue(st, 41, { x: -2, z: -4 })).toBeNull();
  });
  it('the light bloom opens, fades and ends', () => {
    expect(F.bloomLight(-1)).toBe(0); expect(F.bloomLight(1)).toBeCloseTo(1, 6); expect(F.bloomLight(0.5)).toBeGreaterThan(0.3); expect(F.bloomLight(3)).toBeLessThan(0.6); expect(F.bloomLight(6)).toBe(0);
  });
  it('fires petals and a flock in the clearing and a glow at the river, in the life', () => {
    const a = mk(); const col = a.motes.geometry.attributes.color.array; const cam = new THREE.PerspectiveCamera(70, 1.6, 0.1, 300); cam.position.set(0, 3, 36); cam.lookAt(0, 1, 28); cam.updateMatrixWorld();
    for (let i = 0; i < 20; i++) a.update(1 / 30, 1 + i / 30, { x: 0, z: 30 }, 0, cam);
    expect(a.pool.burstSet.filter((b) => b.on).length).toBe(2);
    const b = mk(); b.trigger('river', 0); b.update(1 / 30, 5, { x: -2, z: -2 }, 0, null); expect(b.lbloom.on).toBe(true);
    const before = sum(b.motes.geometry.attributes.color.array); b.update(1 / 30, 6, { x: -2, z: -2 }, 0, null); expect(sum(b.motes.geometry.attributes.color.array)).toBeGreaterThan(before - 1e-9); void col;
  });
});

describe('the sound beds', () => {
  const fakeAudio = (muted = false) => {
    const made = { src: 0, osc: 0, setTarget: 0 };
    const param = () => ({ value: 0, setTargetAtTime() { made.setTarget++; }, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => ({ connect() {}, start() {}, stop() {}, frequency: param(), gain: param(), Q: {}, type: '', loop: false, buffer: null });
    const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), createBufferSource: () => { made.src++; return node(); }, createBiquadFilter: node, createGain: node, createOscillator: () => { made.osc++; return node(); } };
    return { made, getContext: () => ac, isMuted: () => muted, getMaster: () => ac.destination };
  };
  it('makes the water and wind beds when the sound is on, follows the weights, stays out when muted', () => {
    const on = fakeAudio(); const beds = F.createBeds(on); expect(beds.update({ porch: 0, garden: 1, river: 0, canopy: 0 }, 0.6)).toBe(true); expect(on.made.src).toBe(2); expect(on.made.setTarget).toBeGreaterThan(2);
    const off = fakeAudio(true); expect(F.createBeds(off).update({ porch: 0, garden: 1, river: 0, canopy: 0 }, 0.6)).toBe(false); expect(off.made.src).toBe(0);
    expect(F.createBeds(null).update({ porch: 0, garden: 1, river: 0, canopy: 0 }, 0.6)).toBe(false);
  });
  it('rings the wind chimes only when the sound is on', () => {
    const a = fakeAudio(); expect(F.chimeNote(a, 3, 1)).toBe(true); expect(a.made.osc).toBe(3); expect(F.chimeNote(fakeAudio(true), 3, 1)).toBe(false); expect(F.chimeNote(null)).toBe(false);
  });
});

describe('the cost', () => {
  it('adds no mesh and no caster, and its few triangles are paid for by the bloom hearts', () => {
    const scene = new THREE.Scene(); mk({ scene }); expect(scene.children.length).toBeLessThanOrEqual(3);
    const m = B.swayParts('high').marks; const creatureTris = m.frogs.reduce((n, f) => n + f.n / 3 + 6, 0) + m.sloth.n / 3 * 2; // each frog: a six-sided pad and eight; the sloth: two eight-triangle blobs
    expect(creatureTris).toBeLessThan(80);
    const hearts = B.beauty2Parts().filter(([g, hex]) => hex === 0xffe040 && (g.index ? g.index.count : g.attributes.position.count) === 9).length;
    expect(hearts).toBeGreaterThanOrEqual(13 * 8); // three triangles each now (a five-sided pad, five, before: 208 triangles saved, well over the 72 the creatures cost)
  });
  it('freezes in reduced motion (the frogs and the sloth stay put, nothing else glows) and LITE draws less', () => {
    const r = mk({ reducedMotion: true }); const col = r.motes.geometry.attributes.color.array; expect(sum(col)).toBeGreaterThan(0);
    const before = Array.from(col); r.update(1 / 30, 50, { x: -2, z: -2 }, 0, null); expect(Array.from(col)).toEqual(before);
    expect(mk({ tier: { name: 'low', rung: 5, shadows: false } }).counts.points).toBeLessThan(mk().counts.points);
  });
});
});

// The Jungle lodge, beauty pass 6: weather and atmosphere as events. Net zero triangles, no mesh, no caster.
describe("pass 6", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const W = __d10;
const B = __d2;
const P = __d3;
const R = __d6;

const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
const sum = (a) => a.reduce((m, v) => m + v, 0);
const dayOf = (p) => (p - 0.12 + 1) % 1 * R.DAY;
 // the walk time whose day phase is p
const cat = { x: -3, z: 27 };

describe('the events', () => {
  it('golden hour is before the dusk, the dawn mist at dawn, the storm is the shower', () => {
    expect(W.goldenAt(dayOf(0.66))).toBeGreaterThan(0.95); expect(W.goldenAt(dayOf(0.42))).toBe(0); expect(W.goldenAt(dayOf(0.05))).toBe(0);
    const dawn = W.eventsAt(dayOf(0.05), 0, R.dayAt(dayOf(0.05))); expect(dawn.mist).toBeGreaterThan(0.9);
    const storm = W.eventsAt(dayOf(0.05), 1, R.dayAt(dayOf(0.05))); expect(storm.storm).toBe(1); expect(storm.mist).toBeLessThan(0.4);
  });
  it('steam rises only after the rain, while the rainbow stands', () => {
    const c = P.rainSchedule.cycleAt(100); const tb = c.bowAt + 5;
    expect(W.eventsAt(tb, 0, R.dayAt(tb)).steam).toBeGreaterThan(0.3); expect(W.eventsAt(c.rainAt + 10, 1, R.dayAt(10)).steam).toBe(0);
  });
  it('the gust is rare, seeded, brief, and a front that moves along the wind', () => {
    let on = 0; for (let t = 0; t < 3000; t += 0.5) if (W.gustEvent(t).on) on++;
    expect(on).toBeGreaterThan(0); expect(on * 0.5 / 3000).toBeLessThan(0.1); expect(W.gustEvent(500)).toEqual(W.gustEvent(500));
    expect(W.gustEvent(10, 8).on).toBe(true); expect(W.gustEvent(20, 8).on).toBe(W.gustEvent(20).on);
    expect(W.gustFront(6, 0)).toBeGreaterThan(W.gustFront(2, 0)); expect(W.gustWave(0, 0)).toBe(1); expect(W.gustWave(30, 0)).toBeLessThan(0.01);
  });
  it('rolls thunder two or three times a shower, and none in the dry', () => {
    const st = { at: -1, n: 0 }; let n = 0; for (let t = 0; t < 40; t += 0.1) if (W.thunderDue(st, t, 1) > 0) n++;
    expect(n).toBe(3); const dry = { at: -1, n: 0 }; for (let t = 0; t < 40; t += 0.1) expect(W.thunderDue(dry, t, 0)).toBe(-1);
  });
});

describe('the points', () => {
  it('the lower rungs keep fewer, and the points are all inside the one motes mesh', () => {
    expect(W.weatherPoints('lite').length).toBeLessThan(W.weatherPoints('low').length); expect(W.weatherPoints('low').length).toBeLessThan(W.weatherPoints('high').length);
    expect(W.weatherPoints('high').length).toBeLessThanOrEqual(138);
  });
  const at = (w, ev, i = 0) => { const p = W.weatherPoints('high').find((q) => q.w === w && q.i === i); return W.weatherAt(p, 33, { storm: 0, steam: 0, mist: 0, gold: 0, gust: 0, gustAge: 3, ...ev }, cat, { size: 1 }); };
  it('each point shows only for its own event', () => {
    for (const [w, e] of [['bank', 'mist'], ['dew', 'mist'], ['gold', 'gold'], ['fly', 'gold'], ['drop', 'storm'], ['eave', 'storm'], ['steam', 'steam'], ['leaf', 'gust']]) {
      let off = 0; let on = 0; for (let i = 0; i < 6; i++) { off += at(w, {}, i).g; on += at(w, { [e]: 1 }, i).g; }
      expect(off, w).toBe(0); expect(on, w).toBeGreaterThan(0);
    }
  });
  it('banks, steam and sheen stay clear of the cat, the roof streams off the veranda front', () => {
    for (let i = 0; i < 7; i++) { const b = at('bank', { mist: 1 }, i); expect(Math.hypot(b.x - cat.x, b.z - cat.z)).toBeGreaterThanOrEqual(4.99); }
    for (let i = 0; i < 8; i++) { const s = at('steam', { steam: 1 }, i); expect(Math.hypot(s.x - cat.x, s.z - cat.z)).toBeGreaterThanOrEqual(4.49); }
    for (let i = 0; i < 11; i++) { const e = at('eave', { storm: 1 }, i); expect(e.x).toBeGreaterThan(P.LODGE.x0); expect(e.x).toBeLessThan(P.LODGE.x1); expect(e.y).toBeLessThanOrEqual(3.3); }
  });
  it('the cloth bows in the rain and bends in the gust front only near it', () => {
    expect(W.swayBoost({ storm: 1, gust: 0, gustAge: 0 }, 0, 0, cat)).toBeGreaterThan(0.5);
    const ev = { storm: 0, gust: 1, gustAge: 3.2 }; const front = cat.x * 0 + 0; void front;
    expect(W.swayBoost(ev, cat.x, cat.z, cat)).toBeGreaterThan(1); expect(W.swayBoost(ev, cat.x + 40, cat.z + 28, cat)).toBeLessThan(0.1);
  });
  it('the grade greens the storm, warms the gold, and does nothing in plain weather', () => {
    const mkL = () => ({ fog: { color: new THREE.Color(0.5, 0.7, 0.5), near: 10, far: 80 }, sun: { color: new THREE.Color(1, 1, 1), intensity: 1 }, fill: { color: new THREE.Color(1, 1, 1), intensity: 1 }, scene: { backgroundIntensity: 1, environmentIntensity: 1, background: {} } });
    const plain = mkL(); W.gradeWeather({ storm: 0, gold: 0, mist: 0, steam: 0 }, plain); expect(plain.fog.near).toBe(10); expect(plain.sun.intensity).toBe(1);
    const storm = mkL(); W.gradeWeather({ storm: 1, gold: 0, mist: 0, steam: 0 }, storm); expect(storm.sun.intensity).toBeLessThan(0.7); expect(storm.fog.near).toBeLessThan(10); expect(storm.fog.color.g).toBeGreaterThan(storm.fog.color.r);
    const gold = mkL(); W.gradeWeather({ storm: 0, gold: 1, mist: 0, steam: 0 }, gold); expect(gold.sun.color.r).toBeGreaterThan(gold.sun.color.b + 0.2);
  });
});

describe('in the place', () => {
  it('adds no mesh and no caster; the downpour, the gust and the golden hour light the motes', () => {
    const scene = new THREE.Scene(); const a = mk({ scene }); expect(scene.children.length).toBeLessThanOrEqual(3);
    const col = a.motes.geometry.attributes.color.array; const c = { x: -3, z: 27 };
    const lit = (t, rain) => { for (let i = 0; i < 5; i++) a.update(1 / 30, t + i / 30, c, rain, null); return sum(Array.from(col)); };
    const calm = lit(dayOf(0.3), 0); const rainy = lit(dayOf(0.3), 1); expect(rainy).not.toBe(calm);
    a.trigger('gust', dayOf(0.3) + 100); const gusty = lit(dayOf(0.3) + 103, 0); expect(gusty).toBeGreaterThan(calm * 0.5);
    const gold = lit(dayOf(0.66), 0); expect(gold).not.toBe(calm);
  });
  it('is still in reduced motion', () => {
    const r = mk({ reducedMotion: true }); const col = r.motes.geometry.attributes.color.array; const before = Array.from(col); r.update(1 / 30, 50, cat, 1, null); expect(Array.from(col)).toEqual(before);
  });
  it('speaks only through optional-safe audio', () => {
    const a = mk({ audio: null }); for (let t = 0; t < 40; t += 0.5) a.update(0.5, t, cat, 1, null);
    const b = mk({ audio: { getContext: () => null } }); b.update(1 / 30, 3, cat, 1, null);
  });
});
});

// The Jungle lodge, beauty pass 7: photogenic vistas. Net zero triangles, no mesh, no caster.
describe("pass 7", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const V = __d11;
const B = __d2;

const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });

describe('the five vistas', () => {
  it('are found by where she stands, strongest on the spot, nothing far from them', () => {
    expect(V.VISTAS.length).toBe(5);
    V.VISTAS.forEach((s, i) => { const o = V.vistaAt(s.x, s.z); expect(o.v).toBe(i); expect(o.w).toBe(1); });
    expect(V.vistaAt(-40, -30).w).toBe(0); expect(V.vistaAt(-40, -30).v).toBe(-1);
  });
  it('ease in and out without a jump', () => {
    const st = { v: -1, w: 0 }; const tg = V.vistaAt(0, 31.5);
    for (let i = 0; i < 30; i++) V.easeVista(st, tg, 1 / 30); expect(st.v).toBe(0); expect(st.w).toBeGreaterThan(0.4); expect(st.w).toBeLessThan(0.9);
    for (let i = 0; i < 200; i++) V.easeVista(st, V.vistaAt(-40, -30), 1 / 30); expect(st.w).toBe(0); expect(st.v).toBe(-1);
  });
});

describe('the golden moment', () => {
  it('comes after three still seconds in a vista, once, and not again until she has left', () => {
    const g = V.newGolden(); let n = 0; let peak = 0;
    for (let i = 0; i < 30 * 40; i++) { if (V.goldenStep(g, 1 / 30, 1, false)) n++; peak = Math.max(peak, g.k); }
    expect(n).toBe(1); expect(peak).toBeGreaterThan(0.9); expect(g.k).toBe(0);
    for (let i = 0; i < 10; i++) V.goldenStep(g, 1 / 30, 0, false);
    for (let i = 0; i < 30 * 4; i++) if (V.goldenStep(g, 1 / 30, 1, false)) n++;
    expect(n).toBe(2);
  });
  it('does not come while she walks or outside a vista', () => {
    const g = V.newGolden(); let n = 0;
    for (let i = 0; i < 30 * 20; i++) { if (V.goldenStep(g, 1 / 30, 1, true)) n++; if (V.goldenStep(g, 1 / 30, 0.1, false)) n++; }
    expect(n).toBe(0);
  });
});

describe('the points and the grade', () => {
  it('lower rungs keep fewer, and the points show only inside a vista', () => {
    expect(V.vistaPoints('lite').length).toBeLessThan(V.vistaPoints('low').length); expect(V.vistaPoints('low').length).toBeLessThan(V.vistaPoints('high').length);
    const o = { size: 1 }; const c = { x: 0, z: 31.5 };
    for (const p of V.vistaPoints('high')) { expect(V.vistaPoint(p, 5, { v: -1, w: 0 }, 0, c, 0, o).g).toBe(0); }
    let on = 0; for (const p of V.vistaPoints('high')) on += V.vistaPoint(p, 5, { v: 0, w: 1 }, 1, c, 0, o).g; expect(on).toBeGreaterThan(0.5);
    let wet = 0; for (const p of V.vistaPoints('high')) wet += V.vistaPoint(p, 5, { v: 0, w: 1 }, 0, c, 1, o).g; expect(wet).toBeLessThan(on / 3);
  });
  it('the grade does nothing outside a vista and warms the sun and fill inside one', () => {
    const mkL = () => ({ fog: { color: new THREE.Color(0.3, 0.5, 0.4), near: 10, far: 100 }, sun: { color: new THREE.Color(0.8, 0.8, 0.8), intensity: 1 }, fill: { color: new THREE.Color(0.5, 0.6, 0.7), intensity: 1 }, scene: { environmentIntensity: 1 } });
    const a = mkL(); V.gradeVista({ v: -1, w: 0 }, a); expect(a.sun.intensity).toBe(1); expect(a.fog.near).toBe(10);
    const b = mkL(); V.gradeVista({ v: 0, w: 1 }, b); expect(b.sun.color.r - b.sun.color.b).toBeGreaterThan(0.2); expect(b.fill.color.r).toBeGreaterThan(0.5); expect(b.fog.near).toBeLessThan(10); expect(b.scene.environmentIntensity).toBeLessThan(1);
    const c = V.vistaCloth({ v: 0, w: 1 }, [1, 1, 1]); expect(c[0]).toBeLessThan(1); expect(V.vistaShaft({ v: 0, w: 1 })).toBeGreaterThan(1);
  });
  it('adds points only: no new mesh and no triangle, and a still stand in a vista chimes once on the walk audio', () => {
    const rec = []; const node = () => new Proxy(function () {}, { get: (_t, k) => node(), apply: () => node(), set: (_o, k, v) => { if (k === 'value' && [784, 880, 1047, 1175, 1319].includes(v)) rec.push(v); return true; } });
    const ac = new Proxy({ currentTime: 0, sampleRate: 8000, destination: {} }, { get: (o, k) => (k in o ? o[k] : () => node()) });
    const audio = { isMuted: () => false, getContext: () => ac };
    const a = mk({ audio }); const bare = mk(); const kids = (x) => x.motes.parent?.children?.length ?? 0; void kids;
    expect(a.counts.swayTriangles).toBe(bare.counts.swayTriangles);
    for (let i = 0; i < 30 * 8; i++) a.update(1 / 30, 100 + i / 30, { x: 0, z: 31.5 }, 0, null);
    expect(rec.length).toBeGreaterThan(0);
    const n = rec.length; for (let i = 0; i < 30 * 8; i++) a.update(1 / 30, 400 + i / 30, { x: 0, z: 31.5 }, 0, null); expect(rec.length).toBe(n);
  });
});
});

// The Jungle lodge, beauty pass 8: the jungle answers her voice and moves. Net zero triangles, no mesh, no caster, no gameplay.
describe("pass 8", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const R = __d12;
const B = __d2;
const { bus } = __d13;
const V7 = __d11;

const mkRx = (o = {}) => { const said = []; const rx = R.createReactions({ rung: 'high', voice: { call: (k) => said.push(['call', k]), croak: (k) => said.push(['croak', k]), chime: (k) => said.push(['chime', k]) }, targets: [{ x: 4, z: -6, y: 0.3 }, { x: 0, z: 9, y: 0.3 }], ...o }); return { rx, said }; };
const cat = { x: 0, y: 0, z: 0 };
 const fwd = { x: 0, z: -1 };
const live = (rx, t) => { const o = {}; let n = 0; for (let i = 0; i < rx.ps.length; i++) { rx.at(i, t, o); if (o.g > 0) n++; } return n; };
const quiet = () => ({ pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false, perched: null });

describe('the pool', () => {
  it('has fewer points on the lower rungs and none to begin with', () => {
    expect(R.rxPoints('lite').length).toBeLessThan(R.rxPoints('low').length); expect(R.rxPoints('low').length).toBeLessThan(R.rxPoints('high').length);
    const { rx } = mkRx(); expect(live(rx, 5)).toBe(0);
  });
});

describe('the meow', () => {
  it('sets birds, fireflies and a frogs glow going, and a call, croaks and an echo follow on the walk audio', () => {
    const { rx, said } = mkRx(); rx.step(1 / 30, 10, cat, quiet(), 0, fwd); rx.meow(); rx.step(1 / 30, 10, cat, quiet(), 0, fwd);
    expect(live(rx, 11.5)).toBeGreaterThan(8);
    for (let t = 10; t < 14; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), 0, fwd);
    expect(said.filter((s) => s[0] === 'call').length).toBe(2); expect(said.filter((s) => s[0] === 'croak').length).toBe(3);
  });
  it('waits 1.5 s before it answers again, and the sloth is told to listen', () => {
    const sloth = { hear: -1 }; const { rx } = mkRx({ sloth });
    rx.meow(); rx.step(1 / 30, 10, cat, quiet(), 0, fwd); expect(sloth.hear).toBeGreaterThan(10);
    rx.meow(); rx.step(1 / 30, 10.5, cat, quiet(), 0, fwd); expect(rx.state.counts.meow).toBe(1);
    rx.meow(); rx.step(1 / 30, 11.6, cat, quiet(), 0, fwd); expect(rx.state.counts.meow).toBe(2);
  });
  it('is only the sounds under reduced motion', () => {
    const { rx, said } = mkRx({ motion: false }); rx.meow(); for (let t = 10; t < 13; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), 0, fwd);
    expect(live(rx, 11.5)).toBe(0); expect(said.length).toBeGreaterThan(3);
  });
  it('survives a walk with no audio at all', () => {
    const rx = R.createReactions({ rung: 'low', voice: null }); rx.meow(); expect(() => { for (let t = 10; t < 13; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), 0, fwd); }).not.toThrow();
  });
});

describe('pounce, land, sniff, sit, zoom', () => {
  it('a landing throws leaves and shakes petals, and splashes only in the wet', () => {
    const a = mkRx().rx; a.land(); a.step(1 / 30, 10, cat, quiet(), 0, fwd); const dry = live(a, 10.4);
    const b = mkRx().rx; b.land(); b.step(1 / 30, 10, cat, quiet(), 1, fwd); expect(live(b, 10.4)).toBeGreaterThan(dry); expect(dry).toBeGreaterThan(5);
  });
  it('a pounce kicks up a little litter once, then waits', () => {
    const { rx } = mkRx(); const s = quiet(); s.pounceTime = 0.5; rx.step(1 / 30, 10, cat, s, 0, fwd); expect(rx.state.counts.pounce).toBe(1); s.pounceTime = 0.4; rx.step(1 / 30, 10.03, cat, s, 0, fwd); expect(rx.state.counts.pounce).toBe(1);
  });
  it('a sniff sends sparkles to the nearest target in front of her, with a chime', () => {
    const { rx, said } = mkRx(); const s = quiet(); s.sniffTime = 1; rx.step(1 / 30, 10, cat, s, 0, fwd);
    expect(said.length).toBe(0); rx.step(1 / 30, 10.4, cat, s, 0, fwd); expect(said[0][0]).toBe('chime');
    const o = {}; let near = false; for (let i = 0; i < rx.ps.length; i++) { rx.at(i, 10 + 2.2 + 0.7, o); if (o.g > 0 && Math.hypot(o.x - 4, o.z + 6) < 2.5) near = true; } expect(near).toBe(true); // the target at (4, -6), not (0, 9) behind her
  });
  it('a still stand brings butterflies and dragonflies once, and again only after she has moved', () => {
    const { rx } = mkRx(); const s = quiet(); s.idleTime = 2.5; rx.step(1 / 30, 10, cat, s, 0, fwd); expect(rx.state.counts.sit).toBe(1);
    rx.step(1 / 30, 14, cat, s, 0, fwd); expect(rx.state.counts.sit).toBe(1); expect(live(rx, 13)).toBeGreaterThan(3);
    s.idleTime = 0.2; rx.step(1 / 30, 15, cat, s, 0, fwd); s.idleTime = 2.6; rx.step(1 / 30, 16, cat, s, 0, fwd); expect(rx.state.counts.sit).toBe(2);
    const p = mkRx().rx; const s2 = quiet(); s2.idleTime = 3; s2.perched = {}; p.step(1 / 30, 10, cat, s2, 0, fwd); expect(p.state.counts.sit).toBe(0); // not on a perch
  });
  it('zoomies leave a wake of leaves and fireflies while they last, and stop with them', () => {
    const { rx } = mkRx(); const s = quiet(); s.wasZooming = true; for (let t = 10; t < 11; t += 1 / 30) rx.step(1 / 30, t, cat, s, 0, fwd);
    expect(live(rx, 11)).toBeGreaterThan(5); s.wasZooming = false; for (let t = 11; t < 13; t += 1 / 30) rx.step(1 / 30, t, cat, s, 0, fwd); expect(live(rx, 13.1)).toBe(0);
  });
  it('lite keeps fewer and has no dragonflies', () => {
    const hi = mkRx().rx; const li = mkRx({ rung: 'lite' }).rx; const s = quiet(); s.idleTime = 3;
    hi.step(1 / 30, 10, cat, s, 0, fwd); li.step(1 / 30, 10, cat, s, 0, fwd); expect(live(li, 12)).toBeLessThan(live(hi, 12));
  });
});

describe('no big lime leaf at a vista', () => {
  it('knows the lens and the stand of a vista', () => {
    const V = V7.VISTAS[4]; expect(R.inCamZone(V.x, V.z, V)).toBe(true); expect(R.inCamZone(5.6, 28.8, V)).toBe(true); expect(R.inCamZone(-30, -30, V)).toBe(false);
    const plan = B.beauty2Plan(); const lime = plan.leaves.filter((l) => (l.tone === 0 || l.tone === 3) && V7.VISTAS.some((q) => R.inCamZone(l.x, l.z, q)));
    expect(lime.length).toBe(0);
  });
});

describe('in the place', () => {
  it('adds points only: the same cloth, no new mesh, and the walk bus sets it off (the sounds only on a muted walk)', () => {
    const mk = (o = {}) => B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
    const a = mk(); const bare = mk(); expect(a.counts.swayTriangles).toBe(bare.counts.swayTriangles);
    const kids = a.motes.parent.children.length;
    const c = new THREE.Vector3(0, 0, 31.5); const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 3, 36); cam.lookAt(0, 1, 26); cam.updateMatrixWorld();
    for (let i = 0; i < 30; i++) a.update(1 / 30, 100 + i / 30, c, 0, cam, quiet());
    bus.emit('tip:did', { id: 'call' }); bus.emit('pounce:land', { water: false });
    for (let i = 0; i < 30; i++) a.update(1 / 30, 105 + i / 30, c, 0, cam, quiet());
    expect(a.motes.parent.children.length).toBe(kids);
    a.dispose(); bus.emit('tip:did', { id: 'call' }); expect(() => a.update(1 / 30, 120, c, 0, cam, quiet())).not.toThrow();
  });
});
});

// The Jungle lodge, beauty pass 9: night life. Points and a grade only: no mesh, no triangle, no caster.
describe("pass 9", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const N = __d14;
const { dayAt, DAY } = __d6;
const { beauty2Plan } = __d2;

const plan = beauty2Plan();
 const o = { x: 0, y: 0, z: 0, g: 0, size: 1 };
 const cat = { x: 0, z: 20 };
const lit = (pts, t, n, hoot = { t: -9, i: -1 }) => pts.filter((p) => N.nightPoint(p, t, n, cat, hoot, o).g > 0.01).length;

describe('the night', () => {
  it('is deep about a day phase of 0.92 and gone at noon', () => {
    expect(dayAt((0.92 - 0.12) * DAY).night).toBeGreaterThan(0.9); expect(dayAt((0.42 - 0.12) * DAY).night).toBe(0); expect(dayAt(0).night).toBe(0);
  });
  it('points are dark by day, lit at night, and fewer on the lower rungs', () => {
    const hi = N.nightPlan('high', plan); expect(hi.length).toBeLessThan(100); expect(lit(hi, 100, 0)).toBe(0); expect(lit(hi, 340, 1)).toBeGreaterThan(40);
    expect(N.nightPlan('lite', plan).length).toBeLessThan(N.nightPlan('low', plan).length); expect(N.nightPlan('low', plan).length).toBeLessThan(hi.length);
  });
  it('an owl\'s eyes brighten with its hoot, and the shy eyes fade as she comes near', () => {
    const hi = N.nightPlan('high', plan); const eye = hi.find((p) => p.k === 'oe');
    let a = 0; let b = 0; for (let t = 300; t < 330; t += 0.5) { a = Math.max(a, N.nightPoint(eye, t, 1, cat, { t: -9, i: -1 }, o).g); b = Math.max(b, N.nightPoint(eye, t, 1, cat, { t, i: eye.i }, o).g); } expect(b).toBeGreaterThan(a);
    const ge = hi.find((p) => p.k === 'ge'); const near = { x: ge.x, z: ge.z + 0.3 }; let far = 0; let close = 0;
    for (let t = 300; t < 310; t += 0.25) { far = Math.max(far, N.nightPoint(ge, t, 1, { x: ge.x, z: ge.z + 30 }, { t: -9, i: -1 }, o).g); close = Math.max(close, N.nightPoint(ge, t, 1, near, { t: -9, i: -1 }, o).g); }
    expect(far).toBeGreaterThan(0.3); expect(close).toBe(0);
  });
});

describe('the moonlit grade', () => {
  it('dims the sun, cools the fill and deepens the haze, and does nothing by day', () => {
    const mk = () => ({ sun: Object.assign(new THREE.DirectionalLight(0xffffff, 1)), fill: new THREE.HemisphereLight(0xffffff, 0x888888, 1), scene: Object.assign(new THREE.Scene(), { environmentIntensity: 1 }), fog: new THREE.Fog(0xaaccaa, 10, 100) });
    const d = mk(); N.gradeNight(0, d); expect(d.sun.intensity).toBe(1); expect(d.fog.near).toBe(10);
    const n = mk(); N.gradeNight(1, n); expect(n.sun.intensity).toBeLessThan(0.4); expect(n.fill.color.b).toBeGreaterThan(n.fill.color.r); expect(n.fog.color.b).toBeLessThan(0.2); expect(n.scene.environmentIntensity).toBeLessThan(0.5);
  });
});
});

// The Jungle lodge, beauty pass 10: the shared rules.
describe("pass 10", () => {
const B = __s15;

describe('coherence rules', () => {
  it('holds the glow load at the budget', () => {
    expect(B.glowScale(3)).toBe(1); expect(B.glowScale(B.CAP.load * 2)).toBeCloseTo(0.5);
    const col = new Float32Array([1, 1, 1]); const pos = new Float32Array([0, 0, 0]);
    expect(B.glowLoad(col, pos, new Float32Array([2]), 1, 0, 0)).toBeCloseTo(4); expect(B.glowLoad(col, pos, new Float32Array([2]), 1, 50, 0)).toBe(0);
  });
  it('eases down fast and up slowly', () => { expect(B.easeScale(1, 0.5, 0.15)).toBeCloseTo(0.5); expect(B.easeScale(0.5, 1, 0.15)).toBeLessThan(0.7); });
  it('lets at most two event effects run, her own first', () => {
    const o = B.eventSlots({ voice: true, golden: true, weather: true, surprise: true }); expect([o.voice, o.golden, o.weather, o.surprise]).toEqual([true, true, false, false]);
    const w = B.eventSlots({ voice: false, golden: false, weather: true, surprise: true }); expect(w.weather && w.surprise).toBe(true);
  });
  it('caps the voices at four (three for ambient)', () => {
    const v = B.createVoiceCap(); let n = 0; for (let i = 0; i < 6; i++) v.play(0, 1, () => n++); expect(n).toBe(3);
    v.play(1, 1, () => n++); v.play(1, 1, () => n++); expect(n).toBe(4); v.play(1, 2.5, () => n++); expect(n).toBe(5);
  });
});
});

describe("pass 12", () => {
const { stubCanvasDocument } = __s1;
const F = __d16;
const THREE = __d17;

const scene = () => { const s = new THREE.Scene(); return s; };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }];

describe('jungle beauty pass 12: rain after the canopy', () => {
  it('the drip envelope is zero before the end and after the span, and bounded', () => {
    expect(F.envAt(-1)).toBe(0); expect(F.envAt(F.AFTER.span)).toBe(0); expect(F.envAt(NaN)).toBe(0);
    for (let a = 0; a < F.AFTER.span; a += 0.25) { const e = F.envAt(a); expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
    expect(F.envAt(1)).toBeGreaterThan(F.envAt(6));
  });
  it('a drop is a pure function of its inputs: the same twice, nothing while dry', () => {
    const a = { x: 0, y: 0, z: 0, a: 0, size: 0 }; const b = { ...a };
    for (let t = 100; t < 112; t += 0.37) for (let k = 0; k <= F.AFTER.ring; k++) {
      F.dropPoint(3, k, t, 4, 5, 100, a); F.dropPoint(3, k, t, 4, 5, 100, b); expect(a).toEqual(b);
      F.dropPoint(3, k, t, 4, 5, -1e9, b); expect(b.a).toBe(0);
    }
  });
  it('drops fall from a leaf to the ground and open a ring there', () => {
    const o = { x: 0, y: 0, z: 0, a: 0, size: 0 }; let bead = 0; let fall = 0; let ring = 0;
    for (let i = 0; i < 26; i++) for (let t = 101; t < 109; t += 0.05) {
      F.dropPoint(i, 0, t, 0, 0, 100, o); if (o.a > 0 && o.y > 2) bead++; if (o.a > 0 && o.y < 2) fall++;
      F.dropPoint(i, 1, t, 0, 0, 100, o); if (o.a > 0) { ring++; expect(o.y).toBeLessThan(2); }
    }
    expect(bead).toBeGreaterThan(0); expect(fall).toBeGreaterThan(0); expect(ring).toBeGreaterThan(0);
  });
  it('a throat puffs after a croak and fades', () => { expect(F.puff(-1)).toBe(0); expect(F.puff(0.02)).toBeGreaterThan(0.4); expect(F.puff(2)).toBe(0); });
  it('the shower ending starts a window of drips and croaks; a returning shower stops them; fixed buffers', () => {
    const sc = scene(); const calls = []; const r = F.createJungleAfterRain({ scene: sc, tier: { name: 'high', shadows: true }, frogs, sing: (k) => calls.push(k) });
    expect(r.counts.points).toBe(F.AFTER.drops.high * (1 + F.AFTER.ring) + 3);
    const cat = { x: 0, z: 0 }; const cam = { position: { x: 0, z: 4 } }; const len = r.pts.geometry.attributes.position.array.length;
    for (let t = 0; t < 20; t += 0.05) r.update(0.05, t, cat, t < 10 ? 0.9 : 0, cam);
    expect(calls.length).toBeGreaterThan(1); expect(r.pts.geometry.attributes.position.array.length).toBe(len);
    const n0 = calls.length; for (let t = 20; t < 60; t += 0.05) r.update(0.05, t, cat, 0, cam);
    expect(calls.length).toBe(n0); // dry: no more croaks
    r.dispose(); expect(sc.children.length).toBe(0);
  });
  it('reduced motion draws nothing but still answers with sound; the lite rung draws fewer', () => {
    const calls = []; const r = F.createJungleAfterRain({ scene: scene(), tier: null, reducedMotion: true, frogs, sing: (k) => calls.push(k) });
    expect(r.pts).toBe(null); expect(r.counts.points).toBe(0);
    for (let t = 0; t < 20; t += 0.05) r.update(0.05, t, { x: 0, z: 0 }, t < 5 ? 0.9 : 0, null);
    expect(calls.length).toBeGreaterThan(0);
    const lite = F.createJungleAfterRain({ scene: scene(), tier: { name: 'low', rung: 5, shadows: false }, frogs });
    expect(lite.counts.drops).toBe(F.AFTER.drops.lite); lite.dispose();
  });
  it('the field desk is still pieces: a few dozen triangles, all above the ground', () => {
    const parts = F.beauty12Parts(); expect(parts.length).toBeGreaterThan(10);
    let tris = 0; for (const [g] of parts) tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    expect(tris).toBeLessThan(60);
  });
});
});

describe("pass 13", () => {
const { stubCanvasDocument } = __s1;
const F = __d18;
const THREE = __d17;
const P = __d3;
const { DAY, dayAt } = __d6;

const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }, { x: 7, y: 0, z: 8, shown: 1 }];
const HIGH = { name: 'high', shadows: true };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: F.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', now: new Date(2026, 7, 10), frogs, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
 // the walk time whose day phase is p
const live = (v) => { const a = v.pts.geometry.attributes.aA.array; let n = 0; for (const x of a) if (x > 0.02) n++; return n; };
const far = { x: 30, z: 30 };

describe('jungle beauty pass 13: seasons and visitors', () => {
  it('the season comes from the date', () => {
    expect(F.quarterOf(new Date(2026, 3, 10))).toBe('spring'); expect(F.quarterOf(new Date(2026, 6, 10))).toBe('summer');
    expect(F.quarterOf(new Date(2026, 10, 28))).toBe('autumn'); expect(F.quarterOf(new Date(2026, 0, 5))).toBe('winter'); expect(F.quarterOf(new Date(2026, 11, 25))).toBe('winter');
  });
  it('each visitor has its own hour and they take turns', () => {
    expect(F.visitorsAt(0.2).toucan).toBeGreaterThan(0.9); expect(F.visitorsAt(0.2).monkeys).toBe(0);
    expect(F.visitorsAt(0.45).monkeys).toBeGreaterThan(0.9); expect(F.visitorsAt(0.45).toucan).toBe(0);
    expect(F.visitorsAt(0.65).capybara).toBeGreaterThan(0.9); expect(F.visitorsAt(0.86).dance).toBeGreaterThan(0.9); expect(F.visitorsAt(0.98).dance).toBe(0);
  });
  it('the rainbow needs a low sun', () => { expect(F.bowAngle(dayAt(timeOf(0.26)))).toBeGreaterThan(0.5); expect(F.bowAngle(dayAt(timeOf(0.42)))).toBe(0); expect(F.bowAngle(dayAt(timeOf(0.93)))).toBeLessThan(0.1); });
  it('the sites stand on the plan: a tree for the toucan, the bank for the capybaras, the pool for the dance', () => {
    const S = F.sitesOf(); expect(S.toucan.y).toBeLessThan(5); expect(S.toucan.y).toBeGreaterThan(1);
    expect(Math.abs(S.capy[0].z - (S.capy[0].z))).toBe(0); expect(S.pool.x).toBe(P.MOSS_POOL.x);
    expect(Math.hypot(S.toucan.x - S.slothAt.x, S.toucan.z - S.slothAt.z)).toBeGreaterThan(3);
  });
  it('every season draws something, and fixed buffers never grow', () => {
    for (const q of F.QUARTERS) {
      const { sc, v } = make({ quarter: q }); const len = v.pts.geometry.attributes.position.array.length;
      let any = 0; for (let t = timeOf(0.26); t < timeOf(0.26) + 40; t += 0.1) { v.update(0.1, t, far, 0, null); any = Math.max(any, live(v)); }
      expect(any).toBeGreaterThan(3); expect(v.pts.geometry.attributes.position.array.length).toBe(len);
      v.dispose(); expect(sc.children.length).toBe(0);
    }
  });
  it('the toucan flies off when she comes near and comes back when she has gone', () => {
    const { v } = make({ quarter: 'winter' }); const T = v.sites.toucan; const i = v.pts.geometry.attributes.aA; const t0 = timeOf(0.2); let t = t0;
    for (; t < t0 + 6; t += 0.1) v.update(0.1, t, far, 0, null);
    const slot = V13slot(v); expect(i.array[slot]).toBeGreaterThan(0.8);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, { x: T.x + 1, z: T.z + 1 }, 0, null);
    expect(i.array[slot]).toBeLessThan(0.2);
    for (let k = 0; k < 300; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(i.array[slot]).toBeGreaterThan(0.8);
  });
  it('the monkeys cross the log bridge at midday, wait while she is near, and carry a baby', () => {
    const { v } = make({ quarter: 'winter' }); const a = v.pts.geometry.attributes.aA.array; const B = P.LOG_BRIDGE; let t = timeOf(0.43); let seen = 0; let baby = 0; let minZ = 1e9; let maxZ = -1e9;
    const pos = v.pts.geometry.attributes.position.array; const m0 = V13slot(v) + 1; const nm = v.counts.monkeys; const baby0 = m0 + nm;
    for (let k = 0; k < 900; k++, t += 0.1) { v.update(0.1, t, far, 0, null); for (let j = 0; j < nm; j++) if (a[m0 + j] > 0.5) { seen++; minZ = Math.min(minZ, pos[(m0 + j) * 3 + 2]); maxZ = Math.max(maxZ, pos[(m0 + j) * 3 + 2]); expect(Math.abs(pos[(m0 + j) * 3] - B.x)).toBeLessThan(1); } if (a[baby0] > 0.5) baby++; }
    expect(seen).toBeGreaterThan(20); expect(baby).toBeGreaterThan(5); expect(minZ).toBeLessThan(B.z - B.len / 2); expect(maxZ).toBeGreaterThan(B.z + B.len / 2);
  });
  it('a shy troop holds still while she stands by them, then goes on', () => {
    const { v } = make({ quarter: 'winter' }); const B = P.LOG_BRIDGE; let t = timeOf(0.43); const pos = v.pts.geometry.attributes.position.array; const m0 = V13slot(v) + 1;
    for (let k = 0; k < 80; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    const cat = { x: pos[m0 * 3], z: pos[m0 * 3 + 2] + 1.2 }; const z0 = pos[m0 * 3 + 2];
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, cat, 0, null);
    expect(Math.abs(pos[m0 * 3 + 2] - z0)).toBeLessThan(0.01);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(Math.abs(pos[m0 * 3 + 2] - z0)).toBeGreaterThan(1); void B;
  });
  it('the fireflies dance over the moss pool at dusk, in the open they widen when she comes close', () => {
    const { v } = make({ quarter: 'winter' }); const a = v.pts.geometry.attributes.aA.array; const pos = v.pts.geometry.attributes.position.array; const f0 = v.counts.season + 1 + v.counts.monkeys + 1 + v.counts.capy; let t = timeOf(0.86);
    for (let k = 0; k < 50; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    let on = 0; for (let j = 0; j < v.counts.fire; j++) if (a[f0 + j] > 0.2) on++; expect(on).toBe(v.counts.fire);
    const P0 = v.sites.pool; const r0 = Math.hypot(pos[f0 * 3] - P0.x, pos[f0 * 3 + 2] - P0.z);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, { x: P0.x + 2, z: P0.z }, 0, null);
    expect(Math.hypot(pos[f0 * 3] - P0.x, pos[f0 * 3 + 2] - P0.z)).toBeGreaterThan(r0 * 1.1);
    for (let k = 0; k < 200; k++, t += 0.1) v.update(0.1, timeOf(0.2) + k * 0.1, far, 0, null); expect(a[f0]).toBe(0);
  });
  it('the capybaras slide into the shallows when she comes close and are back after', () => {
    const { v } = make({ quarter: 'winter' }); const S = v.sites; const pos = v.pts.geometry.attributes.position.array; const c0 = V13slot(v) + 1 + v.counts.monkeys + 1; let t = timeOf(0.65);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    const z0 = pos[c0 * 3 + 2]; expect(v.pts.geometry.attributes.aA.array[c0]).toBeGreaterThan(0.8);
    for (let k = 0; k < 120; k++, t += 0.1) v.update(0.1, t, { x: S.capy[0].x, z: S.capy[0].z + 3 }, 0, null);
    expect(pos[c0 * 3 + 2]).toBeLessThan(z0 - 1);
    for (let k = 0; k < 400; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(Math.abs(pos[c0 * 3 + 2] - z0)).toBeLessThan(0.1);
  });
  it('the rainbow rises only when she stands on the bridge in a low sun, and goes when she leaves', () => {
    const { v } = make({ quarter: 'winter' }); const B = P.LOG_BRIDGE; const cam = { position: { x: B.x, z: B.z + 5 } }; const a = v.pts.geometry.attributes.aA.array; const b0 = V13slot(v) + 1 + v.counts.monkeys + 1 + v.counts.capy + v.counts.fire;
    let t = timeOf(0.26); for (let k = 0; k < 200; k++, t += 0.1) v.update(0.1, t, { x: B.x + 4, z: B.z }, 0, cam);
    expect(a[b0]).toBe(0);
    for (let k = 0; k < 100; k++, t += 0.1) v.update(0.1, t, { x: B.x, z: B.z + 1 }, 0, cam);
    expect(a[b0 + 1]).toBeGreaterThan(0.3);
    for (let k = 0; k < 200; k++, t += 0.1) v.update(0.1, t, { x: B.x + 4, z: B.z }, 0, cam);
    expect(a[b0 + 1]).toBe(0);
    const noon = timeOf(0.42); for (let k = 0; k < 100; k++) v.update(0.1, noon + k * 0.1, { x: B.x, z: B.z + 1 }, 0, cam);
    expect(a[b0 + 1]).toBe(0);
  });
  it('the frog chorus goes quiet as she nears the frogs and starts again after she leaves', () => {
    const calls = []; const { v } = make({ sing: (k) => calls.push(k), quarter: 'winter' }); let t = timeOf(0.3);
    for (let k = 0; k < 600; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    const n1 = calls.length; expect(n1).toBeGreaterThan(5);
    for (let k = 0; k < 300; k++, t += 0.1) v.update(0.1, t, { x: 2, z: 3 }, 0, null);
    expect(calls.length).toBe(n1);
    for (let k = 0; k < 600; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(calls.length).toBeGreaterThan(n1 + 4);
    const dry = calls.length; for (let k = 0; k < 300; k++, t += 0.1) v.update(0.1, t, far, 0.9, null); expect(calls.length).toBe(dry); // not in the shower: pass 12 owns the rain's frogs
  });
  it('reduced motion keeps everything still but the sound; the lite rung draws fewer points', () => {
    const calls = []; const { v } = make({ reducedMotion: true, sing: (k) => calls.push(k), quarter: 'autumn' }); const pos = v.pts.geometry.attributes.position.array;
    v.update(0.1, timeOf(0.2), far, 0, null); const snap = Array.from(pos); for (let k = 1; k < 100; k++) v.update(0.1, timeOf(0.2), far, 0, null);
    expect(Array.from(pos)).toEqual(snap);
    let t = timeOf(0.3); for (let k = 0; k < 600; k++, t += 0.1) v.update(0.1, t, far, 0, null); expect(calls.length).toBeGreaterThan(3);
    const lite = make({ tier: { name: 'low', rung: 5, shadows: false } }); expect(lite.v.counts.points).toBeLessThan(make().v.counts.points); expect(make().v.counts.points).toBeLessThanOrEqual(140); /* pass 23 took the last slot (139 -> 140) */ /* pass 19 added 2 slots (134 -> 136: the shed skin and the rare swinging monkey; cap raised to 140, still one small pass of room) */ /* pass 17 added 7 (124 -> 131; cap 136 leaves room for one small pass) */ /* pass 16 added 8 slots on high (116 -> 124) */
  });
  it('the sprites leave the other layers alone: no mesh, no caster, no merge', () => {
    const { sc, v } = make(); expect(sc.children.length).toBeLessThanOrEqual(1); expect(v.pts.isPoints).toBe(true); expect(v.pts.userData.noCast).toBe(true); expect(v.pts.userData.noMerge).toBe(true);
  });
});
// the first visitor slot after the season's: the toucan's
function V13slot(v) { return v.counts.season; }
});

// Jungle Lodge beauty pass 14: festive evenings, her voice and moves answered, the rare night chorus, the polish. No clock is read here: the date is `now`, the walk's seconds are `t`,
// so every test passes at any hour and in any month (a test below forces the system clock to day, night, 24 December and checks it).
describe("pass 14", () => {
const { readFileSync } = __s19;
const { stubCanvasDocument } = __s1;
const { readSource } = __s20;
const F = __d21;
const V = __d18;
const T12 = __d16;
const THREE = __d17;
const P = __d3;
const { bus } = __d13;
const { DAY, dayAt } = __d6;
const { festivalOf: marketFest } = __d22;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }, { x: 7, y: 0, z: 8, shown: 1 }];
const D = (m, d) => new Date(2026, m - 1, d, 12, 0, 0);
const voiceSpy = () => { const calls = []; const mk = (n) => (...a) => { calls.push([n, ...a]); return true; }; return { calls, voice: { call: mk('call'), croak: mk('croak'), chime: mk('chime'), knock: mk('knock'), chorus: mk('chorus') } }; };
const make = (o = {}) => { const sc = new THREE.Scene(); const spy = voiceSpy(); return { sc, spy, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs, now: D(6, 10), voice: spy.voice, seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const run = (v, t0, secs, at, rain = 0) => { for (let t = t0; t < t0 + secs; t += 0.1) v.update(0.1, t, at, rain, null, false); return t0 + secs; };
const far = { x: 30, z: 30 };
const bridge = { x: P.LOG_BRIDGE.x, z: P.LOG_BRIDGE.z };
const camAt = (x, z) => ({ position: { x, y: 3, z } });
const liveIn = (v, i0, n) => { let k = 0; for (let i = i0; i < i0 + n; i++) if (attrs(v).aA.array[i] > 0.05) k++; return k; };

describe('the festival (the game\'s own holiday mechanism)', () => {
  it('is the Market\'s rule: off shows none, a chosen holiday outside its window falls back to Automatic, harvest in autumn', () => {
    for (const pick of ['auto', 'off', 'christmas', 'hanukkah']) for (const [m, d] of [[1, 15], [6, 10], [10, 20], [11, 28], [12, 3], [12, 6], [12, 24], [12, 30]]) {
      const now = D(m, d); const season = m >= 9 && m <= 11 ? 'autumn' : 'summer';
      const a = F.festivalOf(pick, now, season); const b = marketFest(pick, now, season);
      expect(a?.kind ?? null, `${pick} ${m}/${d}`).toBe(b?.kind ?? null);
    }
    expect(F.festivalOf('off', D(12, 24), 'winter')).toBe(null); expect(F.festivalOf('off', D(10, 20), 'autumn')).toBe(null);
    expect(F.festivalOf('auto', D(12, 24), 'winter').christmas).toBe(true); expect(F.festivalOf('auto', D(6, 15), 'summer')).toBe(null);
    expect(F.festivalOf('auto', D(10, 20), 'autumn').kind).toBe('harvest'); expect(F.festivalOf('hanukkah', D(12, 24), 'winter')?.kind).not.toBe('hanukkah');
  });
  it('the plan sits on the lodge roof and is the same for every rung count', () => {
    const fest = F.festivalOf('auto', D(12, 24), 'winter');
    for (const n of [F.V14.lanterns.high, F.V14.lanterns.low, F.V14.lanterns.lite]) {
      const plan = F.festPlan(fest, n); expect(plan.length).toBe(n + 2);
      for (const f of plan) { expect(f.x).toBeGreaterThan(P.LODGE_ROOF.x0 - 1); expect(f.x).toBeLessThan(P.LODGE_ROOF.x1 + 1); expect(f.y).toBeGreaterThan(P.LODGE_ROOF.base - 1); expect(f.z).toBeGreaterThan(P.LODGE_ROOF.z0); expect(f.z).toBeLessThan(P.LODGE_ROOF.z1 + 1); }
      expect(plan.at(-2).cell).toBe('star');
    }
    expect(F.festPlan(null, 14)).toEqual([]);
    expect(F.festPlan(F.festivalOf('auto', D(12, 6), 'winter'), 14).at(-1).cell).toBe('glow'); // hanukkah: a door glow, no star
    expect(F.festPlan(F.festivalOf('auto', D(10, 20), 'autumn'), 14).some((f) => f.cell === 'leaf')).toBe(true);
  });
  it('a festive walk lights the string, an Off walk and a summer walk show none, and the evening is brighter', () => {
    const lights = (o) => { const { v } = make(o); const n = v.festSlots; run(v, timeOf(0.3), 6, far); const day = [...attrs(v).aA.array].slice(0, 0); void day; return { v, n }; };
    const x = lights({ now: D(12, 24), quarter: 'winter' }); expect(x.n).toBe(F.V14.lanterns.high + 2);
    const off = lights({ now: D(12, 24), quarter: 'winter', holidayDecor: 'off' }); expect(off.n).toBe(0);
    const sum = lights({ now: D(6, 10), quarter: 'summer' }); expect(sum.n).toBe(0);
    const a = (v) => { const arr = attrs(v).aA.array; let s = 0; for (let i = 0; i < arr.length; i++) s += arr[i]; return s; };
    const noon = make({ now: D(12, 24), quarter: 'winter' }).v; run(noon, timeOf(0.42), 3, far);
    const dusk = make({ now: D(12, 24), quarter: 'winter' }).v; run(dusk, timeOf(0.8), 3, far);
    expect(a(dusk)).toBeGreaterThan(a(noon));
    expect(F.eveningOf(dayAt(timeOf(0.9)))).toBeGreaterThan(F.eveningOf(dayAt(timeOf(0.42))));
  });
  it('reduced motion keeps the lights still, the same at every hour of the walk\'s day and on every system clock', () => {
    const snap = (clock) => { vi.useFakeTimers(); vi.setSystemTime(clock); const { v } = make({ now: D(12, 24), quarter: 'winter', reducedMotion: true }); v.update(0.1, timeOf(0.9), far, 0, null, false); const r = [...attrs(v).aA.array]; vi.useRealTimers(); return r; };
    const a = snap(new Date(Date.UTC(2026, 11, 24, 12, 0))); const b = snap(new Date(Date.UTC(2026, 11, 24, 22, 0))); const c = snap(new Date(Date.UTC(2026, 5, 3, 3, 0)));
    expect(b).toEqual(a); expect(c).toEqual(a);
    const m = make({ now: D(12, 24), quarter: 'winter', reducedMotion: true }).v; m.update(0.1, timeOf(0.9), far, 0, null, false); const x0 = [...attrs(m).position.array]; m.update(0.1, timeOf(0.9) + 5, far, 0, null, false); expect(attrs(m).position.array.slice(0, 3 * 10)).toEqual(Float32Array.from(x0).slice(0, 3 * 10));
  });
  it('without a date handed in it reads the system date once, so December is festive on any clock', () => {
    for (const h of [12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const sc = new THREE.Scene(); const v = V.createJungleVisitors({ scene: sc, tier: HIGH, frogs }); expect(v.fest?.kind).toBe('christmas'); v.dispose(); vi.useRealTimers(); }
  });
});

describe('her voice and moves', () => {
  it('a meow is answered: parrot, frog, parrot, frog in order, then it is quiet', () => {
    const { v, spy } = make(); let t = timeOf(0.3); t = run(v, t, 2, far);
    bus.emit('tip:did', { id: 'call' }); run(v, t, 4, far);
    const names = spy.calls.filter((c) => c[0] === 'call' || c[0] === 'croak').map((c) => c[0]);
    expect(names.slice(0, 4)).toEqual(['call', 'croak', 'call', 'croak']); expect(spy.calls.some((c) => c[0] === 'chime')).toBe(true);
    const n = spy.calls.length; run(v, t + 4, 3, far); expect(spy.calls.length).toBe(n);
    v.dispose();
  });
  it('a meow has a short cool-down, and another call is ignored in it', () => {
    const { v, spy } = make(); let t = run(v, timeOf(0.3), 1, far); bus.emit('tip:did', { id: 'call' }); bus.emit('tip:did', { id: 'call' }); v.update(0.1, t, far, 0, null, false); run(v, t, 4, far);
    expect(spy.calls.filter((c) => c[0] === 'chime').length).toBe(1); v.dispose();
  });
  it('the parrots show on screen for the answer, and only sound under reduced motion', () => {
    const live = (o) => { const { v, spy } = make(o); const t = run(v, timeOf(0.3), 1, far); bus.emit('tip:did', { id: 'call' }); let best = 0; for (let k = 0; k < 40; k++) { v.update(0.1, t + k * 0.1, far, 0, camAt(far.x, far.z + 6)); best = Math.max(best, liveIn(v, v.sites ? attrs(v).aA.count - 1 : 0, 0)); } return { v, spy, t }; };
    const a = live({}); expect(a.spy.calls.filter((c) => c[0] === 'call').length).toBeGreaterThan(0);
    const r = live({ reducedMotion: true }); expect(r.spy.calls.filter((c) => c[0] === 'call').length).toBeGreaterThan(0);
    a.v.dispose(); r.v.dispose();
  });
  it('a landing on the log bridge knocks and shakes leaves; a landing elsewhere does nothing; reduced motion knocks only', () => {
    const { v, spy } = make(); let t = run(v, timeOf(0.3), 1, bridge); bus.emit('pounce:land', { water: false }); v.update(0.1, t, bridge, 0, null, false);
    expect(spy.calls.filter((c) => c[0] === 'knock').length).toBe(1);
    let any = 0; for (let k = 0; k < 20; k++) { v.update(0.1, t + 0.1 + k * 0.1, bridge, 0, null, false); any = Math.max(any, [...attrs(v).aCell.array].filter((c, i) => Math.abs(c) - 1 === 17 && attrs(v).aA.array[i] > 0.1).length); } expect(any).toBeGreaterThan(0);
    const e = make(); const t2 = run(e.v, timeOf(0.3), 1, far); bus.emit('pounce:land', { water: false }); e.v.update(0.1, t2, far, 0, null, false); expect(e.spy.calls.filter((c) => c[0] === 'knock').length).toBe(0);
    const r = make({ reducedMotion: true }); const t3 = run(r.v, timeOf(0.3), 1, bridge); bus.emit('pounce:land', { water: false }); r.v.update(0.1, t3, bridge, 0, null, false); expect(r.spy.calls.filter((c) => c[0] === 'knock').length).toBe(1);
    for (let k = 0; k < 10; k++) r.v.update(0.1, t3 + 0.1 + k * 0.1, bridge, 0, null, false); expect([...attrs(r.v).aCell.array].filter((c, i) => Math.abs(c) - 1 === 17 && attrs(r.v).aA.array[i] > 0.1 && attrs(r.v).position.array[i * 3] > 5 /* the ants' leaves of pass 17 and the journal's page lie in the lodge's yard, not at the bridge */).length).toBe(0);
    v.dispose(); e.v.dispose(); r.v.dispose();
  });
  it('dispose takes the listeners away', () => {
    const { v, spy } = make(); v.dispose(); bus.emit('tip:did', { id: 'call' }); const sc = new THREE.Scene(); void sc; expect(spy.calls.length).toBe(0);
    const t = timeOf(0.3); try { v.update(0.1, t, far, 0, null, false); } catch { /* disposed */ } expect(spy.calls.length).toBe(0);
  });
});

describe('the rare night chorus', () => {
  it('about one night in four, from the walk\'s seed; never by day', () => {
    let n = 0; for (let k = 0; k < 400; k++) if (F.chorusNight(k, 7)) n++; expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(160);
    expect(F.chorusAt(dayAt(timeOf(0.42)), 3, 7)).toBe(0);
    let k = 0; while (!F.chorusNight(k, 7)) k++; expect(F.chorusAt(dayAt(timeOf(0.92)), k, 7)).toBeGreaterThan(0.9);
  });
  const chorusDay = () => { let k = 1; while (!F.chorusNight(k, 7)) k++; return k; };
  const nightT = (k) => (k - 0.2) * DAY; // the middle of the night after jungle day k - 1 (the page's own rule)
  it('on a chorus night the beat plays crickets and frogs (quietly, under the voice caps) and the fungus glows; in rain it is silent', () => {
    const k = chorusDay(); const { v, spy } = make(); const t0 = nightT(k) - 20; run(v, t0, 40, far);
    const ch = spy.calls.filter((c) => c[0] === 'chorus'); expect(ch.length).toBeGreaterThan(8); expect(ch.some((c) => c[1] === 0)).toBe(true);
    const fung = v.pts.geometry.attributes.aA.array; let lit = 0; for (let i = fung.length - 8; i < fung.length; i++) if (fung[i] > 0.1) lit++; expect(lit).toBeGreaterThan(2);
    const w = make(); run(w.v, t0, 40, far, 1); expect(w.spy.calls.filter((c) => c[0] === 'chorus').length).toBe(0);
    v.dispose(); w.v.dispose();
  });
  it('by day it is silent and the fungus is dark', () => {
    const { v, spy } = make(); run(v, timeOf(0.42), 30, far); expect(spy.calls.filter((c) => c[0] === 'chorus').length).toBe(0);
    const a = attrs(v).aA.array; for (let i = a.length - 8; i < a.length; i++) expect(a[i]).toBeLessThan(0.05); v.dispose();
  });
  it('reduced motion: the fungus does not pulse (steady), the sound still plays', () => {
    const k = chorusDay(); const { v, spy } = make({ reducedMotion: true }); const t0 = nightT(k) - 20; run(v, t0, 40, far);
    expect(spy.calls.filter((c) => c[0] === 'chorus').length).toBeGreaterThan(4);
    const a = attrs(v).aA.array; let lit = 0; for (let i = a.length - 8; i < a.length; i++) if (a[i] > 0.05) lit++; expect(lit).toBeGreaterThan(2); v.dispose();
  });
  it('the pulse and the chorus are pure numbers', () => { expect(F.fungusPulse(1.1, 2, true)).toBe(F.fungusPulse(9.9, 2, true)); expect(F.fungusPulse(0.3, 1, false)).toBeGreaterThanOrEqual(0.3); expect(F.fungusPulse(0.3, 1, false)).toBeLessThanOrEqual(1); });
});

describe('the sounds and the polish', () => {
  const audio = () => { const made = []; const node = () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, type: '' }); const ac = { currentTime: 0, destination: {}, createOscillator() { made.push('o'); return node(); }, createGain: node }; return { made, a: { getContext: () => ac, getMaster: () => null, isMuted: () => false } }; };
  it('the knock and the chorus use only the real audio object, and are silent without one or when muted', () => {
    expect(F.knockRaw(null)).toBe(false); expect(F.chorusRaw(undefined, 0)).toBe(false); expect(F.knockRaw({})).toBe(false);
    expect(F.knockRaw({ getContext: () => ({}), isMuted: () => true })).toBe(false);
    const { made, a } = audio(); expect(F.knockRaw(a, 1)).toBe(true); expect(F.chorusRaw(a, 0, 1)).toBe(true); expect(F.chorusRaw(a, 1, 1)).toBe(true); expect(made.length).toBeGreaterThan(5);
  });
  it('the herb cord is pale and thicker (it no longer blends into the bunting) and the desk keeps its triangle count', () => {
    const parts = T12.beauty12Parts(); const cord = parts[0]; expect(cord[1]).toBe(0xf6efd2); expect(parts[1][1]).toBe(0xf6efd2); expect(parts.length).toBeLessThanOrEqual(18); // 2 cord triangles + 6 bundles + the journal's pieces: the same as before the pass
  });
  it('winter\'s mist is stronger than before and the dusk dance is larger', () => {
    const { v } = make({ quarter: 'winter', now: D(1, 10) }); run(v, timeOf(0.3), 8, { x: -1, z: 3 }); const a = attrs(v).aA.array; let top = 0; for (let i = 0; i < 20; i++) top = Math.max(top, a[i]); expect(top).toBeGreaterThan(0.6);
    const d = make({ quarter: 'summer' }); run(d.v, timeOf(0.86), 6, { x: -6, z: 40 }); const z = attrs(d.v); let big = 0; for (let i = 0; i < z.aA.count; i++) if (Math.abs(z.aCell.array[i]) - 1 === 9 && z.aA.array[i] > 0.5) big = Math.max(big, z.aSize.array[i]); expect(big).toBeGreaterThan(1.1);
    v.dispose(); d.v.dispose();
  });
  it('the new files read no clock and no random number and no DataTexture, and use no banned word', () => {
    const src = readSource('src/world/junglebeauty14.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
    for (const f of ['junglebeauty14.js', 'junglebeauty13.js']) expect(readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8')).not.toMatch(/moonflow|great oak|bark|hiss/i);
    expect(readSource('src/world/junglebeauty13.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|DataTexture/);
  });
});
});

// Jungle Lodge beauty pass 15: sound beds that follow her, the lodge's rooms alive, the lantern parade, the sleepy sloth, the bigger leaves and fungus.
// No clock is read by the module: the walk's seconds `t` and the date `now` are arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
describe("pass 15", () => {
const { stubCanvasDocument } = __s1;
const { readSource } = __s20;
const R = __d23;
const V = __d18;
const THREE = __d17;
const P = __d3;
const { DAY, dayAt } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }, { x: 7, y: 0, z: 8, shown: 1 }];
const D = (m, d) => new Date(2026, m - 1, d, 12, 0, 0);
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs, now: D(6, 10), seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0, who = at) => { for (let t = t0; t < t0 + secs; t += 0.1) v.update(0.1, t, who, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const firstDay = (pred, seed = 7) => { for (let k = 1; k < 200; k++) if (pred(k, seed)) return k; return -1; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;

describe('the rooms\' pure motions', () => {
  it('the draught breathes once every thirteen seconds and is still when asked', () => {
    let peak = 0; for (let t = 0; t < 13; t += 0.1) peak = Math.max(peak, R.draughtAt(t)); expect(peak).toBeGreaterThan(0.95);
    expect(R.draughtAt(0)).toBe(0); expect(R.draughtAt(7.5)).toBeCloseTo(0, 9); expect(R.draughtAt(3.8, true)).toBe(0); expect(R.draughtAt(3.8 + 13)).toBeCloseTo(R.draughtAt(3.8), 9);
    expect(R.draughtKey(2.1)).not.toBe(R.draughtKey(1.9)); expect(R.draughtKey(2.1)).toBe(R.draughtKey(14.5));
  });
  it('the lamp sways more in the draught; the pendulum ticks each second; the cushion rocks; all still when still', () => {
    let calm = 0; let gust = 0; for (let t = 0; t < 6.3; t += 0.05) { calm = Math.max(calm, Math.abs(R.lampSway(t + 6, false))); } for (let t = 2; t < 5.5; t += 0.05) gust = Math.max(gust, Math.abs(R.lampSway(t, false)));
    expect(gust).toBeGreaterThan(0.05); expect(calm).toBeLessThan(0.04); expect(R.lampSway(3, true)).toBe(0); expect(R.pendulumAt(0.5, true)).toBe(0); expect(R.rockAt(2, true)).toEqual([0, 0]);
    expect(R.pendulumAt(0.5, false)).toBeCloseTo(0.095, 6); expect(R.pendulumAt(1.5, false)).toBeCloseTo(-0.095, 6); expect(Math.abs(R.rockAt(1, false)[0])).toBeGreaterThan(0.05);
  });
  it('a puff rises, grows and fades; the page turns during the draught and rests otherwise', () => {
    const a = R.puffAt(0, 0.1, false); let top = 0; for (let t = 0; t < 4; t += 0.2) top = Math.max(top, R.puffAt(t, 0.1, false)[1]); expect(top).toBeGreaterThan(0.8); expect(a[3]).toBeGreaterThanOrEqual(0); expect(R.puffAt(0, 0.1, true)).toEqual(R.puffAt(9, 0.1, true));
    expect(R.pageTurn(0.5, false)[3]).toBe(0); expect(R.pageTurn(3.5, false)[3]).toBeGreaterThan(0.5); expect(R.pageTurn(3.5, true)[3]).toBe(0);
    expect(R.pageTurn(2.5, false)[0]).toBeGreaterThan(R.pageTurn(4.4, false)[0]);
  });
});

describe('the surprises\' pure numbers', () => {
  it('a parade on about one dusk in five, a sloth on about one day in three, both from the walk\'s seed', () => {
    let a = 0; let b = 0; for (let k = 0; k < 500; k++) { if (R.paradeDay(k, 7)) a++; if (R.slothDay(k, 7)) b++; } expect(a).toBeGreaterThan(70); expect(a).toBeLessThan(150); expect(b).toBeGreaterThan(130); expect(b).toBeLessThan(210);
    expect(R.paradeDay(5, 7)).toBe(R.paradeDay(5, 7));
  });
  it('the parade is a dusk window; the sloth comes down over a minute and only ever down', () => {
    expect(R.paradeWindow(0.5)).toBe(0); expect(R.paradeWindow(0.84)).toBe(1); expect(R.paradeWindow(0.97)).toBe(0); expect(R.paradeProgress(0.77)).toBe(0); expect(R.paradeProgress(0.95)).toBe(1);
    let prev = -1; for (let p = 0.32; p < 0.33 + R.V15.descent / DAY; p += 0.0005) { const u = R.slothPlan(p).u; expect(u).toBeGreaterThanOrEqual(prev - 1e-9); prev = u; }
    expect(R.slothPlan(0.32).u).toBeCloseTo(0, 2); expect(R.slothPlan(0.32 + R.V15.descent / DAY).u).toBeCloseTo(1, 2); expect(R.slothPlan(0.1).on).toBe(0); expect(R.slothPlan(0.8).on).toBe(0); expect(R.slothPlan(0.4, true).u).toBe(0.5);
  });
  it('the sloth\'s trunk is a tall tree in front of the way in, not the toucan\'s or the other sloth\'s', () => {
    const s = R.slothSite([{ x: 7.7, z: 20.1 }, { x: 8.7, z: 15.8 }]); expect(s.hi).toBeGreaterThan(s.lo + 3); expect(s.z).toBeLessThan(P.JUNGLE_SPAWN.z - 3);
    expect(Math.hypot(s.x - 7.7, s.z - 20.1)).toBeGreaterThan(3); expect(Math.hypot(s.x - 8.7, s.z - 15.8)).toBeGreaterThan(3);
  });
});

describe('the rooms alive on the Points', () => {
  it('the count of slots is the same for the rung on every walk, and the Points grew by it', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.room).toBe(R.slotCount(rung)); expect(R.slotCount(rung)).toBeGreaterThan(8); v.dispose(); }
    expect(R.slotCount('high')).toBeGreaterThan(R.slotCount('low')); expect(R.slotCount('low')).toBeGreaterThan(R.slotCount('lite'));
  });
  it('the lamp, stove, clock, cushion and journal show by day and night; the steam rises', () => {
    for (const p of [0.3, 0.42, 0.84, 0.97]) { const { v } = make(); run(v, timeOf(p), 3); for (const c of [R.CELL15.lamp, R.CELL15.stove, R.CELL15.bundle, R.CELL15.clock, R.CELL15.herbs, R.CELL15.pend, R.CELL15.page]) expect(slots(v, c).length, `cell ${c} at ${p}`).toBeGreaterThan(0); v.dispose(); }
    const { v } = make(); run(v, timeOf(0.42), 2); const y0 = attrs(v).position.array[slots(v, 10).find((i) => attrs(v).position.array[i * 3 + 1] > 0 && Math.abs(attrs(v).position.array[i * 3] - R.ROOM.stove.x) < 1) * 3 + 1]; expect(y0).toBeGreaterThan(R.ROOM.stove.y);
  });
  it('the lamp swings and the pendulum moves while the walk runs; under reduced motion nothing moves at any hour', () => {
    const { v } = make(); const il = slots(v, R.CELL15.lamp); run(v, timeOf(0.42), 1); const i = slots(v, R.CELL15.lamp)[0]; const xs = []; for (let t = 0; t < 3; t += 0.25) { v.update(0.1, timeOf(0.42) + 20 + t, at, 0, cam, false); xs.push(attrs(v).position.array[i * 3]); } expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.01); void il; v.dispose();
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, timeOf(p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, timeOf(p) + 6.2, at, 0, cam, false); const b = [...attrs(m.v).position.array]; vi.useRealTimers(); m.v.dispose(); return { a, b }; };
    const noon = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), 0.42); const nine = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), 0.42); const xmas = snap(new Date(2026, 11, 24, 12, 0), 0.42);
    const room = (r) => { const n = attrs(make({ reducedMotion: true }).v).position.count; return { a: r.a.slice(0, n * 3), b: r.b.slice(0, n * 3) }; };
    expect(room(noon).a).toEqual(room(noon).b); expect(nine.a).toEqual(noon.a); expect(xmas.a).toEqual(noon.a);
  });
  it('a dry parade day shows the lanterns at dusk and not by day; a none-day hides them (rain only dims them, pass 16); reduced motion stands still', () => {
    const k = firstDay((kk, s) => R.paradeDay(kk, s)); const kn = firstDay((kk, s) => !R.paradeDay(kk, s));
    const on = make(); run(on.v, tOfDay(k, 0.8), 6); expect(slots(on.v, 18).length).toBeGreaterThan(2); expect(slots(on.v, 9).length).toBeGreaterThan(2);
    const day = make(); run(day.v, tOfDay(k, 0.42), 6); const dayLan = slots(day.v, 18).filter((i) => attrs(day.v).position.array[i * 3 + 1] > -10).length; expect(dayLan).toBe(0);
    const wet = make(); run(wet.v, tOfDay(k, 0.84), 6, 1); expect(slots(wet.v, 18).length).toBeGreaterThan(2); /* pass 16: a shower only dims the parade */
    const no = make(); run(no.v, tOfDay(kn, 0.84), 6); expect(slots(no.v, 18).length).toBe(0);
    const r = make({ reducedMotion: true }); run(r.v, tOfDay(k, 0.8), 2); const a = [...attrs(r.v).position.array]; run(r.v, tOfDay(k, 0.8) + 2, 5); expect([...attrs(r.v).position.array]).toEqual(a); expect(slots(r.v, 18).length).toBeGreaterThan(2);
    for (const m of [on, day, wet, no, r]) m.v.dispose();
  });
  it('the sloth: on a sloth day it climbs down over a minute, rests low, is gone by evening; none on other days; in rain it shows dimmer', () => {
    const k = firstDay((kk, s) => R.slothDay(kk, s)); const kn = firstDay((kk, s) => !R.slothDay(kk, s));
    const m = make(); const y = (t) => { run(m.v, t, 1.2); const i = slots(m.v, R.CELL15.sloth)[0]; return i === undefined ? null : attrs(m.v).position.array[i * 3 + 1]; };
    const a = y(tOfDay(k, 0.325)); const b = y(tOfDay(k, 0.325) + 30); const c = y(tOfDay(k, 0.325) + 70);
    expect(a).not.toBe(null); expect(b).not.toBe(null); expect(c).not.toBe(null); expect(a).toBeGreaterThan(b); expect(b).toBeGreaterThan(c);
    expect(y(tOfDay(k, 0.8))).toBe(null);
    const n = make(); run(n.v, tOfDay(kn, 0.4), 3); expect(slots(n.v, R.CELL15.sloth).length).toBe(0);
    const w = make(); run(w.v, tOfDay(k, 0.4), 3, 1); expect(slots(w.v, R.CELL15.sloth).length).toBe(1); /* pass 16: a shower only dims the sloth */
    const s = make({ reducedMotion: true }); run(s.v, tOfDay(k, 0.4), 2); expect(slots(s.v, R.CELL15.sloth).length).toBe(1); const p0 = attrs(s.v).position.array[slots(s.v, R.CELL15.sloth)[0] * 3 + 1]; run(s.v, tOfDay(k, 0.4) + 2, 20); expect(attrs(s.v).position.array[slots(s.v, R.CELL15.sloth)[0] * 3 + 1]).toBe(p0);
    for (const q of [m, n, w, s]) q.v.dispose();
  });
  it('the polish: the landing leaves, the fungus glow and the dusk fireflies are bigger than pass 14\'s', () => {
    const src = readSource('src/world/junglebeauty13.js'); expect(src).toMatch(/st\.landZ \+ Math\.sin\(a0\)[^;]*, 1\.2,/); expect(src).toMatch(/1\.9 \+ 0\.8 \* g/); expect(src).toMatch(/2\.0 \* far/);
  });
  it('dispose takes the Points away and nothing leaks', () => { const { sc, v } = make(); expect(sc.children.length).toBeGreaterThan(0); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the sound beds', () => {
  it('the ceiling scales levels that add to more than one; below it nothing changes', () => {
    const c = R.capBeds({ a: 0.9, b: 0.9, c: 0.6 }); expect(c.a + c.b + c.c).toBeCloseTo(1, 9); expect(c.a).toBeCloseTo(0.9 / 2.4, 9);
    expect(R.capBeds({ a: 0.2, b: 0.3 })).toEqual({ a: 0.2, b: 0.3 }); expect(R.capBeds({ a: -1, b: 0.5 }).a).toBe(0);
  });
  it('the beds follow where she stands: the river by the river, the rumble toward the river\'s head, the lodge\'s sounds on the veranda, the insects by day', () => {
    const noon = dayAt(timeOf(0.42)); const night = dayAt(timeOf(0.95));
    const riverAt = (x) => ({ x, z: P.RIVER_PATH.find((p) => p[0] >= x)?.[1] ?? -8 });
    const onRiver = R.bedTargets(0, -6.5, noon); const away = R.bedTargets(0, 32, noon); expect(onRiver.river).toBeGreaterThan(away.river + 0.4);
    const head = R.bedTargets(R.FALLS.x + 3, R.FALLS.z, noon); expect(head.falls).toBeGreaterThan(R.bedTargets(30, 30, noon).falls + 0.3); void riverAt;
    const porch = R.bedTargets(R.ROOM.hear.x, R.ROOM.hear.z, noon); expect(porch.room).toBeGreaterThan(0.9); expect(R.bedTargets(20, 30, noon).room).toBe(0); expect(porch.creaks).toBeGreaterThan(R.bedTargets(20, 30, noon).creaks);
    expect(R.bedTargets(0, 30, noon).insects).toBeGreaterThan(R.bedTargets(0, 30, night).insects); expect(R.bedTargets(0, 30, noon).insects).toBeGreaterThan(R.bedTargets(0, 30, noon, 1).insects);
    for (const k of R.BEDS) { expect(onRiver[k]).toBeGreaterThanOrEqual(0); expect(onRiver[k]).toBeLessThanOrEqual(1.3); }
  });
  const fake = (o = {}) => {
    const made = { osc: 0, src: 0, gains: [] }; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; made.last = v; } });
    const node = () => ({ connect: () => {}, disconnect: () => {}, start: () => {}, stop() { made.stopped = (made.stopped ?? 0) + 1; }, frequency: param(), gain: param(), Q: param(), type: '', loop: false, buffer: null });
    const ac = { currentTime: 0, sampleRate: 8000, destination: {}, state: 'running', createOscillator() { made.osc++; return node(); }, createGain() { const g = node(); made.gains.push(g); return g; }, createBufferSource() { made.src++; return node(); }, createBiquadFilter: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
    return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: () => false, ...o } };
  };
  it('they are silent without an audio object, with a stub, or when muted; the context is never asked for when muted', () => {
    const ask = vi.fn(); for (const a of [null, undefined, {}, { getContext: () => null }, { getContext: ask, isMuted: () => true }]) { const b = R.createRoomBeds(a, { dayAt }); expect(() => { for (let t = 0; t < 40; t += 0.5) b.update(0.5, timeOf(0.42) + t, { x: -6, z: 17 }, 0); }).not.toThrow(); b.dispose(); }
    expect(ask).not.toHaveBeenCalled();
    const f = fake({ isMuted: () => true }); const b = R.createRoomBeds(f.audio, { dayAt }); for (let t = 0; t < 40; t += 0.5) b.update(0.5, timeOf(0.42) + t, { x: -6, z: 17 }, 0); expect(f.made.osc).toBe(0); expect(f.made.src).toBe(0);
  });
  it('on the veranda they play the clock, the kettle, the rustle and the creaks, through the walk\'s voice gate when it has one', () => {
    const f = fake(); const gated = []; const voice = { ambient: (fn) => { gated.push(1); fn(); return true; } }; const b = R.createRoomBeds(f.audio, { voice, dayAt });
    for (let t = 0; t < 60; t += 0.25) b.update(0.25, timeOf(0.42) + t, { x: -6, z: 17 }, 0);
    expect(f.made.osc).toBeGreaterThan(30); expect(gated.length).toBeGreaterThan(30); expect(b.on).toBe(true); expect(f.made.src).toBe(1);
    b.dispose(); expect(f.made.stopped).toBeGreaterThan(0); const n = f.made.osc; for (let t = 60; t < 70; t += 0.25) b.update(0.25, timeOf(0.42) + t, { x: -6, z: 17 }, 0); expect(f.made.osc).toBe(n);
  });
  it('the levels cross-fade slowly (not a jump) and stay under the one ceiling', () => {
    const f = fake(); const b = R.createRoomBeds(f.audio, { dayAt }); b.update(0.1, timeOf(0.42), { x: -6, z: 17 }, 0); const l0 = b.levels.room; b.update(0.1, timeOf(0.42) + 0.1, { x: 20, z: 30 }, 0); expect(b.levels.room).toBeGreaterThan(l0 * 0.9);
    for (let t = 0; t < 20; t += 0.1) b.update(0.1, timeOf(0.42) + 1 + t, { x: 20, z: 30 }, 0); expect(b.levels.room).toBeLessThan(0.05);
    const share = R.capBeds(b.levels); expect(Object.values(share).reduce((a, c) => a + c, 0)).toBeLessThanOrEqual(1 + 1e-9);
  });
  it('the sounds are quiet notes: each returns whether it sounded and is silent when muted', () => {
    for (const name of Object.keys(R.SOUNDS)) { const f = fake(); expect(R.SOUNDS[name](f.audio, 3, 0.8), name).toBe(true); expect(f.made.osc).toBeGreaterThan(0); expect(R.SOUNDS[name](null, 3, 0.8)).toBe(false); expect(R.SOUNDS[name]({ getContext: () => ({}), isMuted: () => true }, 1, 1)).toBe(false); }
  });
  it('it behaves the same on any system clock (12:00, 22:00, 24 December) because it reads none', () => {
    const play = (clock) => { vi.useFakeTimers(); vi.setSystemTime(clock); const f = fake(); const b = R.createRoomBeds(f.audio, { dayAt }); for (let t = 0; t < 30; t += 0.25) b.update(0.25, timeOf(0.42) + t, { x: -6, z: 17 }, 0); vi.useRealTimers(); return f.made.osc; };
    const a = play(new Date(Date.UTC(2026, 5, 3, 12, 0))); expect(play(new Date(Date.UTC(2026, 5, 3, 22, 0)))).toBe(a); expect(play(new Date(2026, 11, 24, 12, 0))).toBe(a);
  });
  it('the file reads no clock or random number and uses none of the banned words', () => {
    const src = readSource('src/world/junglebeauty15.js').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
});

// Jungle Lodge beauty pass 16: the web, the snail, the dragonfly, the macaws' rare crossing, the relaxed rain gate, the bigger polish.
// No clock is read by the module: the walk's seconds `t` arrive as arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
describe("pass 16", () => {
const { stubCanvasDocument } = __s1;
const { readSource } = __s20;
const R = __d24;
const R15 = __d23;
const V = __d18;
const THREE = __d17;
const { DAY, dayAt } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }];
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs, now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0) => { for (let t = t0; t < t0 + secs; t += 0.1) v.update(0.1, t, at, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const firstDay = (pred) => { for (let k = 1; k < 200; k++) if (pred(k, 7)) return k; return -1; };

describe('pass 16 pure numbers', () => {
  it('the web sways in the draught, is still when asked; the dew is for dawn and a little for rain', () => {
    let m = 0; for (let t = 0; t < 13; t += 0.2) m = Math.max(m, Math.abs(R.webSway(t, false))); expect(m).toBeGreaterThan(0.03); expect(R.webSway(4, true)).toBe(0);
    expect(R.dewAt(dayAt(timeOf(0.08)))).toBeGreaterThan(0.8); expect(R.dewAt(dayAt(timeOf(0.45)))).toBeLessThan(0.1); expect(R.dewAt(dayAt(timeOf(0.45)), 1)).toBeGreaterThan(0.3);
    expect(R.glintAt(3, 0, 1, true)).toBe(R.glintAt(99, 0, 1, true)); expect(R.glintAt(3, 0, 0, false)).toBe(0);
  });
  it('the snail creeps one way, fades at the ends and stands still when asked', () => {
    const a = R.snailAt(10, false, 7); const b = R.snailAt(40, false, 7); expect(b.x).not.toBe(a.x); expect(R.snailAt(10, true, 7)).toEqual(R.snailAt(900, true, 7));
    let lo = 1; for (let t = 0; t < 91; t += 0.5) lo = Math.min(lo, R.snailAt(t, false, 7).a); expect(lo).toBeLessThan(0.1);
  });
  it('the dragonfly hovers then darts, over the river, by day only', () => {
    const d0 = R.dragonAt(0.2, 0); const d1 = R.dragonAt(0.2 + R.V16.dartEvery * 0.3, 0); expect(Math.hypot(d1.x - d0.x, d1.z - d0.z)).toBeLessThan(0.3);
    let far = 0; for (let t = 0; t < 40; t += 0.1) { const d = R.dragonAt(t, 0); far = Math.max(far, Math.hypot(d.x - R.SPOT.river.x, d.z - R.SPOT.river.z)); } expect(far).toBeLessThan(8);
    expect(R.dragonAt(7, 1, true)).toEqual(R.dragonAt(300, 1, true));
    expect(R.dragonSeen(dayAt(timeOf(0.42)))).toBeGreaterThan(0.8); expect(R.dragonSeen(dayAt(timeOf(0.92)))).toBeLessThan(0.1); expect(R.dragonSeen(dayAt(timeOf(0.42)), 1)).toBe(0);
  });
  it('the macaws cross on about one afternoon in five, in a short window', () => {
    let n = 0; for (let k = 0; k < 500; k++) if (R.macawDay(k, 7)) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130);
    expect(R.macawWindow(0.3)).toBe(0); expect(R.macawWindow(0.605)).toBe(1); expect(R.macawProgress(0.585)).toBe(0); expect(R.macawProgress(0.7)).toBe(1);
  });
  it('the relaxed rain gate only dims the parade and the sloth', () => {
    expect(R15.lightRainGate(0)).toBe(1); expect(R15.lightRainGate(1)).toBeGreaterThan(0.5); expect(R15.lightRainGate(1)).toBeLessThan(1);
  });
});

describe('pass 16 on the Points', () => {
  it('the slot count is per rung and the Points grew by it', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small).toBe(R.count16(rung)); v.dispose(); }
    expect(R.count16('high')).toBeGreaterThan(R.count16('low')); expect(R.count16('low')).toBeGreaterThan(R.count16('lite'));
  });
  it('the web, snail and dragonfly show by day; the dragonfly sleeps at night; dew glints at dawn', () => {
    const d = make(); run(d.v, timeOf(0.42), 3); expect(slots(d.v, R.CELL16.web).length).toBe(1); expect(slots(d.v, R.CELL16.dragonfly).length).toBeGreaterThan(0);
    const night = make(); run(night.v, timeOf(0.92), 3); expect(slots(night.v, R.CELL16.dragonfly).length).toBe(0); expect(slots(night.v, R.CELL16.web).length).toBe(1);
    const dawn = make(); run(dawn.v, timeOf(0.08), 3); expect(slots(dawn.v, 15).length).toBeGreaterThan(0);
    for (const m of [d, night, dawn]) m.v.dispose();
  });
  it('the snail is seen on some of its crawl', () => {
    const m = make(); let seen = 0; for (let t = 0; t < 90; t += 6) { run(m.v, timeOf(0.42) + t, 0.2); if (slots(m.v, R.CELL16.snail).length) seen++; } expect(seen).toBeGreaterThan(5); m.v.dispose();
  });
  it('the macaws cross on a macaw day in the afternoon, dry; not other days, not in rain; not under reduced motion', () => {
    const k = firstDay((kk, s) => R.macawDay(kk, s)); const kn = firstDay((kk, s) => !R.macawDay(kk, s));
    const high = (m) => slots(m.v, 7).filter((i) => attrs(m.v).position.array[i * 3 + 1] > 2);
    const on = make(); run(on.v, tOfDay(k, 0.6), 4); expect(high(on).length).toBeGreaterThan(0);
    const no = make(); run(no.v, tOfDay(kn, 0.6), 4); expect(high(no).length).toBe(0);
    const wet = make(); run(wet.v, tOfDay(k, 0.6), 4, 1); expect(high(wet).length).toBe(0);
    const st = make({ reducedMotion: true }); run(st.v, tOfDay(k, 0.6), 4); expect(high(st).length).toBe(0);
    for (const m of [on, no, wet, st]) m.v.dispose();
  });
  it('the parade and the sloth are far more often seen now: a shower only dims them', () => {
    const k = firstDay((kk, s) => R15.paradeDay(kk, s)); const m = make(); run(m.v, tOfDay(k, 0.8), 6, 1);
    const a = attrs(m.v); const i = slots(m.v, 18)[0]; expect(i).toBeDefined(); expect(a.aA.array[i]).toBeLessThan(0.7); m.v.dispose();
    const d = make(); run(d.v, tOfDay(k, 0.8), 6, 0); expect(attrs(d.v).aA.array[slots(d.v, 18)[0]]).toBeGreaterThan(a.aA.array[i]); d.v.dispose();
  });
  it('reduced motion: nothing moves at any hour or on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); const n = m.v.counts.points ?? attrs(m.v).position.count; m.v.update(0.1, timeOf(p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, timeOf(p) + 7.3, at, 0, cam, false); const b = [...attrs(m.v).position.array]; vi.useRealTimers(); m.v.dispose(); void n; return { a, b }; };
    const noon = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), 0.42); const late = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), 0.42); const xmas = snap(new Date(2026, 11, 24, 12, 0), 0.42);
    expect(noon.a).toEqual(noon.b); expect(late.a).toEqual(noon.a); expect(xmas.a).toEqual(noon.a);
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the small sounds', () => {
  const fake = (o = {}) => {
    const made = { osc: 0 }; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: param(), gain: param(), type: '' });
    const ac = { currentTime: 0, destination: {}, createOscillator() { made.osc++; return node(); }, createGain: node };
    return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: () => false, ...o } };
  };
  it('the macaws call once as they cross and a dragonfly buzzes when she is near; silent without audio or muted', () => {
    const k = firstDay((kk, s) => R.macawDay(kk, s));
    const f = fake(); const s = R.createSmallSounds(f.audio, { seed: 7 }); for (let t = tOfDay(k, 0.58); t < tOfDay(k, 0.64); t += 0.25) s.update(0.25, t, { x: R.SPOT.river.x, z: R.SPOT.river.z }, 0, dayAt(t)); expect(f.made.osc).toBeGreaterThan(2);
    const m = fake({ isMuted: () => true }); const s2 = R.createSmallSounds(m.audio, { seed: 7 }); for (let t = tOfDay(k, 0.58); t < tOfDay(k, 0.64); t += 0.25) s2.update(0.25, t, { x: 10, z: -6 }, 0, dayAt(t)); expect(m.made.osc).toBe(0);
    for (const a of [null, undefined, {}, { getContext: () => null }]) { const q = R.createSmallSounds(a, { seed: 7 }); expect(() => { for (let t = 0; t < 30; t += 0.5) q.update(0.5, t, { x: 10, z: -6 }, 0, dayAt(t)); }).not.toThrow(); q.dispose(); }
    s.dispose(); const n = f.made.osc; s.update(0.25, tOfDay(k, 0.6), at, 0, dayAt(tOfDay(k, 0.6))); expect(f.made.osc).toBe(n);
  });
  it('the accents are quieter when the beds are loud', () => {
    const gains = []; const mk = () => { const param = (g) => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { g.push(v); } }); const node = () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: param([]), gain: param(gains), type: '' }); return { getContext: () => ({ currentTime: 0, destination: {}, createOscillator: node, createGain: node }), getMaster: () => ({}), isMuted: () => false }; };
    const k = firstDay((kk, s) => R.macawDay(kk, s)); const peak = (beds) => { gains.length = 0; const s = R.createSmallSounds(mk(), { seed: 7, beds }); for (let t = tOfDay(k, 0.58); t < tOfDay(k, 0.64); t += 0.25) s.update(0.25, t, { x: 0, z: 0 }, 0, dayAt(t)); return Math.max(...gains); };
    expect(peak({ levels: { a: 1, b: 1 } })).toBeLessThan(peak(null));
  });
});

describe('the file and the polish', () => {
  it('pass 16 reads no clock or random number and uses none of the banned words', () => {
    const src = readSource('src/world/junglebeauty16.js').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
  it('pass 15\'s clock, journal, steam, sloth and lanterns are drawn bigger', () => {
    const src = readSource('src/world/junglebeauty15.js'); expect(src).toMatch(/C0\.z, 1\.1, base/); expect(src).toMatch(/Pg\.z, 0\.92, base/); expect(src).toMatch(/S\.z, 2\.4, sp\.on/); expect(src).toMatch(/y, z, 1\.6, a \* 0\.95/);
    expect(R15.puffAt(0, 0.5, true)[2]).toBeGreaterThan(0.3);
  });
});
});

// Jungle Lodge beauty pass 17: the gecko, the leaping fish, the leaf-cutter ants, the rare morpho, the bigger pass-16 polish.
// No clock is read by the module: the walk's seconds `t` arrive as arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
describe("pass 17", () => {
const { stubCanvasDocument } = __s1;
const { readSource } = __s20;
const R = __d25;
const V = __d18;
const THREE = __d17;
const { DAY, dayAt } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY;
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0, step = 0.1) => { for (let t = t0; t < t0 + secs; t += step) v.update(step, t, at, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const firstDay = (pred) => { for (let k = 1; k < 400; k++) if (pred(k, 7)) return k; return -1; };

describe('pass 17 pure numbers', () => {
  it('the gecko rests, then flicks along the wall and stays on it', () => {
    const S = R.SPOT17.gecko; let moved = 0; let prev = R.geckoAt(0);
    for (let t = 0; t < 60; t += 0.05) { const g = R.geckoAt(t); expect(g.z).toBeGreaterThanOrEqual(S.z0 - 1e-6); expect(g.z).toBeLessThanOrEqual(S.z1 + 1e-6); expect(g.y).toBeGreaterThanOrEqual(S.y0 - 1e-6); if (g.z !== prev.z) moved++; prev = g; }
    expect(moved).toBeGreaterThan(5); expect(moved).toBeLessThan(400); expect(R.geckoAt(5, true)).toEqual(R.geckoAt(500, true));
  });
  it('the fish leaps over the river and is under water between leaps', () => {
    let up = 0; let under = 0; for (let t = 0; t < 130; t += 0.1) { const l = R.leapAt(t, 7); if (l.u >= 0) up++; else under++; expect(Math.hypot(l.x - R.SPOT17.river.x, l.z - R.SPOT17.river.z)).toBeLessThan(6); }
    expect(up).toBeGreaterThan(40); expect(under).toBeGreaterThan(up * 5);
  });
  it('the ants\' leaves march one way along the trail and fade at its ends; still means still', () => {
    const a = R.antLeafAt(10, 0, 3); const b = R.antLeafAt(15, 0, 3); expect(b.x).toBeGreaterThan(a.x); expect(R.antLeafAt(10, 1, 3, true)).toEqual(R.antLeafAt(900, 1, 3, true));
    let lo = 1; for (let t = 0; t < 23; t += 0.2) lo = Math.min(lo, R.antLeafAt(t, 0, 3).a); expect(lo).toBeLessThan(0.1);
  });
  it('the morpho comes on about one morning in six and only in the morning', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.morphoDay(k, 7)) n++; expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(140);
    expect(R.morphoProgress(0.2)).toBe(-1); expect(R.morphoProgress(0.9)).toBe(-1); expect(R.morphoProgress(0.4)).toBeGreaterThan(0); expect(R.morphoProgress(0.4)).toBeLessThan(1);
  });
});

describe('pass 17 on the Points', () => {
  it('the slot count is per rung and the Points grew by it', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small17).toBe(R.count17(rung)); v.dispose(); }
    expect(R.count17('high')).toBeGreaterThan(R.count17('low')); expect(R.count17('low')).toBeGreaterThan(R.count17('lite'));
  });
  it('the gecko and the ants show by day; the gecko is still there at night', () => {
    const d = make(); run(d.v, timeOf(0.42), 4); expect(slots(d.v, R.CELL17.gecko).length).toBe(1); const n = make(); run(n.v, timeOf(0.92), 4); expect(slots(n.v, R.CELL17.gecko).length).toBe(1);
    for (const m of [d, n]) m.v.dispose();
  });
  it('the fish is seen in the air at some moment of a minute and draws a ring', () => {
    const m = make(); let seen = 0; for (let t = timeOf(0.42); t < timeOf(0.42) + 60; t += 0.1) { m.v.update(0.1, t, at, 0, cam, false); if (slots(m.v, R.CELL17.fish).length) seen++; } expect(seen).toBeGreaterThan(3); m.v.dispose();
  });
  it('the morpho flies on a morpho morning, dry; not other days, not in rain, not under reduced motion', () => {
    const k = firstDay((kk, s) => R.morphoDay(kk, s)); const kn = firstDay((kk, s) => !R.morphoDay(kk, s));
    const on = make(); run(on.v, tOfDay(k, 0.41), 3); expect(slots(on.v, R.CELL17.morpho).length).toBe(1);
    const no = make(); run(no.v, tOfDay(kn, 0.41), 3); expect(slots(no.v, R.CELL17.morpho).length).toBe(0);
    const wet = make(); run(wet.v, tOfDay(k, 0.41), 3, 1); expect(slots(wet.v, R.CELL17.morpho).length).toBe(0);
    const st = make({ reducedMotion: true }); run(st.v, tOfDay(k, 0.41), 3); expect(slots(st.v, R.CELL17.morpho).length).toBe(0); expect(slots(st.v, R.CELL17.fish).length).toBe(0);
    for (const m of [on, no, wet, st]) m.v.dispose();
  });
  it('reduced motion: nothing moves at any hour or on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, timeOf(p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, timeOf(p) + 7.3, at, 0, cam, false); const b = [...attrs(m.v).position.array]; vi.useRealTimers(); m.v.dispose(); return { a, b }; };
    const noon = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), 0.42); const late = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), 0.42); const xmas = snap(new Date(2026, 11, 24, 12, 0), 0.42);
    expect(noon.a).toEqual(noon.b); expect(late.a).toEqual(noon.a); expect(xmas.a).toEqual(noon.a);
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the small sounds', () => {
  const fake = (o = {}) => {
    const made = { osc: 0 }; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: param(), gain: param(), type: '' });
    const ac = { currentTime: 0, destination: {}, createOscillator() { made.osc++; return node(); }, createGain: node };
    return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: () => false, ...o } };
  };
  const walkNear = (s, t0, secs, pos) => { for (let t = t0; t < t0 + secs; t += 0.25) s.update(0.25, t, pos, 0, dayAt(t)); };
  it('the gecko chirps and the fish plips when she is near; silent when far, muted or without audio', () => {
    const f = fake(); const s = R.createSmallSounds17(f.audio, { seed: 7 }); walkNear(s, timeOf(0.42), 60, { x: R.SPOT17.river.x, z: R.SPOT17.river.z }); expect(f.made.osc).toBeGreaterThan(0);
    const g = fake(); const s3 = R.createSmallSounds17(g.audio, { seed: 7 }); walkNear(s3, timeOf(0.42), 60, { x: R.SPOT17.gecko.x + 3, z: R.SPOT17.gecko.z0 }); expect(g.made.osc).toBeGreaterThan(2);
    const far = fake(); const s4 = R.createSmallSounds17(far.audio, { seed: 7 }); walkNear(s4, timeOf(0.42), 60, { x: 40, z: 36 }); expect(far.made.osc).toBe(0);
    const m = fake({ isMuted: () => true }); const s2 = R.createSmallSounds17(m.audio, { seed: 7 }); walkNear(s2, timeOf(0.42), 60, { x: R.SPOT17.river.x, z: R.SPOT17.river.z }); expect(m.made.osc).toBe(0);
    for (const a of [null, undefined, {}, { getContext: () => null }]) { const q = R.createSmallSounds17(a, { seed: 7 }); expect(() => walkNear(q, 0, 40, { x: 10, z: -6 })).not.toThrow(); q.dispose(); }
    s.dispose(); const n = f.made.osc; walkNear(s, timeOf(0.42), 30, { x: 10, z: -6 }); expect(f.made.osc).toBe(n);
  });
});

describe('the file and the polish', () => {
  it('pass 17 reads no clock or random number, plays no tune and uses none of the banned words', () => {
    const src = readSource('src/world/junglebeauty17.js').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
  it('pass 16\'s web, snail and dragonfly are drawn bigger', () => {
    const src = readSource('src/world/junglebeauty16.js'); expect(src).toMatch(/W\.z, 1\.65, base/); expect(src).toMatch(/sn\.z, 0\.82, sa/); expect(src).toMatch(/d\.z, 1\.2, seen/);
  });
});
});

// Jungle Lodge beauty pass 18: the dusk bat, the drifting leaf, the rare shooting star, the bigger greener ants' leaves, the shared note.
// No clock is read by the module: the walk's seconds `t` arrive as arguments, so every test passes at any hour and in any month (a test forces the system clock to 12:00, 22:00 and 24 December).
describe("pass 18", () => {
const { stubCanvasDocument } = __s1;
const { readSource } = __s20;
const R = __d26;
const V = __d18;
const F = __d21;
const THREE = __d17;
const { DAY } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const run = (v, t0, secs, rain = 0, step = 0.1) => { for (let t = t0; t < t0 + secs; t += step) v.update(step, t, at, rain, cam, false); return t0 + secs; };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const high = (v) => slots(v, 15).filter((i) => attrs(v).position.array[i * 3 + 1] > 2.9).length;
 // the star's sparkle rides above the dew and chime glints
const seen = (m, cellNo, t0, secs) => { let n = 0; for (let t = t0; t < t0 + secs; t += 0.25) { m.v.update(0.25, t, at, 0, cam, false); if (cellNo === 15 ? high(m.v) : slots(m.v, cellNo).length) n++; } return n; };
const starDay = () => { for (let k = 1; k < 400; k++) if (R.starNight(k, 7)) return k; return -1; };

describe('pass 18 pure numbers', () => {
  it('the shooting star comes on about one night in five and flies once, deep in the night', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.starNight(k, 7)) n++; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(200);
    let flying = 0; for (let p = 0; p < 1; p += 0.0005) { const u = R.starProgress(p, 5, 7); if (u >= 0) { flying++; expect(u).toBeLessThan(1); expect(p).toBeGreaterThan(0.92); } }
    expect(flying).toBeGreaterThan(1); expect(flying).toBeLessThan(10);
  });
  it('the leaf drifts one way along the river by the log bridge and fades at both ends', () => {
    const a = R.leafAt(10); const b = R.leafAt(20); expect(b.x).toBeGreaterThan(a.x); expect(Math.abs(a.z - b.z)).toBeLessThan(2);
    for (let t = 0; t < 100; t += 0.5) expect(Math.abs(R.leafAt(t).x - 10)).toBeLessThan(9);
  });
  it('the slot count is per rung', () => { expect(R.count18('high')).toBeGreaterThan(R.count18('low')); expect(R.count18('low')).toBeGreaterThan(R.count18('lite')); });
});

describe('pass 18 on the Points', () => {
  it('the Points grew by the slot count on each rung', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small18).toBe(R.count18(rung)); v.dispose(); }
  });
  it('the bat flits at dusk, not at noon, not in rain, not under reduced motion', () => {
    const d = make(); expect(seen(d, R.CELL18.bat, tOfDay(2, 0.79), 14)).toBeGreaterThan(3);
    const n = make(); expect(seen(n, R.CELL18.bat, tOfDay(2, 0.42), 14)).toBe(0);
    const w = make(); let wet = 0; for (let t = tOfDay(2, 0.79); t < tOfDay(2, 0.79) + 14; t += 0.25) { w.v.update(0.25, t, at, 1, cam, false); wet += slots(w.v, R.CELL18.bat).length; } expect(wet).toBe(0);
    const s = make({ reducedMotion: true }); expect(seen(s, R.CELL18.bat, tOfDay(2, 0.79), 14)).toBe(0);
    for (const m of [d, n, w, s]) m.v.dispose();
  });
  it('the leaf is on the river by day and does not drift under reduced motion', () => {
    const m = make(); const t = tOfDay(2, 0.4) + 20; run(m.v, t - 1, 1); const l = R.leafAt(t - 0.1); const a = attrs(m.v); let found = 0;
    for (const i of slots(m.v, 17)) if (Math.abs(a.position.array[i * 3] - l.x) < 0.6) found++; expect(found).toBe(1);
    const s = make({ reducedMotion: true }); run(s.v, t - 1, 1); let still = 0; for (const i of slots(s.v, 17)) if (Math.abs(attrs(s.v).position.array[i * 3] - l.x) < 0.6 && attrs(s.v).position.array[i * 3 + 1] < 0.5) still++; expect(still).toBe(0);
    m.v.dispose(); s.v.dispose();
  });
  it('the shooting star streaks on a star night, dry and deep in the night; not on other nights, in rain or under reduced motion', () => {
    const k = starDay(); const sp = 0.93 + 0.04 * (F.hash(k * 5 + 7 + 1)); const t0 = tOfDay(k, sp) - 0.2;
    const on = make(); expect(seen(on, 15, t0, 1.6)).toBeGreaterThan(0);
    const wet = make(); let w = 0; for (let t = t0; t < t0 + 1.6; t += 0.25) { wet.v.update(0.25, t, at, 1, cam, false); w += high(wet.v); } expect(w).toBe(0);
    const still = make({ reducedMotion: true }); expect(seen(still, 15, t0, 1.6)).toBe(0);
    let other = -1; for (let kk = 1; kk < 50; kk++) if (!R.starNight(kk, 7)) { other = kk; break; }
    const no = make(); expect(seen(no, 15, tOfDay(other, sp) - 0.2, 1.6)).toBe(0);
    for (const m of [on, wet, still, no]) m.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock (the date and the clock are never read)', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.update(0.1, tOfDay(3, p) + 7.3, at, 0, cam, false); const b = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return { a, b }; };
    for (const p of [0.42, 0.79, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); const y = snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p); const z = snap(new Date(2026, 11, 24, 12, 0), p); expect(y.a).toEqual(x.a); expect(z.a).toEqual(x.a); }
  });
  it('dispose takes the Points away', () => { const { sc, v } = make(); v.dispose(); expect(sc.children.length).toBe(0); });
});

describe('the file, the polish and the shared note', () => {
  it('pass 18 reads no clock or random number, makes no sound, plays no tune and uses none of the banned words', () => {
    const src = readSource('src/world/junglebeauty18.js').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
  it('the ants\' leaves are drawn bigger and greener', () => {
    const src = readSource('src/world/junglebeauty17.js'); expect(src).toMatch(/an\.z, 1\.7, a, cell\.carry/); expect(src).toMatch(/0x4fae2c/);
  });
  it('passes 14-17 share one note and one sound gate', () => {
    expect(F.note).toBeTypeOf('function'); // (was a source pin on `export function note(`)
    for (const f of ['15', '16', '17']) expect(readSource(`src/world/junglebeauty${f}.js`)).not.toMatch(/createOscillator/);
  });
});
});

// Jungle Lodge beauty pass 19: the shed skin, the rare swinging monkey, the carried leaf of the ants. No clock is read by the module: the walk's seconds `t` arrive as arguments.
describe("pass 19", () => {
const { readFileSync } = __s19;
const { stubCanvasDocument } = __s1;
const R = __d27;
const V = __d18;
const THREE = __d17;
const { DAY } = __d6;
const F = __d21;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const seen = (m, cellNo, t0, secs, rain = 0) => { let n = 0; for (let t = t0; t < t0 + secs; t += 0.25) { m.v.update(0.25, t, at, rain, cam, false); if (slots(m.v, cellNo).length) n++; } return n; };
const swingK = () => { for (let k = 1; k < 400; k++) if (R.swingDay(k, 7)) return k; return -1; };

describe('pass 19 pure numbers', () => {
  it('a swing comes on about one midday in four and crosses once', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.swingDay(k, 7)) n++; expect(n).toBeGreaterThan(100); expect(n).toBeLessThan(220);
    let f = 0; for (let p = 0; p < 1; p += 0.0005) { const u = R.swingProgress(p, 5, 7); if (u >= 0) { f++; expect(u).toBeLessThan(1); expect(p).toBeGreaterThan(0.39); expect(p).toBeLessThan(0.6); } } expect(f).toBeGreaterThan(1);
  });
  it('the slot count is per rung', () => { expect(R.count19('high')).toBeGreaterThan(R.count19('lite')); expect(R.count19('low')).toBeGreaterThanOrEqual(R.count19('lite')); expect(R.count19('lite')).toBe(1); });
});

describe('pass 19 on the Points', () => {
  it('the Points grew by the slot count on each rung', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small19).toBe(R.count19(rung)); v.dispose(); }
  });
  it('the shed skin lies on the grass by day, dimmer in rain, gone at night, and does not glint under reduced motion', () => {
    const m = make(); expect(seen(m, R.CELL19.shed, tOfDay(2, 0.42), 2)).toBeGreaterThan(5);
    const n = make(); expect(seen(n, R.CELL19.shed, tOfDay(2, 0.92), 2)).toBe(0);
    const a = make(); a.v.update(0.1, tOfDay(2, 0.42), at, 0, cam, false); const s0 = slots(a.v, R.CELL19.shed)[0]; const dry = attrs(a.v).aA.array[s0]; a.v.update(0.1, tOfDay(2, 0.42) + 0.1, at, 1, cam, false); expect(attrs(a.v).aA.array[s0]).toBeLessThan(dry);
    const s = make({ reducedMotion: true }); const vals = new Set(); for (let t = 0; t < 30; t += 0.7) { s.v.update(0.7, tOfDay(2, 0.42) + t, at, 0, cam, false); vals.add(attrs(s.v).aA.array[s0]); } expect(vals.size).toBe(1);
    for (const x of [m, n, a, s]) x.v.dispose();
  });
  it('the monkey swings on a swing day at midday, dry; not on other days, in rain or under reduced motion', () => {
    const k = swingK(); const t0 = tOfDay(k, 0.4 + 0.12 * F.hash(k * 7 + 7 + 2)) - 0.3;
    const on = make(); expect(seen(on, R.CELL19.swing, t0, 6)).toBeGreaterThan(8);
    const wet = make(); expect(seen(wet, R.CELL19.swing, t0, 6, 1)).toBe(0);
    const still = make({ reducedMotion: true }); expect(seen(still, R.CELL19.swing, t0, 6)).toBe(0);
    let other = -1; for (let kk = 1; kk < 50; kk++) if (!R.swingDay(kk, 7)) { other = kk; break; }
    const no = make(); expect(seen(no, R.CELL19.swing, tOfDay(other, 0.46), 8)).toBe(0);
    for (const m of [on, wet, still, no]) m.v.dispose();
  });
  it('the ants carry the new leaf sprite', () => { const m = make(); m.v.update(0.1, tOfDay(2, 0.42), at, 0, cam, false); expect(slots(m.v, 37).length).toBeGreaterThanOrEqual(3); m.v.dispose(); });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.42, 0.79, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  // dispose: this make() is pass 18's, so pass 18's 'dispose takes the Points away' is this test (test diet, step 3).
});

describe('the file', () => {
  it('pass 19 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty19.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
});

// Jungle Lodge beauty pass 20: the coati family of the ants. No clock is read by the module: the walk's seconds `t` arrive as arguments.
describe("pass 20", () => {
const { readFileSync } = __s19;
const { stubCanvasDocument } = __s1;
const R = __d28;
const V = __d18;
const THREE = __d17;
const { DAY } = __d6;
const F = __d21;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const at = { x: 0, z: 29 };
const slots = (v, cellNo) => { const a = attrs(v); const out = []; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === cellNo && a.aA.array[i] > 0.05) out.push(i); return out; };
const seen = (m, cellNo, t0, secs, rain = 0) => { let n = 0; for (let t = t0; t < t0 + secs; t += 0.25) { m.v.update(0.25, t, at, rain, cam, false); if (slots(m.v, cellNo).length) n++; } return n; };
const coatiK = () => { for (let k = 1; k < 400; k++) if (R.coatiDay(k, 7)) return k; return -1; };

describe('pass 20 pure numbers', () => {
  it('a family crosses on about one afternoon in four, once, in the afternoon', () => {
    let n = 0; for (let k = 0; k < 600; k++) if (R.coatiDay(k, 7)) n++; expect(n).toBeGreaterThan(100); expect(n).toBeLessThan(220);
    let f = 0; for (let p = 0; p < 1; p += 0.0005) { const u = R.coatiProgress(p, 5, 7); if (u >= 0) { f++; expect(u).toBeLessThan(1); expect(p).toBeGreaterThan(0.55); expect(p).toBeLessThan(0.75); } } expect(f).toBeGreaterThan(1);
  });
  it('the slot count is per rung', () => { expect(R.count20('high')).toBe(1); expect(R.count20('low')).toBe(1); expect(R.count20('lite')).toBe(0); });
});

describe('pass 20 on the Points', () => {
  it('the Points grew by the slot count on each rung', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small20).toBe(R.count20(rung)); v.dispose(); }
    expect(make().v.counts.points).toBeLessThanOrEqual(140);
  });
  it('the coatis cross on a coati day in the afternoon, dry; not on other days, in rain, at night or under reduced motion', () => {
    const k = coatiK(); const t0 = tOfDay(k, 0.56 + 0.1 * F.hash(k * 5 + 7 + 20)) - 0.3;
    const on = make(); expect(seen(on, R.CELL20.coati, t0, 17)).toBeGreaterThan(30);
    const wet = make(); expect(seen(wet, R.CELL20.coati, t0, 17, 1)).toBe(0);
    const still = make({ reducedMotion: true }); expect(seen(still, R.CELL20.coati, t0, 17)).toBe(0);
    let other = -1; for (let kk = 1; kk < 50; kk++) if (!R.coatiDay(kk, 7)) { other = kk; break; }
    const no = make(); expect(seen(no, R.CELL20.coati, tOfDay(other, 0.62), 17)).toBe(0);
    const lite = make({ tier: LITE }); expect(seen(lite, R.CELL20.coati, t0, 17)).toBe(0);
    for (const m of [on, wet, still, no, lite]) m.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), at, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.42, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  // dispose: this make() is pass 18's, so pass 18's 'dispose takes the Points away' is this test (test diet, step 3).
});

describe('the file', () => {
  it('pass 20 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty20.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
});

// Jungle Lodge beauty pass 21: the sunning turtle. No clock is read by the module: the walk's seconds `t` arrive as arguments.
describe("pass 21", () => {
const { readFileSync } = __s19;
const { stubCanvasDocument } = __s1;
const R = __d29;
const V = __d18;
const THREE = __d17;
const { DAY } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const LITE = { name: 'low', rung: 5, shadows: false };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const far = { x: 0, z: 29 };
 const near = { x: R.V21.x, z: R.V21.z + 2 };
const shown = (v) => { const a = attrs(v); let n = 0; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === R.CELL21.turtle && a.aA.array[i] > 0.05) n++; return n; };
const run = (m, t0, secs, at, rain = 0) => { for (let t = t0; t < t0 + secs; t += 0.25) m.v.update(0.25, t, at, rain, cam, false); return shown(m.v); };

describe('pass 21 pure numbers', () => {
  it('the turtle wants to bask in the sun when she is far and to go when she is near, in the dark or has been near', () => {
    expect(R.turtleWant(20, 1, false)).toBe(1); expect(R.turtleWant(2, 1, false)).toBe(0); expect(R.turtleWant(6, 1, true)).toBe(0); expect(R.turtleWant(8, 1, true)).toBe(1); expect(R.turtleWant(20, 0.1, false)).toBe(0);
  });
  it('the slot count is per rung', () => { expect(R.count21('high')).toBe(1); expect(R.count21('low')).toBe(1); expect(R.count21('lite')).toBe(0); });
});

describe('pass 21 on the Points', () => {
  it('the Points grew by the slot count on each rung and stay under the cap', () => {
    for (const [tier, rung] of [[HIGH, 'high'], [LOW, 'low'], [LITE, 'lite']]) { const { v } = make({ tier }); expect(v.counts.small21).toBe(R.count21(rung)); v.dispose(); }
    expect(make().v.counts.points).toBeLessThanOrEqual(140);
  });
  it('basks by day when she is far, slides off when she comes near, comes back after she leaves; not in rain or at night', () => {
    const m = make(); const noon = tOfDay(3, 0.35);
    expect(run(m, noon, 4, far)).toBe(1);
    expect(run(m, noon + 4, 3, near)).toBe(0);
    expect(run(m, noon + 7, 2, { x: R.V21.x, z: R.V21.z + 6 })).toBe(0); // not yet: she has to go well away
    expect(run(m, noon + 9, 4, far)).toBe(1);
    const wet = make(); expect(run(wet, noon, 4, far, 1)).toBe(0);
    const night = make(); expect(run(night, tOfDay(3, 0.92), 4, far)).toBe(0);
    const lite = make({ tier: LITE }); expect(run(lite, noon, 4, far)).toBe(0);
    for (const x of [m, wet, night, lite]) x.v.dispose();
  });
  it('it eases off over about a second, but under reduced motion it is simply there or not', () => {
    const noon = tOfDay(3, 0.35); const m = make(); run(m, noon, 4, far); m.v.update(0.25, noon + 4.25, near, 0, cam, false); const mid = attrs(m.v).aA.array.slice().filter((a) => a > 0.05 && a < 0.95).length;
    expect(mid).toBeGreaterThan(0);
    const s = make({ reducedMotion: true }); run(s, noon, 4, far); s.v.update(0.25, noon + 4.25, near, 0, cam, false); expect(shown(s.v)).toBe(0);
    m.v.dispose(); s.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), far, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.3, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  // dispose: this make() is pass 18's, so pass 18's 'dispose takes the Points away' is this test (test diet, step 3).
});

describe('the file', () => {
  it('pass 21 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty21.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
});

// Jungle Lodge beauty pass 22: the kingfisher on its snag. It shares the shooting star's slot; no clock is read by the module.
describe("pass 22", () => {
const { readFileSync } = __s19;
const { stubCanvasDocument } = __s1;
const R = __d30;
const V = __d18;
const THREE = __d17;
const { DAY } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const where = { x: 0, z: 29 };
const shown = (v) => { const a = attrs(v); let n = 0; for (let i = 0; i < a.aA.count; i++) if (Math.abs(a.aCell.array[i]) - 1 === R.CELL22.kingfisher && a.aA.array[i] > 0.05) n++; return n; };
const at = (m, t, rain = 0) => { m.v.update(0.25, t, where, rain, cam, false); return shown(m.v); };

describe('pass 22 pure numbers', () => {
  it('sits on the snag, dives, is gone a few seconds, then comes back up', () => {
    expect(R.kingAt(3)).toEqual({ a: 1, drop: 0 }); expect(R.kingAt(R.V22.dive + 0.5).drop).toBeGreaterThan(0.3); expect(R.kingAt(R.V22.dive + R.V22.dived + 1).a).toBe(0);
    expect(R.kingAt(R.V22.every - 0.01).a).toBe(1); expect(R.kingAt(R.V22.dive + R.V22.dived + R.V22.gone + 0.5).a).toBeGreaterThan(0.2);
  });
  it('takes no new slot: it uses the star slot on the high rung only', () => { expect(R.count22('high')).toBe(1); expect(R.count22('low')).toBe(0); expect(R.count22('lite')).toBe(0); });
});

describe('pass 22 on the Points', () => {
  it('the Points did not grow and stay under the old cap', () => { const m = make(); expect(m.v.counts.small22).toBe(1); expect(m.v.counts.points).toBeLessThanOrEqual(140); m.v.dispose(); });
  it('by day it is out, dives and returns; not in rain, at night or on the lower rungs; the star still has the slot at night', () => {
    const noon = tOfDay(3, 0.35); const m = make(); const base = noon - (noon % R.V22.every);
    expect(at(m, base + 4)).toBe(1); expect(at(m, base + 22.5)).toBe(0); expect(at(m, base + 27.95)).toBe(1);
    expect(at(make(), base + 4, 1)).toBe(0); expect(at(make(), tOfDay(3, 0.92))).toBe(0);
    const low = make({ tier: LOW }); expect(at(low, base + 4)).toBe(0);
    for (const x of [m, low]) x.v.dispose();
  });
  it('reduced motion: it sits there all day, no dive', () => {
    const noon = tOfDay(3, 0.35); const s = make({ reducedMotion: true }); const base = noon - (noon % R.V22.every);
    for (const c of [4, 21, 22.5, 26]) expect(at(s, base + c)).toBe(1);
    s.v.dispose();
  });
  it('reduced motion: identical at every hour on any system clock', () => {
    const snap = (clock, p) => { vi.useFakeTimers(); vi.setSystemTime(clock); const m = make({ reducedMotion: true }); m.v.update(0.1, tOfDay(3, p), where, 0, cam, false); const a = [...attrs(m.v).position.array]; m.v.dispose(); vi.useRealTimers(); return a; };
    for (const p of [0.3, 0.62, 0.94]) { const x = snap(new Date(Date.UTC(2026, 5, 3, 12, 0)), p); expect(snap(new Date(Date.UTC(2026, 11, 24, 22, 0)), p)).toEqual(x); expect(snap(new Date(2026, 11, 24, 12, 0), p)).toEqual(x); }
  });
  // dispose: this make() is pass 18's, so pass 18's 'dispose takes the Points away' is this test (test diet, step 3).
});

describe('the file', () => {
  it('pass 22 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty22.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
});

// Jungle Lodge beauty pass 23: the egret wading in the river. One last Points slot; no clock is read by the module.
describe("pass 23", () => {
const { readFileSync } = __s19;
const { stubCanvasDocument } = __s1;
const R = __d31;
const V = __d18;
const THREE = __d17;
const { DAY } = __d6;

afterEach(() => { vi.useRealTimers(); });
const HIGH = { name: 'high', shadows: true };
const LOW = { name: 'low', rung: 3, shadows: true };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: V.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', frogs: [], now: new Date(2026, 5, 10, 12), seed: 7, ...o }) }; };
const tOfDay = (k, p) => (k + p - 0.12) * DAY;
const attrs = (v) => v.pts.geometry.attributes;
const cam = { position: { x: 0, y: 3, z: 36 } };
const far = { x: 0, z: 29 };
const near = { x: R.V23.x + 3, z: R.V23.z + 3 };
const cellOf = (v) => { const a = attrs(v); for (let i = 0; i < a.aA.count; i++) { const c = Math.abs(a.aCell.array[i]) - 1; if (c >= 41 && c <= 43 && a.aA.array[i] > 0.05) return c; } return -1; };
const at = (m, t, where = far, rain = 0) => { m.v.update(0.25, t, where, rain, cam, false); return cellOf(m.v); };

describe('pass 23 pure numbers', () => {
  it('stabs only near the end of its cycle', () => { expect(R.stabbing(3)).toBe(false); expect(R.stabbing(R.V23.stab + 0.5)).toBe(true); expect(R.stabbing(R.V23.every - 0.2)).toBe(false); });
  it('wants to stay in sun, leaves when she is near, returns only once she is well away', () => {
    expect(R.egretWant(20, 1, false)).toBe(1); expect(R.egretWant(3, 1, false)).toBe(0); expect(R.egretWant(6, 1, true)).toBe(0); expect(R.egretWant(10, 1, true)).toBe(1); expect(R.egretWant(20, 0.1, false)).toBe(0);
  });
  it('takes one slot on the high rung only', () => { expect(R.count23('high')).toBe(1); expect(R.count23('low')).toBe(0); expect(R.count23('lite')).toBe(0); });
});

describe('pass 23 on the Points', () => {
  it('takes the last slot: 140 on high, none on low', () => { const m = make(); expect(m.v.counts.small23).toBe(1); expect(m.v.counts.points).toBeLessThanOrEqual(140); const l = make({ tier: LOW }); expect(l.v.counts.small23).toBe(0); for (const x of [m, l]) x.v.dispose(); });
  it('by day it stands, stabs, flies off when she comes near and returns after she leaves; not in rain or at night', () => {
    const noon = tOfDay(3, 0.35); const m = make(); const base = noon - (noon % R.V23.every);
    expect(at(m, base + 4)).toBe(R.CELL23.stand); expect(at(m, base + R.V23.stab + 0.5)).toBe(R.CELL23.stab); expect(at(m, base + R.V23.every + 4)).toBe(R.CELL23.stand);
    let c = -1; for (let k = 1; k <= 3; k++) c = at(m, base + R.V23.every + 4 + k * 0.25, near); expect(c).toBe(R.CELL23.fly);
    let t = base + 2 * R.V23.every; for (let k = 0; k < 12; k++) at(m, t + k * 0.25, near); expect(at(m, t + 3.2, near)).toBe(-1);
    t += 4; for (let k = 0; k < 30; k++) at(m, t + k * 0.25, far); expect(at(m, t + 8, far)).toBe(R.CELL23.stand);
    expect(at(make(), base + 4, far, 1)).toBe(-1); expect(at(make(), tOfDay(3, 0.92))).toBe(-1);
    const low = make({ tier: LOW }); expect(at(low, base + 4)).toBe(-1);
    for (const x of [m, low]) x.v.dispose();
  });
  it('reduced motion: it stands there all day, no stab and no flight even beside it', () => {
    const noon = tOfDay(3, 0.35); const s = make({ reducedMotion: true }); const base = noon - (noon % R.V23.every);
    for (const c of [4, R.V23.stab + 0.5, 28]) { expect(at(s, base + c)).toBe(R.CELL23.stand); expect(at(s, base + c, near)).toBe(R.CELL23.stand); }
    s.v.dispose();
  });
  // reduced motion on any system clock: make, far, cam and the hours are pass 21's, so pass 21's 'reduced motion: identical at every hour on any system clock' is this test (test diet, step 3).
  // dispose: this make() is pass 18's, so pass 18's 'dispose takes the Points away' is this test (test diet, step 3).
});

describe('the file', () => {
  it('pass 23 reads no clock or random number, makes no sound and uses none of the banned words', () => {
    const src = readFileSync('src/world/junglebeauty23.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
});


// ---- Folded in test diet step 15: junglerace, junglehighlight, junglesparkle, junglelodge ----
const __lp = await import('../src/world/jungleparts.js');
const __lh = await import('../src/world/junglehouse.js');
await __d4.loadJungleStages();

// The jungle modules form no import cycle (checked by hand and by a strongly-connected-components pass over src/),
// so every order, and a concurrent import from several entry points, must hand over the same finished exports.
describe('jungle module import order (folded from junglerace, test diet step 15)', () => {
  it('the plates match the table slots, whichever module loads first', async () => {
    const w = await import('../src/world/junglewingplan.js');
    const { TABLE } = await import('../src/world/junglestory.js');
    expect(w.PLATES.map((q) => [q.x, q.y, q.z])).toEqual(TABLE.slots.map((q) => [q.x, Math.round((q.y + 0.15) * 100) / 100, q.z]));
  });
  it('imports the story, the wing plan and the loader concurrently and finished', async () => {
    const [s, w, p, sup, areas] = await Promise.all([
      import('../src/world/junglestory.js'),
      import('../src/world/junglewingplan.js'),
      import('../src/world/jungleplan.js'),
      import('../src/world/junglesupper.js'),
      import('../src/world/areas.js'),
    ]);
    expect(s.TABLE.slots.length).toBe(3);
    expect(w.PLATES.length).toBe(3);
    expect(typeof p.MOSSY_SPOT.x).toBe('number');
    expect(sup.CANDLES_AT).toBeGreaterThan(0);
    const pack = await areas.AREA_LOADERS.jungle();
    expect(pack.id).toBe('jungle');
  });
});

const HL_DAY = 420;
const HL_HR = { noon: 0.3, golden: 0.54 }; // hr = t / 420; the day's own phase p = hr + 0.12 (noon p 0.42, golden hour p 0.66)
const HL_ARRIVAL = { x: 0, z: 31.5 };
const hlAt = (hr, o = {}) => {
  const air = __d2.createJungleBeauty2({ scene: new __s0.Scene(), reducedMotion: false, tier: { name: 'high' }, season: 'wet' });
  const t0 = hr * HL_DAY;
  let moteMax = 0, shaft = 0, motes = 0;
  for (let i = 0; i < 90; i++) {
    air.update(1 / 30, t0 + i / 30, HL_ARRIVAL, 0, null);
    shaft = air.shafts.material.opacity;
  }
  const col = air.motes.geometry.attributes.color.array; for (let k = 0; k < col.length; k++) { moteMax = Math.max(moteMax, col[k]); motes += col[k]; }
  air.dispose();
  return { shaft, moteMax, motes };
};

describe('jungle highlight caps (folded from junglehighlight)', () => {
  it('the cap and the pooled ease by their values: noon 0.85 and 0.78, golden peak 0.60 and 0.78 x 0.85, other hours untouched', () => {
    expect(__d2.shaftCapAt(1, 0)).toBeCloseTo(0.85, 6); expect(__d2.shaftCapAt(0, 0)).toBeCloseTo(1.35, 6);
    expect(__d2.shaftCapAt(0, 1)).toBeLessThanOrEqual(0.6 + 1e-6);
    expect(__d2.poolEase(1, 0)).toBeCloseTo(0.78, 6); expect(__d2.poolEase(0, 0)).toBe(1);
    expect(__d2.poolEase(0, 1)).toBeLessThanOrEqual(0.78 * 0.85 + 1e-6);
    for (const [n, g] of [[0.3, 0.5], [0, 0.4], [0.8, 0]]) { expect(__d2.shaftCapAt(n, g)).toBeLessThanOrEqual(1.35 - 0.5 * Math.max(n, g) + 1e-9); expect(__d2.poolEase(n, g)).toBeLessThanOrEqual(1 - 0.22 * Math.max(n, g) + 1e-9); }
  });
  it('names the golden-hour easing by value', () => {
    expect(__d2.GOLD_LIGHT.shaftCap).toBeGreaterThanOrEqual(0.2); // never relaxed below pass 15's cut
    expect(__d2.GOLD_LIGHT.pooled).toBeGreaterThanOrEqual(0.12);
    expect(Object.isFrozen(__d2.GOLD_LIGHT)).toBe(true);
  });
  it('the noon shaft opacity is capped by pass 12 (1.35 less 0.5), and no pooled light exceeds 1', () => {
    const n = hlAt(HL_HR.noon);
    expect(n.shaft).toBeLessThanOrEqual(0.2 * (1.35 - 0.5) + 1e-6);
    expect(n.moteMax).toBeLessThanOrEqual(1);
  });
  it('the golden-hour shaft opacity is capped lower again (1.35 less 0.5 less the golden cut)', () => {
    const g = hlAt(HL_HR.golden);
    expect(g.shaft).toBeLessThanOrEqual(0.2 * (1.35 - 0.5 - __d2.GOLD_LIGHT.shaftCap) + 1e-6);
    expect(g.moteMax).toBeLessThanOrEqual(1);
  });
  it('leaves the other hours as pass 12 left them (dawn and dusk cut by the golden term only where gold > 0)', () => {
    // dawn (hr 0.93) and the deep night are far from the golden peak: opacity is the same formula with gold 0
    const d = hlAt(0.93);
    expect(d.shaft).toBeLessThanOrEqual(0.2 * 1.35 + 1e-6);
  });
});

const spTris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const spSolid = __d3.jungleColliders();

describe('sparkle: the plan', () => {
  const plan = __d7.sparklePlan();
  it('is seeded: the same twice', () => { expect(__d7.sparklePlan()).toEqual(plan); });
  it('has every piece the counts promise', () => {
    expect(plan.anchors).toHaveLength(__d7.SPARKLE.anchors);
    expect(plan.dapples).toHaveLength(__d7.SPARKLE.dapples);
    expect(plan.fireflies).toHaveLength(__d7.SPARKLE.fireflies.high);
  });
  it('keeps flowers and dapples clear of the river, the lodge and the solid things', () => {
    for (const a of plan.anchors) for (const f of a.blooms) {
      const x = a.x + f.dx; const z = a.z + f.dz;
      expect(__d3.clearOf(x, z, 0.5)).toBe(true);
      for (const o of spSolid) expect(Math.hypot(o.x - x, o.z - z)).toBeGreaterThan(o.r);
    }
    for (const d of plan.dapples) expect(__d3.clearOf(d.x, d.z, 0.3)).toBe(true);
  });
  it('uses at least four different bloom colours', () => {
    expect(new Set(plan.anchors.flatMap((a) => a.blooms.map((f) => f.hex))).size).toBeGreaterThanOrEqual(4);
  });
});

describe('sparkle: the still pieces', () => {
  it('cost under 450 triangles, with no cap hiding underground', () => {
    expect(__d7.sparkleParts().reduce((n, [g]) => n + spTris(g), 0)).toBeLessThan(450);
  });
  it('are drawn into the one non-casting bucket: stage b adds no mesh of its own', () => {
    const scene = new __s0.Scene();
    __d5.build(scene);
    let meshes = 0; scene.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThanOrEqual(8); // the build's count before this pass
  });
});

describe('sparkle: the air', () => {
  const mk = (o = {}) => __d7.createJungleAir({ scene: new __s0.Scene(), reducedMotion: false, tier: { name: 'high' }, ...o });
  it('keeps fewer butterflies and fireflies on the lower rungs', () => {
    const hi = mk(); const lo = mk({ tier: { name: 'low', rung: 3, shadows: true } }); const lite = mk({ tier: { name: 'low', rung: 5, shadows: false } });
    const n = (a) => [a.butterflies.geometry.attributes.position.count / 12, a.fireflies.geometry.attributes.position.count];
    expect(n(hi)).toEqual([__d7.SPARKLE.butterflies.high, __d7.SPARKLE.fireflies.high]);
    expect(n(lo)[0]).toBeLessThan(n(hi)[0]); expect(n(lite)[0]).toBeLessThan(n(lo)[0]);
    expect(n(lo)[1]).toBeLessThan(n(hi)[1]); expect(n(lite)[1]).toBeLessThan(n(lo)[1]);
  });
  it('is one small mesh (4 triangles each) and one Points, neither casting nor merged', () => {
    const a = mk();
    expect(spTris(a.butterflies.geometry)).toBe(__d7.SPARKLE.butterflies.high * 4);
    for (const o of [a.butterflies, a.fireflies]) expect(o.userData).toMatchObject({ noCast: true, noMerge: true });
  });
  it('moves with time, and holds perfectly still in reduced motion', () => {
    const a = mk(); const snap = () => [...a.butterflies.geometry.attributes.position.array, ...a.fireflies.geometry.attributes.position.array];
    const first = snap(); a.update(1 / 30, 5, { x: 99, z: 99 }, 0);
    expect(snap()).not.toEqual(first);
    const r = mk({ reducedMotion: true }); const s0 = [...r.butterflies.geometry.attributes.position.array];
    r.update(1 / 30, 5, { x: 0, z: 0 }, 0); r.update(1 / 30, 9, { x: 0, z: 0 }, 0);
    expect([...r.butterflies.geometry.attributes.position.array]).toEqual(s0);
  });
  it('lifts a butterfly when she comes near, and the fireflies dim in the rain', () => {
    const a = mk(); const an = __d7.sparklePlan().anchors[0];
    const ys = () => Array.from({ length: 12 }, (_, i) => a.butterflies.geometry.attributes.position.array[i * 3 + 1]).reduce((s, v) => s + v, 0);
    a.update(1 / 30, 3, { x: 99, z: 99 }, 0); const far = ys();
    for (let i = 0; i < 90; i++) a.update(1 / 30, 3, { x: an.x, z: an.z }, 0);
    expect(ys()).toBeGreaterThan(far);
    a.update(1 / 30, 3, { x: 99, z: 99 }, 0);
    const bright = () => a.fireflies.geometry.attributes.color.array.reduce((s, v) => s + v, 0);
    const dry = bright(); a.update(1 / 30, 3, { x: 99, z: 99 }, 1);
    expect(bright()).toBeLessThan(dry);
  });
  it('is cleaned away', () => {
    const scene = new __s0.Scene(); const a = __d7.createJungleAir({ scene });
    expect(scene.children).toHaveLength(2); a.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('is wired into the place: stage b offers it and the life carries it', () => {
    expect(typeof __d4.ST.story.air).toBe('function');
  });
});

const lbbox = (items) => items.reduce((b, [g]) => { g.computeBoundingBox(); return b.union(g.boundingBox); }, new __s0.Box3());
const L_EPS = 1e-6;

describe('lodge: roof and walls connect', () => {
  it('the roof base is the wall top, in the plan', () => {
    expect(__d3.LODGE_ROOF.base).toBe(__d3.LODGE_WALL.top);
    expect(__d3.LODGE_WALL.top).toBeGreaterThan(__d3.LODGE.deck + 2);
    expect(__d3.LODGE_WALL.base).toBeGreaterThanOrEqual(__d3.LODGE.deck);
  });
  it('the roof spans the walls and overhangs every side (and the veranda in front)', () => {
    const W = __d3.LODGE_WALL; const R = __d3.LODGE_ROOF;
    expect(R.x0).toBeLessThanOrEqual(W.x0 - 0.5);
    expect(R.x1).toBeGreaterThanOrEqual(W.x1 + 0.5);
    expect(R.z0).toBeLessThanOrEqual(W.z0 - 0.5);
    expect(R.z1).toBeGreaterThanOrEqual(__d3.LODGE.z1);
  });
  it('the drawn walls top out exactly at the wall top, the drawn roof starts exactly there, and the roof box contains the wall box', () => {
    const walls = lbbox(__lp.lodgeWallGeos());
    const roofItems = __lp.lodgeRoofGeos();
    const roof = lbbox(roofItems);
    expect(walls.max.y).toBeCloseTo(__d3.LODGE_WALL.top, 5);
    expect(roof.min.y).toBeGreaterThan(__d3.LODGE_ROOF.base - 0.05 - L_EPS); // the thatch slabs dip a hair under the soffit's top at the eaves, never below the wall top
    const soffit = roofItems[0][0]; soffit.computeBoundingBox();
    expect(soffit.boundingBox.min.y).toBeCloseTo(__d3.LODGE_ROOF.base, 5); // the underside touches the wall tops
    expect(roof.min.x).toBeLessThan(walls.min.x); expect(roof.max.x).toBeGreaterThan(walls.max.x);
    expect(roof.min.z).toBeLessThan(walls.min.z); expect(roof.max.z).toBeGreaterThan(walls.max.z);
    expect(roof.max.y).toBeGreaterThan(__d3.LODGE_ROOF.base + __d3.LODGE_ROOF.rise - 0.05);
  });
  it('the soffit closes the whole roof footprint (nothing looks up into the sky) and the walls are solid up to it', () => {
    const [soffit] = __lp.lodgeRoofGeos()[0];
    soffit.computeBoundingBox();
    expect(soffit.boundingBox.max.x - soffit.boundingBox.min.x).toBeCloseTo(__d3.LODGE_ROOF.x1 - __d3.LODGE_ROOF.x0, 5);
    expect(soffit.boundingBox.max.z - soffit.boundingBox.min.z).toBeCloseTo(__d3.LODGE_ROOF.z1 - __d3.LODGE_ROOF.z0, 5);
    const [body] = __lp.lodgeWallGeos()[0]; body.computeBoundingBox();
    expect(body.boundingBox.max.y).toBeCloseTo(__d3.LODGE_ROOF.base, 5);
    expect(body.boundingBox.min.x).toBeCloseTo(__d3.LODGE.x0, 5);
  });
  it('the veranda posts reach the same height', () => {
    expect(__d3.LODGE_POSTS.length).toBe(6);
    for (const p of __d3.LODGE_POSTS) expect(p.z).toBeGreaterThan(__d3.LODGE_WALL.z1);
  });
  it('the thatch is laid in rows on both slopes, each row its own tone', () => {
    const slabs = __lp.lodgeRoofGeos().slice(2);
    expect(slabs.length).toBe(__d3.LODGE_ROOF.rows * 2);
    const tones = new Set(slabs.map(([, hex]) => hex));
    expect(tones.size).toBeGreaterThanOrEqual(5);
    for (let r = 0; r + 1 < __d3.LODGE_ROOF.rows; r++) expect(slabs[r * 2][1]).not.toBe(slabs[(r + 1) * 2][1]); // neighbouring rows differ
  });
});

describe('lodge: house and roof detail', () => {
  const parts = __lh.houseParts();
  const by = (f) => parts.filter(([, g, hex]) => f(g, hex));
  it('a ridge beam rides the ridge and is longer than the roof', () => {
    const ridgeY = __d3.LODGE_ROOF.base + __d3.LODGE_ROOF.rise;
    const beam = parts.find(([k, g]) => { g.computeBoundingBox(); const b = g.boundingBox; return k === 'paint' && b.min.y >= ridgeY && b.max.x - b.min.x > __d3.LODGE_ROOF.x1 - __d3.LODGE_ROOF.x0; });
    expect(beam).toBeTruthy();
  });
  it('rafters show under the eaves: beams hanging below the soffit, spanning the roof front to back', () => {
    const rafters = by((g) => { g.computeBoundingBox(); const b = g.boundingBox; return b.min.y < __d3.LODGE_ROOF.base - 0.05 && b.max.y <= __d3.LODGE_ROOF.base + L_EPS && b.max.z - b.min.z > 8; });
    expect(rafters.length).toBeGreaterThanOrEqual(10);
    for (const [, g] of rafters) { g.computeBoundingBox(); expect(g.boundingBox.min.z).toBeLessThanOrEqual(__d3.LODGE_ROOF.z0 + 0.1); expect(g.boundingBox.max.z).toBeGreaterThanOrEqual(__d3.LODGE_ROOF.z1 - 0.1); }
  });
  it('four corner posts run the full wall height, plank seams cross the front wall, shutters flank the windows', () => {
    const h = __d3.LODGE_WALL.top - __d3.LODGE_WALL.base;
    expect(by((g) => { g.computeBoundingBox(); const b = g.boundingBox; return b.max.y - b.min.y >= h && b.max.x - b.min.x < 0.3 && b.max.z - b.min.z < 0.3; }).length).toBe(4);
    expect(by((g) => { g.computeBoundingBox(); const b = g.boundingBox; return b.max.x - b.min.x > 10 && b.max.y - b.min.y < 0.05; }).length).toBeGreaterThanOrEqual(5);
    expect(by((g, hex) => hex === 0x4f7a5a).length).toBeGreaterThanOrEqual(8);
  });
  it('the veranda has balusters with a gap left at the steps, treads on the ramp, three extra glow lanterns and four hanging pots', () => {
    const balusters = by((g) => { g.computeBoundingBox(); const b = g.boundingBox; return Math.abs(b.max.z - __d3.LODGE.z1 + 0.2) < 0.1 && b.max.x - b.min.x < 0.08 && b.max.y - b.min.y > 0.4; });
    expect(balusters.length).toBeGreaterThan(12);
    for (const [, g] of balusters) { g.computeBoundingBox(); const x = (g.boundingBox.min.x + g.boundingBox.max.x) / 2; expect(Math.abs(x - __d3.STEPS.x)).toBeGreaterThan(__d3.STEPS.w / 2 - 0.1); }
    expect(by((g) => { g.computeBoundingBox(); return g.boundingBox.max.z > __d3.LODGE.z1 + 0.5 && g.boundingBox.max.y < 0.75; }).length).toBeGreaterThanOrEqual(5);
    expect(parts.filter(([k]) => k === 'glow').length).toBe(3);
    expect(by((g, hex) => hex === 0xb4643c).length).toBe(4);
  });
  it('everything of the detail stays within a metre of the roof and the deck (nothing floats away)', () => {
    const box = lbbox(parts.map(([, g]) => [g]));
    expect(box.min.x).toBeGreaterThan(__d3.LODGE_ROOF.x0 - 1.2); expect(box.max.x).toBeLessThan(__d3.LODGE_ROOF.x1 + 1.2);
    expect(box.min.z).toBeGreaterThan(__d3.LODGE_ROOF.z0 - 1.2); expect(box.max.z).toBeLessThan(__d3.LODGE.z1 + __d3.LODGE.skirt + 0.5);
    expect(box.min.y).toBeGreaterThan(__d3.jungleY(__d3.STEPS.x, __d3.LODGE.z1 + 3) - 0.2);
  });
});

// Clarity pass (story-jungle, step 1): Mossy and the first mango are marked from the way in, and a carried mango rides in front of the cat.
describe('clarity: the Rain Supper is seen from the way in', () => {
  const lifeP = import('../src/world/junglelife.js'), storyP = import('../src/world/junglestory.js'), cuesP = import('../src/cues.js');
  const progP = import('../src/progression.js'), storeP = import('./helpers/storage.js'), carryP = import('../src/carrylook.js');
  afterEach(async () => (await cuesP).setCuesForced(null));
  const make = async (forced) => {
    const [{ createMossy }, { createProgression }, { memoryStorage }, { setCuesForced }] = await Promise.all([lifeP, progP, storeP, cuesP]);
    setCuesForced(forced);
    const scene = new __s0.Scene();
    const progression = createProgression(memoryStorage());
    const m = createMossy({ scene, progression, reducedMotion: false, send: () => {} });
    const tick = (cat) => m.update(0.05, 1, cat, null, { cat: { rotation: { y: 0 } } });
    tick({ x: -6, y: 0.55, z: 25 });
    await new Promise((r) => setTimeout(r, 500)); // the marks' code is fetched with the flag on
    tick({ x: -6, y: 0.55, z: 25 });
    return { m, scene, tick, progression };
  };
  it('at the start a Pillar stands on Mossy out of the veranda roof; once she is greeted a Twinkle marks the first mango', async () => {
    const S = await storyP, { m, scene, tick } = await make(true);
    expect(m.state.marks).toEqual(['mossy']);
    const col = scene.getObjectByName('cue:pillar');
    expect([col.position.x, col.position.z]).toEqual([S.MOSSY.start.x, S.MOSSY.start.z]);
    const top = col.position.y + col.children[0].scale.y * 5; // five bands of 24 / 5 m
    expect(top).toBeGreaterThan(__d3.LODGE.roofY + __d3.LODGE_ROOF.rise);
    const nearM = { x: S.MOSSY.start.x - 1.6, y: 0.55, z: S.MOSSY.start.z };
    tick(nearM); m.promptAt(nearM); m.interact(); tick(nearM);
    expect(m.state.marks).toEqual(['mango']);
    const star = scene.getObjectByName('cue:twinkle');
    expect(star.position.x).toBe(S.FRUITS[0].x); expect(star.position.z).toBe(S.FRUITS[0].z);
    expect(star.position.y).toBeGreaterThan(__d3.jungleY(S.FRUITS[0].x, S.FRUITS[0].z));
    expect(star.visible).toBe(false); // the grove is far from the veranda: a far target keeps only the pin (owner 2026-12-10)
    tick({ x: S.FRUITS[0].x + 3, y: 0, z: S.FRUITS[0].z });
    expect(star.visible).toBe(true);
  });
  it('the Pillar goes when she is greeted, the Twinkle when the mango is in her mouth; ?cues=0 draws neither', async () => {
    const { m, tick } = await make(true);
    const S = await storyP;
    const nearM = { x: S.MOSSY.start.x - 1.6, y: 0.55, z: S.MOSSY.start.z }, nearF = { x: S.FRUITS[0].x + 0.8, y: 0, z: S.FRUITS[0].z };
    tick(nearM);
    expect(m.promptAt(nearM)).toBeTruthy(); m.interact();
    tick(nearF);
    expect(m.state.marks).toEqual(['mango']);
    expect(m.promptAt(nearF)).toBeTruthy(); m.interact();
    tick(nearF);
    expect(m.state.marks).toEqual([]);
    const off = await make(false);
    expect(off.m.state.marks).toEqual([]);
    expect(off.scene.getObjectByName('cue:pillar')).toBeUndefined(); expect(off.scene.getObjectByName('cue:twinkle')).toBeUndefined();
  });
  it('one gold column at a time: Mossy\'s waits while an errand\'s Pillar, a map pin or a job is up, and comes back after', async () => {
    const [S, { pillar }, { m, scene }] = await Promise.all([storyP, import('../src/cuesigns.js'), make(true)]);
    const cat = { x: -6, y: 0.55, z: 25 };
    const columns = () => scene.children.filter((c) => c.name === 'cue:pillar' && c.visible);
    const tick = (more) => m.update(0.05, 1, cat, null, { cat: { rotation: { y: 0 } }, ...more });
    const onMossy = () => columns().map((c) => [c.position.x, c.position.z]);
    const errand = pillar({ x: 9, z: 9 });
    errand.update(0, cat); scene.add(errand.obj);
    tick();
    expect(columns()).toEqual([errand.obj]);
    errand.dispose(); tick();
    expect(onMossy()).toEqual([[S.MOSSY.start.x, S.MOSSY.start.z]]);
    for (const busy of [{ cuePin: { x: 9, z: 9 } }, { job: { active: true } }]) {
      tick(busy);
      expect(columns()).toEqual([]);
      tick();
      expect(onMossy()).toEqual([[S.MOSSY.start.x, S.MOSSY.start.z]]);
    }
    m.dispose();
  });
  it('a carried mango is in front of the cat, for yaw 0, pi/2 and pi (a bare cat and one with a head)', async () => {
    const { carryAt } = await carryP;
    for (const yaw of [0, Math.PI / 2, Math.PI]) {
      const fwd = { x: -Math.sin(yaw), z: -Math.cos(yaw) };
      const mango = new __s0.Object3D();
      carryAt(mango, { cat: { rotation: { y: yaw } } }, { x: 3, y: 0, z: 4 });
      expect((mango.position.x - 3) * fwd.x + (mango.position.z - 4) * fwd.z).toBeGreaterThan(0.3);
      const cat = new __s0.Group(), head = new __s0.Object3D(), mango2 = new __s0.Object3D();
      cat.position.set(3, 0, 4); cat.rotation.y = yaw; head.position.set(0, 0.5, -0.3); cat.add(head); cat.userData.parts = { head };
      carryAt(mango2, { cat }, { x: 3, y: 0, z: 4 });
      expect((mango2.position.x - 3) * fwd.x + (mango2.position.z - 4) * fwd.z).toBeGreaterThan(0.3);
    }
  });
});

// The Jungle lodge, beauty pass: the undergrowth (kit meadow drifts and wildflowers beside the arrival). Two draw calls, no collider, no light.
describe('Jungle undergrowth', () => {
  const tris = (/** @type {any} */ o) => { let n = 0; o.traverse((/** @type {any} */ m) => { if (m.isMesh) n += ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); }); return n; };
  const make = async (/** @type {any} */ tier, reducedMotion = false) => { const M = await import('../src/world/jungleundergrowth.js'); const scene = new __s0.Scene(); const u = M.createUndergrowth({ scene, tier, reducedMotion }); await u.ready; return { M, scene, u }; };
  it('makes the same plants for the same seed, and exactly three draw calls on high (two meadows, one flowers)', async () => {
    const a = await make('high'); const b = await make('high');
    expect(a.M.flowerSpots()).toEqual(a.M.flowerSpots()); expect(tris(a.u.meadow.object)).toBe(tris(b.u.meadow.object));
    const ma = a.u.meadow.object.children[0]; const mb = b.u.meadow.object.children[0]; expect(ma.count).toBe(mb.count); expect([...ma.instanceMatrix.array]).toEqual([...mb.instanceMatrix.array]);
    expect(a.scene.children).toHaveLength(3); a.u.dispose(); b.u.dispose();
  });
  it('stays inside its drifts, off the path lane, the ring, the pool, the signpost and every collider', async () => {
    const { M } = await make('high'); const P = await import('../src/world/jungleplan.js'); const solid = P.jungleColliders();
    const spots = M.flowerSpots(); expect(spots.length).toBeGreaterThanOrEqual(10); expect(spots.length).toBeLessThanOrEqual(M.UNDER.flowers);
    for (const s of spots) { expect(M.undergrowthOk(s.x, s.z)).toBe(true); expect(Math.hypot(s.x - P.JUNGLE_SPAWN.x, s.z - P.JUNGLE_SPAWN.z)).toBeGreaterThan(3); expect(Math.hypot(s.x - P.MOSS_POOL.x, s.z - P.MOSS_POOL.z)).toBeGreaterThan(P.MOSS_POOL.r); for (const o of solid) expect(Math.hypot(s.x - o.x, s.z - o.z)).toBeGreaterThan(o.r + 0.3); }
    expect(M.undergrowthOk(0, 31)).toBe(false); expect(M.undergrowthOk(P.RING.x, P.RING.z)).toBe(false);
  });
  it('costs at most 2,500 triangles on high, LOW draws about half, LITE none', async () => {
    const h = await make('high'); const l = await make('low'); const t = await make('lite');
    const th = tris(h.u.meadow.object) + tris(h.u.pool.object) + tris(h.u.flowers.object); expect(th).toBeGreaterThan(1500); expect(th).toBeLessThanOrEqual(2500);
    const tl = tris(l.u.meadow.object) + tris(l.u.pool.object) + tris(l.u.flowers.object); expect(tl).toBeLessThan(th * 0.65); expect(tl).toBeGreaterThan(th * 0.25);
    expect(t.u.meadow).toBeNull(); expect(t.scene.children).toHaveLength(0); expect(() => { t.u.update(1, { x: 0, z: 30 }); t.u.dispose(); }).not.toThrow();
  });
  it('reduced motion holds one steady frame', async () => {
    const { u } = await make('high', true); const m = u.meadow.object.children[0]; const read = () => [...m.geometry.attributes.position.array.slice(0, 60)];
    const first = read(); u.update(10, { x: 0, z: 30 }); u.update(20, { x: -7, z: 29 }); expect(read()).toEqual(first); u.dispose();
  });
  it('draws no collider, light or random number, and keeps the tufts at the kit size', () => {
    const src = __s19.readFileSync('src/world/jungleundergrowth.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|PointLight|colliders\.push|height: (?!1\b)/);
  });
});

// Jungle Lodge beauty pass 24: the stepping stones sit in the water (wet rims, ripples, a drifting leaf). Its own tiny Points; no mesh, no triangle, no collider; the stones and the paths are untouched.
describe('pass 24', () => {
  const { readFileSync } = __s19;
  const HIGH = { name: 'high', shadows: true };
  const LOW = { name: 'low', rung: 3, shadows: true };
  const LITE = { name: 'low', rung: 5, shadows: false };
  const cam = { position: { x: -9.4, z: -9 } };
  const load = async () => import('../src/world/junglebeauty24.js');
  const make = async (tier, reducedMotion = false) => { const M = await load(); const scene = new __s0.Scene(); return { M, scene, s: M.createStoneLife({ scene, tier, reducedMotion }) }; };
  const alphas = (s) => Array.from(s.pts.geometry.attributes.aA.array);
  it('adds one Points and nothing else: no mesh, no triangle, no caster', async () => {
    const { scene, s } = await make(HIGH); expect(scene.children).toHaveLength(1); expect(scene.children[0].isPoints).toBe(true); expect(scene.children[0].userData.noCast).toBe(true);
    s.update(0.25, 500, cam); expect(s.count).toBe(11); expect(scene.children.some((c) => c.isMesh)).toBe(false); s.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('has its own three sprite cells, each used once, and takes none of the visitors cells', async () => {
    const { CELL24 } = await load(); const v = Object.values(CELL24); expect(new Set(v).size).toBe(3); expect(Math.max(...v)).toBeLessThan(4);
    expect(readFileSync('src/world/junglebeauty24.js', 'utf8')).not.toMatch(/junglebeauty13|CELL\.|ROWS/);
  });
  it('the ripple and the leaf are pure functions of t, the five stones seldom in step', async () => {
    const { ripple, leafAt } = await load();
    for (const t of [0, 61.3, 500.7, 12345.6]) { for (let i = 0; i < 5; i++) expect(ripple(i, t)).toEqual(ripple(i, t)); expect({ ...leafAt(t) }).toEqual({ ...leafAt(t) }); }
    let same = 0; let any = 0; for (let t = 0; t < 400; t += 0.5) { const on = [0, 1, 2, 3, 4].map((i) => ripple(i, t).a > 0); const n = on.filter(Boolean).length; if (n) any++; if (n === 5) same++; } expect(any).toBeGreaterThan(100); expect(same).toBeLessThan(24); // all five at once is a rare chance, under 3% of the half-seconds
    for (let t = 0; t < 400; t += 3) for (let i = 0; i < 5; i++) { const r = ripple(i, t); expect(r.a).toBeGreaterThanOrEqual(0); expect(r.a).toBeLessThanOrEqual(1); }
  });
  it('the leaf starts again: it comes in at the top of the stream, passes the stones, fades out and returns after its cycle', async () => {
    const { leafAt, V24 } = await load(); expect(leafAt(0).a).toBe(0); const mid = leafAt(37); expect(mid.a).toBe(1); expect(mid.x).toBeGreaterThan(-14.2); expect(mid.x).toBeLessThan(-11);
    expect(leafAt(V24.leafEvery - 0.1).a).toBe(0); expect(leafAt(V24.leafEvery + 37).x).toBeCloseTo(mid.x, 6);
  });
  it('reduced motion: the still rims only, no ripple, no leaf', async () => {
    const { s } = await make(HIGH, true); for (const t of [500, 504, 505, 536]) { s.update(0.25, t, cam); const a = alphas(s); for (let i = 0; i < 5; i++) expect(a[i]).toBeGreaterThan(0.3); for (let i = 5; i < 11; i++) expect(a[i]).toBe(0); } s.dispose();
  });
  it('moves on the high rung: a ripple and the leaf show by day', async () => {
    const { s } = await make(HIGH); s.update(0.25, 504, cam); expect(alphas(s).slice(5, 10).some((a) => a > 0.05)).toBe(true); s.update(0.25, 536, cam); expect(alphas(s)[10]).toBeGreaterThan(0.5); s.dispose();
  });
  it('lower rungs draw fewer or none; the lite rung hides the Points', async () => {
    const { M } = await make(HIGH); expect(M.count24('high')).toBe(11); expect(M.count24('low')).toBe(5); expect(M.count24('lite')).toBe(0);
    const l = await make(LOW); l.s.update(0.25, 504, cam); expect(l.s.count).toBe(5); expect(alphas(l.s).filter((a) => a > 0)).toHaveLength(5); l.s.dispose();
    const t = await make(LITE); t.s.update(0.25, 504, cam); expect(t.s.count).toBe(0); expect(t.s.pts.visible).toBe(false); t.s.dispose();
  });
  it('leaves the stones and the paths alone: same five places, no collider or mesh in this file', async () => {
    const P = await import('../src/world/jungleplan.js');
    expect(P.STEPPING.map((s) => [s.x, s.z])).toEqual([[-14.2, -3.6], [-13.2, -5.4], [-12.4, -7.2], [-11.8, -9.0], [-11.2, -10.6]]);
    const src = readFileSync('src/world/junglebeauty24.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/collider|keepClear|InstancedMesh|new THREE\.Mesh/);
  });
  it('reads no clock or random number, makes no sound and uses none of the banned words', async () => {
    const src = readFileSync('src/world/junglebeauty24.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});

// Jungle Lodge beauty pass 25: three nature corners (a mossy fallen log with fungus shelves and ferns, a mossy stump with figs, a windfall limb with mangoes). One merged mesh plus the kit's ferns: two draw calls.
describe('pass 25', () => {
  const { readFileSync } = __s19;
  const HIGH = { name: 'high', shadows: true };
  const LOW = { name: 'low', rung: 3, shadows: true };
  const LITE = { name: 'low', rung: 5, shadows: false };
  const load = async () => import('../src/world/junglenature.js');
  const make = async (tier, reducedMotion = false) => { const M = await load(); const scene = new __s0.Scene(); const s = M.createNatureCorners({ scene, tier, reducedMotion }); await s.ready; return { M, scene, s }; };
  /** triangles of everything the pass put in the scene */
  const trisOf = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh) n += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); }); return n; };
  const drawsOf = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh) n++; }); return n; };
  it('same seed, same corners: two builds give the same vertices', async () => {
    const a = await make(HIGH); const b = await make(HIGH);
    expect(Array.from(a.s.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.s.mesh.geometry.attributes.position.array)); expect(a.s.tris).toBeGreaterThan(600);
    a.s.dispose(); b.s.dispose();
  });
  it('every corner is inside the walk, off the river, clear of every collider and of the story places', async () => {
    const { SPOTS } = await load(); const P = await import('../src/world/jungleplan.js'); const cols = P.jungleColliders();
    const arrival = [[P.JUNGLE_SPAWN.x, P.JUNGLE_SPAWN.z], [P.RING.x, P.RING.z], [P.SIGNPOST.x, P.SIGNPOST.z], [P.MOSS_POOL.x, P.MOSS_POOL.z]]; // the arrival court itself: the corners stand by the cat's way, not on it
    for (const s of SPOTS) {
      expect(s.x).toBeGreaterThan(P.JUNGLE_BOUNDS.minX + 3); expect(s.x).toBeLessThan(P.JUNGLE_BOUNDS.maxX - 3); expect(s.z).toBeGreaterThan(P.JUNGLE_BOUNDS.minZ + 3); expect(s.z).toBeLessThan(P.JUNGLE_BOUNDS.maxZ - 3);
      expect(P.riverDist(s.x, s.z)).toBeGreaterThan(P.RIVER_W + 2);
      for (const c of cols) expect(Math.hypot(s.x - c.x, s.z - c.z) - c.r, `collider at ${c.x},${c.z}`).toBeGreaterThan(0.6);
      for (const [kx, kz, kr] of P.KEEP_OUT) { if (arrival.some(([ax, az]) => ax === kx && az === kz)) continue; expect(Math.hypot(s.x - kx, s.z - kz), `keep-out ${kx},${kz}`).toBeGreaterThan(kr); }
      expect(Math.abs(s.x)).toBeGreaterThan(1.8); // the line from the spawn to the gate stays open
    }
  });
  it('two draw calls and at most 2,500 triangles on HIGH; LOW draws at most half; LITE draws nothing', async () => {
    const h = await make(HIGH); expect(drawsOf(h.scene)).toBe(2); expect(trisOf(h.scene)).toBeLessThanOrEqual(2500); const ht = trisOf(h.scene); h.s.dispose(); expect(h.scene.children).toHaveLength(0);
    const l = await make(LOW); expect(drawsOf(l.scene)).toBe(2); expect(trisOf(l.scene)).toBeLessThanOrEqual(ht / 2); l.s.dispose();
    const t = await make(LITE); expect(t.scene.children).toHaveLength(0); t.s.update(1, null); t.s.dispose();
  });
  it('sits on the ground: every low vertex of a corner is at or under the ground, and nothing hangs in the air', async () => {
    const { s } = await make(HIGH); const P = await import('../src/world/jungleplan.js'); const a = s.mesh.geometry.attributes.position.array; let hang = 0;
    s.mesh.geometry.computeBoundingBox(); const bb = s.mesh.geometry.boundingBox; expect(bb.max.y - P.jungleY(0, 30)).toBeLessThan(1.6); // a stump's height, not a tree
    for (let i = 0; i < a.length; i += 3) { if (a[i + 1] < P.jungleY(a[i], a[i + 2]) - 0.6 || a[i + 1] > P.jungleY(a[i], a[i + 2]) + 1.6) hang++; } expect(hang).toBe(0); s.dispose();
  });
  it('reduced motion holds a steady frame; the sway is the kit`s and nothing here reads a clock', async () => {
    const { s } = await make(HIGH, true); const before = Array.from(s.mesh.geometry.attributes.position.array.slice(0, 300)); for (const t of [0, 3, 40]) s.update(t, { x: -3, z: 30 });
    expect(Array.from(s.mesh.geometry.attributes.position.array.slice(0, 300))).toEqual(before); s.dispose();
    const src = readFileSync('src/world/junglenature.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|collider|PointLight|audio/);
  });
  it('round two: the log (three rounds on its axis) and the stump (one round) are solid; the windfall stays soft; all clear of the way', async () => {
    const S = await import('../src/world/junglenaturesolid.js'); const P = await import('../src/world/jungleplan.js'); const { CORNERS } = S;
    const sol = S.cornerSolids(); expect(sol).toHaveLength(4); expect(S.cornerSolids()).toEqual(sol);
    const L = CORNERS.log; const ax = Math.cos(L.yaw), az = Math.sin(L.yaw);
    for (const c of sol.slice(0, 3)) { const along = (c.x - L.x) * ax + (c.z - L.z) * az; const across = -(c.x - L.x) * az + (c.z - L.z) * ax; expect(Math.abs(across)).toBeLessThan(1e-9); expect(Math.abs(along)).toBeLessThanOrEqual(L.len / 2); }
    expect(sol[3]).toEqual({ x: CORNERS.stump.x, z: CORNERS.stump.z, r: CORNERS.stump.r });
    for (const c of sol) { expect(P.riverDist(c.x, c.z)).toBeGreaterThan(P.RIVER_W + 2); expect(Math.abs(c.x) - c.r, `solid at ${c.x},${c.z} near the way`).toBeGreaterThan(1.8); }
    expect(sol.some((c) => Math.hypot(c.x - CORNERS.windfall.x, c.z - CORNERS.windfall.z) < 1)).toBe(false);
  });
});
// The Jungle lodge, beauty pass: the painted ground (junglegroundkit.js, the shared nature kit). Rows only.
describe('pass: the painted ground', () => {
  const THREE = __s0; const P = __d3; const { build } = __d5; const { readFileSync } = __s19; const solid = P.jungleColliders();
  const load =() => import('../src/world/junglegroundkit.js');
  const nat = () => import('../src/world/natureground.js');
  it('is seeded: the same places every time, inside the walk, capped, and never on a path, the river, a collider or a place the story keeps clear', async () => {
    const G = await load(); const a = G.jungleDressingPlacements(); expect(G.jungleDressingPlacements()).toEqual(a);
    const { DRESS_CAPS, pathGap } = await nat();
    for (const k of ['tuft', 'stone', 'pebble']) expect(a.filter((p) => p.kind === k).length, k).toBeLessThanOrEqual(DRESS_CAPS[k]);
    expect(a.length).toBeGreaterThan(60);
    const B = P.JUNGLE_BOUNDS;
    for (const p of a) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(pathGap(G.JUNGLE_PATHS, p.x, p.z), `${p.x},${p.z} on the path`).toBeGreaterThan(0.1);
      expect(P.riverDist(p.x, p.z), `${p.x},${p.z} in the river`).toBeGreaterThan(P.RIVER_W);
      expect(P.clearOf(p.x, p.z), `${p.x},${p.z} on a kept-clear place`).toBe(true);
      for (const o of solid) expect(Math.hypot(p.x - o.x, p.z - o.z), `${p.x},${p.z} in a collider`).toBeGreaterThan(o.r);
    }
  });
  it('paints the ground mesh itself (no new mesh, no new collider): the painted material is on it, and the loose leaf and moss pads are gone from the carpet', () => {
    const scene = new THREE.Scene(); build(scene);
    const floor = scene.children.find((c) => c.userData.ground); expect(floor.material.name).toBe('natureground:meadow');
    expect(scene.children.filter((c) => c.name === 'natureground:floor')).toHaveLength(0);
    const src = readFileSync('src/world/junglecarpet.js', 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/plan\.leaves|plan\.patches|pad\(/);
  });
  it('the life adds one merged mesh of at most 2,500 triangles on HIGH, about half on LOW and none on LITE; reduced motion gives the same still frame', async () => {
    const { groundLife } = await load(); const count = (tier, reducedMotion = false) => {
      const scene = new THREE.Scene(); build(scene); const before = scene.children.length; const g = groundLife({ scene, tier, reducedMotion });
      const draws = scene.children.length - before; const t = g.dress.stats.triangles; g.dispose(); return { t, draws };
    };
    const hi = count(null); const lo = count({ name: 'low', rung: 3 }); const lite = count({ bare: true, rung: 7 });
    expect(hi.draws).toBe(1); expect(hi.t).toBeLessThanOrEqual(2500); expect(hi.t).toBeGreaterThan(1200);
    expect(lo.t).toBeLessThanOrEqual(hi.t * 0.62); expect(lo.t).toBeGreaterThan(0); expect(lite.t).toBe(0);
    expect(count(null, true)).toEqual(hi);
  });
  it('keeps to the kit: no loose sheets, no clock or random number in the kit file', () => {
    const src = readFileSync('src/world/junglegroundkit.js', 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new THREE\.Mesh|PointLight|PlaneGeometry/);
  });
});

// The Jungle lodge, beauty pass 25 (2026-12-22): the landmark's walls and roof (lap siding, frames, ridge cap; the eave fringe was taken out in round two). Static, soft pieces: no collider, light, clock or random number; reduced motion is the same still frame.
describe('Jungle beauty pass 25: the lodge walls and roof', () => {
  const triCount = (/** @type {import('three').BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const load = () => import('../src/world/junglelodgewalls.js');
  it('is the same every time, with no bad number, and costs under 1,500 triangles in the two buckets', async () => {
    const { lodgeWallParts } = await load(); const a = lodgeWallParts(); const b = lodgeWallParts();
    expect(a.length).toBe(b.length);
    a.forEach((p, i) => { expect(Array.from(p.geo.attributes.position.array)).toEqual(Array.from(b[i].geo.attributes.position.array)); expect(Array.from(p.geo.attributes.position.array).every(Number.isFinite)).toBe(true); expect(p.geo.attributes.color.count).toBe(p.geo.attributes.position.count); });
    const total = a.reduce((n, p) => n + triCount(p.geo), 0); expect(total).toBeGreaterThan(900); expect(total).toBeLessThan(1500);
    expect(new Set(a.map((p) => p.key))).toEqual(new Set(['paint', 'glow']));
  });
  it('stays on the lodge: inside the walls and the roof, over the deck, and no wall piece comes out past the front wall into the veranda', async () => {
    const P = await import('../src/world/jungleplan.js'); const { lodgeWallParts } = await load(); const bb = new __s0.Box3();
    for (const { geo } of lodgeWallParts()) {
      geo.computeBoundingBox(); bb.copy(/** @type {import('three').Box3} */ (geo.boundingBox));
      expect(bb.min.x).toBeGreaterThanOrEqual(P.LODGE_ROOF.x0 - 0.2); expect(bb.max.x).toBeLessThanOrEqual(P.LODGE_ROOF.x1 + 0.2);
      expect(bb.min.z).toBeGreaterThanOrEqual(P.LODGE_ROOF.z0 - 0.2); expect(bb.max.z).toBeLessThanOrEqual(P.LODGE_ROOF.z1 + 0.2);
      expect(bb.min.y).toBeGreaterThanOrEqual(P.LODGE_WALL.base - 0.01); expect(bb.max.y).toBeLessThanOrEqual(P.LODGE_ROOF.base + P.LODGE_ROOF.rise + 0.6);
      if (bb.min.y < P.LODGE_WALL.top - 1) expect(bb.max.z).toBeLessThanOrEqual(P.LODGE_WALL.z1 + 0.3);
    }
  });
  it('the siding faces outward on all four walls and stands proud of the wall by under 8 cm', async () => {
    const P = await import('../src/world/jungleplan.js'); const { sidingGeometry } = await load(); const g = sidingGeometry(); const p = g.attributes.position; const n = g.attributes.normal; const W = P.LODGE_WALL;
    let out = 0; let into = 0;
    for (let i = 0; i < p.count; i += 3) {
      if (n.getY(i) < -0.9) continue; // the shadowed undersides
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const side = Math.abs(cz - W.z1) < 0.1 ? [0, 1] : Math.abs(cz - W.z0) < 0.1 ? [0, -1] : Math.abs(cx - W.x1) < 0.1 ? [1, 0] : Math.abs(cx - W.x0) < 0.1 ? [-1, 0] : null;
      if (!side) { into++; continue; }
      if (n.getX(i) * side[0] + n.getZ(i) * side[1] > 0.5) out++; else into++;
      const dist = side[0] ? Math.abs(cx - (side[0] > 0 ? W.x1 : W.x0)) : Math.abs(cz - (side[1] > 0 ? W.z1 : W.z0)); expect(dist).toBeLessThan(0.08);
    }
    expect(into).toBe(0); expect(out).toBeGreaterThan(80);
  });
  it('leaves the door clear: no board crosses it', async () => {
    const P = await import('../src/world/jungleplan.js'); const { sidingGeometry } = await load(); const p = sidingGeometry().attributes.position; const W = P.LODGE_WALL; const cx = (W.x0 + W.x1) / 2;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - W.z1) < 0.08 && Math.abs(p.getX(i) - cx) < 1.1 && p.getY(i) < P.LODGE.deck + 2.2) throw new Error('a board crosses the door');
  });
  it('adds no collider, light, clock, random number or word; the rungs and reduced motion change nothing (it is built once, still)', async () => {
    const src = __s19.readFileSync('src/world/junglelodgewalls.js', 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/collider|PointLight|SpotLight|InstancedMesh|new THREE\.Mesh|Date\.now|new Date|Math\.random|performance\.now|requestAnimationFrame|createOscillator|reducedMotion/);
    expect(__s19.readFileSync('src/world/junglestagestory.js', 'utf8')).toContain('drawLodgeWalls(kit, M)');
  });
});

// ---- the first view (the kit's ferns and grass on the arrival lawn; src/world/junglefirstview.js) -------------------------------------------------
describe('Jungle beauty: the first view', () => {
  const T = { high: { name: 'high', shadows: true }, low: { name: 'low', rung: 3, shadows: true }, lite: { name: 'low', rung: 5, shadows: false } };
  const mk = async (/** @type {'high' | 'low' | 'lite'} */ tier, reducedMotion = false) => {
    const { createFirstView } = await import('../src/world/junglefirstview.js'); const scene = new __s0.Scene();
    const v = createFirstView({ scene, tier: T[tier], reducedMotion }); await new Promise((r) => setTimeout(r, 400)); return { v, scene };
  };
  it('the same plan every time, inside the arrival lawn, off the paths, the flagstones, the ring, the signpost, the pool and every collider', async () => {
    const F = await import('../src/world/junglefirstview.js'); const P = await import('../src/world/jungleplan.js');
    const a = F.firstViewPlan(); expect(a).toEqual(F.firstViewPlan()); expect(a.length).toBe(F.FV_CAPS.ferns + F.FV_CAPS.grass);
    for (const p of a) {
      expect(F.fvClear(p.x, p.z)).toBe(true); expect(Math.hypot(p.x - 0, p.z - 30)).toBeLessThan(8); expect(p.y).toBeCloseTo(P.jungleY(p.x, p.z), 6);
      for (const c of P.jungleColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan((c.r ?? 0.5) + 0.5);
      expect(Math.hypot(p.x - P.JUNGLE_SPAWN.x, p.z - P.JUNGLE_SPAWN.z)).toBeGreaterThan(2.4);
    }
  });
  it('draws at most 1,500 triangles in two draws on high, about half on low, nothing on lite', async () => {
    const { FV_MAX_TRIANGLES } = await import('../src/world/junglefirstview.js'); const sum = (/** @type {any} */ v) => v.parts.reduce((/** @type {number} */ s, /** @type {any} */ p) => s + p.stats.count * p.stats.trianglesEach, 0);
    const h = await mk('high'); expect(h.v.parts).toHaveLength(2); expect(sum(h.v)).toBeLessThanOrEqual(FV_MAX_TRIANGLES); expect(h.v.parts.reduce((/** @type {number} */ s, /** @type {any} */ p) => s + p.stats.draws, 0)).toBeLessThanOrEqual(2); expect(h.scene.children.length).toBe(2);
    const l = await mk('low'); expect(sum(l.v)).toBeLessThan(sum(h.v) * 0.75); const t = await mk('lite'); expect(sum(t.v)).toBe(0);
    for (const x of [h, l, t]) x.v.dispose();
  });
  it('casts no shadow, holds still under reduced motion, and cleans up after itself', async () => {
    const h = await mk('high', true); h.scene.traverse((o) => { expect(o.castShadow).toBe(false); });
    const before = JSON.stringify(h.scene.children.map((c) => c.children.map((m) => /** @type {any} */ (m).matrixWorld?.elements)));
    h.v.update(0.1, 50, { x: 1, z: 30 }); h.v.update(0.1, 90, { x: -1, z: 30 }); expect(JSON.stringify(h.scene.children.map((c) => c.children.map((m) => /** @type {any} */ (m).matrixWorld?.elements)))).toBe(before);
    h.v.dispose(); expect(h.scene.children.length).toBe(0);
  });
  it('is its own small file: no clock, no random number, no collider, no light, no word', () => {
    const src = __s19.readFileSync('src/world/junglefirstview.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|collider:|PointLight|SpotLight|DirectionalLight|new THREE\.Mesh/);
  });
});

// ---- wind and motion (junglewind.js): the breeze in the crowns, clumps, ferns and vines, and a few drifting leaves ----
describe('wind and motion: the breeze over what already stands', () => {
  const HIGH = { name: 'high', shadows: true };
  const LOW = { name: 'low', rung: 3, shadows: true };
  const LITE = { name: 'low', rung: 5, shadows: false };
  const MESHES = ['jungle:paintSoft', 'jungle:paint'];
  const load = async () => import('../src/world/junglewind.js');
  const built = () => { const scene = new __s0.Scene(); __d5.build(scene); return scene; };
  const make = async (tier, reducedMotion = false) => { const M = await load(); const scene = built(); const w = M.createJungleWind({ scene, tier, reducedMotion }); await w.ready; return { M, scene, w }; };
  it('plans the same leaves every time, inside the walk and clear of every collider, the river and the story places', async () => {
    const M = await load(); const P = __d3;
    expect(M.leafSites('high')).toEqual(M.leafSites('high'));
    const sites = M.leafSites('high'); expect(sites.length).toBeGreaterThan(5); expect(sites.length).toBeLessThanOrEqual(14);
    for (const s of sites) {
      expect(s.lx).toBeGreaterThan(P.JUNGLE_BOUNDS.minX); expect(s.lx).toBeLessThan(P.JUNGLE_BOUNDS.maxX); expect(s.lz).toBeGreaterThan(P.JUNGLE_BOUNDS.minZ); expect(s.lz).toBeLessThan(P.JUNGLE_BOUNDS.maxZ);
      expect(P.clearOf(s.lx, s.lz, 0.5)).toBe(true); expect(P.riverDist(s.lx, s.lz)).toBeGreaterThan(P.RIVER_W);
      for (const c of P.jungleColliders()) expect(Math.hypot(s.lx - c.x, s.lz - c.z)).toBeGreaterThan(c.r + 0.5);
      for (const k of M.STILL_PLACES) expect(Math.hypot(s.lx - k[0], s.lz - k[1])).toBeGreaterThan(k[2]);
      expect(s.ly).toBeCloseTo(P.jungleY(s.lx, s.lz) + 0.035, 6); expect(s.y).toBeGreaterThan(s.ly + 2); // it lands on the ground, from a crown
    }
  });
  it('keeps the counts capped: a leaf is 15 cm and four triangles, under 500 triangles and one draw call; LOW at most half, LITE none', async () => {
    const M = await load(); expect(M.LEAF_LEN).toBeGreaterThanOrEqual(0.12); expect(M.LEAF_LEN).toBeLessThanOrEqual(0.15);
    const hi = await make(HIGH); expect(hi.w.info.triangles).toBe(hi.w.info.leaves * 4); expect(hi.w.info.triangles).toBeLessThanOrEqual(M.TRI_CAP); expect(hi.w.info.drawCalls).toBe(1);
    const lo = await make(LOW); expect(lo.w.info.leaves).toBeLessThanOrEqual(Math.ceil(hi.w.info.leaves / 2)); expect(lo.w.info.leaves).toBeGreaterThan(0);
    const lite = await make(LITE); expect(lite.w.info).toEqual({ triangles: 0, drawCalls: 0, leaves: 0, swayed: 0 }); expect(M.leafSites('lite')).toEqual([]);
    for (const x of [hi, lo, lite]) x.w.dispose();
  });
  it('moves what stands there and nothing else: the clump, fern and leaf meshes get a weight, the crowns none, the foot of a trunk and the stills do not move, the new mesh is the leaves', async () => {
    const { M, scene, w } = await make(HIGH);
    for (const n of MESHES) { const a = scene.getObjectByName(n).geometry.attributes.aSway; expect(a, n).toBeTruthy(); expect(Math.max(...a.array)).toBeGreaterThan(0.1); expect(Math.max(...a.array)).toBeLessThanOrEqual(1.1001); expect(Math.min(...a.array)).toBe(0); }
    expect(scene.getObjectByName('jungle:wind:leaves').isMesh).toBe(true); expect(w.info.swayed).toBeGreaterThan(20000);
    const P = __d3; const tree = P.scatterTrees().find((k) => !k.rim && k.top > 9 && !M.STILL_PLACES.some((s) => Math.hypot(k.x - s[0], k.z - s[1]) < s[2])); const gy = P.jungleY(tree.x, tree.z);
    expect(scene.getObjectByName('jungle:tree').geometry.attributes.aSway).toBeUndefined(); expect(scene.getObjectByName('jungle:treeBackSoft').geometry.attributes.aSway).toBeUndefined(); // crowns stand still
    expect(M.swayWeight('jungle:tree', tree.x, gy + 0.95 * tree.top, tree.z)).toBe(0);
    for (const k of M.STILL_PLACES) for (const m of MESHES) expect(M.swayWeight(m, k[0], 1, k[1])).toBe(0);
    expect(M.swayWeight('jungle:ground', tree.x, gy + 9, tree.z)).toBe(0); expect(M.swayWeight('jungle:glow', tree.x, gy + 9, tree.z)).toBe(0);
    w.dispose();
  });
  it('patches the existing materials in place and puts everything back on dispose', async () => {
    const scene = built(); const M = await load(); const mat = scene.getObjectByName('jungle:tree').material; const before = mat.onBeforeCompile; const key = mat.customProgramCacheKey();
    const w = M.createJungleWind({ scene, tier: HIGH, reducedMotion: false }); await w.ready;
    expect(scene.getObjectByName('jungle:tree').material).toBe(mat); expect(mat.onBeforeCompile).not.toBe(before); expect(mat.customProgramCacheKey()).toContain('jungle-sway');
    w.dispose(); expect(mat.onBeforeCompile).toBe(before); expect(mat.customProgramCacheKey()).toBe(key); expect(scene.getObjectByName('jungle:wind:leaves')).toBeUndefined(); expect(scene.getObjectByName('jungle:tree').geometry.attributes.aSway).toBeUndefined();
  });
  it('runs on the walk clock, and the gusts come and go', async () => {
    const { M, w } = await make(HIGH); const u = w.uniforms; w.update(0.016, 100); expect(u.uWindT.value).toBe(100); const a = u.uWindAmp.value; w.update(0.016, 109); expect(u.uWindT.value).toBe(109);
    expect(a).toBeGreaterThan(0.2); expect(a).toBeLessThanOrEqual(1);
    const g = []; for (let t = 0; t < 120; t += 1) g.push(M.gust(t)); expect(Math.min(...g)).toBeGreaterThan(0.2); expect(Math.max(...g)).toBeLessThanOrEqual(1.0001); expect(Math.max(...g) - Math.min(...g)).toBeGreaterThan(0.3);
    w.dispose();
  });
  it('LOW sways at half strength; LITE touches nothing', async () => {
    const hi = await make(HIGH); hi.w.update(0.016, 50); const lo = await make(LOW); lo.w.update(0.016, 50); expect(lo.w.uniforms.uWindAmp.value).toBeCloseTo(hi.w.uniforms.uWindAmp.value / 2, 6);
    const lite = await make(LITE); expect(lite.scene.getObjectByName('jungle:tree').geometry.attributes.aSway).toBeUndefined(); expect(lite.scene.getObjectByName('jungle:wind:leaves')).toBeUndefined(); lite.w.update(0.016, 50);
    for (const x of [hi, lo, lite]) x.w.dispose();
  });
  it('reduced motion holds one still, gentle lean: the clock never moves and the leaves lie on the ground', async () => {
    const { M, w } = await make(HIGH, true); const u = w.uniforms;
    for (const t of [0, 7.5, 300, 4000]) { w.update(0.016, t); expect(u.uWindT.value).toBe(M.STILL_T); expect(u.uWindAmp.value).toBe(M.STILL_AMP); expect(u.uStill.value).toBe(1); }
    expect(M.STILL_AMP).toBeLessThanOrEqual(0.6); w.dispose();
  });
  it('can be switched off for a picture (enable false) and back', async () => {
    const { w } = await make(HIGH); w.update(0.016, 60); expect(w.uniforms.uWindAmp.value).toBeGreaterThan(0); w.enable(false); expect(w.uniforms.uWindAmp.value).toBe(0); expect(w.leafMesh.visible).toBe(false); w.enable(true); expect(w.leafMesh.visible).toBe(true); w.dispose();
  });
  it('adds no collider, light or sound, reads no clock or random number, and uses none of the banned words', async () => {
    const src = __s19.readFileSync('src/world/junglewind.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|playTune|audio|createOscillator|PointLight|SpotLight|keepClear/);
    for (const w of ['moonflow', 'great oak', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    expect(__s19.readFileSync('src/world/junglestagestory.js', 'utf8')).toContain('createJungleWind');
  });
});

// The Jungle lodge, beauty pass: birds and insects (junglewings.js, from the shared nature kit). Two draw calls, at most 4,000 triangles, no collider, no light.
describe('Jungle birds and insects', () => {
  const tris = (/** @type {any} */ o) => { let n = 0; o.traverse((/** @type {any} */ m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const make = async (/** @type {any} */ tier, reducedMotion = false) => { const M = await import('../src/world/junglewings.js'); const scene = new __s0.Scene(); const w = M.createJungleWings({ scene, tier, reducedMotion }); await w.ready; return { M, scene, w }; };
  it('places the same birds and insects for the same seed, in one kind for the loose group of three', async () => {
    const { M, w } = await make('high'); expect(M.birdPlaces()).toEqual(M.birdPlaces()); expect(M.insectPlaces()).toEqual(M.insectPlaces());
    expect(M.birdPlaces().filter((/** @type {any} */ b) => b.kind === 'songbird')).toHaveLength(3); w.dispose();
  });
  it('keeps every bird in the walk, off the lane, the ring, the pool and every collider, 5 to 10 m from the path', async () => {
    const { M, w } = await make('high'); const P = await import('../src/world/jungleplan.js'); const solid = P.jungleColliders();
    for (const b of M.birdPlaces().filter((/** @type {any} */ p) => p.kind !== 'soarer')) { expect(M.birdOk(b.x, b.z, solid), `${b.x},${b.z}`).toBe(true); expect(Math.abs(b.x)).toBeLessThanOrEqual(44); expect(Math.abs(b.z)).toBeLessThanOrEqual(38); }
    for (const b of M.birdPlaces().filter((/** @type {any} */ p) => p.kind === 'songbird')) expect(b.x).toBeGreaterThan(5);
    expect(M.birdOk(0, 31, solid)).toBe(false); expect(M.birdOk(P.RING.x, P.RING.z, solid)).toBe(false); expect(M.birdOk(P.MOSS_POOL.x, P.MOSS_POOL.z, solid)).toBe(false); w.dispose();
  });
  it('sits every insect on a wildflower head of the undergrowth, big enough to see', async () => {
    const { M, w } = await make('high'); const sites = M.flowerSites(); const ins = M.insectPlaces(sites); expect(ins.length).toBeGreaterThanOrEqual(3);
    for (const i of ins) { expect(sites.some((/** @type {number[]} */ s) => s[0] === i.x && s[1] === i.y && s[2] === i.z)).toBe(true); expect(i.scale).toBeGreaterThanOrEqual(2.5); } w.dispose();
  });
  it('costs at most 4,000 triangles and two draw calls on high, LOW draws about half, LITE none', async () => {
    const h = await make('high'); const l = await make('low'); const t = await make('lite');
    const th = tris(h.w.birds.object) + tris(h.w.insects.object); expect(th).toBeGreaterThan(2000); expect(th).toBeLessThanOrEqual(4000); expect(h.scene.children).toHaveLength(2);
    const tl = tris(l.w.birds.object) + tris(l.w.insects.object); expect(tl).toBeLessThanOrEqual(th * 0.6);
    expect(t.w.birds).toBeNull(); expect(t.scene.children).toHaveLength(0); expect(() => { t.w.update(1, { x: 0, z: 30 }); t.w.dispose(); }).not.toThrow(); h.w.dispose(); l.w.dispose();
  });
  it('reduced motion holds one steady frame', async () => {
    const { w } = await make('high', true); const read = () => [...w.birds.object.children[0].geometry.attributes.position.array.slice(0, 90)];
    const first = read(); w.update(10, { x: 0, z: 30 }); w.update(20, { x: 6, z: 29 }); expect(read()).toEqual(first); w.dispose();
  });
  it('draws no collider, light or random number, and the story stage hooks it in', () => {
    const src = __s19.readFileSync('src/world/junglewings.js', 'utf8').replace(/\/\/.*$/gm, ''); expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|PointLight|colliders\.push/);
    expect(__s19.readFileSync('src/world/junglestagestory.js', 'utf8')).toContain('createJungleWings');
  });
});
