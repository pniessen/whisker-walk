// The place stories' cue marks (src/placestory/cuestory.js, the cue() of the Market, the Seaside, the Long Dry and Mochi): what the open step wants,
// how the engine opens, answers and closes a step, and that with the flag off nothing is drawn.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { Scene, PerspectiveCamera } from 'three';
import { setCuesForced } from '../src/cues.js';
import { createStoryCues } from '../src/placestory/cuestory.js';
import { HEAD_AT, WAITS } from '../src/cueladder.js';
import { createPlaceStory } from '../src/placestory/host.js';
import { marketCue } from '../src/placestory/market/cue.js';
import { mochiCue } from '../src/placestory/mochi/cue.js';
import { readState } from '../src/placestory/market/rules.js';
import { BOY, HOMES } from '../src/placestory/market/layout.js';

afterEach(() => { setCuesForced(null); delete globalThis.document; });
// a canvas that draws nothing: the Twinkle's texture (the pictures cover how it looks)
const noCanvas = () => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
};

const fakeHost = () => {
  const bursts = [];
  const session = { fx: { burst: (...a) => bursts.push(a) }, cuePin: null, cueAsk: null, notice: null };
  const scene = new Scene();
  return { bursts, session, scene, host: { place: 'market', session, scene, ground: { y: () => 0 }, cat: { position: { x: 0, y: 0, z: 0 } }, reducedMotion: true, walk: {} } };
};

describe('the Market cue', () => {
  const start = readState({ step: 0, flags: 0, slot: [] });
  it('the first step: the button to take, the boy who wants it', () => {
    const c = marketCue(start, { x: 0, z: 0 });
    expect(c.take).toEqual([HOMES.button]);
    expect(c.caller).toEqual(BOY);
  });
  it('with the button in her mouth the goal is a stall that will swap it', () => {
    const c = marketCue({ ...start, mouth: 'button' }, { x: 0, z: 0 });
    expect(c.goal).toBeTruthy();
    expect(c.key).not.toBe(marketCue(start, { x: 0, z: 0 }).key);
  });
  it('is over once the flag is home', () => {
    expect(marketCue({ ...start, flags: 16 }, { x: 0, z: 0 })).toBeNull();
  });
});

describe('the Mochi cue', () => {
  it('calls her to the gate until greeted, and sends her to the find', () => {
    const k = { position: { x: 1, z: 2 } };
    expect(mochiCue(k, 'gate', false, { x: 3, z: 0 }, null).caller).toEqual({ x: 1, z: 2 });
    expect(mochiCue(k, 'gate', true, { x: 3, z: 0 }, null)).toBeNull();
    expect(mochiCue(k, 'look', true, null, { x: 9, z: 9 }).take).toEqual([{ x: 9, z: 9 }]);
    expect(mochiCue(null, 'gate', false, { x: 3, z: 0 }, null)).toBeNull();
    const ask = { n: 2, at: { x: 4, z: 5 } }; // after a Hush show: a Twinkle on the next prey, and none once it is made
    expect(mochiCue(k, 'follow', true, null, null, ask)).toEqual({ key: 'hush2', cueText: 'Creep up softly on the little creature Mochi is watching', take: [{ x: 4, z: 5 }], beat: false });
    expect(mochiCue(k, 'follow', true, null, null, null)).toBeNull();
  });
});

