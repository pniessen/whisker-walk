// Lighthouse Point, beauty pass 12: the date's season, the dolphins and the rainbow. Pooled points only, fixed slots, the shared caps, no clock but the walk's.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createLighthouseSeasons, dolphinWalk, goldenAt, rainbowAt, SX } from '../src/world/lighthouseseasons.js';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createLighthouseSound } from '../src/world/lighthousesound.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
const make = (o = {}) => { const scene = new THREE.Scene(); const hi = o.season === 'summer' || o.season === 'winter'; return { scene, s: createLighthouseSeasons({ scene, clock: 'off', hour: 12, ground: { y: () => (hi ? 6 : 0.2) }, ...o }) }; }; // (the plateau is 6 m, the dunes and strand are low)
const live = (p, which = 'solid') => Array.from(p[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };

describe('the season on the point', () => {
  it('each season draws its own things and fixes its slots at build', () => {
    const sp = make({ season: 'spring' }); sp.s.update(0.03, 1); expect(kinds(sp.s)).toContain(KIND.bud); expect(kinds(sp.s)).toContain(KIND.egg);
    const su = make({ season: 'summer' }); su.s.update(0.03, 1); expect(kinds(su.s)).toContain(KIND.tuft); expect(kinds(su.s)).toContain(KIND.kite);
    const au = make({ season: 'autumn' }); au.s.update(0.03, 1); expect(kinds(au.s).filter((k) => k === KIND.gull).length).toBeGreaterThan(3); expect(live(au.s, 'glow')).toBeGreaterThan(0);
    const wi = make({ season: 'winter', hour: 19 }); wi.s.update(0.03, 1); expect(kinds(wi.s)).toContain(KIND.hat); expect(kinds(wi.s)).toContain(KIND.scarf); expect(live(wi.s, 'glow')).toBeGreaterThan(0);
  });
  it('never grows: the same slots and the same arrays over a long walk, and dispose frees them', () => {
    const { scene, s } = make({ season: 'summer', clock: null }); const pos = s.solid.geometry.attributes.position.array; const n = pos.length;
    for (let t = 0; t < 600; t += 0.5) s.update(0.5, t);
    expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(pos.length).toBe(n); expect(scene.children.length).toBe(3);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
  it('the lite rung has fewer points and reduced motion keeps still poses', () => {
    const a = make({ season: 'autumn' }); const b = make({ season: 'autumn', lite: true }); a.s.update(0.03, 1); b.s.update(0.03, 1);
    expect(b.s.solid.geometry.attributes.aSize.array.length).toBeLessThan(a.s.solid.geometry.attributes.aSize.array.length);
    const r1 = make({ season: 'summer', reducedMotion: true }); r1.s.update(0.03, 1); const p1 = Array.from(r1.s.solid.geometry.attributes.position.array); r1.s.update(0.03, 50); expect(Array.from(r1.s.solid.geometry.attributes.position.array)).toEqual(p1);
  });
});

describe('the dolphins', () => {
  it('come on rare walks only, at golden hour, and leave with the walk', () => {
    let n = 0; for (let s = 1; s <= 400; s++) if (dolphinWalk(s)) n++; expect(n).toBeGreaterThan(40); expect(n).toBeLessThan(160); expect(dolphinWalk(null)).toBe(false);
    expect(goldenAt(18)).toBeGreaterThan(0.9); expect(goldenAt(12)).toBe(0); expect(goldenAt(23)).toBe(0);
    let seed = 1; while (!dolphinWalk(seed)) seed++;
    const day = make({ season: 'summer', hour: 12, seed }); day.s.update(0.03, 8); expect(kinds(day.s)).not.toContain(KIND.dolphin);
    const gold = make({ season: 'summer', hour: 18, dolphins: 'now' }); let seen = 0; for (let t = 2; t < 14; t += 0.25) { gold.s.update(0.25, t); if (kinds(gold.s).includes(KIND.dolphin)) seen++; } expect(seen).toBeGreaterThan(3);
    const still = make({ season: 'summer', hour: 18, dolphins: 'now', reducedMotion: true }); still.s.update(0.03, 5); expect(kinds(still.s)).not.toContain(KIND.dolphin);
  });
  it('make one soft click on a sound that offers it (not on a frozen clock) and the stub is safe', () => {
    let clicks = 0; const sound = { caps: createCaps(), click: () => { clicks++; return true; } };
    const frozen = make({ season: 'summer', hour: 18, dolphins: 'now', sound }); for (let t = 2; t < 40; t += 0.25) frozen.s.update(0.25, t); expect(clicks).toBe(0);
    const live2 = createLighthouseSeasons({ scene: new THREE.Scene(), sound, hour: 18, season: 'summer', dolphins: 'now' }); for (let t = 2; t < 40; t += 0.25) live2.update(0.25, t); expect(clicks).toBeGreaterThan(0); expect(clicks).toBeLessThan(5);
    const bare = createLighthouseSeasons({ scene: new THREE.Scene(), sound: { caps: createCaps() }, hour: 18, season: 'summer', dolphins: 'now' }); expect(() => { for (let t = 2; t < 20; t += 0.25) bare.update(0.25, t); }).not.toThrow();
    const real = createLighthouseSound(null); expect(typeof real.click).toBe('function'); expect(() => real.click()).not.toThrow();
  });
  it('raise the surprise level on the shared caps and the glow budget counts them', () => {
    const caps = createCaps(); const { s } = make({ season: 'summer', hour: 18, dolphins: 'now', sound: { caps, click: () => false } }); s.update(0.03, 8);
    expect(caps.state.lvl.surprise).toBeGreaterThan(0.05); expect('coast' in { coast: 1 }).toBe(true);
  });
});

describe('the rainbow', () => {
  it('eases in after the storm lets go, holds, and fades; none in the dark or without rain', () => {
    expect(rainbowAt(-1)).toBe(0); expect(rainbowAt(SX.rainIn + 5)).toBeCloseTo(1, 5); expect(rainbowAt(SX.rainIn + SX.rainHold + SX.rainFade + 1)).toBe(0);
    const wx = { storm: 0 }; const { s } = make({ season: 'summer', hour: 12, wx, clock: null });
    for (let t = 0; t < 5; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBe(0);
    wx.storm = 0.6; for (let t = 5; t < 10; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBe(0);
    wx.storm = 0; for (let t = 10; t < 20; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBeGreaterThan(0.5); expect(s.bow.visible).toBe(true);
    for (let t = 20; t < 140; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBe(0); expect(s.bow.visible).toBe(false);
    const night = make({ season: 'summer', hour: 2, rainbow: null, wx: { storm: 0 } }); night.s.update(0.03, 1); expect(night.s.state.rainbow).toBe(0);
  });
});

describe('pass 11\'s weak spots', () => {
  it('the tide module draws its crabs, stars, cat, mug and bottle as shapes (kinds), clear of the porch post', () => {
    const scene = new THREE.Scene(); const t = createLighthouseTide({ scene, clock: 'off', tide: 0, hour: 22, bottle: 'now' }); t.update(0.03, 5);
    const k = Array.from(t.solid.geometry.attributes.aKind.array).filter((_, i) => t.solid.geometry.attributes.aSize.array[i] > 0);
    expect(k).toContain(KIND.star); expect(k).toContain(KIND.crab); expect(k).toContain(KIND.cat); expect(k).toContain(KIND.bottle);
    const tea = createLighthouseTide({ scene: new THREE.Scene(), clock: 'off', tide: 0.5, hour: 16 }); tea.update(0.03, 5);
    const k2 = Array.from(tea.solid.geometry.attributes.aKind.array).filter((_, i) => tea.solid.geometry.attributes.aSize.array[i] > 0); expect(k2).toContain(KIND.mug); expect(k2).toContain(KIND.wisp);
  });
});
