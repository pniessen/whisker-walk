// "Where Does the Supper Go?" (src/placestory/docks/), played through on a real walk: the tail, the old cat, fishing from the punt,
// the ending and the punt that is hers; picked up again, rooms, jobs, a second cat, no way to get stuck, and what it draws.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { placeStoryCard, STORY_CARDS } from '../src/placestory/cards.js';
import { storyPagesHtml } from '../src/journal.js';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { coop } from '../src/coopseam.js';
import { snapshotWalk } from '../src/game/walkresume.js';
import * as L from '../src/placestory/docks/layout.js';
import { FLAG } from '../src/placestory/docks/rules.js';
import { createFraming, FRAME } from '../src/placestory/docks/frame.js';
import { behindYaw, wrapPi } from '../src/traversal.js';
import { bannedIn } from './helpers/offwords.js';

const DT = 1 / 20;
const FAR = { x: -30, z: 30 };
const CROSS_S = 4.4 / L.PUNT.speed;

beforeAll(async () => {
  await areas.ensureAll(['docks']);
  await loadPlaceStory('docks', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); globalThis.innerWidth = 375; globalThis.innerHeight = 812; });
afterEach(() => { delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; coop.two = false; });

const atHome = (save = () => {}) => walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('docks'); save(p); } });
const withRecord = (rec) => atHome((p) => { p.state.placeStories = { docks: { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0], ...rec } }; });

function bot(h, opts = {}) {
  h.w.startWalk({ areaOverride: 'docks', ...opts });
  const session = h.getSession();
  const prompts = [];
  let yaw = 0;
  const eyes = { perchY: 0, speed: 0, halt() {}, viewYaw: () => yaw, setViewYaw: (v) => { yaw = v; }, forward: () => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)) };
  // the player the walk gave the story, and the same one for the interactions
  const player = session.story ? Object.assign(session.story.host.walk.player, eyes) : { ...eyes };
  Object.assign(player, { stalking: false, zooming: false, inWater: false, swimming: false, inputActive: false, canFloat: false, pounce() {} });
  const common = {
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, chime() {}, purr() {} }, catVoice() {}, petNameFor: () => 'x',
  };
  const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
  const acts = createInteractActions({ getSession: () => session, ...common });
  if (session.strayCats) session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.gnome = null;
  session.secrets.list.length = 0;
  if (!opts.resume) session.cat.position.set(FAR.x, 0, FAR.z);
  let t = 0;
  const frames = (seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      session.story?.update(DT, t, session.cat.position);
      session.fair?.late?.(DT, t, { cat: session.cat, player, session });
    }
  };
  const go = (p, s = DT) => { session.perched = null; player.perchY = 0; session.cat.position.set(p.x, 0, p.z); frames(s); };
  const line = () => { api.updateInteractions(session); return session.prompt?.kind === 'story' ? prompts.at(-1) : null; };
  const land = () => { for (let i = 0; i < 90 && session.leaping; i++) frames(); }; // she leaps in and out of the punt (game/rideleap.js)
  const press = (expected) => { expect(line()).toBe(expected); api.handleInteract(session); frames(); land(); };
  const rec = () => h.progression.state.placeStories?.docks ?? { step: 0, done: 0, flags: 0, keeps: 0, slot: [0] };
  const obj = (name) => session.scene.getObjectByName(`dockStory:${name}`);
  const look = (x, z) => { yaw = Math.atan2(-x, -z); };
  const aboard = () => obj('punt').userData.aboard;
  const dry = (p) => Math.abs(p.z) >= 4 || Math.abs(p.x) <= 2.5;
  return { h, session, player, frames, go, line, press, rec, obj, look, aboard, dry, acts, api, yaw: () => yaw, paw: () => { acts.doPounceOrClimb(); frames(); land(); }, end: () => h.w.endWalk() };
}

