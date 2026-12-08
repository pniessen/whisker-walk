import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { GATE_MOMENT_MS } from '../src/gatecross.js';
import { forgetFlap, flapFound, DEN_FLAP } from '../src/world/denflap.js';
import { GARDEN_FLAP, GARDEN_SPAWN } from '../src/world/garden.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import { mulberry32 } from '../src/rng.js';

setJobsForced(true);
beforeAll(() => areas.ensureAll(['den', 'garden', 'neighborhood']));
beforeEach(() => {
  globalThis.document = fakeDocument();
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-06T15:00:00Z') });
  const stream = mulberry32(20261206);
  vi.spyOn(Math, 'random').mockImplementation(() => stream());
  forgetFlap();
});
afterEach(() => { delete globalThis.document; vi.useRealTimers(); vi.restoreAllMocks(); });

const save = (p) => {
  p.setTutorialFirst('done');
  p.state.customCats = [
    { id: 'mine1', name: 'Pip', personality: 'napper', look: { coat: 'cream', marks: 'seal', pattern: 'points', fur: 'fluffy', eyes: 'blue', size: 1 } },
    { id: 'mine2', name: 'Mochi', personality: 'chaser', look: { coat: 'black', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'gold', size: 1 } },
  ];
  p.state.equipped.custom = 'mine1';
};

describe('the Secret Garden walks', () => {
  it('goes den -> garden -> den through the flaps, never touching the saved area or the walk counts', async () => {
    const h = walkHarness({ save });
    const before = { ...h.progression.state.walks };
    const area = h.progression.state.area;
    h.w.startWalk({ areaOverride: 'den' });
    let s = h.getSession();
    expect(s.areaId).toBe('den');
    // far from the flap: nothing happens
    s.areaLife.update(0.016, 1, { x: 0, z: 4 });
    expect(h.getSession()).toBe(s);
    // at the flap: she goes through
    s.areaLife.update(0.016, 1, { x: DEN_FLAP.x + 0.3, z: DEN_FLAP.z });
    expect(h.getSession()).toBeNull();
    expect(h.overlay.innerHTML).toContain('Off to the Secret Garden!');
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    s = h.getSession();
    expect(s.areaId).toBe('garden');
    expect(flapFound()).toBe(true);
    expect(h.progression.state.area).toBe(area);
    expect(s.cat.position.x).toBeCloseTo(GARDEN_SPAWN.x, 1);
    // her other cats, and not the one she walks
    expect(s.denCats.list.map((c) => c.name).sort()).toEqual(expect.arrayContaining(['Mochi']));
    expect(s.denCats.list.map((c) => c.name)).not.toContain('Pip');
    s.areaLife.update(0.016, 1, { x: GARDEN_FLAP.x + 0.2, z: GARDEN_FLAP.z });
    expect(h.getSession()).toBeNull();
    expect(h.overlay.innerHTML).toContain('Off to Your Den!');
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    expect(h.getSession().areaId).toBe('den');
    expect(h.progression.state.walks).toEqual({ ...before, den: 1 }); // the den walk she left banked; the garden counts nothing and adds no key
    expect(Object.hasOwn(h.progression.state.walks, 'garden')).toBe(false);
  }, 90_000);
});
