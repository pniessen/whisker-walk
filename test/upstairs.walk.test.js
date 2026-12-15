// The den's Upstairs on a real walk (?upstairs=1): den -> the landing -> (buy the Playroom) -> the Playroom -> the
// landing -> the den, through the doors, never touching the saved area or the walk counts. With the switch off the
// den's door takes her nowhere.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { GATE_MOMENT_MS } from '../src/gatecross.js';
import { DEN_UP_DOOR } from '../src/world/denupdoor.js';
import { UP_DOORS, UP_BOUNDS, UP_SPAWN, UP_STAIR } from '../src/world/upstairs.js';
import { PLAYROOM_EXIT, PLAYROOM_SPAWN } from '../src/world/playroom.js';
import { setUpstairsForced } from '../src/upstairsflag.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import { mulberry32 } from '../src/rng.js';
import { createLazyDenShop } from '../src/ui/denshoplazy.js';
import { CONFIRM_DELAY_MS } from '../src/ui/colonypanel.js';

setJobsForced(true);
beforeAll(() => areas.ensureAll(['den', 'upstairs', 'playroom']));
beforeEach(() => {
  globalThis.document = fakeDocument();
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-07T15:00:00Z') });
  const stream = mulberry32(20261207);
  vi.spyOn(Math, 'random').mockImplementation(() => stream());
});
afterEach(() => { setUpstairsForced(null); delete globalThis.document; vi.useRealTimers(); vi.restoreAllMocks(); });

const save = (p) => { p.setTutorialFirst('done'); p.state.points = 900; };
const atDoor = { x: UP_DOORS[0].x, z: UP_BOUNDS.minZ };

describe('the Upstairs walks', () => {
  it('goes up, buys the Playroom, walks in and back down', async () => {
    setUpstairsForced(true);
    const h = walkHarness({ save });
    const before = { ...h.progression.state.walks };
    const area = h.progression.state.area;
    h.w.startWalk({ areaOverride: 'den' });
    let s = h.getSession();
    s.areaLife.update(0.016, 1, { x: DEN_UP_DOOR.x, z: -8 });
    expect(h.getSession()).toBeNull();
    expect(h.overlay.innerHTML).toContain('Off to Upstairs!');
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    s = h.getSession();
    expect(s.areaId).toBe('upstairs');
    expect(s.cat.position.x).toBeCloseTo(UP_SPAWN.x, 1);
    // the first door is shut: walking into it does nothing; at it, she is asked
    s.areaLife.update(0.6, 2, atDoor);
    expect(h.getSession()).toBe(s);
    expect(s.areaLife.promptAt(atDoor)).toMatch(/800/);
    const purse = h.progression.state.points;
    expect(h.progression.buyDenItem('room1')).toBe(true); // (the card's Yes; the card itself is ui/confirmcard.js's)
    expect(h.progression.state.points).toBe(purse - 800);
    s.areaLife.update(0.6, 3, atDoor);
    expect(h.getSession()).toBeNull();
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    s = h.getSession();
    expect(s.areaId).toBe('playroom');
    expect(s.cat.position.z).toBeCloseTo(PLAYROOM_SPAWN.z, 1);
    s.areaLife.update(0.016, 4, { x: PLAYROOM_EXIT.x + 0.3, z: PLAYROOM_EXIT.z });
    expect(h.getSession()).toBeNull();
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    s = h.getSession();
    expect(s.areaId).toBe('upstairs');
    s.areaLife.update(0.016, 5, { x: UP_STAIR.x + 0.5, z: UP_STAIR.z });
    expect(h.getSession()).toBeNull();
    expect(h.overlay.innerHTML).toContain('Off to Your Den!');
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    expect(h.getSession().areaId).toBe('den');
    expect(h.progression.state.area).toBe(area);
    expect(h.progression.state.walks).toEqual({ ...before, den: 1 }); // only the den walk she left counts
    expect(h.progression.state.den.owned).toContain('room1');
  }, 90_000);

  it('buying through the door\'s Yes updates her paws and saves online once; a refused buy does neither', async () => {
    setUpstairsForced(true);
    const made = [];
    const create = globalThis.document.createElement;
    globalThis.document.createElement = (tag) => { const el = create(tag); el.addEventListener = (type, f) => { if (type === 'click') el.click = f; }; made.push(el); return el; };
    const shown = [];
    const autoSync = vi.fn();
    const opts = { hud: { setPoints: (n) => shown.push(n) }, sync: { autoSync }, progression: null };
    const h = walkHarness({ save, denShop: createLazyDenShop(opts, () => new Promise(() => {})) });
    opts.progression = h.progression;
    h.w.startWalk({ areaOverride: 'upstairs' });
    const s = h.getSession();
    const askAndSayYes = (pointsAtYes) => {
      expect(s.areaLife.promptAt(atDoor)).toMatch(/800/);
      s.areaLife.interact();
      const card = made.filter((el) => el.id === 'confirm-card').at(-1);
      h.progression.state.points = pointsAtYes;
      vi.advanceTimersByTime(CONFIRM_DELAY_MS + 10);
      card.click({ detail: 1, target: { closest: () => ({ getAttribute: () => 'yes' }) } });
    };
    askAndSayYes(100); // her paws changed under the card: refused
    expect(h.progression.state.den.owned).not.toContain('room1');
    expect(shown).toEqual([]);
    expect(autoSync).not.toHaveBeenCalled();
    h.progression.state.points = 900;
    askAndSayYes(900);
    expect(h.progression.state.den.owned).toContain('room1');
    expect(shown).toEqual([100]);
    expect(autoSync).toHaveBeenCalledTimes(1);
  }, 60_000);

  it('with the switch off the den\'s door is only painted', async () => {
    setUpstairsForced(false);
    const h = walkHarness({ save });
    h.w.startWalk({ areaOverride: 'den' });
    const s = h.getSession();
    s.areaLife.update(0.016, 1, { x: DEN_UP_DOOR.x, z: -8 });
    vi.advanceTimersByTime(GATE_MOMENT_MS + 10);
    expect(h.getSession()).toBe(s);
    expect(h.progression.buyDenItem('room1')).toBe(false);
  }, 60_000);
});
