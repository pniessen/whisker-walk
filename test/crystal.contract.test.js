// The Crystal Cave: the one contract for its beauty passes (the test diet, step 1; docs/test-diet.md).
// A new pass adds rows to the tables here (and, for new behaviour, a describe block at the end), not a new test file.
// Counts are CEILINGS: lower them when a pass saves something, never raise them without the reason in the commit.
// Nothing here may depend on the hour: clocks are handed in or forced.
import { describe, it, expect, vi, beforeAll, afterEach, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
setCuesForced(false); beforeEach(() => setCuesForced(false)); // the off path (the frame is measured in beforeAll): these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { memoryStorage } from './helpers/storage.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const h_lifebudget = await import('./helpers/lifebudget.js');
const m_crystal = await import('../src/world/crystal.js');
const m_crystalcalm = await import('../src/world/crystalcalm.js');
const m_crystaldecor = await import('../src/world/crystaldecor.js');
const m_crystalecho = await import('../src/world/crystalecho.js');
const m_crystalfest = await import('../src/world/crystalfest.js');
const m_crystalgrow = await import('../src/world/crystalgrow.js');
const m_crystalmood = await import('../src/world/crystalmood.js');
const m_crystalparts = await import('../src/world/crystalparts.js');
const m_crystalplan = await import('../src/world/crystalplan.js');
const m_crystalseason = await import('../src/world/crystalseason.js');
const m_crystaltalesplan = await import('../src/world/crystaltalesplan.js');
const m_crystalvista = await import('../src/world/crystalvista.js');
const m_crystalvoice = await import('../src/world/crystalvoice.js');
const m_events = await import('../src/events.js');
const m_marketfest = await import('../src/world/marketfest.js');
const { measureWithLife } = h_lifebudget;
const { build } = m_crystal;
const { createCrystalMood } = m_crystalmood;
const { bus } = m_events;
const E = m_crystalecho;
const S = m_crystalseason;
const { STATUE } = m_crystaltalesplan;
const G = m_crystalgrow;
const { calm } = m_crystalcalm;
const F = m_crystalfest;
const { drawGreats } = m_crystalparts;
const P = m_crystalplan;
const { planDecor } = m_crystaldecor;
const { festivalOf: marketFest } = m_marketfest;
const L = await import('../src/world/cavelife.js');
const Dp = await import('../src/world/cavelifeparts.js');
const { createCaveLife } = await import('../src/world/cavelifelive.js');
const { LINES, HINTS } = await import('../src/world/cavelifewords.js');
const W = await import('../src/world/crystalwingplan.js');
const C = await import('../src/world/crystalcritters.js');
const Dc = await import('../src/world/crystaldecor.js');
const { phrase, hasPhrase } = await import('../src/clanphrases.js');
const { CRITTER_INFO, renderJournalHtml } = await import('../src/journal.js');
const { JOURNAL_TYPES, createProgression } = await import('../src/progression.js');
const { CAVE_LIFE_PAGES, CRYSTAL_PAGE_WORDS, CRYSTAL_HINTS } = await import('../src/crystalpages.js');
const { crystalColliders, CRYSTAL_BOUNDS: B } = P;

afterEach(() => { vi.useRealTimers(); calm.reset(); });

// ---------- the frame ----------
// Ceilings: every mesh is a draw (test/helpers/lifebudget.js).
const CEILING = { build: { meshes: 13, casters: 1, triangles: 20314 }, whole: { meshes: 28, casters: 1, triangles: 39582 } };
const FRAMES = [
  ['the real clock', null],
  ['a June noon', '2026-06-03T12:00:00'],
  ['a June night', '2026-06-03T22:00:00'],
  ['the solstice at noon', '2026-12-21T12:00:00'],
  ['the solstice at night', '2026-12-21T22:00:00'],
  ['Christmas Eve', '2026-12-24T22:00:00'],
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
  it('exactly one caster at every clock', () => { for (const [name] of FRAMES) expect(seen.get(name).whole.casters, name).toBe(1); });
});

// ---------- behaviour, pass by pass ----------

// The Crystal Cave, beauty pass 8 (2026-11-28): photogenic vistas, no new triangle, mesh or caster.
describe('pass 8', () => {
  const V = m_crystalvista;
  describe('crystal beauty pass 8', () => {
    it('five vistas, each found at its own spot and only facing its own way', () => {
      expect(V.VISTAS).toHaveLength(5);
      for (const v of V.VISTAS) {
        const at = V.pick({ x: v.x, z: v.z }, { x: v.dx, z: v.dz });
        expect(at.v.id).toBe(v.id); expect(at.k).toBeGreaterThan(0.9);
        expect(V.pick({ x: v.x, z: v.z }, { x: -v.dx, z: -v.dz }).k).toBeLessThan(0.2);
        expect(V.pick({ x: v.x + 30, z: v.z }, null).k).toBe(0);
        for (const w of [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]) { const p = V.palette(v, w); for (const c of [p.near, p.mid, p.far]) c.forEach((x) => expect(x).toBeGreaterThanOrEqual(0)); expect(p.edge).toBeGreaterThan(0.9); }
      }
      expect(V.pick(null).k).toBe(0);
    });
    it('the golden moment: 3 s still, sparkles and one chime, once per vista; reduced motion makes none', () => {
      const rings = []; const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
      const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} });
      const audio = { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) };
      const scene = new THREE.Scene(); const mood = createCrystalMood({ scene, audio, reducedMotion: false });
      const v = V.VISTAS[2]; const cat = { x: v.x, y: 0, z: v.z }; const cam = { position: { x: v.x - v.dx * 4.5, y: 2.2, z: v.z - v.dz * 4.5 } };
      const pts = scene.getObjectByName('crystal:vista'); expect(pts.visible).toBe(false);
      let t = 0; const run = (s) => { for (let i = 0; i < s * 30; i++) { t += 1 / 30; mood.update(1 / 30, t, cat, cam); } };
      run(2); expect(pts.visible).toBe(false);
      const before = rings.length; run(1.5); expect(pts.visible).toBe(true); expect(rings.length).toBeGreaterThan(before);
      run(8); expect(pts.visible).toBe(false); run(8); expect(pts.visible).toBe(false);
      mood.dispose();
      const s2 = new THREE.Scene(); const m2 = createCrystalMood({ scene: s2, audio: null, reducedMotion: true });
      expect(s2.getObjectByName('crystal:vista')).toBeFalsy(); for (let i = 0; i < 200; i++) m2.update(1 / 30, i / 30, cat, cam); m2.dispose();
    });
  });
});

// The Crystal Cave, beauty pass 9 (2026-11-28): the cave answers her voice and moves. No new triangle, mesh or caster; visual and audio only.
describe('pass 9', () => {
  const V = m_crystalvoice;
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
  const mkUniforms = () => ({ mood: { value: new THREE.Vector4(0, 0, 0, 0) } });
  const mk = (o = {}) => { const scene = new THREE.Scene(); const u = mkUniforms(); const v = V.createCrystalVoice({ scene, decor: { uniforms: u }, ...o }); return { scene, u, v }; };
  const cat = { x: -13, y: 0, z: 16.5 };
  let base = 0;
  const run = (v, from, s, session = null) => { let t = from; for (let i = 0; i < s * 30; i++) { t += 1 / 30; if (v.u) v.u.mood.value.x = base; v.update(1 / 30, t, cat, null, session); } return t; };
  const live = (v, t) => v.ps.filter((p) => p.t0 >= 0 && t - p.t0 >= 0 && t - p.t0 < p.life).length;

  describe('crystal beauty pass 9', () => {
    it('a meow: crystals light outward and sing, resonance lifts then falls back, moths scatter; a second inside 1.5 s is ignored', () => {
      const rings = []; const { v, u } = mk({ audio: mkAudio(rings) }); v.u = u;
      bus.emit('tip:did', { id: 'call' }); let t = run(v, 0, 0.1);
      expect(v.state.counts.meow).toBe(1); expect(live(v, t)).toBe(0);
      t = run(v, t, 1.0); expect(live(v, t)).toBeGreaterThan(3); expect(u.mood.value.x).toBeGreaterThan(0.5); expect(u.mood.value.x).toBeLessThanOrEqual(1);
      expect(rings.length).toBeGreaterThan(0);
      bus.emit('tip:did', { id: 'call' }); t = run(v, t, 0.2); expect(v.state.counts.meow).toBe(1);
      t = run(v, t, 5); expect(u.mood.value.x).toBe(0);
      bus.emit('tip:did', { id: 'sit' }); run(v, t, 0.1); expect(v.state.counts.meow).toBe(1);
      v.dispose();
    });
    it('lift never passes the mood top', () => { for (const x of [0, 0.4, 1]) for (const e of [0, 0.5, 1]) { const y = V.liftX(x, e); expect(y).toBeGreaterThanOrEqual(x); expect(y).toBeLessThanOrEqual(1); } expect(V.meowEnv(-1)).toBe(0); expect(V.meowEnv(0.5)).toBeGreaterThan(0.9); expect(V.meowEnv(4)).toBe(0); });
    it('a landing sends a floor ring and falling dust; pounce, sniff, still and zoomies each answer once per cooldown', () => {
      const { v } = mk(); bus.emit('pounce:land', {}); let t = run(v, 0, 0.5); expect(v.state.counts.land).toBe(1); expect(live(v, t)).toBeGreaterThan(8);
      const s = { pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false };
      t = run(v, t, 3, s); s.pounceTime = 1; t = run(v, t, 0.2, s); expect(v.state.counts.pounce).toBe(1);
      s.sniffTime = 1; t = run(v, t, 0.5, s); expect(v.state.counts.sniff).toBe(1); expect(live(v, t)).toBeGreaterThan(3);
      s.sniffTime = 0; s.pounceTime = 0; s.idleTime = 3; t = run(v, t, 0.5, s); expect(v.state.counts.sit).toBe(1); expect(v.state.lean).toBeTruthy();
      s.idleTime = 0; s.wasZooming = true; t = run(v, t, 1, s); expect(v.state.counts.zoom).toBe(1); expect(live(v, t)).toBeGreaterThan(4);
      v.dispose();
    });
    it('reduced motion: sounds only, no points, no mood lift; lite has the smaller pool', () => {
      const rings = []; const { v, u, scene } = mk({ audio: mkAudio(rings), reducedMotion: true });
      expect(scene.getObjectByName('crystal:voice')).toBeUndefined();
      bus.emit('tip:did', { id: 'call' }); const t = run(v, 0, 2); expect(rings.length).toBeGreaterThan(0); expect(u.mood.value.x).toBe(0); expect(live(v, t)).toBe(0);
      expect(mk({ tier: { name: 'low', rung: 5, shadows: false } }).v.ps.length).toBe(V.CV.pool.lite);
      v.dispose();
    });
    it('no audio object is fine, and the floor is dimmed where it is already bright', () => {
      const { v } = mk(); bus.emit('tip:did', { id: 'call' }); expect(() => run(v, 0, 2)).not.toThrow(); v.dispose();
      expect(V.floorCalm(0, 0)).toBe(1); expect(V.floorCalm(22, -22)).toBeLessThan(0.6); expect(V.floorCalm(-12.5, -19.5)).toBeLessThan(0.7);
    });
  });
});

