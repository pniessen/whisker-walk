// The Magpie's Stash (src/placestory/roofs/), played through by a bot on a real walk: the theft, both ways to the nest (with
// Long Leap and without), the windy walk, the bell sneak, the telescope and the weathercock, a walk picked up again, jobs
// beside it, the saved record and what it draws.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { diagnostics } from '../src/diagnostics.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { STORY_PLACE_IDS } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { storyPagesHtml } from '../src/journal.js';
import { writePlaceStory } from '../src/placestory/change.js';
import { phrase } from '../src/clanphrases.js';
import { coop } from '../src/coopseam.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { roofsArea } from '../src/world/roofsplan.js';
import * as S from '../src/placestory/roofs/spots.js';
import { FLAG, readState, waitsOf, released, storyDue, MOUTH } from '../src/placestory/roofs/rules.js';
import { LOOK, THEFT_S, WINDY_S } from '../src/placestory/roofs/index.js';
import { ALARM_S, SHOWN_S } from '../src/placestory/roofs/antics.js';
import { climbInReach } from '../src/game/tips.js';
import { createMagpie } from '../src/placestory/roofs/magpie.js';
import { MAGPIE_LINES } from '../src/placestory/roofs/words.js';

const DT = 1 / 20;
const AWAY = { x: 0, y: S.WAREHOUSE_Y, z: -30 };
// a walk picked up again, as walkresume.js's note hands it back
const RESUME = { seed: 9, stamp: 'walk-1', x: 4, z: 41, yaw: 0, startPoints: 0, discoveries: 0, greeted: 0, clanPaid: {}, carried: 0, collected: [], scenics: [], goals: [], paid: [], enemies: { scuffled: [], forgiven: [] }, tries: 1 };

beforeAll(async () => {
  await areas.ensureAll(['roofs']);
  await loadPlaceStory('roofs', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); });
let live = null;
afterEach(() => {
  // a hook that threw ends the story and is only noted: no walk here may have one
  const bad = diagnostics.entries().filter((e) => e.kind === 'area').map((e) => `${e.message} (${e.source}:${e.line})`);
  diagnostics.clear();
  live?.h.w.endWalk();
  live = null;
  delete globalThis.document;
  expect(bad).toEqual([]);
});

