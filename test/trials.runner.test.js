import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createTrialRunner } from '../src/trials/index.js';
import { coursesFor } from '../src/trials/courses.js';
import { phrase } from '../src/clanphrases.js';
import { fakeTrialPage } from './helpers/trialpage.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createMarker } from '../src/trials/hoops.js';

// The live runner (docs/superpowers/plans/2026-12-03-skill-trials.md Task 6), headless with stand-ins: the offer waits for
// a quiet moment, Not now and the marker, Yes starts hoops and the clock, a fail card with Again and Stop, a pass grants
// the skill once and takes the finale leap, a replay grants nothing, dispose removes everything, and keys and a pad answer.
const course = coursesFor('roofs')[0];

function rig({ held = false, quiet = () => true, offerDue = held ? null : 'long-leap', reducedMotion = false } = {}) {
  const page = fakeTrialPage();
  const scene = new THREE.Group();
  const cat = new THREE.Group();
  cat.position.set(course.start.x, course.start.y, course.start.z);
  const state = { feats: { leap: 15 }, skills: held ? ['long-leap'] : [] };
  const traversal = { busy: false, crossing: null, hop: null, progress: 0, speed: 0, jump: vi.fn(() => { traversal.busy = true; return true; }) };
  const player = { perchY: 0, halt: vi.fn() };
  const onPass = vi.fn((id) => state.skills.push(id));
  const finale = { x0: -25, y0: 12.6, z0: -34, x1: -20.65, z1: -34 };
  const runner = createTrialRunner({
    scene, hud: null, cat, player, session: {}, traversal, areaId: 'roofs', state, ground: { y: () => 0 }, hopOf: (id) => (id === course.finale.gap ? finale : null),
    reducedMotion, input: { doc: page.doc, win: undefined, nav: page.nav }, onPass, offerDue, now: () => 0, quiet: () => quiet(),
  });
  const run = (n = 1, dt = 0.1) => { for (let i = 0; i < n; i++) runner.update(dt); };
  return { page, scene, cat, state, traversal, player, onPass, runner, run, finale };
}
const yes = (r) => r.page.button(phrase('trial.yes')).on.click();
const hoopsOf = (r) => r.scene.children.find((g) => g.children.length === course.hoops.length)?.children.length ?? 0;

describe('the offer', () => {
  it('waits while the walk is not quiet (mid-hop, a card open) and shows after', () => {
    let q = false;
    const r = rig({ quiet: () => q });
    r.run(5);
    expect(r.page.card()).toBeUndefined();
    q = true;
    r.run();
    expect(r.page.card()).toBeDefined();
    expect(r.page.texts()).toContain(phrase('trial.offer'));
  });
  it('Not now: no offer on the next frames, but the marker offers it again on re-entering', () => {
    const r = rig();
    r.run();
    r.page.button(phrase('trial.notnow')).on.click();
    r.run(5);
    expect(r.page.card()).toBeUndefined();
    r.cat.position.x += 6; r.run(); // out of the marker's reach
    r.cat.position.x -= 6; r.run();
    expect(r.page.card()).toBeDefined();
  });
  it('offers a replay at the marker when the skill is held, never by itself', () => {
    const r = rig({ held: true });
    r.run(3);
    expect(r.page.card()).toBeUndefined(); // standing on the marker at the start of the walk: no automatic offer
    r.cat.position.x += 6; r.run(); r.cat.position.x -= 6; r.run();
    expect(r.page.texts()).toContain(phrase('trial.replay'));
  });
});

describe('the start marker under reduced motion', () => {
  it('holds its pulse, flag and badge still (the switch or the device), and moves without it', () => {
    stubCanvasDocument();
    const at = (/** @type {boolean} */ still) => {
      const scene = new THREE.Group();
      const marker = createMarker(scene, course.start, '⭐', still);
      const [base, flag, badge] = /** @type {any[]} */ (marker.group.children);
      return [0.3, 1.1].map((t) => { marker.look(false, t); return [base.material.opacity, flag.material.opacity, flag.rotation.y, badge.position.y, badge.material.opacity, badge.scale.x]; });
    };
    const [a, b] = at(false);
    for (const i of [0, 1, 2, 3]) expect(a[i]).not.toBe(b[i]);
    const [c, d] = at(true);
    expect(c).toEqual(d);
    expect(c).toEqual([0.95, 0.95, 0, 1.9, 1, 0.9]);
    // the runner hands its walk's value, and the device's setting counts too
    const flagTurn = (/** @type {boolean} */ reducedMotion) => {
      const r = rig({ reducedMotion });
      r.run(3);
      return /** @type {any} */ (r.scene.children[0]).children[1].rotation.y;
    };
    expect(flagTurn(false)).not.toBe(0);
    expect(flagTurn(true)).toBe(0);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(flagTurn(false)).toBe(0);
    vi.unstubAllGlobals();
  }); // (this file stubs no global of its own)
});

