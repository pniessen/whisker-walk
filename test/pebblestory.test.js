// Pebble on Gull Rock (src/placestory/lighthouse/): the start rule, both paths walked by a bot through a real walk (with
// Long Leap, and with its trial ready and not yet held), resting, the cards, the job, and the drawn things.
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument, anything } from './helpers/walkharness.js';
import { fakeTrialPage } from './helpers/trialpage.js';
import { route } from './helpers/lighthousepath.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { loadPlaceStory, placeStoryHere } from '../src/placestory/hook.js';
import { story, chapterDue, waitsOf } from '../src/placestory/lighthouse/index.js';
import * as S from '../src/placestory/lighthouse/spots.js';
import { pebbleCue } from '../src/placestory/lighthouse/cue.js';
import { PEBBLE_LINES } from '../src/placestory/lighthouse/words.js';
import { buildThings, coil, blanket } from '../src/placestory/lighthouse/things.js';
import { writePlaceStory, storyRecord } from '../src/placestory/change.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { cardText } from '../src/ui/storycard.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { createTrialRunner, runnerOpts } from '../src/trials/index.js';
import { coursesFor } from '../src/trials/courses.js';
import { phrase } from '../src/clanphrases.js';
import { hasSkill } from '../src/skills.js';
import { renderSkillsHtml } from '../src/ui/skillsheet.js';
import { coop } from '../src/coopseam.js';
import * as L from '../src/world/lighthouseplan.js';

const KITTEN = 'lighthouse-job-kitten';
const DT = 1 / 20;
const record = (p, change) => p.savePlaceStory((state) => writePlaceStory(state, 'lighthouse', change));

// A save: Pebble brought home `kitten` times, Long Leap held, its trial ready, or neither. The tabby she walks starts
// at Agility 2: a ready trial is her third star, and Long Leap is on her own record.
const catRecord = (p, { ready, held }) => { p.state.catStats.tabby = { grow: { speed: 0, agility: ready ? 1.5 : 0, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: held ? ['long-leap'] : [] }; };
const setUp = ({ held = false, ready = true, kitten = 2, before = () => {} } = {}) => (p) => {
  p.state.unlocked.areas.push('lighthouse');
  p.setArea('lighthouse');
  p.state.journal.lhjobkitten = kitten;
  if (ready) p.state.feats.leap = 15;
  p.state.skills = held ? ['long-leap'] : [];
  catRecord(p, { ready, held });
  p.state.trialRule = 1;
  before(p);
};

let h = null;
let session = null;
let prompts = [];
let interactions = null;
let actions = null;

let audioSpy = null; // when set, the walk's audio (a test row that listens for Pebble's mew)
function walk(opts = {}, start = {}) {
  h = walkHarness({ save: setUp(opts), ...(audioSpy ? { audio: audioSpy } : {}) });
  return again(start);
}
// Another walk on the same save.
function again(start = {}) {
  if (session) h.w.endWalk();
  h.w.startWalk({ areaOverride: 'lighthouse', ...start });
  session = h.getSession();
  prompts = [];
  const player = { speed: 0, zooming: false, inWater: false, swimming: false, perchY: 0, forward: () => new THREE.Vector3(0, 0, -1), halt() {}, canFloat: false };
  const noop = () => {};
  const deps = {
    MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast: noop, setObjective: noop, setBadges: noop },
    audio: { trill: noop, whiskerPing: noop }, catVoice: noop, snapPhoto: noop, petNameFor: () => 'x', completeBoop: noop,
  };
  interactions = createInteractions(deps);
  actions = createInteractActions({ ...deps, interactions });
  return session;
}
const cats = () => session.areaLife.cats;
const rec = () => storyRecord(h.progression.state, 'lighthouse');
const held = () => session.carry.mouth.held?.id?.replace('story-lighthouse-', '') ?? null;
const item = (id) => session.carry.items.list.find((i) => i.id === `story-lighthouse-${id}`);
const object = (name) => session.scene.getObjectByName(name);

