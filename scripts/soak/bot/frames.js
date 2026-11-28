// Bot module: frame timing and long tasks. requestAnimationFrame deltas go into 30 s windows (p50, p95, p99,
// share over 33 ms, max), each tagged with the place and rung (from window.__wwSoak.where() when the game's
// seam is there, else from the bot's own record). PerformanceObserver longtask and long-animation-frame
// counts go into the same window where the browser has them. Console error/warn and three.js warnings are
// captured here too (a ring of the last 30 lines; the first of each distinct error becomes a bot event).
(window.__soakM = window.__soakM || {});
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state, note } = ctx;
  const M = window.__soakM;
  const WINDOW_MS = 30000;
  const STALL_MS = 2000; // a gap this long is a stall, kept out of the percentiles (tab hidden, debugger, real freeze)

  function pct(sorted, p) {
    if (!sorted.length) return 0;
    const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return sorted[i];
  }
  function summarize(deltas) {
    const s = deltas.slice().sort((a, b) => a - b);
    const over = s.filter((d) => d > 33).length;
    return { n: s.length, p50: pct(s, 0.5), p95: pct(s, 0.95), p99: pct(s, 0.99), max: s.length ? s[s.length - 1] : 0, over33: s.length ? over / s.length : 0 };
  }
  M.framesSummarize = summarize;

  // where are we: the seam when present, else the bot's last travel
  function tag() {
    const out = { place: null, rung: null, tier: null };
    try {
      const w = window.__wwSoak && typeof window.__wwSoak.where === 'function' ? window.__wwSoak.where() : null;
      if (w) { out.place = w.place ?? w.area ?? w.areaId ?? null; out.rung = w.rung ?? null; out.tier = w.tier ?? null; }
    } catch (e) { /* the seam is optional */ }
    if (out.place === null) {
      for (let i = state.events.length - 1; i >= 0; i--) if (state.events[i].kind === 'travel') { out.place = state.events[i].message; break; }
      if (out.place === null) out.place = cfg.place || null;
    }
    return out;
  }
  M.tag = tag;

  const F = (M.frames = { windows: [], latest: null, total: 0, stalls: 0, longtasks: 0, longtaskMs: 0, loaf: 0, loafMs: 0 });
  let cur = [];
  let winStart = 0;
  let curLong = 0; let curLongMs = 0; let curLoaf = 0; let curLoafMs = 0; let curStalls = 0;
  let last = 0;
  function close(now) {
    const s = summarize(cur);
    const t = tag();
    const w = Object.assign({ at: Math.round(now - winStart), wall: Date.now() - state.started, place: t.place, rung: t.rung, tier: t.tier, longtasks: curLong, longtaskMs: Math.round(curLongMs), loaf: curLoaf, loafMs: Math.round(curLoafMs), stalls: curStalls }, s);
    F.latest = w;
    if (F.windows.length < 400) F.windows.push(w);
    cur = []; curLong = 0; curLongMs = 0; curLoaf = 0; curLoafMs = 0; curStalls = 0;
    winStart = now;
  }
  function loop(now) {
    if (!winStart) winStart = now;
    if (last && !document.hidden) {
      const d = now - last;
      if (d > STALL_MS) { F.stalls += 1; curStalls += 1; } else { cur.push(d); F.total += 1; }
    }
    last = now;
    if (now - winStart >= WINDOW_MS && cur.length) close(now);
    ctx.raf(loop);
  }
  ctx.raf(loop);
  document.addEventListener('visibilitychange', () => { last = 0; });

  try {
    new PerformanceObserver((list) => { for (const e of list.getEntries()) { F.longtasks += 1; F.longtaskMs += e.duration; curLong += 1; curLongMs += e.duration; } }).observe({ type: 'longtask', buffered: true });
  } catch (e) { /* not in this browser */ }
  try {
    new PerformanceObserver((list) => { for (const e of list.getEntries()) { F.loaf += 1; F.loafMs += e.duration; curLoaf += 1; curLoafMs += e.duration; } }).observe({ type: 'long-animation-frame', buffered: true });
  } catch (e) { /* not in this browser */ }

  // ---- console: error and warn, three.js warnings -------------------------------------
  const ring = (M.console = { lines: [], errors: 0, warns: 0, three: 0 });
  const seen = new Set();
  const fmt = (args) => { try { return Array.prototype.map.call(args, (a) => (a && a.stack ? a.stack.split('\n')[0] : typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ').slice(0, 300); } catch (e) { return '?'; } };
  for (const level of ['error', 'warn']) {
    const real = console[level];
    console[level] = function () {
      try {
        const text = fmt(arguments);
        const three = /^\s*THREE[.:]/.test(text);
        if (level === 'error') ring.errors += 1; else ring.warns += 1;
        if (three) ring.three += 1;
        ring.lines.push({ level, text, three, at: Date.now() - state.started });
        if (ring.lines.length > 30) ring.lines.shift();
        const key = `${level}:${text.slice(0, 120)}`;
        if ((level === 'error' || three) && !seen.has(key) && seen.size < 50) { seen.add(key); note('error', text); }
      } catch (e) { /* never break the page's logging */ }
      return real.apply(this, arguments);
    };
  }
});