// The Crystal Cave, beauty pass 11 (2026-11-28): the cave remembers her. No new triangle or caster; one pooled normal-blend Points; visual and audio only.
describe('pass 11', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
  const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, holidayDecor: 'off', ...o }); return { scene, v }; };
  const walk = (v, t0, x0, z0, x1, z1, s) => { let t = t0; const n = Math.round(s * 30); for (let i = 1; i <= n; i++) { t += 1 / 30; v.update(1 / 30, t, { x: x0 + ((x1 - x0) * i) / n, y: 0, z: z0 + ((z1 - z0) * i) / n }, null, null); } return t; };
  const lit = (v, t) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0] }; let n = 0; for (let i = 0; i < v.points.geometry.attributes.position.count; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };

  describe('crystal beauty pass 11', () => {
    it('walking lays prints that fade away; the ring never grows', () => {
      const { v } = mk(); let t = walk(v, 0, -10, 20, 10, 20, 12);
      expect(v.state.laid).toBeGreaterThan(10); expect(lit(v, t)).toBeGreaterThan(10);
      const len = v.pr.length; t = walk(v, t, 10, 20, -10, 20, 60); expect(v.pr.length).toBe(len); expect(v.points.geometry.attributes.position.count).toBeLessThan(260 + v.fest.n);
      t += 100; expect(v.pr.filter((q) => t - q.t0 < E.CE.life).length).toBe(0);
      v.dispose();
    });
    it('a path walked again glows warmer', () => {
      const { v } = mk(); let t = walk(v, 0, -10, 20, 10, 20, 6); t = walk(v, t, 10, 20, -10, 20, 6); walk(v, t, -10, 20, 10, 20, 6);
      expect(Math.max(...v.pr.map((q) => q.often))).toBeGreaterThanOrEqual(3); expect(E.printGlow(5, 3)).toBeGreaterThan(E.printGlow(5, 1)); expect(E.printGlow(-1, 1)).toBe(0); expect(E.printGlow(90, 1)).toBe(0);
      v.dispose();
    });
    it('a returning wave after a landing, once per gap; none under reduced motion', () => {
      const { v } = mk(); bus.emit('pounce:land', {}); let t = walk(v, 0, 0, 20, 0, 20, 1); expect(v.state.waves).toBe(1);
      t = walk(v, t, 0, 20, 0, 20, 1); expect(lit(v, t)).toBeGreaterThan(5);
      bus.emit('pounce:land', {}); walk(v, t, 0, 20, 0, 20, 0.2); expect(v.state.waves).toBe(1);
      const r = mk({ reducedMotion: true }); bus.emit('pounce:land', {}); walk(r.v, 0, 0, 20, 0, 20, 1); expect(r.v.state.waves).toBe(0);
      v.dispose(); r.v.dispose();
    });
    it('a crystal she stood beside warms, hums softly after she leaves, and the far ones brighten as she explores', () => {
      const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const s = { x: -22, z: 1.5 };
      let t = walk(v, 0, s.x + 2, s.z, s.x + 2, s.z, 8); expect(Math.max(...v.warm)).toBeGreaterThan(0.5);
      t = walk(v, t, s.x + 2, s.z, 20, 20, 6); t = walk(v, t, 20, 20, 20, 20, 5); expect(v.state.hums).toBeGreaterThan(0); expect(rings.length).toBeGreaterThan(0);
      const before = v.state.know; t = walk(v, t, 20, 20, -30, -25, 20); expect(v.state.know).toBeGreaterThan(before);
      expect(E.knowing(1000)).toBe(1); expect(E.cellOf(1e6, 0)).toBe(-1);
      v.dispose();
    });
    it('lite pool is smaller, the bare rung builds nothing, no audio is fine', () => {
      expect(mk({ tier: { name: 'low', rung: 5, shadows: false } }).v.pr.length).toBe(E.CE.prints.lite);
      const b = mk({ tier: { rung: 6 } }); expect(b.v.points).toBeNull(); expect(() => walk(b.v, 0, 0, 0, 5, 5, 1)).not.toThrow();
      const { v } = mk(); expect(() => walk(v, 0, -22, 1.5, 0, 20, 12)).not.toThrow(); v.dispose();
    });
  });
});

// The Crystal Cave, beauty pass 12 (2026-11-28): seasons, creatures and a secret. Extra slots of the pooled crystal:echo Points; no triangle, mesh or caster added.
describe('pass 12', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
  const at = (iso) => () => new Date(iso);
  const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, now: at('2026-12-21T12:30:00'), holidayDecor: 'off', ...o }); return { scene, v }; };
  const stay = (v, t0, x, z, s) => { let t = t0; for (let i = 0; i < Math.round(s * 30); i++) { t += 1 / 30; v.update(1 / 30, t, { x, y: 0, z }, null, null); } return t; };
  const lit = (v, t, a, b) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1 }; let n = 0; for (let i = a; i < b; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };

  describe('crystal beauty pass 12', () => {
    it('the season sets the glow temperature: amber in winter, cool in summer, gentle always', () => {
      const w = S.warmth(new Date('2026-12-21T12:00:00')); const s = S.warmth(new Date('2026-06-21T12:00:00'));
      expect(w).toBeGreaterThan(0.95); expect(s).toBeLessThan(0.05);
      const a = S.glowTint(w); const b = S.glowTint(s); expect(a[0]).toBeGreaterThan(a[2]); expect(b[2]).toBeGreaterThan(b[0]);
      for (const x of [...a, ...b]) { expect(x).toBeGreaterThanOrEqual(0.6); expect(x).toBeLessThan(1.35); }
      const { v } = mk(); expect(v.ext.tint[0]).toBeGreaterThan(v.ext.tint[2]); v.dispose();
    });
    it('daylight beams fall at noon only', () => {
      expect(S.noonBeam(12.5)).toBe(1); expect(S.noonBeam(9)).toBe(0); expect(S.noonBeam(18)).toBe(0); expect(S.noonBeam(14.2)).toBe(0);
      const day = mk(); const night = mk({ now: at('2026-12-21T21:30:00') }); 
      const nW = day.v.ext.worms.length; const BD = S.CS.beamDots; const beams = [nW, nW + 3 * BD];
      const t1 = stay(day.v, 0, 0, 0, 1); const t2 = stay(night.v, 0, 0, 0, 1);
      expect(lit(day.v, t1, day.v.points.geometry.attributes.position.count - day.v.ext.n - day.v.grow.n - day.v.fest.n + beams[0], day.v.points.geometry.attributes.position.count - day.v.ext.n - day.v.grow.n - day.v.fest.n + beams[1])).toBeGreaterThan(8);
      expect(lit(night.v, t2, night.v.points.geometry.attributes.position.count - night.v.ext.n - night.v.grow.n - night.v.fest.n + beams[0], night.v.points.geometry.attributes.position.count - night.v.ext.n - night.v.grow.n - night.v.fest.n + beams[1])).toBe(0);
      day.v.dispose(); night.v.dispose();
    });
    it('a call lifts the bats, which flutter off and are gone by the end; one per gap', () => {
      const { v } = mk(); const base = v.points.geometry.attributes.position.count - v.ext.n - v.grow.n - v.fest.n; const b0 = base + v.ext.worms.length + 3 * S.CS.beamDots; const bats = (t) => lit(v, t, b0, b0 + 4);
      let t = stay(v, 0, 0, 20, 1); expect(bats(t)).toBe(0); bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 2); expect(v.ext.st.bats).toBe(1); expect(bats(t)).toBeGreaterThan(1);
      bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 0.3); expect(v.ext.st.bats).toBe(1);
      t = stay(v, t, 0, 20, 4); expect(bats(t)).toBe(0); v.dispose();
    });
    it('the secret: still beside the stone cat, the stars appear once, fade, and come back only after she has left and returned', () => {
      const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const ext = v.ext; const base = v.points.geometry.attributes.position.count - ext.n - v.grow.n - v.fest.n;
      const stars = (t) => lit(v, t, base + ext.o0.t, base + ext.n);
      let t = stay(v, 0, STATUE.x - 2, STATUE.z, 2); expect(ext.st.secretCount).toBe(0);
      t = stay(v, t, STATUE.x - 2, STATUE.z, 3); expect(ext.st.secretCount).toBe(1); expect(rings.length).toBeGreaterThan(3);
      t = stay(v, t, STATUE.x - 2, STATUE.z, 4); expect(stars(t)).toBeGreaterThan(8);
      t = stay(v, t, STATUE.x - 2, STATUE.z, 8); expect(stars(t)).toBe(0); expect(ext.st.secretCount).toBe(1);
      t = stay(v, t, STATUE.x - 2, STATUE.z, 8); expect(ext.st.secretCount).toBe(1); // still there: not again
      t = stay(v, t, STATUE.x - 14, STATUE.z, 1); t = stay(v, t, STATUE.x - 2, STATUE.z, 6); expect(ext.st.secretCount).toBe(2);
      v.dispose();
    });
    it('drips ring softly and near her only; the pool never grows', () => {
      const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const n = v.points.geometry.attributes.position.count;
      stay(v, 0, 13, 8, 60); expect(v.ext.st.drips).toBeGreaterThan(3); expect(rings.length).toBeGreaterThan(0); expect(v.points.geometry.attributes.position.count).toBe(n);
      const far = mk({ audio: mkAudio([]) }); const r2 = []; far.v.dispose();
      const f = mk({ audio: mkAudio(r2) }); { let tf = 0; for (let k = 0; k < 4; k++) tf = stay(f.v, tf, -30 + k * 3, -28, 15); }; expect(r2.length).toBe(0); v.dispose(); f.v.dispose();
    });
    it('the salamander blinks; reduced motion holds still; lite is smaller; bare builds nothing', () => {
      expect(S.eyeOpen(0.05)).toBe(0); expect(S.eyeOpen(1)).toBe(1);
      const { v } = mk({ reducedMotion: true }); stay(v, 0, 0, 20, 2); expect(v.ext.st.clock).toBe(0); v.dispose();
      const lite = mk({ tier: { name: 'low', rung: 5, shadows: false } }); const hi = mk(); expect(lite.v.ext.n).toBeLessThan(hi.v.ext.n);
      const b = mk({ tier: { rung: 6 } }); expect(b.v.points).toBeNull(); lite.v.dispose(); hi.v.dispose();
    });
  });
});

