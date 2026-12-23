// Cat two on every crossing, leap, drop and climb cat one has (src/coop/acts.js `cross`): the Rooftops, the Old House and the Lighthouse, all their
// moves by cat two's own pad; both cats on two of them at the same time; the Rooftops' first climb from the alley; and its story, by cat two alone.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { couchWalk, sameDice, DT } from './helpers/couchwalk.js';
import { areas, fakeDocument } from './helpers/walkharness.js';
import { PAD_BUTTONS } from './helpers/couchrig.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { facingYaw, behindYaw } from '../src/traversal.js';
import { phrase } from '../src/clanphrases.js';
import { bus } from '../src/events.js';
import * as S from '../src/placestory/roofs/spots.js';
import { FLAG } from '../src/placestory/roofs/rules.js';
import { THEFT_S } from '../src/placestory/roofs/index.js';
import { setCuesForced } from '../src/cues.js';

const PLACES = ['roofs', 'house', 'lighthouse'];
let c = null, dice = null;
beforeAll(async () => { await areas.ensureAll(PLACES); await loadPlaceStory('roofs', false); }, 120_000);
beforeEach(() => { dice = sameDice(); setCuesForced(false); globalThis.document = fakeDocument(); });
afterEach(() => { c?.end(); c = null; dice(); vi.restoreAllMocks(); setCuesForced(null); delete globalThis.document; });

/** Every skill a move asks for, on the save. */
const skilled = (p) => { for (const k of Object.keys(p.state.catStats ?? {})) p.state.catStats[k].skills = ['long-leap', 'tightrope-tail', 'spring-paws', 'sure-claws']; };
/** The Rooftops with its story told: no magpie sits at the long leap. */
const told = (p) => { p.state.placeStories = { roofs: { step: 3, done: 1, flags: 511, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } }; };
async function start(place, save = () => {}) {
  c = await couchWalk(place, { save: (p) => { p.state.unlocked.areas.push(place); skilled(p); save(p); } });
  c.session.critters.list.length = 0; c.session.critters.update = () => {};
  return c;
}
/** Cat i stood on (x, z), facing (fx, fz), not on anything. */
const stand = (i, x, z, fx = 0, fz = -1) => {
  const o = c.cats[i].at();
  c.push(i);
  if (i) c.acts().perched = null; else { c.session.perched = null; c.player.perchY = 0; }
  o.position.set(x, c.session.ground.y(x, z), z);
  o.rotation.y = facingYaw(fx, fz);
  (i ? c.mover().player : c.player).setViewYaw(behindYaw(fx, fz));
  c.frame();
};
const jumpTwo = () => { c.held[1] = [PAD_BUTTONS.A]; c.frame(); c.held[1] = []; };
const settle = (i, seconds = 6) => { for (let s = 0; s < seconds && c.moves(i).busy; s += DT) c.frame(); };

describe.each(PLACES)('%s: every move of the place, by cat two', (place) => {
  it('leaps, drops and climbs land it where they land cat one, on that level', async () => {
    await start(place, told);
    const { hops } = c.session.areaData.traversal, g = c.session.ground, one = c.session.cat.position.clone();
    expect(hops.length).toBeGreaterThan(2);
    for (const h of hops) {
      stand(1, h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0);
      c.frame(0.5); // (the button's own short rest)
      jumpTwo();
      expect(c.moves(1).busy, `${h.id}: Cross starts it`).toBe(true);
      settle(1);
      const p = c.mover().body.position;
      expect(Math.hypot(p.x - h.x1, p.z - h.z1), `${h.id}: the landing`).toBeLessThan(0.6);
      expect(p.y, `${h.id}: the level`).toBeCloseTo(g.y(h.x1, h.z1), 1);
    }
    expect(c.session.cat.position.distanceTo(one), 'cat one never moved').toBeLessThan(0.01);
    expect(c.session.traversal.busy).toBe(false);
  }, 60_000);
  it('walks each crossing from end to end on its stick', async () => {
    await start(place);
    const { crossings } = c.session.areaData.traversal;
    for (const x of crossings) {
      const [a, b] = x.ends;
      stand(1, a.x - a.inX * 0.2, a.z - a.inZ * 0.2, a.inX, a.inZ);
      c.push(1, a.inX, a.inZ);
      for (let s = 0; s < 1 && !c.moves(1).busy; s += DT) c.frame();
      expect(c.moves(1).crossing?.id, `${x.id}: on it`).toBe(x.id);
      const seen = [];
      for (let s = 0; s < 40 && c.moves(1).busy; s += DT) { c.frame(); seen.push(c.mover().body.position.y); }
      c.push(1);
      const p = c.mover().body.position;
      expect(Math.hypot(p.x - b.x, p.z - b.z), `${x.id}: off at the far end`).toBeLessThan(0.8);
      expect(Math.min(...seen), `${x.id}: never under it`).toBeGreaterThan(Math.min(a.y, b.y) - 1.2);
    }
  }, 60_000);
});