// The tabby she walks: Long Leap held on her record, its trial ready (her third star), or neither.
const catRecord = (p, { ready, held }) => {
  p.state.catStats.tabby = { grow: { speed: 0, agility: ready ? 1.5 : 0, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: held ? ['long-leap'] : [] };
};
const setUp = ({ held = false, ready = true, rec = null, jobDone = ready } = {}) => (p) => {
  if (jobDone) p.state.jobs = { last: {}, done: { 'roofs-long-leap': 1 }, album: {} }; // the Long Leap job is the story's front door (placestory/roofs/rules.js storyDue)
  p.setTutorialFirst('done');
  p.state.unlocked.areas.push('roofs');
  p.setArea('roofs');
  p.state.trialRule = 1;
  catRecord(p, { ready, held });
  if (rec) p.savePlaceStory((state) => writePlaceStory(state, 'roofs', rec));
};

function walk(opts = {}, start = {}) {
  const h = walkHarness({ save: setUp(opts) });
  return bot(h, start);
}

function bot(h, start = {}) {
  h.w.startWalk({ areaOverride: 'roofs', ...start });
  const session = h.getSession();
  const prompts = [];
  const paid = [];
  const player = {
    speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false,
    forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {},
  };
  const common = {
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, chime() {}, whiskerPing() {} }, catVoice() {}, petNameFor: () => 'x',
  };
  const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
  const acts = createInteractActions({ getSession: () => session, ...common });
  if (session.strayCats) session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.secrets.list.length = 0;
  if (session.story) session.story.host.walk.log.awardOnce = (type, key) => { paid.push([type, key]); return 1; };
  let t = 0;
  const frames = (seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      session.story?.update(DT, t, session.cat.position);
      session.carry.items.update(DT);
    }
  };
  const go = (p) => {
    session.perched = null;
    player.perchY = 0;
    session.cat.position.set(p.x, p.y ?? session.ground.y(p.x, p.z), p.z);
    frames();
  };
  // creep there by short steps, as a walking cat does (a jump of the whole way would not be a walk)
  const creep = (to, step = 0.1) => {
    const p = session.cat.position;
    const d = Math.hypot(to.x - p.x, to.z - p.z);
    const n = Math.max(1, Math.round(d / step));
    const [dx, dz] = [(to.x - p.x) / n, (to.z - p.z) / n];
    for (let i = 0; i < n; i++) { p.set(p.x + dx, p.y, p.z + dz); frames(); }
  };
  const line = () => { api.updateInteractions(session); return session.prompt?.kind === 'story' ? prompts.at(-1) : null; };
  const press = (expected) => {
    expect(line()).toBe(expected);
    api.handleInteract(session);
    frames();
  };
  const rec = () => h.progression.state.placeStories.roofs ?? { step: 0, done: 0, flags: 0, keeps: 0, slot: [0, 0] };
  const has = (bits) => (rec().flags & bits) === bits;
  const held = () => session.carry.mouth.held?.id?.replace('story-roofs-', '') ?? null;
  const story = () => session.story;
  const object = (name) => session.scene.getObjectByName(`magpieStory:${name}`);
  const item = (id) => session.carry.items.list.find((i) => i.id === `story-roofs-${id}`);
  live = { h, session, player, frames, go, creep, line, press, rec, has, held, story, object, item, acts, paid, end: () => h.w.endWalk() };
  return live;
}
const again = (b, start = {}) => { b.end(); return bot(b.h, start); };

const theft = (b) => { b.go(AWAY); b.frames(THEFT_S + 6); };
const take = (b, id, what) => {
  b.go(S.PILE[id]);
  b.press(phrase('magpie.take', phrase(what)));
  expect(b.held()).toBe(id);
};
const onLantern = { x: S.NEST.x - 0.9, y: S.HIGH_Y, z: S.NEST.z };
function tip(b) {
  b.go(onLantern);
  b.press(phrase('magpie.tip'));
  b.go(AWAY);
  b.frames(2);
  expect(b.has(FLAG.DOWN)).toBe(true);
  expect(b.rec().step).toBe(2);
}
// wait until the magpie's head has just gone down, so a whole preen lies ahead
function untilPreening(b) {
  for (let i = 0; i < 600 && b.story().host && b.object('magpie').userData.pose !== 'look'; i++) b.frames();
  for (let i = 0; i < 600 && b.object('magpie').userData.pose !== 'preen'; i++) b.frames();
  expect(b.object('magpie').userData.pose).toBe('preen');
}
const loftTop = { x: -33, y: S.HIGH_Y, z: -43.6 };
function bellHome(b) {
  take(b, 'bell', 'magpie.bell');
  b.frames(4); // the magpie flies to the loft to watch her
  b.go(loftTop);
  b.press(phrase('magpie.bell.hang'));
  expect(b.has(FLAG.BELL)).toBe(true);
}
function eyeHome(b) {
  take(b, 'eyepiece', 'magpie.eyepiece');
  b.go(S.TELESCOPE_AT);
  b.press(phrase('magpie.eyepiece.fit'));
  expect(b.has(FLAG.EYE)).toBe(true);
}
function lookThrough(b) {
  const crate = b.session.areaData.perches.find((p) => Math.hypot(p.x - 35.85, p.z - 8.15) < 0.1);
  b.go({ x: crate.x, y: S.TELESCOPE_AT.y + crate.y, z: crate.z });
  b.session.perched = crate;
  b.frames(1.5);
}
const spikeSide = { x: S.SPIKE_AT.x - 0.5, y: S.TOP_Y, z: S.SPIKE_AT.z };
function cockHome(b) {
  take(b, 'cock', 'magpie.cock');
  b.go(spikeSide);
  b.press(phrase('magpie.cock.set'));
}

