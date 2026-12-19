// The play-fight dance (?flow=1; docs/research/2026-12-07-fluid-fights.md, direction A, first slice): the stand-in for
// the fight panel, run against the real fight controller and rules.
import { describe, test, expect, afterEach } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { createClanFight } from '../src/game/clanfight.js';
import {
  flowOn, flowTell, createFlowFightUi, createFightUiFor, renderFlowHtml, TELL_SHOWN, FLOW, hasCombo,
} from '../src/ui/flowfightui.js';
import { flowPress, answerChallenge } from '../src/ui/fightanswer.js';
import { bendTell } from '../src/ui/flowtell.js';
import { createTeam, beats, moveOf } from '../src/ui/flowteam.js';
import { createFightMate } from '../src/coop/fightmate.js';
import { renderMateHtml } from '../src/ui/flowfightui.js';
import { coop } from '../src/coopseam.js';
import { createSplit } from '../src/coop/splitview.js';
import { flowActionTime, actionTime, FLOW_ACTION, FLOW_BEAT, makeFrame } from '../src/fightactions.js';
import { COUNTER, CLUES, TIMING, LONGER_LOOK, createFight } from '../src/fight.js';
import { RANK_KEYS } from '../src/wordids.js';
import { phrase, PHRASE_IDS } from '../src/clanphrases.js';
import { tvState } from '../src/tvseam.js';
import { readSource } from './helpers/readsrc.js';
import { FIGHT_TEACH } from '../src/ui/fightui.js';
import { FLOW_LINES } from '../src/ui/flowfightwords.js';
import { withOffWords } from './helpers/offwords.js';