// The Crystal Cave, beauty pass 13 (2026-11-28): readability and a growing cave. Sprouts, a lullaby and a falling star are more slots of the pooled crystal:echo Points; no triangle, mesh or caster.
describe('pass 13', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
  const at = (iso) => () => new Date(iso);
  const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, now: at('2026-12-21T12:30:00'), holidayDecor: 'off', ...o }); return { scene, v }; };
  const stay = (v, t0, x, z, s) => { let t = t0; for (let i = 0; i < Math.round(s * 30); i++) { t += 1 / 30; v.update(1 / 30, t, { x, y: 0, z }, null, null); } return t; };
  const lit = (v, t, a, b) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1 }; let n = 0; for (let i = a; i < b; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };
  const base = (v) => v.points.geometry.attributes.position.count - v.grow.n - v.fest.n;
  afterEach(() => { vi.useRealTimers(); calm.reset(); });

  // every check runs with the system clock at noon and at night: nothing here may depend on the hour
  for (const hour of ['2026-12-21T12:00:00', '2026-12-21T22:00:00']) {
    describe(`crystal beauty pass 13 (clock ${hour})`, () => {
      it('a place she lingers sprouts a small cluster that grows over about a minute, then chimes once; at most 24 sprouts and the pool never grows', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
        const rings = []; const { v } = mk({ audio: mkAudio(rings), now: at(hour) }); const n = v.points.geometry.attributes.position.count; const b = base(v);
        let t = stay(v, 0, 0, 8, 3); expect(v.grow.st.planted).toBe(0);
        t = stay(v, t, 0, 8, 4); expect(v.grow.st.planted).toBe(1);
        const early = lit(v, t, b, b + 3); expect(early).toBeGreaterThan(0);
        const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1 }; v.at(b, t, o); const y0 = o.y;
        const r0 = rings.length; t = stay(v, t, 0, 8, 62); v.at(b, t, o); expect(o.y).toBeGreaterThan(y0 + 0.2); expect(v.grow.st.chimes).toBe(1); expect(rings.length).toBeGreaterThan(r0);
        t = stay(v, t, 0, 8, 20); expect(v.grow.st.chimes).toBe(1); // once
        expect(v.points.geometry.attributes.position.count).toBe(n); v.dispose();
      });
      it('twenty-four sprouts at most: a long walk of lingering reuses the ring', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
        const { v } = mk({ now: at(hour) }); let t = 0; for (let k = 0; k < 20; k++) t = stay(v, t, -20 + (k % 8) * 5, 10 - Math.floor(k / 8) * 5, 7);
        expect(v.grow.st.planted).toBeGreaterThan(8); expect(v.grow.cl.length).toBeLessThanOrEqual(8); expect(G.CG.clusters.high * G.CG.perCluster).toBeLessThanOrEqual(24);
        expect(lit(v, t, base(v), base(v) + 24)).toBeLessThanOrEqual(24); v.dispose();
      });
      it('the lullaby: the crystals dim after a long stillness, a falling star crosses once, it returns only after she walks away', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
        const { v } = mk({ now: at(hour) }); const g = v.grow; const b = base(v);
        let t = stay(v, 0, 5, 5, 15); expect(g.st.lulls).toBe(0); expect(g.st.dim).toBe(1);
        t = stay(v, t, 5, 5, 8); expect(g.st.lulls).toBe(1);
        t = stay(v, t, 5, 5, 8); expect(g.st.dim).toBeLessThan(0.8); expect(lit(v, t, b + G.CG.clusters.high * 3, b + v.grow.n)).toBeGreaterThan(2);
        t = stay(v, t, 5, 5, 30); expect(g.st.lulls).toBe(1); expect(lit(v, t, b + 24, b + g.n)).toBe(0);
        t = stay(v, t, 5, 5, 20); expect(g.st.lulls).toBe(1); // still there: not again
        t = stay(v, t, -12, 18, 2); expect(g.st.dim).toBeGreaterThan(0.8); t = stay(v, t, -12, 18, 22); expect(g.st.lulls).toBe(2);
        v.dispose();
      });
      it('reduced motion: the lullaby and the sprouts still happen, the star does not travel', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
        const a = mk({ now: at(hour), reducedMotion: true }).v; const nb = base(a);
        let t = stay(a, 0, 5, 5, 20.5); expect(a.grow.st.lulls).toBe(1); t = stay(a, t, 5, 5, 8);
        expect(a.grow.st.planted).toBeGreaterThan(0); expect(lit(a, t, nb + 24, nb + 25 + 7)).toBe(0); expect(lit(a, t, nb + 24 + 8, nb + a.grow.n)).toBeGreaterThan(0); a.dispose();
      });
      it('the strengthened season and the cat-head outline read', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
        const w = S.glowTint(1); const c = S.glowTint(0); expect(w[0] - c[0]).toBeGreaterThan(0.5); expect(c[2] - w[2]).toBeGreaterThan(0.6);
        const { v } = mk({ now: at(hour) }); expect(v.ext.o0.t + 12).toBe(v.ext.o0.l); expect(v.ext.n - v.ext.o0.l).toBe(18); v.dispose();
      });
      it('the bare rung builds nothing and the lite rung is smaller', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
        const bare = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 6 } }); expect(bare.points).toBeNull(); bare.dispose();
        const lite = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 5, name: 'low' } }); const hi = mk().v;
        expect(lite.points.geometry.attributes.position.count).toBeLessThan(hi.points.geometry.attributes.position.count); lite.dispose(); hi.dispose();
      });
    });
  }
});

