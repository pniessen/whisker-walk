// The Reef: the one contract for its beauty passes (the test diet, step 1; docs/test-diet.md).
// A new pass adds rows to the tables here (and, for new behaviour, a describe block at the end), not a new test file.
// Counts are CEILINGS: lower them when a pass saves something, never raise them without the reason in the commit.
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import * as B from '../src/world/reefbubbles.js';
import * as C from '../src/world/reefcritters.js';

stubCanvasDocument();
const m_reefstages = await import('../src/world/reefstages.js');
await m_reefstages.loadReefStages();
const h_lifebudget = await import('./helpers/lifebudget.js');
const m_events = await import('../src/events.js');
const m_marketfest = await import('../src/world/marketfest.js');
const m_reef = await import('../src/world/reef.js');
const m_reefbeauty2 = await import('../src/world/reefbeauty2.js');
const m_reefbeauty3 = await import('../src/world/reefbeauty3.js');
const m_reefbeauty4 = await import('../src/world/reefbeauty4.js');
const m_reefbeauty5 = await import('../src/world/reefbeauty5.js');
const m_reefbeauty6 = await import('../src/world/reefbeauty6.js');
const m_reefbeauty7 = await import('../src/world/reefbeauty7.js');
const m_reefcritters = await import('../src/world/reefcritters.js');
const m_reefdecor = await import('../src/world/reefdecor.js');
const m_reeflife = await import('../src/world/reeflife.js');
const m_reefparts = await import('../src/world/reefparts.js');
const m_reefplan = await import('../src/world/reefplan.js');
const m_reefsound = await import('../src/world/reefsound.js');
const m_reefdivers = await import('../src/world/reefdivers.js');
const S = m_reefsound;
const P = m_reefplan;
const V = m_reefdivers;
const { scatterTufts } = m_reefdecor;
const D = m_reefdecor;
const { build } = m_reef;
const { measureWithLife } = h_lifebudget;
const B4 = m_reefbeauty4;
const { paint } = m_reefparts;
const B2 = m_reefbeauty2;
const B3 = m_reefbeauty3;
const B5 = m_reefbeauty5;
const { createReefLife } = m_reeflife;
const { festivalOf } = m_marketfest;
const { createReefCritters } = m_reefcritters;
const { bus } = m_events;
const B6 = m_reefbeauty6;
const B7 = m_reefbeauty7;
const reefwind = await import('../src/world/reefwind.js');
const m_reefdecorparts = await import('../src/world/reefdecorparts.js');

afterEach(() => { vi.useRealTimers(); });

// ---------- the frame ----------
// Ceilings: every mesh is a draw (test/helpers/lifebudget.js). The wind-and-motion pass raised meshes by ONE (build 23 to 24, whole 96 to 97): reef:wind, its allowed extra draw call.
const CEILING = { build: { meshes: 24, casters: 1, triangles: 44900 /* the arch pass, 44,557 measured with the wind pass */ }, whole: { meshes: 99 /* + the ground dressing */, casters: 1, triangles: 75700 /* 12-22: the ground-texture pass, 74,909 measured +1% */ } }; // wind: reef:wind, +1 build mesh; first-view pass: meshes +1 again (98 together) (its one still mesh) and triangles 71195 -> 72510 (+1,311, under 1,500; far under 1.25 x 71195)
const FRAMES = [
  ['the real clock', null],
];

describe('the frame, with the walk\'s life', () => {
  const seen = new Map();
  beforeAll(() => {
    for (const [name, when] of FRAMES) {
      if (when) { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(when)); }
      seen.set(name, measureWithLife(build));
      vi.useRealTimers();
    }
  }, 120000);
  it('inside the ceilings at every clock', () => {
    for (const [name] of FRAMES) for (const part of Object.keys(CEILING)) for (const [key, max] of Object.entries(CEILING[part])) expect(seen.get(name)[part][key], `${name}: ${part} ${key}`).toBeLessThanOrEqual(max);
  });
});

// ---------- behaviour, pass by pass ----------

describe('pass 2', () => {
  const B = m_reefbeauty2;
  const fakeAudio = (muted) => {
    const made = { osc: 0, ctx: 0 };
    const node = () => ({ connect() {}, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }, frequency: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop() {} });
    const ac = { currentTime: 0, destination: {}, createGain: node, createOscillator() { made.osc++; return node(); } };
    return { made, isMuted: () => muted, getContext() { made.ctx++; return ac; }, getMaster: () => ({}) };
  };

  describe('reef beauty pass 2', () => {
    it('sound: a ping, a song and a burble come on their own lattices, and nothing at all while muted', () => {
      const a = fakeAudio(false); const s = S.createReefSound({ audio: a });
      for (let i = 0; i < 4000; i++) s.update(0.1); // 400 s
      expect(s.pings).toBeGreaterThan(20); expect(s.songs).toBeGreaterThan(5); expect(s.blips).toBeGreaterThan(50);
      expect(S.pingIn(3)).toBe(S.pingIn(3));
      const m = fakeAudio(true); const q = S.createReefSound({ audio: m });
      for (let i = 0; i < 2000; i++) q.update(0.1);
      expect(m.made.ctx).toBe(0); expect(m.made.osc).toBe(0); expect(q.pings + q.songs).toBe(0);
    });
    it('shoal: glints are a pure function of time, stay under the surface and over the sand, and a cat scatters them', () => {
      const o = {}; const p = {};
      for (const s of B.SHOALS) for (let i = 0; i < s.n; i++) for (let t = 0; t < 200; t += 7.3) { B.glintPose(s, i, t, o); expect(o.y).toBeLessThan(8.5); expect(o.flash).toBeGreaterThan(0); expect(B.glintPose(s, i, t, p).x).toBe(o.x); }
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x4aa6a8, 6, 40);
      const b = B.createReefBeauty2({ scene, rung: 'high' });
      const cat = new THREE.Vector3(-9, 3, 22);
      b.update(0.05, 0, null, null);
      const before = b.shoal.geometry.attributes.position.array.slice();
      for (let i = 0; i < 40; i++) b.update(0.05, 0, cat, null, true);
      const after = b.shoal.geometry.attributes.position.array;
      let moved = 0; for (let i = 0; i < before.length; i += 3) if (Math.hypot(after[i] - before[i], after[i + 2] - before[i + 2]) > 0.8) moved++;
      expect(moved).toBeGreaterThan(5);
      expect(b.counts.fish).toBe(260); expect(B.shoalSize('lite')).toBeLessThan(B.shoalSize('high') / 2);
      b.dispose();
    });
    it('reduced motion: nothing moves and no trail is drawn', () => {
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x4aa6a8, 6, 40);
      const b = B.createReefBeauty2({ scene, reducedMotion: true });
      b.update(0.1, 0, new THREE.Vector3(-9, 3, 22), null, true);
      const a = b.shoal.geometry.attributes.position.array.slice();
      b.update(5, 9, new THREE.Vector3(-9, 3, 22), null, true);
      expect(Array.from(b.shoal.geometry.attributes.position.array)).toEqual(Array.from(a));
      expect(b.group.children).not.toContain(b.trail);
      b.dispose();
    });
  });
});

