import { describe, it, expect } from 'vitest';
import { Object3D, Vector3 } from 'three';
import { createGreetCue, CUE_TURN_AFTER_S } from '../src/game/greetcue.js';
import { createGoals } from '../src/goals.js';
import { mapMarkers } from '../src/ui/minimapmath.js';
import { createWalkTeardown } from '../src/game/walkend.js';
import { readSource } from './helpers/readsrc.js';

function world(goalIds = ['greet-cats']) {
  const goals = createGoals(() => 0.5);
  goals.goals.splice(0, 3, ...goalIds.map((id) => ({ id, text: id, type: 'x', target: 1, progress: 0, done: false })));
  const mk = (x, z) => { const group = new Object3D(); group.position.set(x, 0, z); return { group, greeted: false }; };
  const near = mk(0, -20), far = mk(40, 40);
  const strayCats = { nearest: (pos, _m, o) => [near, far].filter((s) => !(o.ungreetedOnly && s.greeted)).sort((a, b) => Math.hypot(a.group.position.x - pos.x, a.group.position.z - pos.z) - Math.hypot(b.group.position.x - pos.x, b.group.position.z - pos.z))[0] ?? null };
  const s = { goals, strayCats, cat: new Object3D() };
  let yaw = 0; // the camera looks along -z at yaw 0
  const camera = { position: { x: 0, z: 5 }, getWorldDirection: (v) => v.set(-Math.sin(yaw), 0, -Math.cos(yaw)) };
  const player = { viewYaw: () => yaw, setViewYaw: (y) => { yaw = y; } };
  return { s, near, far, goals, camera, player, state: { walks: { neighborhood: 1 } }, yaw: () => yaw };
}

describe('the greet-cats cue', () => {
  it('rings the nearest ungreeted cat, shows its dot and moves on when it is greeted', () => {
    const w = world();
    const cue = createGreetCue(w.s, w);
    cue.update(0.1);
    expect(cue.dot).toBe(w.near.group.position);
    expect(w.near.group.children).toContain(cue.ring());
    w.near.greeted = true;
    cue.update(0.1);
    expect(cue.dot).toBe(w.far.group.position);
    expect(w.near.group.children.length).toBe(0);
    cue.dispose();
    expect(w.far.group.children.length).toBe(0);
  });
  it('is quiet while another goal is the one on show', () => {
    const w = world(['collect', 'greet-cats']);
    const cue = createGreetCue(w.s, w);
    cue.update(0.1);
    expect(cue.dot).toBe(null);
    w.goals.goals[0].done = true;
    cue.update(0.1);
    expect(cue.dot).not.toBe(null);
  });
  it('turns the view once to a cat out of the picture, and not while the child is turning it', () => {
    const w = world();
    w.near.group.position.set(-30, 0, 5); // beside the camera's line of sight
    w.camera.position = { x: 0, z: 5 };
    const cue = createGreetCue(w.s, w);
    let y = 0;
    for (let t = 0; t < CUE_TURN_AFTER_S + 2; t += 0.5) { y += 0.05; w.player.setViewYaw(y); cue.update(0.5); } // dragging all the time
    expect(cue.turned()).toBe(false);
    for (let t = 0; t < CUE_TURN_AFTER_S + 3; t += 0.5) cue.update(0.5);
    expect(cue.turned()).toBe(true);
    const after = w.yaw();
    for (let t = 0; t < 30; t += 0.5) cue.update(0.5);
    expect(w.yaw()).toBe(after); // once only
  });
});

describe('who sees one goal at a time', () => {
  it('a new player (fewer than 3 walks finished) does; an older one gets no cue and the full list', () => {
    const w = world();
    const cls = new Set();
    globalThis.document = { getElementById: (id) => (id === 'hud-goals' ? { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } } : null) };
    expect(createGreetCue(w.s, w)).not.toBe(null);
    expect(cls.has('one')).toBe(true);
    w.state.walks = { neighborhood: 2, park: 1 };
    expect(createGreetCue(w.s, w)).toBe(null);
    expect(cls.has('one')).toBe(false);
    w.s.goals = null; w.state.walks = {};
    expect(createGreetCue(w.s, w)).toBe(null);
    delete globalThis.document;
  });
});

describe('the corner map and the walk end', () => {
  it('the cue dot is the map guide marker until the goal is done; the guided walk keeps its own', () => {
    const frame = readSource('src/boot/walkframe.js');
    const line = /mapFrame\.guide = ([^;]+);/.exec(frame)[1];
    const guideOf = new Function('session', `return ${line};`);
    const w = world();
    const cue = createGreetCue(w.s, w);
    const guide = () => guideOf({ greetCue: cue });
    const kinds = () => mapMarkers({ race: null, quest: null, scenics: [], visitedScenics: new Set(), remotes: [], guide: guide() }).map((m) => [m.kind, m.x, m.z]);
    cue.update(0.1);
    expect(kinds()).toEqual([['guide', 0, -20]]);
    w.near.greeted = true;
    cue.update(0.1);
    expect(kinds()).toEqual([['guide', 40, 40]]);
    w.goals.goals[0].done = true;
    cue.update(0.1);
    expect(kinds()).toEqual([]);
    const stray = { group: { position: { x: 1, z: 2 } } };
    expect(guideOf({ greetCue: { dot: { x: 9, z: 9 } }, lesson: { open: true, tutorial: { step: 4 }, stray } })).toBe(stray.group.position);
    expect(guideOf({ greetCue: null })).toBe(null); // a later walk
  });
  it('walk end disposes the cue and clears it', () => {
    const w = world();
    const cue = createGreetCue(w.s, w);
    cue.update(0.1);
    const stub = () => new Proxy(function () {}, { get: (_t, k) => (k === 'then' || k === Symbol.iterator ? undefined : stub()), apply: () => stub() });
    const session = new Proxy({ greetCue: cue, scene: new Object3D(), net: null, netOffs: [], cat: w.s.cat, clanBuddy: null }, { get: (t, k) => (k in t ? t[k] : stub()) });
    const { freeWalk } = createWalkTeardown({ renderer: null, camera: stub(), composerRig: stub(), player: stub(), hud: stub(), touchUI: stub(), audio: stub(), music: stub(), album: null, denShop: null, sessionStore: stub(), clearPendingRoom: () => {} });
    freeWalk(session);
    expect(w.near.group.children).toEqual([]);
    expect(cue.dot).toBe(null);
    expect(session.greetCue).toBe(null);
  });
});

describe('the one-goal walks are wired into the live game', () => {
  it('walkstart makes the cue (which sets the HUD), the frame ticks it', () => {
    expect(readSource('src/game/walkstart.js')).toMatch(/createGreetCue\(session, \{ camera, player, state \}\)/);
    expect(readSource('src/game/walkscene.js')).toMatch(/createGreetCue/);
    expect(readSource('src/boot/walkframe.js')).toMatch(/session\.greetCue\?\.update\(dt\)/);
  });
});
