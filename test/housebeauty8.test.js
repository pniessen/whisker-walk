// The Old House, beauty pass 8: the house answers her voice and moves. One pooled Points and a few soft notes; points and numbers only.
import { describe, it, expect, vi } from 'vitest';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const V = await import('../src/world/housevoice.js');
const mk = (o = {}) => { const said = []; const audio = { isMuted: () => false, musicBoxNote: (f) => said.push(['note', f]), playTune: () => said.push(['tune']), creak: () => said.push(['creak']), tick: () => said.push(['tick']) };
  const v = V.createHouseVoice({ audio, ...o }); return { v, said }; };
const run = (v, secs, cat, session = null) => { for (let i = 0; i < secs * 30; i++) v.step(1 / 30, cat, session, { x: 0, z: 1 }); };
const quiet = () => ({ pounceTime: 0, wasZooming: false });
const parlour = { x: 9.0, y: 0, z: 6.2 }; const hall = { x: 0, y: 0, z: 6 }; const bed = { x: -5, y: 2.4, z: -12 };
describe('pass 8', () => {
  it('meow near the music box: motes swirl, a glint, two bell notes; 1.5 s cooldown', () => {
    const { v, said } = mk(); v.meow(); run(v, 0.2, parlour, quiet()); expect(v.live()).toBeGreaterThan(4); expect(v.state.answered).toContain('box');
    v.meow(); run(v, 0.2, parlour, quiet()); expect(v.state.counts.meow).toBe(1);
    run(v, 1.5, parlour, quiet()); expect(said.filter((s) => s[0] === 'note').length).toBe(2);
    v.meow(); run(v, 0.1, parlour, quiet()); expect(v.state.counts.meow).toBe(2);
  });
  it('the nearest two answer; far from all, a floorboard creaks back', () => {
    const a = mk(); a.v.meow(); run(a.v, 2, hall, quiet()); expect(a.v.state.answered).toContain('clock'); expect(a.v.state.answered.length).toBeLessThanOrEqual(2);
    const b = mk(); b.v.meow(); run(b.v, 2, { x: -40, y: 0, z: 40 }, quiet()); expect(b.v.state.answered).toEqual([]); expect(b.said).toEqual([['creak']]);
    const w = mk(); w.v.meow(); run(w.v, 2.5, bed, quiet()); expect(w.v.state.answered).toContain('wardrobe'); expect(w.said.some((s) => s[0] === 'creak')).toBe(true);
  });
  it('landing puffs dust; on a rug, at the piano, by a lamp each add their own', () => {
    const plain = mk(); plain.v.land(); run(plain.v, 0.3, { x: 0, y: 0, z: 10 }, quiet()); const n0 = plain.v.live(); expect(n0).toBeGreaterThan(3);
    expect(V.onRug(11.2, 0, 7.0)).toBe(true); expect(V.onRug(-40, 0, 40)).toBe(false);
    const piano = mk(); piano.v.land(); run(piano.v, 0.5, { x: 8.7, y: 0.75, z: 11.0 }, quiet()); expect(piano.said.filter((s) => s[0] === 'note').length).toBe(1);
    const lamp = mk(); lamp.v.land(); run(lamp.v, 0.5, { x: -2.5, y: 0, z: 10.4 }, quiet()); expect(lamp.said.some((s) => s[0] === 'tick')).toBe(true);
    const pt = mk(); run(pt.v, 0.1, hall, quiet()); run(pt.v, 0.3, hall, { pounceTime: 0.2, wasZooming: false }); expect(pt.v.state.counts.land).toBe(1);
  });
  it('zoomies leave a wake', () => { const { v } = mk(); run(v, 1, hall, { pounceTime: 0, wasZooming: true }); expect(v.state.counts.zoom).toBe(1); expect(v.live()).toBeGreaterThan(2); });
  it('reduced motion: sounds only, no points', () => { const { v, said } = mk({ reducedMotion: true }); v.meow(); run(v, 2, parlour, quiet()); expect(v.live()).toBe(0); expect(said.length).toBeGreaterThan(1); });
  it('muted: nothing sounds; lite has fewer points than low, low than high', () => {
    const m = mk(); m.v = V.createHouseVoice({ audio: { isMuted: () => true, musicBoxNote: () => m.said.push(1), creak: () => m.said.push(1) } }); m.v.meow(); run(m.v, 2, parlour, quiet()); expect(m.said).toEqual([]);
    expect(V.VX.n.lite).toBeLessThan(V.VX.n.low); expect(V.VX.n.low).toBeLessThan(V.VX.n.high);
  });
  it('every spot sits in the plan', () => { for (const k of ['box', 'clock', 'wardrobe', 'piano']) expect(Number.isFinite(V.SPOTS[k].x + V.SPOTS[k].y + V.SPOTS[k].z)).toBe(true); expect(V.SPOTS.seats.length).toBeGreaterThan(2); expect(V.SPOTS.lamps.length).toBeGreaterThan(5); expect(V.WINDOWS.length).toBeGreaterThan(5); });
});