describe('when it starts', () => {
  const state = (over) => { const p = walkHarness({ save: setUp(over) }).progression; return p.state; };
  it('the place is a story place, with the shared record', () => {
    expect(STORY_PLACE_IDS).toContain('roofs');
    expect(PLACE_STORIES.roofs.quiet).toBeUndefined();
    expect(PLACE_STORIES.roofs.wear).toBeUndefined();
  });
  it('needs Long Leap, or its trial ready once the Long Leap job is done, until it has begun', () => {
    expect(storyDue(state({ held: true }), { step: 0 })).toBe(true);
    expect(storyDue(state({ ready: true }), { step: 0 })).toBe(true); // (the job done)
    expect(storyDue(state({ ready: true, jobDone: false }), { step: 0 })).toBe(false); // the job comes first
    expect(storyDue(state({ ready: true, jobDone: false }), { step: 1 })).toBe(true);
    expect(storyDue(state({ ready: false }), { step: 0 })).toBe(false);
    expect(storyDue(state({ ready: false }), { step: 1 })).toBe(true); // begun with one cat: any cat may carry on
  });
  it('is nothing at all until then: the usual card, nothing drawn, nothing saved', () => {
    const b = walk({ ready: false });
    expect(b.session.story).toBeNull();
    expect(b.object('magpie')).toBeUndefined();
    expect(b.h.progression.state.placeStories).toEqual({});
  });
  it('is not in a room', () => {
    expect(walk({ held: true }, { roomSeed: 5 }).session.story).toBeNull();
  });
});

describe('the theft', () => {
  it('comes down in front of her, lands at the course’s start, chatters and goes up to the nest; the course offer waits for it', () => {
    const b = walk({});
    expect(b.session.trialStory.holdOffer()).toBe(true);
    b.go(AWAY);
    b.frames(1.6);
    expect(b.rec().step).toBe(1);
    expect(b.object('magpie').visible).toBe(true);
    let low = Infinity;
    for (let s = 0; s < THEFT_S; s += DT) {
      b.frames(DT);
      const p = b.object('magpie').position;
      if (Math.hypot(p.x - S.THEFT_LAND.x, p.z - S.THEFT_LAND.z) < 0.2) low = Math.min(low, p.y);
    }
    expect(low).toBeLessThan(S.THEFT_LAND.y + 0.2); // it stood on the low back roofs
    b.frames(6);
    const p = b.object('magpie').position;
    expect(Math.hypot(p.x - S.NEST.x, p.z - S.NEST.z)).toBeLessThan(0.3);
    expect(b.session.trialStory.holdOffer()).toBe(false);
    expect(placeStoryCard('roofs', b.h.progression.state, true).lines[0]).toBe(phrase('magpie.card'));
    // it is not seen again
    const c = again(b);
    expect(c.session.trialStory.holdOffer()).toBe(false);
  });
  it('waits for the start card to be closed, so she sees it', () => {
    const b = walk({});
    let up = true;
    b.session.storyCard = { isOpen: () => up, dispose() {} };
    b.go(AWAY);
    b.frames(3);
    expect(b.rec().step).toBe(0);
    expect(b.object('magpie').visible).toBe(false);
    expect(b.session.trialStory.holdOffer()).toBe(true);
    up = false;
    b.frames(2);
    expect(b.rec().step).toBe(1);
    expect(b.object('magpie').visible).toBe(true);
  });
  it('the card says the hook before anything', () => {
    const b = walk({ held: true });
    expect(placeStoryCard('roofs', b.h.progression.state, true)).toEqual({ title: phrase('magpie.title'), lines: [phrase('magpie.card')], finished: false });
  });
});

