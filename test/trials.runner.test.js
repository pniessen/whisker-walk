// The live skill-trial runner (src/trials/runner.js, hoops.js, card.js, words.js; docs/superpowers/specs/2026-12-03-skill-trials-design.md
// §3.3-3.6, §5, §6.3, §6.5; the plan's Task 6, Review Focus #2 and #5). Headless: a real three.js scene, the area's real ground
// and traversal data, the real traversal runtime (traversallive.js) for the hops, the real runnerOpts (src/trials/hookup.js)
// for the quiet moment and the finale's jump, and a small stand-in page (the #hud element, key listeners, a game pad).
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { createTrialRunner, MARKER_REACH, OFFER_SECS, FINALE_WAIT } from '../src/trials/runner.js';
import { runnerOpts } from '../src/trials/hookup.js';
import { loadTrials, trialOfferDue } from '../src/game/trialhook.js';
import { coursesFor } from '../src/trials/courses.js';
import { HOOP_LIFT } from '../src/trials/coursekit.js';
import { LINES } from '../src/trials/words.js';
import { CONFIRM_KEYS, BACK_KEYS } from '../src/trials/card.js';
import { answerChallenge } from '../src/ui/fightui.js';
import { createTraversalLive } from '../src/traversallive.js';
import { moveAbilities, planHop, facingYaw } from '../src/traversal.js';
import { roofsArea } from '../src/world/roofsplan.js';
import { lighthouseArea } from '../src/world/lighthouseplan.js';
import { phrase } from '../src/clanphrases.js';
import { bus } from '../src/events.js';
import { withOffWords, bannedLeaks } from './helpers/offwords.js';
import { readSource } from './helpers/readsrc.js';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { GATE_MOMENT_MS } from '../src/gatecross.js';
import { mulberry32 } from '../src/rng.js';
import { diagnostics } from '../src/diagnostics.js';

const ROOFS = coursesFor('roofs')[0];
const LIGHTHOUSE = coursesFor('lighthouse')[0];
const ready = (extra = {}) => ({ feats: { leap: 15 }, skills: [], ...extra });
const held = () => ready({ skills: ['long-leap'] });