function tick(seconds = DT, t0 = 0) {
  for (let i = 0; i < Math.ceil(seconds / DT); i++) {
    session.story?.update(DT, t0 + i * DT, session.cat.position);
    session.areaLife.update?.(DT, 0, session.cat.position, h.camera, session);
    session.carry.items.update();
  }
}
// Puts her paws at a spot (the walking itself is checked on the real plan below) and gives the story a moment.
function stand(spot, y = null) {
  session.cat.position.set(spot.x, y ?? session.ground.y(spot.x, spot.z), spot.z);
  tick(0.1);
}
const prompt = () => { prompts.length = 0; interactions.updateInteractions(session); return prompts.at(-1) ?? null; };
// Presses the action button; returns what the prompt said.
function press() {
  const said = prompt();
  interactions.handleInteract(session);
  tick(0.1);
  return said;
}
const pickUp = (id) => {
  const it = item(id);
  stand({ x: it.mesh.position.x, z: it.mesh.position.z });
  expect(press()).toBe(id === 'blanket' ? phrase('pebble.take.blanket') : phrase('pebble.take', phrase(`pebble.coil.${id}`)));
  expect(held()).toBe(id);
};
const tryAtPost = (id) => {
  pickUp(id);
  stand(S.NEAR_POST);
  expect(press()).toBe(phrase('pebble.tie'));
};
// The real long gap, by the jump button.
function leap(id) {
  const hop = session.areaData.traversal.hops.find((x) => x.id === id);
  session.cat.position.set(hop.x0, hop.y0, hop.z0);
  session.cat.rotation.set(0, Math.atan2(-(hop.x1 - hop.x0), -(hop.z1 - hop.z0)), 0);
  actions.doPounceOrClimb(session);
  return !!session.traversal.hop;
}
function land() {
  const player = { perchY: 0, halt() {}, setInputYaw() {}, stickInput: (v) => { v.x = 0; v.z = 0; return v; }, inputActive: false, viewYaw: () => 0, setViewYaw() {}, speedFactor: 1 };
  for (let i = 0; i < 200 && session.traversal.hop; i++) session.traversal.update(DT, 0, { cat: session.cat, player, session });
}

// From the rock's post hooked to Pebble home, as the bot does it.
function finishFromLine() {
  stand(S.PEBBLE_AT);
  tick(14); // the basket slides over, Pebble sniffs it and will not climb in, and it comes back
  pickUp('blanket');
  stand(S.NEAR_POST);
  expect(press()).toBe(phrase('pebble.put'));
  tick(6); // over it goes, and she climbs aboard
  for (let i = 0; i < S.PULLS; i++) {
    expect(press()).toBe(phrase('pebble.pull'));
    tick(1);
  }
}

beforeAll(async () => {
  await areas.ensureAll(['lighthouse']);
  await loadPlaceStory('lighthouse', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); });
afterEach(() => {
  if (session) h.w.endWalk();
  session = null; h = null; coop.two = false;
  delete globalThis.document;
});

describe('when the chapter is on', () => {
  const state = (over = {}) => ({ journal: { lhjobkitten: 2 }, feats: { leap: 15 }, skills: [], trialRule: 1, ...over });
  const fresh = { done: 0, flags: 0 };
  it('needs the kitten brought home twice, and Long Leap or its trial ready', () => {
    expect(chapterDue(state({ skills: ['long-leap'] }), fresh)).toBe(true);
    expect(chapterDue(state(), fresh)).toBe(true);
    expect(chapterDue(state({ feats: { leap: 14 } }), fresh)).toBe(false);
    expect(chapterDue(state({ journal: { lhjobkitten: 1 }, skills: ['long-leap'] }), fresh)).toBe(false);
    expect(chapterDue(state({ skills: ['long-leap'] }), { done: 1, flags: 0 })).toBe(false);
  });
  it('rests after three walks without the skill, and comes back with it', () => {
    expect([0, 1, 3, 7].map(waitsOf)).toEqual([0, 1, 2, 3]);
    expect(chapterDue(state(), { done: 0, flags: 3 })).toBe(true);
    expect(chapterDue(state(), { done: 0, flags: 7 })).toBe(false);
    expect(chapterDue(state(), { done: 0, flags: 7 }, true)).toBe(true); // the same walk picked up again
    expect(chapterDue(state({ skills: ['long-leap'] }), { done: 0, flags: 7 })).toBe(true);
  });
  it('is not in a room, and a second cat pauses it', () => {
    walk({ held: true }, { roomSeed: 5 });
    expect(session.story).toBeNull();
    expect(cats().state).toBe('hidden');
    again();
    expect(session.story).toBeTruthy();
    coop.two = true;
    stand(S.NEAR_POST);
    expect(prompt()).not.toBe(phrase('pebble.tie'));
    expect(rec().step).toBe(0);
  });
  it('a second cat joining mid-walk puts back what she holds', () => {
    walk({ held: true });
    pickUp('frayed');
    coop.two = true;
    tick(0.2);
    expect(held()).toBeNull();
    expect(item('frayed').onGround).toBe(true);
  });
  it('leaves the place as it was when it is not due: usual card, the kitten job, nothing saved', () => {
    for (const opts of [{ held: true, kitten: 1 }, { ready: false }]) {
      walk(opts);
      expect(session.story).toBeNull();
      expect(placeStoryHere('lighthouse')).toBe(false);
      expect(cats().state).toBe('hidden');
      expect(object('pebble:posts')).toBeUndefined();
      expect(cardText('lighthouse', h.progression.state).title).not.toBe(phrase('pebble.title'));
      expect(h.progression.state.placeStories).toEqual({});
      h.w.endWalk(); session = null;
    }
  });
  it('quiets no place job, started or not', () => {
    expect(PLACE_STORIES.lighthouse.quiet).toBeUndefined();
    expect(PLACE_STORIES.roofs.quiet).toBeUndefined();
  });
});

