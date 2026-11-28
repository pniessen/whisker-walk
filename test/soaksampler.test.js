import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { parsePs, descendants, summarizeProcesses, processRss, parseIoreg, amdCard, readVram, gpuMemory, createWriter } from '../scripts/soak/sampler.mjs';

const PS_LINUX = `    PID    PPID   RSS COMMAND
  4001       1 182340 /opt/google/chrome/chrome --remote-debugging-port=0 --user-data-dir=/tmp/soak-chrome-x about:blank
  4010    4001  45120 /opt/google/chrome/chrome --type=zygote --no-zygote-sandbox
  4033    4001 310560 /opt/google/chrome/chrome --type=gpu-process --ozone-platform=wayland --render-node-override=/dev/dri/renderD129
  4051    4001  98000 /opt/google/chrome/chrome --type=utility --utility-sub-type=network.mojom.NetworkService
  4090    4001 612000 /opt/google/chrome/chrome --type=renderer --enable-precise-memory-info --lang=en-US
`;
const PS_MAC = `  PID  PPID    RSS ARGS
52001 52000 201320 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --remote-debugging-port=0 about:blank
52010 52001 150000 /Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Helper (GPU).app/Contents/MacOS/Google Chrome Helper (GPU) --type=gpu-process --use-angle=metal
52020 52001 400000 /Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --type=renderer
99999 1 5 /usr/sbin/unrelated --type=gpu-process
`;
const IOREG = `+-o AMDRadeonX6000_AMDRadeonAccelerator  <class IOAccelerator, id 0x100000a2d>
    {
      "PerformanceStatistics" = {"Alloc system memory"=2147483648,"vramFreeBytes"=1500000000,"Device Utilization %"=37,"In use system memory"=734003200,"vramUsedBytes"=612368384,"Renderer Utilization %"=30,"hardwareWaitTime"=0}
      "IOClass" = "AMDRadeonX6000_AMDRadeonAccelerator"
    }
`;

describe('ps parsing', () => {
  it('reads pid, ppid, rss and args', () => {
    const rows = parsePs(PS_LINUX);
    expect(rows).toHaveLength(5);
    expect(rows[2]).toMatchObject({ pid: 4033, ppid: 4001, rssKB: 310560 });
    expect(rows[2].args).toContain('--type=gpu-process');
    expect(parsePs('garbage\n\n')).toEqual([]);
    expect(parsePs(null)).toEqual([]);
  });
  it('sums the group and picks the gpu process by --type=gpu-process', () => {
    const s = summarizeProcesses(parsePs(PS_LINUX));
    expect(s.gpu).toBe(310560 * 1024);
    expect(s.renderer).toBe(612000 * 1024);
    expect(s.browser).toBe(182340 * 1024);
    expect(s.total).toBe((182340 + 45120 + 310560 + 98000 + 612000) * 1024);
    expect(s.n).toBe(5);
  });
  it('mac helper names do not matter, only --type', () => {
    const s = summarizeProcesses(parsePs(PS_MAC).slice(0, 3));
    expect(s.gpu).toBe(150000 * 1024);
    expect(s.total).toBe((201320 + 150000 + 400000) * 1024);
  });
  it('no gpu process leaves gpu null (not 0)', () => {
    expect(summarizeProcesses(parsePs(PS_LINUX).filter((r) => !/gpu-process/.test(r.args))).gpu).toBeNull();
  });
  it('descendants walks the tree when ps -g is not available', () => {
    const rows = parsePs(PS_MAC);
    const d = descendants(rows, 52001);
    expect(d.map((r) => r.pid).sort()).toEqual([52001, 52010, 52020]);
  });
  it('processRss uses ps -g first, then the process table', async () => {
    const calls = [];
    const a = await processRss(4001, async (c, args) => { calls.push(args.join(' ')); return PS_LINUX; });
    expect(calls[0]).toBe('-o pid,ppid,rss,args -g 4001');
    expect(a.n).toBe(5);
    const b = await processRss(52001, async (c, args) => (args.includes('-g') ? '' : PS_MAC));
    expect(b.n).toBe(3);
  });
});

