// The Market story played through by a bot on a real walk (src/placestory/market/): both routes, the keys, the boards, the
// lunch, the flag, the collar, a walk begun again, rooms, the stallholders' manners, and what it draws.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument, anything } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { storyPagesHtml } from '../src/journal.js';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { stickTakesOff } from '../src/climbing.js';
import { isWalkableAt as walkable } from '../src/player.js';
import { FLAG, ITEMS, KEY_IDS, STALL_IDS, placeOf } from '../src/placestory/market/rules.js';
import { BOY, BASKET, BOAT, HOMES, BOARDS, BALCONY, offerSpot, keySpot } from '../src/placestory/market/layout.js';
import { STUCK_S } from '../src/placestory/market/index.js';
import { MARKET_COLLIDERS, MARKET_POIS, MARKET_COLLECTIBLES, MUSICIAN, STALLS, MARKET_REGISTRATION, stallClimb } from '../src/world/marketplan.js';
import { ERRAND } from '../src/world/marketerrands.js';
import { MARKET } from '../src/marketrules.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

const DT = 1 / 20;
beforeAll(async () => {
  await areas.ensureAll(['market']);
  await loadPlaceStory('market', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); });
afterEach(() => { delete globalThis.document; });

const atMarket = (save = () => {}, audio = undefined) => walkHarness({
  audio,
  save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('market'); p.setArea('market'); save(p); },
});

function bot(h, opts = {}) {
  h.w.startWalk({ areaOverride: 'market', ...opts });
  const session = h.getSession();
  const prompts = [];
  const player = {
    speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false,
    forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {},
  };
  const common = {
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, whiskerPing() {} }, catVoice() {}, petNameFor: () => 'x',
  };
  const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
  const acts = createInteractActions({ getSession: () => session, ...common });
  // nobody else's prompt in the bot's way
  session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.gnome = null;
  session.secrets.list.length = 0;
  let t = 0;
  const frames = (seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      session.market.update(DT, t, { cat: session.cat, player, session });
      session.story?.update(DT, t, session.cat.position);
      session.carry.items.update(DT);
    }
  };
  const go = (p) => { session.perched = null; player.perchY = 0; session.cat.position.set(p.x, 0, p.z); frames(); };
  const line = () => { api.updateInteractions(session); return session.prompt ? prompts.at(-1) : null; };
  const press = (expected) => {
    expect(line()).toBe(expected);
    api.handleInteract(session);
    frames();
  };
  const rec = () => h.progression.state.placeStories.market ?? { step: 0, done: 0, flags: 0, keeps: 0, slot: [0] };
  const held = () => session.carry.mouth.held?.label ?? null;
  const take = (id, label) => { go(HOMES[id]); press(`E — pick up the ${label}`); expect(held()).toBe(label); };
  const offerAt = (stall) => { go(offerSpot(stall)); press(`E — offer the ${held()}`); };
  // up from the cobbles beside the butcher's crates, one jump at a time
  const climbRoad = () => {
    const crate = stallClimb('butcher').crate;
    go({ x: crate.x + 0.4, z: crate.z });
    const seen = [];
    for (let i = 0; i < 16; i++) {
      acts.doPounceOrClimb();
      frames(0.2);
      if (!session.perched) break;
      seen.push(session.perched);
      if (session.perched.x === BALCONY.x && session.perched.y === BALCONY.y) break;
    }
    return seen;
  };
  return { h, session, player, frames, go, line, press, rec, held, take, offerAt, climbRoad, acts, story: () => session.story, end: () => h.w.endWalk() };
}
const onBalcony = (p) => !!p && p.x === BALCONY.x && p.y === BALCONY.y;

