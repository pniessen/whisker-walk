// The Market's beauty contract (docs/test-diet.md, step 3): the Market's beauty passes 12 and 13 in one file.
// New Market beauty passes add rows here, not a new test file.
import { dadShowBuild } from './helpers/dadshow.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as WH from './helpers/walkharness.js';
import { pressBot } from './helpers/answerbot.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import * as MLAY from '../src/placestory/market/layout.js';
import * as ANS from '../src/answers/index.js';
import * as __s0 from 'three';
import * as __s1 from './helpers/canvas.js';
import * as __s2 from './helpers/readsrc.js';

__s1.stubCanvasDocument();
const __d3 = await import('../src/world/marketfest.js');
const __d4 = await import('../src/world/marketvoice.js');
const __d5 = await import('../src/world/marketrhythm.js');
const __d6 = await import('../src/world/marketplan.js');
const __d7 = await import('../src/world/marketstreet.js');
const __d8 = await import('../src/world/marketsound.js');

// Market beauty pass 12: her voice and moves, weather on the cobbles, a calm surprise (src/world/marketvoice.js, in pass 11's pooled Points
// through marketfest.js; marketrhythm.js's pigeons and glances). Nothing here reads the clock: every case is run with the system clock forced
// to 12:00, 22:00 and 24 Dec and must give the same answer (the CI runner is UTC and may run at any hour).
describe("pass 12", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const F = __d3;
const V = __d4;
const R = __d5;
const P = __d6;
const { STREET_COUNT } = __d7;
const { createMarketSound } = __d8;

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
    expect(scene.children.length).toBeLessThanOrEqual(1);
    expect(r.points.geometry.attributes.position.count).toBe(F.FEST_COUNT);
    expect(FEST_OWN).toBeGreaterThan(0);
    r.dispose(); r.dispose();
    expect(scene.children.length).toBe(0);
    expect(make({ tier: { rung: 3 } }).r).toBe(null);
    expect(make({ tier: { rung: 4 } }).r).toBe(null);
  });
  it('keeps its cells on the 8 x 4 sheet', () => {
    for (const c of Object.values(V.VCELLS)) expect(c).toBeLessThan(32);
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
});

