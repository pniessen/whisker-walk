// The soak's static server for a built dist (the web build under /whisker-walk/, the iOS build under /).
//   - index.html with ?soak=1 in the address gets <script src="/__soak/bot.js?cfg=..."> as its first script, so the
//     bot (seeding, samplers, beacon) runs in any browser, with no DevTools. Without ?soak=1 the page is untouched.
//   - /__soak/bot.js?cfg=...  the bot bundle (scripts/soak/inject.mjs)
//   - /__soak/beat            POST: the page's heartbeat; appended to <runDir>/beats.ndjson, the latest kept as
//                             <runDir>/heartbeat.json and in memory; answers 204
//   - lan: bind 0.0.0.0 and report the LAN address (for a real device to open)
import { createServer } from 'node:http';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { botSource, encodeCfg } from './inject.mjs';

export const BASE = '/whisker-walk/';
export const MAX_BEAT_BYTES = 256 * 1024;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };

// The two builds' base paths: the website under /whisker-walk/, the iOS app and family builds relative ('./'), served at /.
export const BUILD_BASES = Object.freeze({ web: BASE, ios: '/' });
// A built index.html says which one it is: absolute /whisker-walk/ asset paths, or relative ones.
export function detectBase(root) {
  let html = '';
  try { html = readFileSync(join(root, 'index.html'), 'utf8'); } catch { return BASE; }
  const m = /(?:src|href)="([^"]*assets\/[^"]*)"/.exec(html);
  if (!m) return BASE;
  return m[1].startsWith(BASE) ? BASE : '/';
}

// URL path -> a file path inside root, or null (outside the base, or trying to leave root).
export function resolveRequest(root, urlPath, base = BASE) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]); } catch { return null; }
  if (!p.startsWith(base)) return null;
  let rel = p.slice(base.length);
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const full = resolve(root, normalize(rel));
  if (full !== resolve(root) && !full.startsWith(resolve(root) + sep)) return null;
  return full;
}

// The first non-internal IPv4 address, or null.
export function lanAddress(ifaces = networkInterfaces()) {
  for (const list of Object.values(ifaces)) for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) return a.address;
  return null;
}

const wantsSoak = (search) => /[?&]soak=1(?:&|$)/.test(search);
// Query values that may override the server's default options for one page load.
const QUERY_OVERRIDES = { seed: Number, place: String, cat: String, profile: String, plant: String, tv: Number, couch: Number, touch: Number };
export function cfgFor(defaults, search) {
  const o = { ...defaults };
  const q = new URLSearchParams(search);
  for (const [k, conv] of Object.entries(QUERY_OVERRIDES)) {
    if (!q.has(k)) continue;
    const v = conv(q.get(k));
    if (conv === Number ? Number.isFinite(v) : v) o[k] = v;
  }
  return o;
}

// <script> as the first thing in <head> (or at the very top when there is none).
export function injectBot(html, cfgText) {
  const tag = `<script src="/__soak/bot.js?cfg=${cfgText}"></script>`;
  const m = /<head[^>]*>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + tag + html.slice(m.index + m[0].length) : tag + html;
}

function readBody(req, limit) {
  return new Promise((ok, fail) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { fail(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    req.on('error', fail);
  });
}

// opts: { base: '/whisker-walk/' | '/' | 'auto' (default), lan, port, inject (default true), runDir, defaults (options for the bot) }
export function startServer(root, opts = {}) {
  const base = !opts.base || opts.base === 'auto' ? detectBase(root) : opts.base;
  const inject = opts.inject !== false;
  const defaults = opts.defaults ?? {};
  const runDir = opts.runDir ? resolve(opts.runDir) : null;
  if (runDir) mkdirSync(runDir, { recursive: true });
  let latest = null; let beatCount = 0; let beatBytes = 0;
  const BEAT_FILE_LIMIT = 50 * 1024 * 1024;

  async function onBeat(req, res) {
    if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }).end(); return; }
    let text;
    try { text = await readBody(req, MAX_BEAT_BYTES); } catch { res.writeHead(413).end(); return; }
    let beat;
    try { beat = JSON.parse(text); } catch { beat = { raw: text.slice(0, 500) }; }
    if (!beat || typeof beat !== 'object' || Array.isArray(beat)) beat = { value: beat };
    const rec = { recv: Date.now(), ...beat };
    latest = rec; beatCount += 1;
    if (runDir) {
      try {
        const line = `${JSON.stringify(rec)}\n`;
        if (beatBytes + line.length <= BEAT_FILE_LIMIT) { appendFileSync(join(runDir, 'beats.ndjson'), line); beatBytes += line.length; }
        writeFileSync(join(runDir, 'heartbeat.json'), `${JSON.stringify(rec)}\n`);
      } catch { /* a full disk must not stop the page */ }
    }
    res.writeHead(204).end();
  }

  const server = createServer(async (req, res) => {
    const [path, ...qs] = (req.url ?? '/').split('?');
    const search = qs.length ? `?${qs.join('?')}` : '';
    if (path === '/__soak/beat') { await onBeat(req, res); return; }
    if (path === '/__soak/bot.js') {
      let src;
      try { src = botSource(new URLSearchParams(search).get('cfg')); } catch { res.writeHead(400).end('bad cfg'); return; }
      res.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-store' }).end(src);
      return;
    }
    if (base !== '/' && (path === '/' || path === base.slice(0, -1))) { res.writeHead(302, { location: base + search }).end(); return; }
    const file = resolveRequest(root, req.url ?? '/', base);
    if (!file) { res.writeHead(404).end('not found'); return; }
    try {
      const s = await stat(file);
      if (!s.isFile()) throw new Error('not a file');
      let body = await readFile(file);
      if (inject && extname(file) === '.html' && file === resolve(root, 'index.html') && wantsSoak(search)) {
        body = Buffer.from(injectBot(body.toString('utf8'), encodeCfg(cfgFor(defaults, search))));
      }
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  const host = opts.lan ? '0.0.0.0' : '127.0.0.1';
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(opts.port ?? 0, host, () => {
      const port = server.address().port;
      const lanIp = opts.lan ? lanAddress() : null;
      const shown = opts.lan ? (lanIp ?? '0.0.0.0') : '127.0.0.1';
      ok({
        server, port, base, host, runDir, lanIp,
        url: `http://${shown}:${port}${base}`,
        localUrl: `http://127.0.0.1:${port}${base}`,
        latestBeat: () => latest,
        beats: () => beatCount,
        close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }),
      });
    });
  });
}