function toKeys(b, route) {
  b.take('button', 'big red button');
  if (route === 'ribbon') { b.offerAt('toys'); expect(b.held()).toBe('short ribbon'); b.offerAt('flowers'); expect(b.held()).toBe('posy'); }
  else { b.offerAt('butcher'); expect(b.held()).toBe('long string'); b.offerAt('plants'); expect(b.held()).toBe('pot of mint'); }
  b.offerAt('bric');
  expect(b.held()).toBeNull();
}
function fitKey(b) {
  b.go(keySpot(KEY_IDS.indexOf('keyright')));
  b.press('E — take this key');
  b.go({ x: BOY.x + 0.5, z: BOY.z + 0.3 });
  b.press('E — show him the key');
  expect(b.rec().flags & FLAG.FITTED).toBeTruthy();
}
function boards(b) {
  b.take('wedge', 'thick wedge');
  b.offerAt('butcher');
  // the cheese seller at lunch: she sees him, goes off for the jug, and finds him finished
  b.go(offerSpot('cheese'));
  b.frames(0.5);
  b.go({ x: 0, z: 6 });
  b.frames(0.5);
  expect(b.rec().flags & FLAG.LUNCH).toBeTruthy();
  b.take('jug', 'jug');
  b.offerAt('cheese');
  expect(b.rec().flags & FLAG.BOARD_CHEESE).toBeFalsy();
  b.go({ x: BASKET.x + 0.5, z: BASKET.z - 0.2 });
  expect(b.line()).toBe('E — take the jug from the basket');
  b.take('brush', 'little brush');
  b.offerAt('cheese');
  expect(b.rec().flags & FLAG.BOARD_CHEESE).toBeTruthy();
}
function flagHome(b) {
  b.frames(8); // the boat sails, the wind takes the flag
  const path = b.climbRoad();
  expect(onBalcony(path.at(-1))).toBe(true);
  b.press('E — take the little flag');
  expect(b.held()).toBe('little flag');
  b.go({ x: BOY.x + 0.5, z: BOY.z + 0.3 }); // (the stick off the balcony: down she comes)
  b.press('E — give him the flag');
}