describe('ioreg parsing', () => {
  it('reads PerformanceStatistics', () => {
    const io = parseIoreg(IOREG);
    expect(io.vramUsed).toBe(612368384);
    expect(io.systemInUse).toBe(734003200);
    expect(io.systemAlloc).toBe(2147483648);
    expect(io.utilization).toBe(37);
  });
  it('an Intel Mac with only system memory reports vramUsed null', () => {
    const io = parseIoreg('"PerformanceStatistics" = {"In use system memory"=100,"Alloc system memory"=200}');
    expect(io.vramUsed).toBeNull(); expect(io.systemInUse).toBe(100);
  });
  it('no accelerator, no result', () => { expect(parseIoreg('')).toBeNull(); expect(parseIoreg(null)).toBeNull(); });
});

// a fake /sys: renderD129/device -> the PCI folder that card1/device also points at
function fakeSys(files) {
  const links = {
    '/sys/class/drm/renderD128/device': '/sys/devices/pci0000:00/0000:00:02.0',
    '/sys/class/drm/renderD129/device': '/sys/devices/pci0000:00/0000:03:00.0',
    '/sys/class/drm/card0/device': '/sys/devices/pci0000:00/0000:03:00.0', // the AMD card is card0 here: never trust the number
    '/sys/class/drm/card1/device': '/sys/devices/pci0000:00/0000:00:02.0',
  };
  return {
    realpath: (p) => { if (!(p in links)) throw new Error('ENOENT'); return links[p]; },
    exists: (p) => p in files,
    readdir: () => ['card0', 'card1', 'renderD128', 'renderD129', 'version'],
    read: (p) => files[p],
  };
}
describe('AMD VRAM from sysfs', () => {
  const files = { '/sys/class/drm/card0/device/mem_info_vram_used': '734003200\n', '/sys/class/drm/card0/device/mem_info_vram_total': '4294967296\n', '/sys/class/drm/card1/device/mem_info_vram_used': '1\n' };
  it('finds the card folder from the render node\'s device link', () => {
    const c = amdCard('/dev/dri/renderD129', fakeSys(files));
    expect(c.card).toBe('card0');
    expect(c.used).toBe('/sys/class/drm/card0/device/mem_info_vram_used');
  });
  it('reads used and total', () => {
    expect(readVram(fakeSys(files))).toEqual({ card: 'card0', usedBytes: 734003200, totalBytes: 4294967296 });
  });
  it('the Intel node does not give the AMD card', () => {
    expect(amdCard('/dev/dri/renderD128', fakeSys(files)).card).toBe('card1');
  });
  it('a missing node or file gives null', () => {
    expect(amdCard('/dev/dri/renderD130', fakeSys(files))).toBeNull();
    expect(readVram(fakeSys({}))).toBeNull();
  });
  it('GPU memory by lane', async () => {
    const fs = fakeSys(files);
    expect((await gpuMemory({ gpu: 'amd', platform: 'linux' }, async () => '', fs)).vram.usedBytes).toBe(734003200);
    expect(await gpuMemory({ gpu: 'intel', platform: 'linux' }, async () => '', fs)).toBeNull();
    expect(await gpuMemory({ gpu: 'software', platform: 'linux' }, async () => '', fs)).toBeNull();
    const mac = await gpuMemory({ gpu: 'mac', platform: 'darwin' }, async (c, a) => (c === 'ioreg' && a.join(' ') === '-r -d 1 -c IOAccelerator' ? IOREG : ''), fs);
    expect(mac.ioreg.vramUsed).toBe(612368384);
  });
});

describe('samples.ndjson writer', () => {
  it('writes one line per sample and thins light samples past the limit, keeping home samples', () => {
    const f = join(mkdtempSync(join(tmpdir(), 'soaksamp-')), 's.ndjson');
    const w = createWriter(f, { thinAfter: 100 });
    w.write({ kind: 'home', n: 0, pad: 'x'.repeat(150) }); // now past the limit
    for (let i = 1; i <= 6; i++) w.write({ kind: 'light', n: i });
    w.write({ kind: 'home', n: 7 });
    const lines = readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(lines.filter((l) => l.kind === 'light')).toHaveLength(3);
    expect(lines.filter((l) => l.kind === 'home')).toHaveLength(2);
  });
});

