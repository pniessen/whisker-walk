// Static checks on supabase/migrations/*.sql. Pure text analysis: the SQL is
// never run and no database is contacted. The migrations are copies of the
// owner-run files in docs/supabase-*.sql (see supabase/README.md).
//
// What this pins, in plain words:
//   1. every table the migrations create has row level security switched on;
//   2. the FINAL privileges of the public (anon) key on tables: nothing, except
//      INSERT on the two opt-in report tables; and no non-insert policy exists;
//   3. every SECURITY DEFINER function pins its search_path, and is either
//      granted to anon on purpose or has EXECUTE taken away from PUBLIC;
//   4. every function/table the game client names exists in the SQL;
//   5. the keep-alive workflow's function exists and is cheap and read-only.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const MIG_DIR = new URL('supabase/migrations/', ROOT);
const HIST_DIR = new URL('supabase/history/', ROOT);

const read = (url) => readFileSync(url, 'utf8');
const files = (dir) => readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

// Drop /* ... */ blocks (the owner-only STEP 0/5 and rollback blocks, which are
// NOT run) and then `--` comments. No SQL string in these files holds `--`.
function stripComments(sql) {
  return sql.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '');
}

const migrations = files(MIG_DIR).map((name) => {
  const raw = read(new URL(name, MIG_DIR));
  return { name, raw, sql: stripComments(raw) };
});
const history = files(HIST_DIR).map((name) => {
  const raw = read(new URL(name, HIST_DIR));
  return { name, raw, sql: stripComments(raw) };
});
const allSql = migrations.map((m) => m.sql).join('\n');

// ---- tiny "final state" simulator (statements are matched one at a time) ----

const stmts = (sql) => sql.split(/;\s*(?:\n|$)/).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);