describe('the story, played through', () => {
  for (const route of ['ribbon', 'string']) {
    it(`by the ${route} way, to the flag on the boat, the collar and the page`, () => {
      const b = bot(atMarket());
      expect(b.story()).toBeTruthy();
      expect(b.session.job).toBeFalsy();
      b.frames(1);
      toKeys(b, route);
      // a wrong key will not turn; she changes it at the counter
      b.go(keySpot(KEY_IDS.indexOf('keybig')));
      b.press('E — take this key');
      b.go({ x: BOY.x + 0.5, z: BOY.z + 0.3 });
      b.press('E — show him the key');
      expect(b.rec().flags).toBe(0);
      expect(b.line()).toBe('E — close the picture');
      b.press('E — close the picture');
      b.go(keySpot(KEY_IDS.indexOf('keyother')));
      b.press('E — change keys');
      b.go(keySpot(KEY_IDS.indexOf('keyother')));
      b.press('E — put the key back');
      expect(b.held()).toBeNull();
      fitKey(b);
      expect(b.session.areaData.perches.some((p) => p.storyBoard)).toBe(false);
      boards(b);
      expect(b.session.areaData.perches.filter((p) => p.storyBoard)).toHaveLength(BOARDS.butcher.perches.length + BOARDS.cheese.perches.length);
      flagHome(b);
      expect(b.rec()).toMatchObject({ step: 5, done: 1, keeps: 1 });
      expect(b.held()).toBeNull();
      const state = b.h.progression.state;
      expect(state.unlocked.accessories).toContain('brassbuttoncollar');
      expect(CATALOG.accessories.brassbuttoncollar).toMatchObject({ slot: 'collar', prize: true, story: 'market' });
      expect(storyPagesHtml(state.placeStories)).toContain('A Button for a Key');
      b.end();
      // every later walk: the high road is back
      const again = bot(b.h);
      expect(again.session.areaData.perches.filter((p) => p.storyBoard).length).toBeGreaterThan(6);
      expect(onBalcony(again.climbRoad().at(-1))).toBe(true);
      again.end();
      // and never in a room
      const room = bot(b.h, { roomSeed: 1234 });
      expect(room.session.story).toBeNull();
      expect(room.session.areaData.perches.some((p) => p.storyBoard)).toBe(false);
      expect(room.session.scene.getObjectByName('marketStory')).toBeUndefined();
      room.end();
    }, 90_000);
  }

  it('is picked up again where it was left: the thing in her mouth, the basket, a board, the lunch', () => {
    const h = atMarket();
    let b = bot(h);
    b.take('button', 'big red button');
    b.offerAt('fruit'); // the bear wants a black eye
    expect(b.rec().step).toBe(0);
    b.end();
    b = bot(h);
    b.go({ x: BASKET.x + 0.5, z: BASKET.z - 0.2 });
    b.press('E — take the big red button from the basket');
    b.offerAt('toys');
    b.end();
    b = bot(h);
    b.frames();
    expect(b.held()).toBe('short ribbon');
    b.offerAt('flowers');
    b.offerAt('bric');
    fitKey(b);
    b.take('wedge', 'thick wedge');
    b.offerAt('butcher');
    expect(b.rec().flags & FLAG.BOARD_BUTCHER).toBeTruthy();
    b.end();
  }, 90_000);

  it('restores a board, the lunch and the things on a later walk', () => {
    const h = atMarket();
    let b = bot(h);
    toKeys(b, 'string');
    fitKey(b);
    b.take('wedge', 'thick wedge');
    b.offerAt('butcher');
    b.go(offerSpot('cheese'));
    b.go({ x: 0, z: 6 });
    b.take('broom', 'yard broom');
    b.offerAt('fish');
    b.take('jug', 'jug');
    b.end();
    b = bot(h);
    b.frames();
    expect(b.held()).toBe('jug');
    expect(b.rec().flags).toBe(FLAG.FITTED | FLAG.BOARD_BUTCHER | FLAG.LUNCH);
    expect(b.session.areaData.perches.filter((p) => p.storyBoard)).toHaveLength(BOARDS.butcher.perches.length);
    b.go({ x: BASKET.x + 0.5, z: BASKET.z - 0.2 });
    expect(b.line()).toBe('E — take the yard broom from the basket');
    b.press('E — take the yard broom from the basket');
    expect(b.held()).toBe('yard broom');
    // picking up another puts the first back where it came from
    b.go(HOMES.brush);
    b.press('E — take the little brush');
    expect(b.held()).toBe('little brush');
    expect(placeOf(b.story().state ?? { stage: 6, flags: b.rec().flags, mouth: 'brush', basket: null }, 'broom')).toBe('home');
    b.end();
  }, 90_000);

  it('a missed step on a board put up mid-walk drops her to the cobbles, and she can start again', () => {
    const b = bot(atMarket((p) => p.savePlaceStory((s) => { s.placeStories = { market: { step: 4, done: 0, flags: FLAG.FITTED, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 5, 0, 0, 0, 0, 0] } }; return true; })));
    const crate = stallClimb('butcher').crate;
    b.take('wedge', 'thick wedge');
    b.offerAt('butcher');
    const path = b.climbRoad();
    expect(path.filter((p) => p.storyBoard === 'butcher').length).toBeGreaterThan(0);
    b.player.inputActive = true;
    expect(stickTakesOff(b.session, true)).toBe(true);
    b.session.perched = null;
    b.player.perchY = 0;
    b.player.inputActive = false;
    b.go({ x: crate.x + 0.4, z: crate.z });
    expect(b.climbRoad().length).toBeGreaterThan(2);
    b.end();
  }, 90_000);

  it('no stallholder shoos her and no treat is offered while she carries a story thing; empty-mouthed, treats are as before', () => {
    const b = bot(atMarket());
    const fish = STALLS.find((s) => s.id === 'fish');
    const near = { x: fish.treat.x + fish.face.x * 0.3, z: fish.treat.z + fish.face.z * 0.3 };
    b.go(near);
    expect(b.session.market.actionFor(b.session)?.kind).toBe('grab');
    b.take('button', 'big red button');
    b.go(near);
    expect(b.session.market.actionFor(b.session)).toBeNull();
    expect(b.line()).not.toContain('grab');
    // walked straight at every treat, for a long while: nobody minds
    for (const s of STALLS.filter((q) => q.treat && q.keeper)) {
      for (let k = 0; k < 6; k++) {
        for (let i = 30; i >= 4; i--) {
          b.session.cat.position.set(s.treat.x + s.face.x * i * 0.1, 0, s.treat.z + s.face.z * i * 0.1);
          b.player.speed = 2;
          b.frames();
          expect(b.session.market.stalls.some((st) => st.shooT > 0 || st.cooing), s.id).toBe(false);
        }
        b.frames(1.3);
      }
    }
    b.end();
  }, 90_000);

  it('offering anything anywhere never loses it or sticks the story', () => {
    const b = bot(atMarket());
    b.take('button', 'big red button');
    for (const stall of STALL_IDS.filter((s) => s !== 'toys' && s !== 'butcher')) {
      b.offerAt(stall);
      expect(b.held(), stall).toBeNull();
      b.frames(1.2);
      b.go({ x: BASKET.x + 0.5, z: BASKET.z - 0.2 });
      b.press('E — take the big red button from the basket');
    }
    b.offerAt('toys');
    expect(b.held()).toBe('short ribbon');
    b.end();
  }, 90_000);

  it('the cheese seller eats his lunch once she has gone off: the plate turns to crumbs and a small tick sounds for each of three bites', () => {
    const ticks = { n: 0 };
    const b = bot(atMarket(() => {}, anything({ tick: () => { ticks.n++; } })));
    toKeys(b, 'ribbon');
    fitKey(b);
    b.take('wedge', 'thick wedge');
    b.offerAt('butcher');
    b.go(offerSpot('cheese'));
    b.frames(0.5);
    expect(b.session.scene.getObjectByName('marketStory:cheese').children[0].name).toBe('marketStory:want:lunch');
    b.go({ x: 0, z: 6 });
    expect(b.rec().flags & FLAG.LUNCH).toBeTruthy();
    expect(b.session.scene.getObjectByName('marketStory:cheese').children[0].name).toBe('marketStory:want:crumbs');
    expect(ticks.n).toBe(1); // the first bite
    b.frames(3);
    expect(ticks.n).toBe(3);
    b.frames(2);
    expect(ticks.n).toBe(3); // and he is done
    b.end();
  }, 90_000);

  it('the cheese seller\'s arm swings three times at his lunch, and holds still under reduced motion (the in-game switch or the device)', () => {
    const swing = (settingsValues, device) => {
      if (device) vi.stubGlobal('matchMedia', (q) => ({ matches: q === '(prefers-reduced-motion: reduce)', addEventListener() {}, removeEventListener() {} }));
      const h = walkHarness({ settingsValues, save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('market'); p.setArea('market'); p.savePlaceStory((st) => { st.placeStories = { market: { step: 4, done: 0, flags: FLAG.FITTED | FLAG.BOARD_BUTCHER, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 5, 0, 0, 0, 0, 0] } }; return true; }); } });
      const b = bot(h);
      const arm = b.session.market.keepers.cheese.arm;
      b.go(offerSpot('cheese'));
      b.frames(0.5);
      const rest = arm.rotation.z;
      b.go({ x: 0, z: 6 });
      expect(b.rec().flags & FLAG.LUNCH).toBeTruthy();
      let most = 0;
      for (let i = 0; i < 3 / DT; i++) { b.frames(); most = Math.max(most, Math.abs(arm.rotation.z - rest)); }
      b.end();
      vi.unstubAllGlobals();
      globalThis.document = fakeDocument();
      return most;
    };
    expect(swing({}, false)).toBeGreaterThan(1);
    expect(swing({ reducedMotion: true }, false)).toBeLessThan(0.3);
    expect(swing({}, true)).toBeLessThan(0.3);
  }, 90_000);

  it('the sellers\' nod and sigh swing an arm, and hold still under reduced motion (the in-game switch or the device)', () => {
    const swings = (settingsValues, device) => {
      if (device) vi.stubGlobal('matchMedia', (q) => ({ matches: q === '(prefers-reduced-motion: reduce)', addEventListener() {}, removeEventListener() {} }));
      const b = bot(walkHarness({ settingsValues, save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('market'); p.setArea('market'); } }));
      const most = (seconds, act) => {
        const arms = Object.values(b.session.market.keepers).map((k) => k.arm).filter(Boolean);
        const rest = arms.map((a) => a.rotation.z);
        let far = 0;
        const look = () => arms.forEach((a, i) => { far = Math.max(far, Math.abs(a.rotation.z - rest[i])); });
        act?.(); look();
        for (let i = 0; i < seconds / DT; i++) { b.frames(); look(); }
        return far;
      };
      b.take('button', 'big red button');
      b.go(offerSpot('toys'));
      b.frames(0.5);
      const nod = most(1.2, () => b.press('E — offer the big red button'));
      b.go({ x: 0, z: 12 });
      b.frames(1);
      const sigh = most(STUCK_S + 4);
      b.end();
      vi.unstubAllGlobals();
      globalThis.document = fakeDocument();
      return { nod, sigh };
    };
    const moving = swings({}, false);
    expect(moving.nod).toBeGreaterThan(1);
    expect(moving.sigh).toBeGreaterThan(1);
    for (const still of [swings({ reducedMotion: true }, false), swings({}, true)]) {
      expect(still.nod).toBeLessThan(0.3);
      expect(still.sigh).toBeLessThan(0.3);
    }
  }, 90_000);

  it('a seller she needs sighs over his broken thing when she is stuck, and says nothing', () => {
    const b = bot(atMarket());
    b.take('button', 'big red button');
    b.offerAt('toys');
    const flowers = () => b.session.scene.getObjectByName('marketStory:flowers');
    const rest = flowers().position.y;
    const said = b.h.toasts.length;
    b.go({ x: 0, z: 12 });
    let high = rest;
    for (let i = 0; i < (STUCK_S + 4) / DT; i++) { b.frames(); high = Math.max(high, flowers().position.y); }
    expect(high - rest).toBeGreaterThan(0.1);
    expect(b.h.toasts.length).toBe(said);
    b.end();
  }, 90_000);

  it('the boy opens a picture of the keyhole, which closes when she walks off', () => {
    const b = bot(atMarket());
    b.go({ x: BOY.x + 0.5, z: BOY.z + 0.3 });
    b.press('E — look at the boat');
    expect(b.line()).toBe('E — close the picture');
    b.go({ x: 0, z: 15 });
    expect(b.line()).not.toBe('E — close the picture');
    b.end();
  }, 90_000);

  it('the prompt does not disappear when the press handler is called', () => {
    const b = bot(atMarket());
    b.go({ x: BOY.x + 0.5, z: BOY.z + 0.3 });
    b.press('E — look at the boat');
    expect(b.line()).toBe('E — close the picture');
    b.end();
  }, 90_000);

  it('quiets the runaway cheese job until it is done', () => {
    expect(PLACE_STORIES.market.quiet).toEqual(['market-cheese']);
  });

  it('says only plain words, and the card tells only what she has done', () => {
    withOffWords(() => {
      const row = PLACE_STORIES.market;
      const full = { step: 5, done: 0, flags: 31, keeps: 1, slot: [], best: [], time: [] };
      const card = placeStoryCard('market', { placeStories: { market: full } }, true);
      const texts = [card.title, ...card.lines, row.journal.title, row.journal.line({ ...full, done: 1 }), row.journal.line(full), row.wear[0].name, ...Object.values(ITEMS)];
      expect(texts.map((s) => bannedIn(s)).filter(Boolean)).toEqual([]);
    });
    expect(placeStoryCard('market', {}, true).lines.join(' ')).not.toMatch(/key|flag|board/i);
    expect(placeStoryCard('market', { placeStories: { market: { step: 5, done: 1, flags: 31 } } }, true)).toBeNull(); // the errands' card again
    expect(sanitizeSave({ version: 4 }).unlocked.accessories).not.toContain('brassbuttoncollar');
  });
});

