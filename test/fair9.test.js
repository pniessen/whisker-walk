// The Fairground's beauty pass 9 (src/fairfest.js): festive evenings through the holiday mechanism, the season's goods, pass 8's cues made visible, one calm display.
// Every clock here is passed in or forced: the file also runs under TZ=UTC and with the system clock at noon, at 22:00 and on 24 December (the last describe).
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createEmitter } from '../src/events.js';
import { createFairVoice } from '../src/fairvoice.js';
import { setHolidayOverride } from '../src/holidays.js';
import { decorSet } from '../src/world/holidaydecor.js';
import { setFairSeason, seasonOf } from '../src/world/fairkit.js';
import { STALLS } from '../src/world/fair.js';
import { MGR } from '../src/world/fairrides.js';
import { createFairAlive, ALIVE } from '../src/fairalive.js';
import { FEST, festOf, festPalette, showAt, recolorBulbs, createFairFest } from '../src/fairfest.js';

stubCanvasDocument();
// The real date must not matter: from 1 December the holiday decor adds points. Only Date is faked, so timers still run.
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 7, 10, 20)); });
afterEach(() => { setHolidayOverride(null); setFairSeason(); vi.useRealTimers(); });

const D = (y, m, d, h = 20) => new Date(y, m - 1, d, h, 0, 0);
const calli = new THREE.Vector3(0, 2, 0);
const mk = (o = {}) => { const scene = new THREE.Scene(); const events = []; const f = createFairFest({ scene, calli, bulbs: ALIVE.bulbs, onEvent: (e) => events.push({ ...e }), date: () => D(2026, 7, 10), ...o }); return { scene, events, f, pts: scene.getObjectByName('fair:fest') }; };
const live = (pts) => { const a = pts.geometry.attributes.position.array; let n = 0; for (let i = 0; i < a.length; i += 3) if (a[i + 1] > -900) n++; return n; };
const hourWith = (want) => { for (let n = 100; n < 400; n++) if (!!showAt(n * 3600 + 2, 0) === want) return n; return -1; };

describe('the date goes through the existing holiday mechanism', () => {
  it('festOf answers exactly what the decor answers (decorSet), for every pick over a year of dates', () => {
    for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
      for (let day = 0; day < 400; day += 3) {
        const d = new Date(2026, 0, 1 + day, 20);
        expect(festOf(pick, d)).toEqual(decorSet(pick, d));
      }
    }
  });
  it('the address-bar override reaches it (?holiday=)', () => {
    setHolidayOverride({ holiday: 'hanukkah', night: 3 });
    expect(festOf('auto', D(2026, 7, 10))).toEqual({ christmas: false, hanukkah: true, night: 3 });
    setHolidayOverride({ holiday: 'off' });
    expect(festOf('auto', D(2026, 12, 24))).toBeNull();
  });
  it('palettes: Christmas red/green/gold/white, Hanukkah blue/white, both alternate, none outside', () => {
    expect(festPalette(festOf('auto', D(2026, 12, 24)))).toEqual(FEST.palettes.christmas);
    expect(festPalette(festOf('hanukkah', D(2026, 12, 6)))).toEqual(FEST.palettes.hanukkah);
    expect(festPalette(festOf('auto', D(2026, 12, 6))).length).toBe(8);
    expect(festPalette(festOf('auto', D(2026, 7, 10)))).toBeNull();
    expect(festPalette(festOf('off', D(2026, 12, 24)))).toBeNull();
  });
  it('recolours the bulbs only (a window keeps its colour), one palette colour each', () => {
    const mat = new THREE.MeshBasicMaterial();
    const g = new THREE.BufferGeometry(); const n = 24 * 3 + 6;
    const pos = new Float32Array(n * 3); const col = new Float32Array(n * 3).fill(0.5); const br = new Float32Array(n);
    for (let b = 0; b < 3; b++) for (let v = 0; v < 24; v++) { const i = b * 24 + v; pos[i * 3] = b * 0.7 + Math.sin(v) * 0.07; pos[i * 3 + 1] = 2 + Math.cos(v) * 0.07; br[i] = 0.072; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('fairBulbR', new THREE.BufferAttribute(br, 1));
    const sc = new THREE.Scene(); sc.add(new THREE.Mesh(g, mat));
    expect(recolorBulbs(sc, mat, FEST.palettes.christmas)).toBe(3);
    expect(col[0]).not.toBe(col[24 * 3]); expect(col[0]).toBe(col[3 * 5]); // one bulb, one colour; the next bulb another
    expect(col[72 * 3]).toBe(0.5); // the window's vertices
    expect(recolorBulbs(sc, new THREE.MeshBasicMaterial(), FEST.palettes.christmas)).toBe(0);
  });
});

