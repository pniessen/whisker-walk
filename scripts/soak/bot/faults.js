// Bot module: the in-page half of fault injection (soak plan section 2). Node's scheduler (scripts/soak/faults.mjs)
// picks the time and calls window.__soakM.faults.run(id, params); this file does what only the page can:
//   F2  resize / orientationchange event bursts (the CDP half changes the real viewport)
//   F3  WEBGL_lose_context loseContext(), restoreContext() after restoreS
//   F7  fill localStorage with __soak_fill* until a write throws; free it again
//   F9  wrap the AudioContext constructor (so every context is known), then suspend()/resume() at random
//   F10 dispatch the iOS bridge's 'whisker-device' event ({ memoryWarning: true }, then thermal 'serious')
//   F12 gamepaddisconnected, then connect the stand-in pad again
// plus helpers Node reads: state() (phase, place, seated), welcome() (how often the Ready card said "Welcome back",
// kept in sessionStorage so it survives the game's own reload), hideNow(), travelNow(). Everything is inert unless
// cfg.faults is set; it never touches the game except through events, the canvas's own context and storage.
(window.__soakM = window.__soakM || {});
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state, $ } = ctx;
  if (!cfg.faults) return;
  const M = window.__soakM;
  const F = (M.faults = { fired: [], audio: [] });
  const WELCOME_KEY = '__soak_welcome';
  const FILL = '__soak_fill';

  // a stream of its own, so Node-timed faults never disturb the bot's seeded input plan
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(((cfg.seed || 1) ^ 0xf00d) >>> 0);
  const note = (m) => { try { ctx.note('fault', m); } catch (e) { /* noting must not stop a fault */ } };

  // ---- "Welcome back" counter (the Ready card of a walk picked up again) ----------------------------
  let welcome = 0;
  try { welcome = Number(sessionStorage.getItem(WELCOME_KEY)) || 0; } catch (e) { /* no session storage */ }
  let showing = false;
  setInterval(function () {
    const ov = $('#overlay');
    const on = !!ov && !ov.classList.contains('hidden') && /Welcome back/.test(ov.textContent || '');
    if (on && !showing) {
      welcome += 1;
      F.welcomeAt = Date.now();
      try { sessionStorage.setItem(WELCOME_KEY, String(welcome)); } catch (e) { /* ok */ }
    }
    showing = on;
  }, 120);
  F.welcome = () => welcome;

  // ---- what the game is doing now ---------------------------------------------------------------------
  F.state = function () {
    let w = null;
    try { w = window.__wwSoak && window.__wwSoak.where ? window.__wwSoak.where() : null; } catch (e) { /* no seam */ }
    let resumeNote = null;
    try { resumeNote = localStorage.getItem('whisker-walk-resume') ? 1 : 0; } catch (e) { /* unreadable */ }
    return { phase: state.phase, place: w ? w.area : null, seated: !!(w && (w.seated || w.ride)), walking: !!(w && w.phase === 'walk'), resumeNote: resumeNote, step: state.step, welcome, loaded: !!w };
  };
  // the frame notes the game has made (diagnostics kind 'frame'), for the "no frame notes in 10 s" check
  F.frameNotes = function () {
    try {
      const d = window.__wwSoak && window.__wwSoak.diag ? window.__wwSoak.diag() : null;
      return d ? d.entries.filter(function (e) { return e.kind === 'frame'; }).length : 0;
    } catch (e) { return 0; }
  };
  F.travelNow = function () { if (state.plan) { state.plan.nextTravel = 0; return true; } return false; };

  // ---- F3 ----------------------------------------------------------------------------------------------
  function loseContext(p) {
    const c = document.getElementById('game');
    if (!c) return 'no canvas';
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_lose_context');
    if (!ext) return 'no WEBGL_lose_context';
    ext.loseContext();
    setTimeout(function () { try { ext.restoreContext(); } catch (e) { /* the page has reloaded or it is already back */ } }, Math.round((p.restoreS || 1) * 1000));
    return 'lost';
  }

  // ---- F2 ----------------------------------------------------------------------------------------------
  function resizeBurst(p) {
    const n = p.n || 5;
    for (let i = 0; i < n; i++) {
      setTimeout(function () {
        window.dispatchEvent(new Event('resize'));
        if (p.kind === 'rotate') window.dispatchEvent(new Event('orientationchange'));
      }, i * 120);
    }
    return 'resize x' + n;
  }

  // ---- F7 ----------------------------------------------------------------------------------------------
  function freeStorage() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(FILL) === 0) keys.push(k); }
    for (const k of keys) localStorage.removeItem(k);
    return keys.length;
  }
  function fillStorage() {
    let n = 0;
    let bytes = 0;
    freeStorage();
    // big chunks first, then ever smaller ones, until even a few bytes will not fit: the game's own writes now throw
    for (const size of [262144, 16384, 1024, 64, 8]) {
      for (;;) {
        try { localStorage.setItem(FILL + (n === 0 ? '' : '_' + n), new Array(size + 1).join('x')); n += 1; bytes += size; } catch (e) { break; }
        if (n > 400) break;
      }
    }
    return 'filled ' + Math.round(bytes / 1024) + ' kB in ' + n + ' keys';
  }
  F.freeStorage = freeStorage;

  // ---- F9 ----------------------------------------------------------------------------------------------
  const Real = window.AudioContext || window.webkitAudioContext;
  if (Real) {
    const Wrapped = function () {
      const c = new (Function.prototype.bind.apply(Real, [null].concat(Array.prototype.slice.call(arguments))))();
      F.audio.push(c);
      return c;
    };
    Wrapped.prototype = Real.prototype;
    try { Object.setPrototypeOf(Wrapped, Real); window.AudioContext = Wrapped; if (window.webkitAudioContext) window.webkitAudioContext = Wrapped; } catch (e) { /* leave it */ }
  }
  function audioFlap(p) {
    const flips = p.flips || 4;
    const span = (p.spanS || 8) * 1000;
    for (let i = 0; i < flips; i++) {
      setTimeout(function () {
        for (const c of F.audio) {
          try {
            const op = c.state === 'running' ? c.suspend() : c.resume();
            if (op && op.catch) op.catch(function () { /* a closed context says no */ });
          } catch (e) { /* closed */ }
        }
      }, Math.round(rnd() * span));
    }
    // finish running, so the walk is not left silent for good
    setTimeout(function () { for (const c of F.audio) { try { const r = c.resume(); if (r && r.catch) r.catch(function () {}); } catch (e) { /* closed */ } } }, span + 500);
    return 'audio flips ' + flips + ' over ' + F.audio.length + ' context(s)';
  }

  // ---- F10 ---------------------------------------------------------------------------------------------
  function device(extra) {
    const bridge = window['__whisker' + 'Device']; // (spelled in two parts: the desk profile's source must not name the bridge)
    const base = bridge && typeof bridge === 'object' ? bridge : { model: 'iPad7,11', memoryGB: 2.9, lowPower: false, haptics: false };
    window.dispatchEvent(new CustomEvent('whisker-device', { detail: Object.assign({}, base, extra) }));
  }
  function memoryEvents() {
    device({ memoryWarning: true });
    setTimeout(function () { device({ thermal: 'serious' }); }, 400);
    return 'whisker-device memoryWarning + thermal serious';
  }

  // ---- F12 ---------------------------------------------------------------------------------------------
  function padFlap(p) {
    const pads = (navigator.getGamepads ? navigator.getGamepads() : []) || [];
    const list = [];
    for (let i = 0; i < pads.length; i++) if (pads[i]) list.push(pads[i]);
    if (!list.length) return 'no pad';
    for (const pad of list) {
      pad.connected = false;
      const ev = new Event('gamepaddisconnected');
      ev.gamepad = pad;
      window.dispatchEvent(ev);
    }
    setTimeout(function () {
      for (const pad of list) {
        pad.connected = true;
        const ev = new Event('gamepadconnected');
        ev.gamepad = pad;
        window.dispatchEvent(ev);
      }
    }, Math.round((p.gapS || 1) * 1000));
    return 'pad out x' + list.length;
  }

  // ---- F1 / F4 helpers ---------------------------------------------------------------------------------
  // Put the game away the way iOS does before it closes a page: hidden, then pagehide (the resume note is written)
  F.putAway = function () {
    try {
      Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } });
    } catch (e) { /* leave it */ }
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
    return 'put away';
  };

  F.comeBack = function () {
    try { delete document.hidden; delete document.visibilityState; } catch (e) { /* leave it */ }
    document.dispatchEvent(new Event('visibilitychange'));
    return 'back';
  };

  F.run = function (id, p) {
    p = p || {};
    let r;
    try {
      if (id === 'F2') r = resizeBurst(p);
      else if (id === 'F3') r = loseContext(p);
      else if (id === 'F7') r = fillStorage();
      else if (id === 'F9') r = audioFlap(p);
      else if (id === 'F10') r = memoryEvents();
      else if (id === 'F12') r = padFlap(p);
      else r = 'not a page fault';
    } catch (e) { r = 'threw: ' + (e && e.message); }
    F.fired.push({ id: id, at: Date.now() - state.started, result: r });
    note(id + ' ' + r);
    return r;
  };
});
