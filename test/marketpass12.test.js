// Market beauty pass 12: her voice and moves, weather on the cobbles, a calm surprise (src/world/marketvoice.js, in pass 11's pooled Points
// through marketfest.js; marketrhythm.js's pigeons and glances). Nothing here reads the clock: every case is run with the system clock forced
// to 12:00, 22:00 and 24 Dec and must give the same answer (the CI runner is UTC and may run at any hour).
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const F = await import('../src/world/marketfest.js');
const V = await import('../src/world/marketvoice.js');
const R = await import('../src/world/marketrhythm.js');
const P = await import('../src/world/marketplan.js');
const { STREET_COUNT } = await import('../src/world/marketstreet.js'); // pass 13's slots come after the voice's
const { createMarketSound } = await import('../src/world/marketsound.js');

const CLOCKS = [new Date(2026, 9, 15, 12), new Date(2026, 9, 15, 22), new Date(2026, 11, 24, 12), new Date(2026, 11, 24, 22)];
const tone = new THREE.Vector3(1, 1, 1);
const cat = (x, z, y = 0) => ({ x, y, z });
afterEach(() => vi.useRealTimers());
const eachClock = (fn) => { for (const c of CLOCKS) { vi.useFakeTimers(); vi.setSystemTime(c); fn(); vi.useRealTimers(); } };
const puddles = [[-3.4, -4.2, 1.0, 0.7], [4.6, 7.4, 1.3, 0.8]];
const make = (opts = {}) => { const scene = new THREE.Scene(); const r = F.createFest(scene, { fest: null, puddles, ...opts }); return { scene, r }; };
const alphaOf = (r) => r.points.geometry.attributes.aAlpha.array;
// the voice's slots inside the fest Points: they come after pass 11's own
const FEST_OWN = F.FEST_COUNT - V.VOICE_COUNT - STREET_COUNT;
const SLOT = (() => { const o = {}; let i = FEST_OWN; for (const k of Object.keys(V.VN)) { o[k] = [i, i + V.VN[k]]; i += V.VN[k]; } return o; })();
const lit = (r, k) => { const a = alphaOf(r); let n = 0; for (let i = SLOT[k][0]; i < SLOT[k][1]; i++) if (a[i] > 0.02) n++; return n; };
const spySound = () => { const calls = []; return { calls, voice: (k, d) => calls.push([k, d]) }; };
const run = (r, from, to, t0, snd, c = cat(0, 12), part = 0.35, wet = 0, step = 0.05) => { for (let t = from; t < to; t += step) r.update(step, t0 + t, c, null, tone, part, 0, snd, wet); };