describe('the spots, on the real plan', () => {
  const area = L.lighthouseArea();
  it('every coil, the blanket and the near post can be walked to from the spawn and to the post', () => {
    for (const s of [...S.COILS, S.BLANKET_AT, S.LAY_AT, S.BISCUIT_AT]) {
      expect(route(area, area.spawn, s), `${s.x},${s.z}`).not.toBeNull();
      expect(route(area, s, S.NEAR_POST), `${s.x},${s.z} to the post`).not.toBeNull();
    }
  });
  it('the rock post and Pebble are on Gull Rock, clear of where the leap lands', () => {
    const to = area.traversal.hops.find((x) => x.id === 'long-gull-out');
    for (const s of [S.FAR_POST, S.PEBBLE_AT]) {
      expect(Math.hypot(s.x - L.GULL_ROCK.x, s.z - L.GULL_ROCK.z)).toBeLessThan(L.GULL_ROCK.land);
      expect(Math.hypot(s.x - to.x1, s.z - to.z1)).toBeGreaterThan(1.7);
      expect(area.ground.y(s.x, s.z)).toBe(S.TOP);
    }
    expect(area.ground.y(S.NEAR_POST.x, S.NEAR_POST.z)).toBe(S.TOP);
  });
});

describe('the drawn things', () => {
  const triangles = (o) => { let n = 0; o.traverse((m) => { if (m.geometry) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }); return n; };
  const size = (o) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).x;
  it('big and small, furry and smooth are told apart by shape, not only colour', () => {
    const [frayed, short, sound] = S.COILS.map(coil);
    expect(size(frayed)).toBeGreaterThan(size(short) * 1.7);
    expect(size(sound)).toBeGreaterThan(size(short) * 1.7);
    expect(frayed.children.length).toBeGreaterThanOrEqual(sound.children.length + 12); // the tufts
  });
  it('posts, lines, basket, blanket and coils stay within 1,500 triangles', () => {
    const n = [...buildThings().all, ...S.COILS.map(coil), blanket()].reduce((sum, o) => sum + triangles(o), 0);
    console.log(`pebble story triangles: ${n}`);
    expect(n).toBeLessThanOrEqual(1500);
  });
  it('its words are plain', () => {
    withOffWords(() => expect(Object.keys(PEBBLE_LINES).map((id) => bannedIn(phrase(id, 'rope'))).filter(Boolean)).toEqual([]));
  });
});