describe('with Long Leap', () => {
  it('will not leap at the sitting magpie, lures it with the foil in the sun, then leaps', () => {
    const b = walk({ held: true });
    theft(b);
    b.go(S.TAKEOFF);
    expect(b.story().noClimb()).toBe(true); // no jump tip or paw badge here
    expect(climbInReach(b.session, b.player, b.h.progression.state)).toBe(false);
    expect(b.story().jump()).toBe(true); // refused: the press is taken
    b.frames(0.3);
    // its answer: up at her, wings out, the mark over its head, and the foil's glint stands out
    expect(b.object('magpie').userData.pose).not.toBe('sit');
    b.frames(0.5);
    expect(b.object('magpie').userData.pose).toBe('alarm');
    expect(b.session.scene.getObjectByName('magpie:mark').visible).toBe(true);
    expect(b.object('glint0').scale.x).toBeGreaterThan(2);
    b.frames(ALARM_S + 3);
    expect(b.session.scene.getObjectByName('magpie:mark').visible).toBe(false);
    expect(b.object('magpie').position.distanceTo(new THREE.Vector3(S.NEST.x, S.NEST.y, S.NEST.z))).toBeLessThan(0.1);
    // a step away from the take-off the button is the game's own
    b.go({ x: -26, y: S.HIGH_Y, z: -33 });
    expect(b.story().jump()).toBe(false);
    expect(b.story().noClimb()).toBe(false);

    b.go(S.FOIL_AT);
    b.press(phrase('magpie.take', phrase('magpie.foil')));
    // in a shadow: nothing happens and she keeps hold of it
    for (const spot of S.FOIL_SPOTS.slice(1)) {
      b.go(spot);
      b.press(phrase('magpie.foil.put'));
      expect(b.held()).toBe('foil');
      expect(b.has(FLAG.LURED)).toBe(false);
    }
    b.go(S.FOIL_SPOTS[S.SUN]);
    b.press(phrase('magpie.foil.put'));
    expect(b.held()).toBeNull();
    expect(b.has(FLAG.LURED)).toBe(true);
    b.frames(4);
    const p = b.object('magpie').position;
    expect(Math.hypot(p.x - S.FOIL_SPOTS[S.SUN].x, p.z - S.FOIL_SPOTS[S.SUN].z)).toBeLessThan(1);
    b.go(S.TAKEOFF);
    expect(b.story().jump()).toBe(false); // now she will
    tip(b);
    // the lure is not asked for again
    expect(again(b).has(FLAG.DOWN)).toBe(true);
  });
});

