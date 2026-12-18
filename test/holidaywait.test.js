// (The place is the Seaside: it has no place story, so a loaded place starts in the same tick; the Park's story chunk is its own wait.)
// A holiday decor chunk that never arrives must not hold a walk (H8): the walk waits for it at most 4 s, then starts without it.
// (The chunk is the lazy holidayfinds file; here its import never settles, as a hung fetch would.)
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { createAreaLoader } from '../src/game/areaload.js';
import { lifecycle, controlledLoader, fakeEl } from './helpers/walklife.js';
import { setJobsForced } from '../src/jobs/jobflag.js';

// These tests are about the walk without place jobs, so the jobs switch is off here (it is on by default, and a first walk in a place then waits for the jobs' own
// download). The same walk machinery with jobs on: test/jobswalklife.test.js.
setJobsForced(false);

vi.mock('../src/world/holidayfinds.js', () => new Promise(() => {}));

beforeAll(async () => { await createAreaLoader().ensureAll(['seaside']); });
afterEach(() => { delete globalThis.document; vi.restoreAllMocks(); vi.useRealTimers(); });
const clock = (iso) => {
  globalThis.document = { body: fakeEl(), createElement: fakeEl, getElementById: () => null, addEventListener() {}, removeEventListener() {} };
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(iso) });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
};

describe('a decor chunk that hangs', () => {
  it('in a window, a place already here starts after 4 s without the decor', async () => {
    clock('2026-12-05T15:00:00');
    const { areas } = controlledLoader();
    await areas.ensure('seaside');
    const life = lifecycle({ areas, settings: { holidayDecor: 'auto' } });
    const p = life.w.startWalkWhenReady({ areaOverride: 'seaside' });
    await vi.advanceTimersByTimeAsync(3900);
    expect(life.getSession()).toBe(null); // still waiting for the chunk
    await vi.advanceTimersByTimeAsync(200);
    expect(await p).toBe('started');
    expect(life.getSession()?.areaId).toBe('seaside');
    life.w.endWalk();
  });
  it('outside every window the walk never waits for it (same tick)', async () => {
    clock('2026-07-05T15:00:00');
    const { areas } = controlledLoader();
    await areas.ensure('seaside');
    const life = lifecycle({ areas, settings: { holidayDecor: 'auto' } });
    const p = life.w.startWalkWhenReady({ areaOverride: 'seaside' });
    expect(life.getSession()?.areaId).toBe('seaside');
    expect(await p).toBe('started');
    life.w.endWalk();
  });
  // Any listed holiday can be the Settings pick (the list follows holidays.js): none but Off may keep the chunk away.
  it('in a window, a pick of another holiday still loads the decor', async () => {
    clock('2026-12-05T15:00:00');
    const { areas } = controlledLoader();
    await areas.ensure('seaside');
    const life = lifecycle({ areas, settings: { holidayDecor: 'harvest' } });
    const p = life.w.startWalkWhenReady({ areaOverride: 'seaside' });
    expect(life.getSession()).toBe(null); // waiting for the chunk, as with Automatic
    await vi.advanceTimersByTimeAsync(4100);
    expect(await p).toBe('started');
    life.w.endWalk();
  });
  it('with the decor Off the walk never waits for it either', async () => {
    clock('2026-12-05T15:00:00');
    const { areas } = controlledLoader();
    await areas.ensure('seaside');
    const life = lifecycle({ areas, settings: { holidayDecor: 'off' } });
    const p = life.w.startWalkWhenReady({ areaOverride: 'seaside' });
    expect(life.getSession()?.areaId).toBe('seaside');
    expect(await p).toBe('started');
    life.w.endWalk();
  });
});
