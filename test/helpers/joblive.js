// A small walk for the place-jobs live tests: a fake page (with real key handlers), a HUD whose text calls are spies, and a rig that starts
// a job in it. Used by test/jobskindslive.test.js and test/jobsnotext.test.js.
import { vi } from 'vitest';
import * as THREE from 'three';

class FakeEl {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.parent = null; this.id = ''; this.className = ''; this.text = '';
    const self = this;
    this.classList = {
      _s() { return new Set(self.className.split(/\s+/).filter(Boolean)); },
      add(c) { const s = this._s(); s.add(c); self.className = [...s].join(' '); },
      remove(c) { const s = this._s(); s.delete(c); self.className = [...s].join(' '); },
      contains(c) { return this._s().has(c); },
    };
  }
  set textContent(t) { this.text = String(t); this.children = []; }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren(...cs) { this.children = []; this.text = ''; cs.forEach((c) => this.appendChild(c)); }
  after(n) { const p = this.parent; n.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, n); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  querySelector(sel) {
    for (const c of this.children) {
      if (sel === `#${c.id}` || c.tag === sel) return c;
      const r = c.querySelector(sel); if (r) return r;
    }
    return null;
  }
  setAttribute() {}
  addEventListener(e, f) { (this.on ??= {})[e] = f; }
  get offsetWidth() { return 0; }
}

// -> { doc, hudRoot, press(code), handlers, restore() }. press('KeyE') fires every keydown handler a job registered.
export function makeDom() {
  const prev = globalThis.document;
  const handlers = new Map();
  const styles = [];
  const doc = {
    createElement: (t) => {
      if (t !== 'canvas') return new FakeEl(t);
      const g = new Proxy({}, { get: (o, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
      return { width: 0, height: 0, getContext: () => g };
    },
    getElementById: (id) => styles.find((s) => s.id === id) ?? null,
    head: { appendChild: (s) => styles.push(s) },
    addEventListener: (e, f) => { if (!handlers.has(e)) handlers.set(e, new Set()); handlers.get(e).add(f); },
    removeEventListener: (e, f) => handlers.get(e)?.delete(f),
  };
  const hudRoot = new FakeEl(); hudRoot.id = 'hud'; hudRoot.ownerDocument = doc;
  const goals = new FakeEl(); goals.id = 'hud-goals'; hudRoot.appendChild(goals);
  globalThis.document = doc;
  return {
    doc, hudRoot, handlers,
    press(code) { for (const f of [...(handlers.get('keydown') ?? [])]) f({ type: 'keydown', code, repeat: false }); },
    listenerCount() { let n = 0; for (const s of handlers.values()) n += s.size; return n; },
    restore() { if (prev === undefined) delete globalThis.document; else globalThis.document = prev; },
  };
}

// A rig: hud spies for every text call, a session with a carry spy, a player, and a started job. `start` is live.js's startJob.
export function makeRig(start, { dom, recipe, scene, audio, ...extra }) {
  const hud = { toast: vi.fn(), setHint: vi.fn(), setObjective: vi.fn(), setJobBox: vi.fn(), guide: vi.fn(), showDiscovery: vi.fn() };
  const placed = [];
  const items = {
    added: [], addHidden: vi.fn((c) => { items.added.push(c); return c; }), placeAt: vi.fn((id, x, z) => placed.push({ id, x, z })),
    showAt: vi.fn(), take: vi.fn(),
  };
  const session = {
    cat: { position: new THREE.Vector3(0, 0, 0) }, notice: null, autoTrot: null, pounceTime: 0,
    carry: { mouth: { held: null }, items }, scent: { trailTo: vi.fn() }, remotes: { list: [] },
  };
  const player = { speed: 0, stalking: false, zooming: false, water: 'dry', inputActive: false };
  const progression = { state: {}, addPoints: vi.fn() };
  const log = { awardOnce: (key, id, line) => { if (key === 'placejob') hud.toast(line); return key === 'placejob' ? 60 : 20; } };
  const jobLog = { stepEnd: vi.fn(), jobEnd: vi.fn() };
  const note = vi.fn();
  const job = start({ session, hud, scene, player, recipe, saved: null, roomSeed: undefined, hudRoot: dom.hudRoot, progression, log, jobLog, note, audio,
    reducedMotion: false, skipGlimpse: true, ...extra });
  let t = 0;
  const r = { hud, session, player, items, placed, progression, jobLog, note, job, scene,
    frame(dt = 0.1) { t += dt; job.update(dt, t, session.cat.position, null, session); },
    frames(n, dt = 0.1) { for (let i = 0; i < n; i++) r.frame(dt); },
    at(x, y, z) { session.cat.position.set(x, y, z); },
    tapBox() { const el = dom.hudRoot.children.find((c) => c.classList.contains('hud-job')); el.on.click({}); }, // the job box's own tap
    hudCalls() { return Object.values(hud).reduce((n, f) => n + f.mock.calls.length, 0); } };
  return r;
}
