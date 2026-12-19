import { describe, it, expect, vi } from 'vitest';
import { createRooms } from '../src/game/rooms.js';
import { createFakeHub } from '../src/net.js';
import { createProgression } from '../src/progression.js';
import { createDiscoveryLog } from '../src/discoveries.js';
import { FIND_KEY } from '../src/foundwear/spots/index.js';
import { planFind, roomFindRoster, findsAgreed } from '../src/foundwear/rules.js';
import { grantFind } from '../src/foundwear/play.js';
import { memoryStorage as fakeStorage } from './helpers/storage.js';

// Found outfits step 1, Task 9: the find wired into the walk (walk.js plans
// it at walk start and builds it, a resume puts it back, the walk's end
// disposes it), the frame (main.js checks it, plays its chime, runs the nose
// and shows the card) and the room profile (the spot key every member must
// carry). The source pins on that wiring are in test/found.pins.test.js.

describe('found outfits: the wiring', () => {
  it('the room profile carries the spot key', async () => {
    const progression = createProgression(fakeStorage());
    progression.setPetName('Mittens');
    const made = createRooms({
      MP: 1, pid: 'aaaa-host-0001', supabaseUrl: 'x', supabaseAnonKey: 'y',
      progression, getCloud: () => null, getPsecret: () => null, getSession: () => null, startWalk() {},
      colonySync: { status: () => ({ mode: 'unpaired' }), pull() {} },
      createTransport: () => createFakeHub().transport(),
    });
    expect(made.roomProfile().finds).toBe(FIND_KEY);
    expect(typeof made.roomProfile().finds).toBe('number');
  });
});

describe('found outfits: the room as the find sees it', () => {
  const ME = 'aaaa-me-000001', HIM = 'bbbb-him-00002';

  it('her own key stands in for her own entry, beside every other member as the room lists them', () => {
    expect(roomFindRoster([], ME)).toEqual([{ playerId: ME, finds: FIND_KEY }]);
    const r = roomFindRoster([{ playerId: ME }, { playerId: HIM, finds: FIND_KEY }], ME);
    expect(r).toEqual([{ playerId: HIM, finds: FIND_KEY }, { playerId: ME, finds: FIND_KEY }]);
    expect(findsAgreed(r)).toBe(true);
    expect(findsAgreed(roomFindRoster([{ playerId: HIM }], ME))).toBe(false);
    expect(roomFindRoster(null, ME)).toEqual([{ playerId: ME, finds: FIND_KEY }]);
  });

  it('two devices in one room plan the same find; a partner on an older build means none for either', () => {
    const seed = 0x1234abcd;
    const both = [{ playerId: ME, finds: FIND_KEY }, { playerId: HIM, finds: FIND_KEY }];
    const mine = planFind({ areaId: 'woods', seed, roster: roomFindRoster(both, ME) });
    const his = planFind({ areaId: 'woods', seed, roster: roomFindRoster(both, HIM) });
    expect(mine).not.toBe(null);
    expect(his).toEqual(mine);
    const older = [{ playerId: ME, finds: FIND_KEY }, { playerId: HIM }];
    expect(planFind({ areaId: 'woods', seed, roster: roomFindRoster(older, ME) })).toBe(null);
  });
});

describe('found outfits: a find with nothing on the ground gives nothing', () => {
  function walkLog() {
    const progression = createProgression(fakeStorage());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    return { progression, log };
  }

  it('NO_FIND, a taken find and a find with no item never pay the pouch', async () => {
    const { NO_FIND } = await import('../src/foundwear/live.js');
    for (const f of [
      NO_FIND,
      { item: { kind: 'pouch' }, taken: true, take: vi.fn() },
      { item: null, taken: false, take: vi.fn() },
    ]) {
      const { progression, log } = walkLog();
      const before = progression.state.points;
      expect(grantFind(f, { by: 'me' }, { progression, log })).toBe(null);
      expect(progression.state.points).toBe(before);
      expect(log.count('wear-find')).toBe(0);
    }
  });
});