// ---- the in-page modules, in a bare context ---------------------------------------------
// the context's global object is the window, so `fetch`, `XMLHttpRequest` and `window.fetch` are the same thing
function pageContext(extra = {}) {
  const listeners = {};
  const g = {
    __soakMods: [], addEventListener: (n, f) => { (listeners[n] = listeners[n] || []).push(f); },
    location: { host: '127.0.0.1:5000', href: 'http://127.0.0.1:5000/whisker-walk/' },
    document: { hidden: false, addEventListener() {}, createElement: () => ({ getContext: () => null }) },
    URL, Promise, TypeError, Reflect, Proxy, WeakMap, Set, Map, Math, Date, JSON, Array, Object, Error, DOMException, Float64Array, Uint8Array,
    console: { error() {}, warn() {} }, setInterval() {}, setTimeout() {}, ...extra,
  };
  const ctx = vm.createContext(g);
  g.window = g; g.globalThis = g;
  const load = (file) => vm.runInContext(readFileSync(new URL(`../scripts/soak/bot/${file}`, import.meta.url), 'utf8'), ctx);
  const botCtx = (o = {}) => ({ cfg: {}, state: { step: 0, events: [], started: Date.now(), phase: 'home' }, note() {}, on() {}, raf() {}, ...o });
  const run = (botctx) => { for (const m of g.__soakMods.splice(0)) m(botctx); };
  return { window: g, load, run, botCtx, listeners };
}

describe('bot/glledger.js', () => {
  function fakeGl() {
    class GL {
      constructor() { this.canvas = {}; }
      activeTexture() {} bindTexture() {} bindBuffer() {} bindVertexArray() {} bindRenderbuffer() {} texImage2D() {} texStorage2D() {} generateMipmap() {} deleteTexture() {}
      bufferData() {} deleteBuffer() {} renderbufferStorage() {} renderbufferStorageMultisample() {} deleteRenderbuffer() {} compressedTexImage2D() {} texImage3D() {} texStorage3D() {}
    }
    return GL;
  }
  const T2D = 0x0de1; const ARR = 0x8892; const RB = 0x8d41; const RGBA = 0x1908; const U8 = 0x1401; const RGBA8 = 0x8058;
  const setup = () => {
    const GL = fakeGl();
    const p = pageContext({ WebGL2RenderingContext: GL });
    p.load('glledger.js'); p.run(p.botCtx());
    return { GL, p, gl: new GL(), L: p.window.__soakM.gl };
  };
  it('counts texImage2D, texStorage2D, bufferData and renderbuffers, and gives the bytes back on delete', () => {
    const { gl, L } = setup();
    const tex = {}; gl.bindTexture(T2D, tex); gl.texImage2D(T2D, 0, RGBA, 1024, 1024, 0, RGBA, U8, null);
    expect(L.summary().textureBytes).toBe(4 * 1024 * 1024);
    gl.texImage2D(T2D, 0, RGBA, 512, 512, 0, RGBA, U8, null); // respecified: replaced, not added
    expect(L.summary().textureBytes).toBe(4 * 512 * 512);
    gl.generateMipmap(T2D);
    expect(L.summary().textureBytes).toBe(Math.round(4 * 512 * 512 * 4 / 3));
    const t2 = {}; gl.bindTexture(T2D, t2); gl.texStorage2D(T2D, 1, RGBA8, 256, 256);
    expect(L.summary().textures).toBe(2);
    gl.deleteTexture(tex); gl.deleteTexture(t2);
    expect(L.summary().textureBytes).toBe(0); expect(L.summary().textures).toBe(0);
    const buf = {}; gl.bindBuffer(ARR, buf); gl.bufferData(ARR, new Float32Array(1000), 0x88e4);
    expect(L.summary().bufferBytes).toBe(4000);
    gl.bufferData(ARR, 100, 0x88e4); expect(L.summary().bufferBytes).toBe(100);
    gl.deleteBuffer(buf); expect(L.summary().bufferBytes).toBe(0);
    const rb = {}; gl.bindRenderbuffer(RB, rb); gl.renderbufferStorageMultisample(RB, 4, RGBA8, 100, 100);
    expect(L.summary().renderbufferBytes).toBe(100 * 100 * 4 * 4);
    gl.deleteRenderbuffer(rb);
    expect(L.summary().liveBytes).toBe(0);
    expect(L.summary().peakBytes).toBeGreaterThanOrEqual(4 * 1024 * 1024);
  });
  it('the 6-argument texImage2D form reads the source size', () => {
    const { gl, L } = setup();
    gl.bindTexture(T2D, {}); gl.texImage2D(T2D, 0, RGBA, RGBA, U8, { width: 64, height: 32 });
    expect(L.summary().textureBytes).toBe(64 * 32 * 4);
  });
  it('element buffers belong to the bound VAO', () => {
    const { gl, L } = setup();
    const vao = {}; gl.bindVertexArray(vao); const eb = {}; gl.bindBuffer(0x8893, eb); gl.bufferData(0x8893, new Uint16Array(50), 0x88e4);
    expect(L.summary().bufferBytes).toBe(100);
    gl.bindVertexArray(null); gl.bufferData(0x8893, new Uint16Array(10), 0x88e4); // no element buffer bound outside the VAO: ignored
    expect(L.summary().bufferBytes).toBe(100);
  });
  it('a lost context takes its objects out of the total', () => {
    const { gl, p, L } = setup();
    gl.bindTexture(T2D, {}); gl.texImage2D(T2D, 0, RGBA, 100, 100, 0, RGBA, U8, null);
    expect(L.summary().liveBytes).toBe(40000);
    for (const f of p.listeners.webglcontextlost) f({ target: gl.canvas });
    expect(L.summary().liveBytes).toBe(0);
  });
  it('a ledger error never stops the call', () => {
    const { gl } = setup();
    expect(() => gl.texImage2D(T2D, 0, RGBA, 4, 4, 0, RGBA, U8, null)).not.toThrow(); // nothing bound
  });
});

