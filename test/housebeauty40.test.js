// The Old House, beauty pass 40: a lava lamp on the kids' desk. Numbers only.
import { describe, it, expect, vi } from 'vitest';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); return { voice, n: createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }) }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const inKids = { x: 42, y: NOOKS.lamp.y - 0.8, z: 9 };
const lamp = (m) => m.n.slots.filter((s) => /^lamp/.test(s.kind));

describe('pass 40 lava lamp', () => {
  it('seven slots on high, six on low, none on lite; pool fits', () => {
    const c = (r) => nooksPlan(r).filter((s) => /^lamp/.test(s.kind)).length;
    expect([c(0), c(1), c(2)]).toEqual([7, 6, 0]);
    for (const [r, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) expect(nooksPlan(r).length).toBeLessThanOrEqual(VX.nooks[name]);
  });
  it('the blobs rise and sink inside the column while she is in the kids room; off when away', () => {
    const m = mk(); const ys = []; for (let i = 0; i < 40; i++) { run(m.n, 1, inKids); ys.push(lamp(m).filter((s) => s.kind === 'lampBlob').map((s) => s.f.y)); }
    const base = lamp(m).find((s) => s.kind === 'lampBase').f.y, cap = lamp(m).find((s) => s.kind === 'lampCap').f.y;
    const all = ys.flat(); expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.15); expect(Math.min(...all)).toBeGreaterThan(base); expect(Math.max(...all)).toBeLessThan(cap);
    const far = mk(); run(far.n, 3, { x: 0, y: 0, z: 0 }); expect(lamp(far).filter((s) => s.f.on > 0).length).toBe(0);
  });
  it('still under reduced motion at any hour; none on lite', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); run(m.n, 5, inKids); return m.voice.nooks.map((s) => [s.on, s.x, s.y, s.z, s.size].join()); };
    expect(snap(7, 1)).toEqual(snap(23, 50));
    const l = mk({ lite: true }); run(l.n, 3, inKids); expect(lamp(l).filter((s) => s.f.on > 0).length).toBe(0);
  });
});