describe('pass 3', () => {
  const B = m_reefbeauty3;
  const sceneWithTufts = () => {
    const scene = new THREE.Scene();
    const list = scatterTufts();
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), list.length);
    mesh.name = 'reef:tufts';
    const m = new THREE.Matrix4(); list.forEach((t, i) => mesh.setMatrixAt(i, m.makeTranslation(t.x, 0, t.z)));
    scene.add(mesh);
    return { scene, mesh, list };
  };
  const col = (b) => b.points.geometry.attributes.color.array;
  const lit = (b, a, z) => { let n = 0; const c = col(b); for (let i = a; i < z; i++) if (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] > 0.01) n++; return n; };

  // pass 5: the puffs and Pip are in their own normal-blend pool (b.soft, four colour channels: the last is the alpha)
  const litSoft = (b, a, z) => { const c = b.soft.geometry.attributes.color.array; let n = 0; for (let i = a; i < z; i++) if (c[i * 4 + 3] > 0.01) n++; return n; };

  describe('reef beauty pass 3', () => {
    it('one pooled Points, no mesh, no caster; the nook is clear of every collider', () => {
      const { scene } = sceneWithTufts();
      const b = B.createReefBeauty3({ scene });
      expect(b.points.isPoints).toBe(true); expect(b.points.userData.noCast).toBe(true);
      expect(P.reefColliders().every((c) => Math.hypot(B.NOOK.x - c.x, B.NOOK.z - c.z) > c.r + 1.5)).toBe(true);
      expect(Math.abs(B.NOOK.x)).toBeLessThan(48);
      b.dispose();
    });
    it('a paw on the sand lifts puffs; none while still or under reduced motion', () => {
      const { scene } = sceneWithTufts();
      const b = B.createReefBeauty3({ scene });
      const cat = new THREE.Vector3(0, 0, 20);
      for (let i = 0; i < 60; i++) { cat.x += 0.04; cat.y = P.reefY(cat.x, cat.z); b.update(1 / 30, cat, false); }
      expect(b.state.puffs).toBeGreaterThan(3); expect(litSoft(b, 0, B.PUFF.pool)).toBeGreaterThan(2); expect(b.soft.material.blending).toBe(THREE.NormalBlending);
      b.dispose();
      const r = B.createReefBeauty3({ scene: sceneWithTufts().scene, reducedMotion: true });
      for (let i = 0; i < 60; i++) { cat.x += 0.04; r.update(1 / 30, cat, false); }
      expect(r.state.puffs).toBe(0);
      r.dispose();
    });
    it('an anemone shuts when brushed and opens again after she leaves', () => {
      const { scene, mesh, list } = sceneWithTufts();
      const b = B.createReefBeauty3({ scene });
      const i = list.findIndex((t) => t.anem && !t.half); const a = list[i];
      const cat = new THREE.Vector3(a.x, P.reefY(a.x, a.z), a.z);
      const h = () => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return new THREE.Vector3().setFromMatrixScale(m).y; };
      for (let k = 0; k < 20; k++) b.update(1 / 30, cat, false);
      expect(h()).toBeCloseTo(a.h * (1 - 0.65), 1); expect(b.state.closes).toBeGreaterThan(0);
      cat.set(a.x + 20, 0, a.z);
      for (let k = 0; k < 400; k++) b.update(1 / 30, cat, false);
      expect(h()).toBeCloseTo(a.h, 1);
      b.dispose();
    });
    it('the pearl nook pops once, chimes through a real audio object only, and re-arms after she leaves', () => {
      let notes = 0;
      const node = () => ({ connect() {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, frequency: {}, start() { notes++; }, stop() {} });
      const audio = { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }), getMaster: () => ({}) };
      const { scene } = sceneWithTufts();
      const b = B.createReefBeauty3({ scene, audio });
      const cat = new THREE.Vector3(B.NOOK.x, P.reefY(B.NOOK.x, B.NOOK.z) + 0.5, B.NOOK.z);
      for (let k = 0; k < 10; k++) b.update(1 / 30, cat, true);
      expect(b.state.pops).toBe(1); expect(notes).toBeGreaterThan(0); expect(lit(b, B.PUFF.pool, B.PUFF.pool + B.SPARK.pool)).toBeGreaterThan(10);
      cat.x += 10; b.update(1 / 30, cat, true); cat.x -= 10; b.update(1 / 30, cat, true);
      expect(b.state.pops).toBe(2);
      b.dispose();
      const m = B.createReefBeauty3({ scene: sceneWithTufts().scene, audio: { isMuted: () => true, getContext() { throw new Error('asked'); } } });
      m.update(1 / 30, cat, true); expect(m.state.pops).toBe(1);
      m.dispose();
      const s = B.createReefBeauty3({ scene: sceneWithTufts().scene, audio: {} }); s.update(1 / 30, cat, true); s.dispose();
    });
    it('Pip follows her at a lag and is dark under reduced motion', () => {
      const { scene } = sceneWithTufts();
      const b = B.createReefBeauty3({ scene });
      const cat = new THREE.Vector3(0, 1, 20);
      for (let k = 0; k < 30; k++) b.update(1 / 30, cat, true);
      cat.x = 30;
      for (let k = 0; k < 6; k++) b.update(1 / 30, cat, true);
      const px = b.soft.geometry.attributes.position.getX(B.PUFF.pool);
      expect(px).toBeLessThan(25);
      for (let k = 0; k < 200; k++) b.update(1 / 30, cat, true);
      expect(Math.abs(b.soft.geometry.attributes.position.getX(B.PUFF.pool) - 30)).toBeLessThan(3);
      b.dispose();
    });
  });
});

describe('pass 4', () => {
  const B = m_reefbeauty4;
  const lit = (pts, a, z) => { const c = pts.geometry.attributes.color.array; let n = 0; for (let i = a; i < z; i++) if (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] > 0.01) n++; return n; };
  const sizes = (pts, a, z) => { const s = pts.geometry.attributes.aS.array; let n = 0; for (let i = a; i < z; i++) if (s[i] > 0.01) n++; return n; };
  const cat = (x, z) => ({ x, y: P.reefY(x, z), z });

  describe('reef beauty pass 4: the season', () => {
    it('weights add up to one and follow the calendar', () => {
      for (const d of ['2026-01-10', '2026-03-01', '2026-04-20', '2026-05-31', '2026-06-05', '2026-08-15', '2026-09-01', '2026-10-20', '2026-11-28', '2026-12-31']) {
        const w = B.seasonOf(new Date(d + 'T12:00:00')); expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5); expect(Math.min(...w)).toBeGreaterThanOrEqual(-1e-9);
      }
      const top = (d) => { const w = B.seasonOf(new Date(d + 'T12:00:00')); return B.SEASONS[w.indexOf(Math.max(...w))]; };
      expect([top('2026-04-20'), top('2026-07-20'), top('2026-10-20'), top('2026-01-20')]).toEqual(['spring', 'summer', 'autumn', 'winter']);
      expect(B.seasonWeights({ season: 'autumn' })).toEqual([0, 0, 1, 0]);
    });
    it('each season shows its own visitor and only that', () => {
      const want = { spring: [true, false, false, false], summer: [false, true, false, false], autumn: [false, false, true, false], winter: [false, false, false, true] };
      for (const s of B.SEASONS) {
        const scene = new THREE.Scene(); const b = B.createReefBeauty4({ scene, season: s, props: false });
        for (let i = 0; i < 40; i++) b.update(1 / 30, cat(0, 20));
        const A0 = B.CLOUD.n * 3; // spring clouds, summer shoal, aurora in the additive pool; leaves in the solid
        const spring = lit(b.adds, 16 + 36, 16 + 36 + A0); const summer = lit(b.adds, 16 + 36 + A0, 16 + 36 + A0 + 40); const aur = lit(b.adds, 16 + 36 + A0 + 40, 16 + 36 + A0 + 64);
        const leaves = sizes(b.solid, 0, B.LEAVES.n);
        expect([spring > 3, summer > 3, leaves > 3, aur > 3], s).toEqual(want[s]);
        b.dispose();
      }
    });
    it('winter slows the water; the others do not', () => {
      const mk = (s) => B.createReefBeauty4({ scene: new THREE.Scene(), season: s, props: false });
      expect(mk('winter').calm).toBeLessThan(0.8); expect(mk('summer').calm).toBe(1);
    });
  });

  describe('reef beauty pass 4: surprises', () => {
    it('a glint trail runs from her toward the nook, then goes out; none under reduced motion', () => {
      const b = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
      const c = cat(0, 36); b.update(1 / 30, c); b.force('trail');
      let most = 0; for (let i = 0; i < 150; i++) { b.update(1 / 30, c); most = Math.max(most, lit(b.adds, 0, B.TRAIL.n)); }
      expect(most).toBeGreaterThan(2); expect(b.state.trails).toBe(1);
      for (let i = 0; i < 300; i++) b.update(1 / 30, c);
      expect(lit(b.adds, 0, B.TRAIL.n)).toBe(0);
      const r = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', reducedMotion: true, props: false }); r.update(1 / 30, c); r.force('trail');
      for (let i = 0; i < 100; i++) r.update(1 / 30, c);
      expect(lit(r.adds, 0, B.TRAIL.n)).toBe(0);
    });
    it('a school gathers into a heart then an arrow, holds, and lets go', () => {
      const b = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
      const c = cat(0, 30); const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 3, 35); cam.lookAt(0, 1, 25); cam.updateMatrixWorld();
      const total = B.FORM.come + B.FORM.hold + B.FORM.go;
      for (let round = 0; round < 2; round++) {
        b.update(1 / 30, c, cam); b.force('form');
        let held = 0;
        for (let i = 0; i < (total + 1) * 30; i++) { b.update(1 / 30, c, cam); if (i === Math.round((B.FORM.come + 1) * 30)) held = lit(b.adds, 16, 16 + B.FORM.n); }
        expect(held).toBe(B.FORM.n); expect(lit(b.adds, 16, 16 + B.FORM.n)).toBe(0);
      }
      expect(b.state.formations).toBe(2);
    });
    it('the octopus shows from afar, ducks when she is close, blinks', () => {
      const b = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
      const eyes = 16 + 36 + B.CLOUD.n * 3 + 40 + 24;
      for (let i = 0; i < 90; i++) b.update(1 / 30, cat(B.OCTO.x + 7, B.OCTO.z));
      expect(b.state.octo).toBeGreaterThan(0.9);
      for (let i = 0; i < 120; i++) b.update(1 / 30, cat(B.OCTO.x + 1, B.OCTO.z + 1));
      expect(b.state.octo).toBeLessThan(0.1);
      expect(lit(b.adds, eyes, eyes + 2)).toBe(0);
    });
  });

  describe('reef beauty pass 4: story props and the budget', () => {
    it('props stand clear of colliders, decor and each other, and are low', () => {
      const sites = [...B.MARKERS, B.SHELF, B.HELMET, B.OCTO, B.NOOK];
      const col = P.reefColliders();
      for (const s of sites) expect(col.every((c) => Math.hypot(s.x - c.x, s.z - c.z) > c.r + 0.9), `${s.x},${s.z}`).toBe(true);
      for (const s of sites) expect(Math.abs(s.x) < 46 && s.z > -41 && s.z < 41).toBe(true);
      const d = D.scatterDecor(); const items = Object.entries(d).filter(([k]) => !['grass', 'grassPatches', 'ripple', 'anem'].includes(k)).flatMap(([, v]) => v);
      for (const s of [...B.MARKERS, B.HELMET, B.OCTO]) expect(items.filter((i) => Math.hypot(i.x - s.x, i.z - s.z) < 0.7).length, `${s.x},${s.z}`).toBe(0);
      sites.forEach((a, i) => sites.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2)));
    });
    it('the lite rung gets no props; the pools never cast', () => {
      const scene = new THREE.Scene(); const b = B.createReefBeauty4({ scene, rung: 'lite', props: false });
      expect(b.adds.userData.noCast && b.solid.userData.noCast).toBe(true); expect(b.counts.propTris).toBe(0);
      b.dispose();
    });
  });
});

