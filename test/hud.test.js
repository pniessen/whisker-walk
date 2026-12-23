import { describe, it, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHud, discoveryText, goalHowHtml, MAX_TOASTS, MIN_SHOWN_MS, MAX_QUEUED_TOASTS, KEY_STRIP } from '../src/ui/hud.js';
import { createGoals, GOAL_POOL } from '../src/goals.js';
import { toastLifeMs } from '../src/ui/toastlife.js';
import { bus } from '../src/events.js';
import { MARKET_LINES } from '../src/marketwords.js';
import { readSource } from './helpers/readsrc.js';
import { themeCue } from '../src/music.js';

vi.mock('../src/music.js', async (original) => ({ ...(await original()), themeCue: vi.fn() }));

// The project has no DOM environment (no jsdom/happy-dom); like den.test.js and
// nametag.test.js this installs a small recording fake `document`. It models
// only what createHud touches: an innerHTML that yields id'd elements, and
// elements whose textContent setter drops children (as in a real DOM) while
// counting every write so "did not touch the DOM" is assertable.
class FakeEl {
  constructor() {
    this.children = [];
    this.own = '';
    this.cls = new Set();
    this.writes = 0; // textContent sets + appendChild calls
    this.classList = {
      toggle: (c, on) => { if (on) this.cls.add(c); else this.cls.delete(c); },
      add: (c) => this.cls.add(c),
      remove: (c) => this.cls.delete(c),
      contains: (c) => this.cls.has(c),
    };
  }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.writes += 1; this.own = String(v); this.children = []; }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  appendChild(c) { this.writes += 1; this.children.push(c); c.parent = this; return c; }
  addEventListener(t, f) { (this.ls ??= {})[t] = f; }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  // Detaches from its parent, so "how many toasts are on screen" is countable.
  remove() {
    if (!this.parent) return;
    const i = this.parent.children.indexOf(this);
    if (i >= 0) this.parent.children.splice(i, 1);
    this.parent = null;
  }
}

let byId;
let prevDoc;

// Toasts run on setTimeout, and every createHud() stays subscribed to the bus: fake timers for every test, all run while
// `document` is still there, so no toast timer fires after its test ("document is not defined" on a loaded machine).
beforeEach(() => {
  vi.useFakeTimers();
  prevDoc = globalThis.document;
  byId = new Map();
  const root = new FakeEl();
  Object.defineProperty(root, 'innerHTML', {
    set(html) {
      byId.clear();
      for (const m of html.matchAll(/<(?:div|button type="button") class="([^"]*)" id="([^"]+)"/g)) {
        const el = new FakeEl();
        el.className = m[1];
        byId.set(m[2], el);
      }
      for (const m of html.matchAll(/<span id="([^"]+)"/g)) byId.set(m[1], new FakeEl());
    },
  });
  root.querySelector = (sel) => byId.get(sel.slice(1)) ?? null;
  globalThis.document = {
    getElementById: () => root,
    createElement: () => new FakeEl(),
  };
});

afterEach(() => {
  if (vi.isFakeTimers()) vi.runAllTimers(); // some describes run theirs and go back to real timers first
  vi.useRealTimers();
  if (prevDoc === undefined) delete globalThis.document;
  else globalThis.document = prevDoc;
});

const objEl = () => byId.get('hud-objective');
const distEl = () => objEl().children[0];

// The owner, 2026-12-08: no rank on the walk screen, on any device. The rank-up moment stays.
describe('no rank pill on the walk', () => {
  it('draws no rank element, and no style sheet or placing rule knows one', () => {
    createHud();
    expect([...byId.keys()].filter((id) => /rank/.test(id))).toEqual([]);
    for (const f of ['ui/hud.js', 'ui/hudtop.css', 'ui/phonehud.css', 'style.css', 'tv/tv.css', 'tv/fonts.css', 'world/guideroom.js']) {
      expect(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), f).not.toMatch(/hud-rank|rank-cup|rank-title/);
    }
  });
  it('a new title plays the theme\'s hook; a walk\'s first one, and the same one again, do not', () => {
    const hud = createHud();
    vi.mocked(themeCue).mockClear();
    hud.setRank('House Cat');
    hud.setRank('House Cat');
    expect(themeCue).not.toHaveBeenCalled();
    hud.setRank('Yard Prowler');
    expect(themeCue.mock.calls).toEqual([['hook']]);
    hud.hide(); // the next walk starts afresh
    hud.setRank('Street Smart');
    expect(themeCue).toHaveBeenCalledTimes(1);
  });
});

describe('hud.setObjective', () => {
  it('prints the objective alone when no distance is given', () => {
    const hud = createHud();
    hud.setObjective('Find the lost glasses 👓');
    expect(objEl().classList.contains('hidden')).toBe(false);
    expect(objEl().textContent).toContain('Find the lost glasses');
    expect(objEl().textContent).not.toMatch(/\bm\b/);
    expect(objEl().children).toHaveLength(0);
  });

  it('appends a whole-metre distance as a separate styled child', () => {
    const hud = createHud();
    hud.setObjective('Find the lost glasses 👓', 23.4);
    expect(objEl().textContent).toContain('23 m');
    expect(distEl().cls.has('hud-objective-dist')).toBe(true);
    expect(distEl().textContent).toBe('23 m');
  });

  it('never prints NaN for a hostile distance', () => {
    const hud = createHud();
    for (const bad of [NaN, Infinity, -1]) {
      hud.setObjective('Find it', bad);
      expect(objEl().textContent).not.toMatch(/NaN|Infinity|-1/);
      expect(objEl().children).toHaveLength(0);
    }
  });

  it('clears entirely when the objective is cleared', () => {
    const hud = createHud();
    hud.setObjective('Find it', 23);
    hud.setObjective(null);
    expect(objEl().classList.contains('hidden')).toBe(true);
  });

  it('can show the objective again after clearing it', () => {
    const hud = createHud();
    hud.setObjective('Find it', 23);
    hud.setObjective(null);
    hud.setObjective('Find it', 23);
    expect(objEl().classList.contains('hidden')).toBe(false);
    expect(objEl().textContent).toContain('23 m');
  });

  // Called every frame: the cache key is text + the RENDERED distance string.
  it('does not touch the DOM when the rendered text is unchanged', () => {
    const hud = createHud();
    hud.setObjective('Find it', 23.2);
    const node = distEl();
    const writes = objEl().writes;
    const childWrites = node.writes;
    hud.setObjective('Find it', 23.4); // still "23 m"
    expect(distEl()).toBe(node);
    expect(objEl().writes).toBe(writes);
    expect(node.writes).toBe(childWrites);
  });

  it('updates the number when the rendered distance changes', () => {
    const hud = createHud();
    hud.setObjective('Find it', 23.2);
    hud.setObjective('Find it', 30);
    expect(distEl().textContent).toBe('30 m');
  });

  it('updates when the text changes at the same distance', () => {
    const hud = createHud();
    hud.setObjective('Find it', 23);
    hud.setObjective('Find the kitten', 23);
    expect(objEl().textContent).toContain('Find the kitten');
    expect(objEl().textContent).toContain('23 m');
  });

  it('shows "here" when the cat is on top of the target', () => {
    const hud = createHud();
    hud.setObjective('Find it', 1);
    expect(distEl().textContent).toBe('here');
  });

  // Regression guards: these pass against the original implementation.
  it('removes the distance child when the distance is dropped', () => {
    const hud = createHud();
    hud.setObjective('Find it', 23);
    hud.setObjective('Find it');
    expect(objEl().textContent).not.toContain('23 m');
    expect(objEl().children).toHaveLength(0);
    expect(objEl().textContent).toContain('Find it');
  });

  it('renders "here" for a distance of exactly zero', () => {
    const hud = createHud();
    hud.setObjective('Find it', 0);
    expect(distEl().textContent).toBe('here');
  });
});

