import { describe, it, expect, vi } from 'vitest';
import { createNet, createFakeHub, generateRoomCode, validPetName, isTypedRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from '../src/net.js';
import { PHRASES } from '../src/chat.js';

describe('room codes and names', () => {
  it('generates 6-char codes from the safe alphabet', () => {
    const code = generateRoomCode();
    expect(code).toHaveLength(ROOM_CODE_LENGTH);
    expect(ROOM_CODE_LENGTH).toBe(6);
    expect(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(code)).toBe(true);
    expect(isTypedRoomCode(code)).toBe(true);
  });
  it('draws its characters from crypto, not Math.random, and throws away the biased top of a byte', () => {
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => { throw new Error('Math.random must not be used'); });
    try {
      const seen = new Set();
      for (let i = 0; i < 200; i++) for (const ch of generateRoomCode()) seen.add(ch);
      expect(seen.size).toBeGreaterThan(25); // not stuck on a few characters
      // bytes 248..255 are skipped (31 * 8 = 248): 255 255 ... then a good run
      const bytes = [[255, 250, 248, 0, 1, 2, 3, 4, 5, 6, 7, 8]];
      const code = generateRoomCode(() => bytes.shift() ?? Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
      expect(code).toBe('ABCDEF');
    } finally { spy.mockRestore(); }
  });
  it('a typed code is capitals and digits without look-alikes; nothing else is a code', () => {
    for (const bad of ['ABCDE', 'ABCDEFG', 'ABCDE0', 'ABCDE1', 'ABCDEO', 'ABCDEI', 'ABCDEL', 'abcdef', 'ABC DE', 'P0123456789abcdef', '', null, 12345, undefined]) expect(isTypedRoomCode(bad), String(bad)).toBe(false);
  });
  it('what a child types is made into a code: capitals, spaces and dashes dropped', () => {
    expect(normalizeRoomCode('abc def')).toBe('ABCDEF');
    expect(normalizeRoomCode('  ab-cd ef \n')).toBe('ABCDEF');
    expect(normalizeRoomCode(null)).toBe('');
    expect(isTypedRoomCode(normalizeRoomCode('k7 m2 qp'))).toBe(true);
  });
  it('validates pet names', () => {
    expect(validPetName('Hagrid')).toBe(true);
    expect(validPetName('Sir Pounce-a-lot')).toBe(true);
    expect(validPetName('x')).toBe(false);
    expect(validPetName('a'.repeat(20))).toBe(false);
    expect(validPetName('h4x0r!!')).toBe(false);
  });
});

describe('createNet over a fake hub', () => {
  it('joins, exchanges roster, elects the smallest playerId as host', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'Zeetoo', breed: 'zeetoo', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'Hagrid', breed: 'hagrid', accessories: {} });
    expect(a.isHost()).toBe(true);
    expect(b.isHost()).toBe(false);
  });

  it('delivers state and events to the other peer only', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });
    const seenByB = [];
    const seenByA = [];
    b.onState((s) => seenByB.push(s));
    a.onState((s) => seenByA.push(s));
    a.sendState({ v: 1, id: 'aaa', pos: [1, 2], yaw: 0, pose: 'follow', speed: 1 });
    expect(seenByB).toHaveLength(1);
    expect(seenByA).toHaveLength(0); // no echo
  });

  it('drops malformed messages', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });
    const seen = [];
    b.onState((s) => seen.push(s));
    a.sendState({ v: 99, id: 'aaa', pos: [0, 0], yaw: 0, pose: 'follow', speed: 0 });
    a.sendState({ v: 1, id: 'aaa' }); // missing fields
    expect(seen).toHaveLength(0);
  });

  it('drops non-finite numeric fields (NaN/Infinity)', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });
    const seen = [];
    b.onState((s) => seen.push(s));
    a.sendState({ v: 1, id: 'aaa', pos: [NaN, 0], yaw: 0, pose: 'follow', speed: 0 });
    expect(seen).toHaveLength(0);
  });

  it('host migrates when the smallest id leaves', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });
    await a.leave();
    expect(b.isHost()).toBe(true);
  });

  // Regression test for the bug where a walk's onRoster subscription (wired
  // up in main.js's startWalk, well after the room's host()/join() already
  // resolved in the lobby) never saw the already-settled roster: Supabase
  // presence 'sync' only fires on a *change*, so if nobody's membership
  // changes again after the late subscriber registers, it would otherwise
  // never learn who's already in the room — remote pets simply never appear.
  it('late subscriber receives the settled roster', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });

    // b registers onRoster only now — after both players already joined and
    // the roster already settled, with no further membership change coming.
    const seenByB = [];
    b.onRoster((roster) => seenByB.push(roster));

    expect(seenByB).toHaveLength(1); // fired immediately on subscribe, no new join/leave needed
    expect(seenByB[0]).toHaveLength(2);
    expect(new Set(seenByB[0].map((p) => p.playerId))).toEqual(new Set(['aaa', 'bbb']));
  });

  it('a late onRoster subscriber sees the full roster with no further membership change (lobby-to-walk shape)', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    // mirrors host()/join() in main.js: join happens in the lobby...
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });

    // ...and only later, once the walk actually starts, does startWalk wire
    // up its own onRoster subscription on the SAME net instance — nobody
    // joins or leaves in between.
    let latestRoster = null;
    a.onRoster((roster) => { latestRoster = roster; });

    expect(latestRoster).not.toBeNull();
    expect(latestRoster.length).toBe(2);
  });
});

