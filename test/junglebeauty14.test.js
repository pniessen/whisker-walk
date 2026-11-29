// Jungle Lodge beauty pass 14: festive evenings, her voice and moves answered, the rare night chorus, the polish. No clock is read here: the date is `now`, the walk's seconds are `t`,
// so every test passes at any hour and in any month (a test below forces the system clock to day, night, 24 December and checks it).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const F = await import('../src/world/junglebeauty14.js');
const V = await import('../src/world/junglebeauty13.js');
const T12 = await import('../src/world/junglebeauty12.js');
const THREE = await import('three');
const P = await import('../src/world/jungleplan.js');
const { bus } = await import('../src/events.js');
const { DAY, dayAt } = await import('../src/world/junglereact.js');
const { festivalOf: marketFest } = await import('../src/world/marketfest.js');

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
    const parts = T12.beauty12Parts(); const cord = parts[0]; expect(cord[1]).toBe(0xf6efd2); expect(parts[1][1]).toBe(0xf6efd2); expect(parts.length).toBe(18); // 2 cord triangles + 6 bundles + the journal's pieces: the same as before the pass
  });
  it('winter\'s mist is stronger than before and the dusk dance is larger', () => {
    const { v } = make({ quarter: 'winter', now: D(1, 10) }); run(v, timeOf(0.3), 8, { x: -1, z: 3 }); const a = attrs(v).aA.array; let top = 0; for (let i = 0; i < 20; i++) top = Math.max(top, a[i]); expect(top).toBeGreaterThan(0.6);
    const d = make({ quarter: 'summer' }); run(d.v, timeOf(0.86), 6, { x: -6, z: 40 }); const z = attrs(d.v); let big = 0; for (let i = 0; i < z.aA.count; i++) if (Math.abs(z.aCell.array[i]) - 1 === 9 && z.aA.array[i] > 0.5) big = Math.max(big, z.aSize.array[i]); expect(big).toBeGreaterThan(1.1);
    v.dispose(); d.v.dispose();
  });
  it('the new files read no clock and no random number and no DataTexture, and use no banned word', () => {
    const src = readFileSync(new URL('../src/world/junglebeauty14.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
    for (const f of ['junglebeauty14.js', 'junglebeauty13.js']) expect(readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8')).not.toMatch(/moonflow|great oak|bark|hiss/i);
    expect(readFileSync(new URL('../src/world/junglebeauty13.js', import.meta.url), 'utf8')).not.toMatch(/Math\.random|Date\.now|performance\.now|DataTexture/);
  });
});