describe('both cats at once', () => {
  it('each on a plank of its own, and a leap beside a walk: neither moves the other', async () => {
    await start('roofs');
    const [p1, p2] = ['plank-1', 'plank-2'].map((id) => c.session.areaData.traversal.crossings.find((x) => x.id === id));
    for (const [i, x] of [[0, p1], [1, p2]]) { const e = x.ends[0]; stand(i, e.x - e.inX * 0.2, e.z - e.inZ * 0.2, e.inX, e.inZ); }
    for (const [i, x] of [[0, p1], [1, p2]]) c.push(i, x.ends[0].inX, x.ends[0].inZ);
    c.frame(1);
    expect([c.moves(0).crossing?.id, c.moves(1).crossing?.id]).toEqual(['plank-1', 'plank-2']);
    for (let s = 0; s < 30 && (c.moves(0).busy || c.moves(1).busy); s += DT) c.frame();
    c.push(0); c.push(1);
    expect(Math.hypot(c.session.cat.position.x - p1.ends[1].x, c.session.cat.position.z - p1.ends[1].z)).toBeLessThan(2);
    expect(Math.hypot(c.mover().body.position.x - p2.ends[1].x, c.mover().body.position.z - p2.ends[1].z)).toBeLessThan(2);
    const h = c.session.areaData.traversal.hops.find((x) => x.id === 'return-1-east');
    stand(1, h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0);
    c.frame(0.5);
    const one = c.session.cat.position.clone();
    jumpTwo();
    expect(c.moves(1).busy).toBe(true); expect(c.moves(0).busy).toBe(false);
    settle(1);
    expect(c.session.cat.position.distanceTo(one)).toBeLessThan(0.01);
  });
  it('the trot and the hop to a friend leave a cat on a crossing alone, in the shared picture too', async () => {
    await start('roofs');
    const x = c.session.areaData.traversal.crossings.find((q) => q.id === 'plank-1'), e = x.ends[0];
    stand(0, e.x + 9, e.z); stand(1, e.x - e.inX * 0.2, e.z - e.inZ * 0.2, e.inX, e.inZ);
    c.push(1, e.inX, e.inZ); c.frame(1.5); c.push(1);
    expect(c.moves(1).busy).toBe(true);
    c.setSplit(false); (await import('../src/coopseam.js')).coop.splitRes = null;
    c.frame(1);
    const p = c.mover().body.position.clone();
    c.held[1] = [PAD_BUTTONS.DOWN ?? 13]; c.frame(); c.held[1] = [];
    c.frame(5);
    expect(c.moves(1).busy).toBe(true);
    expect(c.mover().body.position.distanceTo(p)).toBeLessThan(0.3);
  });
});

describe('a skill card from cat two’s crossing, at the landing', () => {
  const hop = () => c.session.areaData.traversal.hops.find((x) => x.id === 'return-1-east');
  const leap = () => { const h = hop(); stand(1, h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0); c.frame(0.5); jumpTwo(); settle(1); };
  it('cat two alone: the feat goes through the walk’s own tally, which shows the card', async () => {
    await start('roofs', told);
    const tally = vi.fn(); c.session.tallyFeat = tally;
    leap();
    expect(tally).toHaveBeenCalled();
    expect(['leap', 'cross']).toContain(tally.mock.calls[0][0]);
  }, 60_000);
  it('in turns: a second leap by cat two tallies again, and cat one stays put', async () => {
    await start('roofs', told);
    const tally = vi.fn(); c.session.tallyFeat = tally;
    const one = c.session.cat.position.clone();
    leap();
    const n = tally.mock.calls.length;
    leap();
    expect(tally.mock.calls.length).toBeGreaterThan(n);
    expect(c.session.cat.position.distanceTo(one)).toBeLessThan(0.01);
  }, 60_000);
});

