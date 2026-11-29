// The Old House, beauty pass 39: the hall hamster is larger, with a pale belly and a pink nose, in a higher wheel. Numbers only.
import { describe, it, expect, vi } from 'vitest';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); return { voice, n: createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }) }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const inHall = { x: -1, y: 0, z: 4 };
const by = (m, k) => m.n.slots.find((s) => s.kind === k);

describe('pass 39 hamster', () => {
  it('about 1.5 times larger, with a belly and a nose; pool grew by two', () => {
    const plan = nooksPlan(0), sz = (k) => plan.find((s) => s.kind === k).size;
    expect(sz('hamBody')).toBeGreaterThanOrEqual(0.17 * 1.7); expect(sz('hamHead')).toBeGreaterThanOrEqual(0.11 * 1.45);
    for (const k of ['hamBelly', 'hamNose']) expect(plan.find((s) => s.kind === k).hard, k).toBeGreaterThan(0);
    expect(plan.filter((s) => /^ham/.test(s.kind)).length).toBe(16); expect(VX.nooks.high).toBeGreaterThanOrEqual(384); expect(VX.nooks.low).toBeGreaterThanOrEqual(304);
    for (const [r, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) expect(nooksPlan(r).length).toBeLessThanOrEqual(VX.nooks[name]);
  });
  it('the belly sits below the body and the nose in front of the head; the wheel clears the shelf lip', () => {
    const m = mk(); run(m.n, 4, inHall);
    expect(by(m, 'hamBelly').f.y).toBeLessThan(by(m, 'hamBody').f.y);
    expect(by(m, 'hamNose').f.z).toBeLessThan(by(m, 'hamHead').f.z);
    const ring = m.n.slots.filter((s) => s.kind === 'hamRing'), low = Math.min(...ring.map((s) => s.f.y)); expect(low).toBeGreaterThan(NOOKS.ham.y + 0.06);
  });
  it('still under reduced motion and none on lite; identical at any hour', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 5, inHall); return m.voice.nooks.map((s) => [s.on, s.x, s.y, s.z, s.size].join()); };
    expect(snap(7, 1)).toEqual(snap(23, 50));
    const l = mk({ lite: true }); run(l.n, 3, inHall); expect(l.n.slots.filter((s) => /^ham/.test(s.kind) && s.f.on > 0).length).toBe(0);
  });
});
