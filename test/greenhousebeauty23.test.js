// Greenhouse beauty pass 23: the birdhouse pole shows, a seed packet, a rare snail race, a rare tabby in the seed tray, frost ferns on a winter morning.
// Dots in the existing Points: net zero frame. Clocks, seasons and dates are handed in; the file also runs under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const { build } = await import('../src/world/greenhouse.js');
const P = await import('../src/world/greenhouseplan.js');
const BEFORE = { meshes: 87, triangles: 59981 };
afterEach(() => { vi.useRealTimers(); });

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const PACKET = [309, 314], RACE = [314, 322], TABBY = [322, 334], FROST = [334, 406]; // pass 24 redrew the ferns with 72 dots

describe('pass 23: the frame stays net zero', () => {
  it('no more meshes or triangles than before, at noon, 22:00 and Christmas Eve', () => {
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(when));
      const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 } });
      let m = 0, t = 0; scene.traverse((o) => { if (!o.isMesh) return; m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; });
      expect(m, when).toBeLessThanOrEqual(BEFORE.meshes); expect(t, when).toBeLessThanOrEqual(BEFORE.triangles);
      life.dispose(); vi.useRealTimers();
    }
  });
  it('no clock, no random number, no DataTexture, no banned words, no playTune', () => {
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
  it('the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 8, visits: 3, season: 'winter', force: { race: 1, tabby: 1, frost: 1, wren: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(FROST[1]);
  });
});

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
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.race) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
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
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.tabby) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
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

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind, season and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, season, visits: 1, force: { race: 1, tabby: 1, gnome: 1, crow: 1, bat: 1, wren: 1, star: 1, balloon: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 22, season: 'winter', force: { race: 1, tabby: 1, frost: 1 } }), 8).size).toBe(L.LIVING_COUNT); });
});
