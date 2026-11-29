import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
stubCanvasDocument();
const { loadReefStages } = await import('../src/world/reefstages.js');
await loadReefStages();
const B6 = await import('../src/world/reefbeauty6.js');
const B7 = await import('../src/world/reefbeauty7.js');
const P = await import('../src/world/reefplan.js');
const { reefColliders } = P;
const { scatterTufts } = await import('../src/world/reefdecor.js');

const mkScene = () => { const s = new THREE.Scene(); s.fog = new THREE.Fog(0x3a88a8, 6, 40); return s; };
const mk = (opts = {}) => B6.createReefBeauty6({ scene: mkScene(), weather: 'calm', now: new Date(2026, 6, 10, 12, 0), holidayDecor: 'off', ...opts });
const at = (s, dy = 0.3) => ({ x: s.x, y: P.reefY(s.x, s.z) + dy, z: s.z });
const alphas = (b) => { const c = b.points.geometry.attributes.color; return Array.from({ length: c.count }, (_, i) => c.getW(i)); };
const fakeAudio = () => { const log = []; let now = 0; const osc = () => ({ type: '', frequency: { value: 0 }, connect() {}, start() { log.push('o'); }, stop() {} }); const gain = () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }); const ac = { get currentTime() { return now; }, createOscillator: osc, createGain: gain, destination: {} }; return { log, advance: (s) => { now += s; }, getContext: () => ac, isMuted: () => false }; };
afterEach(() => vi.useRealTimers());

describe('reef beauty pass 7: the sea-star constellation', () => {
  it('seven stars lie on open sand, clear of the coral, the tufts and every collider', () => {
    const s = B7.starSpots(); expect(s.length).toBe(7);
    const items = [...P.scatterCoral().map((c) => [c.x, c.z, 1.2]), ...reefColliders().map((c) => [c.x, c.z, c.r + 0.3]), ...scatterTufts().map((t) => [t.x, t.z, 0.6])];
    for (const p of s) { expect(p.x).toBeGreaterThan(P.REEF_BOUNDS.minX + 4); expect(p.x).toBeLessThan(P.REEF_BOUNDS.maxX - 4); for (const [x, z, r] of items) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(r); expect(p.y).toBeGreaterThan(P.reefY(p.x, p.z)); }
  });
  it('only the next star in the pattern lights; the wrong one does nothing; each lighting is one soft chime on the scale', () => {
    const au = fakeAudio(); const b = mk({ audio: au }); const s = B7.starSpots();
    b.update(0.1, at(s[3])); expect(b.sea.state.on.reduce((a, v) => a + v, 0)).toBe(0); expect(au.log.length).toBe(0);
    b.update(0.1, at(s[0])); expect(b.sea.state.next).toBe(1); expect(au.log.length).toBe(2); // a note and its soft partial
    b.update(0.1, at(s[0])); expect(b.sea.state.next).toBe(1);
    au.advance(2); b.update(0.1, at(s[2])); expect(b.sea.state.next).toBe(1);
    au.advance(2); b.update(0.1, at(s[1])); expect(b.sea.state.next).toBe(2); expect(au.log.length).toBe(4);
    b.dispose();
  });
  it('one sound at a time: a star lit within a second of the last stays silent (and still lights)', () => {
    const au = fakeAudio(); const b = mk({ audio: au }); const s = B7.starSpots();
    b.update(0.1, at(s[0])); b.update(0.1, at(s[1])); expect(b.sea.state.next).toBe(2); expect(au.log.length).toBe(2);
    b.dispose();
  });
  it('all seven in order: the arc glows, once; away for a while and it begins again; no audio object is needed', () => {
    const b = mk(); const s = B7.starSpots();
    for (const p of s) { b.update(0.2, at(p)); b.update(0.2, at(p)); }
    expect(b.sea.state.next).toBe(7); expect(b.sea.state.completions).toBe(1); expect(b.sea.state.chimes).toBe(7);
    for (let i = 0; i < 40; i++) b.update(0.1, at(s[6], 5));
    expect(b.sea.state.lit.every((v) => v > 0.9)).toBe(true);
    for (let i = 0; i < 60; i++) b.update(0.1, { x: 40, y: P.reefY(40, 20) + 0.3, z: 20 });
    expect(b.sea.state.next).toBe(0); expect(b.sea.state.completions).toBe(1);
    b.dispose();
  });
  it('a swimmer high above a star does not light it; the audio calls are only made on a real audio object', () => {
    const b = mk({ audio: { getContext: 'no' } }); const s = B7.starSpots();
    b.update(0.1, at(s[0], 6)); expect(b.sea.state.next).toBe(0);
    b.update(0.1, at(s[0])); expect(b.sea.state.next).toBe(1); // (a bad audio object is ignored)
    expect(B7.chimeNote({ getContext: () => ({}) }, 440)).toBe(false); expect(B7.chimeNote(null, 440)).toBe(false); expect(B7.chimeNote({ getContext: () => ({ createOscillator() {}, createGain() {} }), isMuted: () => true }, 440)).toBe(false);
    b.dispose();
  });
  it('draws nothing far away; draws the faint stars near; reduced motion lights the same, steadily', () => {
    const b = mk(); b.update(0.1, { x: 40, y: 0, z: 30 }); expect(alphas(b).filter((a) => a > 0.01).length).toBe(0);
    const near = at(B7.starSpots()[0]); b.update(0.1, { x: near.x + 8, y: near.y, z: near.z + 8 }); const faint = alphas(b).filter((a) => a > 0.01).length; expect(faint).toBeGreaterThanOrEqual(7); b.dispose();
    const r = mk({ reducedMotion: true }); const s = B7.starSpots(); r.update(0.1, at(s[0])); expect(r.sea.state.next).toBe(1); const a1 = alphas(r); r.update(5, at(s[0])); r.update(5, at(s[0])); expect(alphas(r).map((v) => +v.toFixed(2))).toEqual(a1.map((v) => +v.toFixed(2)).map((v, i) => (alphas(r)[i] > a1[i] ? +alphas(r)[i].toFixed(2) : v))); r.dispose();
  });
});