/** Tables created, in the order the migrations create them. */
function createdTables(list) {
  const out = [];
  for (const m of list) {
    for (const x of m.sql.matchAll(/create table if not exists public\.([a-z_]+)\s*\(/gi)) out.push({ table: x[1].toLowerCase(), file: m.name });
  }
  return out;
}

/** Which tables anon holds a table privilege on at the end, and which. */
function anonTablePrivileges(list) {
  const priv = new Map(); // table -> Set of privileges ('all' expands)
  for (const m of list) {
    for (const s of stmts(m.sql)) {
      let g = s.match(/^grant (.+?) on (?:table )?public\.([a-z_]+) to (.+)$/i);
      if (g && !/^execute\b/i.test(g[1]) && /\banon\b/i.test(g[3])) {
        const set = priv.get(g[2]) ?? new Set();
        for (const p of g[1].toLowerCase().split(',')) set.add(p.trim().replace(/\(.*\)$/, '') || p.trim());
        priv.set(g[2], set);
        continue;
      }
      let r = s.match(/^revoke (.+?) on (?:table )?public\.([a-z_]+) from (.+)$/i);
      if (r && !/^execute\b/i.test(r[1]) && /\banon\b/i.test(r[3])) {
        if (/^all\b/i.test(r[1])) priv.delete(r[2]);
        else {
          const set = priv.get(r[2]);
          if (set) for (const p of r[1].toLowerCase().split(',')) set.delete(p.trim());
        }
      }
    }
  }
  for (const [t, set] of [...priv]) if (set.size === 0) priv.delete(t);
  return priv;
}

/** Function definitions: name, argument text, whether security definer, whether search_path is set. */
function functionDefs(list) {
  const defs = [];
  for (const m of list) {
    // the header runs from "create or replace function" to the first dollar quote
    for (const x of m.sql.matchAll(/create or replace function public\.([a-z_0-9]+)\s*\(([\s\S]*?)\)\s*(returns[\s\S]*?)\$[a-z_]*\$/gi)) {
      const head = x[3];
      defs.push({
        name: x[1].toLowerCase(),
        args: x[2].replace(/\s+/g, ' ').trim(),
        definer: /security definer/i.test(head),
        searchPath: /set search_path\s*=\s*public\s*,\s*pg_temp/i.test(head),
        file: m.name,
      });
    }
  }
  return defs;
}

/** Final EXECUTE state per function name: { anon: bool, public: bool } after replaying grants and revokes. */
function executeState(list, names) {
  const st = new Map(names.map((n) => [n, { anon: false, public: true }])); // Postgres default: PUBLIC may execute
  for (const m of list) {
    for (const s of stmts(m.sql)) {
      const g = s.match(/^grant execute on function public\.([a-z_0-9]+)\b.* to (.+)$/i);
      if (g && st.has(g[1])) {
        if (/\banon\b/i.test(g[2])) st.get(g[1]).anon = true;
        if (/\bpublic\b/i.test(g[2])) st.get(g[1]).public = true;
        continue;
      }
      const r = s.match(/^revoke execute on function public\.([a-z_0-9]+)\b.* from (.+)$/i);
      if (r && st.has(r[1])) {
        if (/\banon\b/i.test(r[2])) st.get(r[1]).anon = false;
        if (/\bpublic\b/i.test(r[2])) st.get(r[1]).public = false;
      }
    }
  }
  return st;
}

// What anon can really call = granted to anon, or still open to PUBLIC.
const callable = (e) => e.anon || e.public;

describe('supabase/migrations layout', () => {
  it('has numbered, gap-free, ordered files, each starting with a source header', () => {
    expect(migrations.length).toBeGreaterThanOrEqual(9);
    const numbers = migrations.map((m) => Number(m.name.slice(0, 4)));
    expect(numbers).toEqual(numbers.map((_, i) => i + 1));
    migrations.forEach((m, i) => {
      const n = numbers[i];
      expect(m.name, m.name).toMatch(new RegExp(`^${String(n).padStart(4, '0')}_[a-z0-9_]+\\.sql$`));
      expect(m.raw.split('\n')[0], m.name).toMatch(/^-- .*docs\/supabase-[a-z0-9-]+\.sql/);
    });
  });

  it('comment blocks are balanced, so the stripped SQL is what actually runs', () => {
    for (const m of [...migrations, ...history]) {
      expect((m.raw.match(/\/\*/g) ?? []).length, m.name).toBe((m.raw.match(/\*\//g) ?? []).length);
    }
  });

  it('each migration copied from docs/ is byte-identical to its source (modulo the header line / split)', () => {
    const whole = {
      '0001_setup_v7_v8_saves_profiles.sql': 'docs/supabase-setup.sql',
      '0002_colony.sql': 'docs/supabase-colony.sql',
      '0003_limits_v10.sql': 'docs/supabase-v10-limits.sql',
      '0007_crash_reports_v12.sql': 'docs/supabase-v12-crash-reports.sql',
      '0008_perf_reports_v13.sql': 'docs/supabase-v13-perf-reports.sql',
      '0009_revoke_old_functions.sql': 'docs/supabase-v14-revoke-old-functions.sql',
      '0010_coop_rooms_private.sql': 'docs/supabase-v15-private-rooms.sql',
      '0011_telemetry_v16.sql': 'docs/supabase-v16-telemetry.sql',
      '0012_report_retention_v17.sql': 'docs/supabase-v17-report-retention.sql',
      '0013_android_product.sql': 'docs/supabase-v18-android-product.sql',
    };
    for (const [mig, src] of Object.entries(whole)) {
      const m = migrations.find((x) => x.name === mig);
      expect(m, mig).toBeTruthy();
      expect(m.raw.split('\n').slice(1).join('\n'), mig).toBe(read(new URL(src, ROOT)));
    }
    // v11 is split at its "══ STEP" lines: the three parts, minus headers, cover the source
    const v11 = read(new URL('docs/supabase-v11-cat-login.sql', ROOT)).split('\n');
    const part = (name) => migrations.find((x) => x.name.startsWith(name)).raw.split('\n').slice(1);
    const joined = [...part('0004_'), ...part('0005_'), ...part('0006_')].join('\n');
    // source line 309 and 411-412 are blank separator lines; compare without blank lines
    const nb = (s) => s.split('\n').filter((l) => l.trim() !== '').join('\n');
    expect(nb(joined)).toBe(nb(v11.join('\n')));
  });
});

describe('row level security', () => {
  const tables = createdTables(migrations);

  it('finds the tables the schema is known to have', () => {
    const names = tables.map((t) => t.table);
    for (const t of ['saves', 'profiles', 'friendships', 'ww_rate', 'colonies', 'colony_members', 'colony_trades',
      'ww_salt', 'ww_limits', 'ww_counts', 'ww_cleanup_state', 'hops', 'crash_reports', 'perf_reports']) {
      expect(names, t).toContain(t);
    }
  });

  it('every table created in the migrations has `enable row level security`', () => {
    for (const { table, file } of tables) {
      expect(allSql, `${table} (created in ${file})`).toMatch(new RegExp(`alter table public\\.${table} enable row level security`, 'i'));
    }
  });

  it('RLS is never switched off again', () => {
    expect(allSql).not.toMatch(/disable row level security/i);
    expect(allSql).not.toMatch(/no force row level security/i);
  });
});

describe('what the public (anon) key can do to tables, final state', () => {
  const priv = anonTablePrivileges(migrations);
  const tables = createdTables(migrations).map((t) => t.table);

  it('anon holds NO table privilege anywhere except INSERT on the two report tables', () => {
    const got = Object.fromEntries([...priv].map(([t, set]) => [t, [...set].sort()]));
    expect(got).toEqual({ crash_reports: ['insert'], perf_reports: ['insert'] });
  });

  it('in particular saves, profiles and friendships are closed to anon (v8 section 7 and STEP B are in 0001)', () => {
    for (const t of ['saves', 'profiles', 'friendships', 'ww_rate']) expect(priv.has(t), t).toBe(false);
  });

  it('every grant/revoke names a table the migrations create', () => {
    for (const t of priv.keys()) expect(tables).toContain(t);
  });

  it('the only policies are INSERT-only ones on the two report tables; no public read policy exists', () => {
    const policies = [...allSql.matchAll(/create policy\s+([a-z_]+)\s+on public\.([a-z_]+)\s+for\s+([a-z]+)/gi)].map((x) => [x[2], x[3].toLowerCase()]);
    expect(policies.sort()).toEqual([['crash_reports', 'insert'], ['perf_reports', 'insert']]);
  });

  it('no migration grants to authenticated or PUBLIC on a table', () => {
    for (const s of stmts(allSql)) {
      if (/^grant /i.test(s) && !/^grant execute/i.test(s) && !/^grant usage/i.test(s)) {
        expect(s, s).not.toMatch(/\b(authenticated|public|service_role)\s*$/i);
        expect(s, s).toMatch(/ to anon$/i);
      }
    }
  });

  it('a migration never grants anon a table privilege that a later migration revokes (nothing is granted then taken back)', () => {
    // Stated precisely: replay the migrations one at a time; after each, anon's table
    // privileges may only gain INSERT on crash_reports / perf_reports. Any other table
    // appearing at any step (even if a later step revokes it) would be a window.
    for (let i = 1; i <= migrations.length; i++) {
      const p = anonTablePrivileges(migrations.slice(0, i));
      for (const t of p.keys()) expect(['crash_reports', 'perf_reports'], `${migrations[i - 1].name}: ${t}`).toContain(t);
    }
  });
});

describe('SECURITY DEFINER functions', () => {
  const defs = functionDefs(migrations);
  const definers = defs.filter((d) => d.definer);

  it('finds a sensible number of functions', () => {
    expect(defs.length).toBeGreaterThan(30);
    expect(definers.length).toBe(defs.length); // every function in this schema is security definer
  });

  it('every security definer function sets search_path = public, pg_temp', () => {
    for (const d of definers) expect(d.searchPath, `${d.name}(${d.args}) in ${d.file}`).toBe(true);
  });

  it('every definition of one name has the same argument list (no accidental overloads)', () => {
    const sig = new Map();
    for (const d of defs) {
      const types = d.args.split(',').map((a) => a.trim().split(/\s+/).slice(1).join(' ').toLowerCase()).join(',');
      const prev = sig.get(d.name);
      if (prev !== undefined) expect(types, `${d.name} in ${d.file}`).toBe(prev);
      sig.set(d.name, types);
    }
  });

  it('a security definer function is either on the anon allow-list or has EXECUTE removed from PUBLIC', () => {
    const names = [...new Set(definers.map((d) => d.name))];
    const st = executeState(migrations, names);
    for (const n of names) {
      const e = st.get(n);
      // callable-by-anon means: granted on purpose (listed below) -- never merely "forgot to revoke"
      if (!e.anon) expect(e.public, `${n} is open to PUBLIC without an explicit anon grant`).toBe(false);
    }
  });

  it('the anon-callable set is exactly the game-facing functions (internal helpers stay closed)', () => {
    const names = [...new Set(definers.map((d) => d.name))];
    const st = executeState(migrations, names);
    const open = names.filter((n) => callable(st.get(n))).sort();
    expect(open).toEqual([
      'colony_dress', 'colony_feed', 'colony_invite_answer', 'colony_invite_join', 'colony_invite_open',
      'colony_sync', 'colony_trade_answer', 'colony_trade_cancel', 'colony_trade_offer',
      'coop_room_join', 'coop_room_kick', 'coop_room_leave', 'coop_room_open', 'coop_topic_ok',
      'delete_player', 'delete_save',
      'find_by_friend_code', 'friendships_of',
      'hop_answer', 'hop_join', 'hop_open', 'hop_poll',
      'load_save', 'peek_save', 'profiles_by_ids', 'record_friend_greet', 'rotate_cat_code',
      'sync_save', 'upsert_profile', 'upsert_save',
      'ww_cleanup_tick',
    ]);
  });

  it('no game function is executable by PUBLIC or `authenticated`: only anon (granted) or nobody (0009 closes the older ones)', () => {
    const names = [...new Set(definers.map((d) => d.name))];
    const st = executeState(migrations, names);
    const authed = new Map(names.map((n) => [n, true])); // default privileges let PUBLIC (so authenticated) execute
    for (const m of migrations) {
      for (const s of stmts(m.sql)) {
        const r = s.match(/^revoke execute on function public\.([a-z_0-9]+)\b.* from (.+)$/i);
        if (r && authed.has(r[1]) && /\b(authenticated|public)\b/i.test(r[2])) authed.set(r[1], false);
        const g = s.match(/^grant execute on function public\.([a-z_0-9]+)\b.* to (.+)$/i);
        if (g && authed.has(g[1]) && /\b(authenticated|public)\b/i.test(g[2])) authed.set(g[1], true);
      }
    }
    for (const n of names) {
      expect(st.get(n).public, `${n} is still open to PUBLIC`).toBe(false);
      expect(authed.get(n), `${n} is still executable by authenticated`).toBe(false);
    }
  });

  it('0009 revokes exactly the older anon-granted functions from PUBLIC and authenticated, and re-grants anon (no game function is cut off)', () => {
    const m = migrations.find((x) => x.name.startsWith('0009_'));
    const rev = [...stmts(m.sql)].map((s) => s.match(/^revoke execute on function public\.([a-z_0-9]+)\(.*\) from public, authenticated$/i)).filter(Boolean).map((x) => x[1]).sort();
    const gr = [...stmts(m.sql)].map((s) => s.match(/^grant execute on function public\.([a-z_0-9]+)\(.*\) to anon$/i)).filter(Boolean).map((x) => x[1]).sort();
    expect(rev).toEqual(['colony_dress', 'colony_feed', 'colony_invite_answer', 'colony_invite_join', 'colony_invite_open',
      'colony_sync', 'colony_trade_answer', 'colony_trade_cancel', 'colony_trade_offer', 'delete_player', 'delete_save',
      'find_by_friend_code', 'friendships_of', 'load_save', 'profiles_by_ids', 'record_friend_greet', 'upsert_profile', 'upsert_save']);
    expect(gr).toEqual(rev);
    expect(m.sql).not.toMatch(/revoke[^;]*\banon\b/i);
  });

  it('the owner-only probe in v10 STEP 0 is NOT part of the run SQL (it sits in a comment block)', () => {
    expect(allSql).not.toMatch(/ww_header_probe/);
    expect(migrations.find((m) => m.name.startsWith('0003_')).raw).toMatch(/ww_header_probe/);
  });
});

describe('private co-walk rooms (0010)', () => {
  const m = migrations.find((x) => x.name.startsWith('0010_'));
  it('the realtime policies let the public key in only while the channel name is a live room topic', () => {
    const pols = [...m.sql.matchAll(/create policy\s+([a-z_]+)\s+on realtime\.messages\s+for\s+([a-z]+)\s+to\s+([a-z]+)\s+(using|with check)\s*\(([\s\S]*?)\);/gi)];
    expect(pols.map((x) => [x[2].toLowerCase(), x[3].toLowerCase()]).sort()).toEqual([['insert', 'anon'], ['select', 'anon']]);
    for (const x of pols) {
      expect(x[5]).toMatch(/coop_topic_ok\(realtime\.topic\(\)\)/);
      expect(x[5]).toMatch(/extension in \('broadcast', 'presence'\)/);
    }
  });
  it('only the migration touches realtime.messages, and it never switches its security off', () => {
    for (const x of migrations) if (x !== m) expect(x.sql).not.toMatch(/realtime\.messages/);
    expect(m.sql).not.toMatch(/disable row level security|to (public|authenticated)\b/i);
  });
  it('the topic is long and random, and the room code is 6 characters of the shared alphabet', () => {
    expect(m.sql).toMatch(/gen_random_uuid\(\)::text \|\| gen_random_uuid\(\)::text/);
    expect(m.sql).toContain("code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'");
  });
  it('wrong guesses are counted per cat, and a banned cat is refused before anything else is read', () => {
    expect(m.sql).toMatch(/ww_rate_over\('coopjoin:' \|\| p_player_id, 600, 20\)/);
    expect(m.sql).toMatch(/perform ww_rate_hit\('coopjoin:' \|\| p_player_id, 600, 20\)/);
    expect(m.sql).toMatch(/if coalesce\(v_banned, false\) then\s+return jsonb_build_object\('status', 'removed'\)/);
  });
  it('the client names the same functions, and the code alphabet in SQL is the game\'s', () => {
    const alpha = readFileSync(new URL('src/codealphabet.js', ROOT), 'utf8').match(/CODE_ALPHABET = '([A-Z0-9]+)'/)[1];
    expect(m.sql).toContain(alpha);
    for (const f of ['coop_room_open', 'coop_room_join', 'coop_room_kick', 'coop_room_leave']) expect(readFileSync(new URL('src/cloud.js', ROOT), 'utf8')).toContain(`'${f}'`);
  });
});

describe('history/ (pre-v8 upgrade path, not part of a fresh apply)', () => {
  it('its functions also pin search_path, and v8 STEP B sits inside a comment', () => {
    for (const d of functionDefs(history)) expect(d.searchPath, `${d.name} in ${d.file}`).toBe(true);
    const v8 = history.find((h) => h.name === 'v8_hardening.sql');
    expect(v8.sql).not.toMatch(/drop policy if exists profiles_public_read/i);
    expect(v8.raw).toMatch(/drop policy if exists profiles_public_read/i);
  });
  it('every function in history/ is re-defined (or superseded) by the migrations', () => {
    const inMig = new Set(functionDefs(migrations).map((d) => d.name));
    for (const d of functionDefs(history)) expect(inMig.has(d.name), d.name).toBe(true);
  });
});

describe('the game client against the SQL', () => {
  const clientSrc = readFileSync(new URL('src/cloud.js', ROOT), 'utf8');

  // names passed as the first string argument to the client's RPC helpers
  const rpcNames = new Set(
    [...clientSrc.matchAll(/\b(?:rpc|readRows|v11|deleteCall|hopCall|coopCall)\(\s*'([a-z_0-9]+)'/g)].map((x) => x[1]),
  );
  const defNames = new Set(functionDefs(migrations).map((d) => d.name));
  const st = executeState(migrations, [...defNames]);

  // Functions the client names that the SQL intentionally does not define: none today.
  const INTENTIONALLY_MISSING = new Set([]);

  it('finds the RPCs the client calls', () => {
    for (const n of ['upsert_save', 'load_save', 'peek_save', 'sync_save', 'rotate_cat_code', 'hop_open', 'hop_join',
      'hop_answer', 'hop_poll', 'profiles_by_ids', 'find_by_friend_code', 'friendships_of', 'delete_save', 'delete_player',
      'colony_sync', 'colony_trade_cancel']) expect(rpcNames.has(n), n).toBe(true);
    expect(rpcNames.size).toBeGreaterThanOrEqual(25);
  });

  it('every RPC the client calls is defined in the migrations (or listed as intentionally missing)', () => {
    for (const n of rpcNames) {
      if (INTENTIONALLY_MISSING.has(n)) continue;
      expect(defNames.has(n), `${n} is called by src/cloud.js but no migration defines it`).toBe(true);
    }
  });

  it('every RPC the client calls is executable by the anon key', () => {
    for (const n of rpcNames) {
      if (INTENTIONALLY_MISSING.has(n)) continue;
      expect(callable(st.get(n)), n).toBe(true);
    }
  });

  it('the client has no RPC named in src/ outside cloud.js', () => {
    const others = [];
    const walk = (dirUrl) => {
      for (const e of readdirSync(dirUrl, { withFileTypes: true })) {
        const u = new URL(e.name + (e.isDirectory() ? '/' : ''), dirUrl);
        if (e.isDirectory()) walk(u);
        else if (/\.js$/.test(e.name) && e.name !== 'cloud.js') {
          const t = readFileSync(u, 'utf8');
          for (const x of t.matchAll(/\.rpc\(\s*['"]([a-z_0-9]+)['"]/g)) others.push(`${e.name}:${x[1]}`);
        }
      }
    };
    walk(new URL('src/', ROOT));
    // any other direct .rpc() caller must name a function the SQL defines
    for (const o of others) expect(defNames.has(o.split(':')[1]), o).toBe(true);
  });

  it('tables the client names with .from() exist; profiles and friendships are read only through RPCs', () => {
    const tables = new Set(createdTables(migrations).map((t) => t.table));
    const fromNames = new Set();
    for (const f of ['src/cloud.js', 'src/crashlog.js', 'src/perfupload.js', 'src/telemetry.js']) {
      const t = readFileSync(new URL(f, ROOT), 'utf8');
      for (const x of t.matchAll(/\.from\(\s*['"]([a-z_]+)['"]/g)) fromNames.add(x[1]);
      // the report senders post with plain fetch (src/logsend.js, so the family build needs no cloud client): postReport('table', ...)
      for (const x of t.matchAll(/postReport\(\s*['"]([a-z_]+)['"]/g)) fromNames.add(x[1]);
    }
    for (const t of ['crash_reports', 'perf_reports']) expect(fromNames.has(t), t).toBe(true);
    // the old table-select fallback is gone (audit finding 5): no table read, no PostgREST filter string
    for (const t of ['profiles', 'friendships']) expect(fromNames.has(t), t).toBe(false);
    expect(clientSrc).not.toMatch(/\bselect\(\s*'(?:profiles|friendships)'/);
    for (const t of fromNames) expect(tables.has(t), t).toBe(true);
    // insert-only tables: the client must not select from them (anon has no select)
    const priv = anonTablePrivileges(migrations);
    for (const t of ['crash_reports', 'perf_reports']) expect([...priv.get(t)]).toEqual(['insert']);
    const reportSenders = ['src/crashlog.js', 'src/perfupload.js', 'src/telemetry.js', 'src/logsend.js'].map((f) => readFileSync(new URL(f, ROOT), 'utf8')).join('\n');
    // the one sender only ever POSTs to /rest/v1/<table>, and never asks for the row back
    const send = readFileSync(new URL('src/logsend.js', ROOT), 'utf8');
    expect(send).toMatch(/method: 'POST'/);
    expect(send).toMatch(/return=minimal/);
    expect(send).not.toMatch(/method: '(?:GET|PATCH|PUT|DELETE)'|\/rpc\//);
    expect(reportSenders).not.toMatch(/\.from\('(?:crash|perf)_reports'\)\s*\.select/);
    expect(reportSenders).not.toMatch(/\.insert\([^)]*\)\s*\.select/);
  });

  it('profiles and friendships are closed to anon, which is why the client reads them only through the RPCs', () => {
    // after 0001 anon has no privilege on these tables: a direct select could only error,
    // so cloud.js no longer has one (audit finding 5).
    const priv = anonTablePrivileges(migrations);
    expect(priv.has('profiles')).toBe(false);
    expect(priv.has('friendships')).toBe(false);
  });
});

describe('v17: reports kept 180 days (0012)', () => {
  const v17 = migrations.find((m) => m.name === '0012_report_retention_v17.sql');
  it('the gate deletes report rows older than 180 days, keeps the rate limit, and stays uncallable by anon', () => {
    expect(v17).toBeTruthy();
    const sql = v17.sql ?? v17.text ?? '';
    expect(sql).toMatch(/delete from public\.crash_reports where created_at < now\(\) - interval '180 days'/);
    expect(sql).toMatch(/delete from public\.perf_reports where created_at < now\(\) - interval '180 days'/);
    expect(sql).toMatch(/ww_hit\(/);
    expect(sql).toMatch(/revoke execute on function public\.ww_report_gate\(\) from public, anon, authenticated/);
    expect(sql).not.toMatch(/\b(?:drop table|truncate|delete from public\.(?!crash_reports|perf_reports))/i);
  });
});

describe('v16: central play and speed reports (0011)', () => {
  const v16 = migrations.find((m) => m.name === '0011_telemetry_v16.sql');
  const sql = v16.sql;
  // The detail check's pattern, as Postgres reads it (standard strings: a backslash is a backslash).
  const pattern = sql.match(/detail::text ~ '([^']+)'/)[1];
  const detailOk = (text) => new RegExp(pattern).test(text);
  // How Postgres prints a jsonb object: keys sorted by length then bytes, ": " and ", " between.
  const jsonbText = (o) => `{${Object.keys(o).sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0)).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(o[k])}`).join(', ')}}`;

  it('both report tables get a product column limited to the five products', () => {
    for (const t of ['crash_reports', 'perf_reports']) {
      expect(sql).toMatch(new RegExp(`alter table public\\.${t} add column if not exists product text not null default 'web'`));
      expect(sql).toMatch(new RegExp(`${t}_product_check\\s+check \\(product in \\('web', 'ios-app', 'board', 'family', 'swift'\\)\\)`));
    }
  });

  it('perf_reports takes exactly the seven kinds, and one bounded detail object', () => {
    expect(sql).toMatch(/check \(kind in \('summary', 'rung', 'session', 'walk', 'warn', 'use', 'step'\)\)/);
    expect(sql).toMatch(/add column if not exists detail jsonb not null default '\{\}'::jsonb/);
    expect(sql).toMatch(/jsonb_typeof\(detail\) = 'object'/);
    expect(sql).toMatch(/pg_column_size\(detail\) <= 1024/);
  });

  it('the detail check takes flat ids and numbers, and refuses names, typed text, nesting and too many keys', () => {
    expect(detailOk('{}')).toBe(true);
    expect(detailOk(jsonbText({ end: 'home', secs: 412, load_ms: 1830.5, ok: true, 'sheet:menu': 3, 'place:woods': 1, fps_min: -1 }))).toBe(true);
    expect(detailOk(jsonbText({ name: 'Mittens' }))).toBe(false); // a capital
    expect(detailOk(jsonbText({ typed: 'hello there' }))).toBe(false); // a space
    expect(detailOk(jsonbText({ code: 'ABCD-1234' }))).toBe(false);
    expect(detailOk(jsonbText({ a: { b: 1 } }))).toBe(false);
    expect(detailOk(jsonbText({ a: [1, 2] }))).toBe(false);
    expect(detailOk(jsonbText({ a: null }))).toBe(false);
    expect(detailOk(jsonbText({ a: 'x'.repeat(41) }))).toBe(false);
    expect(detailOk(jsonbText({ ['k'.repeat(41)]: 1 }))).toBe(false);
    const many = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, i]));
    expect(detailOk(jsonbText(many(40)))).toBe(true);
    expect(detailOk(jsonbText(many(41)))).toBe(false);
  });

  it('every detail the game builds passes the check', async () => {
    const { cleanDetail } = await import('../src/telemetry.js');
    const samples = [
      { startup_ms: 812.4, ready_ms: 1500, prev: 'clean', cores: 8, dpr: 2 },
      { what: 'job-step', id: 'woods-carry', step: 2, out: 'done', secs: 41, help: 2, retries: 0 },
      { Name: 'Mittens', 'bad key': 1, text: 'two words', nested: { a: 1 }, list: [1], huge: 1e40, ok: 'fine' },
      Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`place:p${i}`, i])),
    ];
    for (const d of samples) expect(detailOk(jsonbText(cleanDetail(d))), JSON.stringify(cleanDetail(d))).toBe(true);
  });

  it('a rate limit on both tables: a security-definer gate that drops a row over the v10 limit', () => {
    expect(sql).toMatch(/create or replace function public\.ww_report_gate\(\)\s+returns trigger language plpgsql security definer set search_path = public, pg_temp/);
    expect(sql).toMatch(/revoke execute on function public\.ww_report_gate\(\) from public, anon, authenticated/);
    for (const t of ['crash_reports', 'perf_reports']) {
      expect(sql).toMatch(new RegExp(`create trigger ${t}_gate before insert on public\\.${t}\\s+for each row execute function public\\.ww_report_gate\\(\\)`));
    }
    for (const n of ['crash-report', 'perf-report']) {
      expect(sql).toMatch(new RegExp(`\\('${n}',\\s+3600,`));
      expect(sql).toMatch(new RegExp(`\\('${n}',\\s+86400,`));
    }
  });

  it('adds no grant and no policy, refuses to run without 0003/0007/0008, and ends with a verification query', () => {
    expect(sql).not.toMatch(/\bgrant\b/i);
    expect(sql).not.toMatch(/create policy/i);
    expect(sql).toMatch(/raise exception 'Whisker Walk v16/);
    expect(v16.raw).toMatch(/-- VERIFY[\s\S]*has_function_privilege\('anon', 'public\.ww_report_gate\(\)', 'execute'\)/);
  });
});

// PostgREST runs pg_safeupdate: an UPDATE or DELETE with no WHERE fails for any request through
// the REST API ("UPDATE requires a WHERE clause"), and PGlite does not load it, so only this text
// check catches one. The clean-up tick shipped with two and failed on its first live call (2026-12-08).
describe('pg_safeupdate', () => {
  it('every UPDATE and DELETE in the migrations has a WHERE', () => {
    const bad = [];
    for (const m of migrations) {
      for (const st of m.sql.split(';')) {
        const s = st.trim().replace(/\s+/g, ' ');
        const hit = s.match(/(?:^|\b(?:then|begin|loop|else|\$\$|\$function\$)\s+)((?:update|delete from)\s.*)$/i);
        if (hit && !/\bon conflict\b/i.test(s) && !/\bwhere\b/i.test(hit[1])) bad.push(`${m.name}: ${hit[1].slice(0, 80)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('keep-alive workflow', () => {
  const wf = readFileSync(new URL('.github/workflows/keepalive.yml', ROOT), 'utf8');

  it('calls profiles_by_ids, which exists, is anon-callable and is a stable read that uses no rate limits', () => {
    expect(wf).toMatch(/rest\/v1\/rpc\/profiles_by_ids/);
    expect(wf).toMatch(/\{"p_ids": \[\]\}/);
    const d = functionDefs(migrations).find((x) => x.name === 'profiles_by_ids');
    expect(d).toBeTruthy();
    expect(d.args).toMatch(/p_ids text\[\]/);
    const st = executeState(migrations, ['profiles_by_ids']).get('profiles_by_ids');
    expect(callable(st)).toBe(true);
    const body = allSql.match(/create or replace function public\.profiles_by_ids[\s\S]*?\$\$([\s\S]*?)\$\$/i);
    expect(body).toBeTruthy();
    expect(body[0]).toMatch(/\bstable\b/i);
    expect(body[1]).not.toMatch(/ww_rate_hit|ww_rate_over|ww_hit|ww_over|\binsert\b|\bupdate\b|\bdelete\b/i);
  });

  it('also runs the clean-up tick, which exists and is anon-callable, and keeps the ping first', () => {
    expect(wf).toMatch(/rest\/v1\/rpc\/ww_cleanup_tick/);
    expect(wf.indexOf('rpc/profiles_by_ids')).toBeLessThan(wf.indexOf('rpc/ww_cleanup_tick'));
    const st = executeState(migrations, ['ww_cleanup_tick']).get('ww_cleanup_tick');
    expect(callable(st)).toBe(true);
  });

  it('every file the workflow cites in docs/ still exists', () => {
    for (const x of wf.matchAll(/docs\/(supabase-[a-z0-9-]+\.sql)/g)) {
      expect(() => readFileSync(new URL(`docs/${x[1]}`, ROOT))).not.toThrow();
    }
  });
});

describe('v18: product android (0013)', () => {
  const m = migrations.find((x) => x.name === '0013_android_product.sql');
  it('re-adds both product checks with android, additive and idempotent', () => {
    expect(m).toBeTruthy();
    for (const t of ['crash_reports', 'perf_reports']) {
      expect(m.sql).toMatch(new RegExp(`drop constraint if exists ${t}_product_check`));
      expect(m.sql).toMatch(new RegExp(`${t}_product_check\\s+check \\(product in \\('web', 'ios-app', 'board', 'family', 'swift', 'android'\\)\\)`));
    }
    expect(m.sql).not.toMatch(/\b(delete|update|insert|drop table|drop column)\b/i);
  });
});