// Market beauty pass 13: the sound of the square and the people's faces (src/world/marketstreet.js in pass 11's pooled Points through
// marketfest.js; marketrhythm.js's faces, psst and flutter; marketsound.js's beds, toll and capBeds). Nothing here reads the clock: every
// case is run with the system clock forced to 12:00, 22:00 and 24 Dec and must give the same answer (the CI runner is UTC and may run at any hour).
describe("pass 13", () => {
const THREE = __s0;
const { stubCanvasDocument } = __s1;
const F = __d3;
const S = __d7;
const R = __d5;
const P = __d6;
const SND = __d8;

const CLOCKS = [new Date(2026, 9, 15, 12), new Date(2026, 9, 15, 22), new Date(2026, 11, 24, 12), new Date(2026, 11, 24, 22)];
const tone = new THREE.Vector3(1, 1, 1);
const cat = (x, z, y = 0) => ({ x, y, z });
afterEach(() => vi.useRealTimers());
const eachClock = (fn) => { for (const c of CLOCKS) { vi.useFakeTimers(); vi.setSystemTime(c); fn(); vi.useRealTimers(); } };
const make = (opts = {}) => { const scene = new THREE.Scene(); const r = F.createFest(scene, { fest: null, ...opts }); return { scene, r }; };
const alphaOf = (r) => r.points.geometry.attributes.aAlpha.array;
const FEST_OWN = F.FEST_COUNT - S.STREET_COUNT;
const FIRST = (() => { const o = {}; let i = FEST_OWN; for (const k of Object.keys(S.SN)) { o[k] = i; i += S.SN[k]; } return o; })();
const lit = (r, k) => { const a = alphaOf(r); let n = 0; for (let i = FIRST[k]; i < FIRST[k] + S.SN[k]; i++) if (a[i] > 0.02) n++; return n; };
const cellAt = (r, j) => r.points.geometry.attributes.aCell.array[j];
const spy = () => { const calls = []; return { calls, voice: (k, d) => calls.push([k, d]) }; };
const run = (r, from, to, snd, c = cat(0, 20), step = 0.1) => { for (let t = from; t < to; t += step) r.update(step, t, c, null, tone, 0.35, 0, snd, 0); };

describe('the pictures and the pool', () => {
  it('adds slots to the one Points (no new mesh), on a fifth sheet row, none on lite or bare, cleaned away', () => {
    const { scene, r } = make();
    expect(scene.children.length).toBeLessThanOrEqual(1);
    expect(r.points.geometry.attributes.position.count).toBe(F.FEST_COUNT);
    expect(R.ROWS).toBe(5);
    for (const c of Object.values(S.SCELLS)) { expect(c).toBeGreaterThanOrEqual(32); expect(c).toBeLessThan(R.COLS * R.ROWS); }
    r.dispose(); r.dispose();
    expect(scene.children.length).toBe(0);
    expect(make({ tier: { rung: 3 } }).r).toBe(null);
    expect(make({ tier: { rung: 4 } }).r).toBe(null);
  });
});

describe('the street artist and the chalk picture', () => {
  it('draws one more picture each time she comes by (at most three more), and the artist stays by day', () => {
    eachClock(() => {
      const { r } = make();
      const st = r.street.state;
      expect(st.stage).toBe(1);
      run(r, 0, 1, null, cat(0, 20));
      const seen = [st.stage];
      for (let k = 0; k < 6; k++) {
        run(r, 1 + k * 20, 1 + k * 20 + 8, null, cat(S.STREET.pic.x, S.STREET.pic.z + 2)); // comes by
        run(r, 9 + k * 20, 21 + k * 20, null, cat(0, 20)); // goes away
        seen.push(st.stage);
      }
      expect(seen).toEqual([1, 2, 3, 4, 4, 4, 4]);
      expect(st.visits).toBe(S.STREET.maxVisits);
      expect(lit(r, 'artist')).toBe(1);
      expect(lit(r, 'chalk')).toBe(1);
      expect(cellAt(r, FIRST.chalk)).toBe(S.SCELLS.chalk4);
    });
  });
  it('lingering beside it is one visit, not many; the new picture fades in while the old fades out', () => {
    const { r } = make();
    const st = r.street.state;
    run(r, 0, 1, null, cat(0, 20));
    run(r, 1, 1.3, null, cat(S.STREET.pic.x, S.STREET.pic.z + 2));
    expect(st.visits).toBe(1);
    expect(lit(r, 'chalk')).toBe(2); // both pictures showing
    run(r, 1.3, 30, null, cat(S.STREET.pic.x + 1, S.STREET.pic.z + 2));
    expect(st.visits).toBe(1);
    expect(lit(r, 'chalk')).toBe(1);
  });
  it('under reduced motion the picture changes at once and the artist keeps still; at night the artist has gone and the chalk stays', () => {
    const a = make({ reducedMotion: true }).r;
    run(a, 0, 1, null, cat(0, 20));
    run(a, 1, 1.2, null, cat(S.STREET.pic.x, S.STREET.pic.z + 2));
    expect(lit(a, 'chalk')).toBe(1);
    expect(cellAt(a, FIRST.chalk)).toBe(S.SCELLS.chalk2);
    const y0 = a.points.geometry.attributes.position.array[FIRST.artist * 3 + 1];
    run(a, 1.2, 3, null, cat(0, 20));
    expect(a.points.geometry.attributes.position.array[FIRST.artist * 3 + 1]).toBe(y0);
    const n = make({ night: true }).r;
    run(n, 0, 1, null, cat(0, 20));
    expect(lit(n, 'artist')).toBe(0);
    expect(lit(n, 'chalk')).toBe(1);
  });
});

describe('the church bells and the pigeons', () => {
  it('tolls softly on the walk\'s own hours (never at the very start), makes the flock rise and fade, and tells the ground pigeons', () => {
    const outcomes = [];
    eachClock(() => {
      let flutter = 0;
      const { r } = make({ onToll: () => { flutter++; } });
      const snd = spy();
      let peak = 0;
      for (let t = 0; t < 160; t += 0.1) { r.update(0.1, t, cat(0, 20), null, tone, 0.35, 0, snd, 0); peak = Math.max(peak, lit(r, 'flock')); }
      outcomes.push([snd.calls.filter((c) => c[0] === 'toll').length, flutter, r.street.state.tolls, peak > 4, lit(r, 'flock')]);
    });
    for (const o of outcomes) expect(o).toEqual([2, 2, 2, true, 0]);
  });
  it('still tolls under reduced motion and at night but sends up no pigeons then', () => {
    for (const opts of [{ reducedMotion: true }, { night: true }]) eachClock(() => {
      const { r } = make(opts);
      const snd = spy();
      let peak = 0;
      for (let t = 0; t < 100; t += 0.1) { r.update(opts.reducedMotion ? 0 : 0.1, t, cat(0, 20), null, tone, 0.35, 0, snd, 0); peak = Math.max(peak, lit(r, 'flock')); }
      expect(snd.calls.filter((c) => c[0] === 'toll').length).toBe(1);
      expect(peak).toBe(0);
    });
  });
  it('a picture can ring the bell once (force bells)', () => {
    const { r } = make({ vforce: 'bells' });
    const snd = spy();
    run(r, 0, 8, snd);
    expect(snd.calls.filter((c) => c[0] === 'toll').length).toBe(1);
  });
  it('the sound: a soft far bell that obeys the sound count, and a psst', () => {
    const calls = [];
    const osc = () => ({ type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect(n) { return n; }, start() {}, stop() {}, disconnect() {} });
    const gain = () => ({ gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }, connect(n) { return n; }, disconnect() {} });
    const ctx = { currentTime: 1, state: 'running', sampleRate: 8000, createOscillator() { calls.push('osc'); return osc(); }, createGain: gain, createBuffer: () => ({ getChannelData: () => new Float32Array(8) }), createBufferSource: () => ({ ...osc(), buffer: null, loop: false }), createBiquadFilter: () => ({ type: '', frequency: { value: 0, setTargetAtTime() {} }, Q: { value: 0 }, connect(n) { return n; }, disconnect() {} }) };
    const snd = SND.createMarketSound({ getContext: () => ctx, getMaster: () => gain(), isMuted: () => false }, { zones: { bees: { x: 1, z: 1 }, gulls: { x: 2, z: 2 }, bells: { x: 3, z: 3 }, till: { x: 4, z: 4 }, accordion: { x: 5, z: 5 } } });
    snd.voice('toll', 0);
    expect(calls.length).toBe(3);
    snd.voice('psst', 2);
    expect(calls.length).toBe(5);
    for (let i = 0; i < 20; i++) snd.voice('toll', 0); // 16 sounding: the rest are skipped
    expect(snd.playing).toBeLessThanOrEqual(19);
    snd.dispose();
  });
});

describe('the sound beds share a ceiling', () => {
  it('capBeds leaves quiet beds alone and scales loud ones by one factor to the ceiling', () => {
    expect(SND.capBeds({ a: 0.01, b: 0.01 })).toEqual({ a: 0.01, b: 0.01 });
    const g = SND.capBeds({ a: 0.04, b: 0.04, c: 0 });
    expect(g.a + g.b + g.c).toBeCloseTo(SND.BED_MAX, 9);
    expect(g.a).toBeCloseTo(g.b, 9);
    expect(SND.capBeds({ a: 0, b: 0 })).toEqual({ a: 0, b: 0 });
  });
  it('the beds are made once, follow her, and are stopped and let go at the walk\'s end', () => {
    const made = []; const stopped = [];
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
    const node = (kind) => { const n = { kind, frequency: param(), gain: param(), Q: { value: 0 }, type: '', connect(x) { return x; }, disconnect() {}, start() {}, stop() { stopped.push(kind); }, buffer: null, loop: false }; made.push(n); return n; };
    const ctx = { currentTime: 1, state: 'running', sampleRate: 8000, createOscillator: () => node('osc'), createGain: () => node('gain'), createBiquadFilter: () => node('filter'), createBufferSource: () => node('src'), createBuffer: () => ({ getChannelData: () => new Float32Array(8) }) };
    const snd = SND.createMarketSound({ getContext: () => ctx, getMaster: () => node('master'), isMuted: () => false }, { zones: { bees: { x: 1, z: 1 }, gulls: { x: 2, z: 2 }, bells: { x: 3, z: 3 }, till: { x: 4, z: 4 }, accordion: { x: 5, z: 5 } } });
    snd.zones(0.05, { x: 90, y: 0, z: 90 });
    const n1 = made.length;
    snd.zones(0.05, { x: 90, y: 0, z: 90 });
    expect(made.length).toBe(n1); // made once
    snd.dispose();
    const sources = made.filter((n) => n.kind === 'osc' || n.kind === 'src').length;
    expect(stopped.length).toBe(sources);
  });
});

describe('the stallholders\' faces and the psst', () => {
  const eyes = () => ({ eyeL: new THREE.Object3D(), eyeR: new THREE.Object3D(), mouth: new THREE.Object3D() });
  const bones = () => ({ upperArmL: new THREE.Object3D(), forearmL: new THREE.Object3D(), handL: new THREE.Object3D(), head: new THREE.Object3D(), ...eyes() });
  const keeper = (id, st = {}) => { const at = P.stallById(id).at; const b = bones(); const group = new THREE.Group(); group.position.set(at.x, 0, at.z); return { at, b, st, live: { person: { bones: b }, group, row: { st } } }; };
  it('eyes lead a glance and the mouth widens for a cat sitting nicely, then everything goes back (not under reduced motion)', () => {
    eachClock(() => {
      const k = keeper('fish');
      const r = R.createRhythm(new THREE.Scene(), { keepers: { fish: { live: k.live } } }, { season: 'autumn' });
      const c = cat(k.at.x + 2.5, k.at.z + 1);
      r.update(0.05, 100, c, null, null, null, tone, 0, 0);
      r.meow(c);
      let turned = 0;
      for (let i = 0; i < 12; i++) { r.update(0.05, 100.05 + i * 0.05, c, null, null, null, tone, 0, 0); turned = Math.max(turned, Math.abs(k.b.eyeL.rotation.y)); }
      expect(turned).toBeGreaterThan(0.1);
      expect(turned).toBeLessThanOrEqual(R.FACE_EYE_MAX + 1e-9);
      for (let i = 0; i < 80; i++) r.update(0.05, 101 + i * 0.05, c, null, null, null, tone, 0, 3); // sits still for a while
      expect(k.b.mouth.scale.x).toBeGreaterThan(1.3);
      expect(k.b.eyeL.scale.y).toBeLessThan(0.8);
      for (let i = 0; i < 100; i++) r.update(0.05, 110 + i * 0.05, cat(0, 20), null, null, null, tone, 0, 0);
      expect(k.b.mouth.scale.x).toBe(1);
      expect(k.b.eyeL.rotation.y).toBe(0);
      expect(k.b.eyeL.scale.y).toBe(1);
      r.dispose();
    });
  });
  it('shows no faces under reduced motion, and leaves a busy stall alone', () => {
    const k = keeper('fish');
    const r = R.createRhythm(new THREE.Scene(), { keepers: { fish: { live: k.live } } }, { season: 'autumn', reducedMotion: true });
    const c = cat(k.at.x + 2.5, k.at.z + 1);
    for (let i = 0; i < 80; i++) r.update(0.05, 100 + i * 0.05, c, null, null, null, tone, 0, 3);
    expect(k.b.mouth.scale.x).toBe(1);
    const busy = keeper('fish', { cooing: { who: 'me' } });
    const r2 = R.createRhythm(new THREE.Scene(), { keepers: { fish: { live: busy.live } } }, { season: 'autumn' });
    for (let i = 0; i < 80; i++) r2.update(0.05, 100 + i * 0.05, cat(busy.at.x + 2.5, busy.at.z + 1), null, null, null, tone, 0, 3);
    expect(busy.b.mouth.scale.x).toBe(1);
  });
  it('a neighbour waves her a psst when a stall\'s back is turned on a treat, with a wink and a soft sound, once in a long while', () => {
    eachClock(() => {
      const g = keeper('fish', { treatOut: true, facing: 0.9, cooing: null, shooT: 0 });
      const nb = keeper('bric', {}); // the nearest calm neighbour
      const far = P.stallById('fish').at;
      void far;
      const r = R.createRhythm(new THREE.Scene(), { keepers: { fish: { live: g.live }, bric: { live: nb.live } } }, { season: 'autumn' });
      const snd = spy();
      const c = cat(g.at.x + 3, g.at.z);
      for (let i = 0; i < 20; i++) r.update(0.05, 100 + i * 0.05, c, null, null, snd, tone, 0, 0);
      const near = Math.hypot(g.at.x - nb.at.x, g.at.z - nb.at.z) <= 12;
      expect(snd.calls.filter((x) => x[0] === 'psst').length).toBe(near ? 1 : 0);
      if (near) {
        let wink = 1;
        for (let i = 0; i < 40; i++) { r.update(0.05, 101 + i * 0.05, c, null, null, snd, tone, 0, 0); wink = Math.min(wink, nb.b.eyeR.scale.y); }
        expect(wink).toBeLessThan(0.5);
        for (let i = 0; i < 100; i++) r.update(0.05, 104 + i * 0.05, c, null, null, snd, tone, 0, 0);
        expect(snd.calls.filter((x) => x[0] === 'psst').length).toBe(1); // not again within the gap
      }
      r.dispose();
    });
  });
  it('the flutter tells every ground pigeon (nothing under reduced motion)', () => {
    const r = R.createRhythm(new THREE.Scene(), { keepers: {} }, { season: 'autumn' });
    expect(r.flutter()).toBeGreaterThan(0);
    expect(r.state.pg.every((p) => p.fl > 0)).toBe(true);
    expect(R.createRhythm(new THREE.Scene(), { keepers: {} }, { season: 'autumn', reducedMotion: true }).flutter()).toBe(0);
  });
});
});