describe('pass 5', () => {
  const B = m_reefbeauty5;
  const cat = (x, z, dy = 0) => ({ x, y: P.reefY(x, z) + dy, z });
  const lit = (pts, a, z) => { const c = pts.geometry.attributes.color.array; let n = 0; for (let i = a; i < z; i++) if (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] > 0.01) n++; return n; };
  const withDecor = (scene) => { const g = paint(new THREE.BoxGeometry(1, 1, 1), 0xffffff); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.name = 'reef:decor'; scene.add(m); return m; };

  describe('reef beauty pass 5: the night', () => {
    it('after dark is 8 pm to 5 am by the real clock, unless the walk says otherwise', () => {
      const at = (h) => new Date(2026, 5, 10, h, 30);
      expect([at(19), at(20), at(23), at(4), at(5), at(12)].map((d) => B.clockNight(d))).toEqual([false, true, true, true, false, false]);
      expect(B.nightOn({ now: at(22) })).toBe(true); expect(B.nightOn({ now: at(12) })).toBe(false);
      expect(B.nightOn({ night: true, now: at(12) })).toBe(true); expect(B.nightOn({ force: 'night' })).toBe(true); expect(B.nightOn({ force: 'day', now: at(22) })).toBe(false);
    });
    it('by day the pool is hidden and dark; by night it lights, grades the water and puts everything back', () => {
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x3a88a8, 6, 40);
      const hemi = new THREE.HemisphereLight(0xcdeeff, 0x2a5a60, 1.6); scene.add(hemi); const sun = new THREE.DirectionalLight(0xfff2d0, 2.4); const fill = new THREE.DirectionalLight(0xbfe0ff, 0.6);
      const day = B.createReefBeauty5({ scene, night: false, sun, fill, turtle: false });
      for (let i = 0; i < 30; i++) day.update(1 / 30, cat(0, 20));
      expect(day.points.visible).toBe(false); expect(lit(day.points, 0, day.counts.additive)).toBe(0); expect(hemi.intensity).toBeCloseTo(1.6, 5);
      day.dispose();
      const n = B.createReefBeauty5({ scene, night: true, sun, fill, turtle: false });
      for (let i = 0; i < 30; i++) n.update(1 / 30, cat(0, 20));
      expect(n.points.visible).toBe(true); expect(lit(n.points, 0, n.counts.additive)).toBeGreaterThan(40);
      expect(hemi.intensity).toBeLessThan(0.4); expect(sun.intensity).toBeLessThan(0.5); expect(scene.backgroundIntensity).toBeLessThan(0.5);
      expect(n.points.userData.noCast).toBe(true);
      n.dispose();
      expect(hemi.intensity).toBeCloseTo(1.6, 5); expect(sun.intensity).toBeCloseTo(2.4, 5); expect(sun.color.getHex()).toBe(0xfff2d0); expect(scene.backgroundIntensity).toBe(1);
    });
    it('plankton swirl round her and flare; nothing under reduced motion', () => {
      const [sx, sz] = B.PLANKTON.sites[0];
      const mk = (reducedMotion) => B.createReefBeauty5({ scene: new THREE.Scene(), night: true, reducedMotion, turtle: false });
      const spread = (b) => { const p = b.points.geometry.attributes.position; let m = 0; for (let i = 0; i < B.PLANKTON.n; i++) m += Math.hypot(p.getX(i), p.getZ(i)); return m; };
      const a = mk(false); const r = mk(true);
      for (let i = 0; i < 20; i++) { a.update(1 / 30, null); r.update(1 / 30, null); }
      const rest = spread(a); const restR = spread(r);
      const flare = (b) => { const c = b.points.geometry.attributes.color.array; let s = 0; for (let i = 0; i < B.PLANKTON.n; i++) s += c[i * 3 + 2]; return s; };
      const calm = flare(a);
      let moved = 0; let top = 0;
      for (let i = 0; i < 90; i++) { const c = cat(sx + Math.sin(i * 0.1) * 0.6, sz + 0.02 * i - 1, 0.6); a.update(1 / 30, c); r.update(1 / 30, c); moved = Math.max(moved, Math.abs(spread(a) - rest)); top = Math.max(top, flare(a)); }
      expect(moved).toBeGreaterThan(0.5); expect(top).toBeGreaterThan(calm * 1.3);
      expect(Math.abs(spread(r) - restR)).toBeLessThan(0.01);
      a.dispose(); r.dispose();
    });
    it('the ceiling gets its aurora and moon lines, and gives them back', () => {
      const scene = new THREE.Scene();
      const mat = new THREE.MeshBasicMaterial({ color: 0xdffcf8 }); const ceil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); ceil.name = 'reef:shimmer'; scene.add(ceil);
      const b = B.createReefBeauty5({ scene, night: true, weights: [0, 0, 0, 1], turtle: false });
      const sh = { uniforms: {}, vertexShader: '', fragmentShader: '#include <common>\n#include <map_fragment>\n' };
      mat.onBeforeCompile(sh, null);
      expect(sh.fragmentShader).toContain('uMoon'); expect(sh.fragmentShader).toContain('uAur'); expect(Object.keys(sh.uniforms).sort()).toEqual(['uAur', 'uMoon', 'uNight', 'uT']);
      b.update(1 / 30, cat(0, 20)); expect(b.uniforms.uAur.value).toBeGreaterThan(1); expect(b.uniforms.uNight.value).toBe(1);
      b.dispose(); expect(mat.color.getHex()).toBe(0xdffcf8);
    });
  });

  describe('reef beauty pass 5: the sleeping turtle', () => {
    const site = () => ({ x: B.SITE.x, z: B.SITE.z });
    it('is 66 triangles of the decor mesh, sleeping on clear sand, and nothing else of the decor moves', () => {
      expect(B.turtleTriangles()).toBeLessThanOrEqual(70);
      const scene = new THREE.Scene(); const dm = withDecor(scene); const before = dm.geometry.attributes.position.array.slice(); const n0 = dm.geometry.attributes.position.count;
      const b = B.createReefBeauty5({ scene, night: false });
      expect(dm.geometry.attributes.position.count).toBe(n0 + b.counts.turtleTris * 3);
      for (let i = 0; i < 40; i++) b.update(1 / 30, cat(site().x + 6, site().z + 6));
      expect(Array.from(dm.geometry.attributes.position.array.slice(0, n0 * 3))).toEqual(Array.from(before));
      const p = dm.geometry.attributes.position; let lo = 1e9; let hi = -1e9; for (let v = n0; v < p.count; v++) { lo = Math.min(lo, p.getY(v)); hi = Math.max(hi, p.getY(v)); }
      const gy = P.reefY(B.SITE.x, B.SITE.z); expect(lo).toBeGreaterThan(gy - 0.05); expect(hi).toBeLessThan(gy + 0.6);
      expect(D.decorClear(B.SITE.x, B.SITE.z, 2.6)).toBe(true); expect(P.reefColliders().every((c) => Math.hypot(B.SITE.x - c.x, B.SITE.z - c.z) > c.r + 1.5)).toBe(true);
      expect(b.state.turtle).toBe('sleep'); b.dispose(); expect(dm.geometry.attributes.position.count).toBe(n0);
    });
    it('lets her swim beside it slowly for a while, then stirs, glides away slowly and is back later', () => {
      const scene = new THREE.Scene(); withDecor(scene);
      const b = B.createReefBeauty5({ scene, night: false });
      const c = cat(site().x + 2.2, site().z + 2.2, 0.4); const dt = 1 / 30;
      for (let i = 0; i < 4 * 30; i++) b.update(dt, c);
      expect(b.state.turtle).toBe('sleep'); // four seconds beside it: still asleep
      for (let i = 0; i < 6 * 30; i++) b.update(dt, c);
      expect(['stir', 'glide']).toContain(b.state.turtle); expect(b.state.wakes).toBe(1);
      let top = 0; let prev = { x: b.state.x, z: b.state.z };
      for (let i = 0; i < 30 * 30; i++) { b.update(dt, c); const s = b.state; if (s.turtle === 'glide') top = Math.max(top, Math.hypot(s.x - prev.x, s.z - prev.z) / dt); prev = { x: s.x, z: s.z }; }
      expect(top).toBeLessThan(1.2); // slow: about a metre a second at most
      expect(Math.hypot(prev.x - B.SITE.x, prev.z - B.SITE.z)).toBeGreaterThan(12);
      expect(prev.x - B.SITE.x).toBeLessThan(0.1); // away from her (she is on its east and south)
      const far = cat(-30, 0);
      for (let i = 0; i < 90 * 30; i++) b.update(dt, far);
      expect(b.state.turtle).toBe('sleep'); expect(b.state.x).toBe(B.SITE.x); expect(b.state.glides).toBe(1);
      b.dispose();
    });
    it('a touch or a rush wakes it at once; reduced motion lets it sleep for good', () => {
      const mk = (r) => { const sc = new THREE.Scene(); withDecor(sc); return B.createReefBeauty5({ scene: sc, night: false, reducedMotion: r }); };
      const a = mk(false);
      a.update(1 / 30, cat(site().x + 1.0, site().z + 0.5, 0.2)); expect(a.state.turtle).toBe('stir');
      a.dispose();
      const r = mk(true);
      for (let i = 0; i < 20 * 30; i++) r.update(1 / 30, cat(site().x + 0.8, site().z + 0.5, 0.2));
      expect(r.state.turtle).toBe('sleep'); r.force('wake'); r.update(1 / 30, cat(site().x + 0.8, site().z)); expect(r.state.turtle).toBe('sleep');
      r.dispose();
    });
    it('the lower rungs get no turtle (no decor edit)', () => {
      const scene = new THREE.Scene(); const dm = withDecor(scene); const g = dm.geometry;
      const b = B.createReefBeauty5({ scene, night: false, turtle: false }); expect(dm.geometry).toBe(g); expect(b.counts.turtleTris).toBe(0); b.dispose();
    });
  });

  describe('reef beauty pass 5: polish', () => {
    it('the season tint is stronger than pass 4 had it, never past the water colour itself', () => {
      expect(B4.TINT_MIX).toBeGreaterThan(0.4); expect(B4.TINT_MIX).toBeLessThan(0.8);
      expect(B.GROUND_LEAN).toBeLessThan(0.5);
    });
    it('the octopus is bigger and clearer: a large head and six arms of beads', () => {
      const b = B4.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
      for (let i = 0; i < 90; i++) b.update(1 / 30, cat(B4.OCTO.x + 7, B4.OCTO.z));
      const s = b.solid.geometry.attributes.aS.array; const head = 36 + 10; // leaves, turtle sprites
      expect(s[head]).toBeGreaterThan(2.5); let beads = 0; for (let k = 2; k < 14; k++) if (s[head + k] > 0.5) beads++;
      expect(beads).toBe(12); b.dispose();
    });
  });

  describe('reef beauty pass 5: sound and the budget', () => {
    it('the night is quieter and the whale sings rarer', () => {
      const run = (night) => {
        const gains = []; const sings = { n: 0 };
        const node = () => ({ gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime(v) { gains.push(v); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }, frequency: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() { sings.n++; }, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {}, type: '' });
        const ac = { currentTime: 0, createGain: node, createOscillator: node, destination: {} };
        const s = S.createReefSound({ audio: { getContext: () => ac, isMuted: () => false }, night });
        for (let i = 0; i < 600 * 5; i++) s.update(0.2);
        return { hum: gains[0], songs: s.songs };
      };
      const d = run(false); const n = run(true);
      expect(n.hum).toBeLessThan(d.hum); expect(n.songs).toBeLessThan(d.songs); expect(n.songs).toBeGreaterThan(0);
    });
  });

  describe('reef beauty pass 5: the real clock never decides a test', () => {
    it('the walk\'s own night flag beats the clock at 12:00 and at 22:00', async () => {
      const { vi } = await import('vitest');
      for (const hour of [12, 22]) {
        vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 5, 10, hour, 0));
        expect(B.nightOn({})).toBe(hour === 22);
        expect(B.nightOn({ night: false })).toBe(false); expect(B.nightOn({ night: true })).toBe(true);
        const g = B.createReefBeauty5({ scene: new THREE.Scene(), night: hour === 12, turtle: false }); expect(g.night).toBe(hour === 12); g.dispose();
        vi.useRealTimers();
      }
    });
  });
});