describe('where its things stand', () => {
  const free = (p, r) => MARKET_COLLIDERS.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r + r);
  const missionSpots = [...ERRAND.MOUSE_SPOTS, ERRAND.GLOVE_OWNER, ERRAND.STRAY_SPOT, ERRAND.FISH_HEAD_SPOT, ...ERRAND.TABLES, { x: 6.5, z: -2.8 }, { x: -14.7, z: -10 }];
  it('boy, boat, basket and the lying things are on free cobbles, clear of the fiddler, the missions and the finds', () => {
    const all = { boy: BOY, boat: BOAT, basket: BASKET, ...HOMES };
    for (const [name, p] of Object.entries(all)) {
      expect(free(p, 0.3), `${name} on free cobbles`).toBe(true);
      expect(Math.hypot(p.x - MUSICIAN.x, p.z - MUSICIAN.z), `${name} by the fiddler`).toBeGreaterThan(2);
      for (const q of [...missionSpots, ...MARKET_COLLECTIBLES]) expect(Math.hypot(p.x - q.x, p.z - q.z), `${name} by a mission or a find`).toBeGreaterThan(1.5);
      for (const s of STALLS.filter((q) => q.treat)) expect(Math.hypot(p.x - s.treat.x, p.z - s.treat.z), `${name} by the ${s.id} treat`).toBeGreaterThan(1.6);
    }
  });
  it('no find in the square is a key: the only keys there are the story’s (a child took the little brass one for the boat’s)', () => {
    for (const c of MARKET_COLLECTIBLES) expect(c.label, c.id).not.toMatch(/\bkeys?\b/i);
    expect(MARKET_COLLECTIBLES.map((c) => c.id)).toEqual(['market-1', 'market-2', 'market-3', 'market-4', 'market-5']); // (saved by id: unchanged)
  });
  it('a lying thing is out of every find’s reach (its own "pick up" would be covered)', () => {
    for (const [name, p] of Object.entries(HOMES)) for (const c of MARKET_COLLECTIBLES) expect(Math.hypot(p.x - c.x, p.z - c.z), `${name} by ${c.label}`).toBeGreaterThan(1.6 + 1.2);
  });
  it('every offer and key spot can be stood on, and no two offers share ground with the boy or the basket', () => {
    const area = { bounds: { minX: -21, maxX: 21, minZ: -21, maxZ: 23 }, colliders: MARKET_COLLIDERS };
    for (const id of STALL_IDS) {
      const p = offerSpot(id);
      let ok = false;
      for (let dx = -0.8; dx <= 0.8; dx += 0.2) for (let dz = -0.8; dz <= 0.8; dz += 0.2) ok ||= walkable(area, p.x + dx, p.z + dz);
      expect(ok, id).toBe(true);
      expect(Math.hypot(p.x - BOY.x, p.z - BOY.z)).toBeGreaterThan(3);
    }
    for (let i = 0; i < 3; i++) expect(walkable(area, keySpot(i).x, keySpot(i).z), `key ${i}`).toBe(true);
    expect(MARKET_POIS.length).toBeGreaterThan(0);
  });
});