// A recording fake DOM, enough for the two fight UIs.
class FakeEl {
  constructor() {
    this.children = []; this.cls = new Set(); this.listeners = {}; this.attrs = {}; this.style = {}; this.innerHTML = ''; this.textContent = ''; this.offsetHeight = 0; this.found = {};
    this.classList = { add: (c) => this.cls.add(c), remove: (c) => this.cls.delete(c), toggle: (c, on) => (on ? this.cls.add(c) : this.cls.delete(c)), contains: (c) => this.cls.has(c) };
  }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
  addEventListener(t, fn) { this.listeners[t] = fn; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  querySelector(sel) { return this.found[sel] ?? null; }
}

const prevDoc = globalThis.document;
afterEach(() => { globalThis.document = prevDoc; });

function dom() {
  const body = new FakeEl();
  globalThis.document = { createElement: () => new FakeEl(), body };
  const root = new FakeEl();
  for (const a of ['pounce', 'meow', 'camera']) {
    const b = new FakeEl();
    b.setAttribute('aria-label', a);
    root.found[`.tui-btn[data-action="${a}"]`] = b;
  }
  const kids = (cls) => root.children.filter((c) => c.cls.has(cls));
  return { root, body, kids, button: (a) => root.found[`.tui-btn[data-action="${a}"]`] };
}

// A whole home fight over a fake intruder, with the flow UI (or any other).
function rig({ reducedMotion = false, ownedMoves = [], flow = true, special = undefined, board = false, camera = null, rank = undefined, stars = undefined } = {}) {
  const d = dom();
  const stick = { x: 0, z: 0 };
  const player = { halt() {}, inWater: false, stickInput: (out) => { out.x = stick.x; out.z = stick.z; return out; } };
  let fight = null;
  const ui = (flow ? createFlowFightUi : createFightUiFor)(d.root, { buttons: true, onMove: (m) => fight.answer(m), onFight: () => fight.startFight(), player, board, camera });
  const staged = [];
  const log = { events: [], toasts: [], won: [], lost: [] };
  const intruders = {
    state: 'walking',
    current() { return { visit: 'v1', clan: 'moor', member: { id: 'm1', name: 'Ash' }, pos: { x: 0, z: 0 }, state: this.state }; },
    hold() { this.state = 'held'; }, release() { this.state = 'walking'; }, flee() { this.state = 'fled'; },
    stage(v, st) { staged.push({ ...st }); }, measure: () => null,
  };
  const sent = [];
  fight = createClanFight({
    intruders, ui, audio: { hiss() {}, pounceWhoosh() {}, landThump() {} }, fx: { burst() {}, slash() {} },
    hud: { toast: (m) => log.toasts.push(m) }, log: { awardOnce: (...a) => log.events.push(a) },
    areaId: 'woods', walkStamp: 'w', playerId: 'p', playerSpecial: special, playerStars: stars, playerRank: () => rank, reducedMotion, player,
    onWon: (r) => log.won.push(r), onLost: (r) => log.lost.push(r),
    hostileTo: () => true, actions: true, ownedMoves: () => ownedMoves, sendEvent: (e) => sent.push(e),
  });
  const s = { cat: { position: { x: 1.6, y: 0, z: 0 }, rotation: { y: 0 } }, reducedMotion };
  let time = 0;
  const step = (dt = 0.05, moveCamera) => { time += dt; fight.update(dt, s); moveCamera?.(); fight.afterCamera?.(); }; // walkframe's order
  const until = (pred, max = 20) => { for (let t = 0; t < max && !pred(); t += 0.05) step(); expect(pred()).toBeTruthy(); };
  const start = () => { step(); fight.startFight(); };
  const toClue = () => until(() => s.fight?.phase === 'clue');
  const wait = (sec) => { for (let t = 0; t < sec - 1e-9; t += 0.05) step(); };
  // answer this round rightly (or wrongly) with `how`, once the tell has shown
  const round = (how, right = true) => {
    toClue();
    wait(TELL_SHOWN + 0.1);
    const correct = COUNTER[s.fight.move];
    how(right ? correct : ['pounce', 'swipe', 'dodge'].find((b) => b !== correct));
    return correct;
  };
  const keyOf = { pounce: ' ', swipe: 'e', dodge: 'q' };
  return { ...d, ui, get fight() { return fight; }, s, step, until, start, toClue, wait, round, keyOf, stick, staged, log, sent, intruders, clock: () => time };
}

describe('the switch', () => {
  test('on by default; Settings "Buttons" or ?flow=0 gives the panel, ?flow=1 the dance', () => {
    expect(flowOn('')).toBe(true);
    expect(flowOn('?flow=10')).toBe(true);
    expect(flowOn('?flow=0')).toBe(false);
    expect(flowOn('?tv=1&flow=0&x=2')).toBe(false);
    expect(flowOn('', true)).toBe(false);
    expect(flowOn('?flow=0', true)).toBe(false);
    expect(flowOn('?flow=1', true)).toBe(true);
  });

  test('the walk gets the dance; with "Buttons" the panel, which carries none of the flow timings', () => {
    const d = dom();
    expect(createFightUiFor(d.root, {}).flow).toBe(FLOW);
    const ui = createFightUiFor(d.root, { buttons: true });
    expect(ui.flow).toBeUndefined();
    expect(ui.frame).toBeUndefined();
  });
});

describe('shorter results', () => {
  test('about a second, specials too; reduced motion keeps its still pose', () => {
    for (const r of [{ won: true, answer: 'dodge', move: 'pounce' }, { won: false, answer: null, move: 'charge' }, { won: true, answer: 'rollingTumble', special: true, move: 'swipe' }]) {
      expect(flowActionTime(r, false)).toBe(FLOW_ACTION);
      expect(flowActionTime(r, true)).toBe(actionTime(r, true));
    }
    expect(FLOW_ACTION).toBeLessThanOrEqual(1.25);
    expect(FLOW_BEAT).toBeLessThan(TIMING.beat);
  });
});

describe('the tell in the body', () => {
  test('each move has its own shape; reduced motion holds still', () => {
    const shape = (move, rm) => flowTell({ ...makeFrame(), along: 0 }, move, 0.8, rm, 0.6);
    expect(shape('pounce', false).along).toBeGreaterThan(0);
    expect(shape('pounce', false).roll).not.toBe(0);
    expect(shape('swipe', false).pitch).toBeGreaterThan(0.25);
    for (const move of ['pounce', 'swipe', 'charge']) {
      const f = shape(move, true);
      expect([f.pitch, f.roll, f.side, f.lift]).toEqual([0, 0, 0, 0]);
      expect(f.along).toBe(move === 'charge' ? -0.6 : 0);
    }
  });

  test('the controller stages it on the intruder and floats the clue icon, with no sheet', () => {
    const r = rig();
    r.start();
    r.toClue();
    r.wait(0.6);
    const clue = CLUES[r.s.fight.move];
    expect(r.staged.at(-1).pose).toBe(clue.pose);
    const tell = r.kids('flow-tell')[0];
    expect(tell.innerHTML).toContain(clue.icon);
    expect(tell.attrs['aria-label']).toContain(clue.text);
    expect(tell.cls.has('on')).toBe(true);
    expect(r.kids('hud-fight')).toEqual([]);
    expect(r.body.cls.has('fighting')).toBe(false);
    expect(r.body.cls.has('flow-fighting')).toBe(true);
    expect(r.fight.uiShowing).toBe('fight');
  });
});

describe('answering with the walk controls', () => {
  test('keys Space / E / Q win a whole fight, quickly, and the screen is put back', () => {
    const r = rig();
    r.start();
    expect(r.button('meow').attrs['data-flow']).toContain('Swipe');
    for (let i = 0; i < 2; i++) r.round((m) => r.fight.key(r.keyOf[m]));
    r.until(() => r.fight.uiShowing === null);
    expect(r.intruders.state).toBe('fled');
    expect(r.clock()).toBeLessThan(9);
    expect(r.sent.map((e) => e.type)).toEqual(['intruder-fight', 'intruder-done']);
    expect(r.body.cls.has('flow-fighting')).toBe(false);
    expect(r.kids('hud-flow')).toEqual([]);
    expect(r.button('meow').attrs).toEqual({ 'aria-label': 'meow' });
  });

  test('touch: paw, meow and photo buttons are Pounce, Swipe and Dodge', () => {
    const r = rig();
    r.start();
    const NAME = { pounce: 'pounce', swipe: 'meow', dodge: 'camera' };
    for (let i = 0; i < 2; i++) r.round((m) => expect(flowPress(r.fight, 'touch', NAME[m])).toBe(true));
    r.until(() => r.fight.uiShowing === null);
    expect(r.intruders.state).toBe('fled');
  });

  test('pad: A pounce, X swipe, B dodge; pause is never taken', () => {
    const r = rig();
    r.start();
    expect(flowPress(r.fight, 'pad', 'pause')).toBe(false);
    expect(flowPress(r.fight, 'pad', 'tapWorld')).toBe(false);
    const NAME = { pounce: 'pounce', swipe: 'interact', dodge: 'meow' };
    for (let i = 0; i < 2; i++) r.round((m) => expect(flowPress(r.fight, 'pad', NAME[m])).toBe(true));
    r.until(() => r.fight.uiShowing === null);
    expect(r.intruders.state).toBe('fled');
  });

  test('with the flag off a fight takes no walk press, and the pill is unchanged', () => {
    const r = rig({ flow: false });
    r.step();
    expect(flowPress(r.fight, 'touch', 'meow')).toBe(false);
    expect(answerChallenge(r.fight, 'interact')).toBe(true); // Fight!
    expect(r.fight.uiShowing).toBe('fight');
    expect(flowPress(r.fight, 'touch', 'meow')).toBe(false);
    expect(r.kids('hud-fight')).toHaveLength(1);
    expect(r.kids('hud-flow')).toEqual([]);
  });

  test('a sideways push is a Dodge; forward, a held stick and an early push are not', () => {
    const r = rig();
    r.start();
    r.toClue();
    // held from before the tell: never counts
    r.stick.x = 1;
    r.wait(TELL_SHOWN + 0.3);
    expect(r.s.fight.phase).toBe('clue');
    r.stick.x = 0; r.step();
    r.stick.z = -1; r.step();                  // straight ahead is not a sidestep
    expect(r.s.fight.phase).toBe('clue');
    r.stick.z = 0; r.step();
    r.stick.x = -1; r.step();
    expect(r.s.fight.phase).toBe('tumble');
    const f = r.s.fight;
    expect(f.wins + f.losses).toBe(1);
    expect(f.wins === 1).toBe(f.move === 'pounce');
  });

  test('an answer before the tell has fully shown does nothing; later, speed never matters', () => {
    const r = rig();
    r.start();
    r.toClue();
    r.wait(0.3);
    r.fight.key(r.keyOf[COUNTER[r.s.fight.move]]);
    expect(r.s.fight.phase).toBe('clue');
    r.wait(TIMING.answer - 0.6);               // nearly the whole window
    r.fight.key(r.keyOf[COUNTER[r.s.fight.move]]);
    expect(r.s.fight.wins).toBe(1);
  });

  test('a lost fight is as gentle as ever', () => {
    const r = rig();
    r.start();
    for (let i = 0; i < 2; i++) r.round((m) => r.fight.key(r.keyOf[m]), false);
    r.until(() => r.fight.uiShowing === null);
    expect(r.intruders.state).toBe('walking');
    expect(r.log.events).toEqual([]);
    expect(r.log.toasts).toEqual([phrase('fight.homeLostScar', 'Ash')]);
  });

  test('specials: a key, a chip, and the pad\'s pick and use', () => {
    const r = rig({ ownedMoves: ['rollingTumble'] });
    r.start();
    r.toClue();
    r.wait(TELL_SHOWN + 0.1);
    expect(r.kids('hud-flow')[0].innerHTML).toContain('data-move="rollingTumble"');
    flowPress(r.fight, 'pad', 'zoomIn');       // nothing picked yet
    expect(r.s.fight.phase).toBe('clue');
    flowPress(r.fight, 'pad', 'camera');
    expect(r.kids('hud-flow')[0].innerHTML).toContain('flow-special picked');
    flowPress(r.fight, 'pad', 'zoomIn');
    expect(r.s.fight.wins).toBe(2);
    for (const how of ['key', 'chip']) {
      const q = rig({ ownedMoves: ['rollingTumble'] });
      q.start();
      q.toClue();
      q.wait(TELL_SHOWN + 0.1);
      if (how === 'key') q.fight.key('4');
      else q.kids('hud-flow')[0].listeners.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'data-move' ? 'rollingTumble' : null) }) } });
      expect(q.s.fight.wins, how).toBe(2);
    }
  });

  test('"Show buttons" brings the panel back for the rest of the walk (the easy way)', () => {
    const r = rig();
    r.start();
    r.toClue();
    r.fight.key('h');
    expect(r.ui.easy).toBe(true);
    expect(r.kids('hud-fight')).toHaveLength(1);
    expect(r.kids('hud-flow')).toEqual([]);
    expect(r.kids('flow-tell')).toEqual([]);
    expect(r.body.cls.has('flow-fighting')).toBe(false);
    expect(flowPress(r.fight, 'pad', 'meow')).toBe(false);
    // the panel's own rules: no sidestep, 1 2 3 answer
    r.stick.x = 0; r.step(); r.stick.x = 1; r.wait(0.4);
    expect(r.s.fight.phase).toBe('clue');
    r.fight.key(String(['pounce', 'swipe', 'dodge'].indexOf(COUNTER[r.s.fight.move]) + 1));
    expect(r.s.fight.wins).toBe(1);
    r.fight.abort();
    r.intruders.state = 'walking';
    expect(r.kids('hud-fight')).toEqual([]);
    r.step();
    r.fight.startFight();
    expect(r.kids('hud-fight')).toHaveLength(1);
  });

  test('reduced motion: a still icon and the short still pose', () => {
    const r = rig({ reducedMotion: true });
    r.start();
    r.toClue();
    r.wait(0.6);
    expect(r.kids('flow-tell')[0].cls.has('still')).toBe(true);
    expect(r.staged.at(-1).roll).toBe(0);
    expect(r.staged.at(-1).pitch).toBe(0);
  });
});