describe('the copied spots are the place\'s', () => {
  it('the lemonade stall\'s counter and the two food counters', () => {
    const l = STALLS.find((s) => s.id === 'lemonade');
    expect(FEST.lemon.z).toBe(l.z); expect(FEST.lemon.x).toBeCloseTo(l.x - 0.85, 6);
    for (const [x, z] of FEST.counters) expect(STALLS.some((s) => s.z === z && Math.sign(s.x) === Math.sign(x) && Math.abs(Math.abs(s.x) - 5.7) < 1e-9)).toBe(true);
  });
});

describe('the notes\' rim', () => { it('is just past the merry-go-round\'s canopy', () => { expect(FEST.note.rim).toBeGreaterThanOrEqual(MGR.canopyR); expect(FEST.note.rim).toBeLessThan(MGR.canopyR + 0.6); expect(FEST.note.y + FEST.note.rise).toBeLessThanOrEqual(MGR.canopyY + 0.1); expect(FEST.note.y).toBeGreaterThan(MGR.deckY); }); });

describe('the season\'s goods and the festive dressing', () => {
  it('spring flowers, summer lemons and glasses, autumn pumpkins, winter cocoa: each season draws its own', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      setFairSeason(season);
      const { f, pts } = mk({ date: () => D(2026, 7, 10) });
      expect(f.state.stills).toBeGreaterThan(2); expect(pts.visible).toBe(true);
      f.dispose();
    }
  });
  it('a December date adds wreaths and the festive bulb colours; Off and an ordinary date add none', () => {
    setFairSeason('winter');
    const xmas = mk({ date: () => D(2026, 12, 24) }); const ord = mk({ date: () => D(2026, 2, 10) }); const off = mk({ date: () => D(2026, 12, 24), pick: 'off' });
    expect(xmas.f.state.stills).toBeGreaterThan(ord.f.state.stills); expect(xmas.f.state.fest.christmas).toBe(true);
    expect(off.f.state.stills).toBe(ord.f.state.stills); expect(off.f.state.fest).toBeNull();
  });
  it('reduced motion keeps the still dressing and draws no motion at all, at any hour', () => {
    setFairSeason('winter');
    const n = hourWith(true);
    for (const h of [12, 22]) {
      const { f, pts, events } = mk({ date: () => D(2026, 12, 24, h), reducedMotion: true, offset: 0 });
      const still = live(pts); expect(still).toBeGreaterThan(0);
      f.cue('note'); f.cue('bell', -5.7, 40);
      for (let i = 0; i < 90; i++) f.update(1 / 30, n * 3600 + 2 + i / 30, 1);
      expect(live(pts)).toBe(still); expect(events.length).toBe(0); expect(f.counts.spark).toBe(0);
    }
  });
});

describe('pass 8 made readable', () => {
  it('her call draws a rising note, which is gone again; a booth bell draws a bell and a ring', () => {
    const { f, pts } = mk(); const base = live(pts);
    f.cue('note'); f.update(1 / 30, 100, 0, { x: 2, z: 9 });
    expect(live(pts)).toBe(base + 1);
    const iNote = f.counts.stills > 0 ? 16 : 16; const y0 = pts.geometry.attributes.position.array[iNote * 3 + 1];
    f.update(1 / 30, 100.8, 0, { x: 2, z: 9 }); expect(pts.geometry.attributes.position.array[iNote * 3 + 1]).toBeGreaterThan(y0);
    f.update(1 / 30, 103, 0); expect(live(pts)).toBe(base);
    f.cue('bell', -5.7, 40); f.update(1 / 30, 200, 0); expect(live(pts)).toBe(base + 2);
    f.update(1 / 30, 202, 0); expect(live(pts)).toBe(base);
  });
  it('the voice raises the cues exactly where it makes the sounds, and not when still', () => {
    const bus = createEmitter(); const cues = [];
    const v = createFairVoice({ bus, cue: (w, x, z) => cues.push([w, x, z]) });
    bus.emit('tip:did', { id: 'call' }); v.update(0.016, 100, { x: 2, z: 3 });
    bus.emit('pounce:land', {}); v.update(0.016, 120, { x: -5, z: 38 });
    expect(cues.map((c) => c[0])).toEqual(['note', 'bell']); expect(cues[1].slice(1)).toEqual([-5.7, 40]);
    const still = []; const v2 = createFairVoice({ bus, motion: false, cue: (w) => still.push(w) });
    bus.emit('tip:did', { id: 'call' }); v2.update(0.016, 100, { x: 2, z: 3 }); expect(still.length).toBe(0);
  });
  it('a cue whose turn comes round again reuses the oldest slot (nothing grows)', () => {
    const { f, pts } = mk(); const N = pts.geometry.attributes.position.count;
    for (let i = 0; i < 40; i++) { f.cue('note'); f.cue('bell', 1, 2); f.update(1 / 30, 300 + i * 0.1, 0, { x: 2, z: 9 }); }
    expect(pts.geometry.attributes.position.count).toBe(N); expect(live(pts)).toBeLessThanOrEqual(FEST.note.n + FEST.bell.n * 2 + 16);
  });
});