describe('with Long Leap', () => {
  it('sees, tries the coils, hooks the line, is refused, fetches the blanket and hauls Pebble home', () => {
    walk({ held: true });
    expect(session.story).toBeTruthy();
    expect(cats().state).toBe('story'); // no kitten job beside the chapter
    expect(cats().promptAt(cats().meshes.kitten.position)).toBeNull();
    expect(cardText('lighthouse', h.progression.state).lines).toEqual([phrase('pebble.card')]);
    expect(object('lighthouse:storyprints')?.visible).toBe(true);
    expect(rec().step).toBe(0);
    stand(S.NEAR_POST);
    expect(rec().step).toBe(1);
    expect(cardText('lighthouse', h.progression.state).lines).toEqual([phrase('pebble.card.still')]);
    const { mother, kitten } = cats().meshes;
    expect(mother.visible && kitten.visible).toBe(true);
    expect(Math.hypot(kitten.position.x - L.GULL_ROCK.x, kitten.position.z - L.GULL_ROCK.z)).toBeLessThan(L.GULL_ROCK.land);

    // each coil gives its own result, and a wrong one goes back where it was
    for (const id of ['frayed', 'short']) {
      tryAtPost(id);
      expect(held()).toBeNull();
      const rope = object('pebble:rope');
      expect(rope.visible).toBe(true);
      tick(1.5);
      expect(object('pebble:splash').visible).toBe(id === 'frayed');
      tick(1.5);
      expect(rope.visible).toBe(false);
      const c = S.COILS.find((x) => x.id === id);
      expect(item(id).onGround).toBe(true);
      expect([item(id).mesh.position.x, item(id).mesh.position.z]).toEqual([c.x, c.z]);
    }
    expect(object('pebble:glint').visible).toBe(true); // after two wrong ones the right one glints
    tryAtPost('sound');
    tick(3);
    expect(held()).toBe('sound'); // she keeps the end to carry across
    expect(object('pebble:glint').visible).toBe(false);
    expect(prompt()).not.toBe(phrase('pebble.tie'));

    // across the long gap, rope and all
    expect(leap('long-gull-out')).toBe(true);
    land();
    expect(held()).toBe('sound');
    // Pebble cannot be taken: she is lifted and set down, and no button takes her across
    stand(S.PEBBLE_AT, S.TOP);
    expect(press()).toBe(phrase('pebble.carry'));
    expect(session.story.jump()).toBe(true);
    expect(leap('long-gull-back')).toBe(false);
    expect(held()).toBe('sound');
    tick(2.5);
    expect(session.story.jump()).toBe(false);
    expect(Math.hypot(kitten.position.x - S.PEBBLE_AT.x, kitten.position.z - S.PEBBLE_AT.z)).toBeLessThan(0.05);

    stand(S.FAR_POST, S.TOP);
    expect(press()).toBe(phrase('pebble.hook'));
    expect(rec().step).toBe(2);
    expect(object('pebble:line').visible).toBe(true);
    expect(held()).toBeNull();
    const paid = [];
    session.story.host.walk.log.awardOnce = (type, key, label) => { paid.push([type, key, label]); return 25; };
    finishFromLine();
    expect(rec().done).toBe(1);
    expect(paid.filter(([type]) => type === 'quest')).toEqual([['quest', 'placestory-lighthouse', phrase('pebble.award')]]);
    tick(25);
    expect(cats().state).toBe('home'); // indoors; the kitten job does not start again on this walk
    expect(cats().promptAt(cats().meshes.kitten.position)).toBeNull();
    expect(cardText('lighthouse', h.progression.state).title).not.toBe(phrase('pebble.title'));

    // the walk after: the mended line stays up, the kitten job is back, and nothing pays again
    again();
    expect(object('pebble:line')).toBeTruthy();
    expect(object('pebble:basket')).toBeTruthy();
    expect(cats().state).toBe('hidden');
    expect(placeStoryHere('lighthouse') && cardText('lighthouse', h.progression.state).title === phrase('pebble.title')).toBe(false);
    expect(session.story.host.finish('again')).toBe(false);
  }, 90_000);

  it('left after the line is up: back, it goes straight to Pebble and the basket', () => {
    walk({ held: true, before: (p) => record(p, { step: 2 }) });
    expect(object('pebble:line').visible).toBe(true);
    expect(item('sound').onGround).toBe(false);
    expect(cardText('lighthouse', h.progression.state).lines).toEqual([phrase('pebble.card.still'), phrase('pebble.card.line')]);
    finishFromLine();
    expect(rec().done).toBe(1);
  }, 90_000);

  it('a job has Biscuit and her mouth until it ends; the story is as it was after', () => {
    walk({ held: true });
    pickUp('frayed');
    const { mother } = cats().meshes;
    const lip = mother.position.clone();
    session.job = { active: true, update() {}, afterCamera() {}, dispose() {}, snapshot: () => null };
    mother.position.set(0, 0, 30); // the job's
    tick(1);
    expect(held()).toBeNull();
    expect(item('frayed').onGround).toBe(true);
    expect(mother.position.x).toBe(0); // the story leaves her to the job
    stand(S.NEAR_POST);
    expect(prompt()).not.toBe(phrase('pebble.tie'));
    session.job = { ...session.job, active: false, done: true, over: false }; // its finish scene still has her
    tick(0.5);
    expect(mother.position.x).toBe(0);
    session.job = null;
    tick(0.5);
    expect(mother.position.distanceTo(lip)).toBeLessThan(0.3); // back to the lip, not the porch
    tryAtPost('sound');
  }, 90_000);

  it('a story walk ended or broken gives the cats back', () => {
    walk({ held: true });
    const life = cats();
    session.story.dispose();
    expect(life.state).toBe('hidden');
    expect(session.trialStory).toBeNull();
  }, 90_000);
});