const WRONG = (/** the right button */ right) => ['pounce', 'swipe', 'dodge'].find((b) => b !== right);

describe('the tag-team: two kids, one foe', () => {
  afterEach(() => { coop.mate = false; });

  test('one wrong guess never takes the other\'s chance; both wrong loses the round', () => {
    const t = createTeam();
    expect(t.judge('one', 'pounce', 'pounce')).toBe('hold'); // a crouch is beaten by Dodge
    expect(t.judge('one', 'dodge', 'pounce')).toBe('ignore');
    expect(t.judge('mate', 'dodge', 'pounce')).toBe('play');
    t.reset();
    expect(t.judge('mate', 'swipe', 'pounce')).toBe('hold');
    expect(t.judge('one', 'pounce', 'pounce')).toBe('play');
    expect(beats('rollingTumble', 'swipe')).toBe(true);
    expect(moveOf(CLUES.charge)).toBe('charge');
    expect(moveOf(null)).toBe(null);
  });

  test('couch: cat two\'s right answer wins after cat one\'s wrong one', () => {
    coop.mate = true;
    const r = rig();
    r.start();
    for (let i = 0; i < 2; i++) {
      r.round((m) => {
        r.fight.key(r.keyOf[WRONG(m)]);
        expect(r.s.fight.phase).toBe('clue');
        expect(r.kids('hud-flow')[0].innerHTML).toContain(phrase('flow.tried'));
        expect(flowPress(r.fight, 'touch', 'pause')).toBe(false);
        r.fight.key(`mate:${m}`);
      });
      expect(r.s.fight.wins).toBe(i + 1);
      expect(r.s.fight.losses).toBe(0);
    }
  });

  test('couch: both wrong is one lost round, as gentle as ever', () => {
    coop.mate = true;
    const r = rig();
    r.start();
    r.round((m) => { r.fight.key(`mate:${WRONG(m)}`); r.fight.key(r.keyOf[WRONG(m)]); });
    expect([r.s.fight.wins, r.s.fight.losses]).toEqual([0, 1]);
  });

  test('speed never scores: the partner may answer at the end of the window', () => {
    coop.mate = true;
    const r = rig();
    r.start();
    r.round((m) => { r.fight.key(r.keyOf[WRONG(m)]); r.wait(TIMING.answer - 1); r.fight.key(`mate:${m}`); });
    expect(r.s.fight.wins).toBe(1);
  });

  test('a Board offers "Two players", then a far row of buttons that answers', () => {
    const r = rig({ board: true });
    r.start();
    r.toClue();
    expect(r.kids('hud-flow')[0].innerHTML).toContain('data-flow-team');
    expect(r.kids('flow-mates')).toEqual([]);
    r.kids('hud-flow')[0].listeners.click({ target: { closest: (sel) => (sel === '[data-flow-team]' ? {} : null) } });
    expect(r.kids('flow-mates')[0].innerHTML).toBe(renderMateHtml(false));
    r.round((m) => {
      r.fight.key(r.keyOf[WRONG(m)]);
      r.kids('flow-mates')[0].listeners.touchstart({ target: { closest: () => ({ getAttribute: () => m }) }, preventDefault() {} });
    });
    expect(r.s.fight.wins).toBe(1);
    r.fight.abort();
    expect(r.kids('flow-mates')).toEqual([]);
  });

  test('no "Two players" off a Board, and one kid\'s wrong answer still counts', () => {
    const r = rig();
    r.start();
    r.round((m) => r.fight.key(r.keyOf[WRONG(m)]));
    expect(r.kids('hud-flow')[0].innerHTML).not.toContain('data-flow-team');
    expect(r.s.fight.losses).toBe(1);
  });

  test('the other pad: its buttons and a sideways stick, never a held one', () => {
    const d = dom();
    d.body.classList.add('flow-fighting');
    const keys = [];
    const fight = { key: (k) => keys.push(k) };
    const pad = (pressed = [], x = 0) => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })), axes: [x, 0] });
    const mate = createFightMate();
    let two = pad([0]);
    const step = (fighter = 0, one = pad()) => mate.step(fight, fighter, (i) => (i ? two : one));
    step();                       // held as the fight began
    two = pad(); step();
    two = pad([0]); step();
    two = pad([2]); step();
    two = pad([1]); step();
    two = pad([], 1); step();
    expect(keys).toEqual(['mate:pounce', 'mate:swipe', 'mate:dodge', 'mate:sidestep']);
    // cat two fighting: cat one's pad is the partner, and cat two's stick still sidesteps
    keys.length = 0; mate.step(null, 0, () => undefined);
    two = pad(); step(1);
    two = pad([0], -1); step(1, pad([2]));
    two = pad(); step(1, pad([]));
    step(1, pad([2]));
    expect(keys).toEqual(['mate:swipe', 'pad:sidestep', 'mate:swipe']); // the fighter's own buttons are the walk's to read
  });
});

