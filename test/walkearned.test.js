// The walk summary's paw total counts paws earned, never what she spent (Opus audit 2026-12-09): buying in the den
// shop on a den walk is not a minus on that walk's card.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { walkEarned, restoreTallies } from '../src/game/walkresume.js';

beforeAll(() => areas.ensureAll(['den']));
beforeEach(() => { globalThis.document = fakeDocument(); });

// The summary card's paw tile: its number.
const pawTile = (html) => {
  const m = /data-count="(-?\d+)">[^<]*<\/span><span class="stat-label">paw points/.exec(html);
  return m ? Number(m[1]) : null;
};

describe('the walk total', () => {
  it('on a den walk from 100 paws, buying the Donut Bed is not a minus', () => {
    // (today's streak walk already done, so the walk's end adds no streak bonus: nothing was earned)
    const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.recordStreakWalk(new Date().toISOString().slice(0, 10)); p.state.points = 100; } });
    h.w.startWalk({ areaOverride: 'den' });
    expect(h.progression.buyDenItem('bed')).toBe(true);
    expect(h.progression.state.points).toBe(75);
    h.w.endWalk();
    expect(h.progression.state.points).toBe(75);
    expect(pawTile(h.overlay.innerHTML)).toBe(0); // (it was -25)
  }, 90_000);
  it('earning and spending on one walk counts the earning', () => {
    expect(walkEarned({ points: 85, lifetimePoints: 510 }, { startPoints: 100, startLifetime: 500 })).toBe(10);
    expect(walkEarned({ points: 75, lifetimePoints: 500 }, { startPoints: 100, startLifetime: 500 })).toBe(0);
    expect(walkEarned({ points: 120, lifetimePoints: 520 }, { startPoints: 100 })).toBe(20); // (a session without the start count)
  });
  it('a walk picked up again keeps what it had earned before', () => {
    const s = { walk: { carried: 0, carryCap: 2 }, scenicsVisited: null, startLifetime: 999 };
    restoreTallies(s, { startPoints: 100, discoveries: 0, greeted: 0, clanPaid: {}, carried: 0, scenics: [], tries: 1 }, { points: 130, lifetime: 530 });
    expect(walkEarned({ points: 140, lifetimePoints: 540 }, s)).toBe(40);
  });
});