describe('without Long Leap', () => {
  it('has no foil; the course’s last leap lands her at the nest and the magpie takes off', () => {
    const b = walk({});
    theft(b);
    b.go(S.FOIL_AT);
    expect(b.line()).toBeNull();
    expect(b.story().jump()).toBe(false);
    b.go({ x: -20.65, y: S.HIGH_Y, z: -34 }); // where long-lantern lands
    b.frames(3);
    const p = b.object('magpie').position;
    expect(Math.hypot(p.x - S.NEST.x, p.z - S.NEST.z)).toBeGreaterThan(3);
    tip(b);
  });
  it('the third walk after the theft is a windy one: the washing stands out and the nest blows down', () => {
    let b = walk({});
    theft(b);
    const calm = b.session.areaData.washSway.uWashRest.value;
    for (let n = 1; n <= 2; n++) {
      b = again(b);
      b.go(AWAY);
      b.frames(WINDY_S + 3);
      expect(waitsOf(b.rec().flags)).toBe(n);
      expect(b.has(FLAG.DOWN)).toBe(false);
    }
    b = again(b);
    expect(waitsOf(b.rec().flags)).toBe(3);
    expect(b.session.areaData.washSway.uWashRest.value).toBeGreaterThan(calm * 4);
    expect(b.session.trialStory.holdOffer()).toBe(false); // the course stays on offer
    b.go(AWAY);
    b.frames(WINDY_S + 3);
    expect(b.has(FLAG.DOWN)).toBe(true);
    expect(b.item('bell').mesh.visible).toBe(true);
    const washSway = b.session.areaData.washSway;
    b.end();
    expect(washSway.uWashRest.value).toBe(calm); // the place gets its washing back
    live = null;
  });
  it('from down in the alley the fall is seen and heard: the magpie comes down in front of her, then goes back', () => {
    const c = walk({ ready: false, rec: { step: 1, flags: FLAG.WAIT1 | FLAG.WAIT2 } });
    c.session.story.host.walk.player.forward = () => new THREE.Vector3(0, 0, -1);
    c.go({ x: 4, y: 0, z: 41 });
    c.frames(WINDY_S + 1.8);
    expect(c.has(FLAG.DOWN)).toBe(true);
    const p = c.object('magpie').position;
    expect(Math.hypot(p.x - 4, p.z - 36)).toBeLessThan(1);
    expect(p.y).toBeLessThan(3);
    expect(c.object('magpie').userData.pose).toBe('alarm');
    c.frames(SHOWN_S + 3);
    expect(Math.hypot(p.x - 4, p.z - 36)).toBeGreaterThan(10);
  });
  it('a walk picked up again is not counted twice', () => {
    let b = walk({ rec: { step: 1 } });
    expect(waitsOf(b.rec().flags)).toBe(1);
    b = again(b, { resume: RESUME });
    expect(waitsOf(b.rec().flags)).toBe(1);
  });
  it('a walk with the skill is not counted', () => {
    const b = walk({ held: true, rec: { step: 1 } });
    expect(waitsOf(b.rec().flags)).toBe(0);
  });
  it('a cat with no trial ready still gets there by the wind', () => {
    const b = walk({ ready: false, rec: { step: 1, flags: FLAG.WAIT1 | FLAG.WAIT2 } });
    b.go(AWAY);
    b.frames(WINDY_S + 3);
    expect(b.has(FLAG.DOWN)).toBe(true);
  });
});

