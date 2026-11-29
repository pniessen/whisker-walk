// The Node-side sampler (soak plan 3C, gpu rev 2): Chrome over CDP plus the operating system.
// At every return home: a garbage collection, then heap, DOM counters, Performance.getMetrics, the game seam's
// info(), the GL ledger, process-group RSS and GPU memory. Every 60 s a lighter sample with no collection.
// Everything goes to samples.ndjson, one line per sample; past 20 MB only every second light sample is kept
// (home samples are always kept, the leak fit needs them). Parsers are pure so the tests can feed them text.
import { execFile } from 'node:child_process';
import { appendFileSync, writeFileSync, existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { RENDER_NODES } from './chrome.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, args, timeout = 5000) => new Promise((res) => {
  execFile(cmd, args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => res(err ? null : String(stdout)));
});

// ---- ps -------------------------------------------------------------------------------
// `ps -o pid,ppid,rss,args` rows -> [{ pid, ppid, rssKB, args }]
export function parsePs(text) {
  const rows = [];
  for (const line of String(text ?? '').split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(line);
    if (m) rows.push({ pid: +m[1], ppid: +m[2], rssKB: +m[3], args: m[4] });
  }
  return rows;
}
// Everything under rootPid in a full process table (the fallback when `ps -g` is not available).
export function descendants(rows, rootPid) {
  const out = []; const todo = [rootPid]; const seen = new Set();
  while (todo.length) {
    const p = todo.pop();
    if (seen.has(p)) continue;
    seen.add(p);
    for (const r of rows) { if (r.pid === p && !out.includes(r)) out.push(r); if (r.ppid === p) todo.push(r.pid); }
  }
  return out;
}
const typeOf = (args) => { const m = /--type=([\w-]+)/.exec(args); return m ? m[1] : 'browser'; };
// Group rows -> bytes: total, the GPU process (--type=gpu-process), renderers, browser.
export function summarizeProcesses(rows) {
  const KB = 1024;
  const out = { n: rows.length, total: 0, gpu: null, renderer: 0, browser: 0, other: 0 };
  for (const r of rows) {
    const b = r.rssKB * KB; const t = typeOf(r.args);
    out.total += b;
    if (t === 'gpu-process') out.gpu = (out.gpu ?? 0) + b;
    else if (t === 'renderer') out.renderer += b;
    else if (t === 'browser') out.browser += b;
    else out.other += b;
  }
  return out;
}
export async function processRss(pgid, exec = run) {
  let rows = parsePs(await exec('ps', ['-o', 'pid,ppid,rss,args', '-g', String(pgid)]));
  if (!rows.length) rows = descendants(parsePs(await exec('ps', ['-axo', 'pid,ppid,rss,args'], 8000)), pgid);
  return summarizeProcesses(rows);
}

// ---- GPU memory -----------------------------------------------------------------------
// ioreg -r -d 1 -c IOAccelerator: the PerformanceStatistics dictionary's numbers, first accelerator that has one.
export function parseIoreg(text) {
  const t = String(text ?? '');
  const m = /"PerformanceStatistics"\s*=\s*\{([^}]*)\}/.exec(t);
  if (!m) return null;
  const stats = {};
  for (const kv of m[1].matchAll(/"([^"]+)"\s*=\s*(-?\d+)/g)) stats[kv[1]] = Number(kv[2]);
  const pick = (...keys) => { for (const k of keys) if (stats[k] !== undefined) return stats[k]; return null; };
  return {
    vramUsed: pick('vramUsedBytes'), vramFree: pick('vramFreeBytes'),
    systemInUse: pick('In use system memory', 'In use system memory (driver)'), systemAlloc: pick('Alloc system memory'),
    utilization: pick('Device Utilization %', 'GPU Activity(%)'), stats,
  };
}
// The AMD card's mem_info_vram_used, found from the render node's `device` link, never from a card number.
// fs: { realpath, exists, readdir, read } (real ones by default; the tests pass a fake)
const realFs = { realpath: realpathSync, exists: existsSync, readdir: (d) => readdirSync(d), read: (f) => readFileSync(f, 'utf8') };
export function amdCard(node = RENDER_NODES.amd, fs = realFs, drm = '/sys/class/drm') {
  const name = node.split('/').pop();
  let dev;
  try { dev = fs.realpath(`${drm}/${name}/device`); } catch { return null; }
  let card = null;
  try {
    for (const d of fs.readdir(drm)) {
      if (!/^card\d+$/.test(d)) continue;
      try { if (fs.realpath(`${drm}/${d}/device`) === dev) { card = d; break; } } catch { /* next */ }
    }
  } catch { /* no listing */ }
  const base = card ? `${drm}/${card}/device` : dev;
  return { card, device: dev, used: `${base}/mem_info_vram_used`, total: `${base}/mem_info_vram_total` };
}
export function readVram(fs = realFs, node = RENDER_NODES.amd) {
  const c = amdCard(node, fs);
  if (!c || !fs.exists(c.used)) return null;
  const n = (f) => { try { const v = Number(String(fs.read(f)).trim()); return Number.isFinite(v) ? v : null; } catch { return null; } };
  return { card: c.card, usedBytes: n(c.used), totalBytes: fs.exists(c.total) ? n(c.total) : null };
}
// GPU memory by lane: AMD VRAM only on --gpu amd, ioreg on darwin, nothing else (RSS and the ledger cover the rest)
export async function gpuMemory({ gpu, platform = process.platform }, exec = run, fs = realFs) {
  if (gpu === 'amd' && platform === 'linux') return { vram: readVram(fs) };
  if (platform === 'darwin') { const io = parseIoreg(await exec('ioreg', ['-r', '-d', '1', '-c', 'IOAccelerator'])); return io ? { ioreg: io } : null; }
  return null;
}