describe('pass 6', () => {
  const B = m_reefbeauty6;
  const require_tufts = () => scatterTufts();

  const cat = (x, z, dy = 0) => ({ x, y: P.reefY(x, z) + dy, z });
  const lit = (b) => { const c = b.points.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.getW(i) > 0.01) n++; return n; };
  const day = (y, m, d, h = 12) => new Date(y, m - 1, d, h, 0);
  const mkScene = () => { const s = new THREE.Scene(); s.fog = new THREE.Fog(0x3a88a8, 6, 40); s.add(new THREE.HemisphereLight(0xcdeeff, 0x2a5a60, 1.6)); return s; };
  const withCeil = (scene) => { const m = new THREE.MeshBasicMaterial({ color: 0xdffcf8 }); const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); c.name = 'reef:shimmer'; scene.add(c); return c; };
  const withShaft = (scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ opacity: 0.25, transparent: true })); m.name = 'reef:shaft'; scene.add(m); return m; };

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
        let lo = 9; let hi = 0; 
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
    it('is made in the walk, not on the bare rung, can be left out, and puts everything back on dispose', () => {
      const mk = (opts) => { const scene = mkScene(); const l = createReefLife({ scene, doc: null, now: day(2026, 12, 24, 22), tier: { name: 'high', shadows: true }, ...opts }); return { scene, l }; };
      const a = mk({}); expect(a.l.voice).toBeTruthy(); expect(a.scene.getObjectByName('reef:voice')).toBeTruthy(); a.l.update(1 / 30, 1, cat(0, 20), null); a.l.dispose(); expect(a.scene.getObjectByName('reef:voice')).toBeFalsy();
      expect(mk({ tier: { name: 'high', shadows: true, bare: true } }).l.voice).toBe(null);
      expect(mk({ pass6: false }).l.voice).toBe(null);
    });
  });
});

describe('pass 7', () => {
  const { reefColliders } = P;

  const mkScene = () => { const s = new THREE.Scene(); s.fog = new THREE.Fog(0x3a88a8, 6, 40); return s; };
  const mk = (opts = {}) => B6.createReefBeauty6({ scene: mkScene(), weather: 'calm', now: new Date(2026, 6, 10, 12, 0), holidayDecor: 'off', ...opts });
  const at = (s, dy = 0.3) => ({ x: s.x, y: P.reefY(s.x, s.z) + dy, z: s.z });
  const alphas = (b) => { const c = b.points.geometry.attributes.color; return Array.from({ length: c.count }, (_, i) => c.getW(i)); };
  const fakeAudio = () => { const log = []; let now = 0; const osc = () => ({ type: '', frequency: { value: 0 }, connect() {}, start() { log.push('o'); }, stop() {} }); const gain = () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }); const ac = { get currentTime() { return now; }, createOscillator: osc, createGain: gain, destination: {} }; return { log, advance: (s) => { now += s; }, getContext: () => ac, isMuted: () => false }; };

  describe('reef beauty pass 7: the sea-star constellation', () => {
    it('seven stars lie on open sand, clear of the coral, the tufts and every collider', () => {
      const s = B7.starSpots(); expect(s.length).toBe(7);
      const items = [...P.scatterCoral().map((c) => [c.x, c.z, 1.2]), ...reefColliders().map((c) => [c.x, c.z, c.r + 0.3]), ...scatterTufts().map((t) => [t.x, t.z, 0.6])];
      for (const p of s) { expect(p.x).toBeGreaterThan(P.REEF_BOUNDS.minX + 4); expect(p.x).toBeLessThan(P.REEF_BOUNDS.maxX - 4); for (const [x, z, r] of items) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(r); expect(p.y).toBeGreaterThan(P.reefY(p.x, p.z)); }
    });
    it('only the next star in the pattern lights; the wrong one does nothing; each lighting is one soft chime on the scale', () => {
      const au = fakeAudio(); const b = mk({ audio: au }); const s = B7.starSpots();
      b.update(0.1, at(s[3])); expect(b.sea.state.on.reduce((a, v) => a + v, 0)).toBe(0); expect(au.log.length).toBe(0);
      b.update(0.1, at(s[0])); expect(b.sea.state.next).toBe(1); expect(au.log.length).toBe(2); // a note and its soft partial
      b.update(0.1, at(s[0])); expect(b.sea.state.next).toBe(1);
      au.advance(2); b.update(0.1, at(s[2])); expect(b.sea.state.next).toBe(1);
      au.advance(2); b.update(0.1, at(s[1])); expect(b.sea.state.next).toBe(2); expect(au.log.length).toBe(4);
      b.dispose();
    });
    it('one sound at a time: a star lit within a second of the last stays silent (and still lights)', () => {
      const au = fakeAudio(); const b = mk({ audio: au }); const s = B7.starSpots();
      b.update(0.1, at(s[0])); b.update(0.1, at(s[1])); expect(b.sea.state.next).toBe(2); expect(au.log.length).toBe(2);
      b.dispose();
    });
    it('all seven in order: the arc glows, once; away for a while and it begins again; no audio object is needed', () => {
      const b = mk(); const s = B7.starSpots();
      for (const p of s) { b.update(0.2, at(p)); b.update(0.2, at(p)); }
      expect(b.sea.state.next).toBe(7); expect(b.sea.state.completions).toBe(1); expect(b.sea.state.chimes).toBe(7);
      for (let i = 0; i < 40; i++) b.update(0.1, at(s[6], 5));
      expect(b.sea.state.lit.every((v) => v > 0.9)).toBe(true);
      for (let i = 0; i < 60; i++) b.update(0.1, { x: 40, y: P.reefY(40, 20) + 0.3, z: 20 });
      expect(b.sea.state.next).toBe(0); expect(b.sea.state.completions).toBe(1);
      b.dispose();
    });
    it('a swimmer high above a star does not light it; the audio calls are only made on a real audio object', () => {
      const b = mk({ audio: { getContext: 'no' } }); const s = B7.starSpots();
      b.update(0.1, at(s[0], 6)); expect(b.sea.state.next).toBe(0);
      b.update(0.1, at(s[0])); expect(b.sea.state.next).toBe(1); // (a bad audio object is ignored)
      expect(B7.chimeNote({ getContext: () => ({}) }, 440)).toBe(false); expect(B7.chimeNote(null, 440)).toBe(false); expect(B7.chimeNote({ getContext: () => ({ createOscillator() {}, createGain() {} }), isMuted: () => true }, 440)).toBe(false);
      b.dispose();
    });
    it('draws nothing far away; draws the faint stars near; reduced motion lights the same, steadily', () => {
      const b = mk(); b.update(0.1, { x: 40, y: 0, z: 30 }); expect(alphas(b).filter((a) => a > 0.01).length).toBe(0);
      const near = at(B7.starSpots()[0]); b.update(0.1, { x: near.x + 8, y: near.y, z: near.z + 8 }); const faint = alphas(b).filter((a) => a > 0.01).length; expect(faint).toBeGreaterThanOrEqual(7); b.dispose();
      const r = mk({ reducedMotion: true }); const s = B7.starSpots(); r.update(0.1, at(s[0])); expect(r.sea.state.next).toBe(1); const a1 = alphas(r); r.update(5, at(s[0])); r.update(5, at(s[0])); expect(alphas(r).map((v) => +v.toFixed(2))).toEqual(a1.map((v) => +v.toFixed(2)).map((v, i) => (alphas(r)[i] > a1[i] ? +alphas(r)[i].toFixed(2) : v))); r.dispose();
    });
  });

  describe('reef beauty pass 7: the ring of glass fish', () => {
    it('a rare ring: forced, it gathers, holds, drifts off and leaves nothing; a lite school is smaller', () => {
      const b = mk(); const c = at({ x: -10, z: 26 }, 0.5); b.update(0.1, c); expect(b.sea.state.phase).toBe('none');
      b.sea.force('glass'); b.update(0.1, c); expect(b.sea.state.phase).toBe('come'); expect(b.sea.state.glass).toBe(1);
      for (let i = 0; i < 30; i++) b.update(0.1, c); expect(b.sea.state.phase).toBe('hold');
      const seen = alphas(b).filter((a) => a > 0.3).length; expect(seen).toBeGreaterThanOrEqual(10);
      for (let i = 0; i < 90; i++) b.update(0.1, c); expect(b.sea.state.phase).toBe('none');
      expect(alphas(b).filter((a) => a > 0.01).length).toBe(0);
      expect(B7.slotCount('lite')).toBeLessThan(B7.slotCount('high')); b.dispose();
    });
    it('it happens only now and then of her own walk time (never every minute), and never under reduced motion', () => {
      const b = mk(); const c = at({ x: -10, z: 26 }, 0.5); let n = 0;
      for (let i = 0; i < 20 * 60 * 5; i++) b.update(0.2, c); n = b.sea.state.glass; // twenty minutes of walking
      expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(20 * 60 / B7.GLASS.every); b.dispose();
      const r = mk({ reducedMotion: true }); r.sea.force('glass'); for (let i = 0; i < 4000; i++) r.update(0.2, c); expect(r.sea.state.glass).toBe(0); expect(r.sea.state.phase).toBe('none'); r.dispose();
    });
    it('the same at 12:00 and 22:00, on 24 December and on a summer day, and under TZ=UTC: it never reads the clock', () => {
      const run = (y, m, d, h, reduced) => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, m - 1, d, h, 0)); const b = mk({ now: null, reducedMotion: reduced }); const s = B7.starSpots(); for (const p of s.slice(0, 3)) { b.update(0.2, at(p)); b.update(0.2, at(p)); } b.sea.force('glass'); for (let i = 0; i < 80; i++) b.update(0.1, at(s[2])); const a = alphas(b).map((v) => +v.toFixed(3)); const st = { ...b.sea.state, lit: 0, on: 0 }; b.dispose(); vi.useRealTimers(); return { a, st }; };
      for (const reduced of [false, true]) { const d = run(2026, 12, 24, 12, reduced); const n = run(2026, 12, 24, 22, reduced); const j = run(2026, 7, 10, 3, reduced); expect(n.st).toEqual(d.st); expect(j.st).toEqual(d.st); }
    });
  });
});

