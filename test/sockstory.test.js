// The Odd Sock Mystery (src/placestory/neighborhood/), played through by a bot on a real walk: the clues, the three traps and the
// rule for when a patch changes, a wrong name and the right one, the nest, the socks, the mouse and the squirrel's case; a walk
// picked up again, jobs and errands beside it, where its things stand, and what it draws.
import { describe, it, expect, beforeAll, beforeEach, afterEach, onTestFinished, vi } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { storyPagesHtml } from '../src/journal.js';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { buildHat } from '../src/cat/hats.js';
import { isWalkableAt } from '../src/player.js';
import { build as buildHood } from '../src/world/neighborhood.js';
import { propsFor } from '../src/propsets.js';
import { inYard, dogNotices } from '../src/dogs.js';
import { ERRAND_SPOTS } from '../src/errands/spots.js';
import { FLAG, readState, MOUTH, show } from '../src/placestory/neighborhood/rules.js';
import { sockCue } from '../src/placestory/neighborhood/cue.js';
import { setCuesForced } from '../src/cues.js';
import * as L from '../src/placestory/neighborhood/layout.js';
import { homeOf } from '../src/placestory/neighborhood/scene.js';
import { stubMesh } from '../src/placestory/neighborhood/props.js';
import { SAY, story as hoodStory } from '../src/placestory/neighborhood/index.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { readSource } from './helpers/readsrc.js';
import * as ANS from '../src/answers/index.js';
import { stubCanvasDocument } from './helpers/canvas.js';

const DT = 1 / 20;
const FAR = { x: -30, z: 30 };

beforeAll(async () => {
  await areas.ensureAll(['neighborhood']);
  await loadPlaceStory('neighborhood', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); });
afterEach(() => { delete globalThis.document; });

const atHome = (save = () => {}) => walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('neighborhood'); save(p); } });

function bot(h, opts = {}) {
  h.w.startWalk({ areaOverride: 'neighborhood', ...opts });
  const session = h.getSession();
  const prompts = [];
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
  // nobody else's prompt in the bot's way
  if (session.strayCats) session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.gnome = null;
  session.secrets.list.length = 0;
  let t = 0;
  const frames = (seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      session.story?.update(DT, t, session.cat.position);
      session.carry.items.update(DT);
    }
  };
  const go = (p) => { session.perched = null; player.perchY = 0; session.cat.position.set(p.x, 0, p.z); frames(); };
  const line = () => { api.updateInteractions(session); return session.prompt?.kind === 'story' ? prompts.at(-1) : null; };
  const press = (expected) => {
    expect(line()).toBe(expected);
    api.handleInteract(session);
    frames();
  };
  const rec = () => h.progression.state.placeStories.neighborhood ?? { step: 0, done: 0, flags: 0, keeps: 0, slot: [0, 0, 0] };
  const has = (bits) => (rec().flags & bits) === bits;
  const held = () => session.carry.mouth.held?.label ?? null;
  const story = () => session.story;
  // the walk's own player, as the story reads it: how fast she goes, and whether she creeps
  const gait = /** how she moves */ (session.story?.host.walk.player ?? {});
  const climbPorch = () => {
    go({ x: L.CRACK.x, z: L.PORCH.z + L.PORCH.d / 2 + 0.6 });
    for (let i = 0; i < 3 && !(session.perched?.storyRoof && Math.abs(session.perched.x - L.CRACK.x) < 0.1); i++) { acts.doPounceOrClimb(); frames(0.2); }
    expect(session.perched?.storyRoof).toBe(true);
    // (the climb sets her down on the perch: on the roof she stays there)
  };
  const meow = () => { story().meow(session.cat.position); frames(); };
  const object = (name) => session.scene.getObjectByName(`sockStory:${name}`);
  return { h, session, player, frames, go, line, press, rec, has, held, story, gait, climbPorch, meow, object, acts, end: () => h.w.endWalk() };
}

const beside = (p, dx = 0.35, dz = 0.1) => ({ x: p.x + dx, z: p.z + dz });
const woman = { x: L.WOMAN.x - 0.7, z: L.WOMAN.z + 0.3 };

