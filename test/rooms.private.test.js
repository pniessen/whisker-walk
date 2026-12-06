import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRooms, TYPED_CODE } from '../src/game/rooms.js';
import { createFakeHub, isTypedRoomCode } from '../src/net.js';
import { createProgression } from '../src/progression.js';
import { createCloud } from '../src/cloud.js';
import { rosterChipHtml } from '../src/ui/roomui.js';
import { memoryStorage as fakeStorage } from './helpers/storage.js';

// Typed co-walk rooms are private (engineering review 2026-12-05, item B): a 6-character crypto code, a
// server-registered room, and a host who can send a cat away. The server half is supabase/migrations/
// 0010 (pinned in test/supabase-schema.test.js); here the transport is the in-memory hub, wrapped with an
// `open` like the real one has.

const HOST = 'aaaa-host-0001';
const KID = 'bbbb-kid-00002';
const OTHER = 'cccc-other-0003';

function client(hub, pid, petName, { open } = {}) {
  const progression = createProgression(fakeStorage());
  progression.setPetName(petName);
  const toasts = [];
  const made = createRooms({
    MP: 1, pid, supabaseUrl: 'x', supabaseAnonKey: 'y',
    progression, getCloud: () => null, getPsecret: () => null,
    getSession: () => null, startWalk: () => undefined,
    toast: (t) => toasts.push(t),
    createTransport: () => { const t = hub.transport(); return open ? { ...t, open } : t; },
  });
  return { ...made, toasts };
}

describe('a typed code', () => {
  it('is exactly 6 characters of the code alphabet', () => {
    for (const ok of ['ABCDEF', 'K7M2QP', 'ZZZZZZ', '234567']) expect(TYPED_CODE.test(ok), ok).toBe(true);
    for (const bad of ['ABCD', 'ABCDE', 'ABCDEFG', 'abcdef', 'ABCDE0', 'ABCDE1', 'ABCDEO', 'ABCDEI', 'ABCDEL', 'AB CDE', 'P0123456789abcdef']) expect(TYPED_CODE.test(bad), bad).toBe(false);
  });
});

describe('hosting', () => {
  let hub;
  beforeEach(() => { hub = createFakeHub(); });

  it('makes a 6-character code, registers it with the server, and joins it', async () => {
    const open = vi.fn(async () => ({ ok: true, status: 'ok' }));
    const host = client(hub, HOST, 'Mittens', { open });
    const res = await host.rooms.host();
    expect(res.ok).toBe(true);
    expect(isTypedRoomCode(res.code)).toBe(true);
    expect(open).toHaveBeenCalledWith(res.code);
    expect(host.rooms.getState()).toMatchObject({ code: res.code, hosted: true, pair: false });
  });

  it('tries another code when the server says this one is taken, and gives up after a few', async () => {
    const codes = [];
    const open = vi.fn(async (c) => { codes.push(c); return codes.length < 3 ? { ok: false, status: 'taken' } : { ok: true, status: 'ok' }; });
    const host = client(hub, HOST, 'Mittens', { open });
    const res = await host.rooms.host();
    expect(res.ok).toBe(true);
    expect(new Set(codes).size).toBe(3);
    expect(res.code).toBe(codes[2]);

    const never = client(createFakeHub(), KID, 'Robin', { open: async () => ({ ok: false, status: 'taken' }) });
    expect((await never.rooms.host()).ok).toBe(false);
    expect(never.rooms.getState()).toBe(null);
  });

  it('opens no room when the server refuses (offline, busy, denied), and says why for a busy one', async () => {
    const host = client(hub, HOST, 'Mittens', { open: async () => ({ ok: false, status: 'offline' }) });
    expect((await host.rooms.host()).ok).toBe(false);
    expect(host.rooms.getState()).toBe(null);
    const busy = client(hub, KID, 'Robin', { open: async () => ({ ok: false, status: 'busy' }) });
    expect(await busy.rooms.host()).toEqual({ ok: false, reason: 'busy' });
  });
});

describe('joining says why when it cannot', () => {
  it('a server answer of busy or removed reaches the caller as a reason', async () => {
    for (const status of ['busy', 'removed']) {
      const hub = createFakeHub();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const kid = createRooms({
        MP: 1, pid: KID, supabaseUrl: 'x', supabaseAnonKey: 'y',
        progression: (() => { const p = createProgression(fakeStorage()); p.setPetName('Robin'); return p; })(),
        getCloud: () => null, getPsecret: () => null, getSession: () => null, startWalk: () => undefined,
        createTransport: () => ({ ...hub.transport(), join: async () => { throw new Error('room ' + status); } }),
      });
      expect(await kid.rooms.join('ABCDEF')).toEqual({ ok: false, reason: status });
      warn.mockRestore();
    }
  });
});