describe('chat broadcast kind', () => {
  it('delivers valid chat to peers, suppresses echo, drops invalid', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('ROOM', { playerId: 'a', petName: 'Ada', breed: 'tabby', accessories: {} });
    await b.join('ROOM', { playerId: 'b', petName: 'Bea', breed: 'tux', accessories: {} });

    const aGot = [];
    const bGot = [];
    a.onChat((m) => aGot.push(m));
    b.onChat((m) => bGot.push(m));

    a.sendChat({ v: 1, id: 'a', phraseId: PHRASES[0].id });
    expect(bGot).toHaveLength(1);
    expect(bGot[0].phraseId).toBe(PHRASES[0].id);
    expect(aGot).toHaveLength(0); // echo suppressed for the sender

    a.sendChat({ v: 1, id: 'a', phraseId: 'totally-unknown' }); // invalid → dropped
    expect(bGot).toHaveLength(1);
  });
});

describe('updateProfile', () => {
  it('re-tracks: the partner sees the new profile in the roster', async () => {
    const hub = createFakeHub();
    const a = createNet(hub.transport()); const b = createNet(hub.transport());
    await a.join('ROOM', { playerId: 'aaa', petName: 'Willow', breed: 'tabby', accessories: {} });
    await b.join('ROOM', { playerId: 'bbb', petName: 'Rowan', breed: 'tabby', accessories: {} });
    let seen = null; b.onRoster((r) => { seen = r; });
    await a.updateProfile({ playerId: 'aaa', petName: 'Willow', breed: 'black', accessories: { look: { coat: 'cream' } } });
    expect(seen.find((p) => p.playerId === 'aaa').breed).toBe('black');
  });
  it('does nothing before join: the transport is never called', async () => {
    const updateProfile = vi.fn();
    const net = createNet({ join: async () => ({}), send() {}, leave: async () => {}, updateProfile });
    await expect(net.updateProfile({ playerId: 'x' })).resolves.toBeUndefined();
    expect(updateProfile).not.toHaveBeenCalled();
    await net.join('ROOM', { playerId: 'x', petName: 'A', breed: 'tabby', accessories: {} });
    await net.updateProfile({ playerId: 'x' });
    expect(updateProfile).toHaveBeenCalledTimes(1);
  });
});

describe('handler removers and the state area', () => {
  async function pair() {
    const hub = createFakeHub();
    const a = createNet(hub.transport());
    const b = createNet(hub.transport());
    await a.join('AB23', { playerId: 'aaa', petName: 'A', breed: 'tabby', accessories: {} });
    await b.join('AB23', { playerId: 'bbb', petName: 'B', breed: 'robbie', accessories: {} });
    return { hub, a, b };
  }
  const STATE = { v: 1, id: 'aaa', pos: [1, 2], yaw: 0, pose: 'follow', speed: 1 };

  it('an off()ed event handler stops hearing while a second still does', async () => {
    const { a, b } = await pair();
    const one = [];
    const two = [];
    const off = b.onEvent((e) => one.push(e));
    b.onEvent((e) => two.push(e));
    a.sendEvent({ v: 1, id: 'aaa', type: 'x' });
    off();
    off(); // twice is harmless
    a.sendEvent({ v: 1, id: 'aaa', type: 'y' });
    expect(one).toHaveLength(1);
    expect(two).toHaveLength(2);
  });

  it('the same for state', async () => {
    const { a, b } = await pair();
    const one = [];
    const two = [];
    const off = b.onState((e) => one.push(e));
    b.onState((e) => two.push(e));
    a.sendState(STATE);
    off();
    off();
    a.sendState({ ...STATE, pos: [3, 4] });
    expect(one).toHaveLength(1);
    expect(two).toHaveLength(2);
  });

  it('the same for chat', async () => {
    const { a, b } = await pair();
    const one = [];
    const two = [];
    const off = b.onChat((e) => one.push(e));
    b.onChat((e) => two.push(e));
    a.sendChat({ v: 1, id: 'aaa', phraseId: PHRASES[0].id });
    off();
    off();
    a.sendChat({ v: 1, id: 'aaa', phraseId: PHRASES[0].id });
    expect(one).toHaveLength(1);
    expect(two).toHaveLength(2);
  });

  it('the same for the roster (which still replays on subscribe)', async () => {
    const { hub, b } = await pair();
    const one = [];
    const two = [];
    const off = b.onRoster((r) => one.push(r.length));
    b.onRoster((r) => two.push(r.length));
    expect(one).toEqual([2]);
    off();
    off();
    const c = createNet(hub.transport());
    await c.join('AB23', { playerId: 'ccc', petName: 'C', breed: 'tabby', accessories: {} });
    expect(one).toEqual([2]);
    expect(two[two.length - 1]).toBe(3);
  });

  it('a state with area arrives with it; a bad area drops the message; none is fine', async () => {
    const { a, b } = await pair();
    const seen = [];
    b.onState((s) => seen.push(s));
    a.sendState({ ...STATE, area: 'park' });
    expect(seen).toHaveLength(1);
    expect(seen[0].area).toBe('park');
    a.sendState({ ...STATE, area: 7 });
    a.sendState({ ...STATE, area: 'x'.repeat(33) });
    expect(seen).toHaveLength(1);
    a.sendState({ ...STATE, area: 'x'.repeat(32) });
    a.sendState(STATE);
    expect(seen).toHaveLength(3);
  });

  it('a state carrying h, seat and area together arrives whole', async () => {
    const { a, b } = await pair();
    const seen = [];
    b.onState((s) => seen.push(s));
    const msg = { ...STATE, h: 0.4, seat: 'bench', area: 'farm' };
    a.sendState(msg);
    expect(seen).toEqual([msg]);
  });
});