function clues(b) {
  b.go(L.PEG);
  b.press('E — sniff the thread on the peg');
  b.go(L.DRAG_FROM);
  b.press('E — sniff the line in the dirt');
  expect(b.rec().step).toBe(0);
  b.go(L.TRAIL_END);
  expect(b.has(FLAG.TRAIL)).toBe(true);
  expect(b.rec().step).toBe(1);
}
function traps(b) {
  for (const who of L.SUSPECTS) {
    b.go(L.PATCHES[who]);
    b.press('E — hook a strand of wool here');
  }
  expect(b.rec().step).toBe(2);
}
function stubs(b) {
  b.go(FAR);
  b.frames(L.AWAY_S + 1);
  expect(b.has(FLAG.STUB_DOG | FLAG.STUB_SQUIRREL | FLAG.STUB_MOUSE)).toBe(true);
}
function carry(b, who) {
  b.go(beside(L.PATCHES[who], 0.2, 0.2));
  b.press('E — pick up the stub of wool');
  expect(b.held()).toBe('stub of wool');
}
function name(b, who) {
  carry(b, who);
  b.go(woman);
  b.press('E — show her the stub of wool');
}
function toNest(b) {
  clues(b);
  traps(b);
  stubs(b);
  name(b, 'mouse');
  b.gait.stalking = true;
  b.go(beside(L.NEST, -0.4, 0.5));
  b.frames(0.5);
  expect(b.has(FLAG.NEST)).toBe(true);
}
function warm(b) {
  b.go(beside(L.SOFT.pompom, 0.2, 0.2));
  b.press('E — pick up the woolly pompom');
  b.go(beside(L.NEST, -0.4, 0.5));
  b.press('E — give it to the mouse');
  expect(b.has(FLAG.WARM)).toBe(true);
}
function socks(b) {
  for (let i = 1; i <= 3; i++) {
    b.go(beside(homeOf(`sock${i}`), 0, 0.15));
    b.press('E — take a sock');
    expect(b.held()).toBe('sock');
    b.go(woman);
    b.press('E — give her the sock');
  }
}