describe('the display', () => {
  it('is a pure function of T: some hours have three bursts in their first 20 seconds, most have none', () => {
    let some = 0;
    for (let n = 0; n < 400; n++) { const a = showAt(n * 3600 + 2, 0); expect(a).toEqual(showAt(n * 3600 + 2, 0)); if (a) some++; expect(showAt(n * 3600 + 30, 0)).toBeNull(); }
    expect(some).toBeGreaterThan(40); expect(some).toBeLessThan(200);
    const n = hourWith(true); expect([0, 1, 2].map((k) => showAt(n * 3600 + FEST.show.at[k] + 0.5, 0)?.k)).toEqual([0, 1, 2]);
  });
  it('draws sparks only in the lit evening, pops once, and is quiet again', () => {
    setFairSeason('summer');
    const n = hourWith(true); const T = n * 3600; const { f, pts, events } = mk({ offset: 0 }); const base = live(pts);
    for (let i = 0; i < 40; i++) f.update(1 / 30, T + 2 + i / 30, 0.2); // daylight: nothing
    expect(live(pts)).toBe(base); expect(events.length).toBe(0);
    let most = 0;
    for (let i = 0; i < 400; i++) { f.update(1 / 30, T + 2 + i / 30, 1); most = Math.max(most, live(pts)); }
    expect(most).toBeGreaterThan(base + 8); expect(events.filter((e) => e.type === 'firework-pop').length).toBe(1);
    expect(events[0].volume).toBeLessThanOrEqual(0.3);
    for (let i = 0; i < 40; i++) f.update(1 / 30, T + 60 + i / 30, 1);
    expect(live(pts)).toBe(base); expect(events.length).toBe(1);
  });
  it('the sparks fade slowly: no strobing (alpha never jumps by a quarter in one frame)', () => {
    const n = hourWith(true); const T = n * 3600; const { f, pts } = mk({ offset: 0 }); const al = pts.geometry.attributes.aAlpha.array; let prev = null; let worst = 0;
    for (let i = 0; i < 150; i++) { f.update(1 / 30, T + 1.4 + i / 30, 1); const cur = Array.from(al); if (prev) for (let j = 0; j < cur.length; j++) worst = Math.max(worst, Math.abs(cur[j] - prev[j])); prev = cur; }
    expect(worst).toBeLessThan(0.25);
  });
  it('a lite pool has fewer sparks; a set-back clock starts over without error', () => {
    const full = mk({ k: 1 }); const lite = mk({ k: 0.25 });
    expect(lite.f.counts.spark).toBeLessThan(full.f.counts.spark);
    full.f.update(1 / 30, 5000, 1); full.f.update(1 / 30, 10, 1);
  });
});

describe('inside the fair\'s own life (createFairAlive)', () => {
  it('adds the one Points, and is gone on dispose; fest:false is the old fair', () => {
    const sc = new THREE.Scene(); const a = createFairAlive({ scene: sc, fest: { date: () => D(2026, 12, 24), pick: 'auto' } });
    expect(sc.getObjectByName('fair:fest')?.isPoints).toBe(true); expect(sc.children.filter((c) => c.isMesh).map((c) => c.name)).toEqual(['fair:stray']);
    a.update(1 / 30, 100, { x: 0, z: 20 }, 1, 0, 0);
    a.dispose(); expect(sc.getObjectByName('fair:fest')).toBeUndefined();
    const off = createFairAlive({ scene: new THREE.Scene(), fest: false }); expect(off.fest).toBeNull();
  });
});

describe('the clock: day or night, December, UTC', () => {
  for (const [name, at] of [['noon', '2026-07-10T12:00:00'], ['22:00', '2026-07-10T22:00:00'], ['24 December', '2026-12-24T20:00:00']]) {
    it(`with the system clock at ${name} the unforced build answers the date it is, and the display and reduced motion do not read it`, () => {
      vi.useFakeTimers(); vi.setSystemTime(new Date(at));
      const xmas = name === '24 December';
      setFairSeason(seasonOf(new Date(at)));
      const { f, pts } = mk({ date: undefined });
      expect(!!f.state.fest).toBe(xmas); expect(live(pts)).toBeGreaterThan(0);
      const n = hourWith(true);
      expect(showAt(n * 3600 + 2, 0)).toEqual(showAt(n * 3600 + 2, 0));
      const rm = mk({ date: undefined, reducedMotion: true, offset: 0 }); const still = live(rm.pts);
      for (let i = 0; i < 60; i++) rm.f.update(1 / 30, n * 3600 + 2 + i / 30, 1);
      expect(live(rm.pts)).toBe(still);
    });
  }
});
