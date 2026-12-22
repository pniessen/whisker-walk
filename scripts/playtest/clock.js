// The harness's page script, injected before the game's own scripts (Page.addScriptToEvaluateOnNewDocument). It makes the
// page's clock stand still unless the driver moves it (window.__ptClock.advance), and reads the screen's words.
// Plain script, no imports. Test: test/playtest.test.js.
(function () {
  const realTimeout = window.setTimeout.bind(window);
  const RealDate = Date;
  const start = RealDate.now();
  const STEP = 1000 / 30;
  let now = 0;
  let nextId = 1;
  const timers = new Map(); // id -> { due, every, fn, args }
  let frames = new Map(); // id -> callback

  performance.now = () => now;
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(start + now); }
    static now() { return Math.floor(start + now); }
  };
  const addTimer = (fn, ms, every, args) => { const id = nextId++; timers.set(id, { due: now + Math.max(0, Number(ms) || 0), every, fn, args }); return id; };
  window.setTimeout = (fn, ms, ...args) => addTimer(fn, ms, null, args);
  window.setInterval = (fn, ms, ...args) => addTimer(fn, ms, Math.max(1, Number(ms) || 0), args);
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };
  window.requestAnimationFrame = (fn) => { const id = nextId++; frames.set(id, fn); return id; };
  window.cancelAnimationFrame = (id) => { frames.delete(id); };
  for (const C of [window.BaseAudioContext, window.AudioContext]) {
    if (C && Object.getOwnPropertyDescriptor(C.prototype, 'currentTime')) Object.defineProperty(C.prototype, 'currentTime', { get: () => now / 1000 });
  }

  // Speed (the software-drawn Chrome of a headless machine): between pictures nobody sees the screen, so the frames inside one advance
  // skip their draws to the screen itself (the canvas), and only the last frame is drawn. Everything else runs as it would: the game's
  // update, and every draw into a texture (shadows, reflections), so nothing the game keeps is left empty. __ptClock.fast(false) turns it off.
  // A texture drawn into on more than EVERY_FRAME frames (a shadow map) is redrawn each frame anyway: its in-between draws are skipped too.
  // One drawn now and then (a reflection made once) is always drawn.
  let skipping = false, fastOn = true, frameNo = 0;
  const EVERY_FRAME = 5;
  const bound = new WeakMap(); // context -> the framebuffer bound for drawing (null: the screen)
  const seenIn = new WeakMap(); // framebuffer -> { last: frame number, frames: how many frames drew into it }
  const skip = (gl) => {
    if (!skipping) return false;
    const fb = bound.get(gl);
    if (!fb) return true;
    const s = seenIn.get(fb);
    return !!s && s.frames > EVERY_FRAME;
  };
  const note = (gl) => {
    const fb = bound.get(gl);
    if (!fb) return;
    const s = seenIn.get(fb) ?? { last: -1, frames: 0 };
    if (s.last !== frameNo) { s.last = frameNo; s.frames += 1; }
    seenIn.set(fb, s);
  };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const P = C.prototype;
    const bind = P.bindFramebuffer;
    P.bindFramebuffer = function (target, fb) { if (target !== this.READ_FRAMEBUFFER) bound.set(this, fb); return bind.call(this, target, fb); };
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear']) {
      const real = P[name];
      if (typeof real !== 'function') continue;
      P[name] = function (...a) { if (skip(this)) return undefined; note(this); return real.apply(this, a); };
    }
  }

  function runDue() {
    for (let guard = 0; guard < 1000; guard++) {
      let id = null, first = null;
      for (const [k, t] of timers) if (t.due <= now && (!first || t.due < first.due)) { id = k; first = t; }
      if (!first) return;
      if (first.every) first.due += first.every; else timers.delete(id);
      try { if (typeof first.fn === 'function') first.fn(...first.args); } catch (e) { console.error(e); }
    }
  }

  // One 30th of a second at a time: due timers, then one frame. A real breath between steps lets files load and promises run.
  async function advance(ms, breath = 0) {
    for (let left = ms; left > 0.5; left -= STEP) {
      now += Math.min(STEP, left);
      skipping = fastOn && left > STEP + 0.5; // (the last frame is drawn)
      frameNo += 1;
      runDue();
      const due = frames; frames = new Map();
      for (const fn of due.values()) { try { fn(now); } catch (e) { console.error(e); } }
      await new Promise((r) => realTimeout(r, breath));
    }
    skipping = false;
  }

  // Toasts come and go inside one long hold: every one that appeared is kept until the driver reads it.
  let seen = [];
  const noteToasts = (node) => {
    if (!(node instanceof Element)) return;
    for (const el of node.matches('.toast') ? [node] : node.querySelectorAll('.toast')) {
      const text = (el.textContent || '').trim();
      if (text) seen.push(text);
    }
  };
  new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) noteToasts(n); }).observe(document, { childList: true, subtree: true });

  // The words a player can see right now, one line per block, top to bottom as the page has them.
  function screenText() {
    const out = [];
    const shown = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = getComputedStyle(e);
        if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.15) return false;
        const r = e.getBoundingClientRect();
        if (c.overflow === 'hidden' && (r.width < 2 || r.height < 2)) return false; // a screen-reader-only box
      }
      return true;
    };
    const blocks = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent.replace(/\s+/g, ' ').trim();
      const el = n.parentElement;
      if (!text || !el || el.closest('script,style,noscript') || !shown(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
      let block = el;
      while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
      blocks.set(block, `${blocks.get(block) ? `${blocks.get(block)} ` : ''}${text}`);
    }
    for (const line of blocks.values()) out.push(line);
    return out;
  }

  // The centre of a visible button whose words contain `label`, or null (a player may click what she can read).
  function buttonAt(label) {
    const want = String(label).toLowerCase();
    for (const b of document.querySelectorAll('button, [role="button"]')) {
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (r.width < 2 || !`${b.textContent} ${b.getAttribute('aria-label') ?? ''}`.toLowerCase().includes(want)) continue;
      const top = document.elementFromPoint(x, y);
      if (top && (b === top || b.contains(top))) return { x, y };
    }
    return null;
  }

  window.__ptClock = { advance, screenText, buttonAt, toasts: () => seen.splice(0), now: () => now, fast: (on) => { fastOn = !!on; } };
})();