describe('the Odd Sock Mystery, played through', () => {
  it('after the mouse says no, the cue leads to a soft thing it has not refused (this walk only)', () => {
    const h = atHome();
    const start = hoodStory.start;
    let live; // the story's own live object, which the walk's wrapper keeps to itself
    const spy = vi.spyOn(hoodStory, 'start').mockImplementation((host) => (live = start(host)));
    onTestFinished(() => spy.mockRestore());
    const b = bot(h);
    toNest(b);
    const cue = () => live.cue();
    const takes = () => cue().take.map((p) => `${p.x},${p.z}`).sort();
    const at = (...ids) => ids.map((id) => `${L.SOFT[id].x},${L.SOFT[id].z}`).sort();
    const goal = () => ({ x: cue().goal.x, z: cue().goal.z });
    const take = (id, name) => {
      b.go(beside(L.SOFT[id], 0.2, 0.2));
      b.press(`E — pick up the ${name}`);
    };
    const give = () => {
      b.go(beside(L.NEST, -0.4, 0.5));
      b.press('E — give it to the mouse');
    };
    // before any try, all three are marked: the pompom is not given away
    b.go(beside(L.NEST, -0.4, 0.5));
    expect(takes()).toEqual(at('pompom', 'flannel', 'towel'));
    take('towel', 'big towel');
    give();
    expect(takes()).toEqual(at('pompom', 'flannel')); // (while it is still being shoved back, too)
    b.frames(1.5);
    b.go(beside(L.SOFT.towel, 0.2, 0.2));
    expect(takes()).toEqual(at('pompom', 'flannel'));
    expect([L.SOFT.pompom, L.SOFT.flannel].map((p) => ({ ...p }))).toContainEqual(goal());
    // the refused one in her mouth again: the pin does not send her back to the nest with it
    take('towel', 'big towel');
    expect(cue().key).toBe('soft');
    expect(takes()).toEqual(at('pompom', 'flannel'));
    b.press('E — put it back');
    take('flannel', 'wet flannel');
    expect(cue().key).toBe('give-flannel'); // (not yet tried: the nest)
    give();
    b.frames(1.5);
    expect(takes()).toEqual(at('pompom'));
    expect(goal()).toEqual({ ...L.SOFT.pompom });
    expect(cue()).toBe(cue()); // (the same step object each frame)
    expect(cue().take).toBe(cue().take);
    // nothing of it is saved: a later walk marks all three again
    b.end();
    const again = bot(h);
    again.go(beside(L.NEST, -0.4, 0.5));
    expect(live.cue().take).toHaveLength(3);
  });

  it('has the clues, the traps, the rule, a wrong name, the right one, the nest, the socks and the cap', () => {
    const h = atHome();
    const b = bot(h);
    expect(b.story()).toBeTruthy();
    b.frames(0.5);
    // the loose socks of the street are put away while the story runs
    for (const id of ['neighborhood-sock-1', 'neighborhood-sock-2']) expect(b.session.carry.items.list.find((i) => i.id === id).mesh.visible).toBe(false);
    b.go(woman);
    b.press('E — talk to her');
    expect(h.toasts.at(-1) ?? '').not.toBe(SAY.watching);
    // no trap before the clues
    b.go(L.PATCHES.mouse);
    expect(b.line()).toBeNull();
    clues(b);
    traps(b);

    // the rule: 15 m from a patch, for 20 seconds without a break
    b.go(FAR);
    b.frames(L.AWAY_S - 1);
    b.go(L.PATCHES.dog);
    b.frames(0.2);
    expect(b.rec().flags & (FLAG.STUB_DOG | FLAG.STUB_SQUIRREL | FLAG.STUB_MOUSE)).toBe(0);
    expect(b.object('strand:dog').visible).toBe(true);
    b.go(FAR);
    b.frames(L.AWAY_S - 1);
    expect(b.has(FLAG.STUB_DOG)).toBe(false);
    b.frames(1.5);
    expect(b.has(FLAG.STUB_DOG | FLAG.STUB_SQUIRREL | FLAG.STUB_MOUSE)).toBe(true);
    expect(b.object('strand:dog').visible).toBe(false);

    // a wrong name: a shrug, a sock gone, and a new trail before she will look at another
    expect(b.object('hung2').visible).toBe(true);
    name(b, 'dog');
    expect(b.has(FLAG.WRONG)).toBe(true);
    expect(b.has(FLAG.NAMED)).toBe(false);
    expect(b.held()).toBeNull();
    expect(b.object('hung2').visible).toBe(false);
    expect(b.rec().slot[1]).toBe(1);
    expect(b.object('wrong0').visible).toBe(true);
    name(b, 'mouse');
    expect(b.has(FLAG.NAMED)).toBe(false);
    expect(b.held()).toBe('stub of wool');
    b.go(L.WRONG_TRAILS[0].to);
    expect(b.rec().slot[1]).toBe(0);
    b.go(woman);
    b.press('E — show her the stub of wool');
    expect(b.has(FLAG.NAMED)).toBe(true);
    expect(b.rec().step).toBe(3);

    // rushing in: the mouse is in the way until she comes slowly
    b.gait.speed = 3;
    b.go(beside(L.NEST, -0.4, 0.5));
    b.frames(0.3);
    expect(b.story()).toBeTruthy();
    expect(b.has(FLAG.NEST)).toBe(false);
    expect(b.line()).toBeNull();
    b.gait.stalking = true;
    b.gait.speed = 0.8;
    b.frames(2);
    expect(b.has(FLAG.NEST)).toBe(true);
    // the babies still need the socks
    b.press('E — tug a sock');
    expect(b.held()).toBeNull();
    // wet, and too big: pushed back out
    for (const [id, label] of [['flannel', 'wet flannel'], ['towel', 'big towel']]) {
      b.go(beside(L.SOFT[id], 0.2, 0.2));
      b.press(`E — pick up the ${label}`);
      b.go(beside(L.NEST, -0.4, 0.5));
      b.press('E — give it to the mouse');
      expect(b.held()).toBeNull();
      expect(b.has(FLAG.WARM)).toBe(false);
      b.frames(1.5);
    }
    warm(b);
    expect(b.rec().step).toBe(4);
    socks(b);
    expect(b.rec()).toMatchObject({ step: 5, done: 1, keeps: 3 });
    const state = h.progression.state;
    expect(state.unlocked.accessories).toContain('detectivecap');
    expect(CATALOG.accessories.detectivecap).toMatchObject({ slot: 'head', prize: true, story: 'neighborhood' });
    expect(buildHat('detectivecap')).toBeTruthy();
    expect(storyPagesHtml(state.placeStories)).toContain('The Odd Sock Mystery');
    // the loose socks are back, and no new case this walk
    expect(b.session.carry.items.list.find((i) => i.id === 'neighborhood-sock-1').mesh.visible).toBe(true);
    b.go(woman);
    expect(b.line()).toBeNull();
    b.end();

    // a later walk: the button, and the mouse helps
    const c = bot(h);
    c.go(woman);
    c.press('E — see what is wrong');
    expect(c.rec().slot[2]).toBe(1);
    expect(c.object('dangle').visible).toBe(true);
    c.go(beside(L.HOLLOW, 0.1, 0.5));
    expect(c.line()).toBeNull(); // no mouse with her yet
    c.go({ x: L.PORCH.x, z: L.PORCH.z + 3 });
    c.meow();
    expect(c.story()).toBeTruthy();
    // the wrong place: it finds nothing and runs home
    c.go(beside(L.HOLLOW, 0.1, 0.5));
    c.frames(5);
    c.press('E — show the mouse');
    c.frames(8);
    expect(c.rec().flags & FLAG.BUTTON).toBe(0);
    expect(c.line()).toBeNull();
    // up on the porch roof
    c.climbPorch();
    c.press('E — peek into the crack');
    c.meow();
    c.frames(2);
    c.press('E — show the mouse');
    c.frames(4);
    c.press('E — pick up the button');
    expect(c.held()).toBe('button');
    c.go(woman);
    c.press('E — give her the button');
    expect(c.has(FLAG.BUTTON)).toBe(true);
    expect(c.rec().slot[2]).toBe(0);
    expect(c.line()).toBeNull();
    c.end();
    // and never in a room
    const room = bot(h, { roomSeed: 1234 });
    expect(room.session.story).toBeNull();
    expect(room.object('line')).toBeUndefined();
    room.end();
  }, 120_000);

  it('is picked up again where it was left: the traps, the stub in her mouth, the nest, a sock', () => {
    const h = atHome();
    let b = bot(h);
    clues(b);
    traps(b);
    b.end();
    b = bot(h);
    stubs(b);
    carry(b, 'squirrel');
    b.go(L.PATCHES.dog);
    b.press('E — take this stub of wool instead');
    b.go(L.PATCHES.mouse);
    b.press('E — take this stub of wool instead');
    b.end();
    b = bot(h, { resumed: true });
    b.frames(0.2);
    expect(b.held()).toBe('stub of wool');
    expect(b.rec().slot[0]).toBe(MOUTH.indexOf('stub-mouse'));
    b.go(woman);
    b.press('E — show her the stub of wool');
    b.end();
    b = bot(h);
    b.gait.stalking = true;
    b.go(beside(L.NEST, -0.4, 0.5));
    b.frames(0.5);
    warm(b);
    b.go(beside(homeOf('sock1'), 0, 0.15));
    b.press('E — take a sock');
    b.end();
    b = bot(h);
    b.frames(0.2);
    expect(b.held()).toBe('sock');
    b.go(woman);
    b.press('E — give her the sock');
    expect(b.has(FLAG.SOCK1)).toBe(true);
    b.end();
  }, 120_000);

  it('goes on while a job runs, and gives the job her mouth once she is off the story’s lawn', () => {
    const b = bot(atHome());
    clues(b);
    traps(b);
    stubs(b);
    b.session.job = { active: true };
    carry(b, 'mouse');
    expect(b.held()).toBe('stub of wool');
    b.go({ x: 9, z: -11.4 }); // the seed job's run ends here
    b.frames(0.2);
    expect(b.held()).toBeNull();
    expect(b.rec().slot[0]).toBe(0);
    carry(b, 'mouse'); // the stub is back on its patch
    b.session.job = null; // (the stand-in)
    b.end();
  }, 90_000);

  it('drops what a merged record cannot be holding', () => {
    expect(readState({ flags: FLAG.NAMED, slot: [1, 1, 0] })).toMatchObject({ mouth: '', trail: 0 });
    expect(readState({ flags: FLAG.NEST | FLAG.WARM | FLAG.NAMED, slot: [4, 0, 0] }).mouth).toBe('');
    expect(readState({ flags: FLAG.BUTTON | FLAG.SOCK1 | FLAG.SOCK2 | FLAG.SOCK3, slot: [10, 0, 1] })).toMatchObject({ mouth: '', open: 0 });
    expect(readState({ flags: 0, slot: [99, 7, 9] })).toEqual({ flags: 0, mouth: '', trail: 0, open: 0 });
  });

  it('keeps to the approved record, and says only plain words with nothing given away', () => {
    expect(Object.keys(sanitizeSave({ version: 4, placeStories: { neighborhood: { step: 1 } } }).placeStories.neighborhood)).toEqual(['step', 'done', 'flags', 'keeps', 'best', 'time', 'slot']);
    withOffWords(() => {
      const full = { step: 4, done: 0, flags: 0x3fff, keeps: 3, slot: [], best: [], time: [] };
      const card = placeStoryCard('neighborhood', { placeStories: { neighborhood: full } }, true);
      const row = PLACE_STORIES.neighborhood;
      const texts = [card.title, ...card.lines, row.journal.title, row.journal.line(full), row.journal.line({ ...full, done: 1 }), row.wear[0].name, ...Object.values(SAY)];
      expect(texts.map((s) => bannedIn(s)).filter(Boolean)).toEqual([]);
    });
    expect(placeStoryCard('neighborhood', {}, true).lines.join(' ')).not.toMatch(/mouse|porch|squirrel|dog/i);
    expect(placeStoryCard('neighborhood', { placeStories: { neighborhood: { step: 5, done: 1, flags: 0xffff } } }, true)).toBeNull();
  });

  it('quiets only the glasses job, which borrows the dog, until it is told', () => {
    const all = [{ id: 'neighborhood-seed' }, { id: 'neighborhood-glasses' }, { id: 'neighborhood-gate' }];
    expect(quietStoryJobs('neighborhood', { placeStories: {} }, undefined, all).map((r) => r.id)).toEqual(['neighborhood-seed', 'neighborhood-gate']);
    expect(quietStoryJobs('neighborhood', { placeStories: { neighborhood: { done: 1 } } }, undefined, all)).toHaveLength(3);
  });
});

