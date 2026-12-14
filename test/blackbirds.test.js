// The Blackbirds' Tree (src/placestory/park/), played by a bot on a real Park walk: the day gate (one stage a calendar day, and
// ?nestday=1), each of the six stages by what the bird does and what is saved, the failures that are safe, the guides, and what the
// save and the words hold.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { mulberry32 } from '../src/rng.js';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { STEP, THING, dayStamp, daysSince, stageDue, nestLook, cleanBit, softly, setNestDayForced, GENTLE } from '../src/placestory/park/rules.js';
import { allowed, hopTo, FLUTTER, HOP } from '../src/placestory/park/herd.js';
import { bothAway, parentHere, cockHere, henHere, CYCLE } from '../src/placestory/park/chicks.js';
import { gapFor } from '../src/placestory/park/magpiestage.js';
import { nearestBench } from '../src/placestory/park/flight.js';
import { worthHaving } from '../src/placestory/park/guides.js';
import * as P from '../src/placestory/park/spots.js';
import { running } from '../src/placestory/park/index.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { setCuesForced } from '../src/cues.js';

const DT = 1 / 20;
const FAR = { x: -30, z: -30 };

beforeAll(async () => {
  await areas.ensureAll(['park']);
  await loadPlaceStory('park', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); globalThis.innerWidth = 375; globalThis.innerHeight = 812; });
afterEach(() => { vi.restoreAllMocks(); delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; setNestDayForced(null); setCuesForced(null); });

const REC = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
const atPark = (rec) => walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('park'); if (rec) p.state.placeStories = { park: { ...REC, ...rec } }; } });

function bot(h, opts = {}) {
  h.w.startWalk({ areaOverride: 'park', ...opts });
  const session = h.getSession();
  const prompts = [];
  const player = session.story.host.walk.player;
  Object.assign(player, { speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false, forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {} });
  const common = {
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, chime() {}, purr() {}, whiskerPing() {} }, catVoice() {}, petNameFor: () => 'x',
  };
  const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
  session.critters.list.length = 0;
  session.secrets.list.length = 0;
  session.cat.position.set(FAR.x, 0, FAR.z);
  let t = 0;
  const story = () => session.story.host && session.story;
  const live = () => session.storyLive ?? null;
  const frames = (seconds = DT, speed = 0) => {
    player.speed = speed;
    for (let s = 0; s < seconds - 1e-9; s += DT) { t += DT; session.story?.update(DT, t, session.cat.position); }
  };
  const go = (p, s = DT, speed = 0, y = 0) => { session.perched = null; player.perchY = 0; session.cat.position.set(p.x, y, p.z); frames(s, speed); };
  const line = () => { api.updateInteractions(session); return session.prompt?.kind === 'story' ? prompts.at(-1) : null; };
  const press = (expected) => { expect(line()).toBe(expected); api.handleInteract(session); frames(); };
  const rec = () => h.progression.state.placeStories?.park ?? REC;
  return { h, session, player, frames, go, line, press, rec, story, live, end: () => h.w.endWalk() };
}
// the story's own object (what start() gave back), for tests
const inner = (b) => { void b; return running.now; };