describe('the story cue engine', () => {
  it('opens a step: a Twinkle on what to take, Call rings, the map pin; the ask brings the Pillar; a new step answers with a burst', () => {
    noCanvas();
    const { host, session, scene, bursts } = fakeHost();
    const eng = createStoryCues(host);
    const cat = { x: 0, z: 0 };
    const a = { key: 'a', goal: { x: 30, z: 0 }, caller: { x: 30, z: 0 }, take: [{ x: 5, z: 5 }] };
    eng.update(0.1, cat, a);
    expect(eng.open).toBe('a');
    expect(session.cuePin).toBeTruthy();
    expect(scene.getObjectByName('cue:twinkle')).toBeTruthy();
    expect(scene.getObjectByName('cue:pillar')).toBeFalsy();
    session.cueAsk();
    expect(scene.getObjectByName('cue:pillar')).toBeTruthy();
    eng.update(0.1, cat, { key: 'b', goal: { x: 0, z: 40 } });
    expect(bursts.length).toBe(2); // white and pink, never gold
    expect(scene.getObjectByName('cue:twinkle')).toBeFalsy();
    eng.update(0.1, cat, null);
    expect(session.cuePin).toBeNull();
    eng.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('a camera beat cut short (a second cat joins: no cue) lets go of the cat (review 2026-12-09)', () => {
    noCanvas();
    const { host, session } = fakeHost();
    host.walk = { camera: new PerspectiveCamera() };
    const eng = createStoryCues(host);
    const c = { key: 'a', goal: { x: 40, z: 0 } };
    for (let i = 0; i < 50 && !session.glimpseHold; i++) eng.update(0.1, { x: 0, z: 0 }, c);
    expect(session.glimpseHold).toBe(true); // the beat holds her while the camera looks at the goal
    eng.update(0.1, { x: 0, z: 0 }, null); // the host passes no cue while a second cat is in (afterCamera does not run)
    expect(session.glimpseHold).toBe(false);
    eng.dispose();
  });
  it('a camera beat holds 1.5 s on the goal after getting there', () => {
    noCanvas();
    const { host, session } = fakeHost();
    host.walk = { camera: new PerspectiveCamera() };
    const eng = createStoryCues(host);
    const c = { key: 'a', goal: { x: 40, z: 0 } };
    for (let i = 0; i < 50 && !session.glimpseHold; i++) eng.update(0.1, { x: 0, z: 0 }, c);
    for (let i = 0; i < 34; i++) eng.afterCamera(0.1); // (reduced motion in this host) 2 s there, then 1.4 s of the hold
    expect(session.glimpseHold).toBe(true);
    for (let i = 0; i < 2; i++) eng.afterCamera(0.1);
    expect(session.glimpseHold).toBe(false);
    eng.dispose();
  });
  const starsIn = (scene) => scene.children.filter((o) => o.name === 'cue:twinkle');
  it('the same take list, fresh each frame, keeps the same stars; they appear and go with the list', () => {
    noCanvas();
    const { host, scene } = fakeHost();
    const eng = createStoryCues(host);
    const duck = { x: 8, z: 2, id: 'duck' };
    const take = () => [{ x: 5.25, z: 5.5 }, { ...duck }, { x: 1.5, z: 9, level: 3 }];
    const step = (list) => eng.update(0.1, { x: 0, z: 0 }, { key: 'a', take: list });
    step(take());
    const first = starsIn(scene);
    expect(first).toHaveLength(3);
    for (let i = 0; i < 5; i++) step(take());
    expect(starsIn(scene)).toEqual(first);
    first.forEach((s, i) => expect(starsIn(scene)[i]).toBe(s));
    duck.x = 12; // a thing adrift keeps its star
    step([{ x: 5.27, z: 5.5 }, { ...duck }]); // (and a spot that has hardly moved keeps its own)
    expect(starsIn(scene)).toEqual(first.slice(0, 2));
    expect(starsIn(scene)[0]).toBe(first[0]);
    expect(first[1].position.x).toBe(12);
    step([{ x: 5.25, z: 5.5 }, { ...duck }, { x: 20, z: 20 }]);
    expect(starsIn(scene)).toHaveLength(3);
    expect(starsIn(scene)[2].position.x).toBe(20);
    step([]);
    expect(starsIn(scene)).toHaveLength(0);
    eng.dispose();
  });
  it('a story card on the page pauses the help clock; it is looked up once, and again only when it has left the page', () => {
    const { host, scene } = fakeHost();
    let card = null, looks = 0;
    globalThis.document = { querySelector: () => { looks++; return card; } };
    const eng = createStoryCues(host);
    const run = (n) => { for (let i = 0; i < n; i++) eng.update(1, { x: 0, z: 0 }, { key: 'a', goal: { x: 40, z: 0 } }); };
    card = { style: { display: 'block' }, isConnected: true };
    run(30);
    expect(looks).toBe(1);
    expect(scene.getObjectByName('cue:pillar')).toBeFalsy();
    card.isConnected = false; // replaced by a new card, still showing
    card = { style: { display: 'block' }, isConnected: true };
    run(30);
    expect(looks).toBe(2);
    expect(scene.getObjectByName('cue:pillar')).toBeFalsy();
    card.style.display = 'none'; // closed
    run(22);
    expect(looks).toBe(2);
    expect(scene.getObjectByName('cue:pillar')).toBeTruthy();
    eng.dispose();
  });
  it('the device\'s reduce-motion setting stills the pin and the Twinkle with the in-game switch off', () => {
    noCanvas();
    for (const os of [true, false]) {
      globalThis.matchMedia = (q) => ({ matches: os && q === '(prefers-reduced-motion: reduce)' });
      const { host, session, scene } = fakeHost();
      host.reducedMotion = false;
      const eng = createStoryCues(host);
      const c = { key: 'a', goal: { x: 40, z: 0 }, take: [{ x: 5, z: 5 }] };
      eng.update(0.1, { x: 0, z: 0 }, c);
      const star = scene.getObjectByName('cue:twinkle'), s0 = star.scale.x;
      eng.update(0.4, { x: 0, z: 0 }, c);
      expect(session.cuePin.still).toBe(os);
      expect(star.scale.x === s0).toBe(os);
      eng.dispose();
    }
    delete globalThis.matchMedia;
  });
  it('the Pillar comes by itself after 20 s without progress', () => {
    const { host, scene } = fakeHost();
    const eng = createStoryCues(host);
    const c = { key: 'a', goal: { x: 40, z: 0 } };
    for (let i = 0; i < 22; i++) eng.update(1, { x: 0, z: 0 }, c);
    expect(scene.getObjectByName('cue:pillar')).toBeTruthy();
    eng.dispose();
  });
  it('a goal that walks away does not restart the help clock: the head turn, then the Pillar (review 2026-12-09, finding 7)', () => {
    const { host, session, scene } = fakeHost();
    const eng = createStoryCues(host);
    let x = 40;
    const walkOn = (seconds) => { for (let i = 0; i < seconds; i++) eng.update(1, { x: 0, z: 0 }, { key: 'a', goal: { x: (x += 3), z: 0 } }); };
    walkOn(HEAD_AT.story + 2);
    expect(session.notice).toBeTruthy(); // her cat looks at the goal
    expect(session.cuePin.x).toBe(x); // and the map pin went with it
    walkOn(WAITS.story - HEAD_AT.story);
    expect(scene.getObjectByName('cue:pillar')).toBeTruthy();
    eng.dispose();
  });
});

describe('a mid-story throw (review 2026-12-10, finding 8)', () => {
  it('takes every cue mark down, the Call rings too, and is noted once; the engine draws nothing after it', () => {
    noCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { host, session, scene } = fakeHost();
    const eng = createStoryCues(host);
    const cat = { x: 0, z: 0 };
    const ok = { key: 'a', goal: { x: 40, z: 0 }, caller: { x: 30, z: 0 }, take: [{ x: 5, z: 5 }] };
    eng.update(0.1, cat, ok);
    expect(scene.getObjectByName('cue:rings').visible).toBe(true); // a character calls her: the rings are up
    expect(scene.getObjectByName('cue:twinkle')).toBeTruthy();
    const bad = { key: 'a', goal: { x: 40, z: 0 }, caller: { x: 30, z: 0 } };
    Object.defineProperty(bad, 'take', { get() { throw new Error('a take that cannot be read'); } }); // the step's cue throws as it is read
    eng.update(0.1, cat, bad);
    expect(session.cuePin ?? null).toBeNull();
    expect(scene.getObjectByName('cue:rings').visible).toBe(false);
    expect(scene.getObjectByName('cue:twinkle')).toBeFalsy();
    eng.update(0.1, cat, ok); // the engine is off for the rest of the story
    expect(scene.getObjectByName('cue:rings').visible).toBe(false);
    expect(scene.getObjectByName('cue:twinkle')).toBeFalsy();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
    eng.dispose();
  });
});

describe('the story host', () => {
  it('a cue mark that cannot be built is noted and left out; the story runs on', () => {
    const notes = [], boom = new Error('no marks');
    let updates = 0, disposed = 0;
    const story = { start: () => ({ update: () => { updates++; }, dispose: () => { disposed++; } }) };
    const api = createPlaceStory(story, {
      place: 'market', session: { cat: { position: { x: 0, y: 0, z: 0 } } }, resumed: false, note: (where, err) => notes.push([where, err]),
      walk: { scene: new Scene(), areaData: {}, progression: { state: { placeStories: {} } }, hud: {} },
      cues: { createStoryCues: () => { throw boom; } },
    });
    expect(api).toBeTruthy();
    api.update(0.1, 0, { x: 0, y: 0, z: 0 });
    api.afterCamera(0.1);
    expect([updates, disposed, api.cueOpen()]).toEqual([1, 0, false]);
    expect(notes).toEqual([['area', boom]]);
    api.dispose();
    expect(disposed).toBe(1);
  });
});

describe('the step\'s words stay up until the step is over (play-test 2026-12-22)', () => {
  const words = () => globalThis.document.getElementById('hud').children.filter((c) => c.id === 'hud-story-cue');
  const page = () => {
    const mk = () => { const el = { children: [], classList: { add() {}, remove() {} }, style: {}, offsetWidth: 0, remove() { this.gone = true; if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }, appendChild(c) { c.parent = this; this.children.push(c); } }; return el; };
    const hud = Object.assign(mk(), { id: 'hud' });
    const head = mk();
    globalThis.document = { getElementById: (id) => (id === 'hud' ? hud : null), createElement: () => mk(), head, documentElement: head, querySelector: () => null };
  };
  it('shows the words when a step opens close by (no camera look), and keeps them while she waits', () => {
    page();
    const { host } = fakeHost();
    const eng = createStoryCues(host);
    const cat = { x: 0, z: 0 };
    for (let i = 0; i < 40; i++) eng.update(1, cat, { key: 'a', goal: { x: 3, z: 0 }, cueText: 'The Gate seat, up on the wall' }); // 3 m: no camera look
    expect(words()).toHaveLength(1);
    expect(words()[0].textContent).toBe('The Gate seat, up on the wall');
    eng.dispose();
  });
  it('keeps the line out of sight while a story card is open, and shows it again when the card is shut', () => {
    page();
    const card = { style: { display: 'none' }, isConnected: true };
    globalThis.document.querySelector = (q) => (q === '[data-story-card]' ? card : null);
    const { host } = fakeHost();
    const eng = createStoryCues(host);
    const cat = { x: 0, z: 0 };
    const cue = { key: 'a', goal: { x: 30, z: 0 }, cueText: 'Walk up the ramp' };
    for (let i = 0; i < 40; i++) eng.update(1, cat, cue);
    expect(words()).toHaveLength(1);
    expect(words()[0].style.visibility).toBe('');
    card.style.display = 'block'; // a story card opens over the line
    eng.update(0.1, cat, cue);
    expect(words()[0].style.visibility).toBe('hidden');
    card.style.display = 'none';
    eng.update(0.1, cat, cue);
    expect(words()[0].style.visibility).toBe('');
    eng.dispose();
  });
  it('story first: no story line while a light job is open (its card says what to do), back when the job is done or left', () => {
    page();
    const { host, session } = fakeHost();
    const eng = createStoryCues(host);
    const cat = { x: 0, z: 0 };
    const cue = { key: 'a', goal: { x: 30, z: 0 }, cueText: "Walk up the ramp onto the ship's deck" };
    session.job = { active: true }; // the job opens before the line was ever shown
    for (let i = 0; i < 40; i++) eng.update(1, cat, cue);
    expect(words().filter((w) => w.style.visibility !== 'hidden')).toHaveLength(0);
    session.job = { active: false }; // done or left
    eng.update(0.1, cat, cue);
    expect(words()).toHaveLength(1);
    expect(words()[0].style.visibility).not.toBe('hidden');
    session.job = { active: true }; // a second job opens over the shown line
    eng.update(0.1, cat, cue);
    expect(words()[0].style.visibility).toBe('hidden');
    eng.dispose();
  });
  it('swaps the words for the next step (as when the game takes a step itself) and takes them down with the last', () => {
    page();
    const { host } = fakeHost();
    const eng = createStoryCues(host);
    const cat = { x: 0, z: 0 };
    eng.update(0.1, cat, { key: 'a', goal: { x: 3, z: 0 }, cueText: 'one' });
    eng.update(0.1, cat, { key: 'b', goal: { x: 3, z: 0 }, cueText: 'two' });
    expect(words().map((w) => w.textContent)).toEqual(['two']);
    eng.update(0.1, cat, null);
    expect(words()).toHaveLength(0);
    eng.dispose();
  });
});

describe('every open step marks its place (play-test 2026-12-22)', () => {
  const ringsIn = (scene) => scene.getObjectByName('cue:rings');
  it('with no one calling, the Call rings stand on the goal, and go when she is on it', () => {
    noCanvas();
    const { host, scene } = fakeHost();
    const eng = createStoryCues(host);
    eng.update(0.1, { x: 0, z: 0 }, { key: 'a', goal: { x: 6, z: 0 } });
    expect(ringsIn(scene).visible).toBe(true);
    expect(ringsIn(scene).position.x).toBe(6);
    host.cat.position = { x: 5.5, y: 0, z: 0 };
    eng.update(0.1, { x: 5.5, z: 0 }, { key: 'a', goal: { x: 6, z: 0 } });
    expect(ringsIn(scene).visible).toBe(false);
    eng.dispose();
  });
  it('the Pillar still shows when she is stuck a few metres from the goal', () => {
    noCanvas();
    const { host, session, scene } = fakeHost();
    const eng = createStoryCues(host);
    const c = { key: 'a', goal: { x: 5, z: 0 } };
    for (let t = 0; t < WAITS.story + 1; t += 0.5) eng.update(0.5, { x: 0, z: 0 }, c);
    session.cueAsk?.();
    const col = scene.getObjectByName('cue:pillar');
    expect(col).toBeTruthy();
    expect(col.visible).toBe(true);
    eng.dispose();
  });
  it('a way-point leads first: the pin and the rings go to it, then on to the goal; the answer is at the goal', () => {
    noCanvas();
    const { host, session, scene, bursts } = fakeHost();
    const eng = createStoryCues(host);
    const c = { key: 'a', goal: { x: 40, z: 0 }, via: { x: 10, z: 10 }, cueText: 'Cross the bridge to the gate.' };
    eng.update(0.1, { x: 0, z: 0 }, c);
    expect(session.cuePin).toMatchObject({ x: 10, z: 10 });
    expect(ringsIn(scene).position.x).toBe(10);
    eng.update(0.1, { x: 9, z: 9 }, c);
    expect(session.cuePin).toMatchObject({ x: 40, z: 0 });
    expect(ringsIn(scene).position.x).toBe(40);
    eng.update(0.1, { x: 0, z: 0 }, c); // (a way-point passed stays passed)
    expect(session.cuePin).toMatchObject({ x: 40, z: 0 });
    eng.update(0.1, { x: 39, z: 0 }, { key: 'b', goal: { x: 0, z: 40 }, via: [{ x: 20, z: 0 }, { x: 0, z: 20 }] });
    expect(bursts.length).toBe(2);
    expect(bursts[0][0]).toMatchObject({ x: 40 });
    expect(session.cuePin).toMatchObject({ x: 20, z: 0 });
    eng.dispose();
  });
});