describe('the bell: sneak', () => {
  const down = { held: true, rec: { step: 2, flags: FLAG.DOWN } };
  it('moving while the magpie preens is safe; moving while its head is up carries the bell back', () => {
    const b = walk(down);
    take(b, 'bell', 'magpie.bell');
    b.frames(4);
    untilPreening(b);
    b.creep({ x: -22, z: -29.6 });
    expect(b.held()).toBe('bell');
    for (let i = 0; i < 200 && b.object('magpie').userData.pose !== 'look'; i++) b.frames();
    expect(b.object('magpie').userData.pose).toBe('look');
    b.frames(0.5); // frozen: safe
    expect(b.held()).toBe('bell');
    b.creep({ x: -23, z: -29.6 });
    expect(b.held()).toBeNull();
    expect(b.item('bell').mesh.visible).toBe(true);
    expect(Math.hypot(b.item('bell').mesh.position.x - S.PILE.bell.x, b.item('bell').mesh.position.z - S.PILE.bell.z)).toBeLessThan(0.1);
    take(b, 'bell', 'magpie.bell'); // nothing is lost
  });
  it('its look reads from across the roofs: wings up, standing tall, a mark over its head', () => {
    const bird = createMagpie();
    const size = () => { // the bird without its mark
      bird.group.updateMatrixWorld(true);
      const box = new THREE.Box3();
      for (const part of bird.group.children) if (part.name !== 'magpie:mark') box.union(new THREE.Box3().setFromObject(part));
      return box;
    };
    const mark = bird.group.getObjectByName('magpie:mark');
    bird.update(DT, 'preen');
    expect(mark.visible).toBe(false);
    const folded = size().getSize(new THREE.Vector3());
    bird.update(DT, 'look');
    expect(mark.visible).toBe(true);
    const up = size().getSize(new THREE.Vector3());
    expect(up.x).toBeGreaterThan(folded.x * 1.6);
    expect(up.y).toBeGreaterThan(folded.y + 0.1);
  });
  it('the head comes up slowly enough to stop for', () => {
    expect(LOOK.preen).toBeGreaterThanOrEqual(3);
    expect(LOOK.rise).toBeGreaterThanOrEqual(0.8);
  });
  it('hangs in the loft, pays a few paws once ever, and nowhere else takes it', () => {
    const b = walk(down);
    take(b, 'bell', 'magpie.bell');
    b.go(S.TELESCOPE_AT);
    expect(b.line()).toBeNull();
    b.go(loftTop);
    b.press(phrase('magpie.bell.hang'));
    expect(b.held()).toBeNull();
    expect(b.object('hung').visible).toBe(true);
    expect(b.paid).toEqual([['perk', 'placestory-roofs-bell']]);
    expect(again(b).object('hung').visible).toBe(true);
  });
  // the bell is seen, heard and shown on its way to the loft (clarity pass, step 7: taking the bell)
  const ringing = (b) => { const rings = []; b.story().host.walk.audio.bell = () => rings.push(1); return rings; };
  it('taking the bell rings it once and puts it at her mouth; the loft is marked while she carries it', () => {
    const b = walk(down);
    const rings = ringing(b);
    b.go(S.PILE.bell);
    expect(b.object('loftMark').visible).toBe(false);
    b.press(phrase('magpie.take', phrase('magpie.bell')));
    expect(rings.length).toBe(1);
    expect(b.held()).toBe('bell');
    expect(b.item('bell').mesh.parent).not.toBeNull();
    expect(b.item('bell').mesh.visible).toBe(true);
    b.go(AWAY);
    expect(b.object('loftMark').visible).toBe(true);
    expect(b.object('loftMark').position.x).toBeCloseTo(-33, 5);
    expect(b.object('loftMark').position.z).toBeCloseTo(-43.4, 5);
    expect(b.object('loftMark').position.y).toBeCloseTo(S.HIGH_Y, 5);
    expect(b.session.scene.children.filter((o) => o.name === 'cue:pillar' || o.name === 'magpieStory:loftMark').length).toBe(1); // one mark in view
  });
  it('?cues is read when the story starts: no URLSearchParams on any frame while she carries the bell', () => {
    setCuesForced(null); // the real read, from the address
    vi.stubGlobal('location', { search: '?cues=0' });
    try {
      const b = walk(down);
      take(b, 'bell', 'magpie.bell');
      b.go(AWAY);
      let made = 0;
      vi.stubGlobal('URLSearchParams', class extends URLSearchParams { constructor(init) { super(init); made++; } });
      b.frames(5);
      expect(made).toBe(0);
      expect(b.object('loftMark').visible).toBe(true); // ?cues=0, as before
    } finally { vi.unstubAllGlobals(); }
  });
  it('the loft mark goes when the bell goes back to the pile or is hung', () => {
    const b = walk(down);
    take(b, 'bell', 'magpie.bell');
    b.go(AWAY);
    expect(b.object('loftMark').visible).toBe(true);
    b.go(loftTop);
    b.press(phrase('magpie.bell.hang'));
    b.go(AWAY);
    expect(b.object('loftMark').visible).toBe(false);
    expect(b.has(FLAG.BELL)).toBe(true);
    const c = again(b);
    expect(c.object('loftMark').visible).toBe(false);
  });
  it('hanging the bell shows it on its hook and rings it once; it swings, or hangs still with reduced motion', () => {
    for (const reduced of [false, true]) {
      const b = walk(down);
      take(b, 'bell', 'magpie.bell');
      b.frames(4);
      b.go(loftTop);
      expect(b.object('hung').visible).toBe(false);
      b.story().host.reducedMotion = reduced;
      const rings = ringing(b);
      b.press(phrase('magpie.bell.hang'));
      expect(rings.length).toBe(1);
      expect(b.object('hung').visible).toBe(true);
      expect(b.object('hung').position.x).toBeCloseTo(S.BELL_HUNG.x, 5);
      let swung = 0;
      for (let i = 0; i < 12; i++) { b.frames(); swung = Math.max(swung, Math.abs(b.object('hung').rotation.z)); }
      if (reduced) expect(swung).toBe(0); else expect(swung).toBeGreaterThan(0.01);
      b.frames(2);
      expect(b.object('hung').rotation.z).toBe(0); // it settles
      expect(rings.length).toBe(1);
    }
  });
  it('the words, flags and steps of the bell are as they were', () => {
    expect(phrase('magpie.bell.hang')).toBe('E — hang up the bell');
    expect(phrase('magpie.take', phrase('magpie.bell'))).toBe('E — pick up the little brass bell');
    expect(phrase('magpie.swap', phrase('magpie.bell'))).toBe('E — take the little brass bell instead');
    expect(FLAG.BELL).toBe(32);
    expect(FLAG.DOWN).toBe(16);
    expect(MOUTH).toEqual(['', 'foil', 'bell', 'eyepiece', 'cock']);
    const b = walk(down);
    take(b, 'bell', 'magpie.bell');
    b.go(loftTop);
    b.press(phrase('magpie.bell.hang'));
    expect(b.rec().flags).toBe(FLAG.DOWN | FLAG.BELL);
    expect(b.rec().step).toBe(2);
  });
});