describe('the host sends a cat away', () => {
  let hub;
  beforeEach(() => { hub = createFakeHub(); });
  async function room() {
    const host = client(hub, HOST, 'Mittens');
    const { code } = await host.rooms.host();
    const kid = client(hub, KID, 'Robin');
    const other = client(hub, OTHER, 'Pip');
    expect((await kid.rooms.join(code)).ok).toBe(true);
    expect((await other.rooms.join(code)).ok).toBe(true);
    return { host, kid, other, code };
  }

  it('the host sees who joined (the roster) and the kicked cat is dropped and told, the rest stay', async () => {
    const { host, kid, other } = await room();
    expect(host.rooms.getState().roster.map((p) => p.petName).sort()).toEqual(['Mittens', 'Pip', 'Robin']);
    expect(await host.rooms.kick(KID)).toEqual({ ok: true });
    expect(host.rooms.getState().roster.map((p) => p.playerId).sort()).toEqual([HOST, OTHER]);
    expect(kid.rooms.getState()).toBe(null); // sent away: out of the room
    expect(kid.toasts.join(' ')).toMatch(/closed that room to you/);
    expect(other.rooms.getState().roster.map((p) => p.playerId).sort()).toEqual([HOST, OTHER]);
  });

  it('only the device that tapped Host can send anyone away', async () => {
    const { kid, host } = await room();
    expect(await kid.rooms.kick(OTHER)).toEqual({ ok: false });
    expect(host.rooms.getState().roster).toHaveLength(3);
  });

  it('not yourself, not a cat that is not in the room, not a non-string', async () => {
    const { host } = await room();
    for (const who of [HOST, 'zzzz-nobody-9999', null, 42, undefined]) expect(await host.rooms.kick(who)).toEqual({ ok: false });
    expect(host.rooms.getState().roster).toHaveLength(3);
  });

  it('a pair room has nobody to send away', async () => {
    const progression = createProgression(fakeStorage());
    progression.setPetName('Mittens');
    progression.setColonyLink({ id: '0123456789abcdef', partner: { playerId: KID, petName: 'Robin', wardrobe: [] } });
    const host = createRooms({
      MP: 1, pid: HOST, supabaseUrl: 'x', supabaseAnonKey: 'y', progression, getCloud: () => null, getPsecret: () => null,
      getSession: () => null, startWalk: () => undefined, colonySync: { status: () => ({ mode: 'paired' }), pull() {} },
      createTransport: () => hub.transport(),
    });
    await host.rooms.walkWithPartner();
    const kid = client(hub, KID, 'Robin');
    await kid.rooms.join('ABCDEF');
    expect(await host.rooms.kick(KID)).toEqual({ ok: false });
  });
});

describe('the roster chip', () => {
  const room = { hosted: true, pair: false };
  it('shows the host a Send away on every other cat, with the name escaped and the id in an escaped attribute', () => {
    const html = rosterChipHtml({ playerId: 'a"><img src=x onerror=1>', petName: 'Robin' }, room, HOST);
    expect(html).toContain('data-kick-id="a&quot;&gt;&lt;img src=x onerror=1&gt;"');
    expect(html).not.toContain('<img');
    expect(html).toContain('Send Robin away');
  });
  it('a name that is not a good name is shown as Mystery Cat, never as markup', () => {
    const html = rosterChipHtml({ playerId: KID, petName: '<script>alert(1)</script>' }, room, HOST);
    expect(html).toContain('Mystery Cat');
    expect(html).not.toContain('<script');
  });
  it('no Send away for yourself, for a joiner, or in a pair room', () => {
    expect(rosterChipHtml({ playerId: HOST, petName: 'Mittens' }, room, HOST)).not.toContain('wt-kick');
    expect(rosterChipHtml({ playerId: KID, petName: 'Robin' }, { hosted: false, pair: false }, HOST)).not.toContain('wt-kick');
    expect(rosterChipHtml({ playerId: KID, petName: 'Robin' }, { hosted: true, pair: true }, HOST)).not.toContain('wt-kick');
  });
});

describe('cloud.js coop_room_* calls', () => {
  const TOPIC = 'coop:' + 'ab12'.repeat(16);
  it('map their arguments, and believe only a short status word and a topic of the shape the server makes', async () => {
    const rpc = vi.fn(async () => ({ status: 'ok', topic: TOPIC }));
    const cloud = createCloud({ rpc });
    expect(await cloud.coopRoomJoin('id', 'sec', 'ABCDEF')).toEqual({ status: 'ok', topic: TOPIC });
    expect(rpc).toHaveBeenCalledWith('coop_room_join', { p_player_id: 'id', p_secret: 'sec', p_code: 'ABCDEF' });
    await cloud.coopRoomOpen('id', 'sec', 'ABCDEF');
    await cloud.coopRoomKick('id', 'sec', 'ABCDEF', 'other');
    await cloud.coopRoomLeave('id', 'sec', 'ABCDEF');
    expect(rpc.mock.calls.map((c) => c[0])).toEqual(['coop_room_join', 'coop_room_open', 'coop_room_kick', 'coop_room_leave']);
    expect(rpc.mock.calls[2][1]).toEqual({ p_player_id: 'id', p_secret: 'sec', p_code: 'ABCDEF', p_target: 'other' });
  });
  it('a topic with another shape (it becomes a channel name) is dropped; a bad answer or a throw is offline', async () => {
    const odd = createCloud({ rpc: async () => ({ status: 'ok', topic: 'room:ABCDEF' }) });
    expect(await odd.coopRoomJoin('i', 's', 'ABCDEF')).toEqual({ status: 'ok' });
    const word = createCloud({ rpc: async () => ({ status: '<script>' }) });
    expect(await word.coopRoomJoin('i', 's', 'ABCDEF')).toEqual({ status: 'bad' });
    for (const rpc of [async () => null, async () => 'x', async () => { throw new Error('down'); }]) {
      expect(await createCloud({ rpc }).coopRoomJoin('i', 's', 'ABCDEF')).toEqual({ status: 'offline' });
    }
  });
});
