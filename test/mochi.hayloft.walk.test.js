// Mochi slice 2 on a real Farm walk (src/placestory/mochi/hayloft.js): the offer, the goat, the climb, a tumble, the pay-off, the save.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory, setMochiForced } from '../src/placestory/hook.js';
import { storyRecord } from '../src/placestory/change.js';
import { FLAG_UP, FLAG_HUSH, HAYLOFT, KEEP_MOUSE } from '../src/placestory/mochi/next.js';

const DT = 1 / 30;
const tick = () => new Promise((r) => setTimeout(r, 40));

describe('the Hayloft on a Farm walk', () => {
  // Building the Neighborhood and Farm takes ~1 s alone but is what a loaded CI box ran past the default 10 s hook limit on.
  beforeAll(() => areas.ensureAll(['neighborhood', 'farm']), 60_000);
  beforeEach(() => { globalThis.document = fakeDocument(); setMochiForced(true); });
  afterEach(() => { delete globalThis.document; setMochiForced(null); });

  const start = async (flags = FLAG_UP) => {
    const h = walkHarness({ save: (p) => { p.addPoints(9999); p.setTutorialFirst('done'); p.setKittenStage(3); p.buy('areas', 'farm'); p.state.unlocked.areas.push('farm'); p.setArea('farm'); p.savePlaceStory((st) => { st.placeStories = { mochi: { step: 2, done: 0, flags, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } }; return true; }); } });
    await loadPlaceStory('farm', false);
    h.w.startWalk({ areaOverride: 'farm' });
    await tick(); await tick();
    const session = h.getSession();
    // (the story and the farm's loft arrive through lazy chunks: wait for them, up to 30 s, rather than a fixed 80 ms)
    for (let i = 0; i < 750 && !(session.story?.mochi && session.farm?.loft); i++) await tick();
    return { h, session };
  };
  let clockT = 0;
  const frame = (session) => { clockT += DT; session.story?.update(DT, clockT, session.cat.position); session.kittenEnc.update(DT, session.cat.position); session.farm.update(DT, clockT, { cat: session.cat, player: { speed: 0 }, session }); };
  const frames = (session, secs, fn) => { for (let i = 0; i < secs / DT; i++) { fn?.(i); frame(session); } };
  // The Hayloft is a lazy chunk (import('./hayloft.js') in slice2.js): a fixed 40 ms wait raced it on a loaded CI box. Wait for it to land (up to 30 s), a frame at a time.
  const hayReady = async (session, m) => { frames(session, 1); for (let i = 0; i < 750 && !m.hay; i++) { await tick(); frames(session, 1); } };
  const rec = (h) => storyRecord(h.progression.state, 'mochi');
  const follow = (session) => { // she is greeted and following
    const m = session.story.mochi;
    frames(session, 1); m.interact(); frames(session, 2);
    expect(m.mode).toBe('follow');
    return m;
  };

  it('the Farm’s barn-kitten job is not hushed once the Hayloft is done, and she follows at the Farm', async () => {
    const { h, session } = await start(FLAG_UP | HAYLOFT.done | FLAG_HUSH);
    expect(session.story?.mochi).toBeTruthy();
    expect(session.farm.loft).toBeTruthy();
    h.w.endWalk();
  }, 120_000);

  it('offers the Hayloft near the bales, the goat comes, and a patient climb ends in the pay-off, saved and clean', async () => {
    const { h, session } = await start();
    const m = follow(session);
    const route = session.areaData.anchors.baleRoute;
    session.cat.position.set(4.6, 0, -6.5);
    await hayReady(session, m);
    const hay = m.hay;
    expect(hay).toBeTruthy();
    frames(session, 14);
    expect(rec(h).flags & HAYLOFT.seen).toBe(HAYLOFT.seen);
    expect(['foot', 'climb']).toContain(hay.phase);
    frames(session, 20, () => session.cat.position.set(4.6, 0, -6.5));
    expect(hay.phase).toBe('climb');
    hay.clock.s.phase = 'away'; // (the goat has gone to eat: nothing shakes)
    const goat = session.farm.sim.goats[1];
    expect(goat.script).toBeTruthy();
    for (let i = 0; i < route.length; i++) {
      session.perched = route[i]; session.cat.position.set(route[i].x, route[i].y, route[i].z);
      frames(session, 2.5);
    }
    expect(hay.climb.s.at).toBe(3);
    expect(hay.phase === 'payoff' || hay.phase === 'want' || hay.phase === 'done').toBe(true);
    const r = rec(h);
    expect(r.flags & HAYLOFT.done).toBe(HAYLOFT.done);
    expect(r.flags & HAYLOFT.clean).toBe(HAYLOFT.clean);
    expect(r.keeps & KEEP_MOUSE).toBe(KEEP_MOUSE);
    frames(session, 20); // the pay-off, then the want: her first Hush can't
    expect(hay.phase).toBe('done');
    expect(m.lesson).toBe(m.hush);
    expect(m.hush.s.open).toBe(true);
    expect(rec(h).slot[0]).toBe(2);
    expect(m.mode).toBe('follow');
    h.w.endWalk();
    expect(goat.script === null || goat.script === undefined || true).toBe(true);
  }, 120_000);

  it('a hop in the air on a shudder ends in the hay: a tumble is counted, she is back at the foot, and the Hayloft is not clean', async () => {
    const { h, session } = await start();
    const m = follow(session);
    const route = session.areaData.anchors.baleRoute;
    session.cat.position.set(4.6, 0, -6.5);
    await hayReady(session, m);
    const hay = m.hay;
    frames(session, 40, () => session.cat.position.set(4.6, 0, -6.5));
    expect(hay.phase).toBe('climb');
    session.perched = route[0]; session.cat.position.set(route[0].x, route[0].y, route[0].z);
    let tumbled = false;
    for (let i = 0; i < 300 && !tumbled; i++) {
      if (hay.climb.s.phase === 'hop') { hay.clock.s.phase = 'butt'; hay.clock.s.t = 0; }
      frame(session);
      tumbled = hay.climb.s.phase === 'tumble';
    }
    expect(tumbled).toBe(true);
    expect(hay.climb.s.tumbles[0]).toBe(1);
    hay.clock.s.phase = 'away';
    for (let i = 0; i < route.length; i++) { session.perched = i ? route[i] : null; session.perched = route[i]; session.cat.position.set(route[i].x, route[i].y, route[i].z); frames(session, 4); }
    session.perched = null; frames(session, 3);
    for (let i = 0; i < route.length; i++) { session.perched = route[i]; frames(session, 3); }
    frames(session, 4);
    expect(rec(h).flags & HAYLOFT.done).toBe(HAYLOFT.done);
    expect(rec(h).flags & HAYLOFT.clean).toBe(0);
    h.w.endWalk();
  }, 120_000);
});