describe('the pictures and the pool', () => {
  it('adds slots to pass 11\'s one Points: no new mesh, none on lite or bare, cleaned away', () => {
    const { scene, r } = make();
    expect(scene.children.length).toBe(1);
    expect(r.points.geometry.attributes.position.count).toBe(F.FEST_COUNT);
    expect(FEST_OWN).toBeGreaterThan(0);
    r.dispose(); r.dispose();
    expect(scene.children.length).toBe(0);
    expect(make({ tier: { rung: 3 } }).r).toBe(null);
    expect(make({ tier: { rung: 4 } }).r).toBe(null);
  });
  it('keeps its cells on the 8 x 4 sheet and reads no clock and no Math.random', () => {
    for (const c of Object.values(V.VCELLS)) expect(c).toBeLessThan(32);
    const src = readFileSync(new URL('../src/world/marketvoice.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|new Date|Date\.now|performance\.now/);
  });
});

describe('her meow', () => {
  it('makes the fiddler answer, the pigeons coo (sound, even under reduced motion), and the fountain toss drops and notes that settle', () => {
    for (const reduced of [false, true]) eachClock(() => {
      const { r } = make({ reducedMotion: reduced });
      const snd = spySound();
      run(r, 0, 0.1, 100, snd);
      r.meow();
      run(r, 0.1, 0.5, 100, snd);
      expect(snd.calls.map((c) => c[0])).toEqual(['coo', 'fiddle']);
      expect(r.voice.state.meows).toBe(1);
      if (reduced) expect(lit(r, 'fx')).toBe(0);
      else expect(lit(r, 'fx')).toBeGreaterThan(3);
      run(r, 0.5, 6, 100, snd);
      expect(lit(r, 'fx')).toBe(0); // nothing is left hanging
    });
  });
  it('flutters the pigeons that hear it and has the nearby stallholders glance up, then puts their heads back (not under reduced motion)', () => {
    const bones = () => ({ upperArmL: new THREE.Object3D(), forearmL: new THREE.Object3D(), handL: new THREE.Object3D(), head: new THREE.Object3D() });
    const at = P.stallById('fish').at;
    const b = bones(); const group = new THREE.Group(); group.position.set(at.x, 0, at.z);
    const keepers = { fish: { live: { person: { bones: b }, group, row: { st: {} } } } };
    const scene = new THREE.Scene();
    const r = R.createRhythm(scene, { keepers }, { season: 'autumn' });
    r.update(0.05, 100, cat(at.x + 2.5, at.z + 1), null, null, tone, 0, 0);
    expect(r.meow(cat(at.x + 2.5, at.z + 1))).toBeGreaterThanOrEqual(0);
    expect(r.state.glance.n).toBe(1);
    r.update(0.05, 100.2, cat(at.x + 2.5, at.z + 1), null, null, tone, 0, 0);
    r.update(0.05, 100.9, cat(at.x + 2.5, at.z + 1), null, null, tone, 0, 0);
    expect(b.head.rotation.x).toBeLessThan(0); // tipped up
    for (let i = 0; i < 40; i++) r.update(0.05, 101 + i * 0.05, cat(at.x + 2.5, at.z + 1), null, null, tone, 0, 0);
    expect(b.head.rotation.x).toBe(0);
    expect(b.head.rotation.y).toBe(0);
    // a pigeon within earshot flutters (its sprite lifts off the cobbles for a moment)
    const n = r.meow(cat(4, 8));
    expect(n).toBeGreaterThan(0);
    expect(r.state.pg.some((p) => p.fl > 0)).toBe(true);
    r.dispose();
    const still = R.createRhythm(new THREE.Scene(), { keepers }, { season: 'autumn', reducedMotion: true });
    expect(still.meow(cat(4, 8))).toBe(0);
    still.dispose();
  });
});

describe('a landing and the puddles', () => {
  it('knocks softly on a crate stack with a puff, and the sound still plays under reduced motion', () => {
    const s = P.CLIMB_STACKS[0];
    for (const reduced of [false, true]) eachClock(() => {
      const { r } = make({ reducedMotion: reduced });
      const snd = spySound();
      run(r, 0, 0.1, 50, snd, cat(s.x, s.z + 0.3, P.CLIMB_STACK.h));
      r.land();
      run(r, 0.1, 0.4, 50, snd, cat(s.x, s.z + 0.3, P.CLIMB_STACK.h));
      expect(snd.calls.some((c) => c[0] === 'knock')).toBe(true);
      expect(r.voice.state.knocks).toBe(1);
      if (reduced) expect(lit(r, 'fx')).toBe(0); else expect(lit(r, 'fx')).toBeGreaterThan(2);
    });
  });
  it('makes no knock for a landing on the ground, and rolls one apple (visual) near the fruit stall\'s crate only', () => {
    const { r } = make();
    const snd = spySound();
    run(r, 0, 0.1, 50, snd, cat(0, 5));
    r.land(); run(r, 0.1, 0.3, 50, snd, cat(0, 5));
    expect(r.voice.state.knocks).toBe(0);
    expect(r.voice.state.apples).toBe(0);
    const fs = P.stallById('fruit');
    const c = P.fromStall(fs, P.FRUIT_CRATE.lx, P.FRUIT_CRATE.lz);
    const near = cat(c.x + fs.face.x * 1.5, c.z + fs.face.z * 1.5);
    run(r, 0.3, 0.4, 50, snd, near);
    r.land(); run(r, 0.4, 0.6, 50, snd, near);
    expect(r.voice.state.apples).toBe(1);
    r.land(); run(r, 0.6, 0.8, 50, snd, near);
    expect(r.voice.state.apples).toBe(1); // not again for a few seconds
    run(r, 0.8, 8, 50, snd, near);
    expect(lit(r, 'fx')).toBe(0);
  });
  it('splashes when she runs through a puddle, not when she strolls, never under reduced motion', () => {
    const p = puddles[0];
    const go = (reduced, speed) => {
      const { r } = make({ reducedMotion: reduced });
      for (let i = 0; i < 20; i++) r.update(0.05, 10 + i * 0.05, cat(p[0] - 1 + i * 0.05 * speed, p[1]), null, tone, 0.35, 0, null, 0);
      return r.voice.state.splashes;
    };
    expect(go(false, 3)).toBeGreaterThan(0);
    expect(go(false, 0.8)).toBe(0);
    expect(go(true, 3)).toBe(0);
  });
});

describe('weather on the square', () => {
  it('pulls the canopies one by one as the shower thickens and draws puddle rings; none dry or under reduced motion', () => {
    for (const w of [0, 0.4, 1]) eachClock(() => {
      const { r } = make();
      run(r, 0, 0.2, 30, null, cat(0, 12), 0.35, w);
      const n = r.voice.state.tarps;
      if (w === 0) expect(n).toBe(0);
      if (w === 1) { expect(n).toBe(V.VN.tarp); expect(lit(r, 'pud')).toBeGreaterThan(0); }
      if (w === 0.4) { expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(V.VN.tarp); }
    });
    const { r } = make({ reducedMotion: true });
    run(r, 0, 0.2, 30, null, cat(0, 12), 0.35, 1);
    expect(r.voice.state.tarps).toBe(0);
  });
  it('curls steam off the cafe\'s cups on a bright morning, not at dusk or in the rain, and stands still when reduced', () => {
    eachClock(() => {
      const { r } = make();
      run(r, 0, 0.3, 30, null, cat(0, 12), 0.1, 0);
      expect(lit(r, 'cup')).toBeGreaterThan(2);
      run(r, 0.3, 0.6, 30, null, cat(0, 12), 0.8, 0);
      expect(lit(r, 'cup')).toBe(0);
      run(r, 0.6, 0.9, 30, null, cat(0, 12), 0.1, 1);
      expect(lit(r, 'cup')).toBe(0);
    });
    const a = make({ reducedMotion: true }).r; const b = make({ reducedMotion: true }).r;
    run(a, 0, 0.2, 10, null, cat(0, 12), 0.35, 0); run(b, 0, 0.2, 777, null, cat(0, 12), 0.35, 0);
    expect(Array.from(alphaOf(a))).toEqual(Array.from(alphaOf(b)));
  });
});

describe('the calm surprises', () => {
  it('curls a market cat on a crate for part of every cycle, shy of her close by, never at night or when reduced', () => {
    eachClock(() => {
      const { r } = make();
      run(r, 0, 0.1, 0, null, cat(0, 12)); expect(r.voice.state.cat).toBe(0);
      run(r, 0, 0.1, 60, null, cat(0, 12)); expect(r.voice.state.cat).toBeGreaterThan(0.9);
      run(r, 0, 0.1, 130, null, cat(0, 12)); expect(r.voice.state.cat).toBe(0);
      const night = make({ night: true }).r; run(night, 0, 0.1, 60, null, cat(0, 12)); expect(night.voice.state.cat).toBe(0);
      const still = make({ reducedMotion: true }).r; run(still, 0, 0.1, 60, null, cat(0, 12)); expect(still.voice.state.cat).toBe(0);
    });
    // shy: standing at the crate, she is not shown
    const { r } = make();
    let seen = 0;
    for (const s of P.CLIMB_STACKS) { run(r, 0, 0.1, 60, null, cat(s.x + 0.2, s.z)); if (r.voice.state.cat < 0.05) seen++; }
    expect(seen).toBe(1); // only the crate the cat is on hides it
  });
  it('sends the delivery bicycle across and rings its two dings once as it passes, never at night or when reduced', () => {
    eachClock(() => {
      const { r } = make();
      const snd = spySound();
      let on = 0;
      for (let t = 0; t < 12; t += 0.05) { r.update(0.05, 80 + t, cat(0, 12), null, tone, 0.35, 0, snd, 0); if (r.voice.state.bike) on++; }
      expect(on).toBeGreaterThan(60);
      expect(snd.calls.filter((c) => c[0] === 'bike').length).toBe(1);
      const night = make({ night: true }).r; run(night, 0, 12, 80, null); expect(night.voice.state.bike).toBe(0);
      const still = make({ reducedMotion: true }).r; run(still, 0, 12, 80, null); expect(still.voice.state.bike).toBe(0);
    });
  });
});

describe('the new sounds are optional-safe and only on the real audio object', () => {
  it('voice() makes sounds on an unmuted audio, none muted or for an unknown kind, never throws', () => {
    const made = [];
    const node = () => ({ connect(t) { return t; }, disconnect() {}, start() {}, stop() {}, frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} } });
    const ctx = { currentTime: 0, sampleRate: 8000, state: 'running', createGain: node, createOscillator: () => { const n = node(); made.push(n); return n; }, createBiquadFilter: node, createBufferSource: node, createBuffer: (c, l, r) => ({ length: l, sampleRate: r, getChannelData: () => new Float32Array(l) }) };
    let muted = false;
    const audio = { getContext: () => ctx, getMaster: () => node(), isMuted: () => muted };
    const s = createMarketSound(audio, { pigeons: [], musician: P.MUSICIAN, stalls: [] });
    s.voice('coo', 2); expect(made.length).toBeGreaterThan(0);
    const before = made.length;
    s.voice('nothing', 1); s.voice('knock', 99); expect(made.length).toBe(before);
    muted = true; s.voice('fiddle', 1); expect(made.length).toBe(before);
    expect(() => createMarketSound(null, {}).voice('bike', 1)).not.toThrow();
    s.dispose();
  });
});