describe('bot/netguard.js', () => {
  it('lets the soak server through and blocks and records anything else once per host', async () => {
    const fetched = [];
    const p = pageContext({
      fetch: (u) => { fetched.push(String(u)); return Promise.resolve('ok'); },
      XMLHttpRequest: class { open(m, u) { this.url = u; } },
      WebSocket: class { constructor(u) { this.url = u; } },
    });
    p.load('netguard.js'); p.run(p.botCtx());
    const w = p.window; const N = w.__soakM.net;
    expect(w.__soakM.netCheck('/whisker-walk/assets/x.js')).toBe(true);
    expect(w.__soakM.netCheck('http://127.0.0.1:5000/a')).toBe(true);
    expect(w.__soakM.netCheck('data:text/plain,hi')).toBe(true);
    expect(w.__soakM.netCheck('https://example.invalid/x?secret=1')).toBe(false);
    expect(w.__soakM.netCheck('https://example.invalid/y')).toBe(false);
    expect(Object.keys(N.blocked)).toEqual(['example.invalid']);
    expect(N.blocked['example.invalid']).toBe('https://example.invalid/x'); // query dropped
    expect(N.count).toBe(2);
    await expect(w.fetch('https://cdn.example/x.js')).rejects.toThrow(/blocked/);
    expect(await w.fetch('/whisker-walk/ok')).toBe('ok');
    expect(fetched).toEqual(['/whisker-walk/ok']);
    expect(() => new w.WebSocket('wss://evil.example/s')).toThrow(/blocked/);
    expect(new w.WebSocket('ws://127.0.0.1:5000/s').url).toBe('ws://127.0.0.1:5000/s');
    const x = new w.XMLHttpRequest(); x.open('GET', 'https://tracker.example/p'); expect(x.url).toBe('data:,soak-blocked');
    expect(Object.keys(N.blocked).sort()).toEqual(['cdn.example', 'evil.example', 'example.invalid', 'tracker.example']);
  });
});