describe('bolder tells', () => {
  const part = () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } });
  const cat = () => ({ userData: { parts: { body: part(), head: part(), tail: part(), tailPivots: [part(), part()], legs: [part(), part(), part(), part()] } } });

  test('a long stretch and a lashing tail; reduced motion holds still', () => {
    for (const move of ['pounce', 'swipe', 'charge']) {
      const c = cat();
      bendTell(c, move, 0.8, false);
      const p = c.userData.parts;
      expect(p.body.scale.z).toBeGreaterThan(1.05);
      expect(p.head.position.z).toBeLessThan(0);
      expect(p.legs[3].position.z).toBeGreaterThan(0);
      expect(p.tail.rotation.y).not.toBe(0);
      const a = cat(), b = cat();
      bendTell(a, move, 0.1, true);
      bendTell(b, move, 2.3, true);
      expect(a).toEqual(b);
      expect(a.userData.parts.body.scale.z).toBeGreaterThan(1.05);
    }
  });

  test('reduced motion: a sparkle ring round the other cat', () => {
    const camera = { matrixWorldInverse: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, projectionMatrix: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } };
    for (const reducedMotion of [true, false]) {
      const r = rig({ reducedMotion, camera });
      r.start();
      r.toClue();
      r.wait(0.6);
      expect(r.kids('flow-ring')).toHaveLength(reducedMotion ? 1 : 0);
    }
  });

  test('the icon and ring are placed with the camera as the fight camera leaves it', () => {
    const camera = new PerspectiveCamera(45, 1.6, 0.05, 100);
    const view = (x, y, z) => { camera.position.set(x, y, z); camera.lookAt(0, 0.4, 0); };
    const r = rig({ reducedMotion: true, camera });
    r.start();
    r.toClue();
    // As in the walk: the follow camera (drawn from last frame) before the fight's update, the fight camera after it.
    for (let i = 0; i < 12; i++) { view(4, 1.5, 0); camera.updateMatrixWorld(); r.step(0.05, () => view(0.5, 1.2, 3.5)); }
    camera.updateMatrixWorld();
    for (const [cls, up] of [['flow-tell', 1.12], ['flow-ring', 0.3]]) {
      const p = new Vector3(0, up, 0).project(camera);
      const [el] = r.kids(cls);
      // the badge is clamped clear of the edges: `clamp(100px, 61.23%, 100% - 100px)`; the ring is a plain percentage
      const pct = (/** @type {string} */ v) => parseFloat(v.startsWith('clamp(') ? (v.match(/, ([\d.]+)%/) ?? [])[1] : v);
      const digits = cls === 'flow-tell' ? 1 : 4;
      expect(pct(el.style.left)).toBeCloseTo(50 + p.x * 50, digits);
      expect(pct(el.style.top)).toBeCloseTo(50 - p.y * 50, digits);
    }
  });

  describe('couch play with the screen split', () => {
    const FOE = { 'flow-tell': 1.12, 'flow-ring': 0.3 }; // m above the ground at the foe's spot (0, 0)
    // The badge is `clamp(…, 61.23%, …)` on the whole screen (its edges clear); a half and the ring are plain percentages.
    const pct = (/** @type {string} */ v) => parseFloat(v.startsWith('clamp(') ? (v.match(/, ([\d.]+)%/) ?? [])[1] : v);
    afterEach(() => { delete coop.fightHalf; delete coop.second; delete coop.splitInfo; delete coop.splitRes; });

    // The real split draw (src/coop/splitview.js) over a renderer that notes what each half shows.
    function splitRig({ half, w = 1280, h = 800 } = {}) {
      const camera = new PerspectiveCamera(70, w / h, 0.05, 100);
      const cam2 = new PerspectiveCamera();
      camera.position.set(0.9, 1.3, 3.2); camera.lookAt(0.2, 0.5, 0); // cat one's view
      cam2.position.set(-1.2, 1.5, 2.9); cam2.lookAt(0, 0.6, 0);      // cat two's, from somewhere else
      const shown = []; // each half: where on the whole screen (%) it draws the two spots
      let vp = null;
      const renderer = {
        info: { autoReset: true, render: {}, reset() {} }, getSize: (v) => v.set(w, h), getPixelRatio: () => 1,
        setScissorTest() {}, setScissor() {}, setViewport: (x, y, vw) => { vp = { x, vw }; },
        render: (_scene, cam) => {
          shown.push(Object.fromEntries(Object.entries(FOE).map(([cls, up]) => {
            const p = new Vector3(0, up, 0).project(cam);
            return [cls, [(vp.x + (p.x + 1) / 2 * vp.vw) / w * 100, (1 - p.y) * 50]];
          })));
        },
      };
      coop.second = () => cam2;
      coop.fightHalf = () => half;
      coop.splitInfo = { gap: 40, maxSep: 40, top: true, sameLevel: true };
      const split = createSplit({ renderer, camera, doc: null });
      const r = rig({ reducedMotion: true, camera });
      split.draw({ scene: {}, reducedMotion: true, cat: r.s.cat });
      r.start();
      r.toClue();
      r.wait(0.6);
      const at = (cls) => { const [el] = r.kids(cls); return [pct(el.style.left), pct(el.style.top)]; };
      return { r, at, shown, camera, cam2 };
    }

    for (const [half, who] of [[0, 'one'], [1, 'two']]) {
      for (const [w, h] of [[1280, 800], [844, 390]]) {
        test(`cat ${who}'s fight at ${w}x${h}: the icon and ring are in its half, over the spot as that half draws it`, () => {
          const { at, shown } = splitRig({ half, w, h });
          for (const cls of Object.keys(FOE)) {
            const [left, top] = at(cls);
            expect(left).toBeGreaterThan(half * 50);
            expect(left).toBeLessThan(half * 50 + 50);
            // the badge's top is rounded to 2 decimals in its clamp (one decimal here, as the whole-screen test above)
            const digits = cls === 'flow-tell' ? 1 : 4;
            expect(left).toBeCloseTo(shown[half][cls][0], 4);
            expect(top).toBeCloseTo(shown[half][cls][1], digits);
          }
        });
      }

      test(`cat ${who}'s fight: a spot outside the half leaves the icon and ring inside it`, () => {
        for (const x of [-30, 30]) {
          const { r, at, camera, cam2 } = splitRig({ half });
          camera.lookAt(x, 0.5, 0); cam2.lookAt(x, 0.5, 0);
          r.step();
          for (const [cls, edge] of [['flow-tell', 6], ['flow-ring', 8]]) {
            const [left] = at(cls);
            expect(left).toBeGreaterThanOrEqual(half * 50 + edge - 1e-9);
            expect(left).toBeLessThanOrEqual(half * 50 + 50 - edge + 1e-9);
          }
        }
      });
    }

    test('a shared picture, or one player, is placed on the whole screen as before', () => {
      for (const unsplit of [() => { coop.fightHalf = () => -1; }, () => { delete coop.fightHalf; }]) {
        const { r, at, camera } = splitRig({ half: 1 });
        unsplit();
        r.step();
        for (const [cls, up] of Object.entries(FOE)) {
          const p = new Vector3(0, up, 0).project(camera);
          const digits = cls === 'flow-tell' ? 1 : 4; // the badge is clamped, rounded to 2 decimals
          expect(at(cls)[0]).toBeCloseTo(50 + p.x * 50, digits);
          expect(at(cls)[1]).toBeCloseTo(50 - p.y * 50, digits);
        }
      }
    });
  });

  test('"Show buttons": the right button pulses once the tell has shown', () => {
    const r = rig();
    r.start();
    r.toClue();
    r.fight.key('h');
    const found = {};
    r.root.querySelector = (sel) => (found[sel] ??= new FakeEl());
    r.wait(TELL_SHOWN + 0.2);
    const right = COUNTER[r.s.fight.move];
    expect(found[`.hud-fight .fight-move[data-move="${right}"]`].cls.has('flow-pulse')).toBe(true);
    expect(Object.keys(found).filter((k) => k.includes('flow-pulse') || k.includes('fight-move'))).toHaveLength(1);
  });
});