const behind = (b) => {
  const grey = b.obj('grey');
  const i = Math.min(grey.userData.passed, 2);
  const corner = L.PATH.find((p) => p.look === i), c = L.COVERS[i];
  const dx = c.x - corner.x, dz = c.z - corner.z, d = Math.hypot(dx, dz);
  return { x: c.x + (dx / d) * 0.9, z: c.z + (dz / d) * 0.9 };
};
function tail(b) {
  b.go({ x: L.PLATE.x + 3, z: L.PLATE.z });
  for (let s = 0; s < 120 && b.obj('grey').userData.mode !== 'there'; s++) b.go(behind(b), 1);
  expect(b.rec().step).toBe(0); // (not until she comes up to it)
  b.go({ x: L.OLD.x - 4, z: L.OLD.z - 1 });
  expect(b.rec().step).toBe(1);
}
function oldCat(b) {
  b.go(L.SIT, 7);
  expect(b.rec().step).toBe(2);
  b.frames(4); // the gull
}
const north = L.MOORINGS.north.land, south = L.MOORINGS.south.land;
function board(b) {
  b.press('E — climb into the punt');
  expect(b.aboard()).toBe(true);
}
// wait until a thing is where a push now will meet it, then push
function fishFor(b, kind, to) {
  const thing = b.obj(kind);
  const at = L.MOORINGS[to === 'south' ? 'north' : 'south'];
  const lane = (to === 'south' ? -1 : 1) * L.THINGS[kind].lane;
  const due = Math.abs(at.z - lane) / L.PUNT.speed;
  for (let s = 0; s < 60 / DT; s++) {
    b.frames();
    const eta = (L.STEPS_X - thing.position.x) / L.THINGS[kind].speed;
    if (thing.visible && eta > 0 && eta <= due) break;
  }
  b.press(`E — push off to ${L.MOORINGS[to].name}`);
  b.frames(CROSS_S + 0.3);
}
const give = (b) => { b.go({ x: L.OLD.x - 1.2, z: L.OLD.z }); b.press('E — give the old cat her things'); };

describe('keeping the grey cat framed', () => {
  const viewer = () => {
    const v = { yaw: 0, input: null, inputActive: false, stick: { x: 0, z: -1 } };
    v.viewYaw = () => v.yaw;
    v.setViewYaw = (y) => { v.yaw = y; };
    v.setInputYaw = (y) => { v.input = y; };
    v.stickInput = (out) => Object.assign(out, v.stick);
    return v;
  };
  const her = { x: 0, z: 0 }, east = { x: 8, z: 0 };
  const run = (f, secs, cat = east) => { for (let s = 0; s < secs; s += DT) f.step(DT, her, cat); };

  it('turns gently until the cat is just inside the edge, and never when it is already in view', () => {
    const v = viewer(), f = createFraming(v);
    f.step(DT, her, east);
    expect(Math.abs(v.yaw)).toBeLessThanOrEqual(FRAME.max * DT + 1e-9);
    run(f, 8);
    expect(Math.abs(wrapPi(behindYaw(1, 0) - v.yaw))).toBeCloseTo(FRAME.edge, 1);
    const seen = v.yaw;
    run(f, 2);
    expect(v.yaw).toBeCloseTo(seen, 2);
  });
  it('a push already held keeps its direction; let go or swung, the stick is by the view again', () => {
    const v = viewer(), f = createFraming(v);
    v.inputActive = true;
    run(f, 1);
    expect(v.input).toBe(0);
    expect(v.yaw).not.toBe(0);
    v.stick = { x: 1, z: 0 };
    run(f, DT * 2);
    expect(v.input).not.toBe(0); // (a new push: held from where she looks now)
    v.inputActive = false;
    run(f, DT * 2);
    expect(v.input).toBeNull();
    v.inputActive = true;
    run(f, 0.5);
    f.release();
    expect(v.input).toBeNull();
  });
  it('rests when she turns the view herself, and does nothing under reduced motion or with no cat to watch', () => {
    const v = viewer(), f = createFraming(v);
    run(f, 0.5);
    v.yaw = 2;
    run(f, FRAME.rest - 0.2);
    expect(v.yaw).toBe(2);
    run(f, 1);
    expect(v.yaw).not.toBe(2);
    const w = viewer();
    run(createFraming(w, true), 2);
    run(createFraming(w), 2, null);
    expect(w.yaw).toBe(0);
  });
});