describe('where its things stand', () => {
  const spots = {
    woman: L.WOMAN, peg: L.PEG, drag: L.DRAG_FROM, end: L.TRAIL_END, ...L.PATCHES, ...L.SOFT, hollow: L.HOLLOW,
    ...Object.fromEntries(L.WRONG_TRAILS.map((w, i) => [`wrong${i}`, w.to])),
  };
  let area;
  beforeAll(() => {
    stubCanvasDocument({ measureText: 10 });
    area = buildHood(new THREE.Scene());
  });

  it('every spot is open ground, clear of the finds, the carried things and the errands', () => {
    const errands = Object.values(ERRAND_SPOTS.neighborhood);
    for (const [id, p] of Object.entries(spots)) {
      if (id !== 'woman') expect(area.colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.05), `${id} on open ground`).toBe(true);
      expect(isWalkableAt(area, p.x, p.z) || id === 'woman' || id === 'hollow', `${id} walkable`).toBe(true);
      for (const q of [...area.collectibles, ...propsFor('neighborhood').carryables]) expect(Math.hypot(p.x - q.x, p.z - q.z), `${id} by ${q.id}`).toBeGreaterThan(1.8);
      for (const q of errands) expect(Math.hypot(p.x - q.x, p.z - q.z), `${id} by an errand`).toBeGreaterThan(2.5);
    }
  });
  it('the dog’s patch is on his lawn, where a creeping cat is not noticed and a trotting one is', () => {
    const yard = propsFor('neighborhood').dogYard;
    expect(inYard(yard, L.PATCHES.dog.x, L.PATCHES.dog.z)).toBe(true);
    for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) {
      const p = { x: L.PATCHES.dog.x + dx, z: L.PATCHES.dog.z + dz };
      expect(dogNotices(yard, p, { stalking: true })).toBe(false);
    }
    expect(dogNotices(yard, L.PATCHES.dog, {})).toBe(true);
    for (const p of [L.PATCHES.squirrel, L.PATCHES.mouse, L.WOMAN]) expect(inYard(yard, p.x, p.z)).toBe(false);
  });
  it('all of it is on the story’s own lawn', () => {
    for (const [id, p] of Object.entries(spots)) expect(p.x >= L.LAWN.minX && p.x <= L.LAWN.maxX && p.z >= L.LAWN.minZ && p.z <= L.LAWN.maxZ, id).toBe(true);
  });
  it('one trip covers all three patches, and no job’s opening trouble is by a spot', () => {
    for (const p of Object.values(L.PATCHES)) expect(Math.hypot(p.x, p.z)).toBeGreaterThan(L.AWAY_R); // (the crossroads is far enough)
    // the seed job's feeder and squirrel, the gate's boy; the glasses job is quiet while the story runs
    for (const [x, z] of [[-4.4, 38.5], [-2, 38.5], [-7.5, 11]]) for (const [id, p] of Object.entries(spots)) expect(Math.hypot(p.x - x, p.z - z), id).toBeGreaterThan(8);
  });
});