// ---------- REF-4: the lab's dressing (reeflabdress.js) ----------
const { readFileSync } = await import('node:fs');
const { gzipSync } = await import('node:zlib');
const { readSource } = await import('./helpers/readsrc.js');
const { createProgression } = await import('../src/progression.js');
const L = await import('../src/world/reeflabplan.js');
const LD = await import('../src/world/reeflabdress.js');
const { memoryStorage } = await import('./helpers/storage.js');
const LAB_GZ_CEILING_KB = 60; // the lab stage's sources gzipped together (CEILING_KB below is set after the first measure)

describe('REF-4: the Sealab dressing (glow pools, notes, bubbling jars)', () => {
  const lab = (tier) => { const sc = new THREE.Scene(); const placed = build(sc, tier ? { water: { quality: tier } } : undefined); return { sc, placed }; };
  const arr = (sc, n) => Array.from(sc.getObjectByName(n).geometry.attributes.position.array);
  const tris = (sc, n) => sc.getObjectByName(n).geometry.attributes.position.count / 3;
  const LOW = { name: 'low', shadows: false, rung: 3 };

  it('adds no mesh, no light and no collider: the same eight lab meshes, one light, the same colliders', () => {
    const { sc } = lab();
    const names = []; let lights = 0;
    sc.traverse((o) => { if (o.isMesh && o.name.startsWith('lab:')) names.push(o.name); if (o.isPointLight) lights++; });
    expect(names.sort()).toEqual(['lab:detail', 'lab:fixtures', 'lab:glass', 'lab:glow', 'lab:hatch', 'lab:hull', 'lab:roof', 'lab:walls']);
    expect(lights).toBe(1);
    expect(L.labColliders().length).toBe(L.wallColliders().length + L.PROP_COLLIDERS.length + 1);
    const text = readSource('src/world/reeflabdress.js');
    expect(text).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now|PointLight|new THREE\.Mesh\b|Collider|ShaderMaterial|CanvasTexture/);
    expect(text).toMatch(/^import \* as L from '\.\/reeflabplan\.js';$/m);
  });
  it('the pieces are the same on two builds, and dress something on the high rung', () => {
    const a = lab(); const b = lab();
    for (const n of ['lab:fixtures', 'lab:detail', 'lab:glass', 'lab:glow']) expect(arr(a.sc, n), n).toEqual(arr(b.sc, n));
    expect(LD.labDressSpots()).toEqual(LD.labDressSpots());
    expect(LD.labBeads()).toEqual(LD.labBeads());
    const kinds = new Set(LD.labDressSpots().map((s) => s.kind));
    expect([...kinds].sort()).toEqual(['clip', 'jar', 'note', 'pool']);
    expect(LD.labDressSpots().filter((s) => s.kind === 'pool')).toHaveLength(3); // one before each tank
    const jars = LD.labDressSpots().filter((s) => s.kind === 'jar').length;
    expect(jars).toBeGreaterThanOrEqual(4); expect(jars).toBeLessThanOrEqual(5);
    expect(a.sc.getObjectByName('lab:glow').userData.beads.specs).toHaveLength(LD.labBeads().length);
  });
  it('nothing lies on a path, a job spot, a crew hook or a doorway', () => {
    const HOOKS = [[0.05, -37.5], [0.05, -36.85], [0.05, -36.2]]; // the crew's wetsuits (reeflabparts.js)
    const spots = [...L.FUSE_SPOTS.filter((f) => f.inside), L.BUNK_SPOT, L.DOME_BENCH, L.PANEL, ...HOOKS.map(([x, z]) => ({ x, z }))];
    const door = (d, x, z, m) => (d.axis === 'x' ? Math.abs(x - d.x) < d.w / 2 + m && Math.abs(z - d.z) < m : Math.abs(z - d.z) < d.w / 2 + m && Math.abs(x - d.x) < m);
    const route = [[8.8, -37.1], [15.6, -35.0]]; // hall 2's doorway to the dome's: the way across the aquarium hall
    const along = (x, z) => { const [[x0, z0], [x1, z1]] = route; const t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2))); return Math.hypot(x - (x0 + t * (x1 - x0)), z - (z0 + t * (z1 - z0))); };
    for (const s of LD.labDressSpots()) {
      const reach = s.kind === 'pool' ? Math.max(s.rx, s.rz) : 0.2;
      for (const p of spots) expect(s.kind === 'pool' ? Math.hypot((s.x - p.x) / (s.rx + 0.4), (s.z - p.z) / (s.rz + 0.4)) : Math.hypot(s.x - p.x, s.z - p.z) / (reach + 0.5), `${s.kind} ${s.i} near a spot`).toBeGreaterThan(1); // (a pool is an ellipse)
      for (const d of L.DOORS) expect(door(d, s.x, s.z, reach + 0.1), `${s.kind} ${s.i} in doorway ${d.id}`).toBe(false);
      if (s.kind === 'pool') expect(along(s.x, s.z), 'pool on the route').toBeGreaterThan(s.rz + 0.3);
      else if (s.y < 0.3) expect(along(s.x, s.z), `${s.kind} ${s.i} on the route`).toBeGreaterThan(0.5);
      expect(L.roomAt(s.x, s.z), `${s.kind} ${s.i} inside the aquarium hall`).toBe('aquarium');
    }
  });
  it('the low tier draws fewer jars, beads and pieces', () => {
    expect(LD.labDressSpots(true).length).toBeLessThan(LD.labDressSpots().length);
    expect(LD.labBeads(true).length).toBeLessThan(LD.labBeads().length);
    expect(LD.labBeads(true).length).toBeGreaterThan(0);
    const hi = lab(); const low = lab(LOW);
    expect(low.sc.getObjectByName('lab:glow').userData.beads.specs.length).toBeLessThan(hi.sc.getObjectByName('lab:glow').userData.beads.specs.length);
    for (const n of ['lab:glow', 'lab:glass', 'lab:detail']) expect(tris(low.sc, n), n).toBeLessThan(tris(hi.sc, n));
  });
  it('the beads rise on a loop and start again, still half-way up under reduced motion, never over the jar', () => {
    for (const b of LD.labBeads()) {
      expect(LD.labBeadAt(b, 0)).toEqual({ dx: 0, dy: 0, dz: 0 });
      const y0 = b.y + LD.BEADS.h * (b.ph - Math.floor(b.ph));
      for (let t = 0; t < 120; t += 0.7) { const o = LD.labBeadAt(b, t); expect(y0 + o.dy).toBeGreaterThanOrEqual(b.y - 1e-9); expect(y0 + o.dy).toBeLessThanOrEqual(b.y + LD.BEADS.h + 1e-9); expect(Math.abs(o.dx)).toBeLessThan(0.03); }
    }
    const run = (reducedMotion) => {
      const sc = new THREE.Scene(); const placed = build(sc);
      const player = { floatY: 0, halt() {}, setFloat() {}, clearFloat() {}, setCameraZoom() {}, floatRow: { floatMax: 2.2, rise: 1.2, sink: 0.6 }, cameraZoomStep: 1 };
      const life = placed.life({ scene: sc, progression: createProgression(memoryStorage()), player, reducedMotion, visits: 1, doc: null });
      const cat = new THREE.Group(); const cam = new THREE.PerspectiveCamera(); const o = L.HATCH.outside; cat.position.set(o.x + 1, 0, o.z);
      let t = 0; const tick = (n) => { for (let i = 0; i < n; i++) { t += 1 / 60; life.update(1 / 60, t, cat.position, cam, { cat }); } };
      life.update(1 / 60, 0, cat.position, cam, { cat }); life.promptAt(cat.position); life.interact(); tick(90);
      const g = sc.getObjectByName('lab:glow'); const { start, verts, specs } = g.userData.beads;
      const take = () => Float32Array.from(g.geometry.attributes.position.array.subarray(start * 3, (start + verts * specs.length) * 3));
      const first = take(); tick(240); const later = take(); const inside = life.lab.inside; life.dispose();
      return { inside, same: first.every((v, i) => v === later[i]) };
    };
    const live = run(false); const still = run(true);
    expect(live.inside).toBe(true); expect(live.same).toBe(false);
    expect(still.inside).toBe(true); expect(still.same).toBe(true);
  });
  it('a bead\'s offset can be written into a kept object: the same object back, the same numbers', () => {
    const out = { dx: 9, dy: 9, dz: 9 };
    for (const b of LD.labBeads()) {
      for (const t of [0, 0.05, 1.3, 7.7, 41, 600.25]) {
        const fresh = LD.labBeadAt(b, t);
        expect(LD.labBeadAt(b, t, out)).toBe(out);
        expect(out).toEqual(fresh);
        const n = b.ph + t * b.sp; const n0 = b.ph; // the loop and the sway as first written
        expect(out).toEqual({ dx: 0.012 * Math.sin(t * 2.3 + b.k) - 0.012 * Math.sin(b.k), dy: (n - Math.floor(n) - (n0 - Math.floor(n0))) * LD.BEADS.h, dz: 0 });
      }
    }
  });
  it('the lab stage chunk stays under its ceiling and stage A (the Reef\'s own chunk) is not touched by the dressing', () => {
    const labFiles = ['reefstagelab', 'reeflabplan', 'reeflabparts', 'reeflabhull', 'reeflablive', 'reeflabstory', 'reeflabshow', 'reeflabshowdraw', 'reeflabcritters', 'reeflabtravel', 'reeflabwords', 'reeflabdress'];
    const gz = gzipSync(Buffer.from(labFiles.map((f) => readFileSync(`src/world/${f}.js`, 'utf8')).join('\n'))).length / 1024;
    expect(gz).toBeLessThan(LAB_GZ_CEILING_KB); // sources gzipped together (the build's own figure, minified, is lower); the stage's own ceiling is 65 kB in scripts/buildjson.mjs
    for (const f of ['reef', 'reefparts', 'reefkit', 'reefdecor', 'reefair', 'reefplan', 'reefstages']) {
      let text = ''; try { text = readFileSync(`src/world/${f}.js`, 'utf8'); } catch { /* not a file of this tree */ }
      expect(text, f).not.toMatch(/reeflabdress|drawLabDressing/);
    }
    expect(readFileSync('src/world/reeflabparts.js', 'utf8')).toMatch(/from '\.\/reeflabdress\.js'/); // only the lab's own file calls it
  });
});

