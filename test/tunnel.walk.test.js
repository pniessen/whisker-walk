import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { setTele } from '../src/teleflag.js';
import { setTunnels } from '../src/tunnelflag.js';
import { teleLoad } from '../src/telehook.js';
import { diagnostics } from '../src/diagnostics.js';
import { mulberry32 } from '../src/rng.js';
import { setJobsForced } from '../src/jobs/jobflag.js';

// These tests are about the walk without place jobs (see test/telegates.walk.test.js, whose harness this shares).
setJobsForced(false);

// Secret tunnels: the whole walk through a tunnel and back (src/game/walk.js walkOn), headless, on a fixed day, with the timers faked.
const WALK_MS = 90_000;

beforeAll(async () => {
  setTele(true);
  setTunnels(true);
  await teleLoad();
  await areas.ensureAll(['park', 'gorge']);
});
beforeEach(() => {
  setTele(true);
  setTunnels(true);
  globalThis.document = fakeDocument();
  diagnostics.clear();
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-07T15:00:00Z') });
  const stream = mulberry32(20261207);
  vi.spyOn(Math, 'random').mockImplementation(() => stream());
});
afterEach(() => {
  delete globalThis.document;
  diagnostics.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
  setTele(null);
  setTunnels(null);
});

// In the Park, with the Gorge hers too (a tunnel is plugged until both places are hers).
function parkAndGorge(p) {
  p.setTutorialFirst('done');
  p.state.unlocked.areas.push('park', 'gorge');
  p.state.walks.park = 2;
  p.setArea('park');
}
const ends = (s) => { const out = []; s.scene.traverse((o) => { if (o.name === 'tunnelend') out.push(o); }); return out; };

describe('through a secret tunnel and back', () => {
  it('Park to Gorge: the dark crawl for 1 s, no toast, her out of the Gorge\'s end, the find written, 12 paws once', async () => {
    const walked = [];
    const h = walkHarness({ save: parkAndGorge, onWalkedOn: (l) => walked.push(l) });
    h.w.startWalk({});
    const s0 = h.getSession();
    expect(ends(s0)).toHaveLength(1);
    expect(ends(s0)[0].userData.awake).toBe(true);
    const points = h.progression.state.points;
    const going = h.w.walkOn({ via: 'tn-park' });
    expect(h.getSession()).toBeNull();
    expect(await going).toBe('walked');
    expect(h.overlay.innerHTML).toContain('tn-crawl');
    expect(h.overlay.classList.contains('hidden')).toBe(false);
    vi.advanceTimersByTime(999);
    expect(h.getSession()).toBeNull();
    vi.advanceTimersByTime(1);
    const s = h.getSession();
    expect(s.areaId).toBe('gorge');
    expect(s.arrivedVia).toBe('tn-gorge');
    expect(h.progression.state.journal.tngorgepark).toBe(1);
    expect(h.progression.state.points).toBeGreaterThanOrEqual(points + 12);
    const lines = walked.flat().concat(s.startLines ?? []).join(' ');
    expect(lines).not.toContain('undefined');
    expect(lines).not.toContain('gate');
    expect(ends(s)).toHaveLength(1); // the other end, awake
    // and back through the twin: counted again, no paws again
    const pointsMid = h.progression.state.points;
    expect(await h.w.walkOn({ via: 'tn-gorge' })).toBe('walked');
    vi.advanceTimersByTime(1000);
    expect(h.getSession().areaId).toBe('park');
    expect(h.progression.state.journal.tngorgepark).toBe(2);
    expect(h.progression.state.points - pointsMid).toBeLessThan(12);
  }, WALK_MS);

  it('plugged: with the Gorge not hers the hole is drawn plugged, there is nothing to walk into', async () => {
    const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push('park'); p.state.walks.park = 2; p.setArea('park'); } });
    h.w.startWalk({});
    expect(ends(h.getSession())[0].userData.awake).toBe(false);
  });

  it('nothing without ?tunnels=1', async () => {
    setTunnels(false);
    const h = walkHarness({ save: parkAndGorge });
    h.w.startWalk({});
    expect(ends(h.getSession())).toHaveLength(0);
    expect(await h.w.walkOn({ via: 'tn-park' })).toBe('refused');
  });
});
