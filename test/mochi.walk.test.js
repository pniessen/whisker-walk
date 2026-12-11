// Mochi Grows Up, slice 1, on a real walk (src/placestory/mochi/): the switch, the greeting, the follower, the Up lesson, the bead.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { readdirSync } from 'node:fs';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { readSource } from './helpers/readsrc.js';
import { loadPlaceStory, setMochiForced } from '../src/placestory/hook.js';
import { storyRecord } from '../src/placestory/change.js';
import { createInteractions } from '../src/game/interactions.js';
import { coop } from '../src/coopseam.js';
import { FLAG_UP, STEP_GREETED, STEP_UP, joinMochi } from '../src/placestory/mochi/index.js';
import * as L from '../src/placestory/mochi/lesson.js';

const DT = 1 / 30;
const tick = () => new Promise((r) => setTimeout(r, 40));

describe('Mochi on a real walk', () => {
  beforeAll(() => areas.ensureAll(['neighborhood', 'park']));
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; setMochiForced(null); coop.two = false; });

  const at = async (place, { stage = 3, save = () => {} } = {}) => {
    const h = walkHarness({ save: (p) => { p.addPoints(9999); p.setTutorialFirst('done'); p.setKittenStage(stage); if (place !== 'neighborhood') { p.buy('areas', place); p.state.unlocked.areas.push(place); } p.setArea(place); save(p); } });
    await loadPlaceStory(place, false);
    h.w.startWalk({ areaOverride: place });
    await tick(); await tick();
    return { h, session: h.getSession() };
  };
  // one frame of what the walk does with her: the story, then the kitten's own update
  const frame = (session, t) => { session.story?.update(DT, t, session.cat.position); session.kittenEnc.update(DT, session.cat.position); };
  const frames = (session, secs, move) => { for (let i = 0, t = 0; i < secs / DT; i++, t += DT) { move?.(i); frame(session, t); } };
  const interactionsFor = (h, session, prompts) => createInteractions({
    MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
    player: { speed: 0, zooming: false, inWater: false, swimming: false, perchY: 0, forward: () => session.cat.position.clone().set(0, 0, -1), halt() {}, canFloat: false },
    progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {} },
    audio: { trill() {} }, catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
  });
  const gateOf = (session) => { const home = session.areaData.kittenHome ?? session.areaData.spawn; return { x: home.x + 3, z: home.z }; };

  it('switch off: the walk is as it is today, she circles her gate and nothing is fetched', async () => {
    setMochiForced(false);
    const { h, session } = await at('park');
    expect(session.story?.mochi).toBeUndefined(); // (the Park's own story, the Blackbirds' Tree, runs alone)
    const kit = session.kittenEnc.group;
    frames(session, 4);
    expect(kit.userData.jobHeld).toBeUndefined();
    const home = session.areaData.kittenHome ?? session.areaData.spawn;
    expect(Math.hypot(kit.position.x - home.x, kit.position.z - home.z)).toBeCloseTo(3, 1); // (her own circle)
    h.w.endWalk();
    const n = await at('neighborhood');
    expect(n.session.story?.mochi).toBeUndefined(); // (the Odd Sock story alone)
    n.h.w.endWalk();
  }, 120_000);

  it('switch on, before she is home (the trail, the meet): nothing changes', async () => {
    setMochiForced(true);
    const { h, session } = await at('neighborhood', { stage: 1 });
    expect(session.story?.mochi).toBeUndefined();
    h.w.endWalk();
  }, 120_000);

  it('switch on in the Park: she stands at the gate, and when she is greeted she falls in and follows on the cat’s track', async () => {
    setMochiForced(true);
    const { h, session } = await at('park');
    expect(session.story?.mochi).toBeTruthy();
    const kit = session.kittenEnc.group;
    frames(session, 1);
    expect(kit.userData.jobHeld).toBe(true);
    const gate = gateOf(session);
    expect(Math.hypot(kit.position.x - gate.x, kit.position.z - gate.z)).toBeLessThan(0.5);
    // the prompt and the nuzzle
    const prompts = [];
    const api = interactionsFor(h, session, prompts);
    session.cat.position.set(gate.x - 1, 0, gate.z);
    frame(session, 0);
    api.updateInteractions(session);
    expect(session.prompt?.kind).toBe('story');
    expect(prompts.at(-1)).toBe('E — nuzzle Mochi');
    api.handleInteract(session);
    expect(session.story.mochi.mode).toBe('circle');
    expect(storyRecord(h.progression.state, 'mochi').step).toBe(STEP_GREETED);
    frames(session, 2);
    expect(session.story.mochi.mode).toBe('follow');
    // the cat walks 40 m: she keeps up, behind her, and is never in the way
    const start = { x: session.cat.position.x, z: session.cat.position.z };
    let nearest = Infinity; let farthest = 0;
    frames(session, 14, () => {
      session.cat.position.x += 3 * DT;
      const d = Math.hypot(session.cat.position.x - kit.position.x, session.cat.position.z - kit.position.z);
      nearest = Math.min(nearest, d); farthest = Math.max(farthest, d);
    });
    expect(session.cat.position.x - start.x).toBeGreaterThan(40);
    expect(farthest).toBeLessThan(8);
    expect(Math.hypot(session.cat.position.x - kit.position.x, session.cat.position.z - kit.position.z)).toBeLessThan(4);
    expect(nearest).toBeGreaterThan(0.5); // (she does not run at her)
    // a couch walk joins: she is as she is today
    coop.two = true;
    frames(session, 1);
    expect(kit.userData.jobHeld).toBe(false);
    h.w.endWalk();
    expect(session.scene.children.includes(kit)).toBe(false);
  }, 120_000);

  it('not greeted, she trots after about ten metres, sits, and goes back to her gate', async () => {
    setMochiForced(true);
    const { h, session } = await at('park');
    const kit = session.kittenEnc.group;
    const gate = gateOf(session);
    session.cat.position.set(gate.x - 8, 0, gate.z); // (past her offer distance)
    frames(session, 1);
    expect(session.story.mochi.mode).toBe('trot');
    session.cat.position.set(gate.x - 30, 0, gate.z);
    let seen = new Set();
    frames(session, 20, () => seen.add(session.story.mochi.mode));
    expect(seen.has('sit')).toBe(true);
    expect(seen.has('home')).toBe(true);
    expect(session.story.mochi.mode).toBe('gate');
    expect(Math.hypot(kit.position.x - gate.x, kit.position.z - gate.z)).toBeLessThan(0.6);
    h.w.endWalk();
  }, 120_000);

  it('every hook the walk calls on the story is there (the walk’s frame calls afterCamera with no guard)', async () => {
    setMochiForced(true);
    for (const place of ['neighborhood', 'park']) {
      const { h, session } = await at(place);
      for (const hook of ['update', 'offer', 'afterCamera', 'settled', 'interact', 'meow', 'jump', 'busy', 'noClimb', 'softPaws', 'paw', 'dispose']) expect(typeof session.story[hook], `${place} ${hook}`).toBe('function');
      session.story.afterCamera(DT);
      h.w.endWalk();
    }
    // with no story of the place’s own, and with one: its hooks are passed on
    const walk = { progression: walkHarness().progression };
    const o = { place: 'park', note: (w, err) => { throw err; }, walk };
    expect(() => joinMochi({}, null, o).afterCamera(DT)).not.toThrow();
    const heard = [];
    const joined = joinMochi({}, { afterCamera: (dt) => heard.push(dt), paused: () => heard.push('paused') }, o);
    joined.afterCamera(DT); joined.paused();
    expect(heard).toEqual([DT, 'paused']);
  }, 120_000);

  it('while she follows, no nuzzle is offered, by her own line or the walk’s', async () => {
    setMochiForced(true);
    const { h, session } = await at('park');
    const gate = gateOf(session);
    session.cat.position.set(gate.x - 1, 0, gate.z);
    frame(session, 0);
    const prompts = [];
    const api = interactionsFor(h, session, prompts);
    api.updateInteractions(session);
    api.handleInteract(session);
    frames(session, 2);
    expect(session.story.mochi.mode).toBe('follow');
    const kit = session.kittenEnc.group;
    session.cat.position.set(kit.position.x - 0.8, 0, kit.position.z);
    api.updateInteractions(session);
    expect(prompts.at(-1)).not.toBe('E — nuzzle Mochi');
    h.w.endWalk();
  }, 120_000);

  it('the Up lesson: her can’t, three shows, three tries, the bead, saved as she goes; and nothing is said', async () => {
    setMochiForced(true);
    const { h, session } = await at('neighborhood');
    const perch = session.areaData.perches.find((p) => p.y >= L.UP_MIN_M && p.y <= 0.7);
    expect(perch).toBeTruthy();
    const kit = session.kittenEnc.group;
    const holds = [];
    const story = session.story;
    // (the walk's hud is the harness's stand-in: the toast hold is watched on the story's own walk object)
    const saved = () => storyRecord(h.progression.state, 'mochi');
    // greeted, and following
    const gate = gateOf(session);
    session.cat.position.set(gate.x - 1, 0, gate.z);
    frame(session, 0);
    story.mochi.interact();
    frames(session, 2);
    // the cat walks up to a bench and hops on, with her behind
    const foot = { x: perch.x - 3, z: perch.z };
    session.cat.position.set(foot.x, 0, foot.z);
    kit.position.set(foot.x - 2, 0, foot.z);
    frames(session, 4, () => { session.cat.position.x += 0.75 * DT; });
    expect(session.story.mochi.mode).toBe('follow');
    const up = () => { session.perched = perch; session.cat.position.set(perch.x, perch.y, perch.z); };
    const down = () => { session.perched = null; session.cat.position.set(perch.x - 1.2, 0, perch.z); };
    up();
    frames(session, 5);
    expect(story.mochi.lesson.s.phase === 'cant' || story.mochi.lesson.s.phase === 'watch').toBe(true);
    expect(saved().slot[0]).toBe(1); // (the lesson is open)
    frames(session, L.CANT_S);
    // three shows: down, and up again; each is saved in halves the moment it is made
    for (let i = 1; i <= 3; i++) {
      down(); frames(session, 1);
      up(); frame(session, 0);
      expect(saved().slot[1]).toBe(2 * i);
      frames(session, L.TRY_DELAY_S + L.TRY_S.win + 0.4);
      expect(story.mochi.lesson.s.tries).toBe(i);
    }
    expect(saved().flags & FLAG_UP).toBe(FLAG_UP);
    expect(saved().step).toBe(STEP_UP);
    expect(saved().slot.slice(0, 2)).toEqual([0, 0]);
    holds.push(story.mochi.lesson.beat());
    // the bead: a collar on her with one bead in the lesson's colour
    let beads = 0;
    kit.traverse((o) => { if (o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.03) beads++; });
    expect(beads).toBe(1);
    frames(session, L.PAYOFF_S + 0.2);
    expect(story.mochi.lesson.s.learned).toBe(true);
    // she follows the hop now: the cat goes up, she comes up beside her
    down(); frames(session, 1);
    up(); frames(session, 3);
    expect(kit.position.y).toBeGreaterThan(perch.y - 0.1);
    // nothing was said: the harness's walk hud only ever heard its own toasts, none of them the arc's
    expect(h.toasts.filter((t) => /mochi/i.test(String(t)))).toEqual([]);
    h.w.endWalk();
  }, 120_000);

  it('a walk begun again knows she has learned: the bead is on her collar from the first frame', async () => {
    setMochiForced(true);
    const { h, session } = await at('neighborhood', { save: (p) => p.savePlaceStory((state) => { state.placeStories = { mochi: { step: STEP_UP, done: 0, flags: FLAG_UP, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } }; return true; }) });
    frames(session, 1);
    let beads = 0;
    session.kittenEnc.group.traverse((o) => { if (o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.03) beads++; });
    expect(beads).toBe(1);
    expect(session.story.mochi.lesson.s.learned).toBe(true);
    h.w.endWalk();
  }, 120_000);
});

describe('what Mochi says', () => {
  it('nothing: no toast and no host.say anywhere in the arc (the words are a prompt that exists, and the cards of later slices)', () => {
    const dir = new URL('../src/placestory/mochi/', import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const f of files) {
      const src = readSource(`src/placestory/mochi/${f}`);
      expect(src, f).not.toMatch(/\.say\s*\(/);
      expect(src, f).not.toMatch(/\.toast\s*\(/);
      expect(src, f).not.toMatch(/\bsay:/);
    }
  });
});