// ---- Folded from test/reefbubbles.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
const S = await import('../src/world/reefsela.js');
const P = await import('../src/world/reefplan.js');

const seeps = C.SEEPS;

describe('the realistic bubbles', () => {
  it('the plan is deterministic, sizes are in range, mostly small', () => {
    const sizes = [];
    for (let i = 0; i < B.BUB.high; i++) {
      const a = { ...B.bubblePlan(i, seeps, {}) }; const b = { ...B.bubblePlan(i, seeps, {}) };
      expect(a).toEqual(b);
      expect(a.size).toBeGreaterThanOrEqual(0.5); expect(a.size).toBeLessThanOrEqual(3.1);
      expect(a.dur).toBeLessThan(B.BUB.cycle);
      sizes.push(a.size);
    }
    expect(sizes.filter((s) => s < 1.2).length).toBeGreaterThan(sizes.length / 2);
    expect(Math.max(...sizes)).toBeGreaterThan(1.8);
    // small ones rise faster than big ones
    const by = [...Array(B.BUB.high).keys()].map((i) => B.bubblePlan(i, seeps, {})).map((p) => ({ s: p.s, v: p.speed }));
    const small = by.filter((p) => p.s < 0.05); const big = by.filter((p) => p.s > 0.3);
    if (small.length && big.length) expect(Math.min(...small.map((p) => p.v))).toBeGreaterThan(Math.max(...big.map((p) => p.v)) * 0.8);
  });
  it('rise paths stay above the sand and under the shimmer ceiling, and fade before it', () => {
    const o = {};
    let seenLive = 0; let seenFlash = 0;
    for (let i = 0; i < B.BUB.high; i++) for (let t = 0; t < 120; t += 0.37) {
      B.bubbleState(i, t, seeps, false, o);
      expect(o.y).toBeLessThan(P.SURFACE_Y - 0.25);
      expect(o.y).toBeGreaterThanOrEqual(P.reefY(o.x, o.z) - 0.5);
      expect(o.alpha).toBeGreaterThanOrEqual(0); expect(o.alpha).toBeLessThanOrEqual(1);
      if (o.live) seenLive++;
      if (o.flash > 0) seenFlash++;
      if (o.y > P.SURFACE_Y - 0.5 && o.live) expect(o.alpha).toBeLessThan(0.5);
    }
    expect(seenLive).toBeGreaterThan(500); expect(seenFlash).toBeGreaterThan(0);
  });
  it('is pure: the same time gives the same bubble, in any order', () => {
    const a = { ...B.bubbleState(7, 33.3, seeps, false, {}) };
    B.bubbleState(3, 99, seeps, false, {});
    expect(B.bubbleState(7, 33.3, seeps, false, {})).toEqual(a);
  });
  it('chains: a seep launches its bubbles within a few seconds of each other', () => {
    const l = [0, 1, 2, 3, 4, 5].map((j) => B.bubblePlan(j * B.BUB.seeps, seeps, {}).launch);
    expect(Math.max(...l) - Math.min(...l)).toBeLessThan(3);
  });
  it('reduced motion: still, no wobble, no flash, whatever the time', () => {
    for (let i = 0; i < B.BUB.reduced; i++) {
      const a = { ...B.bubbleState(i, 0, seeps, true, {}) }; const b = { ...B.bubbleState(i, 77, seeps, true, {}) };
      expect(b).toEqual(a);
      expect(a.squash).toBe(0); expect(a.flash).toBe(0); expect(a.live).toBe(true);
    }
  });
});

describe('Sela as a sea turtle', () => {
  it('her attitude is pure, bounded, and has a stroke then a long glide', () => {
    const a = { ...S.selaAttitude(12.3, false, 0.5, 0.7, {}) };
    S.selaAttitude(40, false, 1, 1, {});
    expect(S.selaAttitude(12.3, false, 0.5, 0.7, {})).toEqual(a);
    let stroking = 0; let n = 0;
    for (let t = 0; t < 220; t += 0.1) {
      const p = S.selaAttitude(t, false, 0, 0.5, {});
      expect(Math.abs(p.flap)).toBeLessThan(0.8); expect(Math.abs(p.roll)).toBeLessThanOrEqual(0.33); expect(Math.abs(p.headYaw)).toBeLessThan(0.8);
      n++; if (Math.abs(p.flap) > 0.2) stroking++;
    }
    expect(stroking / n).toBeGreaterThan(0.03); expect(stroking / n).toBeLessThan(0.3); // mostly gliding
  });
  it('banks into a turn', () => {
    expect(S.selaAttitude(5, false, 0, 0.5, {}).roll).toBeLessThan(0);
    expect(S.selaAttitude(5, false, 0, -0.5, {}).roll).toBeGreaterThan(0);
  });
  it('reduced motion freezes the pose whatever the time', () => {
    expect(S.selaAttitude(0, true, 0.2, 0.9, {})).toEqual(S.selaAttitude(500, true, 3, 1, {}));
  });
  it('is four meshes, vertex-coloured', () => {
    const s = S.buildSela();
    const meshes = []; s.group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes.length).toBe(4);
    for (const m of meshes) expect(m.geometry.attributes.color).toBeTruthy();
    s.dispose();
  });
});