// The Crystal Cave, beauty pass 14 (2026-11-28): festive evenings, her voice and moves, a calm aurora, and pass 13 made readable. More slots of the pooled crystal:echo Points (crystalfest.js), a sprite atlas,
// the lullaby's dim routed through the big pillars' own uniform, a softer and longer falling star, crystal-shaped sprouts. No triangle, mesh or caster.
// Nothing here reads the clock: every check runs with the system clock at noon, at 22:00 and on 24 December at 22:00 (and the suite under TZ=UTC), as GitHub's runner may run at any hour.
describe('pass 14', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
  const D = (m, d) => new Date(2026, m - 1, d, 12, 0, 0);
  const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, now: () => D(12, 24), ...o }); return { scene, v }; };
  const stay = (v, t0, x, z, s, session = null) => { let t = t0; for (let i = 0; i < Math.round(s * 30); i++) { t += 1 / 30; v.update(1 / 30, t, { x, y: P.crystalY(x, z), z }, null, session); } return t; };
  const lit = (v, t, a, b) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 }; let n = 0; for (let i = a; i < b; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };
  const fb = (v) => v.points.geometry.attributes.position.count - v.fest.n; // the festive layer is the last block of the Points
  const flit = (v, t, from, to) => lit(v, t, fb(v) + from, fb(v) + to);
  afterEach(() => { vi.useRealTimers(); calm.reset(); });

  // the system clock at noon, at night and on 24 December at night: nothing here may depend on it
  for (const hour of ['2026-06-03T12:00:00', '2026-06-03T22:00:00', '2026-12-24T22:00:00']) {
    describe(`crystal beauty pass 14 (system clock ${hour})`, () => {
      const clock = () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour)); };

      it('the festival is the game\'s own rule (the Market\'s): off shows none, a chosen holiday outside its window falls back, harvest in autumn', () => {
        clock();
        for (const pick of ['auto', 'off', 'christmas', 'hanukkah']) for (const [m, d] of [[1, 15], [6, 10], [10, 20], [11, 28], [12, 3], [12, 6], [12, 24], [12, 30]]) {
          const now = D(m, d); const a = F.festivalOf(pick, now, F.autumnOf(now)); const b = marketFest(pick, now, m >= 9 && m <= 11 ? 'autumn' : 'summer');
          expect(a?.kind ?? null, `${pick} ${m}/${d}`).toBe(b?.kind ?? null);
        }
        expect(F.festivalOf('off', D(12, 24), null)).toBe(null); expect(F.festivalOf('off', D(10, 20), 'autumn')).toBe(null);
        expect(F.festivalOf('auto', D(12, 24), null).christmas).toBe(true); expect(F.festivalOf('auto', D(6, 15), null)).toBe(null); expect(F.festivalOf('auto', D(10, 20), 'autumn').kind).toBe('harvest');
      });

      it('a festive walk lights the crystal tree, an Off walk and a summer walk show none; the cave\'s glow shimmers only when festive', () => {
        clock();
        const fest = mk({ now: () => D(12, 24) }).v; const off = mk({ now: () => D(12, 24), holidayDecor: 'off' }).v; const sum = mk({ now: () => D(6, 10) }).v; const aut = mk({ now: () => D(10, 20) }).v; const han = mk({ now: () => D(12, 6), holidayDecor: 'hanukkah' }).v; const both = mk({ now: () => D(12, 6) }).v;
        let t = stay(fest, 0, 0, 20, 2); stay(off, 0, 0, 20, 2); stay(sum, 0, 0, 20, 2); stay(aut, 0, 0, 20, 2); stay(han, 0, 0, 20, 2);
        const treeEnd = fest.fest.o.m; // the tree, its lights, its star, its sparkles and the hero glints
        expect(flit(fest, t, 0, treeEnd)).toBeGreaterThan(18); expect(flit(off, t, 0, treeEnd)).toBe(0); expect(flit(sum, t, 0, treeEnd)).toBe(0); expect(flit(aut, t, 0, treeEnd)).toBeGreaterThan(18); expect(flit(han, t, 0, treeEnd)).toBeGreaterThan(18);
        expect(fest.fest.fest.kind).toBe('christmas'); expect(han.fest.fest.kind).toBe('hanukkah'); expect(both.fest.fest.kind).toBe('both'); expect(both.fest.n).toBe(han.fest.n); expect(aut.fest.fest.kind).toBe('harvest'); expect(off.fest.fest).toBe(null);
        const t0 = F.festTint(fest.fest.fest, 0, false, []); const t1 = F.festTint(fest.fest.fest, 9, false, []); expect(Math.abs(t0[0] - t1[0]) + Math.abs(t0[1] - t1[1])).toBeGreaterThan(0.2);
        expect(F.festTint(null, 5, false, [0, 0, 0])).toEqual([1, 1, 1]);
        for (const f of [fest, han, aut]) for (const k of f.fest.tint) { expect(k).toBeGreaterThan(0.6); expect(k).toBeLessThan(1.4); } // gentle
        for (const v of [fest, off, sum, aut, han, both]) v.dispose();
      });

      it('reduced motion keeps the festive lights and the glow still, the same on every system clock, and draws no puff, ear flick or drift', () => {
        clock();
        const snap = () => { const { v } = mk({ now: () => D(12, 24), reducedMotion: true }); stay(v, 0, 0, 20, 1); const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 }; const r = []; for (let i = 0; i < v.fest.n; i++) { v.fest.at(i, 500 + i * 0.37, o); r.push([o.x, o.y, o.z, o.a, o.s, o.h]); } const tint = [...v.fest.tint]; v.dispose(); return { r, tint }; };
        const a = snap(); vi.setSystemTime(new Date('2026-12-24T12:00:00')); const b = snap(); vi.setSystemTime(new Date('2026-12-24T22:00:00')); const c = snap(); vi.setSystemTime(new Date('2026-06-03T03:00:00')); const d = snap();
        expect(b).toEqual(a); expect(c).toEqual(a); expect(d).toEqual(a);
        const { v } = mk({ now: () => D(12, 24), reducedMotion: true }); const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 };
        let t = stay(v, 0, STATUE.x - 2, STATUE.z, 1); bus.emit('pounce:land', {}); bus.emit('tip:did', { id: 'chat' }); t = stay(v, t, STATUE.x - 2, STATUE.z, 0.2);
        expect(flit(v, t, v.fest.o.p, v.fest.o.q)).toBe(0); expect(flit(v, t, v.fest.o.e, v.fest.o.a)).toBe(0);
        v.fest.at(v.fest.o.l + 2, 10, o); const x0 = o.x; v.fest.at(v.fest.o.l + 2, 40, o); expect(o.x).toBe(x0); v.dispose();
      });

      it('a meow: the nearest crystal rings one pure note, the bats call back; once per gap, and silent when muted', () => {
        clock(); const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const f = v.fest;
        let t = stay(v, 0, 0, 20, 1); expect(f.st.meows).toBe(0);
        bus.emit('tip:did', { id: 'call' }); const r0 = rings.length; t = stay(v, t, 0, 20, 0.6); expect(f.st.rings).toBe(1); expect(rings.length).toBeGreaterThan(r0);
        expect(flit(v, t - 0.2, f.o.m, f.o.b)).toBeGreaterThan(0); // the crystals' glints
        bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 0.1); expect(f.st.meows).toBe(1); // inside the gap
        t = stay(v, t, 0, 20, 0.6); expect(f.st.chirps).toBe(1); expect(flit(v, t, f.o.b, f.o.p)).toBeGreaterThan(0); // a glint at each roost
        t = stay(v, t, 0, 20, 2); bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 0.2); expect(f.st.meows).toBe(2);
        const muted = { isMuted: () => true, getContext: () => { throw new Error('asked for a context while muted'); } }; const q = mk({ audio: muted }).v; bus.emit('tip:did', { id: 'call' }); stay(q, 0, 0, 20, 2); expect(q.fest.st.meows).toBe(1); expect(q.fest.st.rings).toBe(0);
        v.dispose(); q.dispose();
      });

      it('a landing sends a puff of crystal dust; a landing by a stalagmite (or on a stepping crystal) plinks one note, one at a time', () => {
        clock(); const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const f = v.fest; const sg = planDecor('high').stag[0];
        let t = stay(v, 0, 0, 20, 1); bus.emit('pounce:land', {}); const r0 = rings.length; t = stay(v, t, 0, 20, 0.3);
        expect(f.st.puffs).toBe(1); expect(flit(v, t, f.o.p, f.o.q)).toBeGreaterThan(2); expect(f.st.plinks).toBe(0); expect(rings.length).toBe(r0); // far from every stalagmite: dust, no note
        t = stay(v, t, 0, 20, 1.5); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.2); bus.emit('pounce:land', {}); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.2); expect(f.st.plinks).toBe(1); expect(rings.length).toBeGreaterThan(r0);
        bus.emit('pounce:land', {}); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.3); expect(f.st.plinks).toBe(1); // a second landing inside the gap: no second plink
        t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 1); bus.emit('pounce:land', {}); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.2); expect(f.st.plinks).toBe(2);
        const perched = mk({ audio: mkAudio([]) }).v; let u = stay(perched, 0, 0, 20, 0.5, { perched: true }); bus.emit('pounce:land', {}); u = stay(perched, u, 0, 20, 0.2, { perched: true }); expect(perched.fest.st.plinks).toBe(1);
        v.dispose(); perched.dispose();
      });

      it('calling or chatting near the sleeping stone cat makes its ears twitch (not far away, not again for 4 s)', () => {
        clock(); const { v } = mk(); const f = v.fest; let t = stay(v, 0, STATUE.x - 2.5, STATUE.z, 0.5);
        bus.emit('tip:did', { id: 'chat' }); t = stay(v, t, STATUE.x - 2.5, STATUE.z, 0.15); expect(f.st.ears).toBe(1); expect(flit(v, t, f.o.e, f.o.a)).toBeGreaterThan(0);
        bus.emit('tip:did', { id: 'chat' }); t = stay(v, t, STATUE.x - 2.5, STATUE.z, 0.5); expect(f.st.ears).toBe(1);
        t = stay(v, t, STATUE.x - 2.5, STATUE.z, 4); expect(flit(v, t, f.o.e, f.o.a)).toBe(0);
        t = stay(v, t, STATUE.x - 30, STATUE.z, 0.5); bus.emit('tip:did', { id: 'call' }); t = stay(v, t, STATUE.x - 30, STATUE.z, 0.3); expect(f.st.ears).toBe(1);
        const tip = F.earTip(-1); expect(Math.hypot(tip.x - STATUE.x, tip.z - STATUE.z)).toBeLessThan(1.6); v.dispose();
      });

      it('the aurora comes now and then (not in the first 50 s), lasts about 38 s, never during the lullaby; reduced motion hangs it still', () => {
        clock(); const { v } = mk(); const f = v.fest; let t = stay(v, 0, 10, 24, 3); expect(f.st.auroras).toBe(0);
        expect(F.auroraEnv(-1)).toBe(0); expect(F.auroraEnv(15)).toBeGreaterThan(0.99); expect(F.auroraEnv(F.CF.auroraLen + 1)).toBe(0); expect(F.auroraNext(100, 1)).toBeGreaterThanOrEqual(200); expect(F.auroraNext(100, 1)).toBeLessThanOrEqual(320);
        f.st.aurNext = 0; t = stay(v, t, 10, 24, 12); expect(f.st.auroras).toBe(1); expect(flit(v, t, f.o.a, f.n)).toBeGreaterThan(10);
        const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 }; f.at(f.o.a + 6, t, o); expect(o.h).toBe(4); expect(o.y).toBeGreaterThan(P.crystalY(o.x, o.z) + 6); // up under the dome
        t = stay(v, t, 10, 24, F.CF.auroraLen); expect(flit(v, t, f.o.a, f.n)).toBe(0); expect(f.st.aurNext).toBeGreaterThan(t);
        const g = mk({}).v; g.grow.st.lull = 0.5; let u = 0; g.fest.st.aurNext = 0; g.fest.step(0.03, 1, { x: 0, z: 20, y: 0 }, null, { lull: 0.5, fx: 0, fz: -1 }); expect(g.fest.st.auroras).toBe(0); // the lullaby is on: wait
        g.fest.step(0.03, 2, { x: 0, z: 20, y: 0 }, null, { lull: 0, fx: 0, fz: -1 }); expect(g.fest.st.auroras).toBe(1); u += 1; g.dispose();
        const r = mk({ reducedMotion: true }).v; r.fest.st.aurNext = 0; let w = stay(r, 0, 10, 24, 12); const p0 = {}; const p1 = {}; r.fest.at(r.fest.o.a + 5, w, o); Object.assign(p0, o); r.fest.at(r.fest.o.a + 5, w + 7, o); Object.assign(p1, o); expect(p1.x).toBe(p0.x); expect(p1.y).toBe(p0.y);
        v.dispose(); r.dispose();
      });

      it('the lullaby dims the big pillars through their own uniform, and the walk\'s end puts it back', () => {
        clock(); const scene = new THREE.Scene(); const greats = drawGreats([{ k: P.scatterClusters()[0], i: 0, g: 0 }]); scene.add(greats); const u = greats.material.userData.great.uDim; expect(u.value).toBe(1);
        const v = E.createCrystalEcho({ scene, now: () => D(12, 24), holidayDecor: 'off' }); let t = stay(v, 0, 5, 5, 28); t = stay(v, t, 5, 5, 8);
        expect(v.grow.st.dim).toBeLessThan(0.6); expect(u.value).toBeLessThan(0.6); expect(u.value).toBe(v.grow.st.dim);
        for (let i = 0; i < 90; i++) { t += 1 / 30; v.update(1 / 30, t, { x: 5 - i * 0.2, y: P.crystalY(5 - i * 0.2, 5), z: 5 }, null, null); } expect(u.value).toBeGreaterThan(0.8); // she walks off: the lights come back v.dispose(); expect(u.value).toBe(1);
      });

      it('the falling star is softer and longer, melts away when close, and the sprouts are crystal-shaped sprites from a CanvasTexture atlas that is freed with the walk', () => {
        clock(); expect(G.CG.starLen).toBeGreaterThanOrEqual(12); expect(G.CG.trail.high).toBeGreaterThanOrEqual(14);
        const { v } = mk({ holidayDecor: 'off' }); const g = v.grow; const gb = v.points.geometry.attributes.position.count - v.fest.n - g.n; const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 };
        let t = stay(v, 0, 5, 5, 20.5); t = stay(v, t, 5, 5, 3 + 6); // the star, mid-crossing
        g.at(G.CG.clusters.high * 3, t, o); expect(o.a).toBeGreaterThan(0); expect(o.a).toBeLessThanOrEqual(0.7); expect(o.s).toBeLessThan(2.3);
        g.cam.x = o.x; g.cam.y = o.y - 1; g.cam.z = o.z; g.at(G.CG.clusters.high * 3, t, o); expect(o.a).toBeLessThan(0.1); // right beside the camera: gone
        g.cam.x = 1e5; g.cam.y = 0; g.cam.z = 1e5;
        t = stay(v, 0, 0, 8, 1); t = stay(v, t, 0, 8, 6); g.at(0, t, o); expect(o.h).toBe(1); expect(v.points.geometry.attributes.aShape.array[gb]).toBe(1);
        const map = v.points.material.map; expect(map.isCanvasTexture).toBe(true); const spy = vi.spyOn(map, 'dispose'); v.dispose(); expect(spy).toHaveBeenCalled();
      });

      it('the bare rung builds nothing and the lite rung draws fewer slots', () => {
        clock(); const bare = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 6 } }); expect(bare.points).toBeNull(); bare.dispose();
        const lite = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 5, name: 'low' }, now: () => D(12, 24) }); const hi = mk().v;
        expect(lite.fest.n).toBeLessThan(hi.fest.n); expect(lite.points.geometry.attributes.position.count).toBeLessThan(hi.points.geometry.attributes.position.count); lite.dispose(); hi.dispose();
      });
    });
  }
});

