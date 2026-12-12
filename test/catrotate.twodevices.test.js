// "Change my cat code" on a row made before 2026-12-09, with two devices on it. The fake server keeps
// profiles and answers as rotate_cat_code, upsert_profile and delete_player do
// (supabase/migrations/): a change moves ONE profile, the cat the row names. Nothing reaches a network.
import { describe, it, expect } from 'vitest';
import { createCloudSync } from '../src/game/cloudsync.js';
import { createProgression } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';

const A_ID = 'aaaaaaaa-0000-4000-8000-00000000000a';
const B_ID = 'bbbbbbbb-0000-4000-8000-00000000000b';
const OLD_CODE = 'PLUM-OTTER-CROW-42';
const SHARED = 'row-secret-of-the-cat-0001'; // before 2026-12-09: A's player secret AND the row's
const B_SECRET = 'player-secret-of-device-b-02';

function server() {
  const rows = new Map();
  const profiles = new Map();
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const mine = (code, secret) => rows.get(code)?.secret === secret;
  const cloud = {
    saveToCloud: async (code, secret, payload) => {
      if (!mine(code, secret)) return 'denied';
      if (rows.get(code).v >= 2) return 'stale';
      rows.get(code).payload = copy(payload);
      return 'updated';
    },
    loadFromCloud: async (code) => (rows.has(code) ? { payload: copy(rows.get(code).payload), secret: rows.get(code).secret } : null),
    peekSave: async (code, secret) => (mine(code, secret) ? { status: 'ok', rev: rows.get(code).rev } : { status: 'denied' }),
    syncSave: async (code, secret, baseRev, payload) => {
      if (!mine(code, secret)) return { status: 'denied' };
      const r = rows.get(code);
      if (baseRev !== r.rev) return { status: 'merge', rev: r.rev, payload: copy(r.payload) };
      Object.assign(r, { payload: copy(payload), rev: r.rev + 1, v: 2 });
      return { status: 'ok', rev: r.rev };
    },
    rotateCatCode: async (code, secret, newCode, newSecret) => {
      if (!mine(code, secret)) return 'denied';
      const r = rows.get(code);
      rows.set(newCode, { ...r, secret: newSecret, rev: r.rev + 1, v: 2 });
      rows.set(code, { secret: `moved-${newSecret}`, payload: {}, rev: r.rev + 1, v: 2 });
      const cat = r.payload?.cat?.id;
      if (profiles.get(cat) === secret) profiles.set(cat, newSecret);
      return 'ok';
    },
  };
  // upsert_profile and delete_player: a profile answers only to its own secret.
  const pushProfile = (id, secret) => {
    if (profiles.has(id) && profiles.get(id) !== secret) return 'denied';
    profiles.set(id, secret);
    return 'ok';
  };
  const deletePlayer = (id, secret) => (!profiles.has(id) ? 'none' : profiles.get(id) !== secret ? 'denied' : (profiles.delete(id), 'ok'));
  return { rows, profiles, cloud, pushProfile, deletePlayer };
}

function device(srv, id, psecret, { linked = true } = {}) {
  const storage = memoryStorage({}, { removeItem: true });
  storage.setItem('whisker-walk-player', id);
  storage.setItem('whisker-walk-secret', psecret);
  if (linked) {
    storage.setItem('whisker-walk-cloudcode', OLD_CODE);
    storage.setItem('whisker-walk-cloudsecret', SHARED);
  }
  const progression = createProgression(storage);
  progression.setPetName('Pickle');
  const cs = createCloudSync({
    MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage, progression, cloudToast: () => {}, pid: id,
    album: { serialize: () => ({ version: 1, photos: [] }), replaceFromPayload() {} },
    makeCloud: () => srv.cloud,
  });
  const secret = () => storage.getItem('whisker-walk-secret');
  return {
    ...cs, id, progression, secret,
    push: () => srv.pushProfile(id, secret()),
    remove: () => srv.deletePlayer(id, secret()),
    load: async (code) => cs.sync.confirmLoad((await cs.sync.previewLoad(code)).preview),
  };
}

// A made the row (its secret is the row's); B loaded the code after 2026-12-09 and kept its own.
async function twoDevices(lastPush) {
  const srv = server();
  srv.rows.set(OLD_CODE, { secret: SHARED, payload: { save: createProgression(memoryStorage()).state, cat: { id: A_ID } }, rev: 0, v: 1 });
  const a = device(srv, A_ID, SHARED);
  const b = device(srv, B_ID, B_SECRET, { linked: false });
  expect((await b.load(OLD_CODE)).ok).toBe(true);
  expect(a.push()).toBe('ok');
  expect(b.push()).toBe('ok');
  await a.sync.syncNow();
  await b.sync.syncNow();
  await (lastPush === 'A' ? a : b).sync.syncNow();
  expect(srv.rows.get(OLD_CODE).payload.cat.id).toBe(lastPush === 'A' ? A_ID : B_ID);
  return { srv, a, b };
}

describe('Change my cat code with two devices on a row made before 2026-12-09', () => {
  for (const last of ['A', 'B']) {
    it(`changed on the first device, ${last} pushed last: both keep their own profile, and the old code's secret opens neither`, async () => {
      const { srv, a, b } = await twoDevices(last);
      const res = await a.sync.changeCode();
      expect(res.ok).toBe(true);
      expect(a.secret()).not.toBe(SHARED);
      expect(srv.pushProfile(A_ID, SHARED)).toBe('denied'); // the code holder is shut out
      expect(b.secret()).toBe(B_SECRET);
      expect([a.push(), b.push()]).toEqual(['ok', 'ok']);
      expect((await b.load(res.code)).oldKeyOpen).toBeUndefined();
      expect([a.push(), b.push()]).toEqual(['ok', 'ok']);
      expect([a.remove(), b.remove()]).toEqual(['ok', 'ok']);
    });

    it(`changed on the second device, ${last} pushed last: both keep their own profile, and the first one says the old code still reaches it`, async () => {
      const { srv, a, b } = await twoDevices(last);
      const res = await b.sync.changeCode();
      expect(res.ok).toBe(true);
      expect(b.secret()).toBe(B_SECRET);
      expect(a.secret()).toBe(SHARED);
      expect([a.push(), b.push()]).toEqual(['ok', 'ok']);
      expect((await a.load(res.code)).oldKeyOpen).toBe(true);
      expect(a.secret()).toBe(SHARED);
      expect(srv.profiles.get(A_ID)).toBe(SHARED);
      expect([a.push(), b.push()]).toEqual(['ok', 'ok']);
      expect([a.remove(), b.remove()]).toEqual(['ok', 'ok']);
    });
  }

  it('changes nothing when this device cannot be named in the row first', async () => {
    const { srv, a, b } = await twoDevices('A');
    srv.cloud.syncSave = async () => ({ status: 'busy' });
    const res = await b.sync.changeCode();
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/nothing was changed/i);
    expect([...srv.rows.keys()]).toEqual([OLD_CODE]);
    expect([a.push(), b.push()]).toEqual(['ok', 'ok']);
  });

  it('keeps the old player secret when the other device pushed between the naming and the change', async () => {
    const { srv, a } = await twoDevices('A');
    const rotate = srv.cloud.rotateCatCode;
    srv.cloud.rotateCatCode = async (...args) => {
      srv.rows.get(OLD_CODE).payload.cat = { id: B_ID };
      return rotate(...args);
    };
    expect((await a.sync.changeCode()).ok).toBe(true);
    expect(a.secret()).toBe(SHARED);
    expect(a.push()).toBe('ok');
  });
});