describe('hud corner map slot', () => {
  it('mapHost is the #hud-map element, which holds the area caption', () => {
    const hud = createHud();
    expect(hud.mapHost).toBe(byId.get('hud-map'));
    expect(byId.get('hud-map').cls.has('hud-map')).toBe(true);
  });

  it('setArea writes the caption under the map', () => {
    const hud = createHud();
    hud.setArea('The Park');
    expect(byId.get('hud-area').textContent).toBe('The Park');
  });

  it('setCamera hides the map while the viewfinder is up and brings it back', () => {
    const hud = createHud();
    hud.setCamera(true);
    expect(byId.get('hud-map').classList.contains('hidden')).toBe(true);
    expect(byId.get('hud-viewfinder').classList.contains('hidden')).toBe(false);
    hud.setCamera(false);
    expect(byId.get('hud-map').classList.contains('hidden')).toBe(false);
    expect(byId.get('hud-viewfinder').classList.contains('hidden')).toBe(true);
  });
});

describe('the discovery toast', () => {
  it('leads with "You spotted" / "Again —", but a chased-off intruder reads as its own sentence', () => {
    vi.useFakeTimers();
    try {
      const hud = createHud();
      const toast = vi.spyOn(hud, 'toast');
      bus.emit('discovery', { type: 'flower', key: 'f', label: 'a daisy 🌼', points: 2, repeat: false });
      expect(toast).toHaveBeenLastCalledWith('You spotted a daisy 🌼', 2);
      bus.emit('discovery', { type: 'flower', key: 'f', label: 'a daisy 🌼', points: 1, repeat: true });
      expect(toast).toHaveBeenLastCalledWith('Again — a daisy 🌼', 1);
      bus.emit('discovery', { type: 'intruder', key: 'intruder-7', label: 'You chased off Mossjaw! 🛡️', points: 12, repeat: false });
      expect(toast).toHaveBeenLastCalledWith('You chased off Mossjaw! 🛡️', 12);
    } finally {
      vi.runAllTimers();
      vi.useRealTimers();
    }
  });
});

describe('discovery lead words (polish-hud2)', () => {
  it('goals, the race finish, the jackpot and duo goals read as their own lines', () => {
    // 2026-11-15, guided-first-walk design (section 5): the goal's new title.
    expect(discoveryText({ type: 'goal', label: 'errand done: Spot 4 animals' })).toBe('Errand done: Spot 4 animals');
    expect(discoveryText({ type: 'goal', label: 'the daily zoomies race' })).toBe('You finished the daily zoomies race');
    expect(discoveryText({ type: 'goal', label: 'the climb to the clifftop' })).toBe('You finished the climb to the clifftop');
    expect(discoveryText({ type: 'jackpot', label: 'ALL ERRANDS DONE! 🎯' })).toBe('ALL ERRANDS DONE! 🎯');
    expect(discoveryText({ type: 'duogoal', label: 'an errand done TOGETHER! 🤝' })).toBe('An errand done TOGETHER! 🤝');
  });

  it('lower-cases a leading article inside the sentence, never a proper name', () => {
    expect(discoveryText({ type: 'legend', label: 'The Crystal Circlet' })).toBe('You spotted the Crystal Circlet');
    expect(discoveryText({ type: 'critter', label: 'A Robin' })).toBe('You spotted a Robin');
    expect(discoveryText({ type: 'collectible', label: 'An Old Boot' })).toMatch(/^You (found|came across) an Old Boot$/);
    expect(discoveryText({ type: 'critter', label: 'Anna the heron' })).toBe('You spotted Anna the heron');
    expect(discoveryText({ type: 'critter', label: 'Theodore' })).toBe('You spotted Theodore');
  });
  it('a pounce says its own line, never "You spotted you pounce-tagged"', () => {
    expect(discoveryText({ type: 'hunt', label: 'you pounce-tagged a sparrow!', repeat: false })).toBe('You pounce-tagged a sparrow!');
    expect(discoveryText({ type: 'hunt', label: 'you pounce-tagged a sparrow! — a perfect sneak!', repeat: true }))
      .toBe('Again — you pounce-tagged a sparrow! — a perfect sneak!');
  });
  it('everything else still leads with "You spotted" / "Again —", and an intruder stands alone', () => {
    expect(discoveryText({ type: 'treasure', label: 'a lost marble', repeat: false })).toBe('You found a lost marble');
    expect(discoveryText({ type: 'treasure', label: 'a lost marble', repeat: true })).toBe('Again — a lost marble');
    expect(discoveryText({ type: 'intruder', label: 'You chased off Mossjaw! 🛡️' })).toBe('You chased off Mossjaw! 🛡️');
  });
  it('the listener uses them', () => {
    vi.useFakeTimers();
    try {
      const hud = createHud();
      const toast = vi.spyOn(hud, 'toast');
      bus.emit('discovery', { type: 'goal', key: 'goal-1', label: 'errand done: Spot 4 animals', points: 15, repeat: false });
      expect(toast).toHaveBeenLastCalledWith('Errand done: Spot 4 animals', 15);
      bus.emit('discovery', { type: 'duogoal', key: 'd', label: 'an errand done TOGETHER! 🤝', points: 10, repeat: false });
      expect(toast).toHaveBeenLastCalledWith('An errand done TOGETHER! 🤝', 10);
    } finally {
      vi.runAllTimers();
      vi.useRealTimers();
    }
  });
});

