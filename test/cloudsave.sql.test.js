// The server half of cloud saves, executed: every file in supabase/migrations/, in order,
// in PGlite (Postgres compiled to WebAssembly, in this process: nothing here can reach
// Supabase), then peek_save, sync_save and the old upsert_save called as the public key's
// role (anon). PGlite is a dev dependency: without it this file fails, it never skips.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const DIR = new URL('../supabase/migrations/', import.meta.url);
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();// What a Supabase project already has before the first migration: the API roles and, for
// 0010's policies, the two things of Realtime it names.
const SUPABASE_STUB = `
  create role anon; create role authenticated;
  create schema realtime;
  create table realtime.messages (extension text);
  alter table realtime.messages enable row level security;
  create function realtime.topic() returns text language sql stable as 'select current_setting(''realtime.topic'', true)';`;

const CODE = 'PLUM-OTTER-CROW-42';
const SECRET = 'secret-of-the-cat'.padEnd(40, 'x');
const WRONG = 'someone-elses-secret'.padEnd(40, 'x');
const FIRST = { save: { fish: 1 }, album: ['photo-1'] };

let db;
const rows = async (sql, params = []) => (await db.query(sql, params)).rows;
/** One call as the public key: the grants are part of what is tested. */
async function anon(sql, params) {
  await db.exec('set role anon');
  try {
    return (await rows(sql, params))[0].r;
  } finally {
    await db.exec('reset role');
  }
}
const upsert = (payload = FIRST, lifetime = 5, secret = SECRET) =>
  anon('select public.upsert_save($1, $2, $3::jsonb, $4) as r', [CODE, secret, JSON.stringify(payload), lifetime]);
const peek = (code = CODE, secret = SECRET) => anon('select public.peek_save($1, $2) as r', [code, secret]);
const sync = (base, payload, lifetime = 6, { code = CODE, secret = SECRET } = {}) =>
  anon('select public.sync_save($1, $2, $3, $4::jsonb, $5) as r', [code, secret, base, payload === null ? null : JSON.stringify(payload), lifetime]);
const stored = async () => (await rows('select payload, lifetime, rev, v, updated_at::text, last_seen::text from public.saves where code = $1', [CODE]))[0];
const hits = async (name) => (await rows('select coalesce(sum(hits), 0)::int as n from public.ww_counts where name = $1', [name]))[0].n;
const age = () => db.exec("update public.saves set updated_at = now() - interval '1 day', last_seen = now() - interval '1 day'");

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const f of FILES) await db.exec(readFileSync(new URL(f, DIR), 'utf8'));
}, 60_000);
beforeEach(async () => {
  await db.exec('truncate public.saves, public.ww_counts cascade;');
});
afterAll(async () => {
  await db?.close();
});

describe('supabase/migrations', () => {
  it('all apply in order to an empty database, and the public key cannot read saves', async () => {
    expect(FILES.length).toBeGreaterThanOrEqual(12);
    await expect(anon('select count(*) as r from public.saves')).rejects.toThrow(/permission denied/);
  });
});

describe('upsert_save (the old call), before any sync', () => {
  it('creates a v1 row, updates it, and refuses a lower lifetime or a wrong secret', async () => {
    expect(await upsert()).toBe('created');
    expect(await stored()).toMatchObject({ rev: 0, v: 1, lifetime: 5 });
    expect(await upsert({ save: { fish: 2 } }, 7)).toBe('updated');
    expect(await upsert({ save: {} }, 6)).toBe('stale');
    expect(await upsert({ save: {} }, 99, WRONG)).toBe('denied');
    expect((await stored()).payload).toEqual({ save: { fish: 2 } });
  });
});