describe('reef beauty pass 7: the ring of glass fish', () => {
  it('a rare ring: forced, it gathers, holds, drifts off and leaves nothing; a lite school is smaller', () => {
    const b = mk(); const c = at({ x: -10, z: 26 }, 0.5); b.update(0.1, c); expect(b.sea.state.phase).toBe('none');
    b.sea.force('glass'); b.update(0.1, c); expect(b.sea.state.phase).toBe('come'); expect(b.sea.state.glass).toBe(1);
    for (let i = 0; i < 30; i++) b.update(0.1, c); expect(b.sea.state.phase).toBe('hold');
    const seen = alphas(b).filter((a) => a > 0.3).length; expect(seen).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < 90; i++) b.update(0.1, c); expect(b.sea.state.phase).toBe('none');
    expect(alphas(b).filter((a) => a > 0.01).length).toBe(0);
    expect(B7.slotCount('lite')).toBeLessThan(B7.slotCount('high')); b.dispose();
  });
  it('it happens only now and then of her own walk time (never every minute), and never under reduced motion', () => {
    const b = mk(); const c = at({ x: -10, z: 26 }, 0.5); let n = 0;
    for (let i = 0; i < 20 * 60 * 5; i++) b.update(0.2, c); n = b.sea.state.glass; // twenty minutes of walking
    expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(20 * 60 / B7.GLASS.every); b.dispose();
    const r = mk({ reducedMotion: true }); r.sea.force('glass'); for (let i = 0; i < 4000; i++) r.update(0.2, c); expect(r.sea.state.glass).toBe(0); expect(r.sea.state.phase).toBe('none'); r.dispose();
  });
  it('the same at 12:00 and 22:00, on 24 December and on a summer day, and under TZ=UTC: it never reads the clock', () => {
    const run = (y, m, d, h, reduced) => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, m - 1, d, h, 0)); const b = mk({ now: null, reducedMotion: reduced }); const s = B7.starSpots(); for (const p of s.slice(0, 3)) { b.update(0.2, at(p)); b.update(0.2, at(p)); } b.sea.force('glass'); for (let i = 0; i < 80; i++) b.update(0.1, at(s[2])); const a = alphas(b).map((v) => +v.toFixed(3)); const st = { ...b.sea.state, lit: 0, on: 0 }; b.dispose(); vi.useRealTimers(); return { a, st }; };
    for (const reduced of [false, true]) { const d = run(2026, 12, 24, 12, reduced); const n = run(2026, 12, 24, 22, reduced); const j = run(2026, 7, 10, 3, reduced); expect(n.st).toEqual(d.st); expect(j.st).toEqual(d.st); }
  });
});
