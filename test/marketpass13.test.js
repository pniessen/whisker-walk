// Market beauty pass 13: the sound of the square and the people's faces (src/world/marketstreet.js in pass 11's pooled Points through
// marketfest.js; marketrhythm.js's faces, psst and flutter; marketsound.js's beds, toll and capBeds). Nothing here reads the clock: every
// case is run with the system clock forced to 12:00, 22:00 and 24 Dec and must give the same answer (the CI runner is UTC and may run at any hour).
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const F = await import('../src/world/marketfest.js');
const S = await import('../src/world/marketstreet.js');
const R = await import('../src/world/marketrhythm.js');
const P = await import('../src/world/marketplan.js');
const SND = await import('../src/world/marketsound.js');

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
    expect(scene.children.length).toBe(1);
    expect(r.points.geometry.attributes.position.count).toBe(F.FEST_COUNT);
    expect(R.ROWS).toBe(5);
    for (const c of Object.values(S.SCELLS)) { expect(c).toBeGreaterThanOrEqual(32); expect(c).toBeLessThan(R.COLS * R.ROWS); }
    r.dispose(); r.dispose();
    expect(scene.children.length).toBe(0);
    expect(make({ tier: { rung: 3 } }).r).toBe(null);
    expect(make({ tier: { rung: 4 } }).r).toBe(null);
  });
  it('reads no clock and no Math.random in its new file', () => {
    const src = readFileSync(new URL('../src/world/marketstreet.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|new Date|Date\.now|performance\.now/);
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
  it('the guarded stall\'s own state is read, never written', () => {
    const src = readFileSync(new URL('../src/world/marketrhythm.js', import.meta.url), 'utf8');
    const m = src.match(/function psstTo[\s\S]*?\n  }\n/)[0];
    expect(m).not.toMatch(/st\.(treatOut|facing|cooing|shooT|watching|bubble)\s*=[^=]/);
  });
  it('the flutter tells every ground pigeon (nothing under reduced motion)', () => {
    const r = R.createRhythm(new THREE.Scene(), { keepers: {} }, { season: 'autumn' });
    expect(r.flutter()).toBeGreaterThan(0);
    expect(r.state.pg.every((p) => p.fl > 0)).toBe(true);
    expect(R.createRhythm(new THREE.Scene(), { keepers: {} }, { season: 'autumn', reducedMotion: true }).flutter()).toBe(0);
  });
});