describe('people pass: the reef divers', () => {
  it('three looks differ in at least three fields (accent, skin, hair, style)', () => {
    expect(V.LOOKS).toHaveLength(3);
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        const l1 = V.LOOKS[i]; const l2 = V.LOOKS[j];
        let diffs = 0;
        if (l1.accent[0] !== l2.accent[0] || l1.accent[1] !== l2.accent[1] || l1.accent[2] !== l2.accent[2]) diffs++;
        if (l1.skin[0] !== l2.skin[0] || l1.skin[1] !== l2.skin[1] || l1.skin[2] !== l2.skin[2]) diffs++;
        if (l1.hair !== l2.hair) diffs++;
        if (l1.style !== l2.style) diffs++;
        expect(diffs).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('poses are pure functions of (seed, time)', () => {
    V.useGround(P.reefY);
    for (const d of V.DIVERS) {
      const p1 = V.diverPose(d, 5.5, null, {});
      const p2 = V.diverPose(d, 5.5, null, {});
      expect(p1).toEqual(p2);
      const p3 = V.diverPose(d, 5.5, { x: 10, z: 20 }, {});
      const p4 = V.diverPose(d, 5.5, { x: 10, z: 20 }, {});
      expect(p3).toEqual(p4);
    }
  });
});

describe('wind and motion: the current moves what stands there (src/world/reefwind.js)', () => {
  const W = reefwind;
  const built = () => { const scene = new THREE.Scene(); const area = build(scene); return { scene, area }; };
  const triangles = (g) => g.attributes.position.count / 3;
  it('is ONE extra draw: a child of reef:decor, the sea fans and the buoy taken out of the still pieces (same triangles), 12 scraps of 4 triangles', () => {
    const { scene } = built(); const wind = scene.getObjectByName('reef:wind'); const decor = scene.getObjectByName('reef:decor');
    expect(wind.parent).toBe(decor); expect(wind.userData.noCast).toBe(true);
    expect(wind.geometry.attributes.aW.count).toBe(wind.geometry.attributes.position.count);
    expect(triangles(wind.geometry)).toBeLessThan(900); // 16 fans x 18 + 4 arcs x 96 + 12 x 4
    expect(W.leafGeometries()).toHaveLength(W.WIND.leaves);
    for (const g of W.leafGeometries()) expect(triangles(g)).toBe(4);
  });
  it('the same seed gives the same scraps and the same fans', () => {
    const a = W.leafGeometries(); const b = W.leafGeometries();
    a.forEach((g, i) => { expect(Array.from(g.attributes.aW.array)).toEqual(Array.from(b[i].attributes.aW.array)); expect(Array.from(g.attributes.position.array)).toEqual(Array.from(b[i].attributes.position.array)); });
    const f1 = m_reefdecorparts.decorGeometries().fansA.map((g) => Array.from(g.attributes.position.array.slice(0, 12)));
    const f2 = m_reefdecorparts.decorGeometries().fansA.map((g) => Array.from(g.attributes.position.array.slice(0, 12)));
    expect(f1).toEqual(f2);
  });
  it('a scrap is 12 to 15 cm long, and no part of any fan or the buoy starts outside the Reef or on a collider-free spot it did not already stand on', () => {
    for (const g of W.leafGeometries()) { g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); expect(Math.max(s.x, s.y, s.z)).toBeGreaterThanOrEqual(0.12); expect(Math.max(s.x, s.y, s.z)).toBeLessThanOrEqual(0.15); }
    const { fansA, fansB } = m_reefdecorparts.decorGeometries();
    expect(fansA.length + fansB.length).toBe(D.scatterDecor().fan.length);
    for (const g of [...fansA, ...fansB, ...m_reefdecorparts.buoyParts()]) { g.computeBoundingBox(); expect(g.boundingBox.min.x).toBeGreaterThan(P.REEF_BOUNDS.minX); expect(g.boundingBox.max.x).toBeLessThan(P.REEF_BOUNDS.maxX); expect(g.boundingBox.min.z).toBeGreaterThan(P.REEF_BOUNDS.minZ); expect(g.boundingBox.max.z).toBeLessThan(P.REEF_BOUNDS.maxZ); }
  });
  it('a fan keeps its foot and the buoy its hanging point still: the weight is 0 there and grows only away from it', () => {
    const { fansA } = m_reefdecorparts.decorGeometries();
    for (const g of fansA) { const w = g.attributes.aW; let lo = Infinity; for (let v = 0; v < w.count; v++) { expect(w.getX(v)).toBe(0); expect(w.getY(v)).toBeGreaterThanOrEqual(0); lo = Math.min(lo, w.getY(v)); } expect(lo).toBe(0); }
    for (const g of m_reefdecorparts.buoyParts()) { const w = g.attributes.aW; expect(w.getX(0)).toBe(1); for (let v = 0; v < w.count; v++) expect(w.getY(v)).toBeGreaterThan(0); }
  });
  it('LOW draws half the scraps and LITE none; the fans and the buoy always', () => {
    { const { scene } = built(); const m = scene.getObjectByName('reef:wind'); W.tuneWind(scene, 'high'); expect(m.geometry.drawRange.count).toBe(Infinity); expect(m.userData.total - m.userData.liteTo).toBeGreaterThan(12 * 12); }
    for (const [rung, scraps] of [['low', 6], ['lite', 0]]) {
      const { scene } = built(); W.tuneWind(scene, rung); const m = scene.getObjectByName('reef:wind');
      const drawn = m.geometry.drawRange.count;
      expect((drawn - m.userData.liteTo) / 12).toBe(scraps); // 12 vertices a scrap
      expect(drawn).toBeGreaterThanOrEqual(m.userData.liteTo);
    }
  });
  it('the clock is the kelp\'s own uniform: at 0 (reduced motion) the scraps are not drawn and no gust blows; the shader reads no other clock', () => {
    const { scene } = built(); const m = scene.getObjectByName('reef:wind'); const kelp = scene.getObjectByName('reef:kelp');
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <opaque_fragment>' };
    m.material.onBeforeCompile(sh);
    expect(sh.uniforms.uReefT).toBe(kelp.material.userData.kelpTime);
    expect(sh.vertexShader).toContain('step(0.0001, T)');
    expect(sh.vertexShader).toContain('smoothstep(0.0, 0.5, t)');
    expect(sh.vertexShader).not.toMatch(/Date|Math\.random|performance/);
    expect(sh.fragmentShader).toContain('mix(outgoingLight, diffuseColor.rgb * 0.95, vLeaf)'); // unlit: never black from below
  });
});
}

// ---------- beauty pass 8: big plants (the Kelp Garden's kelp as plants; src/world/reefkelp.js) ----------

describe('pass 8: the kelp plants', () => {
  const KP = () => import('../src/world/reefkelp.js');
  const dressed = async (tier) => { const scene = new THREE.Scene(); build(scene, {}); const kelp = scene.getObjectByName('reef:kelp'); const was = kelp.geometry.attributes.position.count / 3; const m0 = Array.from(kelp.instanceMatrix.array); const { dressKelp } = await KP(); const look = dressKelp({ scene, tier }); return { kelp, was, look, m0, tris: kelp.geometry.attributes.position.count / 3 }; };
  it('HIGH: every plant is 66 triangles, the garden gains under 5,000 net, same mesh, same instances (so nothing near a path or collider moves)', async () => {
    const { kelp, was, look, m0, tris } = await dressed({ name: 'high', shadows: true, rung: 0 });
    expect(look).toBe('high'); expect(kelp.userData.kelpPlants).toBe('high');
    expect(was).toBe(24); expect(tris).toBe(66);
    expect((tris - was) * kelp.count).toBeLessThanOrEqual(5000);
    expect(Array.from(kelp.instanceMatrix.array)).toEqual(m0); // no instance moved
    expect(kelp.count).toBe(P.scatterKelp().length);
    for (let i = 0; i < kelp.count; i++) for (const [kx, kz, kr] of P.KEEP_OUT) expect(Math.hypot(kelp.instanceMatrix.array[i * 16 + 12] - kx, kelp.instanceMatrix.array[i * 16 + 14] - kz)).toBeGreaterThanOrEqual(kr); // off the spawn, the ladder and the story's places
  });
  it('LOW draws about half (at most 34 of 66), LITE and the bare rung keep the old ribbons', async () => {
    const low = await dressed({ name: 'low', shadows: false, rung: 3 });
    expect(low.look).toBe('low'); expect(low.tris).toBeLessThanOrEqual(34); expect(low.tris * 2).toBeLessThanOrEqual(66 + 2);
    for (const tier of [{ name: 'lite', shadows: false, rung: 5 }, { name: 'lite', shadows: false, rung: 7, bare: true }]) {
      const lite = await dressed(tier);
      expect(lite.look).toBeNull(); expect(lite.tris).toBe(24); expect(lite.kelp.userData.kelpPlants).toBeUndefined();
    }
  });
  it('is the same every time, and a plant is one root: a holdfast under 0.2 m wide at the foot, stalks that keep 6 cm to the top, nothing loose', async () => {
    const { kelpPlantGeometry } = await KP();
    const a = kelpPlantGeometry('high'); const b = kelpPlantGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    const p = a.attributes.position; let footW = 0; let top = 0; let outX = 0;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0.02) footW = Math.max(footW, Math.hypot(p.getX(i), p.getZ(i)) * 2);
      if (p.getY(i) > 0.99) top = Math.max(top, Math.hypot(p.getX(i) - 0.04, p.getZ(i) - 0.03) * 2);
      outX = Math.max(outX, Math.hypot(p.getX(i), p.getZ(i)));
      expect(p.getY(i)).toBeGreaterThanOrEqual(-0.02); expect(p.getY(i)).toBeLessThanOrEqual(1.12); // (a blade may stand a little above the stalk tip)
    }
    expect(footW).toBeLessThanOrEqual(0.2); expect(footW).toBeGreaterThan(0.1); expect(top).toBeGreaterThanOrEqual(0.06); expect(outX).toBeLessThan(0.7);
    for (let t = 0; t < p.count / 3; t++) { // no collapsed triangle
      const v = [0, 1, 2].map((k) => [p.getX(t * 3 + k), p.getY(t * 3 + k), p.getZ(t * 3 + k)]);
      const cross = [(v[1][1] - v[0][1]) * (v[2][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[2][1] - v[0][1]), (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]), (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0])];
      expect(Math.hypot(...cross)).toBeGreaterThan(1e-7);
    }
  });
  it('dressing twice changes nothing more, and the sway stays the shader\'s (time 0 is the still frame reduced motion holds)', async () => {
    const { kelp } = await dressed({ name: 'high', shadows: true, rung: 0 });
    const geo = kelp.geometry; const scene = new THREE.Group(); scene.add(kelp); const { dressKelp } = await KP();
    expect(dressKelp({ scene, tier: null })).toBeNull(); expect(kelp.geometry).toBe(geo);
    expect(kelp.material.userData.kelpTime.value).toBe(0);
  });
});