// ---------- the friendly cave life (folded in from cavelife.test.js, the test diet step 11) ----------
const caveWalk = (o = {}) => { const scene = new THREE.Scene(); const life = createCaveLife({ scene, ...o }); return { scene, life }; };
const IDS = ['clfish', 'clbat', 'clfirefly', 'clmoth', 'clsalamander', 'clbeetle', 'clcrab'];
const sweep = (fn, secs = 240, step = 0.7) => { for (let t = 0; t < secs; t += step) fn(t); };
const inBounds = (p) => p.x > B.minX && p.x < B.maxX && p.z > B.minZ && p.z < B.maxZ && Number.isFinite(p.y);

describe('cave life: the poses', () => {
  it('the salts differ from every other creature\'s and the decor\'s', () => {
    const all = [...Object.values(L.SALTS), ...Object.values(C.SALTS), ...Object.values(Dc.SALTS)];
    expect(new Set(all).size).toBe(all.length);
  });
  it('are pure: the same time gives the same pose, and no pose takes her position', () => {
    for (let i = 0; i < 9; i++) { expect(L.fishPose(i % 9, 41.3, {})).toEqual(L.fishPose(i % 9, 41.3, {})); expect(L.hangPose(i, 7.7, {})).toEqual(L.hangPose(i, 7.7, {})); }
    for (let i = 0; i < 3; i++) expect(L.flyPose(i, 99, {})).toEqual(L.flyPose(i, 99, {}));
    expect(L.salamanderPose(55, {})).toEqual(L.salamanderPose(55, {}));
    expect(L.crabPose(55, {})).toEqual(L.crabPose(55, {}));
    for (const f of [L.fishPose, L.hangPose, L.flyPose, L.firePos, L.mothPose, L.beetlePose]) expect(f.length).toBeLessThanOrEqual(3);
    expect(L.salamanderPose.length).toBeLessThanOrEqual(2); expect(L.crabPose.length).toBeLessThanOrEqual(2);
  });
  it('the fish stay in the pool, clear of the stepping crystals, in a school of 6 to 10 that loops', () => {
    expect(L.LIFE_COUNT.high.fish).toBeGreaterThanOrEqual(6); expect(L.LIFE_COUNT.high.fish).toBeLessThanOrEqual(10);
    const seen = new Set();
    for (let i = 0; i < L.LIFE_COUNT.high.fish; i++) sweep((t) => {
      const p = L.fishPose(i, t, {});
      expect(Math.hypot(p.x - W.POOL.x, p.z - W.POOL.z)).toBeLessThan(W.POOL.r - 0.5);
      for (const s of W.STEPPING) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(s.r);
      seen.add(Math.round(p.x));
    }, 300);
    expect(seen.size).toBeGreaterThan(2);
  });
  it('three bat colonies hang from the dome inside the walls; two or three flyers loop high, about a minute round, over the floor', () => {
    expect(L.colonies()).toHaveLength(3);
    for (const c of L.colonies()) { expect(Math.hypot(c.x, c.z)).toBeGreaterThan(30); expect(c.y).toBeGreaterThan(9); }
    expect(L.LIFE_COUNT.high.hang).toBeGreaterThanOrEqual(6); expect(L.LIFE_COUNT.high.fly).toBeGreaterThanOrEqual(2); expect(L.LIFE_COUNT.high.fly).toBeLessThanOrEqual(3);
    for (let i = 0; i < 9; i++) sweep((t) => { const p = L.hangPose(i, t, {}); expect(p.twitch).toBeGreaterThanOrEqual(0); expect(p.twitch).toBeLessThanOrEqual(1); });
    for (let i = 0; i < 3; i++) {
      sweep((t) => { const p = L.flyPose(i, t, {}); expect(inBounds(p)).toBe(true); expect(p.y - P.crystalY(p.x, p.z)).toBeGreaterThan(4); }, 130, 0.5);
      const a = L.flyPose(i, 3, {}); const b = L.flyPose(i, 3 + L.FLY.period, {});
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01); // a full loop in a minute
    }
  });
  it('the fireflies drift round the first three mushroom clumps and glow between 0.1 and 1', () => {
    const cs = L.cloudCentres(); expect(cs).toHaveLength(3);
    for (let i = 0; i < 36; i++) sweep((t) => { const p = L.firePos(i, t, {}); const c = cs[i % 3]; expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeLessThan(2.1); expect(p.glow).toBeGreaterThanOrEqual(0.1); expect(p.glow).toBeLessThanOrEqual(1); }, 120, 1.3);
  });
  it('the moths circle the great crystals clear of them, the beetles stay by their gardens, the salamander and the crab stay on the pool\'s rim and shallows', () => {
    for (let i = 0; i < 4; i++) sweep((t) => { const p = L.mothPose(i, t, {}); const g = L.MOTH_AT[i]; expect(Math.hypot(p.x - g.x, p.z - g.z)).toBeGreaterThan(1.3); expect(inBounds(p)).toBe(true); }, 120, 0.4);
    for (let i = 0; i < 5; i++) sweep((t) => { const p = L.beetlePose(i, t, {}); const h = L.beetleHomes()[i]; expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeLessThan(0.9); }, 120, 0.4);
    let moved = 0; let still = 0; let last = null;
    sweep((t) => {
      const p = L.salamanderPose(t, {}); const r = Math.hypot(p.x - W.POOL.x, p.z - W.POOL.z);
      expect(r).toBeGreaterThan(W.POOL.r); expect(r).toBeLessThan(W.POOL.r + 1);
      expect(Math.hypot(p.x - W.SKY_STONE.x, p.z - W.SKY_STONE.z)).toBeGreaterThan(3);
      for (const c of crystalColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r + 0.4);
      if (last) { if (Math.hypot(p.x - last.x, p.z - last.z) > 1e-6) moved++; else still++; } last = { x: p.x, z: p.z };
    }, 400, 0.5);
    expect(moved).toBeGreaterThan(50); expect(still).toBeGreaterThan(50); // it strolls and it pauses
    sweep((t) => { const p = L.crabPose(t, {}); expect(Math.hypot(p.x - W.POOL.x, p.z - W.POOL.z)).toBeLessThan(W.POOL.r - 0.2); }, 120, 0.3);
  });
  it('the moving creatures never stand where a collider is', () => {
    const cols = crystalColliders();
    for (let i = 0; i < 5; i++) sweep((t) => { const p = L.beetlePose(i, t, {}); for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r); }, 120, 0.5);
    sweep((t) => { const p = L.crabPose(t, {}); for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r); }, 120, 0.5);
  });
});

describe('cave life: the drawing', () => {
  it('is three draws (the lit soup, the glow soup, the fireflies) and none a caster; LOW and LITE keep fewer', () => {
    const hi = caveWalk({}); expect(hi.scene.children).toHaveLength(3);
    for (const o of hi.scene.children) { expect(o.castShadow).toBeFalsy(); expect(o.userData.noMerge).toBe(true); }
    const lo = caveWalk({ tier: { name: 'low' } }); const lite = caveWalk({ tier: { shadows: false } });
    expect(lo.life.rung).toBe('low'); expect(lite.life.rung).toBe('lite');
    expect(lo.life.counts.triangles).toBeLessThan(hi.life.counts.triangles * 0.8);
    expect(lite.life.counts.triangles).toBeLessThan(lo.life.counts.triangles);
    expect(hi.life.counts.triangles).toBeLessThan(12000);
    for (const k of ['fish', 'hang', 'fly', 'fire', 'moth', 'beetle']) { expect(lo.life.counts[k]).toBeLessThan(hi.life.counts[k]); expect(lite.life.counts[k]).toBeLessThanOrEqual(lo.life.counts[k]); }
  });
  it('every vertex is finite and every triangle winds outward from its own blob (a unit sphere\'s normals point out)', () => {
    const { scene, life } = caveWalk({}); for (let i = 0; i < 10; i++) life.update(0.5, i);
    scene.traverse((o) => { if (o.geometry) for (const k of Object.keys(o.geometry.attributes)) for (const v of o.geometry.attributes[k].array) expect(Number.isFinite(v)).toBe(true); });
    const s = new Dp.Soup(1000); const m = Dp.frame(Dp.mat(), 1, 2, 3, 0.7, 0.2, 0.1, 1.5);
    Dp.blob(s, m, 1, 2, 1.5, 0xffffff, 0x000000, 8, 5);
    expect(s.k).toBeGreaterThan(0);
    for (let v = 0; v < s.k; v += 3) {
      const e = (i) => [s.p[(v + i) * 3], s.p[(v + i) * 3 + 1], s.p[(v + i) * 3 + 2]];
      const a = e(0); const b = e(1); const c = e(2);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const out = [(a[0] + b[0] + c[0]) / 3 - 1, (a[1] + b[1] + c[1]) / 3 - 2, (a[2] + b[2] + c[2]) / 3 - 3];
      expect(n[0] * out[0] + n[1] * out[1] + n[2] * out[2]).toBeGreaterThan(0);
    }
  });
  it('moves with time, and reduced motion freezes everything at time zero', () => {
    const snap = (scene) => { const out = []; scene.traverse((o) => { if (o.geometry) out.push(Array.from(o.geometry.attributes.position.array.slice(0, 600))); }); return JSON.stringify(out); };
    const a = caveWalk({}); const first = snap(a.scene); for (let i = 0; i < 40; i++) a.life.update(0.25, i * 0.25); expect(snap(a.scene)).not.toEqual(first);
    const r = caveWalk({ reducedMotion: true }); const f0 = snap(r.scene); for (let i = 0; i < 100; i++) r.life.update(0.25, i); expect(snap(r.scene)).toEqual(f0);
    expect(f0).toEqual(first);
  });
  it('disposes everything it added', () => { const { scene, life } = caveWalk({}); life.dispose(); expect(scene.children).toHaveLength(0); });
});