describe('the eyepiece and the weathercock', () => {
  const down = { held: true, rec: { step: 2, flags: FLAG.DOWN } };
  it('the weathercock stays with the magpie until the bell is home and she has looked', () => {
    const b = walk(down);
    b.go(S.PILE.cock);
    expect(b.line()).toBeNull();
    bellHome(b);
    b.go(S.PILE.cock);
    expect(b.line()).toBeNull();
    eyeHome(b);
    expect(b.session.storyLooking).toBe(true); // no moon over this look
    expect(b.has(FLAG.LOOKED)).toBe(false);
    lookThrough(b);
    expect(b.has(FLAG.LOOKED)).toBe(true);
    expect(released(readState(b.rec()))).toBe(true);
    b.go(AWAY);
    cockHome(b);
    expect(b.rec().done).toBe(1);
    expect(b.rec().step).toBe(3);
  });
  it('plays through in the other order too, and ends with the pigeons and the magpie', () => {
    const b = walk(down);
    eyeHome(b);
    lookThrough(b);
    b.go(S.PILE.cock);
    expect(b.line()).toBeNull(); // the bell first
    bellHome(b);
    cockHome(b);
    expect(b.rec().done).toBe(1);
    expect(b.paid).toEqual([['perk', 'placestory-roofs-eyepiece'], ['perk', 'placestory-roofs-bell'], ['perk', 'placestory-roofs-cock'], ['quest', 'placestory-roofs']]);
    b.frames(5);
    expect(b.object('pigeons').visible).toBe(true);
    const p = b.object('magpie').position;
    expect(Math.hypot(p.x - spikeSide.x, p.z - spikeSide.z)).toBeLessThan(1.5);
    expect(b.session.storyLooking).toBe(false);
    // the walk after: everything is where it went, and the place has its usual card
    const c = again(b);
    for (const name of ['hung', 'fitted', 'cock']) expect(c.object(name).visible, name).toBe(true);
    expect(c.session.trialStory ?? null).toBeNull();
    expect(placeStoryCard('roofs', c.h.progression.state, true)).toBeNull();
    expect(storyPagesHtml(c.h.progression.state.placeStories)).toContain('weathercock');
  });
  it('can swap what she carries at the pile, and a wrong place keeps it in her mouth', () => {
    const b = walk(down);
    take(b, 'eyepiece', 'magpie.eyepiece');
    b.go(loftTop);
    expect(b.line()).toBeNull();
    expect(b.held()).toBe('eyepiece');
    b.go(S.PILE.bell);
    b.press(phrase('magpie.swap', phrase('magpie.bell')));
    expect(b.held()).toBe('bell');
    expect(b.item('eyepiece').mesh.visible).toBe(true);
  });
});