describe('the split camera, each cat on a crossing', () => {
  it('each half follows its own cat along its own plank, and neither camera jumps', async () => {
    await start('roofs');
    const { coop } = await import('../src/coopseam.js');
    const [p1, p2] = ['plank-1', 'plank-2'].map((id) => c.session.areaData.traversal.crossings.find((x) => x.id === id));
    for (const [i, x] of [[0, p1], [1, p2]]) { const e = x.ends[0]; stand(i, e.x - e.inX * 0.2, e.z - e.inZ * 0.2, e.inX, e.inZ); }
    for (const [i, x] of [[0, p1], [1, p2]]) c.push(i, x.ends[0].inX, x.ends[0].inZ);
    c.frame(1);
    let last = [c.camera.position.clone(), coop.second().position.clone()];
    for (let s = 0; s < 20 && (c.moves(0).busy || c.moves(1).busy); s += DT) {
      c.frame();
      const now = [c.camera.position.clone(), coop.second().position.clone()];
      for (const k of [0, 1]) expect(now[k].distanceTo(last[k]), `camera ${k + 1} step`).toBeLessThan(3);
      last = now;
      expect(c.camera.position.distanceTo(c.session.cat.position), 'camera one near cat one').toBeLessThan(25);
      expect(coop.second().position.distanceTo(c.mover().body.position), 'camera two near cat two').toBeLessThan(25);
    }
    c.push(0); c.push(1);
  }, 60_000);
});

describe('the Rooftops, cat two alone', () => {
  it('its half says what the button does, and Square climbs from the alley to the garage roof', async () => {
    await start('roofs');
    stand(1, 14.5, 36.6);
    c.frame(0.6);
    expect(c.cats[1].prompt()).toBe('⟦interact⟧ climb up');
    c.press(1); settle(1); c.frame(0.6);
    expect(c.mover().body.position.y).toBeGreaterThan(0.8);
    c.press(1); settle(1); c.frame(0.6);
    expect(c.walkTo(1, 13.2, 31.5)).toBe(true);
    c.frame(0.5);
    c.press(1); settle(1);
    expect(c.mover().body.position.y).toBeCloseTo(2.8, 1);
  });
  it('plays the magpie’s story from the theft to the weathercock', async () => {
    const paid = [];
    const off = bus.on('discovery', (e) => paid.push(e.key));
    await start('roofs', (p) => { p.state.jobs = { last: {}, done: { 'roofs-long-leap': 1 }, album: {} }; p.state.trialRule = 1; });
    const rec = () => c.progression.state.placeStories?.roofs ?? { step: 0, flags: 0 };
    const take = (at, line) => { stand(1, at.x, at.z); c.frame(0.3); expect(c.cats[1].prompt()).toBe(line.replace(/^E — /, '⟦interact⟧ ')); c.press(1); c.frame(0.2); };
    c.frame(THEFT_S + 6);
    expect(rec().step).toBe(1);
    take(S.FOIL_AT, phrase('magpie.take', phrase('magpie.foil')));
    take(S.FOIL_SPOTS[S.SUN], phrase('magpie.foil.put'));
    expect(rec().flags & FLAG.LURED).toBeTruthy();
    c.frame(4);
    stand(1, S.TAKEOFF.x, S.TAKEOFF.z, 1, 0); c.frame(0.6);
    jumpTwo(); expect(c.moves(1).busy, 'the long leap').toBe(true); settle(1);
    expect(c.mover().body.position.y).toBeCloseTo(S.HIGH_Y, 1);
    take({ x: S.NEST.x - 0.9, z: S.NEST.z }, phrase('magpie.tip'));
    stand(1, 0, -30); c.frame(2);
    expect(rec().step).toBe(2);
    take(S.PILE.bell, phrase('magpie.take', phrase('magpie.bell')));
    c.frame(4);
    take({ x: -33, z: -43.6 }, phrase('magpie.bell.hang'));
    expect(rec().flags & FLAG.BELL).toBeTruthy();
    take(S.PILE.eyepiece, phrase('magpie.take', phrase('magpie.eyepiece')));
    take(S.TELESCOPE_AT, phrase('magpie.eyepiece.fit'));
    expect(rec().flags & FLAG.EYE).toBeTruthy();
    c.frame(0.6); c.hop(1); c.frame(3); // up on the crate at the telescope: it looks
    expect(rec().flags & FLAG.LOOKED).toBeTruthy();
    take(S.PILE.cock, phrase('magpie.take', phrase('magpie.cock')));
    take({ x: S.SPIKE_AT.x - 0.5, z: S.SPIKE_AT.z }, phrase('magpie.cock.set'));
    c.frame(3);
    expect(rec()).toMatchObject({ step: 3, done: 1 });
    expect(paid.filter((k) => k === 'placestory-roofs')).toHaveLength(1);
    off?.();
  }, 60_000);
});