describe('cave life: photos and journal cards', () => {
  it('registers every one of the seven kinds as a photo and journal subject, each with a label and a range', () => {
    const { life } = caveWalk({});
    expect(new Set(life.spottable.map((a) => a.type))).toEqual(new Set(IDS));
    for (const a of life.spottable) { expect(a.pos).toBeInstanceOf(THREE.Vector3); expect(a.label).toMatch(/^a /); expect(a.range).toBeGreaterThanOrEqual(4); expect(JOURNAL_TYPES).toContain(a.type); }
    for (const t of ['low', 'lite']) expect(new Set(caveWalk({ tier: t === 'low' ? { name: 'low' } : { shadows: false } }).life.spottable.map((a) => a.type))).toEqual(new Set(IDS));
  });
  it('the cave\'s life carries the same list the walk reads', () => {
    const area = build(new THREE.Scene());
    const life = area.life({ scene: new THREE.Scene(), progression: createProgression(memoryStorage()), audio: null, tier: null, reducedMotion: false, log: { awardOnce: () => 0, count: () => 0, mark() {} }, sendEvent: () => {} });
    expect(new Set(life.spottable.map((a) => a.type))).toEqual(new Set(IDS));
    life.dispose();
  });
  it('seven pages appended after the Reef\'s last id, with names from start-up and hints from the lazy words, saved by the progression', () => {
    expect(CAVE_LIFE_PAGES.map((p) => p[0])).toEqual(IDS);
    const at = JOURNAL_TYPES.indexOf('rfsaucer') + 1;
    expect(JOURNAL_TYPES.slice(at, at + 7)).toEqual(IDS);
    expect(new Set(JOURNAL_TYPES).size).toBe(JOURNAL_TYPES.length);
    for (const [id, , , name] of CAVE_LIFE_PAGES) {
      const card = CRITTER_INFO.find((c) => c.id === id);
      expect(card.crystal).toBe(true); expect(card.name).toBe(name); expect(name.length).toBeLessThanOrEqual(14); expect(card.hint).toBe(HINTS[id]); expect(CRYSTAL_HINTS[id]).toBe(HINTS[id]);
      expect(CRYSTAL_PAGE_WORDS[id].name()).toBe(name);
      withOffWords(() => expect(bannedIn(`${card.name} ${card.hint}`)).toBeNull());
    }
    const p = createProgression(memoryStorage());
    p.recordSighting('clbat'); p.recordSighting('clfish'); p.recordSighting('clfish');
    expect(p.state.journal).toMatchObject({ clbat: 1, clfish: 2 });
    p.recordSighting('clnope'); expect(p.state.journal.clnope).toBeUndefined();
  });
  it('the journal draws the cards only with the cave on', () => {
    expect(renderJournalHtml({ clbat: 2 }, 0, 9)).not.toMatch(/Cave Bat/);
  });
  it('no gold mouse, no award and no save key is added for them', () => {
    const src = ['cavelife', 'cavelifeparts', 'cavelifelive', 'cavelifewords'].map((f) => readSource(`src/world/${f}.js`)).join('\n');
    expect(src).not.toMatch(/goldmice|recordGolden|AWARDS|localStorage|saveKey/);
  });
});

describe('cave life: the words, in both sets', () => {
  const ids = Object.keys(LINES);
  const banned = /\b(dark|lost forever|trapped|stuck|collapse\w*|cave-in|scary|scared|hurt\w*|danger\w*|dead|die|dies)\b/i;
  it('seven labels in the phrase table, short and kind, the plain base in the everyday set with no series word', () => {
    expect(ids).toHaveLength(7);
    for (const id of ids) {
      expect(hasPhrase(id), id).toBe(true);
      const s = phrase(id); expect(s).toMatch(/^a /); expect(s.length).toBeLessThanOrEqual(64); expect(s).not.toMatch(banned);
      withOffWords(() => { expect(bannedIn(phrase(id)), id).toBeNull(); expect(phrase(id)).not.toMatch(banned); expect(phrase(id).length).toBeLessThan(28); });
    }
    for (const h of Object.values(HINTS)) { expect(h).not.toMatch(banned); expect(h.length).toBeLessThanOrEqual(80); }
    expect(Object.keys(HINTS)).toEqual(IDS);
  });
  it('every phrase(...) call in the life\'s files is a literal id in the table, and the seven labels are all used', () => {
    for (const f of ['cavelifelive', 'cavelifeparts', 'cavelife']) for (const m of readSource(`src/world/${f}.js`).replace(/\/\/.*$/gm, '').matchAll(/\bphrase\(([^)]*)\)/g)) { expect(m[1]).toMatch(/^'[a-z0-9.]+'$/); expect(ids).toContain(m[1].slice(1, -1)); }
    const used = [...readSource('src/world/cavelifelive.js').matchAll(/phrase\('([a-z.]+)'\)/g)].map((m) => m[1]);
    expect([...new Set(used)].sort()).toEqual([...ids].sort());
  });
});

