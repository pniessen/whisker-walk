// Greenhouse beauty pass 33: a rare hedgehog drinking at the fountain, a chirping cricket on a stone, brighter fireflies. Dots in the existing Points: net zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz, c]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const E = L.LIVING_COUNT, B0 = 745, SIP = [B0, B0 + 20], CRK = [B0 + 20, B0 + 36], FIRE = [727 + 10, 727 + 18];
const mk = (o = {}) => L.createLiving({ hour: 22, force: { sip: 1 }, ...o });

describe('pass 33 frame', () => {
  it('the frame is filled exactly; no clock, random number, playTune or banned word', () => {
    expect(L.HUMMING_AT).toBe(CRK[1] + 12); expect(E).toBeGreaterThanOrEqual(L.HUMMING_AT); // later passes append after (pass 34's newt, pass 35's pair)
    const w = []; mk({ hour: 8 }).dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 7, clock: 4 });
    expect(new Set(w).size).toBe(E); expect(Math.max(...w)).toBe(7 + E - 1);
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
});

describe('the drinking hedgehog', () => {
  it('laps at dusk and night, rare, drops ring the spill, curls when she is close, gone by day', () => {
    const G = (c, o = {}, x = {}) => collect(mk(o), c, x);
    expect(shown(G(0.5), ...SIP)).toBeGreaterThanOrEqual(18); expect(shown(G(0.5, { hour: 12 }), ...SIP)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 22, force: { sip: 0 } }), 2), ...SIP)).toBe(0);
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.sip) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(90);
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

describe('reduced motion', () => {
  it('is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind, season) => JSON.stringify([...collect(mk({ reducedMotion: true, hour: h, dusk: d, season, visits: 1 }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0, 'summer'); for (const h of [0, 8, 12, 17.6, 22]) for (const s of ['winter', 'spring', 'autumn']) { expect(pic(h, 1, 0, false, 0, s), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1, s), `hour ${h} rain`).toBe(ref); }
    expect(shown(collect(mk({ reducedMotion: true }), 5), ...SIP)).toBe(18); expect(shown(collect(mk({ reducedMotion: true }), 5), ...CRK)).toBe(16);
  });
});