describe('upsert_save against a v = 2 row', () => {
  it('answers stale even with a higher lifetime, and changes nothing', async () => {
    await upsert();
    expect(await sync(0, { save: { fish: 3 } })).toEqual({ status: 'ok', rev: 1 });
    const before = await stored();
    expect(before.v).toBe(2);
    for (const lifetime of [0, 6, 1_000_000]) expect(await upsert({ save: { fish: 0 } }, lifetime)).toBe('stale');
    expect(await stored()).toEqual(before);
    expect(await upsert({ save: {} }, 99, WRONG)).toBe('denied');
  });
});

describe('peek_save', () => {
  it('gives revision, time and lifetime but never the payload, and notes the visit', async () => {
    await upsert();
    await age();
    const before = await stored();
    const answer = await peek();
    expect(Object.keys(answer).sort()).toEqual(['lifetime', 'rev', 'status', 'updated_at']);
    expect(answer).toMatchObject({ status: 'ok', rev: 0, lifetime: 5 });
    const after = await stored();
    expect(after.last_seen).not.toBe(before.last_seen);
    expect({ ...after, last_seen: 0 }).toEqual({ ...before, last_seen: 0 });
  });
  it('answers denied, none or bad, and counts a wrong guess as a load miss', async () => {
    await upsert();
    expect(await peek(CODE, WRONG)).toEqual({ status: 'denied' });
    expect(await peek('NOPE-NOPE-NOPE-00')).toEqual({ status: 'none' });
    expect(await hits('load-miss')).toBeGreaterThan(0);
    for (const [code, secret] of [[null, SECRET], [CODE, null], ['X'.repeat(65), SECRET], [CODE, 'x'.repeat(129)]]) {
      expect(await peek(code, secret)).toEqual({ status: 'bad' });
    }
  });
});

describe('sync_save', () => {
  beforeEach(async () => {
    await upsert();
  });
  it('writes when built on the current revision, and counts up', async () => {
    expect(await sync(0, { save: { fish: 3 } })).toEqual({ status: 'ok', rev: 1 });
    expect(await sync(1, { save: { fish: 4 } }, 8)).toEqual({ status: 'ok', rev: 2 });
    expect(await stored()).toMatchObject({ rev: 2, v: 2, lifetime: 8, payload: { save: { fish: 4 } } });
    expect(await peek()).toMatchObject({ rev: 2, lifetime: 8 });
  });
  it('writes nothing on any other revision, and hands back the stored save without the album', async () => {
    await sync(0, { save: { fish: 3 } });
    const before = await stored();
    for (const base of [-1, 0, 2]) {
      expect(await sync(base, { save: { fish: 0 } })).toEqual({ status: 'merge', rev: 1, payload: { save: { fish: 3 } } });
    }
    expect({ ...(await stored()), last_seen: 0 }).toEqual({ ...before, last_seen: 0 });
  });
  it('keeps the stored album when the write leaves it out, and replaces it when the write has one', async () => {
    await sync(0, { save: { fish: 3 } });
    expect((await stored()).payload).toEqual({ save: { fish: 3 }, album: ['photo-1'] });
    await sync(1, { save: { fish: 3 }, album: ['photo-2'] });
    expect((await stored()).payload.album).toEqual(['photo-2']);
  });
  it('refuses a wrong secret, an unknown code, bad input and a payload over 2 MB, writing nothing', async () => {
    const before = await stored();
    expect(await sync(0, { save: {} }, 6, { secret: WRONG })).toEqual({ status: 'denied' });
    expect(await sync(0, { save: {} }, 6, { code: 'NOPE-NOPE-NOPE-00' })).toEqual({ status: 'none' });
    expect(await hits('load-miss')).toBeGreaterThan(0);
    for (const bad of [[null, {}], [-2, {}], [0, null], [0, []], [0, 'text'], [0, {}, -1], [0, {}, null]]) {
      expect(await sync(...bad), JSON.stringify(bad)).toEqual({ status: 'bad' });
    }
    expect(await sync(0, { big: 'x'.repeat(2_100_000) })).toEqual({ status: 'too-big' });
    expect(await stored()).toEqual(before);
  });
});