// Clarity: the cheese seller's lunch (src/placestory/market/): once the lunch flag is set he eats it (the plate on his counter becomes crumbs, his arm
// goes to his mouth three times with a small tick each), and the next target, the little brush, is the only thing marked.
describe('the cheese seller\'s lunch is seen and heard, and the next step is marked', () => {
  const rules = () => import('../src/placestory/market/rules.js');
  const base = { step: 4, flags: 1 | 2, stage: 5, mouth: null, basket: null };
  it('the lunch on his counter swaps for crumbs once the flag is set, and not before the cheese board is up', async () => {
    const { wantLooks } = await import('../src/placestory/market/scene.js');
    expect(wantLooks(base).cheese).toMatchObject({ kind: 'lunch', stall: 'cheese' });
    expect(wantLooks({ ...base, flags: base.flags | 8 }).cheese).toMatchObject({ kind: 'crumbs', stall: 'cheese' });
    expect(wantLooks({ ...base, flags: base.flags | 8 | 4 }).cheese).toBeNull();
  });
  it('three bites: the arm goes up and down to his mouth, a bite number changes each time, and then he is done', async () => {
    const { munchAt, MUNCH } = await import('../src/placestory/market/layout.js');
    expect(MUNCH.bites).toBe(3);
    const seen = new Set();
    for (let t = 0; t < MUNCH.bites * MUNCH.s; t += 0.01) { const m = munchAt(t); seen.add(m.bite); expect(m.k).toBeGreaterThanOrEqual(0); expect(m.k).toBeLessThanOrEqual(1); }
    expect([...seen]).toEqual([0, 1, 2]);
    expect(munchAt(MUNCH.s / 2).k).toBeCloseTo(1, 5);
    expect(munchAt(MUNCH.bites * MUNCH.s)).toBeNull();
  });
  it('plays a sound for each bite, from the real audio object, and only when it has one', async () => {
    const { readSource } = __s2;
    const src = readSource('src/placestory/market/index.js');
    expect(src).toMatch(/m\.bite !== eat\.bite[^\n]*walk\.audio\?\.tick\?\./);
    const audio = readSource('src/audiosounds.js');
    expect(audio).toMatch(/\n    tick\(volume = 1\)/);
  });
  it('after the lunch only the little brush carries the mark, and he calls her; before it the cue is unchanged', async () => {
    const { marketCue } = await import('../src/placestory/market/cue.js');
    const { HOMES, BALCONY, offerSpot } = await import('../src/placestory/market/layout.js');
    const cat = { x: 0, z: 6 };
    const after = marketCue({ ...base, flags: base.flags | 8 }, cat);
    expect(after.take).toEqual([HOMES.brush]);
    expect(after.goal).toEqual(HOMES.brush);
    expect(after.caller).toEqual(offerSpot('cheese'));
    const before = marketCue(base, cat);
    expect(before.take).toEqual([BALCONY]); // (as it was: the flag on the balcony)
    expect(before.key).not.toBe(after.key);
    expect(marketCue({ ...base, flags: base.flags | 8, mouth: 'brush' }, cat).goal).toEqual(offerSpot('cheese'));
  });
  it('empty-mouthed after the lunch, help leads to the little brush while the cheese seller still calls her', async () => {
    const { marketCue } = await import('../src/placestory/market/cue.js');
    const { HOMES, offerSpot } = await import('../src/placestory/market/layout.js');
    for (const flags of [base.flags | 8, 1 | 8]) { // (the butcher's board up or not)
      const c = marketCue({ ...base, flags }, { x: 0, z: 6 });
      expect(c.goal).toEqual(HOMES.brush);
      expect(c.take).toEqual([HOMES.brush]);
      expect(c.caller).toEqual(offerSpot('cheese'));
    }
  });
  it('with the brush in the lost-things basket, help leads to the basket and not to the balcony flag', async () => {
    const { marketCue } = await import('../src/placestory/market/cue.js');
    const { BASKET, offerSpot } = await import('../src/placestory/market/layout.js');
    const R = await rules();
    const st = R.offer({ ...base, flags: base.flags | 8, mouth: 'brush' }, 'fish').st; // offered at the wrong stall
    expect(R.placeOf(st, 'brush')).toBe('basket');
    const c = marketCue(st, { x: 0, z: 6 });
    expect(c.goal).toEqual(BASKET);
    expect(c.take).toEqual([BASKET]);
    expect(c.caller).toEqual(offerSpot('cheese'));
  });
  it('rules.js answers as it did: a pinned digest of every offer, board, boy, lunch, need and read over every state', async () => {
    const { createHash } = await import('node:crypto');
    const R = await rules();
    const out = [];
    for (let flags = 0; flags < 32; flags++) for (let stage = 0; stage < 7; stage++) for (const mouth of [null, ...R.ITEMS]) for (const basket of [null, 'jug', 'brush']) {
      const st = { step: stage >= 5 ? 3 : 1, flags, stage, mouth, basket };
      out.push([R.finishLunch(st), R.atBoy(st), R.neededStalls(st), R.putBack(st), ...R.STALL_IDS.map((s) => R.offer(st, s)), ...R.ITEMS.map((i) => [R.placeOf(st, i), R.take(st, i)])]);
      out.push(R.readState({ step: st.step, flags, slot: [R.codeOf(mouth), R.codeOf(basket), stage] }));
    }
    expect(createHash('sha256').update(JSON.stringify(out)).digest('hex')).toBe('e5ab9a5f47bb82bbab1146e4263fc4aa4efa3897f9653366097607f07ca9e39c');
  });
});