describe('with the trial ready and not yet held', () => {
  // The real runner over the walk, with a stand-in page for its card.
  function course() {
    const page = fakeTrialPage();
    const opts = runnerOpts(session, { progression: h.progression, areaId: 'lighthouse', hud: null, player: { perchY: 0, halt() {} }, overlay: null, celebration: null, onPass: (id) => h.progression.recordSkillUnlocks([id]) }, () => true);
    const runner = createTrialRunner({ ...opts, input: { doc: page.doc, win: undefined, nav: page.nav }, quiet: () => !session.traversal.hop });
    const run = (seconds) => { for (let i = 0; i < Math.ceil(seconds / DT); i++) { tick(DT); runner.update(DT); } };
    return { page, runner, run };
  }
  const click = (c, id) => c.page.button(phrase(id)).on.click();

  it('the offer waits until she has seen Pebble; a failed try, a retry, a pass, and the rest of the story', () => {
    walk();
    expect(session.story).toBeTruthy();
    expect(rec().flags).toBe(1); // one chapter walk without the skill
    const c = course();
    session.cat.position.set(14, 0, 36);
    c.run(8);
    expect(c.page.card()).toBeUndefined(); // not before she has seen Pebble

    // she can try ropes at once, and the right one waits at the post
    tryAtPost('sound');
    tick(3);
    expect(held()).toBeNull();
    expect([item('sound').mesh.position.x, item('sound').mesh.position.z]).toEqual([S.LAY_AT.x, S.LAY_AT.z]);
    expect(leap('long-gull-out')).toBe(false); // she looks across and backs off

    c.run(S.OFFER_WAIT + 1);
    expect(c.page.texts()).toContain(phrase('trial.offer'));
    click(c, 'trial.yes');
    session.cat.position.set(3, 0.1, 3); // down on the ground: a fail
    c.run(0.3);
    expect(c.page.texts()).toContain(phrase('trial.fail'));
    expect(rec().flags).toBe(7);
    expect(session.story).toBeTruthy(); // the retries stay for the rest of the walk
    click(c, 'trial.again');

    // through the hoops
    for (const hoop of coursesFor('lighthouse')[0].hoops) {
      session.cat.position.set(hoop.x, hoop.y, hoop.z);
      c.runner.update(0.001);
    }
    expect(hasSkill(h.progression.state, 'long-leap')).toBe(true);
    land();
    const to = session.areaData.traversal.hops.find((x) => x.id === 'long-gull-out');
    expect(Math.hypot(session.cat.position.x - to.x1, session.cat.position.z - to.z1)).toBeLessThan(0.2);
    c.runner.dispose();

    // Long Leap works back at once, and the rope is still by the post
    expect(leap('long-gull-back')).toBe(true);
    land();
    expect(item('sound').onGround).toBe(true);
    pickUp('sound');
    expect(leap('long-gull-out')).toBe(true);
    land();
    stand(S.FAR_POST, S.TOP);
    expect(press()).toBe(phrase('pebble.hook'));
    finishFromLine();
    expect(rec().done).toBe(1);
  }, 90_000);

  it('after a failed walk Pebble is home next walk, and the chapter returns with the skill', () => {
    walk();
    stand(S.NEAR_POST);
    session.trialStory.failed();
    again();
    expect(session.story).toBeNull();
    expect(cats().state).toBe('hidden'); // the kitten job is back
    expect(cardText('lighthouse', h.progression.state).title).not.toBe(phrase('pebble.title'));
    expect(PLACE_STORIES.lighthouse.journal.line(rec())).toBeNull();
    h.progression.recordSkillUnlocks(['long-leap']); // earned on the Rooftops
    again();
    expect(session.story).toBeTruthy();
    expect(cats().state).toBe('story');
    again();
    expect(session.story).toBeTruthy(); // and stays until she finishes
  }, 90_000);

  it('after three walks with no try it rests', () => {
    walk();
    again();
    again();
    expect(session.story).toBeTruthy();
    expect(rec().flags).toBe(7);
    again();
    expect(session.story).toBeNull();
    expect(rec()).toMatchObject({ done: 0, flags: 7 });
  }, 90_000);

  it('a walk picked up again is not counted twice', () => {
    walk();
    const resume = { seed: 9, stamp: 'walk-1', x: 1, z: 1, yaw: 0, startPoints: 0, discoveries: 0, greeted: 0, clanPaid: {}, carried: 0, collected: [], scenics: [], goals: [], paid: [], enemies: { scuffled: [], forgiven: [] }, tries: 1 };
    again({ resume });
    expect(session.story).toBeTruthy();
    expect(rec().flags).toBe(1);
  }, 90_000);
});

