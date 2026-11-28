import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { startServer, detectBase, lanAddress, injectBot, cfgFor, resolveRequest, BASE } from '../scripts/soak/server.mjs';
import { decodeCfg, encodeCfg, botSource } from '../scripts/soak/inject.mjs';
import { parseSoakArgs } from '../scripts/soak/args.mjs';
import { serveOnly } from '../scripts/soak.mjs';

const dirs = []; const servers = [];
afterEach(async () => { for (const s of servers.splice(0)) await s.close(); for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });
const tmp = () => { const d = mkdtempSync(join(tmpdir(), 'soakserver-')); dirs.push(d); return d; };
function fakeDist(kind) {
  const d = tmp();
  mkdirSync(join(d, 'assets'));
  const pre = kind === 'web' ? '/whisker-walk/' : './';
  writeFileSync(join(d, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><script type="module" src="${pre}assets/index-x.js"></script></head><body>game</body></html>`);
  writeFileSync(join(d, 'assets', 'index-x.js'), 'console.log(1)');
  return d;
}
const start = async (dist, o = {}) => { const s = await startServer(dist, o); servers.push(s); return s; };
const text = async (url, init) => { const r = await fetch(url, init); return { status: r.status, body: await r.text(), headers: r.headers }; };

describe('injection', () => {
  it('index.html gets the bot script first, only with ?soak=1', async () => {
    const s = await start(fakeDist('web'), { defaults: { seed: 7, place: 'moon' } });
    const on = await text(`${s.url}?soak=1&perf=1`);
    expect(on.body).toMatch(/<head><script src="\/__soak\/bot\.js\?cfg=[A-Za-z0-9_-]+"><\/script><meta charset/);
    const cfg = /cfg=([A-Za-z0-9_-]+)/.exec(on.body)[1];
    expect(decodeCfg(cfg)).toMatchObject({ seed: 7, place: 'moon' });
    for (const q of ['', '?perf=1', '?soak=0', '?soak=10', '?xsoak=1']) expect((await text(`${s.url}${q}`)).body, q).not.toContain('__soak');
  });

  it('the address can override seed and place; junk is ignored', () => {
    expect(cfgFor({ seed: 1, place: 'reef' }, '?soak=1&seed=42&place=moon')).toMatchObject({ seed: 42, place: 'moon' });
    expect(cfgFor({ seed: 1 }, '?soak=1&seed=abc')).toMatchObject({ seed: 1 });
    expect(injectBot('<p>x</p>', 'abc')).toBe('<script src="/__soak/bot.js?cfg=abc"></script><p>x</p>');
  });

  it('--inject cdp leaves the page alone (inject: false)', async () => {
    const s = await start(fakeDist('web'), { inject: false });
    expect((await text(`${s.url}?soak=1`)).body).not.toContain('__soak');
  });

  it('/__soak/bot.js is the whole bot as valid script, with the seed in its config', async () => {
    const s = await start(fakeDist('web'));
    const cfg = encodeCfg({ seed: 99, place: 'reef', cat: 'tabby', plant: 'egress' });
    const r = await text(`http://127.0.0.1:${s.port}/__soak/bot.js?cfg=${cfg}`);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toMatch(/javascript/);
    expect(() => new vm.Script(r.body)).not.toThrow();
    expect(r.body).toContain('"seed":99');
    expect(r.body).toContain('"plant":"egress"');
    expect(r.body).toContain('__soak_seeded');
    expect(r.body).toBe(botSource(cfg));
    expect((await text(`http://127.0.0.1:${s.port}/__soak/bot.js?cfg=!!!`)).status).toBe(400);
  });
});