describe('switched on: the review\'s fixes', () => {
  afterEach(() => { coop.two = false; coop.mate = false; });

  test('cat two only waiting (carried, or its pad lost) is no partner: one wrong guess loses the round', () => {
    coop.two = true;
    const r = rig();
    r.start();
    r.round((m) => r.fight.key(r.keyOf[WRONG(m)]));
    expect(r.s.fight.losses).toBe(1);
    expect(r.kids('hud-flow')[0].innerHTML).not.toContain(phrase('flow.team'));
  });

  test('a Board says to tap, never to push sideways', () => {
    const r = rig({ board: true });
    r.start();
    r.toClue();
    r.step();
    const badge = r.kids('flow-tell')[0].innerHTML;
    expect(badge).toContain('Tap');
    expect(badge).not.toMatch(/sideways/i);
  });

  test('the game\'s own Reduced motion stills the pulse', () => {
    const r = rig({ reducedMotion: true });
    r.start();
    r.toClue();
    r.fight.key('h');
    const found = {};
    r.root.querySelector = (sel) => (found[sel] ??= new FakeEl());
    r.wait(TELL_SHOWN + 0.2);
    expect(found[`.hud-fight .fight-move[data-move="${COUNTER[r.s.fight.move]}"]`].cls.has('still')).toBe(true);
  });
});