describe('cave life: the source rules', () => {
  it('draw no random number, read no clock; the plans import no THREE', () => {
    for (const f of ['cavelife', 'cavelifeparts', 'cavelifelive', 'cavelifewords']) expect(readSource(`src/world/${f}.js`).replace(/\/\/.*$/gm, ''), f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
    expect(readSource('src/world/cavelife.js')).not.toMatch(/from 'three'/);
  });
  it('adds no real light (the cave keeps one PointLight)', () => {
    for (const f of ['cavelifeparts', 'cavelifelive', 'crystaldecorparts']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/PointLight|SpotLight|DirectionalLight|AmbientLight/);
  });
});

// ---------- folded in (test diet step 16): the deep hall off, the tales, the moods, the creatures, the gate ----------
{
// The Echo Deep hall shell with the flag off (node tests; in a browser ?deep=0): the stage answers empty lists and no life, nothing is cleared.
const { ST } = await import('../src/world/crystalstages.js');
await import('../src/world/crystalstagedeep.js');
describe('the Echo Deep hall, flag off', () => {
  it('no colliders, no perches, no life, no clears', () => {
    expect(ST.deep.colliders()).toEqual([]);
    expect(ST.deep.perches()).toEqual([]);
    expect(ST.deep.life({ scene: new THREE.Scene() })).toBeNull();
    expect(P.CRYSTAL_CLEARS.some((c) => c.minX === -34)).toBe(false);
    const area = build(new THREE.Scene());
    expect(area.colliders.length).toBe(P.crystalColliders().length + (ST.wingc?.colliders?.().length ?? 0) + (ST.grotto?.colliders().length ?? 0));
  });
});
}
{
const T = m_crystaltalesplan;
const D = m_crystaldecor;
const A = await import('../src/world/crystalalive.js');
const RECTS = [[-36.6, -32.2, -16.6, 24.6], [19, 31, 6, 18], [-30, -17, 17.5, 29.5], [-34, -22, -33, -20.5], [-10, -3, 3.5, 10.5], [26, 36, -6, 22]]; // the wings' footprints
const inRect = (x, z, r) => RECTS.some((f) => x + r > f[0] && x - r < f[1] && z + r > f[2] && z - r < f[3]);

describe('crystal tales (beauty pass 4)', () => {
  it('the props stand clear of every small decor site, every collider and every wing footprint', () => {
    const small = [...D.smallSites('high'), ...D.beautySites('high')];
    for (const s of [T.CAMP, T.WHEEL, T.BENCH, T.BED]) {
      for (const k of D.decorAvoid()) expect(Math.hypot(s.x - k[0], s.z - k[1]), `${s.x},${s.z} vs avoid ${k}`).toBeGreaterThanOrEqual(k[2] + s.r - 0.3);
      for (const k of small) expect(Math.hypot(s.x - k.x, s.z - k.z)).toBeGreaterThanOrEqual((k.rad || 1) + s.r - 0.3);
      expect(inRect(s.x, s.z, s.r)).toBe(false);
    }
    for (const w of T.WAYMARKS) expect(inRect(w.x, w.z, 0.5)).toBe(false);
  });
  it('the mural slab is outside the walkable edge', () => { expect(T.MURAL.z - 0.25).toBeLessThan(P.CRYSTAL_BOUNDS.minZ); });
  it('the trail has prints and each is clear', () => { expect(T.trailPrints().length).toBeGreaterThan(8); });
  it('the bloom and the star are pure functions of the clock and rare', () => {
    expect(A.bloomAt(10).env).toBe(0);
    expect(A.bloomAt(A.EVENTS.bloomFirst + 2).env).toBeGreaterThan(0.9);
    expect(A.bloomAt(A.EVENTS.bloomFirst + 40).env).toBe(0);
    expect(A.bloomAt(A.EVENTS.bloomFirst + 5.5).rainbow).toBeGreaterThan(0.9);
    expect(A.bloomAt(A.EVENTS.bloomFirst + 3).cyc).toBe(A.bloomAt(A.EVENTS.bloomFirst + 4).cyc);
    expect(A.starAt(A.EVENTS.starFirst + 1).s).toBeCloseTo(1);
    expect(A.EVENTS.bloomEvery).toBeGreaterThanOrEqual(180);
  });
});
}
{
const M = m_crystalmood;
const fakeAudio = () => { const log = []; const node = () => ({ gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, frequency: { value: 0, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} }); const ac = { currentTime: 0, destination: {}, createGain: () => { log.push('g'); return node(); }, createOscillator: () => { log.push('o'); return node(); } }; return { log, getContext: () => ac, isMuted: () => false }; };
const tick = (mood, secs, cat, t0 = 0) => { for (let i = 0; i < secs * 30; i++) mood.update(1 / 30, t0 + i / 30, cat); };

describe('moods (beauty pass 6)', () => {
  it('weights always sum to 1, start calm, visit every mood in six minutes and blend over 15 s', () => {
    const seen = new Set();
    for (let t = 0; t < 720; t += 1) { const w = M.moodAt(t); expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6); w.forEach((v, i) => { if (v > 0.99) seen.add(i); }); }
    expect(M.moodAt(0)).toEqual([1, 0, 0, 0]); expect(seen.size).toBe(4);
    expect(M.moodAt(45)[0]).toBe(1); expect(M.moodAt(82)[0]).toBeGreaterThan(0); expect(M.moodAt(82)[0]).toBeLessThan(1); expect(M.moodAt(91)[1]).toBeGreaterThan(0.99);
    expect(M.moodAt(360)).toEqual(M.moodAt(0));
  });
  it('the draft comes and goes within 0..1', () => {
    let lo = 1; let hi = 0; for (let t = 0; t < 600; t += 0.5) { const w = M.windAt(t); lo = Math.min(lo, w.s); hi = Math.max(hi, w.s); expect(Number.isFinite(w.ang)).toBe(true); }
    expect(lo).toBeLessThan(0.05); expect(hi).toBeGreaterThan(0.9);
  });
  it('reduced motion is calm only: no points, no mood, no node; low draws fewer points', () => {
    const scene = new THREE.Scene(); const a = fakeAudio();
    const r = M.createCrystalMood({ scene, audio: a, reducedMotion: true }); tick(r, 3, { x: 0, y: 0, z: 0 }, 135);
    expect(r.state.mood).toEqual([1, 0, 0, 0]); expect(r.points.visible).toBe(false); expect(a.log.length).toBe(0); r.dispose();
    const hi = M.createCrystalMood({ scene: new THREE.Scene(), tier: { name: 'high', shadows: true } }); const lo = M.createCrystalMood({ scene: new THREE.Scene(), tier: { name: 'low', shadows: false } });
    expect(lo.points.geometry.attributes.position.count).toBeLessThan(hi.points.geometry.attributes.position.count);
  });
  it('a muted walk makes no node', () => {
    const a = fakeAudio(); a.isMuted = () => true; const m = M.createCrystalMood({ scene: new THREE.Scene(), audio: a }); tick(m, 5, { x: 0, y: 0, z: 0 }, 135); expect(a.log.length).toBe(0);
  });
  it('lingering 6 s by a hero crystal lights it and sings once; walking breaks it', () => {
    const h = M.heroSites()[0]; const a = fakeAudio(); const m = M.createCrystalMood({ scene: new THREE.Scene(), audio: a });
    const cat = { x: h.x - 1.5, y: 0, z: h.z }; m.update(1 / 30, 0, cat); tick(m, 4, cat, 0.1); expect(m.songs).toBe(0); expect(m.state.ling).toBe(0);
    tick(m, 4, cat, 4.2); expect(m.songs).toBe(1); expect(m.state.ling).toBeGreaterThan(0.9);
    tick(m, 6, cat, 8.3); expect(m.songs).toBe(1);
    m.update(1 / 30, 15, { x: cat.x + 1, y: 0, z: cat.z }); expect(m.state.ling).toBeLessThanOrEqual(1);
    const far = { x: 40, y: 0, z: 40 }; const m2 = M.createCrystalMood({ scene: new THREE.Scene(), audio: a }); m2.update(1 / 30, 0, far); tick(m2, 10, far, 0.1); expect(m2.songs).toBe(0);
  });
  it('the dream dims the lights and darkens the fog; leaving restores', () => {
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x442244, 5, 38); const l = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(l);
    const m = M.createCrystalMood({ scene }); tick(m, 2, { x: 0, y: 0, z: 0 }, 315); expect(l.intensity).toBeLessThan(0.6); expect(scene.fog.far).toBeLessThan(30);
    m.dispose(); expect(l.intensity).toBe(1); expect(scene.fog.far).toBe(38);
  });
  it('the arch door of light thins out as she comes through and is restored on dispose (pass 7)', () => {
    const scene = new THREE.Scene(); const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); door.name = 'crystal:glow'; scene.add(door);
    const m = M.createCrystalMood({ scene }); m.update(0.03, 1, { x: 0, y: 0, z: 40 }); expect(door.material.opacity).toBe(1);
    m.update(0.03, 1.1, { x: 0, y: 0, z: 24.5 }); expect(door.material.opacity).toBeLessThan(0.4); expect(door.material.opacity).toBeGreaterThan(0.2);
    m.dispose(); expect(door.material.opacity).toBe(1); expect(door.material.transparent).toBe(false);
  });
});
}
{
const A = await import('../src/world/crystalalive.js');
const T = m_crystaltalesplan;
const D = m_crystaldecor;
const S = await import('../src/world/crystalsound.js');
const W = await import('../src/world/crystalwingplan.js');
const make = (opts = {}) => { const scene = new THREE.Scene(); const alive = A.createCrystalAlive({ scene, decor: null, tier: { name: 'high', shadows: true }, ...opts }); return { scene, alive, beings: scene.children.find((c) => c.name === 'crystal:beings') }; };
const cam = (x, z, tx, tz) => { const c = new THREE.PerspectiveCamera(); c.position.set(x, 2.6, z); c.lookAt(tx, 1, tz); c.updateMatrixWorld(); return c; };
const pt = (b, i) => ({ x: b.geometry.attributes.position.getX(i), y: b.geometry.attributes.position.getY(i), z: b.geometry.attributes.position.getZ(i), a: b.geometry.attributes.color.getW(i) });

describe('creatures (beauty pass 5)', () => {
  it('a moth circles its crystal, then settles on it and takes off again', () => {
    const site = A.mothSites()[0]; const seen = new Set();
    for (let t = 0; t < 60; t += 0.5) { const m = A.mothAt(0, t, site); seen.add(m.rest > 0.99 ? 'rest' : m.rest < 0.01 ? 'fly' : 'mid'); expect(Math.hypot(m.x - site.x, m.z - site.z)).toBeLessThan(site.s * 0.7 + 1.2); }
    expect(seen.has('rest') && seen.has('fly')).toBe(true);
  });
  it('the fish stay in the water and scatter from her paws', () => {
    for (let i = 0; i < 10; i++) { const f = A.fishAt(i, 40 + i, null, W.POOL); expect(Math.hypot(f.x - W.POOL.x, f.z - W.POOL.z)).toBeLessThanOrEqual(W.POOL.r * 0.88 + 1e-6); }
    const calm = A.fishAt(3, 50, null, W.POOL); const nearCat = { x: calm.x - 0.5, z: calm.z };
    const moved = A.fishAt(3, 50, nearCat, W.POOL);
    expect(moved.fright).toBeGreaterThan(0.5);
    expect(Math.hypot(moved.x - nearCat.x, moved.z - nearCat.z)).toBeGreaterThan(Math.hypot(calm.x - nearCat.x, calm.z - nearCat.z));
  });
  it('the sleeping stone cat\'s eyes glow only as she comes near', () => {
    expect(A.eyeGlow(T.STATUE.x + 1.5, T.STATUE.z)).toBeGreaterThan(0.95);
    expect(A.eyeGlow(T.STATUE.x + 30, T.STATUE.z)).toBe(0);
    expect(T.eyeSpots()).toHaveLength(2);
  });
  it('the stone cat stands clear of every decor site and collider', () => {
    for (const k of D.decorAvoid()) expect(Math.hypot(T.STATUE.x - k[0], T.STATUE.z - k[1])).toBeGreaterThanOrEqual(k[2] + T.STATUE.r - 0.3);
    for (const k of [...D.smallSites('high'), ...D.beautySites('high')]) expect(Math.hypot(T.STATUE.x - k.x, T.STATUE.z - k.z)).toBeGreaterThanOrEqual((k.rad || 1) + T.STATUE.r - 0.3);
  });
  it('a sprite peeks out when she is near and the view is turned away, and hides when she looks at it', () => {
    const k = A.spriteSites()[0]; const cat = { x: k.x + 5, y: 0, z: k.z };
    const away = make(); const look = make();
    for (let i = 0; i < 150; i++) { away.alive.update(1 / 30, 300 + i / 30, cat, cam(cat.x + 3, cat.z, cat.x + 10, cat.z)); look.alive.update(1 / 30, 300 + i / 30, cat, cam(cat.x + 3, cat.z, k.x, k.z)); }
    const idx = (b) => b.geometry.attributes.color.count; expect(idx(away.beings)).toBeGreaterThan(0);
    const first = 8 * 2 + 10 * 3 + 8; // worms, moths, fish come first; the sprites follow
    const alphaOf = (b) => pt(b, first).a + pt(b, first + 1).a;
    expect(alphaOf(away.beings)).toBeGreaterThan(0.5);
    expect(alphaOf(look.beings)).toBeLessThan(0.05);
  });
  it('reduced motion draws no creatures; lite draws fewer', () => {
    const r = make({ reducedMotion: true }); r.alive.update(1 / 30, 300, { x: 0, y: 0, z: 20 }, null); expect(r.beings.visible).toBe(false);
    expect(make({ tier: { name: 'low', rung: 5, shadows: false } }).alive.counts.moths).toBeLessThan(make().alive.counts.moths);
  });
  it('entering a chamber lights it up for a moment, and it fades', () => {
    const U = { cat: { value: new THREE.Vector4() }, catL: { value: new THREE.Vector4() }, rip: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, bloom: { value: new THREE.Vector4(-99, 0, 0, 0) } };
    const r = make({ decor: { uniforms: U } });
    r.alive.update(1 / 30, 10, { x: 0, y: 0, z: 28 }, null); r.alive.update(1 / 30, 10.1, { x: -14, y: 0, z: 4 }, null);
    expect(U.bloom.value.w).toBeGreaterThan(0.8);
    for (let i = 0; i < 150; i++) r.alive.update(1 / 30, 11 + i / 30, { x: -14, y: 0, z: 4 }, null);
    expect(U.bloom.value.w).toBe(0);
  });
});

describe('the soundscape tells the path (beauty pass 5)', () => {
  it('the chamber pitches climb along the way in', () => {
    const order = ['entry', 'rose', 'pool', 'gold', 'heart'].map((z) => S.ZONE_PITCH[z]);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
    expect(S.HUE_PITCH.rose).toBeLessThan(S.HUE_PITCH.blue); expect(S.HUE_PITCH.blue).toBeLessThan(S.HUE_PITCH.gold); expect(S.HUE_PITCH.gold).toBeLessThan(S.HUE_PITCH.heart);
  });
  it('stepping into a chamber sings once and leaving it leaves a quiet tail; muted does neither', () => {
    const mk = (muted) => { const made = { osc: 0 }; const node = () => ({ connect() {}, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} } }); const ac = { currentTime: 0, destination: {}, createGain: node, createOscillator: () => { made.osc++; return { frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, type: '', connect() {}, start() {}, stop() {} }; } }; return { made, audio: { getContext: () => ac, isMuted: () => muted } }; };
    const a = mk(false); const s = S.createCrystalSound({ audio: a.audio });
    s.update(0.1, { x: 0, z: 26 });
    for (let i = 0; i < 80; i++) s.update(0.1, { x: 0, z: 26 });
    s.update(0.1, { x: -16, z: 4 });
    expect(s.arrivals).toBe(1); expect(s.farewells).toBe(1);
    const m = mk(true); const q = S.createCrystalSound({ audio: m.audio });
    q.update(0.1, { x: 0, z: 26 }); q.update(0.1, { x: -16, z: 4 });
    expect(q.arrivals + q.farewells).toBe(0);
  });
});
}
{
const { CATALOG } = await import('../src/progression.js');
const { setTele } = await import('../src/teleflag.js');
const { arrivalFor, GATE_REACH } = await import('../src/gateways.js');
const { isWalkableAt } = await import('../src/player.js');
const { floodFrom } = await import('./helpers/flood.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { LOOK_BUDGET, buildTeleGate, addTeleGates, teleSolids } = await import('../src/world/telegate.js');
const docks = await import('../src/world/docks.js');
const { teleKit } = await import('./helpers/tele.js');
const T = await teleKit();
// The Crystal Cave's way in (C6): a grotto in the rock at the Old Docks' far edge, awake after 2 Docks walks, free, both editions, no suit;
// the cave's own arch is the way home. The Reef's cleft look drawn with no ladder and no buoy.
afterEach(() => setTele(null));
const DC = T.TELE_ENDS.docks[0];
const CD = T.TELE_ENDS.crystal[0];

describe('the gate table', () => {
  it('is one pair: the Docks grotto (no suit, awake after 2 Docks walks, both editions) and the cave\'s own return arch', () => {
    expect(DC).toMatchObject({ id: 'docks-crystal', to: 'crystal', twin: 'crystal-docks', look: 'grotto', suit: null, placement: 'inside', edition: 'all', needWalks: 2, own: false, kind: 'tele' });
    expect(CD).toMatchObject({ id: 'crystal-docks', to: 'docks', twin: 'docks-crystal', look: 'grotto', suit: null, edition: 'all', needWalks: 0, own: true, x: 0, z: 24.5, faces: 'north' });
    expect(T.CRYSTAL_NEED_WALKS).toBe(CATALOG.areas.crystal.requires.walks);
    expect(DC.needWalks).toBe(CATALOG.areas.crystal.requires.walks);
  });
  it('she lands 3.6 m out from the twin, facing it, both ways', () => {
    const there = arrivalFor('docks-crystal', T.TELE_ENDS);
    const back = arrivalFor('crystal-docks', T.TELE_ENDS);
    expect(there).toMatchObject({ areaId: 'crystal', x: 0, z: 28.1, yaw: 0 });
    expect(back.areaId).toBe('docks');
    expect(Math.hypot(back.x - DC.x, back.z - DC.z)).toBeCloseTo(3.6, 9);
  });
  it('the cave\'s arch is its own (draws nothing here); the grotto is drawn at the Docks with three solids', () => {
    setTele(true);
    expect(T.liveTeleEnds('crystal', CATALOG)).toEqual([CD]);
    expect(addTeleGates(new THREE.Scene(), T.liveTeleEnds('crystal', CATALOG).filter((e) => !e.own)).colliders).toEqual([]);
    expect(T.liveTeleEnds('docks', CATALOG)).toContainEqual(DC);
    expect(addTeleGates(new THREE.Scene(), [DC]).colliders).toHaveLength(3);
    expect(teleSolids(DC)).toHaveLength(3);
  });
});

describe('where the grotto stands', () => {
  const area = docks.build(new THREE.Scene());
  it('is clear of every collider and golden mouse, inside the bounds, and her landing spot is open and reached on foot', () => {
    for (const c of area.colliders) expect(Math.hypot(c.x - DC.x, c.z - DC.z) - (c.r ?? 0), `collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(2.2);
    const things = [...(area.pois ?? []), ...(area.collectibles ?? []), ...(area.scenics ?? []), ...(area.perches ?? []), ...(GOLD_MICE.docks ?? [])];
    expect(things.length).toBeGreaterThan(3);
    for (const t of things) expect(Math.hypot(t.x - DC.x, t.z - DC.z), `thing at (${t.x}, ${t.z})`).toBeGreaterThanOrEqual(4);
    const reachable = floodFrom(area, docks.SPAWN, (x, z) => isWalkableAt(area, x, z));
    expect(isWalkableAt(area, DC.arrive.x, DC.arrive.z)).toBe(true);
    expect(reachable.reaches(DC.arrive.x, DC.arrive.z)).toBe(true);
    expect(reachable.reaches(DC.x, DC.z + 1.5)).toBe(true);
    expect(Math.hypot(DC.arrive.x - DC.x, DC.arrive.z - DC.z)).toBeGreaterThan(GATE_REACH + 1);
  });
  it('the look fits the gate allowance: 3 meshes, 1 transparent draw, no ladder (fewer triangles than the cleft)', () => {
    const count = (end) => { const g = buildTeleGate(end, { calm: true }); let n = 0; const m = []; g.traverse((o) => { if (o.isMesh) { m.push(o); n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { g, n, m }; };
    const a = count(DC);
    expect(a.m).toHaveLength(3);
    expect(a.n).toBeLessThanOrEqual(LOOK_BUDGET.triangles);
    expect(a.m.filter((x) => x.material.transparent)).toHaveLength(LOOK_BUDGET.transparent);
    expect(a.g.userData.look).toBe('grotto');
  });
});

describe('the Seaside gate (live bug fixed in C6)', () => {
  it('the cleft look draws rocks with the ladder and buoy, not the stone ring; the grotto has neither', () => {
    const SR = T.TELE_ENDS.seaside[0];
    const verts = (end) => buildTeleGate(end, { calm: true }).getObjectByName('teleBody').geometry.attributes.position.count;
    expect(verts(SR)).not.toBe(verts({ ...SR, look: 'stonering' }));
    expect(verts({ ...SR, look: 'grotto' })).not.toBe(verts(SR));
  });
});
}

// ---------- CRY-1: the shard glints twinkle ----------
{
const { GLINT, glintPhase, glintPulse, GLINT_GLSL } = await import('../src/world/crystalglint.js');
const { createCrystalDecor } = await import('../src/world/crystaldecorparts.js');
const { setCuesForced } = await import('../src/cues.js');
const { readSource } = await import('./helpers/readsrc.js');
const decor = (o = {}) => createCrystalDecor({ scene: new THREE.Scene(), ...o });
const lightOf = (d) => d.meshes.find((m) => m.name === 'crystal:decorLight');
// vertices carrying a twinkle amplitude (aMove.z > 0 on a kind-0 vertex)
const twinkling = (d) => { const mv = lightOf(d).geometry.attributes.aMove; const out = []; for (let i = 0; i < mv.count; i++) if (mv.getX(i) === 0 && mv.getZ(i) > 0) out.push(i); return out; };

describe('CRY-1: the glints twinkle', () => {
  afterEach(() => setCuesForced(null));
  it('the pulse is a pure function with a stated range: 55 percent to built + 25 percent, and exactly 1 at amplitude 0', () => {
    let lo = Infinity; let hi = -Infinity;
    for (let n = 0; n < 40; n++) for (let t = 0; t < 120; t += 0.05) { const v = glintPulse(glintPhase(n), t); lo = Math.min(lo, v); hi = Math.max(hi, v); expect(glintPulse(glintPhase(n), t, 0)).toBe(1); }
    expect(lo).toBeGreaterThanOrEqual(0.55); expect(hi).toBeLessThanOrEqual(1.25);
    expect(lo).toBeLessThan(0.7); expect(hi).toBeGreaterThan(1.1); // and it does move
    expect(glintPulse(0.3, 7.1)).toBe(glintPulse(0.3, 7.1));
  });
  it('neighbours are never in step and never all at the peak together', () => {
    const ph = Array.from({ length: 30 }, (_, n) => glintPhase(n));
    expect(new Set(ph.map((p) => p.toFixed(6))).size).toBe(30);
    for (let n = 1; n < 30; n++) expect(Math.abs(ph[n] - ph[n - 1])).toBeGreaterThan(0.05);
    for (let t = 0; t < 60; t += 0.5) { const v = ph.map((p) => glintPulse(p, t)); expect(Math.max(...v) - Math.min(...v), `t=${t}`).toBeGreaterThan(0.1); }
  });
  it('the module reads no clock and draws no random number, and the shader copy uses the same constants', () => {
    const src = readSource('src/world/crystalglint.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/);
    expect(GLINT_GLSL).toContain(String(GLINT.swell)); expect(GLINT_GLSL).toContain(String(GLINT.flash)); expect(GLINT_GLSL).toContain(String(GLINT.base));
  });
  it('the phase rides in the existing aMove slots of the glint vertices only; geometry, meshes and the one material are unchanged', () => {
    const d = decor(); const v = twinkling(d);
    expect(v.length).toBeGreaterThan(0);
    const mv = lightOf(d).geometry.attributes.aMove; expect(mv.itemSize).toBe(4);
    expect(v.length % 6).toBe(0); // whole glints: two crossed diamonds each
    expect(v.length).toBeLessThan(lightOf(d).geometry.attributes.position.count / 4);
    expect(new Set(v.map((i) => mv.getY(i).toFixed(6))).size).toBeGreaterThan(5); // many different phases
    expect(d.meshes).toHaveLength(3); expect(d.counts.meshes).toBe(3);
    const n = (x) => x.meshes.reduce((s, m) => s + m.geometry.attributes.position.count, 0);
    expect(n(decor({ reducedMotion: true }))).toBe(n(d)); // same vertex and triangle count with the twinkle off
    expect(d.triangles).toBeLessThanOrEqual(CEILING.build.triangles);
    const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>' };
    lightOf(d).material.onBeforeCompile(sh); expect(sh.vertexShader).toContain('glintPulse(aMove.y, aMove.z)');
  });
  it('reduced motion and the low tier build the glints at amplitude 0 (the built brightness exactly)', () => {
    for (const o of [{ reducedMotion: true }, { tier: { name: 'low' } }]) expect(twinkling(decor(o))).toHaveLength(0);
    expect(twinkling(decor({ tier: { name: 'high' } })).length).toBeGreaterThan(0);
  });
  it('?cues=1 keeps the round fleck (eight corners, no four-point star) and the twinkle is brightness only', () => {
    const count = (d) => twinkling(d).length;
    const star = count(decor()); setCuesForced(true); const fleck = count(decor());
    expect(fleck).toBeGreaterThan(star); // the fleck has eight triangles a diamond to the star's four
    expect(fleck).toBeGreaterThan(0); // and still twinkles, gently
    expect(readSource('src/world/crystalglint.js')).not.toMatch(/cuesOn|\.scale|setScalar/); // brightness only: nothing here may change a glint's shape
  });
});
}

// ---------- festival colours are picked once per build, never per particle per frame ----------
{
const { setCuesForced } = await import('../src/cues.js');
const { createFestLayer } = await import('../src/world/crystalfest.js');
const frame = (l, t) => { const out = { x: 0, y: 0, z: 0, a: 0, rgb: [1, 1, 1], s: 1, h: 0 }; l.step(1 / 60, t, { x: 0, y: 0, z: 0 }, null); const rgbs = []; for (let j = 0; j < l.n; j++) rgbs.push([...l.at(j, t, out).rgb]); return rgbs; };
const build = () => createFestLayer({ now: new Date(2026, 11, 20, 18) });

describe('the festival sparkles pick their colours once', () => {
  afterEach(() => { setCuesForced(null); vi.unstubAllGlobals(); });
  it('100 frames of the festival never read the page address', () => {
    setCuesForced(null);
    const l = build(); let built = 0; const Real = URLSearchParams;
    vi.stubGlobal('URLSearchParams', class extends Real { constructor(q) { super(q); built++; } });
    for (let f = 0; f < 100; f++) frame(l, f / 60);
    expect(built).toBe(0); l.dispose();
  });
  it.each([[false, [[1, 0.95, 0.7], [1, 0.86, 0.4]]], [true, [[1, 1, 1], [1, 0.8, 0.92]]]])('the star and its halo keep their colours with the switch %s', (on, want) => {
    setCuesForced(on); const l = build(); const rgbs = frame(l, 1);
    expect(rgbs.slice(l.o.s, l.o.k)).toEqual(want); l.dispose();
  });
});
}