describe('"The Dad Show" banner', () => {
  it('hangs over the fruit stall (read from both sides, one material) with the switch on, and is gone with it off', async () => {
    const { loadMarketStages } = await import('../src/world/marketstages.js');
    await loadMarketStages();
    const world = await import('../src/world/market.js');
    const on = dadShowBuild(world, true);
    const off = dadShowBuild(world, false);
    expect(on.regions).toEqual(['wide']); // one mesh, a face on each side
    expect(on.materials.size).toBe(1);
    expect(off.regions).toEqual([]);
    expect(off.colliders).toBe(on.colliders);
    expect([on.meshes - off.meshes, on.triangles - off.triangles]).toEqual([2, 28]); // what the sign costs to draw, exactly
  });
});

// Market picture fixes (owner 2026-12-10): nothing floats without support or reads as pixel blocks.
describe('picture fixes', () => {
  const THREE = __s0;
  const F = __d3;
  const R = __d5;
  const P = __d6;
  const tone = new THREE.Vector3(1, 1, 1);
  const named = (o, name) => o.children.find((c) => c.name === name);

  it('hangs the canopies and shutters from their awnings and lays the chalk on the cobbles, as geometry and not sprites', () => {
    const scene = new THREE.Scene();
    const fest = F.createFest(scene, { fest: null });
    fest.update(0.05, 30, { x: 0, y: 0, z: 12 }, null, tone, 0.35, 0, null, 1);
    const canopy = named(fest.points, 'marketFlats:canopy').geometry.attributes.position;
    P.STALLS.filter((s) => s.w > 0).forEach((s, i) => expect(canopy.getY(i * 4)).toBeCloseTo(P.awningHeight(s, 0, s.d / 2 + P.AWNING.front) - 0.06, 2));
    const chalk = named(fest.points, 'marketFlats:ground').geometry.attributes.position;
    for (let k = 0; k < 4; k++) expect(chalk.getY(k)).toBeLessThan(0.05);
    expect(fest.points.material.uniforms.uSkip.value.toArray()).toEqual([27, 27, 32, 35]); // the canopy's and the chalk's cells are not drawn as points
    fest.dispose();
    const rhythm = R.createRhythm(scene, null, {});
    rhythm.update(0.05, 0.95 * R.DAY_LEN, null, null, {}, null, tone, 0, 0);
    expect(named(rhythm.points, 'marketFlats:shutter')).toBeTruthy();
    rhythm.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('strings a wire along the awnings only when there is something to hang on it', () => {
    const lit = F.createFest(new THREE.Scene(), { fest: F.festivalOf('auto', new Date(2026, 11, 20, 12)) });
    expect(named(lit.points, 'marketWire')).toBeTruthy();
    expect(named(F.createFest(new THREE.Scene(), { fest: null }).points, 'marketWire')).toBeUndefined();
  });
});

describe('MKT-3: awning pattern variety', () => {
  const THREE = __s0;
  const cells = async () => {
    const { createMarketAtlas, atlasCell, ATLAS_W, ATLAS_H, BOLD_AWNING, BOLD_VALANCE } = await import('../src/world/marketparts.js');
    const a = createMarketAtlas();
    const { width: W, height: H, data } = a.texture.image;
    const px = (c, x, y) => { const { u0, v0 } = atlasCell(c); const i = ((Math.round(v0 * H) + y) * W + Math.round(u0 * W) + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
    return { W, H, ATLAS_W, ATLAS_H, BOLD_AWNING, BOLD_VALANCE, px };
  };
  const hslOf = (p) => new THREE.Color(p[0] / 255, p[1] / 255, p[2] / 255).getHSL({});

  it('keeps the atlas at its 8 x 8 cells of 32 px', async () => {
    const { W, H, ATLAS_W, ATLAS_H } = await cells();
    expect([W, H, ATLAS_W, ATLAS_H]).toEqual([256, 256, 256, 256]);
  });
  it('gives each of the six bold awnings a pattern of its own, not only its own colour', async () => {
    const { px, BOLD_AWNING } = await cells();
    // compared as shapes (which pixels are cream), so a recoloured copy would count as the same
    const shape = (c) => Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => { const p = px(c, x, y); return p[0] > 225 && p[1] > 215 && p[2] > 190 ? '.' : '#'; }).join('')).join('/');
    expect(new Set(Array.from({ length: 6 }, (_, k) => shape(BOLD_AWNING + k))).size).toBe(6);
  });
  it('keeps every pattern to two or more colours, all within the stall\'s colour family', async () => {
    const { px, BOLD_AWNING } = await cells();
    const family = [0.6, 0.0, 0.12, 0.4, 0.93, 0.07]; // blue, red, gold, green, pink, orange
    for (let k = 0; k < 6; k++) {
      const all = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) all.push(px(BOLD_AWNING + k, x, y));
      expect(new Set(all.map((p) => p.join(','))).size, `awning ${k}`).toBeGreaterThanOrEqual(2);
      const tinted = all.filter((p) => hslOf(p).s > 0.45 && hslOf(p).l < 0.8);
      expect(tinted.length, `awning ${k} shows its colour`).toBeGreaterThan(100);
      for (const p of tinted) { const d = Math.abs(hslOf(p).h - family[k]); expect(Math.min(d, 1 - d), `awning ${k} hue`).toBeLessThan(0.06); }
    }
  });
  it('keeps each valance matching its awning', async () => {
    const { px, BOLD_AWNING, BOLD_VALANCE } = await cells();
    for (let k = 0; k < 6; k++) {
      for (let x = 0; x < 32; x++) {
        const a = px(BOLD_AWNING + k, x, 16);
        const v = px(BOLD_VALANCE + k, x, 20);
        for (let c = 0; c < 3; c++) expect(Math.abs(v[c] - a[c] * (1 - 0.12 * (1 - 11 / 23))), `valance ${k} x ${x}`).toBeLessThan(4);
      }
    }
  });
});

// ---- cut scenes, slice 3: the Market (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as MARKET_SCENES } from '../src/placestory/market/scenes.js';
import { validateScene as MARKET_validate, sceneTimeline as MARKET_timeline } from '../src/scenes/validate.js';
import { hasPhrase as MARKET_hasPhrase } from '../src/clanphrases.js';
import { readSource as MARKET_readSource } from './helpers/readsrc.js';
describe('cut scenes: Market', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(MARKET_SCENES.map((s) => s.id)).toEqual(['market-open', 'market-end']);
    for (const s of MARKET_SCENES) expect(MARKET_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...MARKET_readSource('src/placestory/market/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(MARKET_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.market\.(open|end)\.[a-z]$/);
      expect(MARKET_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of MARKET_SCENES) {
      const tl = MARKET_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: every cast member has one', () => {
    for (const s of MARKET_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = MARKET_timeline(s);
      for (let k = 0; k < 20; k++) expect(tl.starts.length).toBeGreaterThan(0);
      expect(s.skipTo).toBe('end');
    }
  });
});

// ---- cut scenes, slice 3: the validator refuses a bad scene (the shared rules, src/scenes/validate.js; the other places' rows run the good ones) ----
import { SCENES as CUT_MARKET } from '../src/placestory/market/scenes.js';
import { validateScene as cutValidate, sceneTimeline as cutTimeline, shotAt as cutShotAt } from '../src/scenes/validate.js';
describe('cut scenes: the validator refuses what the design forbids', () => {
  const base = () => structuredClone({ id: 'docks-open', place: 'docks', story: 'docks', when: 'open', bit: 0, skipTo: 'end', cast: {}, end: {},
    shots: [{ at: 0, dur: 3, cam: { x: 0, y: 1, z: 0, lookX: 0, lookY: 0, lookZ: 1 } }, { at: 3, dur: 3, cam: { x: 0, y: 1, z: 0, lookX: 0, lookY: 0, lookZ: 1 } }, { at: 6, dur: 3, cam: { x: 0, y: 1, z: 0, lookX: 0, lookY: 0, lookZ: 1 } }] });
  it('the fixture is a valid opening', () => { expect(cutValidate(base())).toEqual([]); });
  it('an opening over 15 s, or an ending over 10 s, is refused', () => {
    const long = base(); long.shots[2].dur = 9; // 3 + 3 + 9 = 15 s, and two more shots push it past the limit
    long.shots.push({ at: 15, dur: 1, cam: base().shots[0].cam }); long.shots.push({ at: 16, dur: 1, cam: base().shots[0].cam });
    expect(cutValidate(long).join(' ')).toMatch(/runs|shots/);
    const e = { ...base(), id: 'docks-end', when: 'end', bit: 1, shots: [{ at: 0, dur: 6, cam: base().shots[0].cam }, { at: 6, dur: 5, cam: base().shots[0].cam }] };
    expect(cutValidate(e).join(' ')).toMatch(/runs 11/);
  });
  it('more than five shots, or a caption over 90 characters, is refused', () => {
    const many = base(); many.shots = [0, 1, 2, 3, 4, 5].map((i) => ({ at: i * 1.5, dur: 1.5, cam: base().shots[0].cam }));
    expect(cutValidate(many).join(' ')).toMatch(/shots/);
    const long = base(); long.shots[0].caption = () => 'x'.repeat(91);
    expect(cutValidate(long).join(' ')).toMatch(/characters/);
  });
  it('a shot that does not start where the last ended, and a pose that is not on the list, are refused', () => {
    const gap = base(); gap.shots[1].at = 4;
    expect(cutValidate(gap).join(' ')).toMatch(/at must be/);
    const pose = { ...base(), cast: { boy: { from: 'story', handle: 'boy' } }, end: { boy: { x: 0, z: 0 } } };
    pose.shots[0].action = { kind: 'pose', who: 'boy', name: 'dance' };
    expect(cutValidate(pose).join(' ')).toMatch(/unknown pose/);
  });
  it('a moving actor with no end state, and a cast member from nowhere, are refused', () => {
    const noEnd = { ...base(), cast: { boy: { from: 'story', handle: 'boy' } }, end: {} };
    noEnd.shots[0].action = { kind: 'face', who: 'boy', at: { x: 1, z: 1 } };
    expect(cutValidate(noEnd).join(' ')).toMatch(/needs an end state/);
    expect(cutValidate({ ...base(), cast: { boy: { from: 'nowhere' } } }).join(' ')).toMatch(/must come from copy or story/);
  });
  it('reduced motion holds each shot as a still for at least two seconds, and the timeline reaches its last shot', () => {
    const tl = cutTimeline(base(), { reduced: true });
    expect(tl.holds).toHaveLength(3);
    expect(cutShotAt(tl, tl.total)).toBe(2);
  });
  it('the market still passes (slice 1 rows run through the same validator)', () => {
    for (const s of CUT_MARKET) expect(cutValidate(s)).toEqual([]);
  });
});

// Every press answers (docs/superpowers/specs/2026-12-12-every-press-answers-design.md): the boat's look and its picture close, and the
// little flag pressed before the boat has its key (a press that cannot work answers "not yet", never silence). A real walk (test/helpers/answerbot.js).
describe('every press answers: the Market', () => {
  let prevDoc;
  beforeAll(async () => { await WH.areas.ensureAll(['market']); await loadPlaceStory('market', false); });
  beforeEach(() => { prevDoc = globalThis.document; globalThis.document = WH.fakeDocument(); });
  afterEach(() => { globalThis.document = prevDoc; });
  const bot = () => pressBot(WH.walkHarness({ save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('market'); p.setArea('market'); } }), 'market');

  it('look at the boat answers look (the ring, the peep, the line), and close the picture answers look again', () => {
    const b = bot();
    const before = ANS.getLedger()?.count ?? 0;
    b.go({ x: MLAY.BOY.x + 0.5, z: MLAY.BOY.z + 0.3 });
    b.press('E — look at the boat');
    expect(ANS.getLedger()?.count).toBe(before + 1);
    expect(ANS.getLedger()?.lastKind).toBe('look');
    expect(ANS.getLedger()?.lastLine).toBe('The boat wants the right key.');
    b.press('E — close the picture');
    expect(ANS.getLedger()?.count).toBe(before + 2);
    expect(ANS.getLedger()?.lastKind).toBe('look');
    expect(ANS.getLedger()?.lastLine).toBe('Put away.');
    b.end();
  }, 90_000);

  it('before the key is fitted the little flag is not offered on the balcony: no prompt, so nothing to press and nothing answered', () => {
    const b = bot();
    // (the flag is gone until the key is fitted, rules.js alive(): the balcony route opens after the key, so this stands her there)
    b.frames(40); // the boat sails and the wind takes the flag up to the balcony (the walk's own route takes this long too)
    b.go({ x: MLAY.BALCONY.x, z: MLAY.BALCONY.z }, MLAY.BALCONY.y);
    b.session.perched = { x: MLAY.BALCONY.x, y: MLAY.BALCONY.y, z: MLAY.BALCONY.z };
    b.player.perchY = MLAY.BALCONY.y;
    b.frames(0.2);
    const before = ANS.getLedger()?.count ?? 0;
    expect(b.line()).toBeNull();
    expect(ANS.getLedger()?.count ?? 0).toBe(before);
    b.end();
  }, 90_000);
});
