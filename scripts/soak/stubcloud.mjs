#!/usr/bin/env node
// A stand-in for the game's cloud, for fault F8 (soak plan section 4 "Cloud"). The game talks to Supabase through
// supabase-js (REST under <url>/rest/v1/..., sign-in under /auth/v1, live rooms over a websocket). A soak build is
// made with
//   VITE_SUPABASE_URL=http://127.0.0.1:<port>/stub VITE_SUPABASE_ANON_KEY=soak npm run build -- --outDir dist-stub
// and this server answers every call with 200, 503, 401 or a stall, chosen by the seed. The live project is NEVER
// in any URL: assertLocalUrl() refuses any host but 127.0.0.1 or localhost, the server binds only to 127.0.0.1,
// and the soak's own network guards still block everything that leaves the machine.
//   node scripts/soak/stubcloud.mjs --port 8799 --seed 7 [--stall-ms 30000]
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { mulberry32 } from './rng.mjs';

export const STUB_PATH = '/stub';
export const DEFAULT_PORT = 8799;
export const MODES = Object.freeze(['200', '503', '401', 'stall']);
// Share of each answer when nothing forces one (healthy most of the time, a bad answer now and then).
export const DEFAULT_WEIGHTS = Object.freeze({ 200: 0.55, 503: 0.2, 401: 0.1, stall: 0.15 });

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);
export const isLocalHost = (host) => LOCAL_HOSTS.has(String(host ?? '').toLowerCase());

// Throws unless the address is plain http to 127.0.0.1 or localhost. The one gate every use of a cloud URL passes.
export function assertLocalUrl(url) {
  let u;
  try { u = new URL(String(url)); } catch { throw new Error(`stub cloud: "${url}" is not a URL`); }
  if (u.protocol !== 'http:') throw new Error(`stub cloud: only http to this machine is allowed, not ${u.protocol}//${u.hostname}`);
  if (!isLocalHost(u.hostname)) throw new Error(`stub cloud: refusing host "${u.hostname}"; only 127.0.0.1 or localhost (never the live project)`);
  return u;
}

// The build environment for a stub build, or a throw when the port is not usable.
export function stubBuildEnv(port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`stub cloud: bad port "${port}"`);
  const url = `http://127.0.0.1:${port}${STUB_PATH}`;
  assertLocalUrl(url);
  return { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: 'soak' };
}

// One seeded draw -> a mode. weights need not sum to 1.
export function chooseMode(rnd, weights = DEFAULT_WEIGHTS) {
  const total = MODES.reduce((n, m) => n + (weights[m] ?? 0), 0);
  let x = rnd() * total;
  for (const m of MODES) { x -= weights[m] ?? 0; if (x < 0) return m; }
  return '200';
}

const CORS = (req) => ({
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
  'access-control-expose-headers': '*',
  'access-control-max-age': '600',
});

export function startStubCloud({ port = DEFAULT_PORT, seed = 1, weights = DEFAULT_WEIGHTS, stallMs = 30e3, forced = null } = {}) {
  const rnd = mulberry32(seed >>> 0);
  const stats = { total: 0, '200': 0, '503': 0, '401': 0, stall: 0, preflight: 0, upgrades: 0 };
  let forceMode = forced;
  const timers = new Set();
  const server = createServer((req, res) => {
    const headers = CORS(req);
    if (req.method === 'OPTIONS') { stats.preflight += 1; res.writeHead(204, headers).end(); return; }
    const path = (req.url ?? '/').split('?')[0];
    if (!path.startsWith(`${STUB_PATH}/`) && path !== STUB_PATH) { res.writeHead(404, headers).end('not the stub'); return; }
    req.resume(); // the body is never needed
    const mode = forceMode ?? chooseMode(rnd, weights);
    stats.total += 1; stats[mode] += 1;
    const json = (status, body, extra = {}) => { res.writeHead(status, { ...headers, 'content-type': 'application/json', ...extra }).end(JSON.stringify(body)); };
    if (mode === '200') json(200, /\/rpc\//.test(path) ? { ok: true } : []);
    else if (mode === '503') json(503, { code: '503', message: 'stub: service unavailable' }, { 'retry-after': '5' });
    else if (mode === '401') json(401, { code: '401', message: 'Invalid API key', hint: 'soak stub' });
    else {
      // stall: say nothing for a while, then give up with a 504 (or nothing if the page already hung up)
      const t = setTimeout(() => { timers.delete(t); if (!res.destroyed) json(504, { code: '504', message: 'stub: timed out' }); }, stallMs);
      timers.add(t);
      res.on('close', () => { clearTimeout(t); timers.delete(t); });
    }
  });
  server.on('upgrade', (req, socket) => { stats.upgrades += 1; socket.destroy(); }); // live rooms: refused
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => {
      const p = server.address().port;
      const url = `http://127.0.0.1:${p}${STUB_PATH}`;
      assertLocalUrl(url);
      ok({
        server, port: p, url, stats,
        // F8: force one answer for every call (null hands the choice back to the seed)
        setMode(m) { if (m !== null && !MODES.includes(String(m))) throw new Error(`stub cloud: unknown mode "${m}"`); forceMode = m === null ? null : String(m); },
        get mode() { return forceMode; },
        close: () => new Promise((r) => { for (const t of timers) clearTimeout(t); timers.clear(); server.closeAllConnections?.(); server.close(r); }),
      });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2);
  const val = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
  for (const x of a) if (x === '--host') { console.error('stubcloud: no --host; it binds 127.0.0.1 only'); process.exit(1); }
  const port = Number(val('--port') ?? DEFAULT_PORT);
  const seed = Number(val('--seed') ?? 1);
  const stallMs = Number(val('--stall-ms') ?? 30e3);
  let env;
  try { env = stubBuildEnv(port); } catch (e) { console.error(e.message); process.exit(1); }
  startStubCloud({ port, seed, stallMs }).then((s) => {
    console.log(`stub cloud on ${s.url} (seed ${seed}); build with VITE_SUPABASE_URL=${env.VITE_SUPABASE_URL} VITE_SUPABASE_ANON_KEY=${env.VITE_SUPABASE_ANON_KEY}`);
    for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => { s.close().then(() => { console.log(JSON.stringify(s.stats)); process.exit(0); }); });
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