// polish-hud2 (R2, R3): at most two toasts on screen; lines past that wait and
// show as the oldest fades (each read for at least 2.5 s); a burst of critters
// folds into one counting toast. Each lives toastLifeMs(its words): 3 s for a
// short line.
describe('toast cap and merge', () => {
  const box = () => byId.get('hud-toasts');
  const texts = () => box().children.map((c) => c.textContent);
  const critter = (label, points = 5, repeat = false) =>
    bus.emit('discovery', { type: 'critter', key: label, label, points, repeat });
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); });

  // Every toast's on-screen life: when it appeared and when it began to fade.
  // Watches the box after every tick of fake time.
  const watch = () => {
    const seen = new Map();
    let maxShown = 0;
    const look = () => {
      const now = Date.now();
      let shown = 0;
      for (const c of box().children) {
        if (!seen.has(c)) seen.set(c, { text: c.textContent, at: now, fadeAt: null });
        const s = seen.get(c);
        s.text = c.textContent;
        if (c.cls.has('fade')) { if (s.fadeAt === null) s.fadeAt = now; } else shown += 1;
      }
      maxShown = Math.max(maxShown, shown);
    };
    look();
    return {
      run(ms) { for (let i = 0; i < ms; i++) { vi.advanceTimersByTime(1); look(); } },
      get all() { return [...seen.values()]; },
      get maxShown() { return maxShown; },
    };
  };

  it('keeps at most two on screen; a third waits, then shows as the oldest fades at 2.5 s', () => {
    const hud = createHud();
    expect(MAX_TOASTS).toBe(2);
    expect(MIN_SHOWN_MS).toBe(2500);
    hud.toast('one', 1);
    hud.toast('two', 2);
    hud.toast('three', 3);
    expect(texts()).toEqual(['one  +1 🐾', 'two  +2 🐾']); // "three" waits
    expect(box().children.some((c) => c.cls.has('fade'))).toBe(false);
    vi.advanceTimersByTime(2499);
    expect(texts()).toEqual(['one  +1 🐾', 'two  +2 🐾']);
    vi.advanceTimersByTime(1);
    expect(box().children[0].cls.has('fade')).toBe(true); // "one" makes room
    expect(texts()).toEqual(['one  +1 🐾', 'two  +2 🐾', 'three  +3 🐾']);
    vi.advanceTimersByTime(350);
    expect(texts()).toEqual(['two  +2 🐾', 'three  +3 🐾']);
  });

  it('three toasts in one tick each get at least 2.5 s and never more than two show at once', () => {
    const hud = createHud();
    hud.toast('You chased off Mossjaw! 🛡️', 12);
    hud.toast('RANK UP — Brave Paw! 🏆');
    hud.toast('New move: Pounce');
    const w = watch();
    w.run(12000);
    expect(w.all.map((s) => s.text)).toEqual(['You chased off Mossjaw! 🛡️  +12 🐾', 'RANK UP — Brave Paw! 🏆', 'New move: Pounce']);
    for (const s of w.all) expect(s.fadeAt - s.at).toBeGreaterThanOrEqual(MIN_SHOWN_MS);
    expect(w.maxShown).toBe(2);
    expect(box().children).toHaveLength(0);
  });

  it('a five-line burst shows all five, in order', () => {
    const hud = createHud();
    const lines = ['a', 'b', 'c', 'd', 'e'];
    for (const l of lines) hud.toast(l);
    const w = watch();
    w.run(16000);
    expect(w.all.map((s) => s.text)).toEqual(lines);
    const starts = w.all.map((s) => s.at);
    expect([...starts].sort((x, y) => x - y)).toEqual(starts);
    for (const s of w.all) expect(s.fadeAt - s.at).toBeGreaterThanOrEqual(MIN_SHOWN_MS);
    expect(w.maxShown).toBe(2);
  });

  it('with nothing waiting a toast keeps its full life (3 s for a short line)', () => {
    const hud = createHud();
    hud.toast('one');
    hud.toast('two');
    vi.advanceTimersByTime(2999);
    expect(box().children.some((c) => c.cls.has('fade'))).toBe(false);
    vi.advanceTimersByTime(1);
    expect(box().children.every((c) => c.cls.has('fade'))).toBe(true);
  });

  it('a line arriving after the oldest has been up 2.5 s retires it at once', () => {
    const hud = createHud();
    hud.toast('one');
    hud.toast('two');
    vi.advanceTimersByTime(2600);
    hud.toast('three');
    expect(box().children[0].cls.has('fade')).toBe(true);
    expect(texts()).toEqual(['one', 'two', 'three']);
  });

  it(`at most ${MAX_QUEUED_TOASTS} lines wait; past that the oldest waiting line is dropped`, () => {
    const hud = createHud();
    for (let i = 1; i <= 10; i++) hud.toast(`line ${i}`);
    const w = watch();
    w.run(30000);
    // two shown at once, the next two waiting lines dropped, the last six shown
    expect(w.all.map((s) => s.text)).toEqual(['line 1', 'line 2', 'line 5', 'line 6', 'line 7', 'line 8', 'line 9', 'line 10']);
  });

  it('a critter folds into a waiting critter line', () => {
    const hud = createHud();
    hud.toast('one');
    hud.toast('two');
    critter('a songbird');
    critter('a squirrel', 3);
    bus.emit('discovery', { type: 'treasure', key: 't', label: 'a lost marble', points: 8, repeat: false });
    critter('a frog'); // the last waiting line is the marble: a line of its own
    const w = watch();
    w.run(16000);
    expect(w.all.map((s) => s.text).slice(2)).toEqual([
      'You spotted 2 critters  +8 🐾',
      'You found a lost marble  +8 🐾',
      'You spotted a frog  +5 🐾',
    ]);
  });

  it('lives its time (3 s for "hello +2"), then fades and leaves', () => {
    const hud = createHud();
    hud.toast('hello', 2);
    const el = box().children[0];
    vi.advanceTimersByTime(2999);
    expect(el.cls.has('fade')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(el.cls.has('fade')).toBe(true);
    expect(box().children).toHaveLength(1);
    vi.advanceTimersByTime(350);
    expect(box().children).toHaveLength(0);
  });

  it('a toast retired early is not touched again by its old timers', () => {
    const hud = createHud();
    hud.toast('one');
    vi.advanceTimersByTime(1000);
    hud.toast('two');
    hud.toast('three'); // waits; "one" makes room at 2.5 s
    vi.advanceTimersByTime(1500 + 350);
    expect(texts()).toEqual(['two', 'three']);
    vi.advanceTimersByTime(150); // "one"'s old 3 s mark
    expect(texts()).toEqual(['two', 'three']);
    expect(box().children.every((c) => !c.cls.has('fade'))).toBe(true);
  });

  it('critters spotted back to back fold into one toast that counts them', () => {
    createHud();
    critter('a songbird');
    expect(texts()).toEqual(['You spotted a songbird  +5 🐾']);
    critter('a squirrel');
    critter('a songbird', 5, true);
    expect(texts()).toEqual(['You spotted 3 critters  +15 🐾']);
  });

  it('a single repeat critter keeps its own words', () => {
    createHud();
    critter('a songbird', 2, true);
    expect(texts()).toEqual(['Again — a songbird  +2 🐾']);
  });

  it('a treasure after critters does not merge', () => {
    createHud();
    critter('a songbird');
    critter('a squirrel');
    bus.emit('discovery', { type: 'treasure', key: 't', label: 'a lost marble', points: 8, repeat: false });
    expect(texts()).toEqual(['You spotted 2 critters  +10 🐾', 'You found a lost marble  +8 🐾']);
  });

  it('a critter after a non-critter toast starts a new toast', () => {
    createHud();
    critter('a songbird');
    bus.emit('discovery', { type: 'flower', key: 'f', label: 'a daisy 🌼', points: 2, repeat: false });
    critter('a squirrel'); // waits for the songbird's 2.5 s
    vi.advanceTimersByTime(2500 + 350);
    expect(texts()).toEqual(['You spotted a daisy 🌼  +2 🐾', 'You spotted a squirrel  +5 🐾']);
  });

  it('merging restarts the clock', () => {
    createHud();
    critter('a songbird');
    expect(toastLifeMs('You spotted 2 critters  +10 🐾')).toBe(3350);
    vi.advanceTimersByTime(1500);
    critter('a squirrel');
    vi.advanceTimersByTime(1850); // 3.35 s after the first
    expect(texts()).toEqual(['You spotted 2 critters  +10 🐾']);
    expect(box().children[0].cls.has('fade')).toBe(false);
    vi.advanceTimersByTime(1500); // 3.35 s after the merge
    expect(box().children[0].cls.has('fade')).toBe(true);
    vi.advanceTimersByTime(350);
    expect(box().children).toHaveLength(0);
  });

  it('a fading critter toast is not merged into', () => {
    createHud();
    critter('a songbird');
    vi.advanceTimersByTime(3400); // fading
    critter('a squirrel');
    expect(texts()).toEqual(['You spotted a songbird  +5 🐾', 'You spotted a squirrel  +5 🐾']);
  });
});