describe('bot/frames.js', () => {
  it('percentiles and the share over 33 ms', () => {
    const p = pageContext();
    p.load('frames.js'); p.run(p.botCtx());
    const s = p.window.__soakM.framesSummarize;
    const d = [...Array(90).fill(16.7), ...Array(8).fill(40), 100, 250];
    const r = s(d);
    expect(r.n).toBe(100); expect(r.p50).toBeCloseTo(16.7); expect(r.p95).toBe(40); expect(r.p99).toBe(100); expect(r.max).toBe(250); expect(r.over33).toBeCloseTo(0.1);
    expect(s([])).toMatchObject({ n: 0, p50: 0, over33: 0 });
  });
  it('tags a window with the seam\'s place and rung when it is there, the bot\'s own record when not', () => {
    const p = pageContext();
    p.load('frames.js');
    const state = { step: 0, events: [{ kind: 'travel', message: 'moon' }], started: Date.now() };
    p.run(p.botCtx({ state, cfg: { place: 'reef' } }));
    expect(p.window.__soakM.tag()).toMatchObject({ place: 'moon', rung: null });
    p.window.__wwSoak = { where: () => ({ place: 'reef', rung: 4, tier: 'HIGH' }) };
    expect(p.window.__soakM.tag()).toEqual({ place: 'reef', rung: 4, tier: 'HIGH' });
    p.window.__wwSoak = { where: () => { throw new Error('seam broke'); } };
    expect(p.window.__soakM.tag().place).toBe('moon'); // a broken seam is ignored
  });
  it('feeds frame deltas into windows', () => {
    const p = pageContext();
    p.load('frames.js');
    let cb = null;
    p.run(p.botCtx({ raf: (f) => { cb = f; } }));
    let t = 1000;
    for (let i = 0; i < 2000; i++) { t += i % 50 === 0 ? 50 : 16.7; cb(t); }
    const F = p.window.__soakM.frames;
    expect(F.windows.length).toBeGreaterThan(0);
    expect(F.latest.p50).toBeCloseTo(16.7); expect(F.latest.over33).toBeGreaterThan(0.01);
  });
  it('console.error and THREE warnings are captured, and an error becomes a bot event once', () => {
    const p = pageContext();
    p.load('frames.js');
    const notes = [];
    p.run(p.botCtx({ note: (k, m) => notes.push([k, m]) }));
    p.window.console.error('boom'); p.window.console.error('boom'); p.window.console.warn('THREE.WebGLProgram: shader error'); p.window.console.warn('plain');
    const ring = p.window.__soakM.console;
    expect(ring.errors).toBe(2); expect(ring.warns).toBe(2); expect(ring.three).toBe(1);
    expect(notes).toEqual([['error', 'boom'], ['error', 'THREE.WebGLProgram: shader error']]);
  });
});

describe('bot/cycle.js and the leak planter', () => {
  it('counts returns home after a walk and holds the bot only when the sampler is attached', () => {
    const p = pageContext();
    p.load('cycle.js');
    const hooks = {};
    const state = { step: 0, events: [], started: Date.now() };
    p.run({ cfg: { sampler: true }, state, on: (n, f) => { hooks[n] = f; }, note() {} });
    hooks.home(); expect(state.cycles).toBe(0); // the first home, before any walk
    hooks.walkStart(); hooks.home();
    expect(state.cycles).toBe(1); expect(state.holdUntil).toBeGreaterThan(Date.now());
    p.window.__soakM.release(); expect(state.holdUntil).toBe(0);
    const q = pageContext(); q.load('cycle.js');
    const h2 = {}; const s2 = { step: 0, events: [], started: Date.now() };
    q.run({ cfg: {}, state: s2, on: (n, f) => { h2[n] = f; }, note() {} });
    h2.walkStart(); h2.home();
    expect(s2.cycles).toBe(1); expect(s2.holdUntil).toBeUndefined();
  });
  it('the leak plant keeps 4 MB and a 1024x1024 texture per cycle', () => {
    const made = [];
    const gl = { TEXTURE_2D: 0x0de1, RGBA: 0x1908, UNSIGNED_BYTE: 0x1401, createTexture: () => ({}), bindTexture() {}, texImage2D: (...a) => made.push(a) };
    const p = pageContext({ WebGL2RenderingContext: { prototype: {} } });
    p.window.document.createElement = () => ({ getContext: () => gl });
    p.load('plants.js');
    const hooks = {}; const notes = [];
    const state = { step: 0, events: [], cycles: 0, walked: true };
    p.run({ cfg: { plant: 'leak' }, state, on: (n, f) => { hooks[n] = f; }, note: (k, m) => notes.push(m) });
    state.cycles = 1; hooks.home(); state.cycles = 2; hooks.home();
    expect(made).toHaveLength(2);
    expect(made[0][3]).toBe(1024); expect(made[0][4]).toBe(1024);
    expect(notes[1]).toMatch(/leak cycle 2: 4 kept/);
  });
});