describe('/__soak/beat', () => {
  it('answers 204, appends to the run folder, keeps the latest as heartbeat.json', async () => {
    const run = tmp();
    const s = await start(fakeDist('web'), { runDir: run });
    const url = `http://127.0.0.1:${s.port}/__soak/beat`;
    for (const n of [1, 2]) {
      const r = await fetch(url, { method: 'POST', body: JSON.stringify({ seq: n, step: n * 10, phase: 'walk', frames: 100 * n }), headers: { 'content-type': 'text/plain' } });
      expect(r.status).toBe(204);
      expect(await r.text()).toBe('');
    }
    const lines = readFileSync(join(run, 'beats.ndjson'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(lines.map((l) => l.seq)).toEqual([1, 2]);
    expect(lines[0].recv).toBeTypeOf('number');
    expect(JSON.parse(readFileSync(join(run, 'heartbeat.json'), 'utf8'))).toMatchObject({ seq: 2, step: 20, phase: 'walk' });
    expect(s.latestBeat()).toMatchObject({ seq: 2 });
    expect(s.beats()).toBe(2);
  });

  it('a non-JSON body is kept as text, GET is 405, an oversized body is 413', async () => {
    const run = tmp();
    const s = await start(fakeDist('web'), { runDir: run });
    const url = `http://127.0.0.1:${s.port}/__soak/beat`;
    expect((await fetch(url, { method: 'POST', body: 'plain words' })).status).toBe(204);
    expect(JSON.parse(readFileSync(join(run, 'heartbeat.json'), 'utf8')).raw).toBe('plain words');
    expect((await fetch(url)).status).toBe(405);
    expect((await fetch(url, { method: 'POST', body: 'x'.repeat(300 * 1024) }).catch(() => ({ status: 413 }))).status).toBe(413);
  });

  it('works with no run folder (beats are only kept in memory)', async () => {
    const s = await start(fakeDist('web'));
    expect((await fetch(`http://127.0.0.1:${s.port}/__soak/beat`, { method: 'POST', body: '{"seq":1}' })).status).toBe(204);
    expect(s.latestBeat().seq).toBe(1);
  });
});

describe('a base path per build', () => {
  it('detects the web build (/whisker-walk/) and the iOS build (relative, served at /)', () => {
    expect(detectBase(fakeDist('web'))).toBe(BASE);
    expect(detectBase(fakeDist('ios'))).toBe('/');
    expect(detectBase(tmp())).toBe(BASE);
  });

  it('the web build is served under /whisker-walk/ only, and / redirects there with the query', async () => {
    const s = await start(fakeDist('web'));
    expect(s.base).toBe('/whisker-walk/');
    expect((await text(`${s.url}assets/index-x.js`)).body).toBe('console.log(1)');
    expect((await text(`http://127.0.0.1:${s.port}/assets/index-x.js`)).status).toBe(404);
    const r = await fetch(`http://127.0.0.1:${s.port}/?soak=1`, { redirect: 'manual' });
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('/whisker-walk/?soak=1');
  });

  it('the iOS build is served at / and gets the same injection', async () => {
    const s = await start(fakeDist('ios'));
    expect(s.base).toBe('/');
    expect(s.url).toBe(`http://127.0.0.1:${s.port}/`);
    expect((await text(`${s.url}assets/index-x.js`)).body).toBe('console.log(1)');
    expect((await text(`${s.url}?soak=1`)).body).toContain('/__soak/bot.js?cfg=');
    expect((await text(s.url)).body).not.toContain('__soak');
  });

  it('an explicit base overrides detection; paths cannot leave the root', async () => {
    const s = await start(fakeDist('web'), { base: '/' });
    expect(s.base).toBe('/');
    expect(resolveRequest('/r', '/a/b.js', '/')).toBe('/r/a/b.js');
    expect(resolveRequest('/r', '/../x', '/')).toBeNull();
    expect(resolveRequest('/r', '/whisker-walk/a.js')).toBe('/r/a.js');
  });

  it('the service worker is not in the iOS build; the server never makes one', async () => {
    const s = await start(fakeDist('ios'));
    expect((await text(`${s.url}sw.js`)).status).toBe(404);
  });
});

describe('--lan and --serve-only', () => {
  it('lanAddress picks the first external IPv4', () => {
    expect(lanAddress({ lo0: [{ family: 'IPv4', address: '127.0.0.1', internal: true }], en0: [{ family: 'IPv6', address: 'fe80::1', internal: false }, { family: 'IPv4', address: '10.1.10.31', internal: false }] })).toBe('10.1.10.31');
    expect(lanAddress({ lo0: [{ family: 'IPv4', address: '127.0.0.1', internal: true }] })).toBeNull();
  });

  it('--lan binds every interface; without it only 127.0.0.1', async () => {
    const a = await start(fakeDist('web'), { lan: true });
    expect(a.server.address().address).toBe('0.0.0.0');
    expect(a.url.startsWith(`http://${a.lanIp ?? '0.0.0.0'}:${a.port}/whisker-walk/`)).toBe(true);
    const b = await start(fakeDist('web'));
    expect(b.server.address().address).toBe('127.0.0.1');
    expect(b.url).toBe(`http://127.0.0.1:${b.port}/whisker-walk/`);
  });

  it('the arguments: --lan needs --serve-only; --build ios picks ios/web; --dist wins', () => {
    expect(parseSoakArgs(['--serve-only', '--lan', '--profile', 'ipad7', '--place', 'reef'], 'linux')).toMatchObject({ serveOnly: true, lan: true, profile: 'ipad7', inject: 'server', dist: 'dist' });
    expect(() => parseSoakArgs(['--lan'], 'linux')).toThrow(/--serve-only/);
    expect(parseSoakArgs(['--build', 'ios'], 'linux').dist).toBe('ios/web');
    expect(parseSoakArgs(['--build', 'ios', '--dist', 'x'], 'linux').dist).toBe('x');
    expect(parseSoakArgs(['--port', '8123', '--serve-only'], 'linux').port).toBe(8123);
  });

  it('serveOnly prints the address to open and writes beats to its run folder', async () => {
    const out = tmp();
    const opts = parseSoakArgs(['--serve-only', '--lan', '--profile', 'ipad7', '--place', 'reef', '--seed', '5', '--dist', fakeDist('web'), '--out', out], 'linux');
    const lines = [];
    let stop;
    const until = new Promise((r) => { stop = r; });
    const done = serveOnly(opts, (l) => lines.push(l), until);
    for (let i = 0; i < 50 && !lines.some((l) => l.startsWith('open this')); i++) await new Promise((r) => setTimeout(r, 20));
    const open = lines.find((l) => l.startsWith('open this on the device: '));
    expect(open).toMatch(/^open this on the device: http:\/\/[\d.]+:\d+\/whisker-walk\/\?soak=1&perf=1&tv=0&seed=5&place=reef&cat=tabby&profile=ipad7$/);
    const url = open.replace('open this on the device: ', '').replace(/^http:\/\/[\d.]+:/, 'http://127.0.0.1:');
    const page = await text(url);
    expect(page.body).toContain('/__soak/bot.js?cfg=');
    const runLine = lines.find((l) => l.startsWith('beats and heartbeat.json go to '));
    const dir = runLine.replace('beats and heartbeat.json go to ', '');
    await fetch(new URL('/__soak/beat', url), { method: 'POST', body: '{"seq":1}' });
    expect(existsSync(join(dir, 'heartbeat.json'))).toBe(true);
    stop();
    await done;
    expect(lines.at(-1)).toBe('stopped; 1 beats received');
  });
});
