// Lighthouse Point, beauty pass 11: the tide and the keeper's day. Pooled points only, fixed slots, the shared caps, no clock but the walk's.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide, tideAt, dayAt, bottleWalk, ferryAt, TD } from '../src/world/lighthousetide.js';
import { createLighthouseSound } from '../src/world/lighthousesound.js';
import { createCaps } from '../src/world/lighthousecaps.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, tide: createLighthouseTide({ scene, clock: 'off', ...o }) }; };
const live = (tide) => Array.from(tide.solid.geometry.attributes.aSize.array).filter((x) => x > 0).length;

describe('the tide', () => {
  it('rises and falls once about every twelve and a half hours', () => {
    expect(tideAt(TD.high)).toBeCloseTo(1, 5); expect(tideAt(TD.high + TD.period / 2)).toBeCloseTo(0, 5); expect(tideAt(TD.high + TD.period)).toBeCloseTo(1, 5);
  });
  it('shows starfish and crabs at low tide and none at high tide', () => {
    const lo = make({ tide: 0, hour: 12 }); lo.tide.update(0.03, 1); const hi = make({ tide: 1, hour: 12 }); hi.tide.update(0.03, 1);
    expect(live(lo.tide) - live(hi.tide)).toBeGreaterThanOrEqual(18); // (the ferry is out in both)
    expect(lo.tide.ref.v).toBe(-1); expect(hi.tide.ref.v).toBe(1);
  });
  it('the real clock moves it, the frozen clock does not', () => {
    const a = createLighthouseTide({ hour: TD.high, clock: null, scene: new THREE.Scene() }); a.update(1, 0); a.update(1, 3 * 3600); expect(a.state.tide).toBeLessThan(0.7);
    const b = createLighthouseTide({ hour: TD.high, clock: 'off', scene: new THREE.Scene() }); b.update(1, 3 * 3600); expect(b.state.tide).toBeCloseTo(1, 5);
  });
});

describe('the keeper\'s day', () => {
  it('hangs washing in the morning, steams tea at tea time, lights the lantern at dusk, sleeps the cat at night', () => {
    expect(dayAt(9).wash).toBeGreaterThan(0.9); expect(dayAt(14).wash).toBe(0); expect(dayAt(3).wash).toBe(0);
    expect(dayAt(16).tea).toBeGreaterThan(0.9); expect(dayAt(12).tea).toBe(0);
    expect(dayAt(19).dusk).toBeGreaterThan(0.9); expect(dayAt(13).dusk).toBe(0); expect(dayAt(2).dusk).toBeGreaterThan(0.9);
    expect(dayAt(23).sleep).toBeGreaterThan(0.9); expect(dayAt(2).sleep).toBeGreaterThan(0.9); expect(dayAt(12).sleep).toBe(0);
  });
});

describe('the ferry and the bottle', () => {
  it('the ferry is out part of a slow loop; still in reduced motion', () => {
    let on = 0; for (let t = 0; t < TD.ferryEvery; t++) if (ferryAt(t).on) on++;
    expect(on).toBe(TD.ferrySpan); expect(ferryAt(5, true).on).toBe(true);
  });
  it('the bottle comes on rare walks only, by the room seed', () => {
    let n = 0; for (let s = 1; s <= 400; s++) if (bottleWalk(s)) n++;
    expect(n).toBeGreaterThan(40); expect(n).toBeLessThan(180); expect(bottleWalk(null)).toBe(false);
  });
  it('the horn sounds once a crossing, only on a sound that offers it, and the stub is safe', () => {
    let horns = 0; const sound = { caps: createCaps(), ferry: () => { horns++; return true; } };
    const { tide } = make({ sound, hour: 12 }); const t0 = 0;
    for (let t = t0; t < TD.ferryEvery * 2; t += 0.5) tide.update(0.5, t);
    expect(horns).toBe(0); // a frozen clock never sounds (the picture page and the tests)
    const live2 = createLighthouseTide({ scene: new THREE.Scene(), sound, hour: 12 });
    for (let t = 0; t < TD.ferryEvery * 2; t += 0.5) live2.update(0.5, t);
    expect(horns).toBe(2);
    expect(createLighthouseSound({}).ferry()).toBe(false); expect(() => createLighthouseSound(null).ferry()).not.toThrow();
  });
  it('the paper bottle arrives, glints and drifts off', () => {
    const { tide } = make({ tide: 0.5, bottle: 'now', hour: 12 });
    tide.update(0.03, 5); const a = live(tide); tide.update(0.03, 60); expect(a).toBeGreaterThan(0); expect(tide.state.bottle).toBeGreaterThan(0.9);
    tide.update(0.03, 100); expect(tide.state.bottle).toBe(0);
  });
});

describe('pooled and bounded', () => {
  it('never grows or allocates new buffers over many updates, and counts its glow in the shared budget', () => {
    const caps = createCaps(); const { tide } = make({ sound: { caps }, tide: 0, hour: 19, seed: 7 });
    const p = tide.solid.geometry.attributes.position.array; const g = tide.glow.geometry.attributes.position.array;
    for (let t = 0; t < 2000; t += 0.1) { tide.update(0.1, t); caps.frame(0.1); }
    expect(tide.solid.geometry.attributes.position.array).toBe(p); expect(tide.glow.geometry.attributes.position.array).toBe(g);
    expect(p.length).toBe((64 + 8 + 20 + 12 + 10 + 9 + 5 + 7 + 3 + 4 + 9 + 5 + 10 + 10 + 22 + 9 + 9 + 4 + 1) * 3); expect(caps.state.glowSum).toBeGreaterThan(0);
  });
  it('reduced motion holds still poses; lite uses fewer slots', () => {
    const a = make({ tide: 0, hour: 9, reducedMotion: true }); a.tide.update(0.03, 1); const x = Array.from(a.tide.solid.geometry.attributes.position.array);
    a.tide.update(0.03, 50); expect(Array.from(a.tide.solid.geometry.attributes.position.array)).toEqual(x);
    const l = make({ lite: true }); expect(l.tide.solid.geometry.attributes.position.array.length).toBe((32 + 6 + 12 + 2 + 1 + 2 + 2 + 1) * 3);
  });
  it('is no mesh and casts no shadow; dispose leaves the scene clean', () => {
    const { scene, tide } = make(); expect(scene.children.length).toBe(2);
    for (const o of scene.children) { expect(o.isPoints).toBe(true); expect(o.userData.noCast).toBe(true); }
    tide.dispose(); expect(scene.children.length).toBe(0);
  });
});

describe('the caps gain raise', () => {
  it('raises a layer without lowering it', () => {
    const c = createCaps(); c.level('surprise', 0.8); c.raise('surprise', 0.3); c.raise('weather', 0.6); expect(c.state.lvl.surprise).toBe(0.8); expect(c.state.lvl.weather).toBe(0.6);
  });
});