describe('Where Does the Supper Go?, played through', () => {
  it('is the tail, the old cat, the punt and the supper, and the punt and the scarf are hers', () => {
    const h = atHome();
    const b = bot(h);
    expect(b.session.story).toBeTruthy();
    // no punt before the old cat has asked for her things
    b.go(north);
    expect(b.line()).toBeNull();
    tail(b);
    b.go(north);
    expect(b.line()).toBeNull();
    expect(b.obj('grey').visible).toBe(false);
    // moving too soon: nothing yet
    b.go(L.SIT, 2);
    b.go({ x: L.SIT.x - 0.3, z: L.SIT.z }, 1);
    expect(b.rec().step).toBe(1);
    oldCat(b);
    b.go(north);
    board(b);
    // the camera turns 36 degrees upstream in portrait
    expect(b.yaw()).toBeCloseTo(Math.PI / 5, 5);
    expect(b.player.perchY).toBeGreaterThan(0);
    fishFor(b, 'blanket', 'south');
    expect(b.rec().flags & FLAG.BLANKET).toBe(FLAG.BLANKET);
    expect(b.yaw()).toBeCloseTo(Math.PI - Math.PI / 5, 5);
    fishFor(b, 'supper', 'north');
    expect(b.rec()).toMatchObject({ step: 3, done: 0 });
    b.paw();
    expect(b.aboard()).toBe(false);
    expect(b.dry(b.session.cat.position)).toBe(true);
    give(b);
    expect(b.rec()).toMatchObject({ step: 4, done: 1, keeps: 1 });
    expect(b.rec().flags & FLAG.PUNT).toBe(FLAG.PUNT);
    const state = h.progression.state;
    expect(state.unlocked.accessories).toContain('sailorneckscarf');
    expect(CATALOG.accessories.sailorneckscarf).toMatchObject({ slot: 'neck', prize: true, story: 'docks' });
    expect(storyPagesHtml(state.placeStories)).toContain('Where Does the Supper Go?');
    expect(Object.keys(state.placeStories.docks).sort()).toEqual(['best', 'done', 'flags', 'keeps', 'slot', 'step', 'time']);
    expect(sanitizeSave(state).placeStories.docks).toEqual(state.placeStories.docks);
    b.end();

    // a later walk: the punt at the north steps, the other steps, the barge and what washed up
    const c = bot(h);
    c.go(north);
    board(c);
    c.look(0, -1);
    c.press(`E — push off to ${L.MOORINGS.south.name}`);
    c.frames(CROSS_S + 0.2);
    c.look(0, -1);
    c.press('E — hop ashore');
    expect(c.session.cat.position.z).toBeCloseTo(south.z, 5);
    c.go(south);
    board(c);
    c.look(-1, 0.3);
    c.press('E — push off to the old barge');
    c.frames(9);
    expect(c.obj('punt').userData.at).toBe('barge');
    expect(c.obj('find').visible).toBe(true);
    c.paw();
    expect(c.aboard()).toBe(true); // never into the canal
    c.look(-1, 0);
    c.press('E — see what washed up');
    c.look(1, 0.3);
    c.press(`E — push off to ${L.MOORINGS.north.name}`);
    c.frames(9);
    c.paw();
    expect(c.dry(c.session.cat.position)).toBe(true);
    c.end();
  }, 120_000);

  it('never in a room; a second cat on screen sets her ashore and the punt is not offered', () => {
    const h = withRecord({ step: 4, done: 1, flags: 7, keeps: 1 });
    const room = bot(h, { roomSeed: 99 });
    expect(room.session.story).toBeNull();
    expect(room.obj('punt')).toBeUndefined();
    room.end();
    const b = bot(h);
    b.go(north);
    board(b);
    b.look(0, -1);
    b.press(`E — push off to ${L.MOORINGS.south.name}`);
    coop.two = true;
    b.frames(0.2);
    expect(b.aboard()).toBe(false);
    expect(b.player.perchY).toBe(0);
    expect(b.dry(b.session.cat.position)).toBe(true);
    b.go(north);
    expect(b.line()).toBeNull();
    coop.two = false;
    b.go(south);
    board(b); // (it finished its way across)
    b.end();
    expect(b.player.perchY).toBe(0);
    expect(b.session.perched).toBeNull();
  }, 60_000);

  it('a walk picked up again never leaves the punt out of reach, and keeps the tail’s corner and a catch', () => {
    let h = atHome();
    let b = bot(h);
    b.go({ x: L.PLATE.x + 3, z: L.PLATE.z });
    for (let s = 0; s < 60 && (b.rec().slot[0] ?? 0) < 1; s++) b.go(behind(b), 1);
    expect(b.rec().slot[0]).toBe(1);
    const note = (bb, at) => { bb.session.cat.position.set(at.x, 0, at.z); return snapshotWalk(bb.session, { yaw: 0, now: Date.now() }); };
    let saved = note(b, FAR);
    b.end();
    b = bot(h, { resume: saved });
    expect(b.obj('grey').userData.passed).toBe(1);
    b.end();
    h = withRecord({ step: 2, flags: FLAG.BLANKET });
    b = bot(h);
    saved = note(b, south);
    b.end();
    b = bot(h, { resume: saved });
    b.session.cat.position.set(south.x, 0, south.z); // (where the note puts her)
    b.frames(0.2);
    expect(b.obj('punt').userData.at).toBe('south');
    board(b);
    fishFor(b, 'supper', 'north');
    expect(b.rec().step).toBe(3);
    b.end();
    // a fresh walk: the north steps again
    b = bot(h);
    b.go(south, 0.2);
    expect(b.obj('punt').userData.at).toBe('north');
    b.end();
  }, 90_000);

  it('the steps are named by the compass, where north is -z', () => {
    for (const id of ['north', 'south']) expect(L.MOORINGS[id].name).toBe(L.MOORINGS[id].z < 0 ? 'the north steps' : 'the south steps');
  });

  it('keeps the grey cat in the picture as she follows, and leaves her own looking alone', () => {
    const b = bot(atHome());
    const grey = b.obj('grey');
    const off = () => Math.abs(wrapPi(behindYaw(grey.position.x - b.session.cat.position.x, grey.position.z - b.session.cat.position.z) - b.yaw()));
    b.go({ x: L.PLATE.x + 3, z: L.PLATE.z });
    b.frames(3);
    b.look(1, 0); // looking east as it sets off west
    for (let s = 0; s < 8; s++) b.go({ x: L.PLATE.x + 3, z: L.PLATE.z }, 1);
    expect(off()).toBeLessThanOrEqual(FRAME.edge + 0.15);
    b.look(0, 1); // she looks away: it is left alone for a while
    const mine = b.yaw();
    b.frames(1);
    expect(b.yaw()).toBe(mine);
    b.end();
  }, 60_000);

  it('after three misses the things drift more slowly, and come round again', () => {
    const h = withRecord({ step: 2 });
    const b = bot(h);
    b.go(north);
    board(b);
    const thing = b.obj('blanket');
    const speed = () => { const x = thing.position.x; b.frames(1); return thing.position.x - x; };
    b.frames(1);
    expect(speed()).toBeCloseTo(L.THINGS.blanket.speed, 1);
    b.frames(62);
    while (thing.position.x > 24) b.frames(1);
    expect(speed()).toBeCloseTo(L.THINGS.blanket.speed * L.DRIFT.slow, 1);
    expect(b.rec().flags).toBe(0);
    b.end();
  }, 90_000);

  it('never drops her in the water or holds her fast, under random presses, looks, paws and shoves', () => {
    const h = withRecord({ step: 4, done: 1, flags: 7, keeps: 1 });
    const b = bot(h);
    let seed = 7;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const dryAt = (p) => Math.abs(p.z) >= 4;
    for (let i = 0; i < 5000; i++) {
      const r = rnd();
      if (r < 0.04) { if (b.line()) b.api.handleInteract(b.session); } else if (r < 0.06) b.acts.doPounceOrClimb();
      else if (r < 0.09) { const a = rnd() * Math.PI * 2; b.look(Math.sin(a), Math.cos(a)); }
      else if (r < 0.091) b.session.perched = null;
      else if (r < 0.095 && !b.aboard()) b.session.cat.position.set(L.STEPS_X, 0, rnd() < 0.5 ? 4.7 : -4.7);
      b.frames();
      if (b.aboard()) { expect(b.player.perchY).toBeGreaterThan(0); expect(dryAt(b.session.fair.groundSpot())).toBe(true); }
      else if (b.session.leaping) { expect(b.session.cat.position.y, `frame ${i}`).toBeGreaterThanOrEqual(-1e-9); expect(dryAt(b.session.fair.groundSpot())).toBe(true); expect(b.session.perched).toBeNull(); } // in the air: never saved over the water
      else { expect(b.player.perchY).toBe(0); expect(dryAt(b.session.cat.position), `frame ${i}`).toBe(true); expect(b.session.perched).toBeNull(); }
    }
    b.end();
    expect(b.session.fair.riding).toBeNull();
  }, 90_000);

  it('goes on beside a job, never taking her mouth', () => {
    const h = withRecord({ step: 2 });
    const b = bot(h);
    b.session.job = { active: true };
    b.go(north);
    board(b);
    fishFor(b, 'blanket', 'south');
    expect(b.rec().flags & FLAG.BLANKET).toBe(FLAG.BLANKET);
    expect(b.session.carry.mouth.held).toBeNull();
    expect(PLACE_STORIES.docks.quiet).toBeUndefined();
    b.session.job = null;
    b.end();
  }, 60_000);

  it('costs the Docks no more than the triangles to spare, at every part of the story', () => {
    const count = (b) => {
      let tris = 0;
      b.session.scene.traverseVisible((o) => {
        if (!o.isMesh) return;
        let mine = false;
        for (let p = o; p; p = p.parent) mine ||= p.name.startsWith('dockStory');
        if (mine) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      });
      return Math.round(tris);
    };
    const seen = {};
    for (const [what, rec] of [['tail', {}], ['old cat', { step: 1 }], ['fishing', { step: 2 }], ['after', { step: 4, done: 1, flags: 7, keeps: 1 }]]) {
      const b = bot(withRecord(rec));
      b.frames(1);
      seen[what] = count(b);
      expect(seen[what], what).toBeGreaterThan(300);
      expect(seen[what], what).toBeLessThanOrEqual(6200);
      b.end();
    }
    console.log('dock story triangles', seen);
  }, 90_000);

  it('tells nothing ahead, and names no series', () => {
    const row = PLACE_STORIES.docks;
    const card = placeStoryCard('docks', { placeStories: {} }, true);
    expect(card.lines).toEqual(['The supper plate by the market is nearly empty again. Someone very quiet comes for it.']);
    const texts = [card.title, ...card.lines, row.journal.title, row.wear[0].name];
    for (const rec of [{ step: 1, flags: 0 }, { step: 2, flags: 3 }]) texts.push(...STORY_CARDS.docks.soFar(rec), row.journal.line({ ...rec, done: 0 }));
    texts.push(row.journal.line({ step: 4, flags: 7, done: 1 }));
    expect(placeStoryCard('docks', { placeStories: { docks: { step: 4, done: 1 } } }, true)).toBeNull();
    for (const text of texts) { expect(bannedIn(text), text).toBeNull(); expect(text).not.toMatch(/\bkit\b/i); }
  });
});