describe('two devices', () => {
  it('never moves the story backwards', () => {
    const base = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
    const out = mergePlaceStories({ lighthouse: { ...base, step: 3, done: 1, flags: 1 } }, { lighthouse: { ...base, step: 2, flags: 3 } }, undefined, true).lighthouse;
    expect(out).toMatchObject({ step: 3, done: 1, flags: 3 });
  });
  it('hands back nothing without the two cats', () => {
    expect(story.start({ session: {}, record: () => storyRecord({}, 'lighthouse'), progression: { state: {} } })).toBeNull();
  });
});

describe('the Skills tab', () => {
  it('says where a ready trial waits, and only then', () => {
    const line = (state) => renderSkillsHtml(state).includes('Trial ready');
    expect(line({ feats: { leap: 15 }, skills: [] })).toBe(true);
    expect(line({ feats: { leap: 14 }, skills: [] })).toBe(false);
    expect(line({ feats: { leap: 15 }, skills: ['long-leap'] })).toBe(false);
  });
});

describe('seeing Pebble is seen and heard (the clarity pass)', () => {
  afterEach(() => { audioSpy = null; setCuesForced(false); });
  const base = (more) => ({ step: 1, held: null, tied: false, wrong: 0, leaps: true, phase: 'hidden', pulls: 0, ...more });
  const listen = () => { const mew = vi.fn(); audioSpy = anything({ meow: mew }); return mew; };

  it('at the start the mark sits on Pebble, the coils twinkle, and the spots are as before', () => {
    const c = pebbleCue(base({ step: 0 }), { x: 0, z: 0 });
    expect(c).toMatchObject({ key: 'see', goal: { x: S.PEBBLE_AT.x, z: S.PEBBLE_AT.z, level: S.TOP } });
    expect(c.take).toHaveLength(3);
    expect(S.PEBBLE_AT).toEqual({ x: -46.1, z: -29.4 });
    expect(S.PORCH).toEqual({ x: -28, z: -7 });
    expect(S.COILS.map((k) => [k.id, k.x, k.z])).toEqual([['frayed', 3.4, 29], ['short', -32.5, -10.8], ['sound', -14.8, -19.4]]);
    expect([S.SEEN_R, S.TAKE_R, S.NEAR_R, S.FAR_R, S.PULLS]).toEqual([15, 0.9, 1.5, 1.2, 3]);
  });
  it('a coil in her mouth before she has seen Pebble leaves no take mark behind; put down, the marks come back', () => {
    for (const { id } of S.COILS) {
      const c = pebbleCue(base({ step: 0, held: id }), { x: 0, z: 0 });
      expect(c).toMatchObject({ key: 'see', goal: { x: S.PEBBLE_AT.x, z: S.PEBBLE_AT.z, level: S.TOP }, caller: { x: S.BISCUIT_AT.x, z: S.BISCUIT_AT.z } });
      expect(c.take ?? []).toEqual([]);
      expect(pebbleCue(base({ step: 0, held: id }), { x: 1, z: 1 })).toBe(c); // asked every frame: nothing is built
    }
    expect(pebbleCue(base({ step: 0 }), { x: 0, z: 0 }).take).toHaveLength(3);
  });
  it('the mark moves from Pebble to the first coil once she is seen', () => {
    const here = { x: S.COILS[0].x + 1, z: S.COILS[0].z };
    const next = pebbleCue(base({ step: 1 }), here);
    expect(next.key).toBe('rope0');
    expect(next.goal).toEqual({ x: S.COILS[0].x, z: S.COILS[0].z });
  });
  it('reaching Pebble plays one mew with ?cues=1, and nothing new with ?cues=0', () => {
    for (const [on, plays] of [[true, 1], [false, 0]]) {
      setCuesForced(on);
      const mew = listen();
      walk({ held: true });
      expect(rec().step).toBe(0);
      stand(S.NEAR_POST);
      stand(S.NEAR_POST);
      expect(rec().step).toBe(1);
      expect(mew.mock.calls.filter((k) => k[3] === 'mew')).toHaveLength(plays);
      audioSpy = null;
    }
  });
});
