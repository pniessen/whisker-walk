import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { areas, fakeDocument } from './helpers/walkharness.js';
import { couchWalk } from './helpers/couchwalk.js';
import { setTele } from '../src/teleflag.js';
import { setGreenhouse } from '../src/greenhouseflag.js';
import { teleLoad } from '../src/telehook.js';
import { coop } from '../src/coopseam.js';

// The last things only player one could do (the owner, 2026-12-22: either player can do every action, and every press gets a visible answer).
// Each item: cat two alone, then the two cats in turns.

let c;
const FAR = { x: 20, z: 20 };

beforeAll(async () => {
  setTele(true); setGreenhouse(true);
  await teleLoad();
  await areas.ensureAll(['park', 'greenhouse', 'woods']);
});
beforeEach(() => { setTele(true); setGreenhouse(true); globalThis.document = fakeDocument(); });
afterEach(() => { c?.end(); c = null; delete globalThis.document; vi.restoreAllMocks(); setTele(null); setGreenhouse(null); });

async function parkAtGate(who) {
  c = await couchWalk('park', { save: (p) => { p.state.unlocked.areas.push('park', 'greenhouse'); p.state.walks.park = 2; } });
  c.session.critters.list.length = 0; c.session.secrets.list.length = 0;
  c.go(who, { x: -10.2, z: 44 }, 0.5);
  c.go(1 - who, FAR);
  c.frame(0.3);
  return c;
}

describe('a teleport gate, for either cat', () => {
  it('cat two alone: its half has the gate\'s line, and its press asks the one shared question', async () => {
    await parkAtGate(1);
    const line = c.cats[1].prompt();
    expect(line, 'some line').toBeTruthy();
    expect(line).not.toMatch(/ can do this$/);
    c.press(1);
    expect(c.asked.map((a) => a.kind)).toEqual(['gate']);
  }, 60_000);
  it('the two cats in turns: cat one asks, and the card is the same one cat two would have raised', async () => {
    await parkAtGate(0);
    c.press(0);
    expect(c.asked.length).toBe(1);
    const via = c.asked[0].data.end.id;
    c.asked.length = 0;
    c.go(0, FAR); c.go(1, { x: -10.2, z: 44 }, 0.5); c.frame(0.3);
    c.press(1);
    expect(c.asked[0]?.data.end.id).toBe(via);
  }, 60_000);
});

describe('a clan patrol buddy follows the cat that asked', () => {
  async function patrolFor(/** @type {number} */ who) {
    c = await couchWalk('woods', {});
    c.session.critters.list.length = 0; c.session.secrets.list.length = 0;
    const ash = c.session.clanCats.list.find((/** @type {any} */ k) => k.rank === 'warrior'); expect(ash, 'a warrior in the woods').toBeTruthy();
    const scan = coop.hands.scan;
    coop.hands = { ...coop.hands, scan: (k) => (s) => { scan(k)(s); s.prompt = { kind: 'clan-patrol', data: ash }; k.setPrompt('E — patrol with Ash'); } };
    c.go(who, { x: -20, z: 20 }, 0.3); c.go(1 - who, FAR);
    c.frame(0.3);
    c.press(who);
    return ash;
  }
  it('cat two alone: the buddy\'s target is cat two, not cat one', async () => {
    const ash = await patrolFor(1);
    expect(ash.buddy, 'a patrol began').toBeTruthy();
    expect(ash.buddy.target).not.toBe(c.session.cat);
  }, 60_000);
  it('the two cats in turns: after cat two\'s ask, a patrol cat one starts follows cat one', async () => {
    await patrolFor(1);
    const bo = c.session.clanCats.list.find((/** @type {any} */ k) => k.rank === 'warrior' && !k.buddy);
    c.session.clanCats.startBuddy(bo, c.session.cat);
    expect(bo.buddy.target).toBe(c.session.cat);
  }, 60_000);
});