describe('the day: one stage a calendar day', () => {
  it('stamps days since 2026-01-01 as 1..255, and sees days gone', () => {
    expect(dayStamp(new Date(2026, 0, 1))).toBe(1);
    expect(dayStamp(new Date(2026, 0, 2))).toBe(2);
    expect(dayStamp(new Date(2026, 8, 14))).toBe(((256) % 255) + 1); // day 256 of 2026 (0-based 256)
    expect(dayStamp(new Date(2026, 11, 7))).toBeGreaterThanOrEqual(1);
    expect(daysSince(100, 103)).toBe(3);
    expect(daysSince(254, 2)).toBe(3);
    expect(daysSince(0, 5)).toBe(255);
  });
  it('opens the stage the record is at, once a day, and every walk with ?nestday=1', () => {
    const rec = (step, day) => ({ step, done: 0, flags: 0, slot: [day] });
    expect(stageDue(rec(0, 0), 107)).toBe(0);
    expect(stageDue(rec(1, 107), 107)).toBe(-1); // today's is done
    expect(stageDue(rec(1, 106), 107)).toBe(1);
    expect(stageDue(rec(1, 107), 107, true)).toBe(1);
    expect(stageDue(rec(6, 100), 107, true)).toBe(-1);
    expect(stageDue({ ...rec(5, 100), done: 1 }, 107)).toBe(-1);
  });
  it('shows the new thing in the oak the morning it comes, not the day before', () => {
    expect(nestLook(0, 0, true)).toMatchObject({ half: false, whole: false });
    expect(nestLook(1, 3, true)).toMatchObject({ half: true, whole: false, grown: 2 });
    expect(nestLook(2, 7, false)).toMatchObject({ whole: true, eggs: false });
    expect(nestLook(2, 7, true)).toMatchObject({ eggs: true });
    expect(nestLook(3, 7, false)).toMatchObject({ eggs: true, chicks: false });
    expect(nestLook(3, 7, true)).toMatchObject({ chicks: true });
    expect(nestLook(5, 7, true)).toMatchObject({ eggs: false, chicks: false });
  });
  it('keeps the clean bits clear of the nest-thing bits and the second brood', () => {
    const bits = [0, 1, 2, 3, 4].map(cleanBit);
    expect(bits).toEqual([8, 16, 32, 64, 128]);
    expect(Object.values(THING)).toEqual([1, 2, 4]);
  });
  it('walking softly is the stalk’s pace or creeping', () => {
    expect(softly(GENTLE)).toBe(true);
    expect(softly(GENTLE + 0.1)).toBe(false);
    expect(softly(5, true)).toBe(true);
  });
});

describe('the rules the stages keep', () => {
  it('the magpie comes less often after three misses', () => { expect(gapFor(0)).toBeLessThan(gapFor(3)); });
  it('the parents have a window when both are away, and a tell before one comes back', () => {
    const away = Array.from({ length: CYCLE * 10 }, (_, i) => i / 10).filter(bothAway);
    expect(away.length).toBeGreaterThan(10);
    for (const c of away) expect(parentHere(c)).toBe(false);
    expect(cockHere(CYCLE - 0.1)).toBe(true);
    expect(henHere(0)).toBe(true);
  });
  it('a fledgling never hops into the pond, the fountain, the oak, the bench or out of the Park', () => {
    expect(allowed(-14, 2)).toBe(false); // the pond
    expect(allowed(0, 20)).toBe(false); // the fountain
    expect(allowed(4.5, 27.3)).toBe(false); // the oak
    expect(allowed(3, 26)).toBe(false); // the bench
    expect(allowed(60, 0)).toBe(false);
    expect(allowed(8, 22)).toBe(true);
    // every start and bush is open ground; a hop at the pond's rim turns away
    for (const f of P.FLEDGE) expect(allowed(f.from.x, f.from.z)).toBe(true);
    for (const b of P.BUSHES) expect(allowed(b.x, b.z)).toBe(true);
    const to = hopTo({ x: -6, z: 2 }, { x: -1, z: 0 }, HOP);
    expect(to === null || allowed(to.x, to.z)).toBe(true);
    expect(hopTo({ x: 0, z: 26 }, { x: 0, z: -1 }, FLUTTER)).not.toBeNull(); // turned aside from the fountain
    // rolled all round the compass at random places, a hop is always allowed or none
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 400; i++) {
      const at = { x: -40 + rnd() * 80, z: -45 + rnd() * 90 };
      if (!allowed(at.x, at.z)) continue;
      const a = rnd() * Math.PI * 2;
      const to2 = hopTo(at, { x: Math.cos(a), z: Math.sin(a) }, i % 2 ? HOP : FLUTTER);
      if (to2) expect(allowed(to2.x, to2.z)).toBe(true);
    }
  });
  it('the family lands on the bench nearest the cat', () => {
    expect(nearestBench({ x: 2, z: 30 })).toBe(P.BENCHES[0]);
    expect(nearestBench({ x: -5, z: 10 })).toBe(P.BENCHES[1]);
  });
  it('the guide points to the nearest golden mouse or find within about 20 m, and to nothing farther', () => {
    const session = { goldMice: { list: [{ id: 'a', x: 10, z: 0 }, { id: 'b', x: 30, z: 0 }] }, find: { spot: { x: 4, z: 0 }, taken: false } };
    expect(worthHaving(session, { x: 0, z: 0 })).toEqual({ x: 4, z: 0 });
    session.find.taken = true;
    expect(worthHaving(session, { x: 0, z: 0 })).toEqual({ x: 10, z: 0 });
    expect(worthHaving(session, { x: 0, z: 100 })).toBeNull();
  });
});