describe('what the world answers with', () => {
  // the walk's own audio and particles, listened to
  function ears(b) {
    const heard = [], puffs = [];
    const audio = {};
    for (const name of ['findChime', 'unlockFanfare', 'playTune', 'chime', 'landThump', 'trill']) audio[name] = () => heard.push(name);
    audio.whiskerPing = () => {}; // silent: the Park's keyed mouse (gm-park-4) is within a Whisker Sense cat's range here
    b.story().host.walk.audio = audio;
    b.session.fx = { ...b.session.fx, burst: (at) => puffs.push({ x: at.x, y: at.y, z: at.z }) };
    return { heard, puffs, clear() { heard.length = 0; puffs.length = 0; } };
  }
  const by = (p) => (q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.1;

  it('a sniffed clue: her nose goes down to it, a chime, and a little lifts off it', () => {
    const b = bot(atHome());
    const e = ears(b);
    for (const [spot, text] of [[L.PEG, 'E — sniff the thread on the peg'], [L.DRAG_FROM, 'E — sniff the line in the dirt']]) {
      e.clear();
      b.session.sniffTime = 0;
      b.go({ x: spot.x - 0.5, z: spot.z + 0.2 });
      b.press(text);
      expect(b.session.sniffTime).toBeGreaterThan(0);
      expect(e.heard).toContain('findChime');
      expect(e.puffs.some(by(spot))).toBe(true);
      // she has turned to it (the model faces -z)
      const yaw = b.session.cat.rotation.y, to = { x: spot.x - b.session.cat.position.x, z: spot.z - b.session.cat.position.z };
      expect((-Math.sin(yaw) * to.x - Math.cos(yaw) * to.z) / Math.hypot(to.x, to.z)).toBeGreaterThan(0.99);
    }
    b.end();
  }, 90_000);

  it('the wool she sets down is a patch on the lawn and a sound; ending the wait is a burst and a chime, with no call from the wool (?cues on)', () => {
    const b = bot(atHome());
    clues(b);
    const e = ears(b);
    const who = 'squirrel', at = L.PATCHES[who];
    expect(b.object(`woolPatch:${who}`).visible).toBe(false);
    b.go(at);
    e.clear();
    b.press('E — hook a strand of wool here');
    const wool = b.object(`woolPatch:${who}`);
    expect(wool.visible).toBe(true);
    wool.geometry.computeBoundingBox();
    expect(wool.geometry.boundingBox.getCenter(new THREE.Vector3()).distanceTo(new THREE.Vector3(at.x, 0.05, at.z))).toBeLessThan(0.3);
    expect(e.heard).toContain('trill');
    for (const other of L.SUSPECTS.filter((w) => w !== who)) { b.go(L.PATCHES[other]); b.press('E — hook a strand of wool here'); }
    b.go(FAR);
    b.frames(L.AWAY_S - 1);
    e.clear();
    b.frames(2);
    expect(b.has(FLAG.STUB_DOG | FLAG.STUB_SQUIRREL | FLAG.STUB_MOUSE)).toBe(true);
    expect(e.heard).toContain('chime');
    for (const w of L.SUSPECTS) { expect(e.puffs.some((q) => by(L.PATCHES[w])(q) && q.y < 1)).toBe(true); expect(b.object(`woolPatch:${w}`).visible).toBe(false); }
    const c = sockCue({ st: readState(b.rec()), lying: ['stub-dog', 'stub-squirrel', 'stub-mouse'], fetched: false, following: false, canOpen: false }, FAR, { watching() {}, everybody() {} });
    expect(c.key).toBe('stub');
    expect(c.take).toHaveLength(3);
    expect(c.take.some(by(L.PATCHES.mouse))).toBe(true);
    expect(c.take.some(by(c.goal))).toBe(true); // a stub is still where to go
    expect(c.caller).toBeFalsy(); // nobody is there, so no Call rings
    b.end();
  }, 90_000);

  it('?cues=0: no wool patch, no burst, no chime when the wait ends', () => {
    setCuesForced(false);
    try {
      const b = bot(atHome());
      clues(b);
      const e = ears(b);
      traps(b);
      for (const w of L.SUSPECTS) expect(b.object(`woolPatch:${w}`).visible).toBe(false);
      b.go(FAR);
      b.frames(L.AWAY_S + 1);
      expect(e.heard).not.toContain('chime');
      expect(e.puffs.filter((q) => q.y < 1)).toEqual([]); // (the cue engine, loaded before the flag went off, answers higher up)
      b.end();
    } finally { setCuesForced(null); }
  }, 90_000);

  it('what the woman does with a stub is as it always was (a table of show())', () => {
    const got = [];
    for (const mouth of ['', 'stub-dog', 'stub-squirrel', 'stub-mouse', 'pompom', 'sock1']) {
      for (const named of [0, 1024]) {
        for (const trail of [0, 1, 2]) {
          const r = show({ flags: named | 7, mouth, trail, open: 0 });
          got.push(r ? [mouth, named, trail, r.result, r.st.mouth, r.st.flags, r.st.trail] : [mouth, named, trail, null]);
        }
      }
    }
    const rows = [['stub-dog', 0, 0, 'wrong', '', 519, 1], ['stub-dog', 0, 1, 'wait', 'stub-dog', 7, 1], ['stub-dog', 0, 2, 'wait', 'stub-dog', 7, 2],
      ['stub-squirrel', 0, 0, 'wrong', '', 519, 2], ['stub-squirrel', 0, 1, 'wait', 'stub-squirrel', 7, 1], ['stub-squirrel', 0, 2, 'wait', 'stub-squirrel', 7, 2],
      ['stub-mouse', 0, 0, 'right', '', 1031, 0], ['stub-mouse', 0, 1, 'wait', 'stub-mouse', 7, 1], ['stub-mouse', 0, 2, 'wait', 'stub-mouse', 7, 2]];
    expect(got.filter((r) => r[3] !== null)).toEqual(rows);
    expect(got.filter((r) => r[3] === null)).toHaveLength(27);
  });

  it('not yet: a shrug, two falling notes, and dust along the trail to follow first', () => {
    const b = bot(atHome());
    clues(b); traps(b); stubs(b);
    name(b, 'dog');
    const e = ears(b);
    b.go(woman);
    carry(b, 'mouse');
    b.go(woman);
    e.clear();
    b.press('E — show her the stub of wool');
    expect(b.story().host.walk.audio).toBeTruthy();
    expect(e.heard).toEqual(['playTune']);
    expect(e.puffs.some(by(L.WRONG_TRAILS[0].to))).toBe(true);
    expect(b.held()).toBe('stub of wool');
    b.end();
  }, 90_000);

  it('the cap: a fanfare, she waves, and the cap comes down over the cat and then is gone', () => {
    const b = bot(atHome());
    const e = ears(b);
    toNest(b); warm(b);
    expect(b.object('prize')).toBeUndefined();
    e.clear();
    socks(b);
    expect(e.heard.filter((n) => n === 'unlockFanfare')).toHaveLength(1);
    const cap = b.object('prize');
    expect(cap?.visible).toBe(true);
    const high = cap.position.y;
    b.frames(1.6);
    expect(cap.position.y).toBeLessThan(high - 0.3);
    expect(Math.hypot(cap.position.x - b.session.cat.position.x, cap.position.z - b.session.cat.position.z)).toBeLessThan(0.01);
    b.frames(3);
    expect(cap.visible).toBe(false);
    b.end();
  }, 120_000);

  it('lets a cat who crept up to the yard dog stop there, until the story is told', () => {
    const b = bot(atHome());
    expect(b.story().softPaws()).toBe(true);
    toNest(b); warm(b); socks(b);
    expect(b.story().softPaws()).toBe(false);
    b.end();
    // the walk's frame hands the dog the story's word, and nothing held, and no pounce
    expect(readSource('src/boot/walkframe.js')).toContain('still: !!session.story?.softPaws() && !player.inputActive && !((session.pounceTime ?? 0) > 0)');
  }, 120_000);
});

describe('the three stubs', () => {
  // each as the follow camera sees it: its footprint, and the colours it is painted
  const look = (id) => {
    const m = stubMesh(id);
    m.geometry.computeBoundingBox();
    const size = m.geometry.boundingBox.getSize(new THREE.Vector3());
    const p = m.geometry.attributes.position, c = m.geometry.attributes.color;
    const area = new Map(); // surface of each colour, m²
    const [a, b, d, u, v] = Array.from({ length: 5 }, () => new THREE.Vector3());
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
      const k = new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex();
      area.set(k, (area.get(k) ?? 0) + u.subVectors(b, a).cross(v.subVectors(d, a)).length() / 2);
    }
    const total = [...area.values()].reduce((x, y) => x + y, 0);
    const light = (hex) => { const k = new THREE.Color(hex); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
    return { size, area, mean: [...area].reduce((x, [hex, s]) => x + light(hex) * s, 0) / total, light };
  };
  it('are big and told apart by shape and by light and dark, while dog and mouse share their mud and squirrel and mouse their bite', () => {
    const dog = look('stub-dog'), squirrel = look('stub-squirrel'), mouse = look('stub-mouse');
    for (const s of [dog, squirrel, mouse]) expect(s.size.x).toBeGreaterThan(0.45);
    // the torn one's wisps fan far wider than a nibbled end
    expect(dog.size.z).toBeGreaterThan(mouse.size.z * 1.5);
    expect(mouse.size.z).toBeCloseTo(squirrel.size.z, 1);
    // muddy ones are far darker than the earth they lie on; the clean one is not
    const earth = dog.light(0x9a7650);
    for (const s of [dog, mouse]) expect(s.mean).toBeLessThan(earth * 0.65);
    expect(squirrel.mean).toBeGreaterThan(mouse.mean * 2);
    // the broken end is the same red on all three: its colour says nothing, its shape does
    for (const s of [dog, squirrel, mouse]) expect(s.area.has(0xff5a66)).toBe(true);
  });
});

describe('what it draws', () => {
  const tris = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

  it('stays small: its triangles and its draws, through the whole story', () => {
    const h = atHome();
    const b = bot(h);
    let most = 0, meshes = 0;
    const measure = (on = b) => {
      let n = 0, k = 0;
      const mine = [on.session.scene.getObjectByName('sockStory'), ...on.session.carry.items.list.filter((i) => i.id.startsWith('story-neighborhood-')).map((i) => i.mesh)];
      for (const root of mine) root.traverse((m) => { if (m.isMesh && seen(m)) { n += tris(m); k++; } });
      most = Math.max(most, n);
      meshes = Math.max(meshes, k);
    };
    b.frames(0.2); measure();
    clues(b); traps(b); measure();
    stubs(b); measure();
    name(b, 'mouse'); measure();
    b.gait.stalking = true;
    b.go(beside(L.NEST, -0.4, 0.5)); b.frames(0.5); measure();
    warm(b); measure();
    socks(b); measure();
    b.end();
    const c = bot(h);
    c.go(woman); c.press('E — see what is wrong'); measure(c);
    c.end();
    process.stderr.write(`sock story: ${Math.round(most)} triangles, ${meshes} meshes\n`);
    expect(most).toBeGreaterThan(800);
    expect(most).toBeLessThanOrEqual(6000);
    expect(meshes).toBeLessThanOrEqual(60);
  }, 120_000);
});

describe('the toast when the mystery is solved', () => {
  it('says she solved it, not that she spotted it', async () => {
    const { discoveryText } = await import('../src/ui/hud.js');
    const { AWARD } = await import('../src/placestory/neighborhood/index.js');
    expect(discoveryText({ type: 'quest', label: AWARD })).toBe('You solved The Odd Sock Mystery');
  });
});

// ---- cut scenes, slice 4a: the Neighbourhood (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as NB_SCENES } from '../src/placestory/neighborhood/scenes.js';
import { validateScene as NB_validate, sceneTimeline as NB_timeline, shotAt as shotAt_NB } from '../src/scenes/validate.js';
import { hasPhrase as NB_hasPhrase } from '../src/clanphrases.js';
import { readSource as NB_readSource } from './helpers/readsrc.js';
describe('cut scenes: Neighbourhood', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(NB_SCENES.map((s) => s.id)).toEqual(['neighborhood-open', 'neighborhood-end']);
    for (const s of NB_SCENES) expect(NB_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...NB_readSource('src/placestory/neighborhood/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(NB_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.neighborhood\.(open|end)\.[a-z]$/);
      expect(NB_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of NB_SCENES) {
      const tl = NB_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of NB_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = NB_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => shotAt_NB(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});

// Every press answers (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, slice 3): the two clues she sniffs answer
// look, with a line near the action (src/answers/index.js, the ledger). A real walk, as the rows above.
describe('every press answers: the Odd Sock Mystery', () => {
  it('sniffing the thread on the peg and the line in the dirt answers look, each with its own line', () => {
    const b = bot(atHome());
    for (const [spot, text, line] of [[L.PEG, 'E — sniff the thread on the peg', 'A loose strand of wool.'], [L.DRAG_FROM, 'E — sniff the line in the dirt', 'A line dragged through the dirt.']]) {
      b.go({ x: spot.x - 0.5, z: spot.z + 0.2 });
      const before = ANS.getLedger()?.count ?? 0;
      b.press(text);
      // the sniff answers look with its line; a step that then ends is answered by the cue story's own success (cuestory.js) too
      expect(ANS.getLedger()?.count).toBeGreaterThan(before);
      expect(ANS.getLedger()?.recent).toContain('look');
      expect(ANS.getLedger()?.lastLine).toBe(line);
    }
    b.end();
  }, 90_000);
});