// ---- samples.ndjson ---------------------------------------------------------------------
export function createWriter(file, { thinAfter = 20 * 1024 * 1024 } = {}) {
  let size = 0; let lightSeen = 0;
  return {
    get size() { return size; },
    write(sample) {
      if (size > thinAfter && sample.kind === 'light' && (lightSeen++ % 2) === 1) return false;
      const line = `${JSON.stringify(sample)}\n`;
      size += Buffer.byteLength(line);
      try { appendFileSync(file, line); } catch { return false; }
      return true;
    },
  };
}

// ---- the sampler ------------------------------------------------------------------------
// deps: { tab, evalIn, file, pgid, gpu, log, since() } ; exec/fs for tests
export function createSampler({ tab, evalIn, file, pgid, gpu, platform = process.platform, log = () => {}, since = () => 0, lightMs = 60e3, settleMs = 2000, exec = run, fs = realFs, thinAfter }) {
  const writer = createWriter(file, { thinAfter });
  let cycles = 0; let lastLight = 0; let lastPlaces = -1; let heapOn = false;
  const placesSeen = new Set();
  const cdp = async (m, p) => { try { return await tab.send(m, p); } catch { return null; } };
  const page = async (expr) => { try { const t = await evalIn(tab, `JSON.stringify(${expr})`); return t ? JSON.parse(t) : null; } catch { return null; } };
  const SNAP = '(function(){var M=window.__soakM,S=window.__soak;if(!S)return null;var t=M&&M.tag?M.tag():{};var w=null,i=null;try{w=window.__wwSoak&&window.__wwSoak.where&&window.__wwSoak.where();i=window.__wwSoak&&window.__wwSoak.info&&window.__wwSoak.info()}catch(e){}return{step:S.step,phase:S.phase,cycles:S.cycles||0,place:t.place,rung:t.rung,tier:t.tier,places:S.places,frames:M&&M.frames?{latest:M.frames.latest,total:M.frames.total,longtasks:M.frames.longtasks,loaf:M.frames.loaf,stalls:M.frames.stalls}:null,glLedger:M&&M.gl?M.gl.summary():null,seam:{info:i,where:w},glInfo:S.glInfo||null,net:M&&M.net?M.net.blocked:null,errors:M&&M.console?{errors:M.console.errors,warns:M.console.warns,three:M.console.three}:null}})()';

  // SOAK_PROBE=1 (leak hunting only): live object counts by class after the collection, via Runtime.queryObjects.
  const PROBE = ['HTMLCanvasElement', 'HTMLImageElement', 'ImageBitmap', 'OffscreenCanvas', 'WebGLTexture', 'WebGLBuffer', 'WebGLFramebuffer', 'AudioNode', 'HTMLAudioElement', 'MediaStream', 'Worker', 'CanvasRenderingContext2D', 'ArrayBuffer', 'Blob'];
  async function probe() {
    const out = {};
    for (const name of PROBE) {
      const proto = await cdp('Runtime.evaluate', { expression: `typeof ${name} === 'undefined' ? undefined : ${name}.prototype`, objectGroup: 'soakprobe' });
      const id = proto?.result?.objectId; if (!id) continue;
      const q = await cdp('Runtime.queryObjects', { prototypeObjectId: id, objectGroup: 'soakprobe' });
      if (!q?.objects?.objectId) continue;
      const sum = name === 'ArrayBuffer' ? 'function(){var b=0;for(var i=0;i<this.length;i++)b+=this[i].byteLength;return {n:this.length,bytes:b}}' : 'function(){return {n:this.length}}';
      const r = await cdp('Runtime.callFunctionOn', { objectId: q.objects.objectId, functionDeclaration: sum, returnByValue: true });
      if (r?.result?.value) out[name] = r.result.value;
      await cdp('Runtime.releaseObjectGroup', { objectGroup: 'soakprobe' }); // or the console handles keep every object found alive for good
    }
    return out;
  }
  async function counters() {
    const heap = await cdp('Runtime.getHeapUsage');
    const dom = await cdp('Memory.getDOMCounters');
    const pm = await cdp('Performance.getMetrics');
    const m = {};
    for (const x of pm?.metrics ?? []) m[x.name] = x.value;
    return {
      heap: heap ? { used: heap.usedSize, total: heap.totalSize } : null,
      dom: dom ? { nodes: dom.nodes, listeners: dom.jsEventListeners, documents: dom.documents } : null,
      metrics: Object.keys(m).length ? { JSHeapUsedSize: m.JSHeapUsedSize, JSHeapTotalSize: m.JSHeapTotalSize, Nodes: m.Nodes, JSEventListeners: m.JSEventListeners, Documents: m.Documents, LayoutCount: m.LayoutCount, TaskDuration: m.TaskDuration } : null,
    };
  }
  async function take(kind, { gc = false } = {}) {
    const snap = await page(SNAP);
    if (snap?.place) placesSeen.add(snap.place);
    const c = await counters();
    const [rss, gmem] = await Promise.all([processRss(pgid, exec).catch(() => null), gpuMemory({ gpu, platform }, exec, fs).catch(() => null)]);
    const s = {
      kind, t: since(), cycle: snap?.cycles ?? cycles, gc, atHome: snap?.phase === 'home', phase: snap?.phase ?? null, step: snap?.step ?? null,
      place: snap?.place ?? null, rung: snap?.rung ?? null, tier: snap?.tier ?? null, placesSeen: [...placesSeen],
      ...c, seam: snap?.seam ?? null, glLedger: snap?.glLedger ?? null, gl: snap?.glInfo ? { renderer: snap.glInfo.renderer, vendor: snap.glInfo.vendor, version: snap.glInfo.version, webgl2: snap.glInfo.webgl2, lane: gpu } : null,
      frames: snap?.frames ?? null, errors: snap?.errors ?? null, rss, gpuMem: gmem,
    };
    if (gc && process.env.SOAK_PROBE === '1') { s.probe = await probe(); s.bigTex = await page('(window.__soakM && __soakM.gl && __soakM.gl.takeBig) ? __soakM.gl.takeBig() : null'); }
    writer.write(s);
    return { sample: s, snap };
  }
  async function homeSample() {
    if (!heapOn) { await cdp('HeapProfiler.enable'); heapOn = true; }
    await cdp('HeapProfiler.collectGarbage');
    await sleep(settleMs);
    await cdp('HeapProfiler.collectGarbage');
    const r = await take('home', { gc: true });
    // SOAK_SNAP=3,6 (leak hunting only): a heap snapshot next to samples.ndjson at those cycles
    if (process.env.SOAK_SNAP && process.env.SOAK_SNAP.split(',').includes(String(r.sample.cycle))) {
      const chunks = [];
      tab.on?.('HeapProfiler.addHeapSnapshotChunk', (p) => chunks.push(p.chunk));
      await cdp('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
      writeFileSync(file.replace(/samples\.ndjson$/, `heap-${r.sample.cycle}.heapsnapshot`), chunks.join(''));
    }
    await page('(function(){window.__soakM&&window.__soakM.release&&window.__soakM.release();return 1})()');
    lastLight = Date.now();
    return r;
  }
  return {
    // call once per driver poll with what the page reported (r.cycles, r.places, r.phase); returns the netguard's blocked hosts
    async poll(r) {
      if (r.places !== lastPlaces) {
        // a place change can mean a new context: read the GL identity again
        if (lastPlaces !== -1) await page('(function(){var S=window.__soak;S&&S.readGl&&S.readGl("place-change");return 1})()');
        lastPlaces = r.places;
      }
      if ((r.cycles ?? 0) > cycles) { cycles = r.cycles; await homeSample(); return; }
      if (Date.now() - lastLight >= lightMs) { lastLight = Date.now(); await take('light'); }
    },
    // the page was reopened (F4, an emulated kill): its counters start again from zero
    reset() { cycles = 0; lastPlaces = -1; },
    async final() { try { await take('final'); } catch { /* the page is gone */ } },
    get cycles() { return cycles; },
    get size() { return writer.size; },
  };
}
