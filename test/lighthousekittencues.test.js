import { describe, it, expect, afterEach } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const L = await import('../src/world/lighthouseplan.js');
const C = await import('../src/world/lighthousecats.js');
const Q = await import('../src/world/lighthousecues.js');
const { setCuesForced } = await import('../src/cues.js');
const { lightRig } = await import('./helpers/lighthouselife.js');
const { route } = await import('./helpers/lighthousepath.js');

// The Lighthouse kitten errand with ?cues=1 (docs/guidance-audit-2026-12.md H2, H3, H5): call rings and a lit open door while the kitten follows,
// the mew from where the kitten is, the mother running to the gate on the offer. With the flag off none of it exists.

const visitsFor = (i) => [...Array(200).keys()].find((v) => C.kittenSpotIndex(undefined, v) === i);
const param = (v = 0) => ({ value: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(x) { this.value = x; } });
function fakeAudio() {
  const calls = { osc: 0, panners: 0, pans: [] };
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'running' };
  const mk = (extra = {}) => ({ connect(t) { return t; }, disconnect() {}, start() {}, stop() {}, ...extra });
  ctx.createGain = () => mk({ gain: param(1) });
  ctx.createStereoPanner = () => { calls.panners++; const p = param(0); calls.pans.push(p); return mk({ pan: p }); };
  ctx.createOscillator = () => { calls.osc++; return mk({ frequency: param(440), type: 'sine' }); };
  ctx.createBiquadFilter = () => mk({ type: 'lowpass', frequency: param(), Q: param() });
  ctx.createBuffer = (c, len) => ({ getChannelData: () => new Float32Array(len) });
  ctx.createBufferSource = () => mk({ buffer: null });
  const master = mk({});
  return { calls, audio: { getContext: () => ctx, getMaster: () => master, isMuted: () => false } };
}
const names = (scene) => { const out = []; scene.traverse((o) => { if (o.name) out.push(o.name); }); return out; };
let r;
const loaded = () => new Promise((res) => setTimeout(res, 100)); // the cue module is a lazy chunk
afterEach(() => { r?.dispose(); r = null; setCuesForced(null); });

function follow(rig, spot) {
  rig.step(0.2, { x: spot.x + 1.5, y: 0, z: spot.z });
  expect(rig.life.cats.interact()).toBe('found');
}

describe('with the flag off nothing is added', () => {
  it('has no rings, no lamp, no positional mew; the mother keeps her pace; the flat mew sounds as today', async () => {
    setCuesForced(false);
    const { audio, calls } = fakeAudio();
    r = lightRig({ visits: visitsFor(0), audio });
    await loaded();
    const s = r.life.cats.spot;
    r.step(0.3, { x: s.x + 5, y: 0, z: s.z }); // hears it
    expect(calls.panners).toBe(0);
    expect(calls.osc).toBeGreaterThan(0);
    follow(r, s);
    r.step(3, L.KEEPER_DOOR);
    expect(names(r.scene).filter((n) => /cue:|doorlamp/.test(n))).toEqual([]);
    // she offers at 7 m of the mother: she stays on her porch pace (x 27 west of the cottage door line, z between the two ends)
    const m = r.life.cats.meshes.mother;
    for (let i = 0; i < 40; i++) { r.step(0.25); expect(m.position.x).toBeCloseTo(L.KEEPER_PACE.a.x, 5); }
  });
});

describe('with ?cues=1', () => {
  it('the mew is panned toward the kitten (a positional voice), not the flat one', async () => {
    setCuesForced(true);
    const { audio, calls } = fakeAudio();
    r = lightRig({ visits: visitsFor(0), audio });
    await loaded();
    const s = r.life.cats.spot;
    r.step(0.3, { x: s.x + 6, y: 0, z: s.z });
    expect(calls.panners).toBeGreaterThanOrEqual(1);
    // facing -z (the camera's default view), the kitten is on her left (smaller x): a negative pan
    expect(calls.pans[0].value).toBeLessThan(0);
    const before = calls.panners;
    r.step(C.MEW_EVERY + 0.5);
    expect(calls.panners).toBeGreaterThan(before); // still every 6 s
  });
  it('shows call rings and a lit door at the cottage while the kitten follows, and the lamp stays lit once it is home', async () => {
    setCuesForced(true);
    const { audio } = fakeAudio();
    r = lightRig({ visits: visitsFor(2), audio });
    await loaded();
    const lampOf = () => r.scene.getObjectByName('lighthouse:doorlamp');
    const ringsOf = () => r.scene.getObjectByName('cue:rings');
    expect(lampOf().visible).toBe(false);
    follow(r, r.life.cats.spot);
    r.step(2, { x: r.life.cats.spot.x + 1.5, y: 0, z: r.life.cats.spot.z });
    expect(lampOf().visible).toBe(true);
    expect(ringsOf().visible).toBe(true);
    expect(ringsOf().position.x).toBeCloseTo(L.KEEPER_DOOR.x);
    expect(ringsOf().position.z).toBeCloseTo(L.KEEPER_DOOR.z);
    const sp = r.life.cats.spot;
    for (const p of route(L.lighthouseArea(), { x: sp.x + 1.5, z: sp.z }, L.KEEPER_DOOR)) r.step(0.4, p); // she walks home
    for (let i = 0; i < 80 && r.life.cats.state !== 'home'; i++) r.step(0.5);
    expect(r.life.cats.state).toBe('home');
    r.step(2);
    expect(lampOf().visible).toBe(true);
    expect(ringsOf().visible).toBe(false);
  });
  it('the mother runs to the gate and back once on the offer, the radius staying 7 m', async () => {
    setCuesForced(true);
    const { audio } = fakeAudio();
    r = lightRig({ visits: visitsFor(1), audio });
    await loaded();
    const m = r.life.cats.meshes.mother;
    r.step(1, { x: L.KEEPER_PACE.a.x + C.OFFER_R + 1, y: 6, z: L.KEEPER_PACE.a.z });
    expect(r.events.filter((e) => e.key === 'lighthouse-kitten-offer')).toHaveLength(0);
    r.step(0.2, { x: L.KEEPER_PACE.a.x + C.OFFER_R - 1, y: 6, z: L.KEEPER_PACE.a.z });
    expect(r.events.filter((e) => e.key === 'lighthouse-kitten-offer')).toHaveLength(1);
    let nearest = Infinity;
    for (let i = 0; i < Q.RUN_SECONDS * 4 + 8; i++) { r.step(0.25); nearest = Math.min(nearest, Math.hypot(m.position.x - Q.GATE.x, m.position.z - Q.GATE.z)); }
    expect(nearest).toBeLessThan(0.6);
    r.step(2);
    expect(Math.abs(m.position.x - L.KEEPER_PACE.a.x)).toBeLessThan(0.01); // back on her porch pace
    expect(r.events.filter((e) => e.key === 'lighthouse-kitten-offer')).toHaveLength(1);
  });
  it('the run never passes through the cottage (its three circles) and starts and ends at her spot', async () => {
    const from = L.KEEPER_PACE.b;
    for (let k = 0; k <= 1.0001; k += 0.02) {
      const p = Q.runPoint(from, k);
      for (const c of [{ x: -35.1, z: -7, r: 2.2 }, { x: -33, z: -7, r: 2.2 }, { x: -30.9, z: -7, r: 2.2 }]) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r - 0.05);
    }
    expect(Q.runPoint(from, 0)).toEqual({ x: from.x, z: from.z });
    expect(Q.runK(0.5)).toBe(1);
    expect(Q.runK(0)).toBe(0);
    expect(Q.runK(1)).toBe(0);
  });
});
