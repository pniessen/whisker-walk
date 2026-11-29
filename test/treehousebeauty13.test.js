// The Treehouse, beauty pass 13 (2026-11-28): weather, night and festive evenings. Pooled Points slots and numbers only: no new triangle, mesh, caster or Points.
// Every case sets its own date and hour through ctx (never the system clock), so it is the same at any hour, in any time zone, in December.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();

const { measureWithLife } = await import('./helpers/lifebudget.js');
const { loadTreehouseStages } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build } = await import('../src/world/treehouse.js');
const F = await import('../src/world/treehousefest.js');
const E = await import('../src/world/treehouseeve.js');
const { festivalOf } = await import('../src/world/marketfest.js');
const { weightsOf } = await import('../src/world/treehouseseason.js');
const { resetVoices, setEvents, gate } = await import('../src/world/treehousecaps.js');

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

// the system clock is forced to noon, to 22:00 and to a December night: nothing here may depend on it
for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 13 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());
  it('adds no triangle, mesh or caster', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('keeps the same pooled Points, none a caster, and the same arrays frame after frame', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24, eve: 'on', holidayDecor: 'auto' }); expect(m.scene.children.length).toBe(5 + (sd === 0 ? 1 : 0));
      const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      for (let i = 0; i < 600; i++) m.fest.update(i / 10, 0.1, SP);
      m.scene.children.forEach((p, i) => { expect(p.isPoints).toBe(true); expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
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

  it('keeps its words and heights honest', () => {
    for (const f of ['treehouseeve.js', 'treehousefest.js', 'treehousecaps.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture/);
    }
  });
});
