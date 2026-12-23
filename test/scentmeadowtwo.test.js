import './helpers/jobtools.js';
// Scent Meadow by player two alone, on their own pad (coop/acts.js): the stick walks them, the pad's X presses. Every step once: sniff the prints,
// sit still at the hedgehogs' end and at the mouse's, nose the basket lid; then the family gathers. Cat one stays at the gate the whole time.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { couchWalk, sameDice } from './helpers/couchwalk.js';
import { areas, fakeDocument } from './helpers/walkharness.js';
import * as T from '../src/world/scentmeadowtrailplan.js';
import { storyUnfinished, errandsLater } from '../src/storyfirst.js';

const ONE = { x: -10, z: 28 }; // cat one, by the gate: 5.9 m from the nearest trail, out of every step's reach
let c = null, undo = null;
const said = () => JSON.stringify(c.cats[1].prompt() ?? "");

beforeAll(async () => { await areas.ensureAll(['scentmeadow']); }, 120_000);
beforeEach(() => { undo = sameDice(); globalThis.document = fakeDocument(); globalThis.innerWidth = 1920; globalThis.innerHeight = 1080; });
afterEach(() => { c?.end(); c = null; undo?.(); undo = null; });

/** Cat two's stick walks it the last metres to p (it is set down `back` metres short first, on the trail's line). */
function arrive(p, from) {
  const d = Math.hypot(p.x - from.x, p.z - from.z) || 1, k = Math.min(1, 3 / d);
  c.go(1, { x: p.x + (from.x - p.x) * k, z: p.z + (from.z - p.z) * k });
  c.go(0, ONE);
  return c.walkTo(1, p.x, p.z, { r: 0.6, seconds: 8 });
}
const sitStill = (seconds) => { for (let s = 0; s < seconds; s += 0.5) c.frame(0.5); };

describe('Scent Meadow: player two with their own pad does every step', () => {
  it('sniffs, waits twice, noses the lid, and the family gathers; cat one never moves', async () => {
    c = await couchWalk('scentmeadow');
    const trails = c.session.areaLife.trails, st = trails.state;
    c.go(0, ONE); sitStill(6); // (cat one starts on the prints: it meets them once, and the nose rests 5 s)
    expect(storyUnfinished(c.session)).toBe(true);
    expect(errandsLater(c.session)).toBe(true); // (the errands wait: Errands: later)
    // 1. the paw prints at the start: cat two's half offers the sniff, and its X sniffs
    const start = T.pointAt(T.TRAILS[0], 3);
    expect(arrive(start, ONE)).toBe(true);
    expect(said()).toMatch(/sniff/);
    const sniffs = st.sniffs;
    c.press(1);
    expect(st.sniffs).toBe(sniffs + 1);
    // 2. the hedgehogs: walk to the end, X to sit quietly, and stay still
    const hb = T.pointAt(T.TRAILS[0], T.trailLength(T.TRAILS[0]) - 4);
    expect(arrive(T.END_SPOTS.hedgehog.cat, hb)).toBe(true);
    expect(said()).toMatch(/wait/);
    c.press(1);
    sitStill(8);
    expect(st.found.hedgehog).toBe(true);
    // 3. the mouse: the same at its end (it comes out once she has sat down)
    const mb = T.pointAt(T.TRAILS[1], T.trailLength(T.TRAILS[1]) - 4);
    expect(arrive(T.END_SPOTS.mouse.cat, mb)).toBe(true);
    c.press(1);
    sitStill(12);
    expect(st.found.mouse).toBe(true);
    // 4. the basket: X at the lid
    const bb = T.pointAt(T.TRAILS[2], T.trailLength(T.TRAILS[2]) - 4);
    expect(arrive(T.END_SPOTS.basket.cat, bb)).toBe(true);
    expect(said()).toMatch(/lid/);
    c.press(1);
    expect(st.found.basket).toBe(true);
    // the family gathers, and the errands come as before
    sitStill(8);
    expect(st.gathered).toBe(true);
    expect(storyUnfinished(c.session)).toBe(false);
    expect(errandsLater(c.session)).toBe(false);
    const one = c.cats[0].at().position;
    expect(Math.hypot(one.x - ONE.x, one.z - ONE.z)).toBeLessThan(0.5);
  }, 120_000);
});