describe('beside the rest of the place', () => {
  const down = { held: true, rec: { step: 2, flags: FLAG.DOWN } };
  it('a walk picked up again has what was in her mouth', () => {
    let b = walk(down);
    take(b, 'eyepiece', 'magpie.eyepiece');
    b = again(b, { resume: RESUME });
    b.go(AWAY);
    expect(b.held()).toBe('eyepiece');
  });
  it('a job away from the story’s roofs gets her mouth; on them she carries on', () => {
    const b = walk(down);
    take(b, 'eyepiece', 'magpie.eyepiece');
    b.session.job = { active: true, update() {}, afterCamera() {}, dispose() {}, snapshot: () => null };
    b.go(S.TELESCOPE_AT);
    expect(b.held()).toBe('eyepiece');
    b.go({ x: 4, y: 0, z: 41 });
    expect(b.held()).toBeNull();
    expect(b.item('eyepiece').mesh.visible).toBe(true);
    b.session.job = null;
  });
  it('a second cat on screen puts back what she holds', () => {
    const b = walk(down);
    take(b, 'eyepiece', 'magpie.eyepiece');
    coop.two = true;
    try {
      b.frames(0.2);
      expect(b.held()).toBeNull();
      expect(b.item('eyepiece').mesh.visible).toBe(true);
    } finally { coop.two = false; }
  });
  it('a slot two devices left askew is put right', () => {
    const st = readState({ step: 2, flags: FLAG.DOWN | FLAG.BELL, slot: [MOUTH.indexOf('bell')] });
    expect(st.mouth).toBe('');
    expect(readState({ step: 1, flags: 0, slot: [MOUTH.indexOf('eyepiece')] }).mouth).toBe('');
  });
});

describe('what it draws and says', () => {
  it('every spot is on the roof it names', () => {
    const { ground } = roofsArea();
    const on = (p, y) => expect(ground.y(p.x, p.z), `${p.x},${p.z}`).toBeCloseTo(y, 5);
    for (const p of [...Object.values(S.PILE), ...S.FOIL_SPOTS, S.FOIL_AT, S.GUARD]) on(p, S.WAREHOUSE_Y);
    for (const p of [S.NEST, S.TAKEOFF, S.SCARED_AT, S.LOFT_PERCH]) on(p, S.HIGH_Y);
    on(S.SPIKE_AT, S.TOP_Y);
    on(S.TELESCOPE_AT, 9.6);
    on(S.THEFT_LAND, 3.6);
    const ll = roofsArea().traversal.hops.find((x) => x.id === 'long-lantern');
    expect(Math.hypot(ll.x0 - S.TAKEOFF.x, ll.z0 - S.TAKEOFF.z)).toBeLessThan(1e-6);
  });
  it('stays small: its own triangles and draws', () => {
    const b = walk({ held: true });
    theft(b);
    // everything it has made, and what shows at once (a draw each)
    let tris = 0, meshes = 0, shown = 0;
    for (const root of b.session.scene.children.filter((o) => o.name.startsWith('magpieStory'))) {
      root.traverse((m) => { if (m.geometry) { meshes++; tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; } });
      root.traverseVisible((m) => { if (m.geometry) shown++; });
    }
    console.log(`magpie story: ${meshes} meshes (${shown} shown), ${tris} triangles`);
    expect(tris).toBeLessThanOrEqual(3500);
    expect(shown).toBeLessThanOrEqual(30);
  });
  it('its words are plain, and never the word kit', () => {
    withOffWords(() => {
      const texts = Object.keys(MAGPIE_LINES).map((id) => phrase(id, 'bell'));
      expect(texts.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
      expect(texts.filter((t) => /\bkits?\b/i.test(t))).toEqual([]);
    });
  });
});