describe('words and HTML', () => {
  test('the lines join the phrase table when the chunk arrives, the same in both word sets', () => {
    for (const [id, text] of Object.entries(FLOW_LINES)) {
      expect(PHRASE_IDS).not.toContain(id);
      expect(phrase(id)).toBe(text);
      expect(withOffWords(() => phrase(id))).toBe(text);
    }
    expect(FLOW.beatTime).toBe(FLOW_BEAT);
  });

  test('a special\'s name and a result line are escaped', () => {
    const html = renderFlowHtml({ phase: 'clue', round: 1, wins: 0, losses: 0, line: '<img x>', specials: [{ id: 'pin', name: '<b>' }] }, null, '"<hint>');
    expect(html).not.toMatch(/<img|<b>|<hint>/);
    expect(html).toContain('&lt;b&gt;');
  });
});

describe('ranks and Senses in the dance', () => {
  const RANKED = RANK_KEYS.warrior;
  const answerRight = (r) => (m) => r.fight.key(r.keyOf[m]);

  test('a kit, or no rank, has one reply; apprentice and every later role has the combo', () => {
    for (const none of [undefined, null, '', RANK_KEYS.kit]) expect(hasCombo(none)).toBe(false);
    for (const key of Object.values(RANK_KEYS).filter((k) => k !== RANK_KEYS.kit)) expect(hasCombo(key)).toBe(true);
    for (const rank of [undefined, RANK_KEYS.kit]) {
      const r = rig({ rank });
      r.start();
      r.round(answerRight(r));
      r.toClue();
      expect(r.s.fight.round).toBe(2);
      expect(r.s.fight.combo).toBe(false);
    }
  });

  test('the first round won shows a second tell; right, it is the second win', () => {
    for (const rank of [RANK_KEYS.apprentice, RANKED]) {
      const r = rig({ rank, ownedMoves: ['rollingTumble'] });
      r.start();
      r.round(answerRight(r));
      r.toClue();
      expect([r.s.fight.round, r.s.fight.combo, r.s.fight.wins]).toEqual([1, true, 1]);
      r.wait(0.1);
      expect(r.kids('hud-flow')[0].innerHTML).toContain(phrase('flow.combo'));
      expect(r.kids('flow-tell')[0].cls.has('combo')).toBe(true);
      expect(r.kids('hud-flow')[0].innerHTML).toMatch(/data-move="rollingTumble" disabled/);
      // the tell must fully show again, and a special is not the second reply
      r.fight.key(r.keyOf[COUNTER[r.s.fight.move]]);
      expect(r.s.fight.phase).toBe('clue');
      r.wait(TELL_SHOWN);
      r.fight.key('4');
      expect([r.s.fight.phase, r.s.fight.used.length]).toEqual(['clue', 0]);
      r.fight.key(r.keyOf[COUNTER[r.s.fight.move]]);
      expect([r.s.fight.wins, r.s.fight.losses]).toEqual([2, 0]);
      r.until(() => r.fight.uiShowing === null);
      expect(r.intruders.state).toBe('fled');
      expect(r.log.won).toHaveLength(1);
      expect(r.log.won[0].site).toBeTruthy();
    }
  });

  test('a missed second reply costs nothing, by a wrong answer or by none', () => {
    for (const how of ['wrong', 'none']) {
      const r = rig({ rank: RANKED });
      r.start();
      r.round(answerRight(r));
      r.toClue();
      r.wait(TELL_SHOWN + 0.1);
      if (how === 'wrong') r.fight.key(r.keyOf[WRONG(COUNTER[r.s.fight.move])]);
      else r.until(() => r.s.fight.phase !== 'clue');
      expect([r.s.fight.phase, r.s.fight.wins, r.s.fight.losses], how).toEqual(['beat', 1, 0]);
      r.toClue();
      expect([r.s.fight.round, r.s.fight.combo]).toEqual([2, false]);
      expect(r.kids('hud-flow')[0].innerHTML).toContain(phrase('flow.comboAway'));
      r.round(answerRight(r));
      r.until(() => r.fight.uiShowing === null);
      expect(r.log.lost).toEqual([]);
      expect(r.intruders.state).toBe('fled');
    }
  });

  test('the rules: off unless asked; a lost or special-won round starts no combo', () => {
    const play = (opts, pick) => {
      const f = createFight({ rng: () => 0, specials: [{ id: 'x', answers: 'any' }], ...opts });
      f.step(TIMING.squareOff);
      f.step(0.5);
      f.answer(pick);
      return f;
    };
    expect(play({}, 'dodge').comboNext).toBe(false);
    expect(play({ combo: true }, 'dodge').comboNext).toBe(true);
    expect(play({ combo: true }, 'swipe').comboNext).toBe(false);
    expect(play({ combo: true }, 'x').comboNext).toBe(false);
    // a second look is never spent on the combo
    const f = play({ combo: true, edge: 'secondLook' }, 'dodge');
    f.step(TIMING.tumble);
    const events = f.step(TIMING.answer);
    expect(events.map((e) => e.type)).toEqual(['comboMiss']);
  });

  test('Senses stars lengthen the tell, the combo\'s too', () => {
    const r = rig({ rank: RANKED, stars: { speed: 1, senses: 5, courage: 1 } });
    r.start();
    for (let i = 0; i < 2; i++) {
      r.toClue();
      r.wait(TIMING.answer + LONGER_LOOK - 0.3);
      expect(r.s.fight.phase, `tell ${i}`).toBe('clue');
      r.fight.key(r.keyOf[COUNTER[r.s.fight.move]]);
    }
    expect(r.s.fight.wins).toBe(2);
  });

  test('the reply carries into the next square-off; not with reduced motion', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.start();
      r.round(answerRight(r));
      r.until(() => r.s.fight.phase === 'beat');
      r.step(0.01);
      const during = r.staged.at(-1);
      expect(during.pose === 'arch').toBe(false);
      if (reducedMotion) expect(during.pose).toBe('cross');
      r.toClue();
      expect(r.s.fight.round).toBe(2);
    }
    const act = () => ({ ev: {}, len: 1 });
    const fight = { wins: 1, losses: 0, comboNext: false };
    const on = act();
    FLOW.carry(on, fight, false);
    expect(on).toMatchObject({ carry: true, len: 1 + FLOW_BEAT });
    for (const [f, rm] of [[fight, true], [{ ...fight, comboNext: true }, false], [{ ...fight, wins: 2 }, false], [{ ...fight, losses: 2 }, false]]) {
      const off = act();
      FLOW.carry(off, f, rm);
      expect(off).toEqual(act());
    }
  });
});