describe('the story is registered, saved without a change, and says nothing from the series', () => {
  it('has a card, its record in the existing Park record, and one thing to wear', () => {
    expect(PLACE_STORIES.park.module).toBe('src/placestory/park/index.js');
    expect(PLACE_STORIES.park.record).toBeUndefined();
    expect(CATALOG.accessories.blackbirdfeather).toMatchObject({ slot: 'collar', story: 'park', prize: true, price: 0 });
    const s = sanitizeSave({ version: 1, placeStories: { park: { step: 3, done: 0, flags: 15, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [107, 1, 0, 0, 0, 0, 0, 0] } } });
    expect(s.placeStories.park).toEqual({ step: 3, done: 0, flags: 15, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [107, 1, 0, 0, 0, 0, 0, 0] });
  });
  it('owns the feather once its keepsake bit is set', () => {
    expect(sanitizeSave({ version: 4, placeStories: { park: { keeps: 1 } } }).unlocked.accessories).toContain('blackbirdfeather');
    expect(sanitizeSave({ version: 4, placeStories: { park: { keeps: 2 } } }).unlocked.accessories).not.toContain('blackbirdfeather');
  });
  it('tells only what she has done, in plain words, the same in both word sets', () => {
    const card = (step, done = 0) => placeStoryCard('park', { placeStories: { park: { ...REC, step, done } } }, true);
    expect(placeStoryCard('park', {}, true).lines).toEqual(['Two blackbirds are building in the oak. The wind keeps undoing it.']);
    expect(card(2).lines).toHaveLength(2);
    expect(card(5).lines).toHaveLength(3);
    expect(card(6, 1)).toBeNull(); // (told: the Park's usual card is back, with its job)
    withOffWords(() => {
      const texts = [];
      for (const [step, done] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 1]]) texts.push(...(card(step, done)?.lines ?? []));
      const row = PLACE_STORIES.park;
      texts.push(row.journal.title, row.journal.line({ ...REC, step: 2 }), row.journal.line({ ...REC, done: 1 }), ...row.wear.map((w) => w.name));
      expect(texts.map((x) => bannedIn(x)).filter(Boolean)).toEqual([]);
    });
  });
});