describe('an attempt', () => {
  it('Yes: hoops, the clock ring and busy; the cat goes to the start', () => {
    const r = rig();
    r.cat.position.set(0, 0, 0);
    r.run();
    r.cat.position.set(course.start.x, course.start.y, course.start.z); // she is at the marker for the offer
    yes(r);
    expect(r.runner.busy).toBe(true);
    expect(hoopsOf(r)).toBe(course.hoops.length);
    expect(r.page.texts()).toContain(phrase('trial.hoop', 1, course.hoops.length));
    expect(r.cat.position.y).toBe(course.start.y);
  });
  it('fails by the ground: the card shows, and Again puts her back at the start', () => {
    const r = rig();
    r.run(); yes(r);
    r.cat.position.set(3, 0.1, 3);
    r.run();
    expect(r.page.texts()).toContain(phrase('trial.fail'));
    r.page.button(phrase('trial.again')).on.click();
    expect(r.cat.position.x).toBe(course.start.x);
    expect(r.runner.busy).toBe(true);
  });
  it('Stop ends it and removes the hoops', () => {
    const r = rig();
    r.run(); yes(r);
    r.cat.position.set(3, 0.1, 3);
    r.run();
    r.page.button(phrase('trial.stop')).on.click();
    expect(r.runner.busy).toBe(false);
    expect(hoopsOf(r)).toBe(0);
  });
  it('fails by the clock', () => {
    const r = rig();
    r.run(); yes(r);
    r.run(Math.ceil(course.seconds / 5) + 2, 5);
    expect(r.page.texts()).toContain(phrase('trial.fail.time'));
  });
  it('a pass calls onPass once with long-leap, then the finale hop starts', () => {
    const r = rig();
    r.run(); yes(r);
    for (const h of course.hoops) { r.cat.position.set(h.x, h.y, h.z); r.run(); }
    expect(r.onPass).toHaveBeenCalledTimes(1);
    expect(r.onPass).toHaveBeenCalledWith('long-leap');
    expect(r.traversal.jump).toHaveBeenCalledTimes(1);
    expect(r.cat.position.x).toBe(r.finale.x0);
    r.traversal.busy = false; r.run(3);
    expect(r.runner.busy).toBe(false);
    expect(hoopsOf(r)).toBe(0);
  });
  it('a replay pass grants nothing', () => {
    const r = rig({ held: true });
    r.cat.position.x += 6; r.run(); r.cat.position.x -= 6; r.run(); yes(r);
    for (const h of course.hoops) { r.cat.position.set(h.x, h.y, h.z); r.run(); }
    expect(r.onPass).not.toHaveBeenCalled();
  });
});

describe('leaving and dispose', () => {
  it('removes every object added to the scene and the page, mid-attempt', () => {
    const r = rig();
    const sceneBefore = r.scene.children.length; // the start marker
    const pageBefore = r.page.count();
    expect(r.page.listenerCount()).toBe(1); // the key handler
    r.run(); yes(r); r.run(3);
    expect(r.scene.children.length).toBeGreaterThan(sceneBefore);
    r.runner.dispose();
    expect(sceneBefore).toBe(1);
    expect(r.scene.children.length).toBe(0);
    expect(r.page.count()).toBe(pageBefore);
    expect(r.page.listenerCount()).toBe(0);
  });
});

describe('input', () => {
  it('keys: E says Yes and Again, Escape says Not now and Stop', () => {
    const r = rig();
    r.run();
    expect(r.page.key('KeyE')).toBe(true);
    expect(r.runner.busy).toBe(true);
    r.cat.position.set(3, 0.1, 3); r.run();
    r.page.key('Escape');
    expect(r.runner.busy).toBe(false);
  });
  it('a pad: A says Yes, B says Not now, with no key or touch', () => {
    const r = rig();
    r.page.usePad();
    r.run();
    r.page.pad.buttons[0].pressed = true; r.run();
    expect(r.runner.busy).toBe(true);
    r.page.pad.buttons[0].pressed = false; r.run();
    r.cat.position.set(3, 0.1, 3); r.run();
    r.page.pad.buttons[1].pressed = true; r.run();
    expect(r.runner.busy).toBe(false);
  });
});