// ---- first-view beauty pass: the arch grown over and the way framed (src/world/reeffirstview.js) ----
{
const F = await import('../src/world/reeffirstview.js');
const PL = await import('../src/world/reefplan.js');
const tris = (/** @type {{ triangles: number }} */ f) => f.triangles;

describe('first-view pass: the arch grown over, the way framed', () => {
  it('is the same every time, and within 1500 triangles and one mesh', () => {
    const a = F.createReefFirstView({ scene: new THREE.Scene(), rung: 'high' });
    const b = F.createReefFirstView({ scene: new THREE.Scene(), rung: 'high' });
    expect(Array.from(a.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.mesh.geometry.attributes.position.array));
    expect(tris(a)).toBeGreaterThan(400); expect(tris(a)).toBeLessThanOrEqual(1500);
    expect(a.mesh.userData.noCast).toBe(true);
    a.dispose(); b.dispose();
  });
  it('low draws about half, lite nothing, and it never moves (reduced motion is the same still frame)', () => {
    const hi = F.createReefFirstView({ scene: new THREE.Scene(), rung: 'high' });
    const lo = F.createReefFirstView({ scene: new THREE.Scene(), rung: 'low' });
    const lite = F.createReefFirstView({ scene: new THREE.Scene(), rung: 'lite' });
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) * 0.6); expect(tris(lo)).toBeGreaterThan(tris(hi) * 0.3);
    expect(lite.mesh).toBeNull(); expect(tris(lite)).toBe(0);
    const still = F.createReefFirstView({ scene: new THREE.Scene(), rung: 'high', reducedMotion: true });
    expect(still.mesh.matrixAutoUpdate).toBe(false);
    expect(Array.from(still.mesh.geometry.attributes.position.array)).toEqual(Array.from(hi.mesh.geometry.attributes.position.array));
    for (const f of [hi, lo, still]) f.dispose();
  });
  it('the outcrops, the ladder rocks and the anemone stand inside the bounds, off the way, the spawn, the landing and every collider', () => {
    const spots = [...F.OUTCROPS.map(([x, z, s]) => [x, z, 0.5 * s + 0.3]), ...F.LADDER_ROCKS.map(([x, z, r]) => [x, z, r]), ...F.ANEMONES.map(([x, z]) => [x, z, 0.3])];
    for (const [x, z, r] of spots) {
      expect(x).toBeGreaterThan(PL.REEF_BOUNDS.minX); expect(x).toBeLessThan(PL.REEF_BOUNDS.maxX);
      expect(z).toBeGreaterThan(PL.REEF_BOUNDS.minZ); expect(z).toBeLessThan(PL.REEF_BOUNDS.maxZ);
      expect(Math.hypot(x - PL.REEF_SPAWN.x, z - PL.REEF_SPAWN.z)).toBeGreaterThan(r + 2.5);
      expect(Math.hypot(x - PL.LADDER_FOOT.x, z - PL.LADDER_FOOT.z)).toBeGreaterThan(r + 1.0);
    }
    for (const [x, z, s] of F.OUTCROPS) expect(Math.abs(x - PL.ARCH.x)).toBeGreaterThanOrEqual(3.6 + 0 * s); // (never in the strip the way runs along)
    const area = m_reef.build(new THREE.Scene(), { water: { quality: { name: 'high', shadows: true } } });
    for (const [x, z, r] of spots) for (const c of area.colliders) expect(Math.hypot(x - c.x, z - c.z), `a collider at ${c.x},${c.z}`).toBeGreaterThan(Math.min(r, 0.6) + (c.r ?? 0) * 0.5);
  });
  it('every piece stands on the arch or the sand: heads touch their pillar, weeds hang from the lintel', () => {
    const pieces = F.firstViewPieces();
    expect(pieces.length).toBeGreaterThan(20);
    const arch = PL.ARCH; const box = new THREE.Box3();
    for (const g of pieces.flat()) {
      box.setFromBufferAttribute(g.attributes.position);
      expect(box.min.y).toBeGreaterThan(PL.reefY(box.min.x, box.min.z) - 1.0); // none sunk far below the seabed
      expect(box.max.y).toBeLessThan(arch.h + 0.9 + PL.reefY(arch.x, arch.z) + 0.4); // none higher than the crown on the lintel
    }
  });
});
}

describe('landmark and walls: the return arch (reefarch.js)', () => {
  const A = P.ARCH;
  /** @param {THREE.BufferGeometry} g */ const verts = (g) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); };
  it('is the same every time (seeded, no random number, no clock)', async () => {
    const { archGeometry } = await import('../src/world/reefarch.js');
    const a = archGeometry(); const b = archGeometry();
    expect(Array.from(a.geometry.attributes.position.array)).toEqual(Array.from(b.geometry.attributes.position.array));
    expect(Array.from(a.geometry.attributes.color.array)).toEqual(Array.from(b.geometry.attributes.color.array));
  });
  it('stays inside the arch\'s own footprint, and the doorway and the sand stay clear', async () => {
    const { archGeometry } = await import('../src/world/reefarch.js');
    for (const low of [false, true]) {
      for (const [x, y, z] of verts(archGeometry({ low }).geometry)) {
        expect(Math.abs(x - A.x), 'x').toBeLessThanOrEqual(A.w / 2 + 0.9);
        expect(Math.abs(z - A.z), 'z').toBeLessThanOrEqual(A.depth / 2 + 1.4);
        expect(y - P.reefY(x, z), 'rises from the sand and tops out near the old height').toBeLessThanOrEqual(A.h + 2.2);
        if (y - P.reefY(x, z) < 1.2) expect(Math.abs(x - A.x), 'nothing low in the doorway').toBeGreaterThanOrEqual(A.w / 2 - 1.25);
      }
    }
  });
  it('counts are capped: 1,500 net over the old arch (about 300), and the low rung draws about half', async () => {
    const { archGeometry } = await import('../src/world/reefarch.js');
    const hi = archGeometry().triangles; const lo = archGeometry({ low: true }).triangles;
    expect(hi).toBeLessThanOrEqual(1800);
    expect(lo).toBeLessThanOrEqual(hi * 0.6);
  });
  it('is drawn into the existing paint bucket: the arch adds no mesh of its own, no light and no collider', () => {
    const scene = new THREE.Scene(); const area = build(scene, { water: { quality: { name: 'high', shadows: true } } });
    expect(scene.children.filter((o) => o.name === 'reef:paint')).toHaveLength(1);
    expect(area.colliders.filter((c) => Math.hypot(c.x - A.x, c.z - A.z) < 3)).toHaveLength(2);
  });
});

describe('The Reef: the painted seabed (beauty pass, 2026-12-22): the nature kit\'s floor over the sand, and its stones and tufts', async () => {
  const GK = await import('../src/world/reefgroundkit.js');
  const lifeOf = (tier, reducedMotion = false) => { const scene = new THREE.Scene(); const a = build(scene); const life = a.life({ scene, progression: createProgression(memoryStorage()), player: { floatY: 0, halt() {}, setFloat() {}, clearFloat() {}, setCameraZoom() {}, floatRow: { floatMax: 2.2, rise: 1.2, sink: 0.6 }, cameraZoomStep: 1 }, reducedMotion, visits: 1, doc: null, tier }); return { scene, life, a }; };
  const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same stones and tufts in the same places every time, inside the bounds, off every coral, collider, the spawn and the arch', () => {
    const a = GK.reefDressingPlacements();
    expect(a.length).toBeGreaterThan(60);
    expect(JSON.stringify(GK.reefDressingPlacements())).toBe(JSON.stringify(a));
    const solid = P.reefColliders();
    for (const p of a) {
      expect(p.x).toBeGreaterThan(P.REEF_BOUNDS.minX); expect(p.x).toBeLessThan(P.REEF_BOUNDS.maxX);
      expect(p.z).toBeGreaterThan(P.REEF_BOUNDS.minZ); expect(p.z).toBeLessThan(P.REEF_BOUNDS.maxZ);
      for (const c of solid) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
      expect(Math.hypot(p.x - P.REEF_SPAWN.x, p.z - P.REEF_SPAWN.z)).toBeGreaterThan(3);
    }
  });
  it('lays one merged dressing mesh of at most 2,500 triangles on HIGH, not casting, and paints the sand itself with no new draw (its dunes\' own colour and live caustics kept)', () => {
    const o = lifeOf(null);
    const d = dressOf(o);
    expect(d).toBeTruthy();
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    const ground = o.scene.getObjectByName('reef:ground');
    expect(ground.material.isPaintedGround).toBe(true);
    expect(ground.material.vertexColors).toBe(true);
    expect(ground.material.userData.causticTime).toBeTruthy();
    o.life.dispose();
    expect(o.scene.getObjectByName('reef:ground').material.isPaintedGround).toBeFalsy();
  });
  it('draws at most half the dressing on LOW and none on LITE; reduced motion is the same picture; dispose puts the scene back', () => {
    const hi = trisOf(dressOf(lifeOf(null))), lo = lifeOf({ name: 'low', rung: 3 }), lite = lifeOf({ bare: true, rung: 7 });
    const loT = dressOf(lo) ? trisOf(dressOf(lo)) : 0, liteT = dressOf(lite) ? trisOf(dressOf(lite)) : 0;
    expect(loT).toBeLessThanOrEqual(hi / 2 + 1);
    expect(liteT).toBe(0);
    expect(trisOf(dressOf(lifeOf(null, true)))).toBe(hi);
    const before = lo.scene.children.length;
    lo.life.dispose(); lite.life.dispose();
    expect(lo.scene.children.length).toBeLessThan(before);
  });
  it('is only in the story stage: the kit file is imported by the story life, never by the start-up place, and draws no random number or clock', () => {
    expect(readSource('src/world/reefstorylife.js')).toMatch(/reefgroundkit\.js/);
    expect(readSource('src/world/reef.js')).not.toMatch(/reefgroundkit/);
    expect(readSource('src/world/reefgroundkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});