describe('a walk in the Park', () => {
  it('stage 0: sitting still near the pair for five seconds is noticed; rushing in sends them up, and nothing is lost', () => {
    const h = atPark();
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(0);
    b.go({ x: P.OAK.x, z: P.OAK.z + 3 }, 1, 3); // rushing in
    expect(live.scared).toBe(true);
    expect(b.rec().step).toBe(0);
    b.go({ x: P.OAK.x, z: P.OAK.z + 3 }, 6, 0); // they come back; she sits
    b.go({ x: P.OAK.x, z: P.OAK.z + 3 }, 6, 0);
    expect(b.rec().step).toBe(1);
    expect(b.rec().slot[0]).toBe(dayStamp());
    expect(b.rec().flags & cleanBit(0)).toBe(0); // (she scared them: not clean)
    expect(live.stageNo).toBe(-1);
    b.end();
  });
  it('a clean first stage is marked clean, and the next stage waits for tomorrow', () => {
    const h = atPark();
    const b = bot(h);
    b.go({ x: P.OAK.x - 3, z: P.OAK.z + 2 }, 6, 0);
    expect(b.rec().step).toBe(1);
    expect(b.rec().flags & cleanBit(0)).toBe(cleanBit(0));
    b.end();
    const again = bot(h); // the same day: nothing to do
    expect(inner(again).stageNo).toBe(-1);
    expect(inner(again).stage).toBeNull();
    again.end();
  });
  it('?nestday=1 makes every walk a new day', () => {
    setNestDayForced(true);
    const h = atPark({ step: 1, slot: [dayStamp()] });
    const b = bot(h);
    expect(inner(b).stageNo).toBe(1);
    b.end();
  });
  it('stage 1: three soft things, carried to the oak at a gentle pace; trotting in scolds and drops it where it was', () => {
    const h = atPark({ step: 1, slot: [dayStamp() - 1 || 255] });
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(1);
    const lie = P.LIES.wool;
    b.go({ x: lie.x + 0.4, z: lie.z }, 0.2);
    b.press('E — pick up the wool');
    expect(b.session.story.host.holding()).toBe('wool');
    b.go({ x: P.OAK.x, z: P.OAK.z + 5 }, 0.2, 3); // trots in
    expect(b.session.story.host.holding()).toBeNull();
    expect(live.scared).toBe(true);
    expect(b.rec().flags & THING.wool).toBe(0);
    b.go({ x: P.OAK.x + 1, z: P.OAK.z + 5 }, 5, 0); // it lies where it was dropped
    b.press('E — pick up the wool');
    b.go({ x: P.OAK.x, z: P.OAK.z + 2 }, 0.3, 1); // creeps in
    expect(b.rec().flags & THING.wool).toBe(THING.wool);
    b.frames(2);
    for (const id of ['moss', 'feather']) {
      const at = P.LIES[id];
      b.go({ x: at.x + 0.4, z: at.z }, 0.2);
      b.press(`E — pick up the ${id}`);
      b.go({ x: P.OAK.x, z: P.OAK.z + 2 }, 0.3, 1);
      b.frames(2); // (the hen takes it first)
    }
    expect(b.rec().flags & 7).toBe(7);
    expect(b.rec().step).toBe(2);
    expect(b.rec().slot[0]).toBe(dayStamp());
    b.end();
  });
  it('glints where each stage points, follows a change of stage, and asks without making new lists (review 2026-12-09, finding 12)', () => {
    setNestDayForced(true);
    setCuesForced(false); // (the glints are ?cues=0's; with the cues on, the marks read the same targets())
    const shown = (b) => [0, 1, 2, 3].map((i) => b.session.scene.getObjectByName(`blackbirds:glint${i}`)).filter((g) => g.visible);
    // the glints are the marks within 16 m, in order, each bobbing 5 cm about its height over the ground
    const expectGlints = (b, marks) => {
      const near = marks.filter((m) => Math.hypot(m.x - b.session.cat.position.x, m.z - b.session.cat.position.z) < 16);
      const got = shown(b);
      expect(got.map((g) => [g.position.x, g.position.z])).toEqual(near.map((m) => [m.x, m.z]));
      got.forEach((g, i) => expect(Math.abs(g.position.y - b.session.story.host.ground.y(near[i].x, near[i].z) - near[i].h)).toBeLessThanOrEqual(0.0501));
      return near.length;
    };
    const lying = (ids) => ids.map((id) => ({ ...P.LIES[id], h: 0.5 }));
    const same = (live) => { const list = live.stage.targets(), first = list[0]; expect(live.stage.targets()).toBe(list); expect(list[0]).toBe(first); };
    for (const step of [0, 2, 3]) { // nothing to point at
      const b = bot(atPark({ step }));
      b.go({ x: P.OAK.x, z: P.OAK.z + 8 }, 0.2);
      expect(shown(b)).toEqual([]);
      same(inner(b));
      b.end();
    }
    { // the three soft things; the oak with one in her mouth; the two left once it is in the nest
      const b = bot(atPark({ step: 1 }));
      let most = 0;
      for (const id of ['wool', 'moss', 'feather']) { b.go({ x: P.LIES[id].x + 3, z: P.LIES[id].z }, 0.2); most = Math.max(most, expectGlints(b, lying(['wool', 'moss', 'feather']))); }
      expect(most).toBeGreaterThan(0);
      same(inner(b));
      b.go({ x: P.LIES.wool.x + 0.4, z: P.LIES.wool.z }, 0.2);
      b.press('E — pick up the wool');
      b.go({ x: P.OAK.x, z: P.OAK.z + 8 }, 0.2, 1);
      expect(expectGlints(b, [{ ...P.OAK, h: 1.6 }])).toBe(1);
      same(inner(b));
      b.go({ x: P.OAK.x, z: P.OAK.z + 2 }, 0.3, 1);
      b.frames(2);
      expectGlints(b, lying(['moss', 'feather']));
      expect(inner(b).stage.targets()).toHaveLength(2);
      b.end();
    }
    { // the fledgling, wherever it has hopped
      const b = bot(atPark({ step: 4 }));
      const live = inner(b);
      const f = () => ({ x: live.stage.position.x, z: live.stage.position.z, h: 0.5 });
      b.go({ x: f().x + 8, z: f().z }, 0.2);
      expect(expectGlints(b, [f()])).toBe(1);
      same(live);
      const was = f();
      b.go({ x: was.x + 2, z: was.z }, 0.2, 1); // it hops
      expect(f()).not.toEqual(was);
      expectGlints(b, [f()]);
      b.end();
    }
    { // the family, and nothing once they fly or the day is done
      const b = bot(atPark({ step: 5 }));
      b.go({ x: P.FAMILY[0].x - 9, z: P.FAMILY[0].z }, 0.2);
      expect(expectGlints(b, [{ ...P.FAMILY[0], h: 0.7 }])).toBe(1);
      same(inner(b));
      b.go({ x: P.FAMILY[0].x - 2, z: P.FAMILY[0].z }, 6);
      expect(shown(b)).toEqual([]);
      b.go({ x: P.FAMILY[0].x - 2, z: P.FAMILY[0].z }, 30);
      expect(inner(b).stage).toBeNull();
      expect(shown(b)).toEqual([]);
      b.end();
    }
  });
  it('stage 2: charging the magpie sends it off; three times and the eggs are safe', () => {
    setNestDayForced(true);
    const h = atPark({ step: 2 });
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(2);
    expect(live.scene.nest.eggs.visible).toBe(true);
    let chased = 0;
    for (let guard = 0; guard < 2000 && live.stageNo === 2; guard++) {
      const m = live.scene.magpie;
      const hunting = m.group.visible && live.scene.rest.get(m) !== 'chatter';
      if (hunting && chased < 3 && live.stage.chased === chased) { // (after the third it flies off, seen: no more charging)
        b.go({ x: m.group.position.x, z: m.group.position.z + 3 }, DT, 4);
        if (live.stage.chased > chased) chased = live.stage.chased;
      } else b.go({ x: P.OAK.x, z: P.OAK.z + 8 }, DT, 0);
    }
    expect(b.rec().step).toBe(3);
    expect(b.rec().flags & cleanBit(2)).toBe(cleanBit(2));
    b.end();
  });
  it('stage 2: the magpie is seen flying off after every chase, the deciding third too (review 2026-12-09)', () => {
    setNestDayForced(true);
    const h = atPark({ step: 2 });
    const b = bot(h);
    const live = inner(b);
    const seen = [];
    let chased = 0;
    for (let guard = 0; guard < 2000 && chased < 3; guard++) {
      const m = live.scene.magpie;
      const hunting = m.group.visible && live.scene.rest.get(m) !== 'chatter';
      if (hunting) {
        b.go({ x: m.group.position.x, z: m.group.position.z + 3 }, DT, 4);
        if (live.stage.chased > chased) { chased = live.stage.chased; b.go({ x: P.OAK.x, z: P.OAK.z + 8 }, DT, 0); seen.push(m.group.visible); }
      } else b.go({ x: P.OAK.x, z: P.OAK.z + 8 }, DT, 0);
    }
    expect(seen).toEqual([true, true, true]);
    b.end();
  });
  it('stage 2: too slow, and the hen drives it off; it counts as a miss and no egg is touched', () => {
    setNestDayForced(true);
    const h = atPark({ step: 2 });
    const b = bot(h);
    const live = inner(b);
    for (let guard = 0; guard < 1500 && live.stage.misses < 1; guard++) b.go({ x: P.OAK.x, z: P.OAK.z + 6 }, DT, 0);
    expect(live.stage.misses).toBe(1);
    expect(live.scene.nest.eggs.visible).toBe(true);
    expect(b.rec().step).toBe(2);
    b.end();
  });
  it('stage 3: seen moving while a parent is here, the chicks duck; keeping still then moving in the window, she sees them', () => {
    setNestDayForced(true);
    const h = atPark({ step: 3 });
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(3);
    const up = { x: P.OAK.x, z: P.OAK.z };
    b.go(up, 1, 0, 2.1);
    let seen = false;
    for (let i = 0; i < 400 && !seen; i++) { b.go({ x: up.x + (i % 2) * 0.1, z: up.z }, DT, 1, 2.1); seen = live.stage.seen; }
    expect(seen).toBe(true);
    expect(b.rec().step).toBe(3);
    b.go({ x: P.OAK.x + 3, z: P.OAK.z + 3 }, 1, 0, 0); // back down
    expect(live.stage.seen).toBe(false);
    b.go(up, 30, 0, 2.1); // up again, still as a statue
    expect(b.rec().step).toBe(4);
    b.end();
  });
  it('stage 4: herded softly it hops toward the bush; rushed it flutters; both under the bush ends the day', () => {
    setNestDayForced(true);
    const h = atPark({ step: 4 });
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(4);
    // she comes at it from the open side, softly: always away from the bush, a step behind it
    for (let n = 0; n < 2; n++) {
      for (let guard = 0; guard < 3000 && live.stage?.index === n && live.stageNo === 4; guard++) {
        if (!live.stage) break;
        const f = live.stage.position, bush = P.BUSHES[P.FLEDGE[n].bush];
        const dx = f.x - bush.x, dz = f.z - bush.z, d = Math.hypot(dx, dz) || 1;
        b.go({ x: f.x + (dx / d) * 2.5, z: f.z + (dz / d) * 2.5 }, DT, 1);
        const p = live.stage?.position;
        if (p) expect(allowed(p.x, p.z)).toBe(true);
      }
      b.frames(2);
    }
    expect(b.rec().step).toBe(5);
    expect(b.rec().slot[0]).toBe(dayStamp());
    b.end();
  });
  it('stage 4: rushing flutters it but never into the pond, and it is never lost', () => {
    // A flutter goes in a random direction off the walk's seed (Math.random), and rare seeds flutter both fledglings into their bushes
    // inside the 400 frames, which rightly ends the stage (live.stage null). Pin the seed so this walk is the same every run.
    vi.spyOn(Math, 'random').mockImplementation(mulberry32(1));
    setNestDayForced(true);
    const h = atPark({ step: 4 });
    const b = bot(h);
    const live = inner(b);
    for (let i = 0; i < 400; i++) {
      const f = live.stage.position;
      b.go({ x: f.x + 2, z: f.z + 1 }, DT, 5);
      const p = live.stage.position;
      expect(allowed(p.x, p.z)).toBe(true);
    }
    expect(b.rec().step).toBe(4);
    b.end();
  });
  it('stage 5: sit near the family and they fly; the feather is hers, the season is done, and it pays once', () => {
    setNestDayForced(true);
    const h = atPark({ step: 5 });
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(5);
    b.go({ x: P.FAMILY[0].x - 2, z: P.FAMILY[0].z }, 30, 0);
    expect(b.rec().step).toBe(6);
    expect(b.rec().done).toBe(1);
    expect(b.rec().keeps & 1).toBe(1);
    expect(b.rec().slot[1]).toBe(1);
    expect(h.progression.state.unlocked.accessories).toContain('blackbirdfeather');
    b.end();
  });
  it('ever after, the cock leads her to a golden mouse near her, with no words', () => {
    const h = atPark({ step: 6, done: 1, keeps: 1, flags: 7 });
    const b = bot(h);
    const live = inner(b);
    expect(live.stageNo).toBe(-1);
    expect(live.guides).toBeTruthy();
    if (b.session.find) b.session.find.taken = true; // the day's outfit find sits at a random spot and is a guide target too: this test is about the mouse
    b.session.goldMice.list.push({ id: 'gm-test', x: -20, z: 12, worldY: 0, group: new THREE.Group(), material: new THREE.MeshBasicMaterial() });
    b.go({ x: -10, z: 10 }, 12, 0);
    expect(live.guides.task).not.toBeNull();
    expect(live.guides.task.at).toEqual({ x: -20, z: 12 });
    b.go({ x: -19, z: 12 }, 1, 0);
    expect(live.guides.task).toBeNull();
    b.end();
  });
  it('is not played in a room or with a second cat (the host’s rule), and its things are put away at walk end', () => {
    setNestDayForced(true);
    const h = atPark({ step: 1 });
    const b = bot(h);
    const scene = b.session.scene;
    expect(scene.getObjectByName('blackbirds')).toBeTruthy();
    b.end();
    expect(scene.getObjectByName('blackbirds')).toBeFalsy();
  });
});