// A stand-in page: elements with styles, children, attributes and listeners; the page's #hud; the window's key listeners
// (capture phase, as the card takes them); and one game pad whose buttons the test presses.
function fakePage() {
  /** @type {{ t: string, f: Function, c: unknown }[]} */
  let winListeners = [];
  function el(tag) {
    const e = {
      tagName: tag.toUpperCase(), id: '', style: {}, children: [], parentNode: null, attrs: {}, textContent: '', listeners: {},
      classList: { set: new Set(), add(c) { this.set.add(c); }, contains(c) { return this.set.has(c); } },
      appendChild(c) { c.parentNode = e; e.children.push(c); return c; },
      remove() { if (e.parentNode) e.parentNode.children = e.parentNode.children.filter((x) => x !== e); e.parentNode = null; },
      setAttribute(k, v) { e.attrs[k] = String(v); },
      removeAttribute(k) { delete e.attrs[k]; },
      getAttribute(k) { return e.attrs[k] ?? null; },
      addEventListener(t, f) { (e.listeners[t] ??= []).push(f); },
      removeEventListener(t, f) { e.listeners[t] = (e.listeners[t] ?? []).filter((x) => x !== f); },
      click() { for (const f of [...(e.listeners.click ?? [])]) f({}); },
      blur() {},
      getContext: () => null, // no canvas drawing headless: the marker's 🏹 sprite is skipped
    };
    return e;
  }
  const body = el('body');
  const hud = el('div');
  hud.id = 'hud';
  body.appendChild(hud);
  const find = (root, id) => {
    if (root.id === id) return root;
    for (const c of root.children) { const f = find(c, id); if (f) return f; }
    return null;
  };
  const doc = { body, activeElement: null, createElement: el, getElementById: (id) => find(body, id), querySelector: (sel) => (sel.startsWith('#') ? find(body, sel.slice(1)) : null) };
  const win = {
    addEventListener(t, f, c) { winListeners.push({ t, f, c }); },
    removeEventListener(t, f, c) { winListeners = winListeners.filter((l) => !(l.t === t && l.f === f && l.c === c)); },
  };
  const pad = { connected: true, buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
  let padOn = false;
  const nav = { getGamepads: () => (padOn ? [pad] : []) };
  return {
    doc, win, nav, hud,
    byId: (id) => find(body, id),
    winListeners: () => winListeners.length,
    key(code) {
      const ev = { code, repeat: false, stopped: false, prevented: false, preventDefault() { ev.prevented = true; }, stopPropagation() { ev.stopped = true; } };
      for (const l of [...winListeners]) if (l.t === 'keydown') l.f(ev);
      return ev;
    },
    padConnect() { padOn = true; },
    padSet(i, down) { pad.buttons[i].pressed = down; },
  };
}

// A runner on a walk in `area`, through the real runnerOpts. frame() is one game frame as main.js runs it: the traversal
// first, then (after player.update, which a test does not need) the runner.
// solo: { on } is the walk's solo() (false once cat two joins); onPass: a stand-in for walk.js's (default: it records the skill).
function harness({ area = 'roofs', state = ready(), at = null, holdBusy = null, solo = { on: true }, onPass = null } = {}) {
  const areaData = area === 'roofs' ? roofsArea() : lighthouseArea();
  const ground = areaData.ground;
  const scene = new THREE.Scene();
  const cat = new THREE.Object3D();
  const spot = at ?? areaData.spawn;
  cat.position.set(spot.x, ground.y(spot.x, spot.z), spot.z);
  const progression = { state };
  const player = {
    perchY: 0, speedFactor: 1, hopY: 0, engaged: true, halts: 0, viewYawSet: null, inputActive: false, climb: null,
    halt() { this.halts += 1; }, setViewYaw(y) { this.viewYawSet = y; }, startClimb(arc) { this.climb = arc; }, stickInput(o) { o.x = 0; o.z = 0; return o; }, viewYaw: () => 0, setInputYaw() {},
  };
  const live = createTraversalLive(areaData.traversal, { ground, abilities: () => moveAbilities(progression.state) });
  // holdBusy: { on } keeps the traversal busy while on (a move under way that the test does not need to play)
  const traversal = !holdBusy ? live : new Proxy(live, { get: (t, k) => (k === 'busy' ? holdBusy.on || t.busy : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
  const session = /** @type {any} */ ({ scene, cat, ground, traversal, areaData, reducedMotion: false, walkTime: 0, storyCard: null, fight: null, clanFight: null, job: null, findCard: null, crossing: null, walkingOn: false, perched: null, perchHold: null, climbT: 0 });
  const page = fakePage();
  const passes = [];
  const toasts = [];
  const sounds = [];
  const pauses = new Set();
  const notes = [];
  const audio = new Proxy({}, { get: (_t, k) => () => { sounds.push(String(k)); } });
  const ctx = /** @type {any} */ ({
    sessionStore: { isCurrent: () => true }, progression, areaId: area, hud: { toast: (t) => toasts.push(t) }, player, overlay: null,
    celebration: { pending: 0 }, audio, camera: null, note: (where, err) => notes.push([where, err]),
    onPass: onPass ?? ((id) => { passes.push(id); progression.state.skills.push(id); }), // walk.js celebrateNewSkills: recordSkillUnlocks writes it
  });
  const before = { scene: scene.children.length, hud: page.hud.children.length, keys: page.winListeners() };
  const opts = { ...runnerOpts(session, ctx, () => solo.on), input: { doc: page.doc, win: page.win, nav: page.nav }, onPause: (fn) => { pauses.add(fn); return () => pauses.delete(fn); } };
  const runner = createTrialRunner(opts);
  session.trial = runner;
  // The pad's and the touch buttons' actions as main.js's two onAction handlers take them: the challenge pill, then the
  // trial card, and only then the walk (handleTouchAction: 'pounce' is doPounceOrClimb, 'meow' a meow).
  const walkActs = [];
  const onAction = (name) => {
    if (answerChallenge(session?.clanFight, name) || session?.trial?.answer?.(name)) return;
    walkActs.push(name);
  };
  const frame = (dt = 1 / 30) => {
    session.walkTime += dt;
    traversal.update(dt, session.walkTime, { cat, player, session });
    runner.update(dt);
  };
  const frames = (n, dt) => { for (let i = 0; i < n; i++) frame(dt); };
  const put = (p) => cat.position.set(p.x, p.y ?? ground.y(p.x, p.z), p.z);
  const hop = (id) => areaData.traversal.hops.find((h) => h.id === id);
  const course = area === 'roofs' ? ROOFS : LIGHTHOUSE;
  return { runner, frame, frames, put, hop, cat, scene, ground, traversal, player, session, ctx, page, passes, toasts, sounds, pauses, notes, before, course, areaData, progression, onAction, walkActs, pause: () => [...pauses].forEach((f) => f()) };
}

const cardOf = (h) => h.page.byId('trial-card');
const cardUp = (h) => cardOf(h)?.style.display === 'block';
const cardKind = (h) => (cardUp(h) ? cardOf(h).attrs['data-trial-card'] : null);
const cardTitle = (h) => cardOf(h).children[0].textContent;
const near = (a, b, eps = 1e-6) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= eps;
const hoopsIn = (scene) => scene.getObjectByName('trialHoops');
// Into a running attempt from the offer (Enter: the confirm key).
function startAttempt(h) {
  h.frame();
  expect(cardKind(h)).toBe('offer');
  h.page.key('Enter');
  expect(h.runner.phase).toBe('running');
}
// Her feet through each hoop in turn, a frame each (a stand-in for the route: the attempt counts a hoop by her feet).
function flyThroughHoops(h, upTo = h.course.hoops.length) {
  for (const hp of h.course.hoops.slice(0, upTo)) {
    h.put({ x: hp.x, y: hp.y - HOOP_LIFT, z: hp.z });
    h.frame();
  }
}

describe('the offer', () => {
  it('waits while the traversal is busy (mid-hop), and shows once she has landed', () => {
    const h = harness();
    const g = h.hop('return-7-east');
    h.put({ x: g.x0, y: g.y0, z: g.z0 });
    h.cat.rotation.y = facingYaw(g.x1 - g.x0, g.z1 - g.z0);
    expect(h.traversal.jump({ cat: h.cat, player: h.player, session: h.session })).toBe(true);
    expect(h.traversal.busy).toBe(true);
    let seenBusy = 0;
    for (let i = 0; i < 300 && h.traversal.busy; i++) {
      h.frame();
      if (h.traversal.busy) { seenBusy++; expect(cardUp(h)).toBe(false); expect(h.runner.phase).toBe('idle'); }
    }
    expect(seenBusy).toBeGreaterThan(5);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    expect(cardTitle(h)).toBe('🏹 Level up Long Leap now?');
    expect(h.page.byId('trial-yes').textContent).toBe('Yes!');
    expect(h.page.byId('trial-no').textContent).toBe('Not now');
    expect(h.runner.busy).toBe(false); // an offer is not an attempt
  });

  it('waits while a card is open (the skill-unlock card, the find card, the story card), and shows once it has gone', () => {
    const h = harness();
    h.ctx.celebration.pending = 1;
    h.frames(10);
    expect(cardUp(h)).toBe(false);
    h.ctx.celebration.pending = 0;
    h.session.findCard = { id: 'x' };
    h.frames(10);
    expect(cardUp(h)).toBe(false);
    h.session.findCard = null;
    h.session.storyCard = { isOpen: () => true };
    h.frames(10);
    expect(cardUp(h)).toBe(false);
    h.session.storyCard = null;
    h.frame();
    expect(cardKind(h)).toBe('offer');
  });

  it('Not now: no offer on the next frames, then it comes back when she walks onto the start marker', () => {
    const h = harness();
    h.frame();
    h.page.byId('trial-no').click();
    expect(cardUp(h)).toBe(false);
    expect(h.runner.phase).toBe('idle');
    h.frames(120);
    expect(cardUp(h)).toBe(false);
    // the marker is out, bright: the trial is ready
    const marker = h.scene.getObjectByName('trialMarker');
    expect(marker.visible).toBe(true);
    expect(near(marker.position, ROOFS.start)).toBe(true);
    // just outside the marker: nothing; onto it: the offer
    h.put({ x: ROOFS.start.x + MARKER_REACH + 0.3, z: ROOFS.start.z });
    h.frames(5);
    expect(cardUp(h)).toBe(false);
    h.put({ x: ROOFS.start.x + MARKER_REACH - 0.3, z: ROOFS.start.z });
    h.frame();
    expect(cardKind(h)).toBe('offer');
    // Not now while standing on it: not again until she steps off and back on
    h.page.key('Escape');
    h.frames(30);
    expect(cardUp(h)).toBe(false);
    h.put({ x: ROOFS.start.x + 3, z: ROOFS.start.z });
    h.frame();
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
  });

  it('the marker on the yard under the roof does not count (its level), and an offer left unanswered goes away', () => {
    const h = harness();
    h.frame();
    h.runner.choose(false);
    const below = { x: ROOFS.start.x, y: ROOFS.start.y - 3, z: ROOFS.start.z };
    h.put(below);
    h.frames(5);
    expect(cardUp(h)).toBe(false);
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    h.frames(Math.ceil(OFFER_SECS / 0.1) + 2, 0.1);
    expect(cardUp(h)).toBe(false);
    expect(h.runner.phase).toBe('idle');
  });

  it('is not offered by itself on a replay: only from the dimmer marker, as "for fun"', () => {
    const h = harness({ state: held() });
    h.frames(30);
    expect(cardUp(h)).toBe(false);
    const ring = h.scene.getObjectByName('trialMarker').children[0];
    expect(ring.material.opacity).toBeLessThan(0.5); // dimmer than a ready marker
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    expect(cardTitle(h)).toBe('Try the Long Leap trial for fun?');
  });
});

describe('an attempt', () => {
  it('Yes: she is put at the start facing the first hoop, the hoops (facing along the route), the hazards and the ring are out, and it is busy', () => {
    const h = harness();
    startAttempt(h);
    expect(h.runner.busy).toBe(true);
    expect(near(h.cat.position, ROOFS.start)).toBe(true);
    const hoops = hoopsIn(h.scene);
    expect(hoops.children.length).toBe(ROOFS.hoops.length);
    // each hoop's hole (its local z) points along the move that reaches it
    let prev = ROOFS.start;
    hoops.children.forEach((m, i) => {
      const hp = ROOFS.hoops[i];
      expect(near(m.position, hp)).toBe(true);
      const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion);
      const d = new THREE.Vector3(hp.x - prev.x, 0, hp.z - prev.z).normalize();
      expect(axis.dot(d)).toBeCloseTo(1, 6);
      prev = hp;
    });
    // the hazards' props: the scene holds the marker, the hoops and one prop per hazard
    expect(h.scene.children.length).toBe(h.before.scene + 2 + ROOFS.hazards.length);
    expect(h.scene.getObjectByName('trialMarker').visible).toBe(false); // hidden while she runs
    const ring = h.page.byId('trial-ring');
    expect(ring.style.display).toBe('block');
    expect(ring.attrs['data-left']).toBe('100');
    expect(ring.textContent + ring.children.map((c) => c.textContent).join('')).not.toMatch(/\d/); // a ring, not digits
    h.frames(30, 0.1);
    expect(Number(ring.attrs['data-left'])).toBeLessThan(100);
    expect(ring.style.background).toMatch(/conic-gradient/);
  });

  it('fail by the ground: the card, then Again puts her back at the start with the attempt and its clock fresh', () => {
    const h = harness();
    startAttempt(h);
    h.frames(20, 0.1);
    const yard = { x: ROOFS.start.x, z: ROOFS.start.z + 4 };
    expect(h.ground.y(yard.x, yard.z)).toBeLessThanOrEqual(0.05);
    h.put(yard);
    h.frame();
    expect(h.runner.phase).toBe('failed');
    expect(cardKind(h)).toBe('fail');
    expect(cardTitle(h)).toBe('Whoops! Try again?');
    expect(h.page.byId('trial-yes').textContent).toBe('Again');
    expect(h.page.byId('trial-yes').attrs['data-pad-default']).toBe(''); // the default: one tap, Enter or A
    expect(h.page.byId('trial-no').textContent).toBe('Stop');
    expect(h.runner.busy).toBe(true);
    h.page.byId('trial-yes').click();
    expect(h.runner.phase).toBe('running');
    expect(near(h.cat.position, ROOFS.start)).toBe(true);
    expect(h.page.byId('trial-ring').attrs['data-left']).toBe('100');
    expect(hoopsIn(h.scene).children[0].geometry.userData.tube).toBeGreaterThan(0.05); // hoop 1 is the next one again (the thick candy hoop)
  });

  it('fail by the clock: the card at once, no tumble', () => {
    const h = harness();
    startAttempt(h);
    const seen = new Set();
    for (let i = 0; i < (ROOFS.seconds + 2) * 10 && h.runner.phase === 'running'; i++) { h.frame(0.1); seen.add(h.runner.phase); }
    expect(h.runner.phase).toBe('failed');
    expect(seen.has('tumble')).toBe(false);
    expect(near(h.cat.position, ROOFS.start)).toBe(true);
    expect(cardKind(h)).toBe('fail');
    expect(h.page.byId('trial-ring').attrs['data-left']).toBe('0');
  });

  it('fail by a hazard: the leap is cut short, the soft tumble takes her down to the ground below, then the card', () => {
    const h = harness();
    startAttempt(h);
    const g = h.hop('return-8-east'); // the washing swings over it: idle 3.5 s, its tell 1 s, then active 1.5 s
    const plan = planHop(g, g.x0, g.z0, false, {}, 0);
    const jumpAt = 5.25 - plan.crouch - 0.5 * plan.air; // mid-air in the middle of the active window
    expect(jumpAt).toBeGreaterThan(0.5);
    h.put({ x: g.x0, y: g.y0, z: g.z0 });
    h.cat.rotation.y = facingYaw(g.x1 - g.x0, g.z1 - g.z0);
    const dt = 1 / 60;
    for (let t = 0; t + dt < jumpAt; t += dt) h.frame(dt);
    expect(h.runner.phase).toBe('running');
    expect(h.traversal.jump({ cat: h.cat, player: h.player, session: h.session })).toBe(true);
    for (let i = 0; i < 200 && h.runner.phase === 'running'; i++) h.frame(dt);
    expect(h.runner.phase).toBe('tumble');
    expect(h.traversal.busy).toBe(false); // the leap was cancelled: it would put her back on its arc
    expect(cardUp(h)).toBe(false);
    const halts = h.player.halts;
    // the tumble writes her whole position each frame: whatever player.update did to it (a stand-in shove of 5 m a frame
    // here) is gone again by the time she is drawn, so the runner holds no speedFactor of its own (avatar.js writes it)
    const g0 = { x: (g.x0 + g.x1) / 2, z: (g.z0 + g.z1) / 2 };
    for (let i = 0; i < 200 && h.runner.phase === 'tumble'; i++) {
      h.cat.position.x += 5;
      h.frame(dt);
      expect(Math.hypot(h.cat.position.x - g0.x, h.cat.position.z - g0.z)).toBeLessThan(8);
    }
    expect(h.player.halts).toBeGreaterThan(halts + 10); // held through the fall
    expect(h.runner.phase).toBe('failed');
    expect(cardKind(h)).toBe('fail');
    const p = h.cat.position;
    expect(p.y).toBeCloseTo(h.ground.y(p.x, p.z), 6);
    expect(p.y).toBeLessThan(ROOFS.start.y - 1); // down off the extensions' roofs
    expect(h.player.perchY).toBe(0);
    // Again: back at the start, and the leap can be taken again (the traversal was only cleared, not ended)
    h.page.key('Space');
    expect(near(h.cat.position, ROOFS.start)).toBe(true);
    h.put({ x: g.x0, y: g.y0, z: g.z0 });
    expect(h.traversal.jump({ cat: h.cat, player: h.player, session: h.session })).toBe(true);
    expect(h.traversal.hop.id).toBe('return-8-east');
  });

  it('Stop ends it quietly: hoops, hazards, ring and card gone, the marker back, the offer still ready', () => {
    const h = harness();
    startAttempt(h);
    h.put({ x: ROOFS.start.x, z: ROOFS.start.z + 4 });
    h.frame();
    h.page.byId('trial-no').click();
    expect(h.runner.phase).toBe('idle');
    expect(h.runner.busy).toBe(false);
    expect(hoopsIn(h.scene)).toBeUndefined();
    expect(h.scene.children.length).toBe(h.before.scene + 1); // the marker alone
    expect(h.page.byId('trial-ring').style.display).toBe('none');
    expect(cardUp(h)).toBe(false);
    h.frame();
    expect(h.scene.getObjectByName('trialMarker').visible).toBe(true);
    expect(h.passes).toEqual([]);
    expect(trialOfferDue(h.progression.state, 'roofs', { solo: true })).toBe('long-leap');
  });
});

describe('a pass', () => {
  it('calls onPass once with long-leap, then she takes the finale Long Leap (long-lantern) at once', () => {
    const h = harness();
    startAttempt(h);
    flyThroughHoops(h, ROOFS.hoops.length - 1);
    expect(h.passes).toEqual([]);
    expect(h.sounds.filter((s) => s === 'chime').length).toBe(ROOFS.hoops.length - 1); // a chime per hoop
    flyThroughHoops(h); // all again: the passed ones do not count twice; the last one passes
    expect(h.passes).toEqual(['long-leap']);
    expect(h.runner.phase).toBe('finale');
    expect(hoopsIn(h.scene)).toBeUndefined();
    expect(h.scene.children.length).toBe(h.before.scene + 1);
    h.frame();
    expect(h.traversal.hop?.id).toBe(ROOFS.finale.gap);
    expect(h.traversal.hop.id).toBe('long-lantern');
    expect(h.runner.phase).toBe('idle');
    for (let i = 0; i < 300 && h.traversal.busy; i++) h.frame();
    const g = h.hop('long-lantern');
    expect(Math.hypot(h.cat.position.x - g.x1, h.cat.position.z - g.z1)).toBeLessThan(1e-6); // on the lantern roof
    expect(h.passes).toEqual(['long-leap']); // once
    // then the replay marker: dimmer, and walking onto it offers it for fun
    const ring = h.scene.getObjectByName('trialMarker').children[0];
    expect(ring.material.opacity).toBeLessThan(0.5);
  });

  it('a Lighthouse pass takes long-gull-out', () => {
    const h = harness({ area: 'lighthouse' });
    startAttempt(h);
    flyThroughHoops(h);
    expect(h.passes).toEqual(['long-leap']);
    h.frame();
    expect(h.traversal.hop?.id).toBe('long-gull-out');
  });

  it('a replay pass: no onPass, a small cheer, still the finale leap', () => {
    const h = harness({ state: held(), at: ROOFS.start });
    h.put({ x: ROOFS.start.x + 4, z: ROOFS.start.z });
    h.frame();
    h.put(ROOFS.start);
    startAttempt(h);
    flyThroughHoops(h);
    expect(h.passes).toEqual([]);
    expect(h.toasts).toEqual(['Long Leap trial done again! 🏹']);
    expect(h.sounds).toContain('collectArp');
    h.frame();
    expect(h.traversal.hop?.id).toBe('long-lantern');
  });

  it('the finale waits for the move under way to land before it leaps, and gives up quietly if it never does', () => {
    const hold = { on: false };
    const h = harness({ holdBusy: hold });
    startAttempt(h);
    hold.on = true; // the last hoop passed mid-move
    flyThroughHoops(h);
    expect(h.passes).toEqual(['long-leap']);
    h.frames(30);
    expect(h.runner.phase).toBe('finale');
    expect(h.runner.busy).toBe(true);
    expect(h.traversal.hop).toBeNull();
    hold.on = false; // landed
    h.frame();
    expect(h.traversal.hop?.id).toBe('long-lantern');
    const stuck = { on: false };
    const g = harness({ holdBusy: stuck });
    startAttempt(g);
    stuck.on = true; // and it never lands (a crossing she stays on)
    flyThroughHoops(g);
    g.frames(Math.ceil(FINALE_WAIT / 0.1) + 2, 0.1);
    expect(g.runner.phase).toBe('idle');
    expect(g.traversal.hop).toBeNull();
  });
});

describe('leaving mid-trial (Review Focus #2)', () => {
  it('dispose() mid-attempt takes every object it added out of the scene and the HUD, frees them, and drops its listeners', () => {
    const h = harness();
    startAttempt(h);
    h.frames(10);
    expect(h.scene.children.length).toBeGreaterThan(h.before.scene);
    expect(h.page.hud.children.length).toBe(h.before.hud + 2); // the card and the ring
    expect(h.page.winListeners()).toBe(h.before.keys + 1);
    expect(h.pauses.size).toBe(1);
    const freed = new Set();
    const res = [];
    h.scene.traverse((o) => {
      for (const r of [o.geometry, ...(Array.isArray(o.material) ? o.material : [o.material])]) if (r && !res.includes(r)) { res.push(r); r.addEventListener('dispose', () => freed.add(r)); }
    });
    expect(res.length).toBeGreaterThan(5);
    h.runner.dispose();
    expect(h.scene.children.length).toBe(h.before.scene);
    expect(h.page.hud.children.length).toBe(h.before.hud);
    expect(h.page.winListeners()).toBe(h.before.keys);
    expect(h.pauses.size).toBe(0);
    expect(res.filter((r) => !freed.has(r))).toEqual([]);
    expect(h.runner.busy).toBe(false);
    h.runner.update(0.1); // and after: nothing
    h.runner.dispose();
    expect(h.scene.children.length).toBe(h.before.scene);
  });

  it('dispose() mid-tumble lands her and survives meshes the walk has freed already', () => {
    const h = harness();
    startAttempt(h);
    h.put({ x: 17, z: 11.2 }); // beside the sleeper's sill while it is awake (as 'a pause mid-tumble lands her' below)
    for (let i = 0; i < 100 && h.runner.phase === 'running'; i++) h.frame(0.05);
    expect(h.runner.phase).toBe('tumble');
    h.frames(3, 0.05);
    expect(h.cat.position.y).toBeGreaterThan(h.ground.y(h.cat.position.x, h.cat.position.z) + 1e-3); // in the air
    h.scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); // freeWalk's sweep runs first
    h.runner.dispose();
    expect(h.scene.children.length).toBe(h.before.scene);
    const p = h.cat.position;
    expect(p.y).toBeCloseTo(h.ground.y(p.x, p.z), 6); // landed
    expect(h.player.perchY).toBe(0);
  });

  it('the pause card mid-attempt ends it quietly; mid-tumble she lands; the offer stays ready', () => {
    const h = harness();
    startAttempt(h);
    h.frames(5);
    h.pause();
    expect(h.runner.phase).toBe('idle');
    expect(hoopsIn(h.scene)).toBeUndefined();
    expect(h.page.byId('trial-ring').style.display).toBe('none');
    expect(trialOfferDue(h.progression.state, 'roofs', { solo: true })).toBe('long-leap');
    // on the fail card, and with the offer up: a pause closes them too
    h.put(ROOFS.start);
    h.frames(2);
    h.put({ x: ROOFS.start.x + 4, z: ROOFS.start.z });
    h.frame();
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    h.pause();
    expect(cardUp(h)).toBe(false);
    expect(h.runner.phase).toBe('idle');
  });

  it('a pause mid-tumble lands her on the ground', () => {
    const h = harness();
    startAttempt(h);
    // a sleeper's swat: stand by it while it is awake (active from 3.5 s of attempt time)
    const sleeper = ROOFS.hazards.find((z) => z.kind === 'sleeper');
    h.put({ x: 17, z: 11.2 }); // the roof terrace, beside the sill
    for (let i = 0; i < 100 && h.runner.phase === 'running'; i++) h.frame(0.05);
    expect(h.runner.phase).toBe('tumble');
    expect(sleeper).toBeTruthy();
    h.frames(3, 0.05);
    h.pause();
    const p = h.cat.position;
    expect(p.y).toBeCloseTo(h.ground.y(p.x, p.z), 6);
    expect(h.player.perchY).toBe(0);
    expect(h.runner.phase).toBe('idle');
  });

  it('freeWalk disposes session.trial after the traversal (the source walkend.js runs)', () => {
    const src = readSource('src/game/walkend.js');
    expect(src.indexOf('session.trial?.dispose()')).toBeGreaterThan(src.indexOf('session.traversal?.dispose()'));
  });
});

describe('a controller-only player (Review Focus #5)', () => {
  // The pad's A and B reach the card as main.js's onAction does: the challenge pill, then session.trial.answer, and only
  // then the walk. While the card is up they are the card's alone: A never also pounces or climbs a perch.
  it('pad A accepts and retries, pad B declines and stops, and the walk never sees either while the card is up', () => {
    const h = harness();
    h.page.padConnect();
    expect(h.runner.answer('pounce')).toBe(false); // no card: A is the walk's
    h.onAction('pounce');
    expect(h.walkActs).toEqual(['pounce']);
    h.walkActs.length = 0;
    h.frame();
    expect(cardKind(h)).toBe('offer');
    expect(cardOf(h).children[2].textContent).toBe('Ⓐ Yes! · Ⓑ Not now');
    h.onAction('meow'); // B: Not now
    expect(h.runner.phase).toBe('idle');
    expect(cardUp(h)).toBe(false);
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    h.onAction('pounce'); // A: Yes!
    expect(h.runner.phase).toBe('running');
    h.put({ x: ROOFS.start.x, z: ROOFS.start.z + 4 });
    h.frame();
    expect(cardKind(h)).toBe('fail');
    expect(cardOf(h).children[2].textContent).toBe('Ⓐ Again · Ⓑ Stop');
    h.onAction('pounce'); // A: Again
    expect(h.runner.phase).toBe('running');
    expect(near(h.cat.position, ROOFS.start)).toBe(true);
    h.put({ x: ROOFS.start.x, z: ROOFS.start.z + 4 });
    h.frame();
    expect(cardKind(h)).toBe('fail');
    h.onAction('meow'); // B: Stop
    expect(h.runner.phase).toBe('idle');
    expect(hoopsIn(h.scene)).toBeUndefined();
    expect(h.walkActs).toEqual([]); // not one of the four presses reached the walk
    h.onAction('pounce'); // and with the card gone, A is the walk's again
    expect(h.walkActs).toEqual(['pounce']);
  });

  it('only A and B answer the card; the other buttons stay the walk\'s, and the card reads no pad buttons itself', () => {
    const h = harness();
    h.page.padConnect();
    h.frame();
    expect(cardKind(h)).toBe('offer');
    expect(h.runner.answer('interact')).toBe(false);
    expect(h.runner.answer('camera')).toBe(false);
    expect(h.runner.phase).toBe('offer');
    // a held A (gamepad.js gives an action once, on its fresh press): the card does not read the pad and answer it
    h.page.padSet(0, true);
    h.frames(5);
    expect(h.runner.phase).toBe('offer');
    h.page.padSet(1, true);
    h.frames(5);
    expect(h.runner.phase).toBe('offer');
    expect(readSource('src/trials/card.js')).not.toMatch(/\.buttons\b|pressed/);
  });

  it('main.js: both onAction handlers (touch and pad) ask the challenge pill and then the trial card before the walk', () => {
    const src = readSource('src/main.js');
    const ask = 'if (answerChallenge(session?.clanFight, name) || session?.trial?.answer?.(name)) return;';
    expect(src.split(ask).length - 1).toBe(2);
    expect(src).not.toMatch(/if \(answerChallenge\(session\?\.clanFight, name\)\) return;/);
  });

  it('the keys: the confirm keys answer the first button, Q and Escape the second; the card takes them from the walk', () => {
    expect([...CONFIRM_KEYS]).toEqual(expect.arrayContaining(['Enter', 'Space', 'KeyE']));
    expect([...BACK_KEYS]).toEqual(['Escape', 'KeyQ']); // E and Q: the challenge pill's own pair, so no new key
    const h = harness();
    const free = h.page.key('Space');
    expect(free.stopped).toBe(false); // no card: Space is the walk's (a pounce)
    expect(h.page.key('KeyQ').stopped).toBe(false);
    h.frame();
    expect(cardOf(h).children[2].textContent).toBe('Enter: Yes! · Q: Not now');
    const q = h.page.key('KeyQ');
    expect(q.stopped).toBe(true); // the walk's own key handlers (document, bubble phase) never see it
    expect(h.runner.phase).toBe('idle');
    h.put({ x: ROOFS.start.x + 3, z: ROOFS.start.z });
    h.frame();
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    const taken = h.page.key('Space');
    expect(taken.stopped).toBe(true);
    expect(taken.prevented).toBe(true);
    expect(h.runner.phase).toBe('running');
    h.put({ x: ROOFS.start.x, z: ROOFS.start.z + 4 });
    h.frame();
    expect(cardKind(h)).toBe('fail');
    const e = h.page.key('KeyE'); // E: Again, and no sniff or interact
    expect(e.stopped).toBe(true);
    expect(h.runner.phase).toBe('running');
  });
});

describe('settling a perch, a throwing pass, cat two joining', () => {
  // A perch climb left under way (session.perched, perchHold, climbT, the player's drawn climb arc) would hold her still at
  // the start while the clock runs, and the traversal's spotHere refuses every take-off from a perch.
  const perch = (h) => {
    const p = { x: 0, y: 1, z: 0, label: 'sill' };
    Object.assign(h.session, { perched: p, perchHold: p, climbT: 0.3 });
    h.player.climb = { dur: 0.3 };
  };
  const settled = (h) => {
    expect(h.session.perched).toBeNull();
    expect(h.session.perchHold).toBeNull();
    expect(h.session.climbT).toBe(0);
    expect(h.player.climb).toBeNull();
    expect(h.player.perchY).toBe(0);
  };
  it('Yes and Again put her at the start off any perch, her climb arc ended', () => {
    const h = harness();
    h.frame();
    perch(h);
    h.page.key('Enter');
    expect(h.runner.phase).toBe('running');
    settled(h);
    h.put({ x: ROOFS.start.x, z: ROOFS.start.z + 4 });
    h.frame();
    perch(h);
    h.page.key('Enter');
    expect(h.runner.phase).toBe('running');
    settled(h);
  });

  it('the finale leap is taken from a perch too: she is settled first', () => {
    const h = harness();
    startAttempt(h);
    flyThroughHoops(h);
    expect(h.runner.phase).toBe('finale');
    perch(h);
    h.frame();
    settled(h);
    expect(h.traversal.hop?.id).toBe('long-lantern');
  });

  it('an onPass that throws still reaches the finale, is noted, and the walk is not left busy', () => {
    const boom = new Error('celebrate failed');
    const h = harness({ onPass: () => { throw boom; } });
    startAttempt(h);
    expect(() => flyThroughHoops(h)).not.toThrow();
    expect(h.runner.phase).toBe('finale');
    expect(h.notes).toEqual([['trial', boom]]);
    h.frame();
    expect(h.runner.phase).toBe('idle');
    expect(h.runner.busy).toBe(false);
    expect(h.traversal.busy).toBe(false); // the skill was never written, so no Long Leap: she is not left mid-move either
  });

  it('cat two joining mid-attempt ends it quietly (as Stop), and puts an offer away', () => {
    const solo = { on: true };
    const h = harness({ solo });
    startAttempt(h);
    h.frames(5);
    solo.on = false;
    h.frame();
    expect(h.runner.phase).toBe('idle');
    expect(h.runner.busy).toBe(false);
    expect(hoopsIn(h.scene)).toBeUndefined();
    expect(h.page.byId('trial-ring').style.display).toBe('none');
    expect(h.passes).toEqual([]);
    // an offer up when cat two joins goes away
    solo.on = true;
    h.put({ x: ROOFS.start.x + 3, z: ROOFS.start.z });
    h.frame();
    h.put(ROOFS.start);
    h.frame();
    expect(cardKind(h)).toBe('offer');
    solo.on = false;
    h.frame();
    expect(cardUp(h)).toBe(false);
    expect(h.runner.phase).toBe('idle');
    h.put({ x: ROOFS.start.x + 3, z: ROOFS.start.z });
    h.frame();
    h.put(ROOFS.start);
    h.frames(5);
    expect(cardUp(h)).toBe(false); // no offer while two play
  });

  it('the start marker is hidden until the runner has looked at the save', () => {
    const h = harness({ state: { feats: {}, skills: [] } }); // nothing ready, nothing held
    expect(h.scene.getObjectByName('trialMarker').visible).toBe(false);
    h.frame();
    expect(h.scene.getObjectByName('trialMarker').visible).toBe(false);
  });
});

describe('the words', () => {
  const ids = Object.keys(LINES);
  const say = () => Object.fromEntries(ids.map((id) => [id, phrase(id, 'Long Leap', 'Again')]));
  it('every line is used by the chunk, and every trial.* id the chunk uses is a line', () => {
    const src = ['runner.js', 'card.js'].map((f) => readSource(`src/trials/${f}`)).join('\n');
    const used = new Set([...src.matchAll(/'(trial\.[A-Za-z.]+)'/g)].map((m) => m[1]));
    expect([...used].filter((id) => !ids.includes(id))).toEqual([]);
    expect(ids.filter((id) => !used.has(id))).toEqual([]);
  });
  it('are the same in both word sets and never say a series word', () => {
    const on = say();
    withOffWords(() => {
      const off = say();
      expect(off).toEqual(on);
      expect(bannedLeaks(off)).toEqual([]);
    });
  });
  it('the chunk builds its cards from elements and textContent: no HTML strings, no inline handlers', () => {
    for (const f of ['runner.js', 'card.js', 'hoops.js']) {
      const src = readSource(`src/trials/${f}`);
      expect(src, f).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML|\bon[a-z]+\s*=/);
    }
  });
});

// Review Focus #2 on a real walk: the walk lifecycle (game/walk.js) on the Rooftops, headless, with the real trial chunk
// loaded by game/trialhook.js. Every way out goes through walkend.js freeWalk.
describe('leaving mid-trial on a real Rooftops walk (Review Focus #2)', () => {
  const WALK_MS = 90_000;
  beforeAll(() => areas.ensureAll(['neighborhood', 'roofs']));
  beforeEach(() => {
    globalThis.document = fakeDocument();
    diagnostics.clear();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-04T15:00:00Z') });
    const stream = mulberry32(20261204);
    vi.spyOn(Math, 'random').mockImplementation(() => stream());
  });
  afterEach(() => {
    delete globalThis.document;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  const roofsSave = (p) => {
    p.setTutorialFirst('done');
    p.state.unlocked.areas.push('park', 'fair', 'roofs');
    p.state.walks.fair = 2;
    p.setArea('roofs');
    p.state.feats.leap = 15;
  };
  // A Rooftops walk with an attempt under way: the runner's things in the scene.
  async function midTrial() {
    const h = walkHarness({ save: roofsSave });
    h.w.startWalk({});
    const s = h.getSession();
    expect(s.areaId).toBe('roofs');
    await loadTrials();
    for (let i = 0; i < 5; i++) await Promise.resolve();
    const trial = s.trial;
    expect(trial).toBeTruthy();
    h.overlay.classList.add('hidden'); // the Ready? card has gone: the walk is being played
    trial.update(1 / 30);
    expect(trial.phase).toBe('offer');
    const before = new Set(s.scene.children);
    trial.choose(true);
    trial.update(1 / 30);
    expect(trial.phase).toBe('running');
    const added = s.scene.children.filter((c) => !before.has(c)); // the hoops and the hazards' props
    const hoops = s.scene.getObjectByName('trialHoops');
    const marker = s.scene.getObjectByName('trialMarker');
    expect(added).toContain(hoops);
    expect(added.length).toBe(1 + ROOFS.hazards.length);
    expect(marker?.parent).toBe(s.scene);
    return { h, s, trial, things: [marker, ...added] };
  }
  const allGone = ({ s, trial, things }) => {
    for (const t of things) expect(t.parent).toBeNull();
    expect(s.scene.getObjectByName('trialHoops')).toBeUndefined();
    expect(trial.busy).toBe(false);
  };
  const stillReady = (h) => expect(trialOfferDue(h.progression.state, 'roofs', { solo: true })).toBe('long-leap');

  it('Head home (the walk ends): everything disposed, the offer still ready', async () => {
    const m = await midTrial();
    m.h.w.endWalk();
    allGone(m);
    stillReady(m.h);
  }, WALK_MS);

  it('the pause card: the attempt ends quietly; then the walk ends', async () => {
    const m = await midTrial();
    bus.emit('player:lockchange', { locked: false });
    expect(m.trial.phase).toBe('idle');
    expect(m.s.scene.getObjectByName('trialHoops')).toBeUndefined();
    m.h.w.endWalk();
    allGone(m);
    stillReady(m.h);
  }, WALK_MS);

  it('a crossing to another area (the alley door to the town): everything disposed, the offer still ready', async () => {
    const m = await midTrial();
    expect(await m.h.w.walkOn({ via: 'roofs-town' })).toBe('walked');
    vi.advanceTimersByTime(GATE_MOMENT_MS);
    expect(m.h.getSession().areaId).toBe('neighborhood');
    allGone(m);
    stillReady(m.h);
    m.h.w.endWalk();
  }, WALK_MS);

  it('changing place (home through the pause card, then a walk in another place): everything disposed, the offer still ready', async () => {
    const m = await midTrial();
    m.h.w.endWalk(); // the game changes place from home: a live walk always ends first (walk.js endWalk -> freeWalk)
    m.h.w.startWalk({ areaOverride: 'neighborhood' });
    expect(m.h.getSession().areaId).toBe('neighborhood');
    expect(m.h.getSession().trial).toBeNull(); // no course in the town
    allGone(m);
    stillReady(m.h);
    m.h.w.endWalk();
  }, WALK_MS);
});