describe('what it draws', () => {
  const tris = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const drawn = (o) => { let n = 0, meshes = 0; o.traverse((m) => { if (m.isMesh && seen(m)) { n += tris(m) - m.children.reduce((a, c) => a + tris(c), 0); meshes++; } }); return { n, meshes }; };

  // Measured 4 December 2026: the story at most 4,358 triangles in 23 meshes (the boy in view); the square's build 45,840 and
  // its ten stallholders all at near detail 23,640 (the most the kit can draw), so 73,838 at the very worst, under the
  // owner's raised 75,000. With the stallholders as the square can really show them (six near) it is about 64,600.
  it('the square, its stallholders and everything the story draws stay within 75,000 triangles', () => {
    const h = atMarket();
    const b = bot(h);
    let most = 0, meshes = 0;
    const measure = () => {
      let n = 0, k = 0;
      for (const o of b.session.scene.children) {
        if (!(o.name.startsWith('marketStory'))) continue;
        const d = drawn(o);
        n += d.n;
        k += d.meshes;
      }
      most = Math.max(most, n);
      meshes = Math.max(meshes, k);
    };
    measure();
    toKeys(b, 'ribbon'); measure();
    fitKey(b); b.frames(8); measure();
    boards(b); measure();
    flagHome(b); measure();
    b.end();
    // the most it could ever draw: every thing and both looks of nothing hidden
    process.stderr.write(`market story: ${most} triangles, ${meshes} meshes\n`);
    expect(most).toBeGreaterThan(800);
    expect(most).toBeLessThanOrEqual(5000);
    expect(meshes).toBeLessThanOrEqual(45);
    const square = 45840, allNear = 23640;
    expect(square + allNear + most).toBeLessThanOrEqual(MARKET_REGISTRATION.budget.built[2]);
  }, 90_000);
});