// The owner, 2026-12-10: the fight's tips were printed over the walking key bar, and a lone arrow over the other cat
// said nothing about what to press.
describe('one set of keys, and the badge says what to press', () => {
  // What the badge shows for each tell, on each input: the answer fight.js counts.
  const SAYS = {
    keys: { pounce: 'Q · dodge!', swipe: 'Space · pounce!', charge: 'E · swipe!' },
    touch: { pounce: 'Tap 💨 dodge!', swipe: 'Tap ⬆️ pounce!', charge: 'Tap 💥 swipe!' },
    pad: { pounce: 'B / ○ · dodge!', swipe: 'A / ✕ · pounce!', charge: 'X / □ · swipe!' },
  };

  for (const input of /** @type {const} */ (['keys', 'touch', 'pad'])) {
    test(`${input}: every tell's badge names the answer`, () => {
      const was = tvState.input;
      const seen = new Set();
      try {
        const r = rig(); // one walk: each new fight draws a new sequence
        if (input === 'touch') r.body.cls.add('touch-mode');
        if (input === 'pad') tvState.input = 'pad';
        for (let fight = 0; fight < 12 && seen.size < 3; fight++) {
          r.intruders.state = 'walking';
          r.start();
          // a lost fight draws two tells; the badge is read on each
          for (let i = 0; i < 2; i++) {
            r.toClue();
            r.step();
            const { move } = r.s.fight;
            const badge = r.kids('flow-tell')[0];
            expect(badge.innerHTML, move).toContain(SAYS[input][move]);
            expect(badge.innerHTML).toContain(CLUES[move].icon);
            expect(badge.attrs['aria-label']).toContain(SAYS[input][move]);
            expect(r.kids('hud-flow')[0].innerHTML).toContain(CLUES[move].text);
            seen.add(move);
            r.wait(TIMING.answer + 0.1);
          }
          r.fight.abort();
        }
      } finally { tvState.input = was; }
      expect([...seen].sort()).toEqual(['charge', 'pounce', 'swipe']);
    });
  }

  test('the strip carries no dense tip lines', () => {
    const html = renderFlowHtml({ phase: 'clue', round: 1, wins: 0, losses: 0, specials: [{ id: 'pin', name: 'Pin' }] });
    expect(html).not.toContain(FIGHT_TEACH);
    expect(html).not.toContain('→');
    expect(html).not.toContain('class="flow-hint"');
  });

  test('a special that answers this tell is marked', () => {
    const model = { phase: 'clue', round: 1, wins: 0, losses: 0, clue: CLUES.pounce, specials: [{ id: 'pin', name: 'Pin' }, { id: 'leapScratch', name: 'Leap' }] };
    const html = renderFlowHtml(model);
    expect(html).toMatch(/class="flow-special fits" data-move="pin"/);
    expect(html).toMatch(/class="flow-special" data-move="leapScratch"/);
  });

  test('the walking key bar, prompt and bubble are gone for the whole fight, strip or panel', () => {
    const css = readSource('src/ui/flowfight.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const hidden = [...css.matchAll(/([^{}]+)\{[^{}]*visibility: hidden !important[^{}]*\}/g)].map((m) => m[1]).join(',');
    for (const state of ['flow-fighting', 'fighting']) {
      for (const el of ['.hud-controls', '#hud-prompt', '.hud-hint', '.hud-goals', '.hud-objective']) {
        expect(hidden, `${state} ${el}`).toMatch(new RegExp(`#hud\\.${state} :is\\([^)]*${el.replace('.', '\\.')}[,)]`));
      }
    }
  });
});