// Polish pass 1a, Task 5 (2026-11-02): the "white dot on the cat's nape" in the
// walk was the HUD's centre crosshair (a "·" at 50%/50%), which the walk camera
// always lands on the back of the cat's head. It only helps line up a photo,
// so it shows with the viewfinder and nowhere else.
describe('hud crosshair', () => {
  it('is hidden on the walk and shows only while the camera viewfinder is up', () => {
    const hud = createHud();
    const cross = byId.get('hud-crosshair');
    expect(cross).toBeTruthy();
    expect(cross.classList.contains('hidden')).toBe(true);
    hud.setCamera(true);
    expect(cross.classList.contains('hidden')).toBe(false);
    hud.setCamera(false);
    expect(cross.classList.contains('hidden')).toBe(true);
  });
});

describe('HUD layout (style.css)', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const rule = (sel) => {
    const at = css.indexOf(`${sel} {`);
    return at < 0 ? '' : css.slice(at, css.indexOf('}', at));
  };
  const landscape = () => {
    const at = css.indexOf('@media (max-height: 500px) {\n  body.touch-mode');
    return at < 0 ? '' : css.slice(at, css.indexOf('\n}\n', at));
  };

  describe('walk summary', () => {
    test('Continue is a pink pill, not a browser button', () => {
      const r = rule('.summary-card .primary');
      expect(r).toContain('background: #e7a9a0');
      expect(r).toContain('border-radius: 999px');
      expect(r).toMatch(/min-height: (4[89]|5\d)px/);
    });
    test('on a phone the summary scrim runs edge to edge', () => {
      const at = css.indexOf('@media (max-width: 480px) {\n  .homebase-scroll');
      const block = css.slice(at, css.indexOf('\n}\n', at));
      const card = block.slice(block.indexOf('.summary-card {'), block.indexOf('}', block.indexOf('.summary-card {')));
      expect(card).not.toMatch(/max-width/);
      expect(card).toMatch(/padding: 16px 4vw/);
    });
  });

  describe('touch HUD', () => {
    test('touch pause sits in the top row; the top row steps right for it', () => {
      expect(rule('.tui-pause')).toMatch(/top: max\(16px, env\(safe-area-inset-top\)\)/);
      expect(css).toMatch(/body\.touch-mode:not\(\.left-handed\) \.hud-top\s*\{[^}]*left: calc\(max\(16px, env\(safe-area-inset-left\)\) \+ 54px\)/);
      // Fix wave M6: the band under the top row follows the top row's safe-area
      // inset (a standalone PWA), 48px below it: 64px with no inset, as before.
      const band = 'top: calc(max(16px, env(safe-area-inset-top)) + 48px)';
      expect(rule('.hud-goals')).toContain(band);
      expect(rule('.hud-objective')).toContain(band);
      expect(rule('.hud-map:not(:has(.hud-map-disc)) ~ .hud-roster')).toContain(band);
      expect(css).not.toMatch(/(^|[;{\s])top: 64px/);
    });
    test('touch prompt rises above the action cluster; toasts above the prompt', () => {
      expect(css).toMatch(/body\.touch-mode \.hud-prompt\s*\{[^}]*bottom: calc\(222px/);
      expect(css).toMatch(/body\.touch-mode \.hud-toasts\s*\{[^}]*bottom: calc\(292px/);
      expect(css).toMatch(/body\.touch-mode #hud\.fight-asking \.hud-toasts\s*\{[^}]*bottom: calc\(360px/);
      // the coarse-pointer twins stay in step
      expect(css).toMatch(/@media \(pointer: coarse\) \{\s*\.hud-prompt\s*\{[^}]*bottom: calc\(222px/);
      // (anchored inside the coarse-pointer block: the body.touch-mode rule above matches too)
      const at = css.indexOf('@media (pointer: coarse) {\n  .hud-prompt');
      const coarse = at < 0 ? '' : css.slice(at, css.indexOf('\n}\n', at));
      expect(coarse).toMatch(/\n\s*#hud\.fight-asking \.hud-toasts\s*\{[^}]*bottom: calc\(360px/);
    });
    test('landscape touch keeps the prompt at 96px and toasts at 165px', () => {
      const block = landscape();
      expect(block).toMatch(/\.hud-prompt\s*\{[^}]*bottom: calc\(96px/);
      expect(block).toMatch(/\.hud-toasts\s*\{[^}]*bottom: calc\(165px/);
    });
    test('landscape touch with a fight pill up puts toasts at 210px', () => {
      expect(landscape()).toMatch(/#hud\.fight-asking \.hud-toasts\s*\{[^}]*bottom: calc\(210px \+ env\(safe-area-inset-bottom\)\)/);
    });
    test('left-handed keeps its own pause spot and top-row inset', () => {
      expect(rule('body.left-handed .tui-pause')).toContain('right: calc(');
      expect(rule('body.left-handed .hud-top')).toContain('+ 64px');
    });
  });

  describe('toast fade and phone placement (polish-hud2)', () => {
    test('a toast fades in 0.35 s with a small rise, and no rise under reduced motion', () => {
      expect(rule('.toast')).toContain('transition: opacity 0.35s, transform 0.35s');
      expect(rule('.toast.fade')).toMatch(/opacity: 0;\s*transform: translateY\(-6px\)/);
      expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.toast\.fade \{ transform: none; \}/);
    });
    const top = 'top: calc(max(16px, env(safe-area-inset-top)) + var(--map-size) + 100px); bottom: auto;\n    flex-direction: column-reverse;';
    const block = (head) => {
      const at = css.indexOf(head);
      return at < 0 ? '' : css.slice(at, css.indexOf('\n}\n', at));
    };
    test('on a phone held upright the walk toasts move under the map (coarse pointer)', () => {
      const b = block('@media (pointer: coarse) and (max-width: 480px) and (min-height: 501px) {\n  #hud-toasts');
      expect(b).toContain(top);
      expect(b).toContain('#hud.fight-asking #hud-toasts');
      expect(b).not.toContain('.hud-toasts'); // #cloud-toasts keeps its place
    });
    test('…and the touch-mode twin matches', () => {
      const b = block('@media (max-width: 480px) and (min-height: 501px) {\n  body.touch-mode #hud-toasts');
      expect(b).toContain(top);
      expect(b).toContain('body.touch-mode #hud.fight-asking #hud-toasts');
      expect(b).not.toContain('.hud-toasts');
    });
    test('on a phone the left-handed den-shop button keeps the one spot: the top row is one line', () => {
      expect(css).toContain('body.left-handed .hud-den-shop { right: auto;');
      expect([...css.matchAll(/body\.left-handed \.hud-den-shop \{/g)]).toHaveLength(1);
      expect(rule('.hud-den-shop')).toContain('top: max(64px, calc(env(safe-area-inset-top) + 64px))');
    });
    test('the phone rules come after the touch and landscape toast rules', () => {
      const phone = css.indexOf('@media (pointer: coarse) and (max-width: 480px) and (min-height: 501px)');
      expect(phone).toBeGreaterThan(css.indexOf('body.touch-mode .hud-toasts {'));
      expect(phone).toBeGreaterThan(css.indexOf('body.touch-mode #hud.fight-asking .hud-toasts { bottom: calc(210px'));
    });
  });

  describe('chat button and top row on phones (polish-hud2)', () => {
    const block = (head) => {
      const at = css.indexOf(head);
      return at < 0 ? '' : css.slice(at, css.indexOf('\n}\n', at));
    };
    const right = 'right: max(148px, calc(132px + env(safe-area-inset-right)))';
    const bottom = 'bottom: max(24px, calc(24px + env(safe-area-inset-bottom)))';
    const left = 'left: max(148px, calc(132px + env(safe-area-inset-left)))';
    test('desktop keeps the chat button where it was', () => {
      const r = rule('.chat-wheel');
      expect(r).toContain('right: 16px');
      expect(r).toContain('bottom: 96px');
      expect(r).toContain('z-index: 5');
    });
    test('on touch the chat button joins the zoom row, off the camera button', () => {
      // the zoom row it lines up with
      expect(rule('.tui-zoom')).toContain(bottom);
      expect(rule('body.touch-mode .chat-wheel')).toContain(right);
      expect(rule('body.touch-mode .chat-wheel')).toContain(bottom);
      const coarse = block('@media (pointer: coarse) {\n  .chat-wheel');
      expect(coarse).toMatch(new RegExp(`\\.chat-wheel \\{[^}]*${right.replace(/[\\()+.]/g, '\\$&')}`));
      expect(coarse).toContain(bottom);
      expect(rule('body.touch-mode .chat-toggle')).toMatch(/width: 44px; height: 44px/);
      expect(coarse).toMatch(/\.chat-toggle \{[^}]*width: 44px; height: 44px/);
    });
    test('left-handed touch mirrors it, out-ranking the desktop left-handed rule', () => {
      const lh = rule('body.left-handed.touch-mode .chat-wheel');
      expect(lh).toContain('right: auto');
      expect(lh).toContain(left);
      const coarse = block('@media (pointer: coarse) {\n  .chat-wheel');
      expect(coarse).toMatch(/body\.left-handed \.chat-wheel \{[^}]*right: auto;[^}]*left: max\(148px/);
      expect(css.indexOf('body.left-handed.touch-mode .chat-wheel {'))
        .toBeGreaterThan(css.indexOf('body.left-handed .chat-wheel {'));
      expect(rule('body.left-handed.touch-mode .chat-tray')).toContain('left: max(16px, env(safe-area-inset-left))');
    });
    test('on touch the tray is fixed to the screen, width-capped and scrollable', () => {
      for (const r of [rule('body.touch-mode .chat-tray'), block('@media (pointer: coarse) {\n  .chat-wheel')]) {
        expect(r).toContain('position: fixed');
        expect(r).toContain('width: min(280px, calc(100vw - 32px))');
        expect(r).toContain('max-height: calc(100vh - 140px); overflow-y: auto');
      }
    });
    test('on a phone the top row is the points alone, and the goals stand right under it', () => {
      const phone = block('@media (max-width: 480px) {\n  .homebase-scroll');
      expect(phone).toMatch(/\.hud-top \{ font-size: 1rem; \}/);
      expect(phone).toMatch(/\.hud-points \{[^}]*white-space: nowrap; flex-shrink: 0/);
      expect(phone).not.toMatch(/\.hud-goals \{ top:/); // the base rule's 48px band
    });
  });

  // Controls review, 2026-11-19.
  describe('the lighter walk controls', () => {
    const block = (head) => {
      const at = css.indexOf(head);
      return at < 0 ? '' : css.slice(at, css.indexOf('\n}\n', at));
    };
    test('the photo button keeps its cell with the yarn button gone; the zoom pair is opt-in', () => {
      expect(rule('.tui-btn[data-action="camera"]')).toContain('grid-column: 2');
      expect(rule('body:not(.zoom-buttons) .tui-zoom')).toContain('display: none');
    });
    test('without the zoom pair the chat button sits under the cluster, clear of the move ring', () => {
      expect(rule('body.touch-mode:not(.zoom-buttons) .chat-wheel')).toContain('right: max(88px, calc(72px + env(safe-area-inset-right)))');
      expect(rule('body.left-handed.touch-mode:not(.zoom-buttons) .chat-wheel')).toContain('left: max(88px, calc(72px + env(safe-area-inset-left)))');
    });
    test('the chat tray opens above the cluster and the prompt, and beside the cluster on a phone on its side', () => {
      const trays = [...css.matchAll(/body\.touch-mode \.chat-tray \{([^}]*)\}/g)].map((m) => m[1]);
      expect(trays.some((t) => t.includes('bottom: calc(292px + env(safe-area-inset-bottom))'))).toBe(true);
      const side = block('@media (max-height: 500px) {\n  body.touch-mode .chat-tray');
      expect(side).toContain('right: calc(max(16px, env(safe-area-inset-right)) + 138px)');
      expect(side).toContain('bottom: calc(164px + env(safe-area-inset-bottom))');
    });
    test('the photo pill stands above the cluster on a phone held upright', () => {
      const phone = block('@media (max-width: 600px) and (min-height: 501px) {\n  body.touch-mode .hud-viewfinder span');
      expect(phone).toContain('bottom: calc(292px + env(safe-area-inset-bottom))');
    });
    test('320 px: one goal shows and the toasts start lower', () => {
      const narrow = block('@media (max-width: 340px) {\n  .hud-goals:has');
      expect(narrow).toContain('.hud-goals:has(.goal.next) .goal:not(.next) { display: none; }');
      expect(narrow).toContain('var(--map-size) + 124px');
    });
    test('the key strip stays up during a hint; the hint and the prompt step up over it', () => {
      expect(css).not.toMatch(/#hud\.hinting \.hud-controls[^{]*\{ visibility: hidden/);
      expect(css).toContain('#hud.lesson-on .hud-controls { visibility: hidden; }');
      expect(css).toContain('body:not(.touch-mode) #hud.hinting:not(.lesson-on) .hud-hint { bottom: 54px; }');
    });
    test('the paw\'s climb badge shows only with a climb to say', () => {
      expect(rule('.tui-badge')).toContain('display: none');
      expect(css).toContain('.tui-btn[data-climb="up"] .tui-badge, .tui-btn[data-climb="down"] .tui-badge { display: block; }');
    });
  });

  describe('desktop toasts', () => {
    test('toasts sit above the prompt pill, and above the fight pill when it is up', () => {
      expect(rule('.hud-toasts')).toContain('bottom: 146px');
      expect(css).toMatch(/\n#hud\.fight-asking \.hud-toasts\s*\{[^}]*bottom: 210px/);
    });
  });
});

describe('the page can be zoomed', () => {
  it('the viewport no longer forbids pinch-zoom', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const meta = html.match(/<meta name="viewport" content="([^"]*)"/)[1];
    expect(meta).toBe('width=device-width, initial-scale=1, viewport-fit=cover');
    expect(meta).not.toMatch(/user-scalable|maximum-scale/);
  });
});

describe('toastLifeMs: long enough to read', () => {
  it('max(3 s, 0.6 s + 0.55 s a word), capped at 9 s', () => {
    expect(toastLifeMs('Hi')).toBe(3000);
    expect(toastLifeMs('one two three four')).toBe(3000);
    expect(toastLifeMs('one two three four five six')).toBe(3900);
    expect(toastLifeMs('w '.repeat(40))).toBe(9000);
    expect(toastLifeMs('')).toBe(3000);
    expect(toastLifeMs(null)).toBe(3000);
  });
  it('counts words, not emoji or dashes', () => {
    expect(toastLifeMs('a b c d e f — 🐾 🐾')).toBe(toastLifeMs('a b c d e f'));
    expect(toastLifeMs('a b c d e +5')).toBe(toastLifeMs('a b c d e f'));
  });
});

describe('a tapped toast stays', () => {
  const box = () => byId.get('hud-toasts');
  const texts = () => box().children.map((c) => c.textContent);
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); });

  it('the toast box is a polite live region', () => {
    createHud();
    expect(box()).toBeTruthy();
    expect(readSource('src/ui/hud.js'))
      .toContain('<div class="hud-toasts" id="hud-toasts" role="status" aria-live="polite"></div>');
    expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))
      .toContain('<div id="cloud-toasts" class="hud-toasts" role="status" aria-live="polite"></div>');
  });
  it('a tap restarts its clock and a waiting line does not push it out; a second tap lets it go', () => {
    const hud = createHud();
    hud.toast('one');
    hud.toast('two');
    vi.advanceTimersByTime(2000);
    box().children[0].ls.click(); // hold "one"
    hud.toast('three');
    vi.advanceTimersByTime(600); // "two" is ripe and makes room; "one" stays
    expect(box().children[0].cls.has('fade')).toBe(false);
    expect(box().children[1].cls.has('fade')).toBe(true);
    vi.advanceTimersByTime(2300); // 2.9 s after the tap
    expect(box().children[0].textContent).toBe('one');
    expect(box().children[0].cls.has('fade')).toBe(false);
    box().children[0].ls.click(); // let go
    expect(box().children[0].cls.has('fade')).toBe(true);
    vi.advanceTimersByTime(350);
    expect(texts()).toEqual(['three']);
  });
  it('a held toast still goes when its fresh time ends', () => {
    const hud = createHud();
    hud.toast('one');
    vi.advanceTimersByTime(2000);
    box().children[0].ls.click();
    vi.advanceTimersByTime(2999);
    expect(box().children[0].cls.has('fade')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(box().children[0].cls.has('fade')).toBe(true);
  });
  it('toasts take taps although the HUD lets them through', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(css).toContain('.toast { pointer-events: auto; cursor: pointer; }');
    expect(css).toContain('.toast.fade { pointer-events: none; }');
  });
});

// 2026-11-15, guided-first-walk design (section 5): a goal's "how" line, under
// the first unfinished goal only.
describe('the goals\' how line', () => {
  const goalsEl = () => byId.get('hud-goals');
  const three = () => ['collect', 'box-sit', 'take-photos'].map((id) => ({ ...GOAL_POOL.find((g) => g.id === id), progress: 0, done: false }));

  it('only the first unfinished goal shows how', () => {
    const hud = createHud();
    const goals = three();
    hud.setGoals(goals);
    let html = goalsEl().innerHTML;
    expect(html.match(/class="goal-how"/g)).toHaveLength(1);
    expect(html).toContain('○ Pick up 2 treasures — 0/2</div><div class="goal-how">');
    expect(html).toContain('<span class="how-keys">Find something shiny. Press E.</span><span class="how-touch">Find something shiny. Tap the button.</span>');
    goals[0].done = true;
    hud.setGoals(goals);
    html = goalsEl().innerHTML;
    expect(html.match(/class="goal-how"/g)).toHaveLength(1);
    expect(html).toContain('○ Sit in a box</div><div class="goal-how">Walk into a cardboard box and stop.</div>');
    expect(html).not.toContain('Find something shiny');
    for (const g of goals) g.done = true;
    hud.setGoals(goals);
    expect(goalsEl().innerHTML).not.toContain('goal-how');
  });

  it('each goal line itself is unchanged: mark, title, count', () => {
    const hud = createHud();
    const goals = three();
    goals[2].progress = 1;
    hud.setGoals(goals);
    expect(goalsEl().innerHTML).toContain('<div class="goal ">○ Take 2 photos — 1/2</div>');
    hud.setGoals(null);
    expect(goalsEl().cls.has('hidden')).toBe(true);
  });

  it('a new player\'s walks draw the next goal alone, and the next one when it is done', () => {
    const hud = createHud();
    const goals = three();
    goalsEl().cls.add('one'); // (the cue puts it there, game/greetcue.js)
    hud.setGoals(goals);
    expect(goalsEl().innerHTML.match(/class="goal /g)).toHaveLength(1);
    expect(goalsEl().innerHTML).toContain('Pick up 2 treasures');
    goals[0].done = true;
    hud.setGoals(goals);
    expect(goalsEl().innerHTML).toContain('Sit in a box');
    expect(goalsEl().innerHTML).not.toContain('Pick up 2 treasures');
    goalsEl().cls.delete('one');
    hud.setGoals(goals);
    expect(goalsEl().innerHTML.match(/class="goal /g)).toHaveLength(3);
  });

  it('folds to its title while a place story\'s step is open, and unfolds when it ends', () => {
    const hud = createHud();
    hud.setGoals(three(), true);
    expect(goalsEl().cls.has('folded')).toBe(true); // (style.css: the title alone, until a press opens it)
    expect(goalsEl().innerHTML).toContain('Pick up 2 treasures'); // the rows are all there for the press
    hud.setGoals(three());
    expect(goalsEl().cls.has('folded')).toBe(false);
    hud.setGoals(null, true);
    expect(goalsEl().cls.has('folded')).toBe(false);
  });

  it('a goal title with markup in it comes out as text', () => {
    const hud = createHud();
    hud.setGoals([{ id: 'x', text: '<b>&"', progress: 0, target: 1, done: false }]);
    expect(goalsEl().innerHTML).toContain('○ &lt;b&gt;&amp;&quot;</div>');
    expect(goalsEl().innerHTML).not.toContain('<b>');
  });

  it('a goal with no how line (a duo goal) gets none', () => {
    expect(goalHowHtml({ id: 'duo-greet', text: 'Together: greet 5 cats' })).toBe('');
    expect(goalHowHtml({ how: '__proto__' })).toBe('');
    expect(goalHowHtml(null)).toBe('');
  });

  it('the goals a walk rolls carry their how key', () => {
    const g = createGoals(() => 0.1).goals;
    for (const goal of g) expect(goalHowHtml(goal)).toContain('class="goal-how"');
  });

  // Controls review, 2026-11-19: the yarn goal says where today's ball lies.
  it('a goal\'s own slots fill its how line', () => {
    const yarn = { ...GOAL_POOL.find((g) => g.id === 'yarn-play'), howSlots: { place: 'by the playground bench' } };
    expect(goalHowHtml(yarn)).toBe('<div class="goal-how">The yarn ball is by the playground bench. Bat it 4 times.</div>');
  });
});

describe('the desktop key strip (controls review, 2026-11-19)', () => {
  it('is the six things a walk needs, and no yarn', () => {
    expect(KEY_STRIP).toBe('←↑↓→/WASD move · Space jump · E do it · V meow · C photo · Esc pause');
  });
});

// 2026-11-15, guided-first-walk design (section 4): the hint line.
describe('setHint', () => {
  const el = () => byId.get('hud-hint');
  it('shows one line with its picture, as text, and puts it away', () => {
    const hud = createHud();
    expect(el().cls.has('hidden')).toBe(true);
    hud.setHint('<b>Biscuit</b> is shy. Hold Shift to creep.', '🐾');
    expect(el().cls.has('hidden')).toBe(false);
    expect(byId.get('hud-hint-text').textContent).toBe('<b>Biscuit</b> is shy. Hold Shift to creep.'); // textContent: never markup
    expect(byId.get('hud-hint-pic').textContent).toBe('🐾');
    hud.setHint(null);
    expect(el().cls.has('hidden')).toBe(true);
  });

  it('writes the DOM only when the line changes', () => {
    const hud = createHud();
    hud.setHint('Tap the paw to jump up.', '🐾');
    const writes = byId.get('hud-hint-text').writes;
    hud.setHint('Tap the paw to jump up.', '🐾');
    expect(byId.get('hud-hint-text').writes).toBe(writes);
  });
});

describe('the hint line is announced politely and is never a button', () => {
  it('createHud draws it as a polite live region', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readSource('src/ui/hud.js');
    expect(src).toContain('<div class="hud-hint hidden" id="hud-hint" role="status" aria-live="polite">');
    expect(src).not.toMatch(/<button[^>]*hud-hint/);
  });
});

// 2026-11-15, guided first walk (design section 3): while a guided step is
// open at most one ordinary toast shows at a time, so the bubble is not buried.
describe('one toast at a time while a guided step is open', () => {
  const shown = () => byId.get('hud-toasts').children.length;
  it('setToastCap(1) shows one and keeps the rest waiting; null puts the usual two back', () => {
    const hud = createHud();
    hud.setToastCap(1);
    hud.toast('one');
    hud.toast('two');
    hud.toast('three');
    expect(shown()).toBe(1);
    hud.setToastCap(null);
    expect(shown()).toBe(MAX_TOASTS); // a waiting line came in at once; none was lost
    hud.toast('four');
    expect(shown()).toBe(MAX_TOASTS);
  });

  it('a cap is never more than the usual, and junk means the usual', () => {
    const hud = createHud();
    for (const junk of [99, 0, -1, 1.5, 'x', undefined]) {
      hud.setToastCap(junk);
      hud.toast('a'); hud.toast('b'); hud.toast('c');
    }
    expect(shown()).toBe(MAX_TOASTS);
  });
});

describe('found outfits: the pouch toast', () => {
  it('the pouch says its own whole line', () => {
    expect(discoveryText({ type: 'pouch', label: 'You found a little pouch of 🐾!' })).toBe('You found a little pouch of 🐾!');
    expect(discoveryText({ type: 'pouch', label: 'Robin found it, and there was a little pouch of 🐾 for you too!', repeat: false }))
      .toBe('Robin found it, and there was a little pouch of 🐾 for you too!');
  });
});

describe('the Market Square: its pay toasts', () => {
  it('a treat and teamwork say their own line', () => {
    const ate = MARKET_LINES.eatFirst('a fish head');
    const kept = MARKET_LINES.teamDistracter('Robin');
    expect(discoveryText({ type: 'treat', label: ate, repeat: false })).toBe(ate);
    expect(discoveryText({ type: 'teamtreat', label: kept, repeat: false })).toBe(kept);
    // never the "You spotted" lead, and never "Again —"
    expect(discoveryText({ type: 'treat', label: ate, repeat: true })).toBe(ate);
  });
});

describe('TV mode: the strip, the goals and the hint say the pad\'s words', () => {
  let tv;
  beforeEach(async () => {
    tv = await import('../src/tvseam.js');
    tv.resetTv();
  });
  afterEach(() => tv.resetTv());
  const pad = async () => {
    const { padLine } = await import('../src/tv/padwords.js');
    const { glyphify, plainify } = await import('../src/tv/glyphs.js');
    tv.setTv({ on: true, padLine, text: (s) => plainify(s, 'ps'), html: (s) => glyphify(s, 'ps') });
  };

  it('with TV mode off the strip is KEY_STRIP exactly, and nothing else adds a pad span', () => {
    const hud = createHud();
    expect(byId.get('hud-controls')).toBeTruthy();
    void hud;
    const g = createGoals(() => 0.1).goals;
    for (const goal of g) expect(goalHowHtml(goal)).not.toContain('how-pad');
    expect(goalHowHtml({ ...GOAL_POOL.find((x) => x.id === 'yarn-play'), howSlots: { place: 'here' } })).toBe('<div class="goal-how">The yarn ball is here. Bat it 4 times.</div>');
  });

  it('the strip is the pad\'s, with pictures, while the pad is the input, and the keys again after', async () => {
    const hud = createHud();
    void hud;
    await pad();
    tv.setTv({ input: 'pad' });
    const strip = byId.get('hud-controls');
    expect(strip.innerHTML).toContain('<svg');
    expect(strip.innerHTML).toContain('pause');
    expect(strip.innerHTML).not.toContain('⟦');
    tv.setTv({ input: 'keys' });
    expect(strip.textContent).toBe(KEY_STRIP);
  });

  it('a goal\'s how line gets a third, pad form with pictures, next to the key and touch forms', async () => {
    await pad();
    const collect = GOAL_POOL.find((g) => g.id === 'collect');
    const h = goalHowHtml(collect);
    expect(h).toContain('<span class="how-keys">Find something shiny. Press E.</span>');
    expect(h).toContain('<span class="how-touch">Find something shiny. Tap the button.</span>');
    expect(h).toMatch(/<span class="how-pad">Find something shiny\. Press <svg [^]*<\/svg>\.<\/span>/);
    expect(h).not.toContain('⟦');
    // a line the same in every form, and with no pad form, stays one plain span
    expect(goalHowHtml(GOAL_POOL.find((g) => g.id === 'box-sit'))).toBe('<div class="goal-how">Walk into a cardboard box and stop.</div>');
  });

  it('a hint with tokens is drawn with pictures; one with none is text; a stray token never shows raw', async () => {
    const hud = createHud();
    const el = byId.get('hud-hint-text');
    const pic = byId.get('hud-hint-pic');
    void pic;
    await pad();
    hud.setHint('Press ⟦jump⟧ to jump up.', '🐾');
    expect(el.innerHTML).toContain('<svg');
    hud.setHint('Follow the pigeon!', '🐦');
    expect(el.textContent).toBe('Follow the pigeon!');
    tv.resetTv(); // TV mode switched off while a pad hint is up, then a late token arrives
    hud.setHint('Press ⟦jump⟧ now', '');
    expect(el.textContent).toBe('Press  now');
  });
});

// Device profiles M2 (phone cleanup): a phone shows one message at a time (VALUES.phone.toasts), a tablet
// and a laptop two. The extra lines wait their turn; none is lost.
describe('messages at once, by layout profile', () => {
  const shown = () => byId.get('hud-toasts').children.length;
  const on = async (coarse, w, h) => {
    const { startProfile } = await import('../src/profile.js');
    const cl = { toggle() {}, add() {} };
    const win = { innerWidth: w, innerHeight: h, location: { search: '' }, navigator: {}, matchMedia: () => ({ matches: coarse }), addEventListener() {}, removeEventListener() {} };
    startProfile(win, { documentElement: { classList: cl }, body: { classList: cl } }, () => 'auto');
  };
  afterEach(async () => (await import('../src/profile.js')).stopProfile());
  const three = () => { const hud = createHud(); hud.toast('one'); hud.toast('two'); hud.toast('three'); return hud; };
  it('phone: one shown, two waiting', async () => { await on(true, 390, 844); three(); expect(shown()).toBe(1); });
  it('phone, guided step cap null: still one', async () => { await on(true, 390, 844); const h = three(); h.setToastCap(null); expect(shown()).toBe(1); });
  it('tablet: two', async () => { await on(true, 1180, 820); three(); expect(shown()).toBe(2); });
  it('laptop: two', async () => { await on(false, 1440, 900); three(); expect(shown()).toBe(2); });
  it('phone: the lead "You" drops, a laptop keeps the full line', async () => {
    await on(true, 390, 844);
    const hud = createHud(); hud.toast('You spotted a daisy'); hud.toast('two'); hud.toast('three');
    const el = byId.get('hud-toasts').children[0];
    expect(el.textContent).toBe('Spotted a daisy');
  });
  it('laptop: the line stays whole', async () => { await on(false, 1440, 900); createHud().toast('You spotted a daisy'); expect(byId.get('hud-toasts').children[0].textContent).toBe('You spotted a daisy'); });
  it('the table says the same', async () => { const { VALUES } = await import('../src/profilevalues.js'); expect([VALUES.phone.toasts, VALUES.tablet.toasts, VALUES.laptop.toasts]).toEqual([1, 2, 2]); });
});

// The Long Dry, round 5: while a story part is played the walk's toasts (a view, a find, a goal) wait, and show after it. The story's own
// lines (opts.story) are not held, and every point is still counted (the points are the log's; a toast is only the telling).
describe('toasts held while a story part is played', () => {
  const box = () => byId.get('hud-toasts');
  const texts = () => box().children.map((c) => c.textContent);
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); });

  it('queues the walk’s toasts and lets the story’s own lines through; the held ones show, in order, once it is let go', () => {
    const hud = createHud();
    hud.setToastHold(true);
    hud.toast('Nice view', 8);
    hud.toast('Errand done: Find the river', 15);
    expect(texts()).toEqual([]);
    hud.toast('The dam is giving way!', 0, { story: true });
    expect(texts()).toEqual(['The dam is giving way!']);
    hud.setToastHold(false);
    expect(texts()).toEqual(['The dam is giving way!', 'Nice view  +8 🐾']);
    vi.advanceTimersByTime(2500);
    expect(texts().join('|')).toContain('Errand done: Find the river  +15 🐾');
  });

  it('a new story line takes the old story line’s place, and leaves the walk’s own toasts (play-replay 13b)', () => {
    const hud = createHud();
    hud.toast('Nice view', 8);
    hud.toast('Rusk waves you down the slope', 0, { story: true });
    hud.toast('Rusk hops once and points', 0, { story: true });
    vi.advanceTimersByTime(1000);
    expect(texts()).toEqual(['Nice view  +8 🐾', 'Rusk hops once and points']);
  });

  it('a story card up holds the visitor toast and the rest; they show once it is gone, points kept', () => {
    const hud = createHud();
    hud.setToastHold(true, true);
    hud.toast('Clementine the house cat has wandered in from town 🔔');
    hud.toast('Nice view', 8);
    expect(texts()).toEqual([]);
    hud.setToastHold(false, true);
    expect(texts()).toEqual(['Clementine the house cat has wandered in from town 🔔', 'Nice view  +8 🐾']);
  });

  it('keeps the held ones through a long part, up to the queue’s own limit', () => {
    const hud = createHud();
    hud.setToastHold(true);
    for (let i = 0; i < MAX_QUEUED_TOASTS + 3; i++) hud.toast(`t${i}`, 1);
    hud.setToastHold(false);
    expect(texts()).toHaveLength(MAX_TOASTS);
  });
});

describe('the speaker button (top-left, beside the paw pill)', () => {
  it('is there, with a picture and aria-pressed for the sound being on; its tap goes to main.js', () => {
    const hud = createHud();
    const el = byId.get('hud-sound');
    expect(el).toBeTruthy();
    hud.setSound(true);
    expect(el.innerHTML).toContain('<svg');
  });
  it('is marked up as a button with a label, an on and an off picture and no inline handler', () => {
    const src = readSource('src/ui/hudsound.js');
    expect(src).toMatch(/<button type="button" class="hud-sound" id="hud-sound" aria-pressed="true" aria-label="Sound on">/);
    expect(src).toMatch(/aria-label', on \? 'Sound on' : 'Sound off'/);
    expect(src).toMatch(/setAttribute\('aria-pressed', String\(on\)\)/);
    expect(src).not.toMatch(/onclick=/);
    const css = readSource('src/ui/hudtop.css');
    expect(css).toMatch(/\.hud-sound::after \{ content: ""; position: absolute; inset: -8px; \}/); // a 44 px touch target
  });
  it('flips the one stored setting the M key flips, and the picture follows', async () => {
    const { toggleMuted } = await import('../src/game/walkkeys.js');
    const store = { muted: false };
    const settings = { get: (k) => store[k], set: (k, v) => { store[k] = v; } };
    const hud = createHud();
    const el = byId.get('hud-sound');
    const toasts = [];
    const deps = { settings, applySettings: () => hud.setSound(!settings.get('muted')), homebase: { refresh() {} }, hud: { toast: (t) => toasts.push(t) }, overlay: { querySelector: () => null } };
    hud.onSoundTap(() => toggleMuted(deps));
    el.ls.click();
    expect(store.muted).toBe(true);
    expect(el.attrs).toEqual({ 'aria-pressed': 'false', 'aria-label': 'Sound off' });
    expect(el.innerHTML).toContain('M16 9l5 6'); // the slash
    el.ls.click();
    expect(store.muted).toBe(false);
    expect(el.attrs).toEqual({ 'aria-pressed': 'true', 'aria-label': 'Sound on' });
    expect(el.innerHTML).toContain('a5 5 0 0 1 0 7'); // the waves
    expect(toasts).toEqual(['Sound off 🔇', 'Sound on 🔊']);
  });
});
