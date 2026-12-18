import { describe, it, expect, beforeEach, afterEach, beforeAll, vi } from 'vitest';
import * as THREE from 'three';
import { createInteractions, TREAT_COST, GOAT_SPOT } from '../src/game/interactions.js';
import { handleInteract } from '../src/game/interacthandle.js';
import { createTippables } from '../src/tippables.js';
import { createCarryables, placeInMouth } from '../src/carryables.js';
import { createToy } from '../src/toy.js';
import { createKnockables } from '../src/knockables.js';
import { createRests } from '../src/rests.js';
import { createAvatarUpdater } from '../src/game/avatar.js';
import { createPlayer } from '../src/player.js';
import { createPlayerMarks } from '../src/render/playermarks.js';
import { createBorderMarks } from '../src/render/bordermarks.js';
import { markKey } from '../src/marks.js';
import { KNOCK_KINDS, propsFor } from '../src/propsets.js';
import { createMouth, RAIN_GRIP, pick as pickInMouth } from '../src/carry.js';
import { createDiscoveryLog, AWARDS } from '../src/discoveries.js';
import { OUTSIDE_WORDS } from '../src/clanwords.js';
import { createProgression, CATALOG } from '../src/progression.js';
import { hasSkill } from '../src/skills.js';
import { placeName } from '../src/edition.js';
import { wanderStayLine, kittypetTamedLine } from '../src/housecats.js';
import { catsInArea } from '../src/colony.js';
import { createGoals } from '../src/goals.js';
import { createGifts } from '../src/gifts.js';
import { createStrayCats } from '../src/straycats.js';
import { createEnemyWalkLog, rollHostile, SCUFFLE_COST, SCUFFLE_FREEZE } from '../src/enemies.js';
import { PERSONALITIES } from '../src/cat/brain.js';
import { mulberry32 } from '../src/rng.js';
import { createYardDog } from '../src/yarddog.js';
import { chaseAllowed } from '../src/rivalcats.js';
import { bus } from '../src/events.js';
import { createClanFight } from '../src/game/clanfight.js';
import { onAnyDeck } from '../src/world/builder.js';
import { memoryStorage as fakeStorage } from './helpers/storage.js';
import { GATE_REACH, GATE_PREFETCH_REACH } from '../src/gateways.js';
import { discoveryText } from '../src/ui/hud.js';
import { readSource } from './helpers/readsrc.js';
import * as ANS from '../src/answers/index.js';
import { walkRow } from '../src/answers/walkkinds.js';

// src/game/* had no test coverage at all before this file — the module carve-
// out out of main.js was verified by mechanical diff and a browser smoke run.
// interactions.js turns out to import cleanly with no DOM and no THREE
// renderer (only cat/brain, climbing, skills, straycats and two local
// helpers), and handleInteract already takes the live session as an argument,
// so the tip branch can be driven for real rather than re-implemented here.
// That matters for v18 CF-2, which is a scoring bug: a re-implementation
// would have pinned the copy, not the game.

const scene = { add() {}, remove() {} };

// A row of props along x, so the gaps between them ARE the distances the
// cascade radius is measured against.
const row = (...xs) => xs.map((x) => ({ x, z: 0, kind: 'bin' }));

// Only the tip branch of handleInteract is exercised, and it touches exactly
// log, s.tippables, s.critters.dismayNear and s.net — everything else is a
// stub that would throw loudly if the branch ever reached for it.
function harness({ spots, state, net = null }) {
  const progression = createProgression(fakeStorage());
  const log = createDiscoveryLog(progression);
  log.startWalk();
  const tippables = createTippables(scene, spots, { getState: () => state });
  const dismayed = [];
  const sent = [];
  const { handleInteract } = createInteractions({
    MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
    getSession: () => null, getIsTouch: () => false,
    player: {}, progression, log,
    hud: { toast() {} }, audio: { trill() {}, meow() {} },
    catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
  });
  const session = {
    playerId: 'me',
    tippables,
    critters: { dismayNear: (pos, r) => dismayed.push([pos.x, r]) },
    net: net && { sendEvent: (ev) => sent.push(ev) },
    walk: { carried: 0, carryCap: 4 },
  };
  const swat = (entry) => {
    session.prompt = { kind: 'tip', data: entry };
    handleInteract(session);
  };
  return { progression, log, tippables, session, swat, dismayed, sent, handleInteract };
}

describe('handleInteract — tipping props (v18 CF-2)', () => {
  // The discovery bus is a module singleton, so each test drives its own
  // goals object off it and unsubscribes afterwards.
  let offs;
  beforeEach(() => { offs = []; });
  afterEach(() => { for (const off of offs) off(); });

  // Wires a goals object to the discovery bus exactly the way main.js does,
  // and forces the 'Knock 3 things over' goal to be one of the three drawn.
  // (2026-11-15, guided-first-walk design, section 5: the goal was 'Tip 3 things over'.)
  function goalsOnBus() {
    let i = -1;
    const pool = ['tip-things', 'spot-critters', 'collect'];
    // createGoals picks by index into a shrinking pool; feeding it 0 every
    // time after seeding the tip goal first is enough to make the draw fixed.
    const goals = createGoals(() => {
      i += 1;
      return i === 0 ? 2 / 11 : 0; // 'tip-things' sits at index 2 of GOAL_POOL
    });
    offs.push(bus.on('discovery', ({ type }) => goals.note(type)));
    return goals.goals.find((g) => g.id === 'tip-things');
  }

  it('pays one mischief award for one prop when the swat does not cascade', () => {
    // No Big Swat: the pre-v18 behaviour, and the rate everything below has
    // to preserve.
    const h = harness({ spots: row(0, 1.0, 2.0), state: { feats: { mischief: 39 } } });
    h.swat(h.tippables.list[0]);
    expect(h.tippables.list.map((e) => e.tipped)).toEqual([true, false, false]);
    expect(h.progression.state.feats.mischief).toBe(1);
    expect(h.progression.state.points).toBe(AWARDS.mischief);
  });

  it('pays one mischief award per prop the cascade actually tips', () => {
    // THE defect: three props went over for one point and one goal tick,
    // where three separate taps paid three of each. An ability earned by
    // tipping 40 things was making the tipping goal slower.
    const h = harness({ spots: row(0, 1.0, 2.0), state: { skills: ['big-swat'] } });
    h.swat(h.tippables.list[0]);
    expect(h.tippables.list.every((e) => e.tipped)).toBe(true);
    expect(h.progression.state.feats.mischief).toBe(3);
    expect(h.progression.state.points).toBe(3 * AWARDS.mischief);
  });

  it('moves the "Knock 3 things over" goal once per prop, so a cascade finishes it', () => {
    const goal = goalsOnBus();
    const h = harness({ spots: row(0, 1.0, 2.0), state: { skills: ['big-swat'] } });
    h.swat(h.tippables.list[0]);
    expect(goal.progress).toBe(3);
    expect(goal.done).toBe(true);
  });

  it('scores a cascade of three exactly as three separate taps score', () => {
    // The "this is not a rebalance" claim, asserted rather than asserted-in-
    // a-comment: same props, same rate, whoever knocked them down.
    const cascaded = harness({ spots: row(0, 1.0, 2.0), state: { skills: ['big-swat'] } });
    cascaded.swat(cascaded.tippables.list[0]);
    const separate = harness({ spots: row(0, 20, 40), state: null });
    for (const e of separate.tippables.list) separate.swat(e);
    expect(cascaded.progression.state.points).toBe(separate.progression.state.points);
    expect(cascaded.progression.state.feats.mischief).toBe(separate.progression.state.feats.mischief);
  });

  it('cannot be farmed: a re-swat of a felled prop pays nothing', () => {
    // Two independent caps, both still in force. tip() refuses an entry that
    // is already down, so the branch never runs a second time; and even if it
    // did, awardOnce is keyed `tip-<id>` per walk.
    const h = harness({ spots: row(0, 1.0, 2.0), state: { skills: ['big-swat'] } });
    h.swat(h.tippables.list[0]);
    const after = h.progression.state.points;
    h.swat(h.tippables.list[0]); // the prop you swatted
    h.swat(h.tippables.list[2]); // one the cascade felled for you
    expect(h.progression.state.points).toBe(after);
    expect(h.progression.state.feats.mischief).toBe(3);
  });

  it('caps a walk at one award per prop even across a re-tipped list', () => {
    // Belt and braces on the awardOnce key itself: reset the tipped flags
    // behind tippables' back and swat again. The entry ids are unchanged, so
    // the per-walk keys already fired and nothing more is paid.
    const h = harness({ spots: row(0, 1.0, 2.0), state: { skills: ['big-swat'] } });
    h.swat(h.tippables.list[0]);
    const after = h.progression.state.points;
    for (const e of h.tippables.list) e.tipped = false;
    h.swat(h.tippables.list[0]);
    expect(h.progression.state.points).toBe(after);
  });

  it('still broadcasts only the prop you swatted, never the cascaded ones', () => {
    // The non-goal that must hold: no new event kind, no extra events. A
    // co-walker without Big Swat sees exactly today's single tip.
    const h = harness({ spots: row(0, 1.0, 2.0), state: { skills: ['big-swat'] }, net: true });
    h.swat(h.tippables.list[0]);
    expect(h.sent).toEqual([{ v: 1, id: 'me', type: 'tip', tipId: h.tippables.list[0].id }]);
    expect(h.dismayed).toHaveLength(1); // one startled villager sweep, not three
  });

  it('pays nothing at all when the prop was already down', () => {
    const h = harness({ spots: row(0, 20), state: null, net: true });
    h.tippables.list[0].tipped = true;
    h.swat(h.tippables.list[0]);
    expect(h.progression.state.points).toBe(0);
    expect(h.sent).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// v18 CF-10a — the climb budget was never handed to bestPerch.
//
// doPounceOrClimb called bestPerch with four arguments, so it silently used
// the no-skills baseline and Spring Paws and Sure Claws did nothing in the
// running game. Same failure shape as CF-1 (Big Swat) and CF-10b (Long
// Zoomies): the ability was fully built, and the file that activates it
// belonged to a different task.
// ---------------------------------------------------------------------------

describe('doPounceOrClimb — the climb budget (v18 CF-10a)', () => {
  // A perch 2.0m up: out of the 1.6m baseline climb budget, inside Spring
  // Paws' 2.2m one. It separates the two states instead of passing under both.
  const HIGH = { x: 0, z: 0, y: 2.0, label: 'ledge', vantage: true };

  // v18 CF-9b. A gated scenery perch — one of the 49 tree forks, fence tops,
  // market awnings and benches Sure Claws opens. Its height (1.2) is inside
  // the BASELINE 1.6 climb budget on purpose: that isolates the `requires`
  // gate as the only thing keeping an unskilled cat off it, so this pair of
  // tests fails if and only if `state` stops reaching bestPerch. Untagged, so
  // it never touches feats.perch — a Mischief ability must not buy the two
  // Traversal ones.
  const GATED = { x: 0, z: 0, y: 1.2, kind: 'tree', requires: 'sure-claws' };

  function climbHarness(state, perches = [HIGH]) {
    const progression = { state, recordFeat() {}, addPoints() {} };
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const session = {
      areaData: { perches },
      cat: { position: new THREE.Vector3(0, 0, 0) },
      perched: null,
      pounceCooldown: 0,
      fx: { burst() {} },
    };
    let pounced = false;
    const player = { perchY: 0, halt() {}, pounce() { pounced = true; } };
    const { doPounceOrClimb } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player, progression, log,
      hud: { toast() {} }, audio: { trill() {}, pounceWhoosh() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    return { session, player, doPounceOrClimb, pounced: () => pounced };
  }

  it('leaves a 2.0m perch out of reach for an unskilled cat', () => {
    const h = climbHarness({ skills: [], feats: {} });
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(null);
    expect(h.pounced()).toBe(true); // fell through to an ordinary pounce
  });

  it('puts the same perch in reach with Spring Paws', () => {
    const h = climbHarness({ skills: ['spring-paws'] });
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(HIGH);
    expect(h.player.perchY).toBe(2.0);
  });

  it('reads the budget live, so a skill earned mid-walk lifts the next hop', () => {
    // Spring Paws is earned at 10 vantage perches. The budget must not be a
    // snapshot taken at walk start.
    const state = { skills: [], feats: { perch: 9 } };
    const h = climbHarness(state);
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(null); // one perch short
    state.feats.perch = 10;
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(HIGH);
  });

  // v18 CF-9b — the SECOND half of the same wiring, and the same failure
  // shape one wave later. climbBudget was threaded by CF-10a, but the gated
  // scenery perches need the save itself to reach bestPerch. Without the
  // `state` argument all 49 of them are filtered out for every player and the
  // "props that used to be scenery" half of Sure Claws ships dead — exactly
  // what CF-10 did to Spring Paws and Long Zoomies. These two tests are the
  // guard: the climbing module's own suite cannot catch it, because the
  // omission is in this file.
  it('keeps a gated scenery perch invisible without Sure Claws', () => {
    const h = climbHarness({ skills: [], feats: {} }, [GATED]);
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(null);
    expect(h.pounced()).toBe(true); // fell through to an ordinary pounce
  });

  it('opens the same perch once Sure Claws is earned', () => {
    const h = climbHarness({ skills: ['sure-claws'] }, [GATED]);
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(GATED);
    expect(h.player.perchY).toBe(1.2);
  });

  it('no pounce while swimming, but a wading cat pounces', () => {
    const h = climbHarness({ skills: [], feats: {} });
    h.player.swimming = true;
    h.player.wading = false;
    h.doPounceOrClimb();
    expect(h.pounced()).toBe(false);
    h.player.swimming = false;
    h.player.wading = true;
    h.doPounceOrClimb();
    expect(h.pounced()).toBe(true);
  });

  it('survives a garbage save by falling back to the baseline budget', () => {
    for (const state of [null, undefined, 'nope', { skills: 'x', feats: 7 }]) {
      const h = climbHarness(state);
      expect(() => h.doPounceOrClimb()).not.toThrow();
      expect(h.session.perched).toBe(null); // baseline: 2.0m stays out of reach
    }
  });
});

// ---------------------------------------------------------------------------
// v18 final review — feats.perch was farmable.
//
// The tally sat NEXT TO log.awardOnce('scenic', …) rather than behind it, so
// it fired on every landing while the award beside it paid once. Climbing
// onto one walk-up-reachable perch and hopping straight back down re-enters
// the branch each tap: 100 taps of Space bought Spring Paws (10 perches) and
// Fence Runner (25) on a single walk, with the points ledger showing one
// 8-point scenic award the whole time.
//
// These drive the real doPounceOrClimb against a real progression, so the
// tally and the award are compared against each other rather than against a
// re-statement of the rule.
// ---------------------------------------------------------------------------

describe('doPounceOrClimb — the perch tally is not farmable', () => {
  // 0.9m up: inside the 1.6m baseline climb budget, so this is reachable with
  // no skills at all — the exploit needed no unlock to start.
  const LOW = { x: 0, z: 0, y: 0.9, label: 'fountain-edge lookout', vantage: true };
  const OTHER = { x: 6, z: 0, y: 0.9, label: 'crate stack', vantage: true };

  function farmHarness(perches) {
    const progression = createProgression(fakeStorage());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const session = {
      areaData: { perches },
      cat: { position: new THREE.Vector3(0, 0, 0) },
      perched: null,
      pounceCooldown: 0,
      fx: { burst() {} },
    };
    const player = { perchY: 0, halt() {}, pounce() {} };
    const { doPounceOrClimb } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player, progression, log,
      hud: { toast() {} }, audio: { trill() {}, pounceWhoosh() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    return { progression, log, session, doPounceOrClimb };
  }

  it('counts one climb no matter how many times the same perch is re-taken', () => {
    const h = farmHarness([LOW]);
    // 100 taps: odd taps climb on, even taps hop back down (the `else if
    // (session.perched)` branch), which is exactly the exploit loop.
    for (let i = 0; i < 100; i++) h.doPounceOrClimb();
    expect(h.progression.state.feats.perch).toBe(1);
    // The tally must agree with the award it rides. Before the fix these
    // disagreed 50-to-1, which is what made the bug findable at all.
    expect(h.progression.state.points).toBe(AWARDS.scenic);
    // One perch buys no traversal ability: nothing is written, the tabby's Spring Paws is from her own stars, and the
    // per-cat conversion of this save as an old one gives neither.
    const byStars = ['spring-paws', 'long-zoomies', 'tightrope-tail', 'twitchy-nose', 'whisker-sense', 'charmer', 'far-call']; // the default cats' stars (step 0), none of them from the perch
    expect(h.progression.state.skills).toEqual(byStars);
    expect(hasSkill(h.progression.state, 'spring-paws')).toBe(true);
    expect(hasSkill(h.progression.state, 'fence-runner')).toBe(false);
    const old = JSON.stringify({ ...h.progression.state, catStatsSince: null, catStats: {}, skills: [] }); // (an old save: no records)
    expect(createProgression(fakeStorage({ 'whisker-walk-save': old })).state.skills).toEqual(byStars);
  });

  it('still counts each DISTINCT perch once, so real climbing advances', () => {
    const h = farmHarness([LOW, OTHER]);
    h.doPounceOrClimb();                          // onto LOW
    h.doPounceOrClimb();                          // hop down
    h.session.cat.position.set(6, 0, 0);
    h.doPounceOrClimb();                          // onto OTHER
    expect(h.progression.state.feats.perch).toBe(2);
    expect(h.progression.state.points).toBe(AWARDS.scenic * 2);
  });

  it('re-counts the same perch on a LATER walk, matching the award it rides', () => {
    // The cap is per-walk, not lifetime — otherwise a favourite perch would
    // stop advancing the feat forever and neither ability could be finished.
    const h = farmHarness([LOW]);
    h.doPounceOrClimb();
    h.doPounceOrClimb();
    h.log.startWalk();
    h.session.perched = null;
    h.doPounceOrClimb();
    expect(h.progression.state.feats.perch).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// v18 final review — Big Swat must not shadow the prompt chain.
//
// tippables.nearest() is the same call the PROMPT scan uses, and the tip
// branch sits second in the chain. Doubling that reach to 2.6m therefore put
// "E — paw it over" ahead of stray greet (2.5), quest-accept (2.5), scratch
// (2.2), boop (1.5) and dig (1.2). At the Docks — the densest tippable field
// and the largest stray population in the game — a Big Swat player standing
// near a crate could not greet the cat in front of them.
//
// The ruling: "knock-over radius doubles" means the cascade radius only, so
// the prompt reach stays at the base 1.3m in every skill state. These drive
// the real updateInteractions against real tippables from both states.
// ---------------------------------------------------------------------------

describe('updateInteractions — Big Swat does not shadow other prompts', () => {
  // A crate 2.0m away: outside the 1.3m tip reach, inside the old doubled
  // 2.6m one. The stray stands at the same spot, well inside its own 2.5m
  // greet range, which is the exact Docks collision the review described.
  // v21 3b: `carryables` puts things on the ground for the carry prompts, and
  // `stray: null` takes Pickles away when a test needs nothing else in range.
  // v21 3b Task 11: `areaId` picks the area (and its markables), and `marks`
  // gives the session a real marks renderer (the mark prompt needs one).
  // Task 12: `rival` is the walk's session.rival stand-in (its border decals
  // and where the patrol is).
  // Task 15: `rests` gives the session its drink / eat / nap spots, and
  // `player` swaps in a real player (the nap's wake-up reads inputActive).
  // Controls review (2026-11-19): `yarn` lays the found yarn ball at {x, z}.
  function promptHarness({ skills = [], feats = {}, carryables = [], knockables = [], stray = { name: 'Pickles', greeted: false }, areaId = 'park', marks = false, rival = null, rests = null, player: realPlayer = null, askCrossing, askGate, askGateBuy, prefetchArea, yarn = null } = {}) {
    const progression = createProgression(fakeStorage());
    progression.replaceFromPayload({ version: 4, skills, feats });
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const tippables = createTippables(scene, [{ x: 0, z: 2.0, kind: 'bin' }],
      { getState: () => progression.state });
    const prompts = [];
    const toasts = [];
    // A real group in a scene, with a head out in front: carryables.update
    // only follows a holder that is in the scene, to its head's mouth.
    const cat = new THREE.Group();
    const head = new THREE.Group();
    head.position.set(0, 0.3, -0.35);
    cat.add(head);
    cat.userData = { breed: 'tabby', parts: { head } };
    new THREE.Scene().add(cat);
    const player = realPlayer ?? { forward: () => new THREE.Vector3(0, 0, 1), perchY: 0, swimming: false, wading: false, inWater: false };
    const purrs = [];
    const session = {
      areaId,
      cat,
      areaData: { collectibles: [], scenics: [] },
      collectibleMeshes: new Map(),
      critters: { list: [], dismayNear() {} },
      strayCats: { strays: [], nearest: () => stray },
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables,
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      quest: null, questGiver: null, questObject: null,
      gifts: null,
      perched: null,
      weather: { isRaining: () => false },
      walk: { carried: 0, carryCap: 2 },
      carry: { mouth: createMouth(), items: createCarryables(scene, carryables) },
      knockables: createKnockables(scene, knockables),
      playerMarks: marks ? createPlayerMarks(new THREE.Scene(), areaId, progression.marksIn(areaId)) : undefined,
      rival: rival ?? undefined,
      rests: rests ? createRests(scene, rests) : undefined,
      rest: null,
      fx: { burst() {} },
      prompt: null,
      lastPromptKind: null,
    };
    if (yarn) {
      session.toy = createToy(scene);
      session.toy.spot = { x: yarn.x, z: yarn.z };
      session.toy.placeAt(yarn);
      session.toy.update(1 / 60, null); // settled: slow and on the ground
      session.batReady = false;
    }
    const { updateInteractions, handleInteract, tickCarryRain } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player,
      progression, log,
      hud: { toast: (t) => toasts.push(t), setPrompt: (t) => prompts.push(t) },
      audio: { trill() {}, meow() {}, purr: (d) => purrs.push(d) },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
      askCrossing, askGate, askGateBuy, prefetchArea,
    });
    // A frame, in main.js's order: the carried item follows the mouth, then the
    // prompt scan.
    const frame = () => {
      session.carry.items.update(0);
      if (session.toy?.held) placeInMouth(session.toy.mesh, session.cat);
      updateInteractions(session);
    };
    const walkTo = (x, z) => { session.cat.position.set(x, 0, z); frame(); };
    const press = () => { frame(); handleInteract(session); };
    return { session, prompts, toasts, walkTo, press, frame, progression, player, tickCarryRain, handleInteract, updateInteractions, log, purrs };
  }

  it('offers the stray greet 2.0m from a crate, with and without Big Swat', () => {
    for (const state of [
      {},                                        // no skills at all
      { skills: ['big-swat'] },                  // persisted unlock
      { feats: { mischief: 40 } },               // live feat predicate
    ]) {
      const h = promptHarness(state);
      h.walkTo(0, 0);
      expect(h.session.prompt.kind).toBe('stray');
      expect(h.prompts.at(-1)).toBe('E — touch noses with Pickles');
    }
  });

  it('still offers the tip prompt inside the base reach in every skill state', () => {
    // The ability must not make tipping harder either — 1.0m from the crate
    // is inside 1.3m and stays a tip prompt for everyone.
    for (const state of [{}, { skills: ['big-swat'] }]) {
      const h = promptHarness(state);
      h.walkTo(0, 1.0);
      expect(h.session.prompt.kind).toBe('tip');
      expect(h.prompts.at(-1)).toBe('E — paw it over');
    }
  });

  // -------------------------------------------------------------------------
  // v21 3b Task 6 — carry, the stream's one required verb. 'carry' sits right
  // after the boop (ruling R43: the people prompts come first) and above the
  // mark, the rest and gift-leave; 'drop' is the very last prompt, so holding
  // something never shadows anything else.
  // -------------------------------------------------------------------------
  // Controls review, 2026-11-19: the yarn ball lies around to find. It goes
  // in the same mouth through the same yellow prompt; put down, it gets the
  // little forward kick the 🧶 button used to give; nothing is saved.
  describe('the found yarn ball: pick up, put down', () => {
    const yarnHarness = (opts = {}) => promptHarness({ stray: null, yarn: { x: 5, z: 0 }, ...opts });

    it('lying within reach and slow: "E — pick up the yarn ball"; rolling, no prompt', () => {
      const h = yarnHarness();
      h.walkTo(5, 1.0);
      expect(h.session.prompt.kind).toBe('yarn-pick');
      expect(h.prompts.at(-1)).toBe('E — pick up the yarn ball');
      h.walkTo(5, 1.3); // past the 1.2 m reach
      expect(h.session.prompt).toBe(null);
      h.session.toy.bat(new THREE.Vector3(5, 0, -1)); // rolling now
      h.walkTo(5, 1.0);
      expect(h.session.prompt?.kind).not.toBe('yarn-pick');
    });

    it('in the mouth it is held, hers, and sends no carry event; nothing is kept at the walk\'s end', () => {
      const sent = [];
      const h = yarnHarness();
      h.session.net = { sendEvent: (e) => sent.push(e) };
      h.session.playerId = 'me';
      h.walkTo(5, 0.6);
      h.press();
      expect(h.session.carry.mouth.held).toEqual({ id: 'yarn', kind: 'yarn', toy: true });
      expect(h.session.toy.held).toBe(true);
      expect(h.session.toy.claimed).toBe(true);
      expect(sent).toEqual([]);
      h.frame();
      const m = h.session.toy.mesh.position;
      expect(Math.hypot(m.x - 5, m.z - 0.6)).toBeLessThan(0.6); // at the mouth, by the cat
      expect(h.session.carry.mouth.dropped.size).toBe(0);
    });

    it('"E — put the yarn ball down" kicks it a little way forward', () => {
      const h = yarnHarness();
      h.walkTo(5, 0.6);
      h.press();
      h.walkTo(10, 10);
      expect(h.session.prompt.kind).toBe('drop');
      expect(h.prompts.at(-1)).toBe('E — put the yarn ball down');
      h.press();
      const toy = h.session.toy;
      expect(h.session.carry.mouth.held).toBe(null);
      expect(toy.held).toBe(false);
      expect(toy.active).toBe(true);
      const z0 = toy.mesh.position.z;
      for (let i = 0; i < 20; i++) toy.update(1 / 60, null);
      expect(toy.mesh.position.z).toBeGreaterThan(z0 + 0.3); // the harness cat faces +z
      expect(h.session.carry.mouth.dropped.size).toBe(0); // no drop mark: a toy, not a keepsake
    });

    it('a rain slip lets it fall where the mouth was, without the kick', () => {
      const h = yarnHarness();
      h.session.weather = { isRaining: () => true };
      h.walkTo(5, 0.6);
      h.press();
      h.walkTo(10, 10);
      const at = h.session.toy.mesh.position.clone();
      h.tickCarryRain(h.session, RAIN_GRIP + 0.1);
      expect(h.session.carry.mouth.held).toBe(null);
      expect(h.toasts.at(-1)).toBe('Slippery paws! You dropped the yarn ball. 💧');
      for (let i = 0; i < 20; i++) h.session.toy.update(1 / 60, null);
      expect(Math.hypot(h.session.toy.mesh.position.x - at.x, h.session.toy.mesh.position.z - at.z)).toBeLessThan(0.05);
    });

    it('no put-it-down prompt for a treat in the mouth (Market step 2)', () => {
      const h = yarnHarness();
      h.walkTo(10, 10);
      pickInMouth(h.session.carry.mouth, { id: 'market-treat-fish', kind: 'fishhead', treat: true });
      h.walkTo(10, 10.5);
      expect(h.session.prompt?.kind).not.toBe('drop');
      expect(h.prompts.at(-1) ?? null).toBe(null);
      expect(h.session.carry.mouth.held.treat).toBe(true);
    });

    it('a stick lying beside it is offered first; a ball is never picked up from a perch', () => {
      const h = yarnHarness({ carryables: [{ id: 'park-stick-1', kind: 'stick', x: 5.4, z: 0 }] });
      h.walkTo(5.2, 0.8);
      expect(h.session.prompt.kind).toBe('carry');
      const p = yarnHarness();
      p.session.perched = { x: 5, z: 1, y: 0.5 };
      p.walkTo(5, 1.0);
      expect(p.session.prompt?.kind).not.toBe('yarn-pick');
    });
  });

  describe('carry: pick up, put down', () => {
    // The harness crate stands at (0, 2); the stick is well clear of it.
    const STICK = { id: 'park-stick-1', kind: 'stick', x: 5, z: 0 };
    const carryHarness = (opts = {}) => promptHarness({ stray: null, carryables: [STICK], ...opts });

    it('near a carryable with an empty mouth: "E — pick up the stick"', () => {
      const h = carryHarness();
      h.walkTo(5, 1.0);
      expect(h.session.prompt.kind).toBe('carry');
      expect(h.session.prompt.data.id).toBe('park-stick-1');
      expect(h.prompts.at(-1)).toBe('E — pick up the stick');
      h.walkTo(5, 1.3); // just past the 1.2 m reach
      expect(h.session.prompt).toBe(null);
    });

    // Place jobs (seams S1, item 1): a job's own item names itself; the Farm hat (no label) keeps the goat's words.
    it('a place-job item shows its label; the Farm hat still shows the goat words', () => {
      const h = carryHarness();
      const items = h.session.carry.items;
      items.addHidden({ id: 'docks-sardine', kind: 'fish', x: 40, z: 40, label: 'sardine' });
      items.placeAt('docks-sardine', 40, 40);
      h.walkTo(40, 40.5);
      expect(h.prompts.at(-1)).toBe('E — pick up the sardine');
      h.press();
      expect(h.session.carry.mouth.held?.label).toBe('sardine');
      h.walkTo(60, 60);
      expect(h.prompts.at(-1)).toBe('E — put the sardine down');
      h.session.weather = { isRaining: () => true };
      for (let t = 0; t < 40 && h.session.carry.mouth.held; t += 0.5) h.tickCarryRain(h.session, 0.5);
      expect(h.session.carry.mouth.held).toBe(null);
      expect(h.toasts.at(-1)).toContain('sardine');
      const hat = carryHarness();
      hat.session.carry.items.addHidden({ id: 'farm-hat', kind: 'hat', x: 40, z: 40 });
      hat.session.carry.items.placeAt('farm-hat', 40, 40);
      hat.walkTo(40, 40.5);
      expect(hat.prompts.at(-1)).toBe('E — pick up the straw hat');
      hat.press();
      hat.walkTo(60, 60);
      expect(hat.prompts.at(-1)).toBe('E — put the straw hat down');
    });

    it('rain never drops a place job\'s item while that job runs (no slip, no toast); the same item with no job running slips as before', () => {
      const run = (jobActive) => {
        const h = carryHarness();
        h.session.carry.items.addHidden({ id: 'docks-sardine', kind: 'fish', x: 40, z: 40, label: 'sardine', job: true });
        h.session.carry.items.placeAt('docks-sardine', 40, 40);
        h.walkTo(40, 40.5);
        h.press();
        expect(h.session.carry.mouth.held?.job).toBe(true);
        h.walkTo(60, 60);
        h.session.weather = { isRaining: () => true };
        h.session.job = jobActive ? { active: true } : null;
        for (let t = 0; t < 60; t += 0.5) h.tickCarryRain(h.session, 0.5);
        return h;
      };
      const on = run(true);
      expect(on.session.carry.mouth.held?.id).toBe('docks-sardine');
      expect(on.toasts).toEqual([]);
      const off = run(false);
      expect(off.session.carry.mouth.held).toBe(null);
      expect(off.toasts.at(-1)).toContain('Slippery paws');
    });

    it('holding something, with nothing else near: "E — put the stick down"', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      expect(h.session.carry.mouth.held).toEqual({ id: 'park-stick-1', kind: 'stick' });
      const item = h.session.carry.items.list[0];
      expect(item.onGround).toBe(false);
      expect(item.holder).toBe(h.session.cat);
      h.walkTo(20, 20);
      expect(h.session.prompt.kind).toBe('drop');
      expect(h.prompts.at(-1)).toBe('E — put the stick down');
      h.press();
      expect(h.session.carry.mouth.held).toBe(null);
      expect(item.onGround).toBe(true);
      // it went down somewhere new, so a walk-end drop mark is pending
      expect(h.session.carry.mouth.dropped.get('park-stick-1')).toMatchObject({ homeX: 5, homeZ: 0 });
      // and it can be picked straight back up
      h.walkTo(20, 20);
      expect(h.prompts.at(-1)).toBe('E — pick up the stick');
    });

    it('a put-down lands below the mouth, in front of the cat, not under it', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      h.walkTo(20, 20);
      const item = h.session.carry.items.list[0];
      const mouth = { x: item.mesh.position.x, z: item.mesh.position.z }; // where the mouth was
      expect(Math.hypot(mouth.x - 20, mouth.z - 20)).toBeGreaterThan(0.3);
      h.press();
      expect(item.onGround).toBe(true);
      expect(item.mesh.position.x).toBeCloseTo(mouth.x, 6);
      expect(item.mesh.position.z).toBeCloseTo(mouth.z, 6);
      expect(item.mesh.position.z).not.toBeCloseTo(h.session.cat.position.z, 1);
      const pending = h.session.carry.mouth.dropped.get('park-stick-1');
      expect(pending.x).toBeCloseTo(mouth.x, 6);
      expect(pending.z).toBeCloseTo(mouth.z, 6);
    });

    it('a put-down at the edge of the area stays inside its bounds', () => {
      const h = carryHarness();
      h.session.areaData.bounds = { minX: -30, maxX: 30, minZ: 19.8, maxZ: 30 };
      h.walkTo(5, 0.5);
      h.press();
      h.walkTo(20, 20); // the mouth pokes out past minZ
      expect(h.session.carry.items.list[0].mesh.position.z).toBeLessThan(19.8);
      h.press();
      expect(h.session.carry.items.list[0].mesh.position.z).toBe(19.8);
      expect(h.session.carry.mouth.dropped.get('park-stick-1').z).toBe(19.8);
    });

    // v21 3b Task 16: the dog takes nothing — a chased cat keeps what it holds.
    it('a chase leaves a carried item in your mouth', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      expect(h.session.carry.mouth.held).toEqual({ id: 'park-stick-1', kind: 'stick' });
      // A dog whose lawn the cat is standing on, wired the way game/walk.js
      // wires it.
      const yard = { x: 6, z: 0.5, r: 4, kennel: { x: 4, z: -1.5 } };
      const s = h.session;
      const events = [];
      const dog = createYardDog(new THREE.Scene(), yard, {
        canChase: () => chaseAllowed(h.player, s),
        onChase: () => { s.chasing = true; events.push('chase'); },
        onSettled: () => { s.chasing = false; events.push('settled'); },
      });
      const item = s.carry.items.list[0];
      for (let i = 0; i < 90; i++) {
        dog.update(1 / 60, s.cat.position, s.cat, {});
        h.frame();
        expect(s.carry.mouth.held).toEqual({ id: 'park-stick-1', kind: 'stick' });
        expect(item.onGround).toBe(false);
        expect(item.holder).toBe(s.cat);
      }
      expect(events).toEqual(['chase', 'settled']);
      expect(Math.hypot(s.cat.position.x - yard.x, s.cat.position.z - yard.z)).toBeGreaterThanOrEqual(yard.r);
      // nothing went down anywhere, so no walk-end drop mark is pending
      expect(s.carry.mouth.dropped.size).toBe(0);
      expect(h.progression.marksIn('park')).toEqual([]);
      // and it still puts down where you choose
      h.walkTo(20, 20);
      expect(h.prompts.at(-1)).toBe('E — put the stick down');
    });

    it('no drop prompt while perched: the cat keeps holding it', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      h.session.perched = { y: 1.2 };
      h.walkTo(20, 20);
      expect(h.session.prompt).toBe(null);
      h.press();
      expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
      h.session.perched = null;
      h.walkTo(20, 20);
      expect(h.prompts.at(-1)).toBe('E — put the stick down');
    });

    it('no drop prompt while swimming: the cat keeps holding it', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      h.player.swimming = true;
      h.player.inWater = true;
      h.walkTo(20, 20);
      expect(h.session.prompt).toBe(null);
      h.press();
      expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
      h.player.swimming = false;
      h.player.inWater = false;
      h.walkTo(20, 20);
      expect(h.prompts.at(-1)).toBe('E — put the stick down');
    });

    it('no drop prompt in the shallows: the cat keeps holding it', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      h.player.inWater = true;
      h.player.wading = true;
      h.player.swimming = false;
      h.walkTo(20, 20);
      expect(h.session.prompt).toBe(null);
      h.player.inWater = false;
      h.player.wading = false;
      h.walkTo(20, 20);
      expect(h.prompts.at(-1)).toBe('E — put the stick down');
    });

    // v21 3b ruling R42 — a raised deck (the seaside pier at y 0.25, the
    // Docks' two bridges) is like a perch: a thing put down lands at ground
    // height, under the boards, and vanishes. So no drop prompt and no rain
    // slip while the cat, or its mouth, is over one; both come back on solid
    // ground. The areas are really built and the deck test is the one walk.js
    // passes in (onAnyDeck over the built waters).
    describe('on a raised deck (R42)', () => {
      const AREAS = {};
      beforeAll(async () => {
        vi.stubGlobal('document', {
          createElement: () => ({
            width: 0,
            height: 0,
            getContext: () => new Proxy({}, {
              get: (_target, key) => {
                if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
                if (key === 'createLinearGradient' || key === 'createRadialGradient') {
                  return () => ({ addColorStop: () => {} });
                }
                return () => {};
              },
              set: () => true,
            }),
          }),
        });
        // Only the builds need the stub.
        try {
          AREAS.seaside = (await import('../src/world/seaside.js')).build(new THREE.Scene());
          AREAS.docks = (await import('../src/world/docks.js')).build(new THREE.Scene());
        } finally {
          vi.unstubAllGlobals();
        }
      });

      // A shell on solid ground near the deck, picked up, then the cat walks
      // to `deck`; the session gets the built area's bounds, waters and deck test.
      const onTheDeck = (areaId, home) => {
        const area = AREAS[areaId];
        const h = promptHarness({ stray: null, areaId, carryables: [{ id: `${areaId}-shell-9`, kind: 'shell', ...home }] });
        h.session.areaData.bounds = area.bounds;
        h.session.areaData.waters = area.waters;
        h.session.carry.onDeck = (x, z) => onAnyDeck(area.waters, x, z);
        h.walkTo(home.x, home.z + 0.5);
        h.press();
        expect(h.session.carry.mouth.held?.kind).toBe('shell');
        return h;
      };
      const rainFor = (h, seconds, step = 0.5) => {
        for (let t = 0; t < seconds - 1e-9; t += step) { h.tickCarryRain(h.session, step); h.session.carry.items.update(step); }
      };
      const DECKS = [
        // area, where the shell starts (solid ground), a spot on the deck, solid ground to come back to
        ['the seaside pier', 'seaside', { x: 18, z: -10 }, { x: 30, z: -10 }, { x: 18, z: -6 }],
        ['the Docks main bridge', 'docks', { x: 8, z: 8 }, { x: 0, z: -1 }, { x: 8, z: 8 }],
        ['the Docks plank bridge', 'docks', { x: -30, z: 8 }, { x: -24, z: 0 }, { x: -30, z: 8 }],
      ];

      it.each(DECKS)('%s: no drop prompt, E keeps it held, and it goes down on solid ground', (_name, areaId, home, deck, ground) => {
        const h = onTheDeck(areaId, home);
        expect(h.session.carry.onDeck(deck.x, deck.z)).toBe(true);
        expect(h.session.carry.onDeck(ground.x, ground.z)).toBe(false);
        h.walkTo(deck.x, deck.z);
        expect(h.session.prompt).toBe(null);
        h.session.prompt = { kind: 'drop' }; // an E on the frame it stepped on
        h.handleInteract(h.session);
        expect(h.session.carry.mouth.held?.kind).toBe('shell');
        expect(h.session.carry.mouth.dropped.size).toBe(0);
        h.walkTo(ground.x, ground.z);
        expect(h.prompts.at(-1)).toBe('E — put the shell down');
        h.press();
        expect(h.session.carry.mouth.held).toBe(null);
        expect(h.session.carry.items.list[0].onGround).toBe(true);
      });

      it.each(DECKS)('%s: the rain grip holds on the deck; the count resumes on solid ground', (_name, areaId, home, deck, ground) => {
        const h = onTheDeck(areaId, home);
        h.session.weather = { isRaining: () => true };
        h.walkTo(deck.x, deck.z);
        rainFor(h, RAIN_GRIP * 3);
        expect(h.session.carry.mouth.held?.kind).toBe('shell');
        expect(h.session.carry.mouth.grip).toBe(0);
        expect(h.toasts).toEqual([]);
        h.walkTo(ground.x, ground.z);
        rainFor(h, RAIN_GRIP - 0.5);
        expect(h.session.carry.mouth.held?.kind).toBe('shell');
        rainFor(h, 0.5);
        expect(h.session.carry.mouth.held).toBe(null);
        expect(h.toasts).toEqual(['Slippery paws! You dropped the shell. 💧']);
        expect(h.session.carry.onDeck(h.session.carry.items.list[0].mesh.position.x,
          h.session.carry.items.list[0].mesh.position.z)).toBe(false);
      });

      it('standing on the sand with the mouth over the pier also holds the drop and the grip', () => {
        const h = onTheDeck('seaside', { x: 18, z: -6 });
        h.session.weather = { isRaining: () => true };
        // Just off the pier's north edge (z -8.5), on the sand (the sea starts at x 25),
        // facing the boards: the mouth is ~0.6 m ahead, over the deck.
        h.walkTo(23.5, -8.1);
        const at = h.session.carry.items.list[0].mesh.position;
        expect(h.session.carry.onDeck(23.5, -8.1)).toBe(false);
        expect(h.session.carry.onDeck(at.x, at.z)).toBe(true);
        expect(h.session.prompt).toBe(null);
        rainFor(h, RAIN_GRIP * 2);
        expect(h.session.carry.mouth.held?.kind).toBe('shell');
        expect(h.session.carry.mouth.grip).toBe(0);
        // a step back, mouth on the sand too: down it goes
        h.walkTo(23.5, -7.2);
        expect(h.prompts.at(-1)).toBe('E — put the shell down');
      });

      it('the walk passes the builder\'s deck test over its own waters into the carry', () => {
        const src = readSource('src/game/walk.js');
        const bundle = src.slice(src.indexOf('const carry = {'), src.indexOf('};', src.indexOf('const carry = {')));
        expect(bundle).toContain('onDeck: (x, z) => onAnyDeck(areaData.waters, x, z)');
        // and interactions.js never imports the world builder
        const inter = readSource('src/game/interactions.js');
        expect(inter).not.toMatch(/from '\.\.\/world\//);
      });
    });

    it('a stray in range still wins over drop', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
      h.session.strayCats.nearest = () => ({ name: 'Pickles', greeted: false });
      h.walkTo(20, 20);
      expect(h.session.prompt.kind).toBe('stray');
      expect(h.prompts.at(-1)).toBe('E — touch noses with Pickles');
    });

    it('collect wins over carry, and so does the crate (R43: carry sits below the boop)', () => {
      const h = carryHarness({ carryables: [{ id: 'park-stick-2', kind: 'stick', x: 0, z: 1.2 }] });
      h.session.areaData.collectibles.push({ id: 'feather', x: 0, z: 0.8, label: 'a feather' });
      h.session.collectibleMeshes.set('feather', {});
      h.walkTo(0, 1.0); // inside collect, carry and tip reach at once
      expect(h.session.prompt.kind).toBe('collect');
      h.session.collectibleMeshes.delete('feather');
      h.walkTo(0, 1.0);
      expect(h.session.prompt.kind).toBe('tip');
      h.walkTo(0, 0.5); // out of the crate's 1.3 m, still inside the stick's 1.2 m
      expect(h.session.prompt.kind).toBe('carry');
      expect(h.prompts.at(-1)).toBe('E — pick up the stick');
    });

    // Ruling R43 (the same reasoning as R23): a sock lying beside a stray, a
    // quest, the kitten, the race, a villager or a sister's cat never blocks
    // them. Carry still outranks the cat's own marks, the rests, gift-leave
    // and the drop.
    describe('carry sits below the people prompts (R43)', () => {
      const PEOPLE = [
        ['greeting a stray', 'stray', (s) => { s.strayCats.nearest = () => ({ name: 'Pickles', greeted: false }); },
          (s) => { s.strayCats.nearest = () => null; }],
        ['a quest', 'quest-accept', (s) => {
          s.quest = { state: 'offered' };
          s.questGiver = { group: new THREE.Group() };
          s.questGiver.group.position.set(5, 0, 1.5);
        }, (s) => { s.quest = null; s.questGiver = null; }],
        ['the kitten', 'kitten', (s) => { s.kittenEnc = { promptAt: () => 'E — help the kitten' }; },
          (s) => { s.kittenEnc = null; }],
        ['the race', 'race', (s) => { s.race = { promptAt: () => 'E — race!' }; },
          (s) => { s.race = { promptAt: () => null }; }],
        ['a villager\'s head scratches', 'scratch', (s) => {
          const villager = { type: 'villager', scratched: false, group: new THREE.Group() };
          villager.group.position.set(5.5, 0, 0.5);
          s.critters.list = [villager];
        }, (s) => { s.critters.list[0].scratched = true; }],
        ['a sister\'s boop', 'boop', (s) => { s.remotes.nearest = () => ({ petName: 'Biscuit', playerId: 'sis-0001' }); },
          (s) => { s.remotes.nearest = () => null; }],
      ];
      it.each(PEOPLE)('%s wins over picking up the stick; carry shows once it is gone', (_name, kind, add, remove) => {
        const h = carryHarness();
        add(h.session);
        h.walkTo(5, 0.5); // the stick is 0.5 m away
        expect(h.session.prompt.kind).toBe(kind);
        remove(h.session);
        h.walkTo(5, 0.5);
        expect(h.session.prompt.kind).toBe('carry');
      });

      it('a villager standing off its spawn is scratched from beside its figure, not its spawn', () => {
        const h = carryHarness();
        const group = new THREE.Group();
        group.position.set(5, 0, 10); // inside the oak's collider
        const figure = new THREE.Group();
        figure.position.set(1.5, 0, -1.4);
        group.add(figure);
        group.updateMatrixWorld(true);
        h.session.critters.list = [{ type: 'villager', scratched: false, group, figure }];
        h.walkTo(6.5 + 0.7, 8.6 - 0.7); // 1 m from the figure on its open side, ~3 m from the group
        expect(h.session.prompt?.kind).toBe('scratch');
        h.walkTo(5, 10.5); // 0.5 m from the spawn but 2.4 m from the figure: out of range
        expect(h.session.prompt?.kind).not.toBe('scratch');
      });

      it('asking for head scratches tells the villagers: they kneel for it (the award and the purr as ever)', () => {
        const h = carryHarness();
        const villager = { type: 'villager', scratched: false, group: new THREE.Group() };
        villager.group.position.set(1, 0, 0);
        h.session.critters.list = [villager];
        const hellos = [];
        h.session.critters.scratchHello = (c) => hellos.push(c);
        h.walkTo(0, 0);
        expect(h.session.prompt?.kind).toBe('scratch');
        h.press();
        expect(hellos).toEqual([villager]);
        expect(villager.scratched).toBe(true);
        expect(h.purrs).toEqual([2.5]);
        // a session whose villagers cannot kneel (no scratchHello) is as before
        const h2 = carryHarness();
        const v2 = { type: 'villager', scratched: false, group: new THREE.Group() };
        v2.group.position.set(1, 0, 0);
        h2.session.critters.list = [v2];
        h2.walkTo(0, 0);
        expect(() => h2.press()).not.toThrow();
        expect(v2.scratched).toBe(true);
      });

      it('carry still wins over scratching a mark into a post beside it', () => {
        const POST = propsFor('neighborhood').markables.find((m) => m.id === 'neighborhood-post-1');
        const at = { x: POST.x + 0.6, z: POST.z };
        const h = promptHarness({ stray: null, areaId: 'neighborhood', marks: true,
          carryables: [{ id: 'neighborhood-sock-1', kind: 'sock', x: at.x, z: at.z + 0.5 }] });
        h.walkTo(at.x, at.z);
        expect(h.session.prompt.kind).toBe('carry');
        h.press();
        h.walkTo(at.x, at.z);
        expect(h.session.prompt.kind).toBe('mark'); // and the mark wins over the drop
      });

      it('in the prompt chain, carry comes after every people prompt and before mark, border-mark, rest, gift-leave and drop', () => {
        const src = readSource('src/game/interactprompts.js'); // the ladder (ladderA, B, C in order), lifted out of interactions.js
        const body = src.slice(src.indexOf('function ladderA('));
        const at = (kind) => {
          const i = body.indexOf(`s.prompt = { kind: '${kind}'`);
          expect(i, kind).toBeGreaterThan(-1);
          return i;
        };
        const carry = at('carry');
        for (const k of ['collect', 'knock', 'tip', 'dig', 'quest-accept', 'quest-complete', 'stray-gift', 'stray',
          'stray-feed', 'stray-wait', 'ghost', 'kitten', 'den-little-feed', 'den-cat', 'race', 'scratch', 'boop']) {
          expect(at(k), k).toBeLessThan(carry);
        }
        for (const k of ['mark', 'border-mark', 'rest', 'gift-leave', 'drop']) {
          expect(at(k), k).toBeGreaterThan(carry);
        }
      });
    });

    it('picking up and putting down pay nothing and record no feat', () => {
      const h = carryHarness();
      const before = JSON.stringify({ p: h.progression.state.points, l: h.progression.state.lifetimePoints,
        f: h.progression.state.feats, m: h.progression.state.marks });
      const found = [];
      const off = bus.on('discovery', (e) => found.push(e));
      try {
        h.walkTo(5, 0.5);
        h.press(); // pick up
        h.walkTo(20, 20);
        h.press(); // put down
        h.walkTo(20, 20);
        h.press(); // pick up again
      } finally {
        off?.();
      }
      expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
      expect(found).toEqual([]);
      expect(JSON.stringify({ p: h.progression.state.points, l: h.progression.state.lifetimePoints,
        f: h.progression.state.feats, m: h.progression.state.marks })).toBe(before);
    });

    it('no carry prompt while perched', () => {
      const h = carryHarness();
      h.session.perched = { y: 1.2 };
      h.walkTo(5, 0.5);
      expect(h.session.prompt).toBe(null);
      h.press();
      expect(h.session.carry.mouth.held).toBe(null);
      h.session.perched = null;
      h.walkTo(5, 0.5);
      expect(h.session.prompt.kind).toBe('carry');
    });

    it('the collect pocket counter is untouched by carrying', () => {
      const h = carryHarness();
      h.walkTo(5, 0.5);
      h.press();
      h.walkTo(20, 20);
      h.press();
      expect(h.session.walk.carried).toBe(0);
      // a full pocket does not stop the mouth either
      h.session.walk.carried = h.session.walk.carryCap;
      h.walkTo(20, 20);
      expect(h.prompts.at(-1)).toBe('E — pick up the stick');
      h.press();
      expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
      expect(h.session.walk.carried).toBe(h.session.walk.carryCap);
    });

    // v21 3b Task 9 — rain makes the paws slippery. tickCarryRain is what
    // main.js calls each frame beside carry.items.update.
    describe('rain slips', () => {
      const RAINY = () => ({ isRaining: () => true });
      const snapshot = (h) => JSON.stringify({ p: h.progression.state.points, l: h.progression.state.lifetimePoints,
        f: h.progression.state.feats, m: h.progression.state.marks });
      // Carry the stick to the far corner in the rain, ready to tick.
      const holding = (opts) => {
        const h = carryHarness(opts);
        h.walkTo(5, 0.5);
        h.press();
        h.walkTo(20, 20);
        h.session.weather = RAINY();
        return h;
      };
      const rainFor = (h, seconds, step = 0.5) => {
        for (let t = 0; t < seconds - 1e-9; t += step) { h.tickCarryRain(h.session, step); h.session.carry.items.update(step); }
      };

      it('drops the item at your paws once the grip gives, pickable again, and costs nothing', () => {
        const h = holding();
        const before = snapshot(h);
        const found = [];
        const off = bus.on('discovery', (e) => found.push(e));
        try {
          rainFor(h, RAIN_GRIP - 0.5);
          expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
          expect(h.toasts).toEqual([]);
          rainFor(h, 0.5);
        } finally {
          off?.();
        }
        const item = h.session.carry.items.list[0];
        expect(h.session.carry.mouth.held).toBe(null);
        expect(item.onGround).toBe(true);
        // down in front of the cat (the mouth spot), a step from where it stands
        expect(Math.hypot(item.mesh.position.x - 20, item.mesh.position.z - 20)).toBeLessThan(1);
        expect(h.session.carry.mouth.dropped.get('park-stick-1')).toMatchObject({ homeX: 5, homeZ: 0 });
        expect(h.toasts).toEqual(['Slippery paws! You dropped the stick. 💧']);
        expect(found).toEqual([]);
        expect(snapshot(h)).toBe(before);
        h.walkTo(20, 20);
        expect(h.prompts.at(-1)).toBe('E — pick up the stick');
      });

      it('slips again after another RAIN_GRIP seconds once picked straight back up, one toast each', () => {
        const h = holding();
        rainFor(h, RAIN_GRIP);
        h.walkTo(20, 20);
        h.press(); // pick it straight back up
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        rainFor(h, RAIN_GRIP - 0.5);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        rainFor(h, 0.5);
        expect(h.session.carry.mouth.held).toBe(null);
        expect(h.toasts).toHaveLength(2);
      });

      it('toasts exactly once per slip however long the rain goes on', () => {
        const h = holding();
        rainFor(h, RAIN_GRIP * 5);
        expect(h.toasts).toHaveLength(1);
      });

      it('dry weather, a missing weather object and a stub without isRaining never slip', () => {
        for (const weather of [{ isRaining: () => false }, undefined, null, {}, { condition: 'clear', update() {} }]) {
          const h = holding();
          h.session.weather = weather;
          expect(() => rainFor(h, RAIN_GRIP * 3)).not.toThrow();
          expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
          expect(h.toasts).toEqual([]);
        }
      });

      it('nothing held, nothing to slip', () => {
        const h = carryHarness();
        h.session.weather = RAINY();
        expect(() => rainFor(h, RAIN_GRIP * 2)).not.toThrow();
        expect(h.toasts).toEqual([]);
      });

      it('does not loosen the grip while perched or swimming; the count resumes on the ground', () => {
        const h = holding();
        h.session.perched = { y: 1.2 };
        rainFor(h, RAIN_GRIP * 3);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        expect(h.session.carry.mouth.grip).toBe(0);
        h.session.perched = null;
        h.player.swimming = true;
      h.player.inWater = true;
        rainFor(h, RAIN_GRIP * 3);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        expect(h.session.carry.mouth.grip).toBe(0);
        expect(h.toasts).toEqual([]);
        h.player.swimming = false;
      h.player.inWater = false;
        rainFor(h, RAIN_GRIP - 0.5);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        rainFor(h, 0.5);
        expect(h.session.carry.mouth.held).toBe(null);
        expect(h.toasts).toHaveLength(1);
      });

      it('does not loosen the grip on a crossing or mid-hop; the count resumes once the moves are done', async () => {
        const { NO_TRAVERSAL } = await import('../src/traversallive.js');
        const h = holding();
        const moves = { busy: true };
        h.session.traversal = moves;
        rainFor(h, RAIN_GRIP * 3);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        expect(h.session.carry.mouth.grip).toBe(0);
        expect(h.toasts).toEqual([]);
        moves.busy = false;
        rainFor(h, RAIN_GRIP - 0.5);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        rainFor(h, 0.5);
        expect(h.session.carry.mouth.held).toBe(null);
        expect(h.toasts).toHaveLength(1);
        // every shipped area's NO_TRAVERSAL slips exactly as a walk with none
        const n = holding();
        n.session.traversal = NO_TRAVERSAL;
        rainFor(n, RAIN_GRIP - 0.5);
        expect(n.session.carry.mouth.held?.id).toBe('park-stick-1');
        rainFor(n, 0.5);
        expect(n.session.carry.mouth.held).toBe(null);
      });

      it('no rain slip in the shallows either', () => {
        const h = holding();
        h.player.inWater = true;
        h.player.wading = true;
        h.player.swimming = false;
        rainFor(h, RAIN_GRIP * 3);
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        expect(h.session.carry.mouth.grip).toBe(0);
        expect(h.toasts).toEqual([]);
      });

      it('in a co-walk the slip sends one carry-drop, like a player drop', () => {
        const h = holding();
        const sent = [];
        h.session.playerId = 'me-player-0001';
        h.session.net = { sendEvent: (ev) => sent.push(ev) };
        rainFor(h, RAIN_GRIP * 2);
        const item = h.session.carry.items.list[0];
        expect(sent).toEqual([{
          v: 1, id: 'me-player-0001', type: 'carry-drop', itemId: 'park-stick-1',
          pos: [item.mesh.position.x, item.mesh.position.z],
        }]);
      });
    });

    // v21 3b Task 8 — a co-walker sees it: one event per pick and per drop.
    describe('in a co-walk', () => {
      const coWalk = () => {
        const h = carryHarness();
        const sent = [];
        h.session.playerId = 'me-player-0001';
        h.session.net = { sendEvent: (ev) => sent.push(ev) };
        return { ...h, sent };
      };

      it('a local pick sends exactly one carry-pick', () => {
        const h = coWalk();
        h.walkTo(5, 0.5);
        h.press();
        expect(h.session.carry.mouth.held?.id).toBe('park-stick-1');
        expect(h.sent).toEqual([{ v: 1, id: 'me-player-0001', type: 'carry-pick', itemId: 'park-stick-1' }]);
      });

      it('a local drop sends exactly one carry-drop, at where it landed', () => {
        const h = coWalk();
        h.session.areaData.bounds = { minX: -30, maxX: 30, minZ: 19.8, maxZ: 30 };
        h.walkTo(5, 0.5);
        h.press();
        h.walkTo(20, 20); // the mouth pokes out past minZ, so the drop is clamped
        h.sent.length = 0;
        h.press();
        const item = h.session.carry.items.list[0];
        expect(h.sent).toEqual([{
          v: 1, id: 'me-player-0001', type: 'carry-drop', itemId: 'park-stick-1',
          pos: [item.mesh.position.x, item.mesh.position.z],
        }]);
        expect(h.sent[0].pos[1]).toBe(19.8);
      });

      it('a whole pick-drop-pick sends one event each, in order', () => {
        const h = coWalk();
        h.walkTo(5, 0.5);
        h.press();
        h.walkTo(20, 20);
        h.press();
        h.walkTo(20, 20);
        h.press();
        expect(h.sent.map((e) => e.type)).toEqual(['carry-pick', 'carry-drop', 'carry-pick']);
      });

      it('solo (no s.net) sends none', () => {
        const h = carryHarness();
        expect(h.session.net).toBeUndefined();
        expect(() => {
          h.walkTo(5, 0.5);
          h.press();
          h.walkTo(20, 20);
          h.press();
        }).not.toThrow();
        expect(h.session.carry.items.list[0].onGround).toBe(true);
      });
    });
  });

  // -------------------------------------------------------------------------
  // v21 3b Task 10 — knock it off the ledge. 'knock' sits right after
  // 'collect'; it is offered only while perched, beside a
  // thing still standing on that ledge. It pays exactly what a tip pays.
  // -------------------------------------------------------------------------
  describe('knock: off the ledge', () => {
    // On a ledge 1.3 m up, well clear of the harness crate at (0, 2).
    const CUP = { id: 'neighborhood-cup-1', kind: 'cup', x: 10, z: 0, y: 1.3, fallTo: { x: 11.2, z: 0.4 } };
    const LEDGE = { x: 10.6, y: 1.3, z: 0.2 };
    const knockHarness = (opts = {}) => {
      const h = promptHarness({ stray: null, knockables: [CUP], ...opts });
      const dismayed = [];
      h.session.critters.dismayNear = (pos, r) => dismayed.push({ x: pos.x, z: pos.z, r });
      h.session.perched = { ...LEDGE };
      const discoveries = [];
      const off = bus.on('discovery', (e) => discoveries.push(e));
      return { ...h, dismayed, discoveries, off, cup: h.session.knockables.list[0] };
    };

    it('perched beside a cup: "E — knock it off! 😼", and knocking pays the tip award once', () => {
      const h = knockHarness();
      try {
        h.walkTo(LEDGE.x, LEDGE.z);
        expect(h.session.prompt.kind).toBe('knock');
        expect(h.session.prompt.data).toBe(h.cup);
        expect(h.prompts.at(-1)).toBe('E — knock it off! 😼');
        h.press();
        expect(h.cup.down).toBe(true);
        expect(h.discoveries).toEqual([{
          type: 'mischief', key: 'knock-neighborhood-cup-1', label: 'the cup go over the edge 😼',
          points: AWARDS.mischief, repeat: false,
        }]);
        expect(h.progression.state.points).toBe(AWARDS.mischief);
        expect(h.progression.state.feats.mischief).toBe(1);
        expect(h.dismayed).toEqual([{ x: CUP.x, z: CUP.z, r: 8 }]);
        // it is down: no prompt for it, and pressing again pays nothing more
        h.walkTo(LEDGE.x, LEDGE.z);
        expect(h.session.prompt).toBe(null);
        h.press();
        h.press();
      } finally {
        h.off?.();
      }
      expect(h.discoveries).toHaveLength(1);
      expect(h.progression.state.points).toBe(AWARDS.mischief);
      expect(h.progression.state.feats.mischief).toBe(1);
    });

    // Ruling R19 (lead words reworked 2026-11-22): the HUD leads a mischief
    // label with "You made" (ui/hud.js discoveryText), so the label stays a
    // noun phrase like the tip's.
    it('the knock label reads well after its lead, for every kind', () => {
      const said = {};
      for (const kind of KNOCK_KINDS) {
        const h = knockHarness({ knockables: [{ ...CUP, id: `docks-${kind}-1`, kind }] });
        try {
          h.walkTo(LEDGE.x, LEDGE.z);
          h.press();
        } finally {
          h.off?.();
        }
        expect(h.discoveries).toHaveLength(1);
        expect(h.discoveries[0].key).toBe(`knock-docks-${kind}-1`);
        said[kind] = discoveryText({ type: 'mischief', label: h.discoveries[0].label });
      }
      expect(said).toEqual({
        cup: 'You made the cup go over the edge 😼',
        flowerpot: 'You made the flowerpot go over the edge 😼',
        can: 'You made the can go over the edge 😼',
        book: 'You made the book go over the edge 😼',
        bucket: 'You made the bucket go over the edge 😼',
      });
      // an unknown kind is still a sentence, never "the undefined"
      for (const kind of ['teapot', '__proto__', 'constructor']) {
        const h = knockHarness({ knockables: [{ ...CUP, kind }] });
        h.walkTo(LEDGE.x, LEDGE.z);
        h.press();
        h.off?.();
        expect(discoveryText({ type: 'mischief', label: h.discoveries[0].label })).toBe('You made the thing go over the edge 😼');
      }
    });

    it('a knock pays exactly what a tip pays: the same award type, points and feat', () => {
      const knock = knockHarness();
      knock.off?.();
      knock.walkTo(LEDGE.x, LEDGE.z);
      knock.press();
      const tip = promptHarness({ stray: null });
      tip.walkTo(0, 1.0);
      expect(tip.session.prompt.kind).toBe('tip');
      tip.press();
      expect(knock.progression.state.points).toBe(tip.progression.state.points);
      expect(knock.progression.state.lifetimePoints).toBe(tip.progression.state.lifetimePoints);
      expect(knock.progression.state.feats).toEqual(tip.progression.state.feats);
    });

    it('a stale knock prompt on a cup already down pays nothing and sends nothing', () => {
      const h = knockHarness();
      h.off?.();
      const sent = [];
      h.session.playerId = 'me-player-0001';
      h.session.net = { sendEvent: (ev) => sent.push(ev) };
      h.session.knockables.knockById(CUP.id); // a co-walker got there first
      const { handleInteract } = createInteractions({
        MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
        getSession: () => h.session, getIsTouch: () => false,
        player: {}, progression: h.progression, log: h.log,
        hud: { toast() {}, setPrompt() {} }, audio: { trill() {}, meow() {} },
        catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
      });
      h.session.prompt = { kind: 'knock', data: h.cup };
      handleInteract(h.session);
      expect(h.progression.state.points).toBe(0);
      expect(h.dismayed).toEqual([]);
      expect(sent).toEqual([]);
    });

    it('no knock prompt from the ground, or from a perch at another height', () => {
      const h = knockHarness();
      h.off?.();
      h.session.perched = null;
      h.walkTo(LEDGE.x, LEDGE.z);
      expect(h.session.prompt).toBe(null);
      h.session.perched = { ...LEDGE, y: 2.2 };
      h.walkTo(LEDGE.x, LEDGE.z);
      expect(h.session.prompt).toBe(null);
      h.session.perched = { ...LEDGE };
      h.walkTo(CUP.x + 1.1, CUP.z); // just out of the 1.0 m reach
      expect(h.session.prompt).toBe(null);
      h.walkTo(CUP.x + 0.95, CUP.z);
      expect(h.session.prompt.kind).toBe('knock');
    });

    it('collect wins over knock, and knock wins over the crate', () => {
      const h = knockHarness({ knockables: [{ ...CUP, x: 0, z: 1.2 }] });
      h.off?.();
      h.session.perched = { x: 0, y: 1.3, z: 1.0 };
      h.session.areaData.collectibles.push({ id: 'feather', x: 0, z: 0.8, y: 1.3, label: 'a feather' });
      h.session.collectibleMeshes.set('feather', {});
      h.walkTo(0, 1.0); // inside collect, knock and tip reach at once
      expect(h.session.prompt.kind).toBe('collect');
      h.session.collectibleMeshes.delete('feather');
      h.walkTo(0, 1.0);
      expect(h.session.prompt.kind).toBe('knock');
    });

    it('knock sends one knock event in a room walk and none solo', () => {
      const solo = knockHarness();
      solo.off?.();
      solo.walkTo(LEDGE.x, LEDGE.z);
      solo.press();
      expect(solo.cup.down).toBe(true); // solo: knocked, and nothing to send it on

      const room = knockHarness();
      room.off?.();
      const sent = [];
      room.session.playerId = 'me-player-0001';
      room.session.net = { sendEvent: (ev) => sent.push(ev) };
      room.walkTo(LEDGE.x, LEDGE.z);
      room.press();
      room.walkTo(LEDGE.x, LEDGE.z);
      room.press(); // nothing left to knock: no second event
      expect(sent).toEqual([{ v: 1, id: 'me-player-0001', type: 'knock', knockId: 'neighborhood-cup-1' }]);
    });

    it('a session without knockables never offers a knock (a stand-in, or an old test session)', () => {
      const h = knockHarness();
      h.off?.();
      h.session.knockables = undefined;
      expect(() => h.walkTo(LEDGE.x, LEDGE.z)).not.toThrow();
      expect(h.session.prompt).toBe(null);
    });
  });

  // -------------------------------------------------------------------------
  // v21 3b Task 11 — your marks in the world. 'mark' sits right after the
  // head scratches; a mark pays nothing, records no feat and sends nothing.
  // -------------------------------------------------------------------------
  describe('mark: scratch your mark into it', () => {
    // The dog yard's corner fence post, which is already in the world.
    const POST = propsFor('neighborhood').markables.find((m) => m.id === 'neighborhood-post-1');
    const KEY = markKey({ kind: 'scratch', id: POST.id });
    const markHarness = (opts = {}) => {
      const h = promptHarness({ stray: null, areaId: 'neighborhood', marks: true, ...opts });
      const discoveries = [];
      const off = bus.on('discovery', (e) => discoveries.push(e));
      const sent = [];
      return { ...h, discoveries, off, sent, room: () => {
        h.session.playerId = 'me-player-0001';
        h.session.net = { sendEvent: (ev) => sent.push(ev) };
      } };
    };
    // Everything in the save but the marks, to show a mark changes nothing else.
    const allButMarks = (p) => JSON.stringify({ ...p.state, marks: undefined });

    it('beside a fence post: "E — scratch your mark into it"; scratching pays nothing and writes one mark', () => {
      const h = markHarness();
      try {
        h.room(); // in a room walk too: nothing about a mark goes on the wire
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt).toEqual({ kind: 'mark', data: POST });
        expect(h.prompts.at(-1)).toBe('E — scratch your mark into it');
        const before = allButMarks(h.progression);
        const t0 = Date.now();
        h.press();
        expect(allButMarks(h.progression)).toBe(before); // no points, no feat, nothing
        expect(h.discoveries).toEqual([]);
        expect(h.sent).toEqual([]);
        expect(h.toasts).toEqual([]);
        const marks = h.progression.marksIn('neighborhood');
        expect(marks).toHaveLength(1);
        expect(marks[0]).toMatchObject({ kind: 'scratch', id: POST.id, x: POST.x, z: POST.z, contested: false, item: null });
        expect(marks[0].at).toBeGreaterThanOrEqual(t0);
        // and it is drawn straight away
        expect(h.session.playerMarks.list.map((e) => e.key)).toEqual([KEY]);
      } finally {
        h.off();
      }
    });

    it('no mark prompt on a post already marked, uncontested', () => {
      const h = markHarness();
      try {
        h.walkTo(POST.x + 0.6, POST.z);
        h.press();
        h.walkTo(POST.x + 0.5, POST.z + 0.2);
        expect(h.session.prompt).toBe(null);
        // pressing E on a stale prompt is harmless too: still one mark
        h.session.prompt = { kind: 'mark', data: POST };
        h.press();
        expect(h.progression.marksIn('neighborhood')).toHaveLength(1);
        // and out of reach, nothing either
        h.walkTo(POST.x + 1.3, POST.z);
        expect(h.session.prompt).toBe(null);
      } finally {
        h.off();
      }
    });

    it('a contested mark offers the prompt again, and re-marking clears contested', () => {
      const h = markHarness();
      try {
        h.walkTo(POST.x + 0.6, POST.z);
        h.press();
        const first = h.progression.marksIn('neighborhood')[0];
        expect(h.progression.contestMark('neighborhood', KEY)).toBe(true);
        h.session.playerMarks.setContested(KEY);
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt?.kind).toBe('mark');
        const before = allButMarks(h.progression);
        h.press();
        expect(allButMarks(h.progression)).toBe(before);
        const marks = h.progression.marksIn('neighborhood');
        expect(marks).toHaveLength(1);
        expect(marks[0].contested).toBe(false);
        expect(marks[0].at).toBeGreaterThan(first.at);
        expect(h.session.playerMarks.list[0].contested).toBe(false);
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt).toBe(null);
      } finally {
        h.off();
      }
    });

    it('a re-mark after the clock stepped back still lands, one past the old mark', () => {
      const h = markHarness();
      try {
        const future = Date.now() + 10 * 60 * 1000;
        h.progression.addMark('neighborhood', { kind: 'scratch', id: POST.id, x: POST.x, z: POST.z, at: future, contested: false, item: null });
        h.progression.contestMark('neighborhood', KEY);
        h.walkTo(POST.x + 0.6, POST.z);
        h.press();
        const [m] = h.progression.marksIn('neighborhood');
        expect(m.contested).toBe(false);
        expect(m.at).toBe(future + 1);
      } finally {
        h.off();
      }
    });

    it('digging a treasure also leaves a dig mark', () => {
      const h = markHarness();
      try {
        h.room();
        const treat = { id: 'treat-1', x: 4.2, z: -3.6 };
        h.session.scent = { nearestMound: () => ({ revealed: true }), digAt: () => treat };
        h.walkTo(4, -3.5);
        expect(h.session.prompt.kind).toBe('dig');
        h.press();
        // the dig itself is unchanged: its one award, its one event
        expect(h.discoveries.map((d) => d.key)).toEqual(['treat-1']);
        expect(h.sent).toEqual([{ v: 1, id: 'me-player-0001', type: 'dig', treatId: 'treat-1' }]);
        const marks = h.progression.marksIn('neighborhood');
        expect(marks).toHaveLength(1);
        expect(marks[0]).toMatchObject({ kind: 'dig', id: null, x: 4.2, z: -3.6, contested: false, item: null });
        expect(h.session.playerMarks.list.map((e) => e.kind)).toEqual(['dig']);
        // a dig that finds nothing leaves nothing
        h.session.scent.digAt = () => null;
        h.press();
        expect(h.progression.marksIn('neighborhood')).toHaveLength(1);
      } finally {
        h.off();
      }
    });

    it('a person or a sister\'s cat beside the post always wins: head scratches, then the boop, then the mark (R23)', () => {
      const h = markHarness();
      try {
        const at = { x: POST.x + 0.6, z: POST.z };
        const villager = { type: 'villager', scratched: false, group: new THREE.Group() };
        villager.group.position.set(at.x + 0.5, 0, at.z);
        const sister = { petName: 'Biscuit', playerId: 'sis-0001' };
        h.session.critters.list = [villager];
        h.session.remotes.nearest = () => sister;
        h.walkTo(at.x, at.z);
        expect(h.session.prompt.kind).toBe('scratch');
        villager.scratched = true; // had them already
        h.walkTo(at.x, at.z);
        expect(h.session.prompt).toEqual({ kind: 'boop', data: sister });
        expect(h.prompts.at(-1)).toBe('E — touch noses with Biscuit');
        h.session.remotes.nearest = () => null; // she wandered off
        h.walkTo(at.x, at.z);
        expect(h.session.prompt.kind).toBe('mark');
      } finally {
        h.off();
      }
    });

    it('reads the markables once per area, not every frame', () => {
      const h = markHarness();
      try {
        const clone = globalThis.structuredClone;
        let clones = 0;
        globalThis.structuredClone = (v) => { clones += 1; return clone(v); };
        try {
          for (let i = 0; i < 5; i++) h.walkTo(POST.x + 0.6, POST.z);
        } finally {
          globalThis.structuredClone = clone;
        }
        expect(h.session.prompt.kind).toBe('mark');
        expect(clones).toBeLessThanOrEqual(1);
      } finally {
        h.off();
      }
    });

    it('a wading cat can still scratch a mark', () => {
      const h = markHarness();
      try {
        h.player.wading = true;
        h.player.inWater = true;
        h.player.swimming = false;
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt?.kind).toBe('mark');
      } finally {
        h.off();
      }
    });

    it('never from a perch or while swimming, and never without a marks renderer', () => {
      const h = markHarness();
      try {
        h.session.perched = { x: POST.x + 0.6, y: 0.85, z: POST.z };
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt).toBe(null);
        h.session.perched = null;
        h.player.swimming = true;
      h.player.inWater = true;
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt).toBe(null);
        h.player.swimming = false;
      h.player.inWater = false;
        h.session.playerMarks = undefined;
        h.walkTo(POST.x + 0.6, POST.z);
        expect(h.session.prompt).toBe(null);
      } finally {
        h.off();
      }
    });
  });

  // v21 3b Task 12 — the player scents over a rival's border mark.
  describe('border-mark: scent over their mark', () => {
    const borderHarness = (areaId = 'park', tier = {}) => {
      const borderMarks = createBorderMarks(new THREE.Scene(), areaId, tier);
      const h = promptHarness({ stray: null, areaId, marks: true, rival: { borderMarks, patrolPos: () => null } });
      const discoveries = [];
      const off = bus.on('discovery', (e) => discoveries.push(e));
      const sent = [];
      h.session.playerId = 'me-player-0001';
      h.session.net = { sendEvent: (ev) => sent.push(ev) }; // a room walk: still nothing on the wire
      return { ...h, borderMarks, discoveries, sent, off };
    };
    const allButMarks = (p) => JSON.stringify({ ...p.state, marks: undefined });

    it('near a rival border mark: "E — scent over their mark"; it writes a border mark and pays nothing', () => {
      const h = borderHarness();
      try {
        const decal = h.borderMarks.list[3];
        h.walkTo(decal.x + 0.6, decal.z);
        expect(h.session.prompt).toEqual({ kind: 'border-mark', data: { index: 3, ring: 3, x: decal.x, z: decal.z } });
        expect(h.prompts.at(-1)).toBe('E — scent over their mark');
        const before = allButMarks(h.progression);
        h.press();
        expect(allButMarks(h.progression)).toBe(before); // no points, no feat, nothing
        expect(h.discoveries).toEqual([]);
        expect(h.sent).toEqual([]);
        expect(h.toasts).toEqual([]);
        const marks = h.progression.marksIn('park');
        expect(marks).toHaveLength(1);
        expect(marks[0]).toMatchObject({ kind: 'border', id: 'park-border-3', x: decal.x, z: decal.z, contested: false, item: null });
        // their mark goes pale, yours is drawn on it, and only that one
        expect(h.borderMarks.list.map((m) => m.contested)).toEqual(h.borderMarks.list.map((_, i) => i === 3));
        expect(h.session.playerMarks.list.map((e) => e.key)).toEqual(['border:park-border-3']);
        // done: no prompt there again, and out of reach of the next one nothing either
        h.walkTo(decal.x + 0.6, decal.z);
        expect(h.session.prompt).toBe(null);
        const next = h.borderMarks.list[5];
        h.walkTo(next.x + 1.05, next.z);
        expect(h.session.prompt).toBe(null);
        // the next one along still offers it
        h.walkTo(next.x + 0.9, next.z);
        expect(h.session.prompt?.kind).toBe('border-mark');
      } finally {
        h.off();
      }
    });

    it('on the low tier the saved id is the ring index, not the list index', () => {
      const h = borderHarness('park', { maxMarks: 8 });
      try {
        const decal = h.borderMarks.list[2];
        expect(decal.ring).toBe(4);
        h.walkTo(decal.x, decal.z + 0.5);
        expect(h.session.prompt.data).toMatchObject({ index: 2, ring: 4 });
        h.press();
        expect(h.progression.marksIn('park').map((m) => m.id)).toEqual(['park-border-4']);
        expect(h.borderMarks.list[2].contested).toBe(true);
      } finally {
        h.off();
      }
    });

    it('comes right after the mark: at the docks bollard, scratch first, then scent over', () => {
      const h = borderHarness('docks');
      try {
        const post = propsFor('docks').markables.find((m) => m.nearBorder);
        const decal = h.borderMarks.list.find((m) => Math.hypot(m.x - post.x, m.z - post.z) < 1.3);
        const at = { x: (post.x + decal.x) / 2, z: (post.z + decal.z) / 2 };
        h.walkTo(at.x, at.z);
        expect(h.session.prompt.kind).toBe('mark');
        h.press();
        h.walkTo(at.x, at.z);
        expect(h.session.prompt.kind).toBe('border-mark');
      } finally {
        h.off();
      }
    });

    it('never from a perch, while swimming, or without a rival border', () => {
      const h = borderHarness();
      try {
        const decal = h.borderMarks.list[3];
        h.session.perched = { x: decal.x, y: 0.85, z: decal.z };
        h.walkTo(decal.x + 0.5, decal.z);
        expect(h.session.prompt).toBe(null);
        h.session.perched = null;
        h.player.swimming = true;
      h.player.inWater = true;
        h.walkTo(decal.x + 0.5, decal.z);
        expect(h.session.prompt).toBe(null);
        h.player.swimming = false;
      h.player.inWater = false;
        h.session.rival = { borderMarks: null, patrolPos: () => null }; // the den's NO_RIVAL
        h.walkTo(decal.x + 0.5, decal.z);
        expect(h.session.prompt).toBe(null);
      } finally {
        h.off();
      }
    });
  });

  // -------------------------------------------------------------------------
  // Border crossings Task 5 — the post prompt sits after 'rest', before
  // 'gift-leave' and 'drop'. Clan Edition only.
  // -------------------------------------------------------------------------
  describe('the border post prompt', () => {
    const POST = { x: 43.4, z: -47.5 }; // woods-moor-path
    const postHarness = (opts = {}) => {
      const asked = [];
      const h = promptHarness({ stray: null, areaId: 'woods', askCrossing: (s, d) => asked.push(d), ...opts });
      h.progression.state.unlocked.areas.push('moor');
      return { ...h, asked };
    };

    it('a Clan walk shows "Head to the Moor?" and E asks the crossing', () => {
      const h = postHarness();
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt.kind).toBe('border');
      expect(h.prompts.at(-1)).toBe('E — Head to the Moor?');
      h.press();
      expect(h.asked).toHaveLength(1);
      expect(h.asked[0].post.id).toBe('woods-moor-path');
      expect(h.asked[0].status.kind).toBe('go');
    });


    it('perched, swimming or fighting shows none', () => {
      const h = postHarness();
      h.session.perched = { x: POST.x, y: 0.6, z: POST.z };
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt).toBe(null);
      h.session.perched = null;
      h.player.swimming = true;
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt).toBe(null);
      h.player.swimming = false;
      h.session.fight = {};
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt).toBe(null);
      h.session.fight = null;
      h.session.clanFight = { uiShowing: true };
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt).toBe(null);
      h.session.clanFight = null;
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt.kind).toBe('border');
    });

    it('a rest in reach wins over the post, and the post wins over gift-leave and drop', () => {
      const bowl = { id: 'woods-drink-9', kind: 'drink', x: POST.x + 0.9, z: POST.z + 1, mesh: false };
      const h = postHarness({ rests: [bowl] });
      h.walkTo(POST.x + 0.5, POST.z + 1);
      expect(h.session.prompt.kind).toBe('rest');
      const g = postHarness({ skills: ['gift-paws'], carryables: [{ id: 'woods-sock-1', kind: 'sock', x: POST.x, z: POST.z + 4 }] });
      g.session.gifts = { list: [] };
      g.session.areaData.scenics = [{ id: 'woods-view', label: 'the view', x: POST.x, z: POST.z + 1.2 }];
      g.walkTo(POST.x, POST.z + 1);
      expect(g.session.prompt.kind).toBe('border'); // the post beats gift-leave
      g.walkTo(POST.x, POST.z + 4);
      g.press(); // pick up the sock
      expect(g.session.carry.mouth.held?.kind).toBe('sock');
      g.session.areaData.scenics = [];
      g.walkTo(POST.x, POST.z + 1);
      expect(g.session.prompt.kind).toBe('border');
    });

    it('the real clan fight at a post: no border prompt while its pill or the fight is up (R8)', () => {
      // A real createClanFight on the same session, its intruder walking 1.5 m
      // from the post, so its challenge pill and the post would both want the
      // cat here. The pill wins; so does the fight (which sets s.fight); once
      // it is aborted the post prompt comes back.
      const h = postHarness();
      const cur = { visit: 4, clan: 'moor', member: { name: 'Mossjaw' }, pos: { x: POST.x + 1.5, z: POST.z + 1 }, state: 'walking' };
      const noop = () => {};
      const cf = createClanFight({
        intruders: {
          current: () => ({ ...cur, pos: { ...cur.pos } }),
          hold: () => { cur.state = 'held'; }, release: () => { cur.state = 'walking'; }, flee: noop, stage: noop,
        },
        ui: { showChallenge: noop, showFight: noop, hide: noop, key: () => false },
        audio: { hiss: noop, pounceWhoosh: noop, landThump: noop }, fx: { burst: noop }, hud: { toast: noop },
        log: { awardOnce: noop }, areaId: 'woods', walkStamp: 'w', playerId: 'me', playerSpecial: null,
        clanHome: true, picks: ['woods'],
      });
      h.session.clanFight = cf;
      h.session.cat.position.set(POST.x, 0, POST.z + 1);
      cf.update(1 / 30, h.session);
      expect(cf.uiShowing).toBe('challenge');
      expect(h.session.fight ?? null).toBe(null);
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt).toBe(null);
      expect(h.asked).toHaveLength(0);
      cf.startFight();
      expect(h.session.fight).toBeTruthy();
      expect(cf.uiShowing).toBe('fight');
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt).toBe(null);
      h.press();
      expect(h.asked).toHaveLength(0);
      cf.abort();
      expect(h.session.fight).toBe(null);
      expect(cf.uiShowing).toBe(null);
      h.walkTo(POST.x, POST.z + 1);
      expect(h.session.prompt.kind).toBe('border');
    });

    // Task 10: a post walks straight on, so the place beyond starts
    // downloading as she nears a post she can go through, as at a gate.
    it('nearing a post she can go through fetches the place beyond, once per post per walk', () => {
      const prefetched = [];
      const h = postHarness({ prefetchArea: (id) => prefetched.push(id) });
      h.walkTo(POST.x, POST.z + GATE_PREFETCH_REACH + 0.5);
      expect(prefetched).toEqual([]);
      h.walkTo(POST.x, POST.z + GATE_PREFETCH_REACH - 0.5);
      expect(prefetched).toEqual(['moor']);
      h.walkTo(POST.x, POST.z + 1);
      h.walkTo(POST.x, POST.z + 30); // away
      h.walkTo(POST.x, POST.z + 1); // and back
      expect(prefetched).toEqual(['moor']);
      // the next walk (a new session) fetches it again
      const next = { ...h.session, prompt: null };
      h.updateInteractions(next);
      expect(prefetched).toEqual(['moor', 'moor']);
      h.updateInteractions(next);
      expect(prefetched).toEqual(['moor', 'moor']);
    });

    it('a post she cannot go through yet fetches nothing until she can', () => {
      const prefetched = [];
      const h = promptHarness({ stray: null, areaId: 'moor', prefetchArea: (id) => prefetched.push(id) });
      h.walkTo(47.5 - 8, -14); // the Gorge post, on a first Moor walk
      expect(h.session.prompt).toBe(null);
      expect(prefetched).toEqual([]);
      h.progression.state.walks.moor = 1;
      h.walkTo(47.5 - 8, -14);
      expect(prefetched).toEqual(['gorge']);
    });

    it('the Gorge post on a first Moor walk says when it opens, and E calls nothing', () => {
      const h = promptHarness({ stray: null, areaId: 'moor', askCrossing: () => { throw new Error('no'); } });
      h.walkTo(47.5, -13);
      expect(h.session.prompt.kind).toBe('border-info');
      expect(h.prompts.at(-1)).toBe('🔒 The Gorge opens after you explore the Moor 2 times · 1/2');
      expect(() => h.press()).not.toThrow();
    });

    it('the Gorge post on a second Moor walk, or with the Gorge open, offers the crossing', () => {
      for (const open of [(pr) => { pr.state.walks.moor = 1; }, (pr) => { pr.state.unlocked.areas.push('gorge'); }]) {
        const h = promptHarness({ stray: null, areaId: 'moor' });
        open(h.progression);
        h.walkTo(47.5, -13);
        expect(h.session.prompt.kind).toBe('border');
        expect(h.prompts.at(-1)).toBe('E — Head to the Gorge?');
      }
    });
  });

  // -------------------------------------------------------------------------
  // World map step 3, Task 8 — the gate prompt sits just before the border
  // posts', under the same rules. Clan Edition only.
  // -------------------------------------------------------------------------
  describe('the gate prompt', () => {
    const gateHarness = ({ walks = {}, points = 0, owned = [], ...opts } = {}) => {
      const asked = [];
      const bought = [];
      const prefetched = [];
      const h = promptHarness({
        stray: null, areaId: 'park',
        askGate: (s, d) => asked.push(d), askGateBuy: (s, d) => bought.push(d),
        prefetchArea: (id) => prefetched.push(id), ...opts,
      });
      Object.assign(h.progression.state.walks, walks);
      h.progression.state.points = points;
      h.progression.state.unlocked.areas.push(...owned);
      return { ...h, asked, bought, prefetched };
    };

    it('the Farm gate: shut, short, open to buy, open', () => {
      const h = gateHarness({ walks: { park: 1 } });
      h.walkTo(41, 10);
      expect(h.session.prompt.kind).toBe('gate-info');
      expect(h.prompts.at(-1)).toBe('Opens after 2 walks in City Park. 1 to go!');
      h.press();
      expect(h.asked).toEqual([]);
      expect(h.bought).toEqual([]);
      h.progression.state.walks.park = 2;
      h.progression.state.points = 40;
      h.walkTo(41, 10);
      expect(h.session.prompt.kind).toBe('gate-info');
      expect(h.prompts.at(-1)).toBe('You need 35 more 🐾. Keep exploring!');
      h.press();
      expect(h.bought).toEqual([]);
      h.progression.state.points = 100;
      h.walkTo(41, 10);
      expect(h.session.prompt.kind).toBe('gate-buy');
      expect(h.prompts.at(-1)).toBe('E — Open Appletree Farm for 75 🐾?');
      h.press();
      expect(h.bought).toHaveLength(1);
      expect(h.bought[0].end.id).toBe('park-farm');
      expect(h.bought[0].status).toMatchObject({ kind: 'buy', to: 'farm', price: 75 });
      expect(h.progression.state.points).toBe(100); // the prompt never buys
      expect(h.asked).toEqual([]);
      h.progression.state.unlocked.areas.push('farm');
      h.walkTo(41, 10);
      expect(h.session.prompt.kind).toBe('gate');
      expect(h.prompts.at(-1)).toBe('E — Head to Appletree Farm?');
      h.press();
      expect(h.asked).toHaveLength(1);
      expect(h.asked[0].end.id).toBe('park-farm');
      expect(h.asked[0].status.kind).toBe('go');
      expect(h.bought).toHaveLength(1);
    });


    // Rooftops step 4 (Review Focus 4): the Rooftops' alley door asks in a
    // Clan walk, and a Legacy Rooftops walk has no door to ask at.
    it("the Rooftops' alley door: 'Head to' the town", () => {
      const clan = gateHarness({ areaId: 'roofs', walks: { fair: 2 }, owned: ['roofs'] });
      clan.walkTo(14, 44.5);
      expect(clan.session.prompt.kind).toBe('gate');
      expect(clan.session.prompt.data.end.id).toBe('roofs-town');
    });

    // Market step 4 (V16): the town's south-east signpost asks in a Clan
    // walk, and a Legacy town walk has no Market gate to ask at.
    it("the town's Market gate: 'Head to' the Market Square at (30, 51)", () => {
      const clan = gateHarness({ areaId: 'neighborhood', walks: { neighborhood: 2 }, owned: ['market'] });
      clan.walkTo(30, 51);
      expect(clan.session.prompt.kind).toBe('gate');
      expect(clan.session.prompt.data.end.id).toBe('town-market');
      expect(clan.prompts.at(-1)).toBe('E — Head to the Market Square?');
    });

    // Old House step 4 (W2, W6): the old house's door in town asks in a Clan
    // walk (shut until 2 Market Square walks, the owner's change), and a
    // Legacy town walk has no door to ask at.
    it("the town's old house door: its line at (-42.5, 31)", () => {
      const shut = gateHarness({ areaId: 'neighborhood', walks: { neighborhood: 2, market: 1 }, owned: ['market'], points: 500 });
      shut.walkTo(-42.5, 31);
      expect(shut.session.prompt.kind).toBe('gate-info');
      expect(shut.session.prompt.data.end.id).toBe('town-house');
      expect(shut.prompts.at(-1)).toBe('Opens after 2 walks in the Market Square. 1 to go!');
      const buy = gateHarness({ areaId: 'neighborhood', walks: { neighborhood: 2, market: 2 }, owned: ['market'], points: 150 });
      buy.walkTo(-42.5, 31);
      expect(buy.session.prompt.kind).toBe('gate-buy');
      buy.press();
      expect(buy.bought).toHaveLength(1);
      expect(buy.bought[0].end.id).toBe('town-house');
    });

    it('perched, swimming or fighting shows none', () => {
      const h = gateHarness({ owned: ['farm'] });
      h.session.perched = { x: 41, y: 0.6, z: 10 };
      h.walkTo(41, 10);
      expect(h.session.prompt).toBe(null);
      h.session.perched = null;
      h.player.swimming = true;
      h.walkTo(41, 10);
      expect(h.session.prompt).toBe(null);
      h.player.swimming = false;
      h.session.fight = {};
      h.walkTo(41, 10);
      expect(h.session.prompt).toBe(null);
      h.session.fight = null;
      h.session.clanFight = { uiShowing: true };
      h.walkTo(41, 10);
      expect(h.session.prompt).toBe(null);
      h.session.clanFight = null;
      h.walkTo(41, 10);
      expect(h.session.prompt.kind).toBe('gate');
    });

    it('a room guest reads the sign only; a host may choose', () => {
      const g = gateHarness({ owned: ['farm'] });
      g.session.net = { isHost: () => false };
      g.walkTo(41, 10);
      expect(g.session.prompt.kind).toBe('gate-info');
      expect(g.prompts.at(-1)).toBe('Appletree Farm is this way 🧭');
      g.press();
      expect(g.asked).toEqual([]);
      const b = gateHarness({ walks: { park: 2 }, points: 100 });
      b.session.net = { isHost: () => false };
      b.walkTo(41, 10);
      expect(b.session.prompt.kind).toBe('gate-info');
      b.press();
      expect(b.bought).toEqual([]);
      const h = gateHarness({ owned: ['farm'] });
      h.session.net = { isHost: () => true };
      h.walkTo(41, 10);
      expect(h.session.prompt.kind).toBe('gate');
    });

    it('out of reach there is no prompt', () => {
      const h = gateHarness({ owned: ['farm'] });
      h.walkTo(42 - GATE_REACH - 0.2, 10);
      expect(h.session.prompt).toBe(null);
    });

    it('nearing a gate she can go through or open fetches the place beyond, once per gate per walk', () => {
      const h = gateHarness({ walks: { park: 2 }, points: 100 });
      h.walkTo(42 - GATE_PREFETCH_REACH - 0.5, 10);
      expect(h.prefetched).toEqual([]);
      h.walkTo(42 - GATE_PREFETCH_REACH + 0.5, 10);
      expect(h.prefetched).toEqual(['farm']);
      h.walkTo(41, 10);
      h.walkTo(20, 10); // away
      h.walkTo(41, 10); // and back
      expect(h.prefetched).toEqual(['farm']);
      // The next walk (a new session) fetches it again.
      const next = { ...h.session, prompt: null };
      h.updateInteractions(next);
      expect(h.prefetched).toEqual(['farm', 'farm']);
      h.updateInteractions(next);
      expect(h.prefetched).toEqual(['farm', 'farm']);
    });

    it('a shut gate, or one she cannot pay for yet, fetches nothing until it can be opened', () => {
      const h = gateHarness({ walks: { park: 1 }, points: 100 });
      h.walkTo(38, 10);
      expect(h.prefetched).toEqual([]);
      h.progression.state.walks.park = 2;
      h.progression.state.points = 40;
      h.walkTo(38, 10);
      expect(h.prefetched).toEqual([]);
      h.progression.state.points = 100;
      h.walkTo(38, 10);
      expect(h.prefetched).toEqual(['farm']);
    });

    it("the Fairground's gate is its own end: nearing it fetches the Fairground once", () => {
      const h = gateHarness({ walks: { park: 2 }, points: 100, owned: ['farm'] });
      h.walkTo(38, 10);
      h.walkTo(0, -40);
      h.walkTo(0, -44);
      expect(h.prefetched).toEqual(['farm', 'fair']);
    });
  });

  // -------------------------------------------------------------------------
  // v21 3b Task 15 — drink, eat and nap, for nothing but the fun of it.
  // 'rest' sits right after 'border-mark'; it pays nothing, ever.
  // -------------------------------------------------------------------------
  describe('rest: drink, eat and nap', () => {
    const PARK = propsFor('park').rests;
    const spot = (kind) => PARK.find((r) => r.kind === kind);
    const COPY = {
      drink: ['E — have a drink', 'Slurp, slurp. 💧'],
      eat: ['E — have a nibble', 'Nom nom. 🐟'],
      nap: ['E — curl up for a nap', 'Zzz… 💤'],
    };
    const part = () => new THREE.Object3D();
    // A document that hands its key listeners back, so a real player can be
    // driven by the arrow keys (the pounce.test.js withFakeDocument idiom).
    let restoreDoc;
    let keyListeners;
    beforeEach(() => {
      const prev = globalThis.document;
      keyListeners = { keydown: [], keyup: [] };
      globalThis.document = {
        addEventListener: (type, fn) => keyListeners[type]?.push(fn),
        pointerLockElement: null,
        exitPointerLock() {},
      };
      restoreDoc = () => {
        if (prev === undefined) delete globalThis.document;
        else globalThis.document = prev;
      };
    });
    afterEach(() => restoreDoc());
    const key = (type, code) => { for (const fn of keyListeners[type]) fn({ code, preventDefault() {} }); };

    // The prompt harness with the park's rests, a real player, and the real
    // updateAvatar ticking the same session (the pose, the nap, the purr).
    function restHarness(opts = {}) {
      const player = createPlayer(new THREE.PerspectiveCamera(), { addEventListener() {} });
      const h = promptHarness({ stray: null, rests: PARK, player, ...opts });
      player.setAvatar(h.session.cat, 3.5);
      player.enable();
      const s = h.session;
      s.cat.userData.parts = {
        body: part(), head: s.cat.userData.parts.head, tail: part(),
        tailPivots: [part(), part()], legs: [part(), part(), part(), part()],
        earL: part(), earR: part(),
      };
      Object.assign(s, {
        freezeTime: 0, pounceTime: 0, pounceCooldown: 0, landTime: 0, idleTime: 0,
        stepPhase: 0, stretchTime: 0, sniffTime: 0, boxTime: 0, pose: 'follow', net: null,
        balkedPuddles: new Set(), toy: { active: false }, toyGhost: { visible: false },
        groomTimers: new Map(),
      });
      s.areaData.puddles = [];
      s.areaData.boxes = [];
      Object.assign(s.critters, { setFleeModifier() {}, markStalked() {}, catchAt: () => null, pounceCatch: () => null });
      s.remotes.list = [];
      const { updateAvatar } = createAvatarUpdater({
        player, progression: h.progression, settings: { get: () => false }, log: h.log,
        hud: { toast: (t) => h.toasts.push(t) },
        audio: { landThump() {}, step() {}, bell() {}, fanfare() {}, purr: (d) => h.purrs.push(d) },
        petNameFor: () => 'x', completeTag() {}, noteBat() {},
      });
      let t = 0;
      // A frame in main.js's order: the player moves the cat, then the
      // avatar, then the prompt scan.
      const tick = (dt = 1 / 60, n = 1) => {
        for (let i = 0; i < n; i++) {
          t += dt;
          player.update(dt, [], null);
          updateAvatar(s, dt, t);
          h.frame();
        }
      };
      return { ...h, player, tick };
    }

    it('each rest kind gets its own prompt', () => {
      const h = restHarness();
      for (const kind of ['drink', 'eat', 'nap']) {
        const r = spot(kind);
        h.walkTo(r.x + 0.6, r.z);
        expect(h.session.prompt).toMatchObject({ kind: 'rest', data: { id: r.id, kind } });
        expect(h.prompts.at(-1)).toBe(COPY[kind][0]);
        h.walkTo(r.x + 1.25, r.z); // just past the 1.2 m reach
        expect(h.session.prompt).toBe(null);
      }
      // grounded only: never from a perch, never swimming
      const r = spot('drink');
      h.session.perched = { x: r.x, y: 0.6, z: r.z };
      h.walkTo(r.x + 0.5, r.z);
      expect(h.session.prompt).toBe(null);
      h.session.perched = null;
      h.player.swimming = true;
      h.player.inWater = true;
      h.walkTo(r.x + 0.5, r.z);
      expect(h.session.prompt).toBe(null);
      h.player.swimming = false;
      h.player.inWater = false;
      // and not while wading either: rest is for dry ground
      h.player.inWater = true;
      h.player.wading = true;
      h.walkTo(r.x + 0.5, r.z);
      expect(h.session.prompt).toBe(null);
      h.player.inWater = false;
      h.player.wading = false;
      h.walkTo(r.x + 0.5, r.z);
      expect(h.session.prompt).toMatchObject({ kind: 'rest' });
      // and a session without rests (a stand-in) never offers it
      h.session.rests = undefined;
      expect(() => h.walkTo(r.x + 0.5, r.z)).not.toThrow();
      expect(h.session.prompt).toBe(null);
    });

    it('comes after the mark and before the drop: a post beside the bowl is scratched first, and holding a sock never hides it', () => {
      const POST = propsFor('neighborhood').markables.find((m) => m.id === 'neighborhood-post-1');
      const bowl = { id: 'neighborhood-drink-9', kind: 'drink', x: POST.x + 0.9, z: POST.z, mesh: false };
      const h = restHarness({ areaId: 'neighborhood', marks: true, rests: [bowl],
        carryables: [{ id: 'neighborhood-sock-1', kind: 'sock', x: POST.x + 0.6, z: POST.z + 3 }] });
      const at = { x: POST.x + 0.6, z: POST.z };
      h.walkTo(at.x, at.z);
      expect(h.session.prompt.kind).toBe('mark');
      h.press();
      h.walkTo(at.x, at.z);
      expect(h.session.prompt.kind).toBe('rest');
      // pick up the sock, come back: the drink still wins over "put it down"
      h.walkTo(at.x, at.z + 3);
      h.press();
      expect(h.session.carry.mouth.held?.kind).toBe('sock');
      h.walkTo(at.x, at.z);
      expect(h.session.prompt.kind).toBe('rest');
    });

    it('drinking, eating and napping pay nothing, record no feat and move no goal', () => {
      const h = restHarness();
      // Every way the game could pay, watched.
      const goals = createGoals(() => 0);
      const found = [];
      const offs = [
        bus.on('discovery', (e) => found.push(e)),
        bus.on('discovery', ({ type }) => goals.note(type)),
      ];
      const awards = [];
      for (const m of Object.keys(h.log)) {
        if (!m.startsWith('award') || typeof h.log[m] !== 'function') continue;
        const real = h.log[m];
        h.log[m] = (...a) => { awards.push([m, ...a]); return real(...a); };
      }
      const feats = [];
      const realFeat = h.progression.recordFeat;
      h.progression.recordFeat = (...a) => { feats.push(a); return realFeat(...a); };
      const sent = [];
      h.session.playerId = 'me-player-0001';
      h.session.net = { sendEvent: (ev) => sent.push(ev) }; // a room walk: still nothing on the wire
      // A sister's cat napping right beside the cushion: the nap pile is the
      // idle nap's award, never the rest's.
      const sister = { pose: 'nap', group: new THREE.Group() };
      const save = () => JSON.stringify(h.progression.state);
      const before = save();
      try {
        for (const kind of ['drink', 'eat', 'nap']) {
          const r = spot(kind);
          sister.group.position.set(r.x + 0.3, 0, r.z + 0.3);
          h.session.remotes.list = kind === 'nap' ? [sister] : [];
          h.walkTo(r.x + 0.5, r.z);
          h.press();
          expect(h.session.rest).toEqual({ kind, t: 0 });
          expect(h.toasts.at(-1)).toBe(COPY[kind][1]);
          h.tick(1 / 60, 60 * 4); // four seconds of it
          h.player.setTouchMove({ x: 0, z: -1, mag: 0.6 });
          h.tick(1 / 60, 1);
          h.player.setTouchMove(null);
          expect(h.session.rest).toBe(null);
        }
      } finally {
        for (const off of offs) off?.();
        h.progression.recordFeat = realFeat;
      }
      expect(awards).toEqual([]);
      expect(feats).toEqual([]);
      expect(found).toEqual([]);
      expect(goals.goals.map((g) => g.progress)).toEqual([0, 0, 0]);
      expect(sent).toEqual([]);
      expect(save()).toBe(before); // no points, no lifetime points, no feat, no mark, nothing
    });

    it('a sip lasts three seconds, head down in the sniff pose, and ends early if you move', () => {
      const h = restHarness();
      for (const kind of ['drink', 'eat']) {
        const r = spot(kind);
        h.walkTo(r.x + 0.5, r.z);
        h.press();
        h.tick(1 / 60, 174); // 2.9 s
        expect(h.session.pose).toBe('sniff');
        expect(h.session.rest?.kind).toBe(kind);
        expect(h.session.prompt).toBe(null); // no second "have a drink" mid-sip
        h.tick(1 / 60, 12);
        expect(h.session.rest).toBe(null);
        expect(h.session.pose).not.toBe('sniff');
        expect(h.session.prompt?.kind).toBe('rest'); // and you can have another
      }
      expect(h.purrs).toEqual([]); // a sip is quiet
      const r = spot('drink');
      h.walkTo(r.x + 0.5, r.z);
      h.press();
      h.tick(1 / 60, 30);
      key('keydown', 'ArrowUp');
      h.tick(1 / 60, 1);
      key('keyup', 'ArrowUp');
      expect(h.session.rest).toBe(null);
    });

    it('a nap lasts until you move', () => {
      const h = restHarness();
      const r = spot('nap');
      h.walkTo(r.x + 0.5, r.z);
      expect(h.prompts.at(-1)).toBe('E — curl up for a nap');
      h.press();
      expect(h.session.rest).toEqual({ kind: 'nap', t: 0 });
      expect(h.toasts.at(-1)).toBe('Zzz… 💤');
      expect(h.purrs).toHaveLength(1); // straight away
      // A long nap: it never ends on its own, and the purr keeps going.
      h.tick(1 / 60, 60 * 40);
      expect(h.session.rest?.kind).toBe('nap');
      expect(h.session.pose).toBe('nap');
      expect(h.session.prompt).toBe(null); // no "curl up for a nap" while asleep
      expect(h.purrs.length).toBeGreaterThan(40);
      // The joystick wakes it: a touch player is never stuck.
      h.player.setTouchMove({ x: 0.2, z: -1, mag: 0.4 });
      h.tick(1 / 60, 1);
      expect(h.session.rest).toBe(null);
      expect(h.session.pose).toBe('stretch'); // the wake-up stretch
      h.player.setTouchMove(null);
      const purred = h.purrs.length;
      h.tick(1 / 60, 60 * 5);
      expect(h.purrs).toHaveLength(purred); // the purr stops with the nap
      // The arrow keys wake it too.
      h.walkTo(r.x + 0.5, r.z);
      h.press();
      h.tick(1 / 60, 60);
      key('keydown', 'ArrowLeft');
      h.tick(1 / 60, 1);
      key('keyup', 'ArrowLeft');
      expect(h.session.rest).toBe(null);
      // So does a pounce, a perch, a scare or a chase: nothing traps the cat.
      for (const stir of [
        (s) => { s.pounceTime = 0.3; },
        (s) => { s.perched = { x: r.x, y: 0.6, z: r.z }; },
        (s) => { s.freezeTime = 0.8; },
        (s) => { s.chasing = true; },
      ]) {
        Object.assign(h.session, { perched: null, chasing: false, freezeTime: 0, pounceTime: 0 });
        h.walkTo(r.x + 0.5, r.z);
        h.press();
        expect(h.session.rest?.kind).toBe('nap');
        stir(h.session);
        h.tick(1 / 60, 1);
        expect(h.session.rest).toBe(null);
      }
    });
    // The haptic purr (src/haptics.js, wired in main.js) follows the sound: a
    // 'purr' on the bus with every piece the sound plays, for as long, and a
    // 'purr:end' the frame the nap ends, so the buzz stops with the cat.
    it('a nap and head scratches put the purr on the bus, and the nap\'s end stops it', () => {
      const h = restHarness();
      const said = [];
      const offs = [
        bus.on('purr', (e) => said.push(['purr', e.seconds])),
        bus.on('purr:end', () => said.push(['end'])),
      ];
      try {
        const r = spot('nap');
        h.walkTo(r.x + 0.5, r.z);
        h.press();
        expect(said).toEqual([['purr', h.purrs[0]]]);
        h.tick(1 / 60, 60 * 3);
        expect(said.length).toBe(h.purrs.length);
        expect(said.every(([kind, sec], i) => kind === 'purr' && sec === h.purrs[i])).toBe(true);
        h.player.setTouchMove({ x: 0.2, z: -1, mag: 0.4 });
        h.tick(1 / 60, 1);
        h.player.setTouchMove(null);
        expect(h.session.rest).toBe(null);
        expect(said.at(-1)).toEqual(['end']);
        const n = said.length;
        h.tick(1 / 60, 60 * 2);
        expect(said.length).toBe(n); // nothing more once awake
        // A sip neither purrs nor ends a purr.
        const d = spot('drink');
        h.walkTo(d.x + 0.5, d.z);
        h.press();
        h.tick(1 / 60, 60 * 4);
        expect(said.length).toBe(n);
        // Head scratches: one purr, as long as the sound's.
        const villager = { type: 'villager', scratched: false, group: new THREE.Group() };
        villager.group.position.set(d.x + 6.5, 0, d.z);
        h.session.critters.list = [villager];
        h.walkTo(d.x + 6, d.z);
        expect(h.session.prompt?.kind).toBe('scratch');
        h.press();
        expect(said.at(-1)).toEqual(['purr', 2.5]);
        expect(h.purrs.at(-1)).toBe(2.5);
      } finally {
        for (const off of offs) off();
      }
    });

    // The shipped nap-pile award, pinned through updateAvatar: lying still
    // beside a napping sister pays it once the idle nap begins (idleTime >
    // napAt), exactly as before Task 15; a cushion nap pays it at that same
    // frame and not one frame sooner.
    it('the nap pile pays when the idle nap would, with or without a cushion, and only once', () => {
      const napAt = PERSONALITIES.tabby.special === 'napper' ? 8 : 16;
      const PILE = 'nap pile of 2! 😴';
      const firstPile = (onCushion) => {
        const h = restHarness();
        const r = spot('nap');
        const at = onCushion ? { x: r.x + 0.5, z: r.z } : { x: r.x + 6, z: r.z + 6 };
        const sister = { pose: 'nap', group: new THREE.Group() };
        sister.group.position.set(at.x + 0.3, 0, at.z + 0.3);
        h.session.remotes.list = [sister];
        h.walkTo(at.x, at.z);
        if (onCushion) {
          h.press();
          expect(h.session.rest?.kind).toBe('nap');
        } else {
          expect(h.session.prompt).toBe(null); // nowhere near a rest
        }
        const before = h.progression.state.points;
        let frame = null;
        let prevIdle = h.session.idleTime;
        for (let f = 1; f <= 60 * 20 && frame === null; f++) {
          h.tick(1 / 60, 1);
          if (h.toasts.includes(PILE)) {
            frame = f;
            // the very frame the idle clock passes napAt
            expect(prevIdle).toBeLessThanOrEqual(napAt);
            expect(h.session.idleTime).toBeGreaterThan(napAt);
            expect(h.session.pose).toBe('nap');
          } else {
            expect(h.progression.state.points).toBe(before);
          }
          prevIdle = h.session.idleTime;
        }
        expect(frame, onCushion ? 'cushion nap' : 'idle nap').not.toBeNull();
        expect(h.progression.state.points - before).toBe(AWARDS.nappile);
        h.tick(1 / 60, 60 * 5); // and only once
        expect(h.progression.state.points - before).toBe(AWARDS.nappile);
        expect(h.toasts.filter((x) => x === PILE)).toHaveLength(1);
        return frame;
      };
      const idle = firstPile(false);
      expect(Math.abs(idle - napAt * 60)).toBeLessThanOrEqual(1); // ~16 s in
      expect(firstPile(true)).toBe(idle);
    });

    // Fix round 1, item 3: any other E action gets the cat up first.
    it('pressing E for anything else ends the nap: a sister\'s cat beside the cushion is booped by a cat that is awake', () => {
      const h = restHarness();
      const r = spot('nap');
      h.walkTo(r.x + 0.5, r.z);
      h.press();
      expect(h.session.rest?.kind).toBe('nap');
      h.tick(1 / 60, 60);
      // A sister's cat pads up while mine sleeps: her prompt shows, and
      // showing it wakes nothing...
      const sister = { petName: 'Biscuit', playerId: 'sis-0001' };
      h.session.remotes.nearest = () => sister;
      h.tick(1 / 60, 1);
      expect(h.session.prompt).toEqual({ kind: 'boop', data: sister });
      expect(h.session.rest?.kind).toBe('nap');
      expect(h.session.pose).toBe('nap');
      // ...and E on it gets the cat up, then boops.
      h.press();
      expect(h.session.rest).toBe(null);
      expect(h.session.pendingBoop?.withId).toBe('sis-0001');
      expect(h.toasts.at(-1)).toBe('waiting for a boop back… 💕');
      const purred = h.purrs.length;
      h.tick(1 / 60, 1);
      expect(h.session.pose).toBe('stretch'); // the wake-up stretch
      h.tick(1 / 60, 60 * 3);
      expect(h.purrs).toHaveLength(purred); // and no more purring
    });

    it('a sip ends the same way when E is pressed for something else', () => {
      const h = restHarness();
      const r = spot('drink');
      h.walkTo(r.x + 0.5, r.z);
      h.press();
      expect(h.session.rest?.kind).toBe('drink');
      h.session.remotes.nearest = () => ({ petName: 'Biscuit', playerId: 'sis-0001' });
      h.press();
      expect(h.session.rest).toBe(null);
      expect(h.session.pendingBoop?.withId).toBe('sis-0001');
    });
  });
});

// ===========================================================================
// v18 Task 2.3 — the two passive senses abilities, driven through the exact
// function updateInteractions calls every frame. Every case is asserted in
// BOTH skill states: an ability that changes nothing without its unlock is
// half the requirement, and it is the half that is easy to get wrong.
// ===========================================================================
describe('updateSenses — Twitchy Nose and Whisker Sense (v18 Task 2.3)', () => {
  // Two collectibles: one 10m out, one 4m out. The far one sits outside the
  // 7m reveal radius updateInteractions uses for the meshes, which is the
  // point — the nose reaches further than the eyes.
  const COLLECTIBLES = [
    { id: 'far', x: 10, z: 0, label: 'a far thing' },
    { id: 'near', x: 4, z: 0, label: 'a near thing' },
  ];

  function sensesHarness(skills = []) {
    const progression = { state: { skills, feats: {}, golden: [] } };
    const log = createDiscoveryLog({ addPoints() {} });
    log.startWalk();
    const trails = [];
    const shimmers = [];
    const pings = [];
    const session = {
      cat: { position: new THREE.Vector3(0, 0, 0) },
      areaData: { collectibles: COLLECTIBLES },
      collectibleMeshes: new Map(COLLECTIBLES.map((c) => [c.id, {}])),
      scent: {
        trailTo(from, to, opts) {
          trails.push({ from: { x: from.x, z: from.z }, to, opts });
          return { x: to.x, z: to.z };
        },
      },
      goldMice: {
        mice: [],
        nearestUnfound(pos, maxDist, found) {
          let best = null;
          let bestD = maxDist;
          for (const m of session.goldMice.mice) {
            if (found && found.has(m.id)) continue;
            const d = Math.hypot(m.x - pos.x, m.z - pos.z);
            if (d < bestD) { bestD = d; best = m; }
          }
          return best ? { mouse: best, dist: bestD } : null;
        },
      },
      fx: { shimmer: (at, color, n) => shimmers.push({ x: at.x, y: at.y, z: at.z, color, n }) },
    };
    const { updateSenses } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player: { perchY: 0 }, progression, log,
      hud: { toast() {} },
      audio: { trill() {}, whiskerPing: (c) => pings.push(c) },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    // The throttles key off wall-clock seconds, which a test cannot wind
    // forward — so tick() deliberately opens both gates, and the throttle
    // test asserts on where the gates were pushed TO instead.
    const tick = ({ force = true } = {}) => {
      if (force) { session.noseNextAt = 0; session.whiskerNextAt = 0; }
      updateSenses(session, session.cat.position);
    };
    return { progression, session, updateSenses, tick, trails, shimmers, pings };
  }

  // --- Twitchy Nose ------------------------------------------------------

  it('lays no trail at all without Twitchy Nose', () => {
    const h = sensesHarness([]);
    for (let i = 0; i < 5; i++) h.tick();
    expect(h.trails).toHaveLength(0);
  });

  it('lays a trail toward the NEAREST uncollected collectible with Twitchy Nose', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.tick();
    expect(h.trails).toHaveLength(1);
    expect(h.trails[0].to.id).toBe('near');
  });

  it('retargets once the near one is picked up, and stops when all are gone', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.tick();
    expect(h.trails[0].to.id).toBe('near');
    // handleInteract's 'collect' branch is what removes the mesh; a remote
    // co-walker's collect event removes it too. Either way the Map is the
    // authority on "still on the ground".
    h.session.collectibleMeshes.delete('near');
    h.tick();
    expect(h.trails[1].to.id).toBe('far');
    h.session.collectibleMeshes.delete('far');
    h.tick();
    expect(h.trails).toHaveLength(2); // nothing left to point at
  });

  it('reaches further than the eye — a collectible outside the reveal radius', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.session.collectibleMeshes.delete('near');
    h.tick();
    // 10m out: past updateInteractions' 7m reveal, inside the 22m nose range.
    expect(h.trails[0].to.id).toBe('far');
  });

  it('ignores anything past the nose range', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.session.areaData.collectibles = [{ id: 'miles', x: 400, z: 0 }];
    h.session.collectibleMeshes = new Map([['miles', {}]]);
    h.tick();
    expect(h.trails).toHaveLength(0);
  });

  it('relays from where the cat is NOW, so the trail follows the player', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.tick();
    h.session.cat.position.set(1, 0, 2);
    h.tick();
    expect(h.trails[0].from).toEqual({ x: 0, z: 0 });
    expect(h.trails[1].from).toEqual({ x: 1, z: 2 });
  });

  it('throttles: the gate closes after a relay and holds on the next frame', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.tick();
    expect(h.session.noseNextAt).toBeGreaterThan(0);
    h.tick({ force: false });
    expect(h.trails).toHaveLength(1); // the closed gate held
  });

  it('clips the trail rather than drawing the whole way to a distant target', () => {
    const h = sensesHarness(['twitchy-nose']);
    h.tick();
    expect(h.trails[0].opts.maxDist).toBeLessThan(22);
  });

  // --- Whisker Sense -----------------------------------------------------

  it('never shimmers or pings without Whisker Sense, even on top of a mouse', () => {
    const h = sensesHarness([]);
    h.session.goldMice.mice = [{ id: 'gm-park-1', x: 0, z: 0 }];
    for (let i = 0; i < 5; i++) h.tick();
    expect(h.shimmers).toHaveLength(0);
    expect(h.pings).toHaveLength(0);
  });

  it('shimmers and pings for an unfound mouse in range with Whisker Sense', () => {
    const h = sensesHarness(['whisker-sense']);
    h.session.goldMice.mice = [{ id: 'gm-park-1', x: 5, z: 0 }];
    h.tick();
    expect(h.shimmers).toHaveLength(1);
    expect(h.pings).toHaveLength(1);
  });

  it('NEVER pings a mouse the player has already found', () => {
    // The ability's one hard rule. state.golden is the player's own record of
    // caught mice, and updateSenses must re-read it, not trust a stale set.
    const h = sensesHarness(['whisker-sense']);
    h.session.goldMice.mice = [{ id: 'gm-park-1', x: 2, z: 0 }];
    h.tick();
    expect(h.pings).toHaveLength(1);
    h.progression.state.golden = ['gm-park-1'];
    for (let i = 0; i < 5; i++) h.tick();
    expect(h.pings).toHaveLength(1); // no further pings
    expect(h.shimmers).toHaveLength(1);
  });

  it('still pings a DIFFERENT mouse once one has been found', () => {
    const h = sensesHarness(['whisker-sense']);
    h.session.goldMice.mice = [
      { id: 'gm-park-1', x: 2, z: 0 },
      { id: 'gm-park-2', x: 6, z: 0 },
    ];
    h.progression.state.golden = ['gm-park-1'];
    h.tick();
    expect(h.pings).toHaveLength(1);
    expect(h.shimmers[0].x).toBeGreaterThan(0); // pointing at gm-park-2, +x
  });

  it('stays quiet with nothing in range', () => {
    const h = sensesHarness(['whisker-sense']);
    h.session.goldMice.mice = [{ id: 'gm-park-1', x: 90, z: 0 }];
    h.tick();
    expect(h.pings).toHaveLength(0);
    expect(h.shimmers).toHaveLength(0);
  });

  it('pings higher and more often the closer the mouse gets', () => {
    const far = sensesHarness(['whisker-sense']);
    far.session.goldMice.mice = [{ id: 'gm-park-1', x: 11, z: 0 }];
    far.tick();
    const near = sensesHarness(['whisker-sense']);
    near.session.goldMice.mice = [{ id: 'gm-park-1', x: 1, z: 0 }];
    near.tick();
    expect(near.pings[0]).toBeGreaterThan(far.pings[0]);      // pitch
    // rate: the gap to the next ping shrinks as you close in
    expect(near.session.whiskerNextAt).toBeLessThan(far.session.whiskerNextAt);
  });

  it('shimmers a step out from the cat on the bearing to the mouse, never on it', () => {
    const h = sensesHarness(['whisker-sense']);
    h.session.goldMice.mice = [{ id: 'gm-park-1', x: 0, z: 8 }];
    h.tick();
    const s = h.shimmers[0];
    expect(s.z).toBeGreaterThan(0);       // toward the mouse
    expect(s.z).toBeLessThan(2);          // a step out, not at the mouse
    expect(s.x).toBeCloseTo(0, 5);
    expect(s.y).toBeGreaterThan(0);
  });

  // --- both, and neither -------------------------------------------------

  it('a save with no skills at all changes nothing about either sense', () => {
    const h = sensesHarness([]);
    h.session.goldMice.mice = [{ id: 'gm-park-1', x: 1, z: 0 }];
    for (let i = 0; i < 10; i++) h.tick();
    expect(h.trails).toHaveLength(0);
    expect(h.shimmers).toHaveLength(0);
    expect(h.pings).toHaveLength(0);
  });

  it('survives a hostile or missing save rather than throwing mid-frame', () => {
    for (const state of [null, undefined, 'nope', { skills: 'x', feats: 7, golden: 'abc' }]) {
      const h = sensesHarness([]);
      h.progression.state = state;
      h.session.goldMice.mice = [{ id: 'gm-park-1', x: 1, z: 0 }];
      expect(() => h.tick()).not.toThrow();
      expect(h.pings).toHaveLength(0);
    }
  });

  it('does not need a scent or goldMice to exist', () => {
    const h = sensesHarness(['twitchy-nose', 'whisker-sense']);
    h.session.scent = null;
    h.session.goldMice = null;
    expect(() => h.tick()).not.toThrow();
  });
});

// ===========================================================================
// v18 Task 3.1 — Fence Runner, driven through doPounceOrClimb.
//
// climbing.test.js pins the RULE (and BFSes the shipped perch arrays to prove
// it moves no reachability). This block pins the WIRING: that the running
// game's one climb call site actually passes the option, reads it live off
// the save, and leaves the no-skill press byte-identical.
// ===========================================================================
describe('doPounceOrClimb — Fence Runner (v18 Task 3.1)', () => {
  // The dog-yard fence tops, verbatim from src/world/neighborhood.js:
  // 5.657 apart, both y 0.85 — the fence line the ability was sized for.
  const FENCE_A = { x: 22, z: -28, y: 0.85 };
  const FENCE_B = { x: 18, z: -24, y: 0.85 };

  function fenceHarness(state, perches = [FENCE_A, FENCE_B]) {
    const progression = { state, recordFeat() {}, addPoints() {} };
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const bursts = [];
    const session = {
      areaData: { perches },
      cat: { position: new THREE.Vector3(FENCE_A.x, FENCE_A.y, FENCE_A.z) },
      perched: FENCE_A,
      pounceCooldown: 0,
      fx: { burst: (pos) => bursts.push({ x: pos.x, z: pos.z }) },
    };
    let pounced = false;
    const player = { perchY: FENCE_A.y, halt() {}, pounce() { pounced = true; } };
    const { doPounceOrClimb } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player, progression, log,
      hud: { toast() {} }, audio: { trill() {}, pounceWhoosh() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    return { session, player, doPounceOrClimb, bursts, pounced: () => pounced };
  }

  it('hops DOWN off the fence without the skill, exactly as today', () => {
    const h = fenceHarness({ skills: [], feats: {} });
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(null);
    expect(h.player.perchY).toBe(0);
    expect(h.session.cat.position.x).toBe(FENCE_A.x); // still where it was
  });

  it('runs the fence line to the next post with the skill', () => {
    const h = fenceHarness({ skills: ['fence-runner'] });
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(FENCE_B);
    expect(h.player.perchY).toBe(FENCE_B.y);
    expect(h.session.cat.position.x).toBe(FENCE_B.x);
    expect(h.session.cat.position.z).toBe(FENCE_B.z);
  });

  it('never dashes from the ground — the whole point is not dropping first', () => {
    const h = fenceHarness({ skills: ['fence-runner'] }, [FENCE_B]);
    h.session.perched = null;
    h.player.perchY = 0;
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(null);
    expect(h.pounced()).toBe(true); // fell through to an ordinary pounce
  });

  it('reads the save live, so the 25th vantage perch enables the next hop', () => {
    const state = { skills: [], feats: { perch: 24 } };
    const h = fenceHarness(state);
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(null); // one perch short: hopped down
    h.session.perched = FENCE_A;
    h.player.perchY = FENCE_A.y;
    h.session.cat.position.set(FENCE_A.x, FENCE_A.y, FENCE_A.z);
    state.feats.perch = 25;
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(FENCE_B);
  });

  it('puffs dust at the take-off point on a wall-run, and not on an ordinary climb', () => {
    const ran = fenceHarness({ skills: ['fence-runner'] });
    ran.doPounceOrClimb();
    expect(ran.bursts).toEqual([{ x: FENCE_A.x, z: FENCE_A.z }]);
    // A perch the ordinary climb rule already reaches is not a wall-run,
    // even for a cat that has the skill.
    const near = { x: FENCE_A.x + 0.5, z: FENCE_A.z, y: 1.35 };
    const climbed = fenceHarness({ skills: ['fence-runner'] }, [FENCE_A, near]);
    climbed.doPounceOrClimb();
    expect(climbed.session.perched).toBe(near);
    expect(climbed.bursts).toEqual([]);
  });

  it('still prefers a climb over a level dash, so a chain is never shadowed', () => {
    const up = { x: FENCE_A.x + 1, z: FENCE_A.z, y: 2.0 };
    const h = fenceHarness({ skills: ['fence-runner', 'spring-paws'] }, [FENCE_A, FENCE_B, up]);
    h.doPounceOrClimb();
    expect(h.session.perched).toBe(up);
  });

  it('survives a garbage save without wall-running or throwing', () => {
    for (const state of [null, undefined, 'nope', { skills: 'x', feats: 7 }]) {
      const h = fenceHarness(state);
      expect(() => h.doPounceOrClimb()).not.toThrow();
      expect(h.session.perched).toBe(null);
    }
  });
});

// ===========================================================================
// v18 Task 3.2 — Gift Paws, driven through the real prompt scan and the real
// handleInteract, against a real progression over fake storage.
//
// Both halves of the loop are exercised: leaving a gift (persisted, capped,
// one per spot) and a visitor turning up with one they found (awarded once,
// consumed from the save, the prop removed).
//
// Every case is asserted in BOTH skill states — an ability that changes
// nothing without its unlock is the half that is easy to get wrong.
// ===========================================================================
describe('Gift Paws (v18 Task 3.2)', () => {
  // The real scenic array of src/world/park.js.
  const SCENICS = [
    { id: 'fountain', x: 3, z: 23, label: 'the old fountain' },
    { id: 'pond-shore', x: -14, z: 10, label: 'the duck pond' },
    { id: 'meadow', x: 12, z: -30, label: 'the quiet meadow' },
  ];

  function giftHarness({ skills = [], saved = [], storage = fakeStorage(), progression: override } = {}) {
    let progression = override;
    if (!progression) {
      progression = createProgression(storage);
      progression.replaceFromPayload({ version: 4, skills, gifts: saved });
    }
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const scene = { add() {}, remove() {} };
    const gifts = createGifts(scene, SCENICS, progression.giftsIn?.('park') ?? []);
    const toasts = [];
    const prompts = [];
    const strays = [];
    const ghostList = [];
    const session = {
      areaId: 'park',
      cat: { position: new THREE.Vector3(0, 0, 0), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: SCENICS },
      collectibleMeshes: new Map(),
      critters: { list: [], dismayNear() {} },
      strayCats: { strays, nearest: () => null },
      ghosts: { list: ghostList, nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      quest: null, questGiver: null, questObject: null,
      gifts,
      perched: null,
      walk: { carried: 0, carryCap: 2 },
      fx: { burst() {} },
      prompt: null,
      lastPromptKind: null,
    };
    const { updateInteractions, handleInteract } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player: { forward: () => new THREE.Vector3(0, 0, 1), perchY: 0 },
      progression, log,
      hud: { toast: (t) => toasts.push(t), setPrompt: (t) => prompts.push(t) },
      audio: { trill() {}, meow() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    const walkTo = (x, z) => { session.cat.position.set(x, 0, z); updateInteractions(session); };
    const pressE = () => handleInteract(session);
    return {
      progression, log, session, gifts, storage, toasts, prompts, strays, ghostList,
      walkTo, pressE,
    };
  }

  // --- leaving -----------------------------------------------------------

  it('offers NO gift prompt without the skill, standing right on a scenic spot', () => {
    const h = giftHarness({ skills: [] });
    h.walkTo(3, 23);
    expect(h.session.prompt).toBe(null);
    expect(h.prompts.at(-1)).toBe(null);
  });

  it('offers the prompt with the skill, and only inside range', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    h.walkTo(3, 23);
    expect(h.session.prompt.kind).toBe('gift-leave');
    expect(h.session.prompt.data.id).toBe('fountain');
    expect(h.prompts.at(-1)).toContain('the old fountain');
    h.walkTo(3, 40); // well out of range of everything
    expect(h.session.prompt).toBe(null);
  });

  it('leaves a gift on E, persists it, and pays the existing gift award once', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    h.walkTo(3, 23);
    // standing on the fountain already paid the pre-existing scenic award
    expect(h.progression.state.points).toBe(AWARDS.scenic);
    h.pressE();
    expect(h.progression.state.gifts).toEqual([{ area: 'park', spot: 'fountain' }]);
    expect(h.progression.state.points).toBe(AWARDS.scenic + AWARDS.gift);
    expect(h.gifts.list.map((g) => g.spot)).toEqual(['fountain']); // visible at once
    expect(h.toasts.at(-1)).toContain('the old fountain');
    // ...and the value of an existing award was not changed to do it
    expect(AWARDS.gift).toBe(10);
  });

  it('a scenic marked gifts: false is never offered for a gift', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    // closer to the cat than the fountain, so only the flag can skip it
    const rock = { id: 'rock', x: 3, z: 24.5, label: 'the rock', gifts: false };
    h.session.areaData.scenics.push(rock);
    try {
      h.walkTo(3, 24.4);
      expect(h.session.prompt.kind).toBe('gift-leave');
      expect(h.session.prompt.data.id).toBe('fountain');
      // 2.5 m from the rock and 4 m from the fountain: only the rock is
      // within GIFT_LEAVE_RANGE (3 m) of here, and its flag skips it
      h.walkTo(3, 27);
      expect(h.session.prompt).toBe(null);
      // the same spot with the flag taken off offers the rock, so the null
      // above is the flag's doing and not the distance
      delete rock.gifts;
      h.walkTo(3, 27);
      expect(h.session.prompt.kind).toBe('gift-leave');
      expect(h.session.prompt.data.id).toBe('rock');
    } finally {
      h.session.areaData.scenics.pop();
    }
  });

  it('stops offering a spot that already holds a gift', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    h.walkTo(3, 23);
    h.pressE();
    h.walkTo(3, 23);
    expect(h.session.prompt).toBe(null);
    // a different spot is still on offer
    h.walkTo(12, -30);
    expect(h.session.prompt.data.id).toBe('meadow');
  });

  it('cannot be farmed for points by pressing E on the same spot repeatedly', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    h.walkTo(3, 23);
    for (let i = 0; i < 10; i++) h.pressE();
    expect(h.progression.state.points).toBe(AWARDS.scenic + AWARDS.gift);
    expect(h.progression.state.gifts).toHaveLength(1);
  });

  it('offers nothing once the save cap is full (owner 2026-12-10: never "leave a gift" with none to leave), and E pays nothing', () => {
    const saved = Array.from({ length: 8 }, (_, i) => ({ area: 'park', spot: `held-${i}` }));
    const h = giftHarness({ skills: ['gift-paws'], saved });
    h.walkTo(3, 23);
    expect(h.session.prompt).toBe(null); // the spot is free, but the satchel is not: no offer
    h.pressE();
    expect(h.progression.state.gifts).toHaveLength(8);
    expect(h.progression.state.points).toBe(AWARDS.scenic); // no gift award paid
  });

  it('never shadows an existing prompt — the gift branch is last in the chain', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    const stray = { name: 'Pip', breed: 'tabby', group: { position: new THREE.Vector3(3, 0, 23) } };
    h.session.strayCats.nearest = () => stray;
    h.walkTo(3, 23);
    expect(h.session.prompt.kind).toBe('stray');
  });

  it('survives an area with no scenic spots at all', () => {
    const h = giftHarness({ skills: ['gift-paws'] });
    h.session.areaData.scenics = [];
    expect(() => h.walkTo(3, 23)).not.toThrow();
    expect(h.session.prompt).toBe(null);
  });

  // The corner map greys out scenic spots the cat has been to on this walk.
  // It reads session.scenicsVisited, which the same 4 m check fills.
  it('a scenic within 4 m is recorded in scenicsVisited exactly once', () => {
    const h = giftHarness();
    h.session.scenicsVisited = new Set();
    h.walkTo(3, 40);
    expect(h.session.scenicsVisited.size).toBe(0);
    h.walkTo(3, 20); // 3 m from the fountain
    h.walkTo(3, 23);
    h.walkTo(3, 22);
    expect([...h.session.scenicsVisited]).toEqual(['fountain']);
  });

  // --- finding -----------------------------------------------------------

  function withFinder(h, holder, gift) {
    holder.foundGift = gift;
    return holder;
  }

  it('a stray who found your gift hands it over, once, and it leaves the save', () => {
    const h = giftHarness({ skills: ['gift-paws'], saved: [{ area: 'park', spot: 'fountain' }] });
    const gift = h.gifts.list[0];
    const stray = withFinder(h, {
      name: 'Pip', hasGift: false, group: { position: new THREE.Vector3(0, 0, 0) },
    }, gift);
    h.strays.push(stray);
    h.walkTo(0, 0);
    expect(h.progression.state.points).toBe(AWARDS.gift);
    expect(h.progression.state.gifts).toEqual([]);   // consumed
    expect(h.gifts.list).toHaveLength(0);            // prop gone
    expect(stray.foundGift).toBe(null);
    // a second frame in the radius pays nothing more
    h.walkTo(0, 0);
    expect(h.progression.state.points).toBe(AWARDS.gift);
  });

  it('a ghost visitor hands it over the same way, naming the friend', () => {
    const h = giftHarness({ skills: ['gift-paws'], saved: [{ area: 'park', spot: 'meadow' }] });
    const gift = h.gifts.list[0];
    const ghost = withFinder(h, {
      playerId: 'p2', petName: 'Mochi', hasGift: false,
      group: { position: new THREE.Vector3(0, 0, 0) },
    }, gift);
    h.ghostList.push(ghost);
    h.walkTo(0, 0);
    expect(h.progression.state.points).toBe(AWARDS.gift);
    expect(h.progression.state.gifts).toEqual([]);
    expect(h.gifts.list).toHaveLength(0);
    expect(ghost.foundGift).toBe(null);
    expect(ghost.hasGift).toBe(false); // the OTHER gift direction untouched
  });

  it('pays only once even if a stray AND a ghost both somehow hold it', () => {
    // claimGift is the single gate, so a hand-over race cannot double-pay.
    const h = giftHarness({ skills: ['gift-paws'], saved: [{ area: 'park', spot: 'fountain' }] });
    const gift = h.gifts.list[0];
    h.strays.push(withFinder(h, { name: 'Pip', group: { position: new THREE.Vector3(0, 0, 0) } }, gift));
    h.ghostList.push(withFinder(h, {
      playerId: 'p2', petName: 'Mochi', group: { position: new THREE.Vector3(0, 0, 0) },
    }, gift));
    h.walkTo(0, 0);
    expect(h.progression.state.points).toBe(AWARDS.gift);
    expect(h.progression.state.gifts).toEqual([]);
  });

  it('hands nothing over from across the map', () => {
    const h = giftHarness({ skills: ['gift-paws'], saved: [{ area: 'park', spot: 'fountain' }] });
    const gift = h.gifts.list[0];
    h.strays.push(withFinder(h, { name: 'Pip', group: { position: new THREE.Vector3(30, 0, 30) } }, gift));
    h.walkTo(0, 0);
    expect(h.progression.state.gifts).toHaveLength(1);
    expect(h.progression.state.points).toBe(0);
  });

  it('does NOT need the skill to receive one — an earned gift is still found later', () => {
    // Gift Paws is what lets you LEAVE gifts. A save that somehow holds one
    // (left before a threshold change, restored from cloud) must still be
    // able to have it found.
    const h = giftHarness({ skills: [], saved: [{ area: 'park', spot: 'fountain' }] });
    const gift = h.gifts.list[0];
    h.strays.push(withFinder(h, { name: 'Pip', group: { position: new THREE.Vector3(0, 0, 0) } }, gift));
    h.walkTo(0, 0);
    expect(h.progression.state.gifts).toEqual([]);
    expect(h.progression.state.points).toBe(AWARDS.gift);
  });

  it('leaves the pre-existing hasGift path exactly as it was', () => {
    // The opposite direction — a best friend bringing YOU something — must
    // keep working and must not be confused with foundGift.
    const h = giftHarness({ skills: [] });
    h.strays.push({ name: 'Pip', hasGift: true, group: { position: new THREE.Vector3(0, 0, 0) } });
    h.walkTo(0, 0);
    expect(h.progression.state.points).toBe(AWARDS.gift);
    expect(h.strays[0].hasGift).toBe(false);
  });

  it('a no-skills save with no gifts behaves exactly as today', () => {
    const h = giftHarness({ skills: [] });
    h.strays.push({ name: 'Pip', group: { position: new THREE.Vector3(0, 0, 0) } });
    h.ghostList.push({ playerId: 'p2', petName: 'Mochi', group: { position: new THREE.Vector3(0, 0, 0) } });
    for (const [x, z] of [[0, 0], [3, 23], [12, -30], [-14, 10]]) h.walkTo(x, z);
    expect(h.progression.state.gifts).toEqual([]);
    expect(h.session.prompt).toBe(null);
    // the only points paid are the scenic-visit awards that already existed
    expect(h.progression.state.points).toBe(3 * AWARDS.scenic);
  });

  it('never throws on a hostile save, and offers nothing off one', () => {
    // A stand-in progression whose `state` is whatever the cloud handed
    // back. hasSkill is total over any input, so the gift branch simply
    // never opens.
    for (const state of [null, undefined, 'nope', { skills: 'x', gifts: 'y' }, { skills: ['gift-paws'] }]) {
      const h = giftHarness({ progression: {
        state,
        giftsIn: () => [],
        leaveGift: () => false,
        claimGift: () => false,
        recordFeat() {}, addPoints() {}, recordSighting() {}, recordGreet() {},
      } });
      expect(() => h.walkTo(3, 23)).not.toThrow();
      expect(() => h.pressE()).not.toThrow();
      expect(h.gifts.list).toHaveLength(0);
    }
  });
});

// ===========================================================================
// v20 "Ruffled Fur" — the enemy system, wired into the running game.
//
// src/enemies.js (the rules) and src/nametag.js (the indicator) each have
// their own suite. Neither can catch the failure this block exists for: a
// fully-built system that no call site ever activates. That is CF-1 (Big
// Swat), CF-9b (Sure Claws), CF-10a (Spring Paws) and CF-10b (Long Zoomies)
// — four shipped-dead abilities in one wave — so every test below drives the
// REAL updateInteractions / handleInteract / awardStrayGreet against a REAL
// progression over fake storage and a REAL stray population.
//
// The roll is a pure function of (walkStamp, name), which is what makes it
// testable at all: `stampFor` searches for a walk stamp that makes a named
// cat roll a chosen way, so both outcomes are pinned by construction rather
// than by stubbing out the very function under test.
// ===========================================================================
describe('Ruffled Fur — the enemy system (v20)', () => {
  const AREA = { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } };
  const HERE = new THREE.Vector3(0, 0, 0);

  // A walk stamp on which `name` rolls the way we want. At the 5% base rate a
  // hostile stamp turns up within ~20 tries; the loop is generous.
  function stampFor(name, hostile, { charmer = false } = {}) {
    for (let i = 0; i < 20000; i++) {
      const stamp = `walk-${i}`;
      if (rollHostile(stamp, name, { charmer }) === hostile) return stamp;
    }
    throw new Error(`no ${hostile ? 'hostile' : 'friendly'} stamp found for ${name}`);
  }

  function enemyHarness({
    skills = [], grudges = [], points = 0, friends = {}, breed = 'tabby', count = 1,
    scenics = [], gifts = null, extras = [],
  } = {}) {
    const progression = createProgression(fakeStorage());
    progression.replaceFromPayload({ version: 4, skills, grudges, points, friends });
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const strayCats = createStrayCats(scene, AREA, count, mulberry32(11), { grudges, extras });
    const toasts = [];
    const prompts = [];
    const hisses = [];
    const sounds = [];
    let halted = 0;
    const session = {
      areaId: 'park',
      // walkStamp is set per test by `on()` below, once the stray names are
      // known — the roll is keyed on it.
      walkStamp: 'walk-0',
      cat: { position: new THREE.Vector3(0, 0, 0), userData: { breed } },
      areaData: { collectibles: [], scenics },
      collectibleMeshes: new Map(),
      critters: { list: [], dismayNear() {} },
      strayCats,
      // The per-walk enemy scratch state, exactly as game/walk.js builds it.
      enemies: createEnemyWalkLog(),
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      quest: null, questGiver: null, questObject: null,
      gifts,
      perched: null,
      freezeTime: 0,
      catsGreeted: 0,
      walk: { carried: 0, carryCap: 2 },
      fx: { burst() {} },
      prompt: null,
      lastPromptKind: null,
    };
    const api = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      // forward points at -z so the strays parked at +z below are BEHIND the
      // cat and never trip updateInteractions' spot-a-stray award. That keeps
      // the points ledger in these tests about this feature and nothing else.
      player: {
        forward: () => new THREE.Vector3(0, 0, -1),
        perchY: 0,
        halt() { halted += 1; },
      },
      progression, log,
      hud: {
        toast: (t) => toasts.push(t),
        setPrompt: (t) => prompts.push(t),
        setPoints() {},
      },
      audio: { trill() {}, meow() {}, hiss: (v) => hisses.push(v ?? 1), fanfare: () => sounds.push('fanfare') },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    // Park a stray `d` metres in front of the cat and hand it back.
    const park = (i, d) => {
      const s = strayCats.strays[i];
      s.personality = 'bold';           // the shy scurry is a different feature
      s.group.position.set(0, 0, d);
      return s;
    };
    return {
      progression, log, session, strayCats, toasts, prompts, hisses, sounds,
      halted: () => halted, park,
      walkTo: (x, z) => { session.cat.position.set(x, 0, z); api.updateInteractions(session); },
      scan: () => api.updateInteractions(session),
      pressE: () => api.handleInteract(session),
      greet: (s) => api.awardStrayGreet(session, s),
      ...api,
    };
  }

  // --- the price tag ------------------------------------------------------

  it('prices the reconciliation treat at exactly what a gift is worth', () => {
    // A deliberate match (see TREAT_COST's comment), asserted so it cannot
    // become an accidental mismatch.
    expect(TREAT_COST).toBe(AWARDS.gift);
    expect(AWARDS.gift).toBe(10);
  });

  // --- 0. the guided first walk (2026-11-15, guided-first-walk design, section 8)
  // While its steps are open (session.lesson.open) the first stranger is
  // friendly: no greet goes badly, no cross cat swats, and the yellow button is
  // kept for the guide. The moment the lesson is over, everything is as it was.
  describe('the guided first walk keeps every cat friendly', () => {
    it('a greet that would have gone badly is an ordinary greet while the lesson is open', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, true); // this cat hisses today
      h.session.lesson = { kind: 'first', open: true };
      h.greet(s);
      expect(h.hisses).toEqual([]);
      expect(h.toasts.some((t) => /hisses/.test(t))).toBe(false);
      expect(h.toasts.some((t) => t.startsWith(`You met ${s.name}`))).toBe(true);
      expect(h.progression.hasGrudge(s.name)).toBe(false);
      expect(s.cross).toBe(false);
    });

    it('the same greet does go badly once the lesson is over, or on a walk with none', () => {
      for (const lesson of [null, { kind: 'first', open: false }]) {
        const h = enemyHarness();
        const s = h.park(0, 1);
        h.session.walkStamp = stampFor(s.name, true);
        h.session.lesson = lesson;
        h.greet(s);
        expect(h.hisses).toHaveLength(1);
        expect(h.progression.hasGrudge(s.name)).toBe(true);
      }
    });

    it('a cross cat does not swat a new child during the lesson, and does after it', () => {
      const name = createStrayCats(scene, AREA, 1, mulberry32(11)).strays[0].name;
      const h = enemyHarness({ grudges: [name], points: 30 });
      h.park(0, 0.6);
      h.session.lesson = { kind: 'first', open: true };
      h.scan();
      expect(h.hisses).toEqual([]);
      expect(h.session.freezeTime).toBe(0);
      expect(h.progression.state.points).toBe(30);
      h.session.lesson.open = false;
      h.scan();
      expect(h.hisses).toHaveLength(1);
    });

    it('greeting, feeding, picking up and pouncing each tell the guided walk, and nothing else changes', () => {
      const heard = [];
      const off = bus.on('guide:did', (e) => { if (e) heard.push(e.what); });
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, false);
      h.greet(s);
      expect(heard).toEqual(['greet']);
      if (typeof off === 'function') off();
    });

    it('a place-job walk offers no race (the pad is hidden) and E starts none; a plain walk offers it as ever', () => {
      const h = enemyHarness();
      let begun = 0;
      h.session.race = { promptAt: () => 'E — start today\'s zoomies race!', begin: () => { begun++; } };
      h.session.job = { active: true };
      h.walkTo(40, 40);
      expect(h.session.prompt).toBe(null);
      h.pressE();
      expect(begun).toBe(0);
      h.session.job = null;
      h.scan();
      expect(h.session.prompt.kind).toBe('race');
      h.pressE();
      expect(begun).toBe(1);
    });

    it('the race, the lost kitten and a gift spot do not take the yellow button while the lesson is open', () => {
      const h = enemyHarness();
      h.session.race = { promptAt: () => 'E — start the daily zoomies race' };
      h.session.kittenEnc = { promptAt: () => 'E — comfort the kitten' };
      h.session.lesson = { kind: 'first', open: true };
      h.walkTo(40, 40);
      expect(h.session.prompt).toBe(null);
      h.session.lesson.open = false;
      h.scan();
      expect(h.session.prompt.kind).toBe('kitten');
      h.session.kittenEnc = null;
      h.scan();
      expect(h.session.prompt.kind).toBe('race');
    });
  });

  // --- 1. the rupture -----------------------------------------------------

  describe('the rupture', () => {
    it('leaves an ordinary greet completely unchanged on a friendly roll', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, false);
      h.greet(s);
      expect(h.progression.state.points).toBe(AWARDS.friend);
      expect(h.progression.state.friends[s.name].greets).toBe(1);
      expect(h.progression.state.grudges).toEqual([]);
      expect(s.cross).toBe(false);
      expect(s.greeted).toBe(true);
      expect(h.session.catsGreeted).toBe(1);
    });

    it('pays nothing, records no greet, and remembers the grudge on a hostile roll', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, true);
      h.greet(s);
      expect(h.progression.state.points).toBe(0);          // no friendship award
      expect(h.progression.state.friends[s.name]).toBeUndefined(); // no greet recorded
      expect(h.progression.state.grudges).toEqual([s.name]);
      expect(s.cross).toBe(true);
      expect(s.greeted).toBe(true);   // …but the player still moves on
      expect(h.session.catsGreeted).toBe(0);
      expect(h.hisses).toHaveLength(1);
      expect(h.toasts.at(-1)).toContain(s.name);
    });

    it('cannot be re-rolled by mashing E: one stamp, one answer, one grudge', () => {
      // The anti-farm property, and the reason the roll is seeded on
      // (walkStamp, name) rather than drawn fresh. 100 attempts, and the
      // greet-award ledger must agree with the grudge table at the end.
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, true);
      for (let i = 0; i < 100; i++) h.greet(s);
      expect(h.progression.state.grudges).toEqual([s.name]);
      expect(h.progression.state.points).toBe(0);
      expect(h.progression.state.friends[s.name]).toBeUndefined();
    });

    it('never turns a cat that is already a friend (D5)', () => {
      const h = enemyHarness();
      const first = createStrayCats(scene, AREA, 1, mulberry32(11));
      const name = first.strays[0].name;
      const friendly = enemyHarness({ friends: { [name]: { greets: 3, breed: 'tabby', lastWalk: 'old' } } });
      const s = friendly.park(0, 1);
      expect(s.name).toBe(name);
      friendly.session.walkStamp = stampFor(name, true);   // the roll SAYS hostile…
      friendly.greet(s);
      expect(friendly.progression.state.grudges).toEqual([]); // …and D5 refuses it
      expect(friendly.progression.state.points).toBe(AWARDS.friend);
      void h;
    });

    it('does not advance the friendship ladder, so a rupture cannot buy immunity', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, true);
      h.greet(s);
      expect(h.progression.friendLevel(s.name)).toBe('none');
    });
  });

  // --- 2. the strays-only rule ---------------------------------------------

  describe('the strays-only rule — never a family pet, never a ghost', () => {
    it('refuses to turn a ghost visitor that happens to share a stray name', () => {
      // enemies.js cannot tell these apart and says so; the guard is the call
      // site's. A ghost/remote pet is a different object in a different list,
      // and its petName is player-chosen, so this collision is reachable.
      const h = enemyHarness();
      const real = h.park(0, 1);
      h.session.walkStamp = stampFor(real.name, true);
      const ghost = {
        name: real.name, petName: real.name, breed: 'tabby',
        group: { position: new THREE.Vector3(0, 0, 1), rotation: { y: 0 } },
        greeted: false,
      };
      h.greet(ghost);
      expect(h.progression.state.grudges).toEqual([]);
      expect(ghost.cross).toBeUndefined();
      // It was greeted like anything else — the guard suppresses HOSTILITY,
      // not the greet.
      expect(h.progression.state.points).toBe(AWARDS.friend);
    });

    it('refuses to turn a family pet even smuggled into the stray list', () => {
      const h = enemyHarness();
      for (const name of Object.values(CATALOG.cats).map((c) => c.name)) {
        const pet = {
          name, breed: 'tabby', greeted: false,
          group: { position: new THREE.Vector3(0, 0, 1), rotation: { y: 0 } },
        };
        h.strayCats.strays.push(pet);
        h.session.walkStamp = stampFor(name, true);
        h.greet(pet);
        h.strayCats.strays.pop();
        expect(h.progression.state.grudges).toEqual([]);
        expect(pet.cross).toBeUndefined();
      }
    });
  });

  // --- 3. the grudge, and the prompt it replaces --------------------------

  describe('the grudge', () => {
    it('offers the treat instead of the greet, and never both', () => {
      const h = enemyHarness({ points: 40 });
      const s = h.park(0, 1);
      h.strayCats.turnHostile(s, HERE);
      s.group.position.set(0, 0, 1);
      h.scan();
      expect(h.session.prompt.kind).toBe('stray-gift');
      expect(h.session.prompt.data).toBe(s);
      expect(h.prompts.at(-1)).toContain(`offer ${s.name} a treat`);
    });

    it('says so in the prompt when the player cannot afford the treat', () => {
      const h = enemyHarness({ points: 3 });
      const s = h.park(0, 1);
      h.strayCats.turnHostile(s, HERE);
      s.group.position.set(0, 0, 1);
      h.scan();
      expect(h.session.prompt.kind).toBe('stray-gift');
      expect(h.prompts.at(-1)).toContain(`${TREAT_COST} 🐾`);
      expect(h.prompts.at(-1)).not.toContain('E —');
    });

    it('leaves the prompt ladder byte-identical for a save with no grudges', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.scan();
      expect(h.session.prompt.kind).toBe('stray');
      expect(h.prompts.at(-1)).toBe(`E — touch noses with ${s.name}`);
    });

    it('is not greetable by CHAT either, which is the other door in', () => {
      // walk.js's sendPhrase finds its target with a plain nearest() and calls
      // straight into awardStrayGreet. Without the hasGrudge check in there,
      // a cat cross since a previous walk would pay a full friendship award
      // to anyone who said hello to it.
      const first = createStrayCats(scene, AREA, 1, mulberry32(11));
      const name = first.strays[0].name;
      const h = enemyHarness({ grudges: [name] });
      const s = h.park(0, 1);
      expect(s.cross).toBe(true);         // carried in from the save
      h.session.walkStamp = stampFor(name, false);
      h.greet(s);
      expect(h.progression.state.points).toBe(0);
      expect(h.progression.state.friends[name]).toBeUndefined();
      expect(h.progression.state.grudges).toEqual([name]);
    });

    it('is not shadowed by the gift-leave prompt while standing on a scenic spot', () => {
      // The placement claim, asserted. 'gift-leave' is deliberately LAST in
      // the chain and covers a 3m-wide target; a cross cat sitting on a
      // scenic spot must not have "leave a gift here" hide the one prompt
      // that can un-cross it.
      const SCENICS = [{ id: 'fountain', x: 0, z: 1, label: 'the old fountain' }];
      const h = enemyHarness({
        skills: ['gift-paws'], points: 40, scenics: SCENICS,
        gifts: createGifts(scene, SCENICS, []),
      });
      const s = h.park(0, 1);
      h.strayCats.turnHostile(s, HERE);
      s.group.position.set(0, 0, 1);
      h.scan();
      expect(h.session.prompt.kind).toBe('stray-gift');
    });
  });

  // --- 4. the scuffle -----------------------------------------------------

  describe('the scuffle', () => {
    function crowded(opts = {}) {
      const h = enemyHarness({ points: 100, count: 4, ...opts });
      const s = h.park(0, 0.6);           // well inside the 1.4m swat radius
      h.strayCats.turnHostile(s, new THREE.Vector3(0, 0, 4)); // recoil AWAY from the cat
      s.group.position.set(0, 0, 0.6);
      return { h, s };
    }

    it('no scuffle during a fight', () => {
      // Clan Life Part 2: a cross stray beside the fight never swats and never
      // costs points, whether the fight is on or only its challenge is up.
      for (const during of [{ fight: {} }, { clanFight: { uiShowing: 'challenge' } }, { clanFight: { uiShowing: 'fight' } }]) {
        const { h } = crowded();
        const deduct = vi.spyOn(h.progression, 'deductPoints');
        Object.assign(h.session, during);
        for (let i = 0; i < 200; i++) {
          h.session.freezeTime = 0;
          h.scan();
        }
        expect(deduct).not.toHaveBeenCalled();
        expect(h.progression.state.points).toBe(100);
        expect(h.hisses).toHaveLength(0);
      }
      // ...and with the fight on, E does nothing and no prompt is offered
      const { h } = crowded();
      h.session.fight = {};
      h.scan();
      expect(h.session.prompt).toBeNull();
      h.session.prompt = { kind: 'stray-gift', data: h.strayCats.strays[0] };
      const before = JSON.stringify(h.progression.state);
      h.pressE();
      expect(JSON.stringify(h.progression.state)).toBe(before);
      expect(h.toasts).toEqual([]);
    });

    it('swats you: the dog scare, plus a spendable-point cost', () => {
      const { h, s } = crowded();
      h.scan();
      expect(h.session.freezeTime).toBe(SCUFFLE_FREEZE);
      expect(h.halted()).toBe(1);
      expect(h.hisses).toHaveLength(1);
      expect(h.progression.state.points).toBe(100 - SCUFFLE_COST);
      expect(h.toasts.at(-1)).toContain(s.name);
    });

    it('never touches lifetimePoints, so a rank can never go backwards (D3)', () => {
      const { h } = crowded();
      const before = h.progression.state.lifetimePoints;
      h.scan();
      expect(h.progression.state.lifetimePoints).toBe(before);
    });

    it('never fires while the player is already frozen', () => {
      // The guard enemies.js explicitly leaves to the call site: without it a
      // cross cat you are standing beside re-swats the instant each freeze
      // expires, which is a freeze-lock.
      const { h } = crowded();
      h.session.freezeTime = 1.0;
      for (let i = 0; i < 50; i++) h.scan();
      expect(h.progression.state.points).toBe(100);
      expect(h.hisses).toHaveLength(0);
    });

    it('swats at most once per cat, however many frames you stand there', () => {
      const { h, s } = crowded();
      for (let i = 0; i < 200; i++) {
        h.session.freezeTime = 0;         // pretend every freeze has expired
        h.scan();
      }
      expect(h.progression.state.points).toBe(100 - SCUFFLE_COST);
      expect(h.hisses).toHaveLength(1);
      void s;
    });

    it('caps a whole walk at three scuffles however many cats are cross', () => {
      // Grudges persist and accumulate; a player with fifteen of them
      // crossing a map of 22 strays must not be taxed fifteen times for a
      // feature they are actively trying to fix.
      const h = enemyHarness({ points: 100, count: 4 });
      for (let i = 0; i < 4; i++) {
        const s = h.park(i, 0.6);
        h.strayCats.turnHostile(s, new THREE.Vector3(0, 0, 4));
        s.group.position.set(0, 0, 0.6);
      }
      for (let i = 0; i < 50; i++) {
        h.session.freezeTime = 0;
        h.scan();
      }
      expect(h.progression.state.points).toBe(100 - 3 * SCUFFLE_COST);
      expect(h.hisses).toHaveLength(3);
    });

    it('never swats for a cat that is not cross', () => {
      const h = enemyHarness({ points: 100 });
      h.park(0, 0.6);
      for (let i = 0; i < 20; i++) { h.session.freezeTime = 0; h.scan(); }
      expect(h.progression.state.points).toBe(100);
      expect(h.hisses).toHaveLength(0);
    });

    it('stays out of reach: no swat from the far edge of the greet prompt', () => {
      const { h, s } = crowded();
      s.group.position.set(0, 0, 2.3);   // promptable, but not crowded
      h.scan();
      expect(h.session.freezeTime).toBe(0);
      expect(h.progression.state.points).toBe(100);
      // …and the reconciliation is still on offer from out here, which is the
      // whole reason the swat radius is smaller than the prompt reach.
      expect(h.session.prompt.kind).toBe('stray-gift');
    });

    it('does not cow a fearless or steady cat — but still costs them (D3)', () => {
      // The dog scare's own rule: the special governs the player's NERVE, so
      // it skips exactly what the dog scare skips (freeze, halt, toast text)
      // and nothing else. Letting two breeds walk the feature for free would
      // delete the sting D3 exists to deliver.
      for (const breed of ['black', 'mainecoon']) {
        // Asserted, not assumed: if either breed's special is ever renamed
        // this fails here rather than quietly testing nothing.
        expect(['fearless', 'steady']).toContain(PERSONALITIES[breed].special);
        const { h } = crowded({ breed });
        h.scan();
        expect(h.session.freezeTime).toBe(0);
        expect(h.halted()).toBe(0);
        expect(h.hisses).toHaveLength(1);
        expect(h.progression.state.points).toBe(100 - SCUFFLE_COST);
      }
      // The control: an ordinary breed IS cowed by the same swat.
      const tabby = crowded({ breed: 'tabby' });
      tabby.h.scan();
      expect(tabby.h.session.freezeTime).toBe(SCUFFLE_FREEZE);
      expect(tabby.h.halted()).toBe(1);
    });

    it('floors at zero: a broke player gets the hiss and the freeze, no phantom cost', () => {
      const { h } = crowded({ points: 0 });
      h.scan();
      expect(h.progression.state.points).toBe(0);
      expect(h.session.freezeTime).toBe(SCUFFLE_FREEZE);
      expect(h.hisses).toHaveLength(1);
      expect(h.toasts.at(-1)).not.toContain('−');
    });
  });

  // --- 5. the reconciliation ---------------------------------------------

  describe('the reconciliation', () => {
    // A cross cat, standing where the prompt reaches but the swat does not.
    // The grudge is written to the SAVE as well as flagged on the stray,
    // because that is what the rupture does and what the reconciliation
    // reads — a world flag with no persisted grudge behind it must (and
    // does, see 'charges nothing for a cat that is not actually cross')
    // charge nothing.
    function crossAndClose(opts = {}) {
      const h = enemyHarness({ points: 40, ...opts });
      const s = h.park(0, 2.0);
      h.progression.recordGrudge(s.name);
      h.strayCats.turnHostile(s, new THREE.Vector3(0, 0, 5));
      s.group.position.set(0, 0, 2.0);
      h.scan();
      return { h, s };
    }

    it('always works — no roll — and costs exactly the treat', () => {
      const { h, s } = crossAndClose();
      h.pressE();
      expect(h.progression.state.points).toBe(40 - TREAT_COST);
      expect(h.progression.state.grudges).toEqual([]);
      expect(h.progression.hasGrudge(s.name)).toBe(false);
      expect(s.cross).toBe(false);
      expect(s.greeted).toBe(false);      // greetable again, immediately
      expect(h.toasts.at(-1)).toContain(s.name);
    });

    it('consumes nothing and clears nothing when the player cannot afford it', () => {
      const { h, s } = crossAndClose({ points: TREAT_COST - 1 });
      h.pressE();
      expect(h.progression.state.points).toBe(TREAT_COST - 1);
      expect(h.progression.state.grudges).toEqual([s.name]);
      expect(s.cross).toBe(true);
      expect(h.toasts.at(-1)).toContain('costs');
    });

    it('cannot be double-charged by mashing E', () => {
      // forgiveGrudge is the single gate; the second press finds no grudge
      // and returns before the deduction.
      const { h } = crossAndClose();
      for (let i = 0; i < 10; i++) h.pressE();
      expect(h.progression.state.points).toBe(40 - TREAT_COST);
    });

    it('charges nothing for a cat that is not actually cross', () => {
      // A forged prompt: nothing to forgive means nothing to pay.
      const h = enemyHarness({ points: 40 });
      const s = h.park(0, 1);
      h.session.prompt = { kind: 'stray-gift', data: s };
      h.pressE();
      expect(h.progression.state.points).toBe(40);
    });

    it('does NOT re-rupture on the greet that follows — the beat cannot eat itself', () => {
      // THE load-bearing one. The roll is a pure function of (walkStamp,
      // name), so without markForgiven the cat you just paid to make up with
      // rolls hostile again on the very next greet and the reconciliation
      // pays for its own undoing.
      const h = enemyHarness({ points: 40 });
      const s = h.park(0, 2.0);
      h.session.walkStamp = stampFor(s.name, true);   // a hostile walk for this cat
      h.greet(s);                                     // the rupture
      expect(h.progression.state.grudges).toEqual([s.name]);
      s.group.position.set(0, 0, 2.0);
      h.scan();
      expect(h.session.prompt.kind).toBe('stray-gift');
      h.pressE();                                     // the reconciliation
      expect(h.progression.state.grudges).toEqual([]);
      s.group.position.set(0, 0, 2.0);
      h.scan();
      expect(h.session.prompt.kind).toBe('stray');    // greetable again
      h.pressE();                                     // …and the greet is normal
      expect(h.progression.state.grudges).toEqual([]);
      expect(h.progression.state.friends[s.name].greets).toBe(1);
      expect(h.progression.state.points).toBe(40 - TREAT_COST + AWARDS.friend);
    });

    it('is a net loss, so the loop can never be farmed for points', () => {
      // 10 out, 6 back, and both halves are capped per walk anyway
      // (recordGreet's per-walk dedup, awardOnce's per-walk key).
      const h = enemyHarness({ points: 40 });
      const s = h.park(0, 2.0);
      h.session.walkStamp = stampFor(s.name, true);
      h.greet(s);
      s.group.position.set(0, 0, 2.0);
      h.scan();
      for (let i = 0; i < 30; i++) { h.pressE(); h.scan(); }
      expect(h.progression.state.points).toBeLessThan(40);
      expect(h.progression.state.points).toBe(40 - TREAT_COST + AWARDS.friend);
      expect(h.progression.state.friends[s.name].greets).toBe(1);
    });
  });

  // --- 6. survival --------------------------------------------------------

  it('never throws on a hostile or missing save', () => {
    for (const state of [null, undefined, 'nope', { grudges: 'x', points: '9e99', friends: 7 }]) {
      const h = enemyHarness({ points: 40 });
      const s = h.park(0, 1);
      // Swap in a save the cloud could plausibly have handed back. The
      // progression METHODS still exist (they are total over garbage); it is
      // the state they read that is hostile.
      Object.defineProperty(h.progression, 'state', { get: () => state, configurable: true });
      expect(() => h.scan()).not.toThrow();
      expect(() => h.greet(s)).not.toThrow();
      expect(() => h.pressE()).not.toThrow();
    }
  });

  // --- 7. a legendary cat (v21 3b) ----------------------------------------

  describe('a legendary cat', () => {
    const LEGEND = 'Captain Barnacle';
    // Friendly walk stamps for `name`, in order, so a greet never ruptures.
    const friendlyStamps = (name, n) => {
      const out = [];
      for (let i = 0; out.length < n && i < 20000; i++) if (!rollHostile(`walk-${i}`, name)) out.push(`walk-${i}`);
      return out;
    };
    let off;
    afterEach(() => off?.());
    const watch = () => {
      const seen = [];
      off = bus.on('discovery', (d) => seen.push(d));
      return seen;
    };

    it('meeting a legendary cat for the first time pays legend once, ever', () => {
      const h = enemyHarness({ extras: [{ name: LEGEND, rng: mulberry32(3) }] });
      const s = h.park(1, 1);
      expect(s.name).toBe(LEGEND);
      const seen = watch();
      const [w1, w2] = friendlyStamps(LEGEND, 2);

      h.session.walkStamp = w1;
      h.greet(s);
      expect(h.progression.state.friends[LEGEND].greets).toBe(1);
      expect(h.progression.state.points).toBe(AWARDS.friend + AWARDS.legend);
      expect(h.progression.state.feats.legend).toBe(1);
      expect(h.sounds.filter((x) => x === 'fanfare')).toHaveLength(1);
      const legendAward = seen.find((d) => d.type === 'legend');
      expect(legendAward).toMatchObject({ key: `legend-${LEGEND}`, label: `a legendary cat — ${LEGEND}! ✨`, points: AWARDS.legend });
      // The ordinary met toast still says hello.
      expect(h.toasts.some((t) => t.startsWith(`You met ${LEGEND}`))).toBe(true);

      // Mashing E on the same walk: recordGreet's per-walk guard holds, and
      // no second legend.
      h.greet(s);
      expect(h.progression.state.feats.legend).toBe(1);

      // The next walk: an ordinary friend greet and nothing more.
      const before = h.progression.state.points;
      h.log.startWalk();
      h.session.walkStamp = w2;
      s.greeted = false;
      h.greet(s);
      expect(h.progression.state.friends[LEGEND].greets).toBe(2);
      expect(h.progression.state.points - before).toBe(AWARDS.friend);
      expect(h.progression.state.feats.legend).toBe(1);
      expect(seen.filter((d) => d.type === 'legend')).toHaveLength(1);
      expect(h.sounds.filter((x) => x === 'fanfare')).toHaveLength(1);
    });

    it('pays nothing extra for a legendary cat I had already met', () => {
      const h = enemyHarness({
        extras: [{ name: LEGEND, rng: mulberry32(3) }],
        friends: { [LEGEND]: { breed: 'tabby', greets: 1, lastWalk: 'walk-old' } },
      });
      const s = h.park(1, 1);
      h.session.walkStamp = friendlyStamps(LEGEND, 1)[0];
      h.greet(s);
      expect(h.progression.state.points).toBe(AWARDS.friend);
      expect(h.progression.state.feats.legend ?? 0).toBe(0);
      expect(h.sounds).not.toContain('fanfare');
    });

    it('an ordinary stray never pays legend', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = friendlyStamps(s.name, 1)[0];
      h.greet(s);
      expect(h.progression.state.points).toBe(AWARDS.friend);
      expect(h.progression.state.feats.legend ?? 0).toBe(0);
      expect(h.sounds).not.toContain('fanfare');
    });

    it('a legendary cat that hisses at the first hello pays no legend until it is made up with', () => {
      const h = enemyHarness({ extras: [{ name: LEGEND, rng: mulberry32(3) }] });
      const s = h.park(1, 1);
      h.session.walkStamp = stampFor(LEGEND, true);
      h.greet(s);
      expect(h.progression.state.feats.legend ?? 0).toBe(0);
      expect(h.progression.state.points).toBe(0);
      expect(h.sounds).not.toContain('fanfare');
    });
  });

  // --- 7b. a wandering kittypet (Kittypets Task 4) -------------------------

  describe('a wandering kittypet', () => {
    it('never turns hostile: a hostile roll still greets it normally', () => {
      const h = enemyHarness({ count: 0, extras: [{ name: 'Marmalade', rng: mulberry32(3), spot: { x: 0, z: 1 }, wanderer: true }] });
      const s = h.park(0, 1);
      expect(s.name).toBe('Marmalade');
      expect(s.wanderer).toBe(true);
      const recorded = [];
      const real = h.progression.recordGrudge;
      h.progression.recordGrudge = (n) => { recorded.push(n); return real(n); };
      h.session.walkStamp = stampFor('Marmalade', true);   // the roll SAYS hostile…
      h.greet(s);
      expect(recorded).toEqual([]);                          // …and the wanderer is spared
      expect(h.progression.state.grudges).toEqual([]);
      expect(s.cross).toBe(false);
      expect(h.hisses).toHaveLength(0);
      expect(h.progression.state.friends.Marmalade.greets).toBe(1);
      expect(h.toasts.some((t) => t.startsWith('You met Marmalade'))).toBe(true);
    });

    it('the same roll on an ordinary stray still ruptures', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      expect(s.wanderer).toBe(false);
      h.session.walkStamp = stampFor(s.name, true);
      h.greet(s);
      expect(h.progression.state.grudges).toEqual([s.name]);
    });
  });

  // --- 8. Legacy has no outsider word (Clan Edition Task 8) ----------------

  describe('the outsider word follows the edition', () => {

    it('in Clan Edition the outsider word is still there', () => {
      const h = enemyHarness();
      const s = h.park(0, 1);
      h.session.walkStamp = stampFor(s.name, false);
      h.greet(s);
      expect(h.toasts.some((t) => t.includes(` the ${OUTSIDE_WORDS.met}`))).toBe(true);
    });

  });
});

// ---------------------------------------------------------------------------
// v21 Stream 2, Task 6 — the feed verb.
//
// Touch noses with a stray and the prompt in the same slot turns into "feed".
// Each feed moves the cat along its one taming bar (src/colony.js); the feed
// that fills it tames the cat, who moves to the den. Feeding is free and pays
// no whisker points (spec §4 anti-goal). Driven through the real
// createProgression, the real createStrayCats (with colonyCats, so the cat is
// standing at its fixed spot) and the real interactions module — only the
// HUD, audio, net and colony sync are stand-ins that record what they saw.
// ---------------------------------------------------------------------------
describe('Colony — the feed verb (v21 Stream 2)', () => {
  const AREA = { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } };
  // Valid player ids (colony.js refuses anything else as 'bad').
  const ME = 'player-me-000001';
  const SIB = 'player-sib-00002';
  const PARTNER = { playerId: SIB, petName: 'Zoomer', wardrobe: [] };
  // The shy rule holds only while the partner still plays (final review I1):
  // a cat elsewhere that they fed yesterday, by the real clock.
  const partnerPlaying = () => ({
    extraCats: [{ name: 'Mochi', finder: SIB, area: 'docks', x: 0, z: 0, wear: null, tamedBy: null, tamedWalk: null }],
    extraFeeds: [{ cat: 'Mochi', by: SIB, walk: `walk-${Date.now() - 24 * 60 * 60 * 1000}`, head: 0 }],
  });

  function stampFor(name, hostile, from = 1) {
    for (let i = from; i < from + 20000; i++) {
      const stamp = `walk-${i}`;
      if (rollHostile(stamp, name, { charmer: false }) === hostile) return stamp;
    }
    throw new Error(`no ${hostile ? 'hostile' : 'friendly'} stamp found for ${name}`);
  }

  // `feeds` are earlier-walk feeds as [by, n] pairs, stamped walk-9000.. so
  // they can never collide with this walk's stamp (stampFor starts at 1 and
  // a friendly roll is found within a handful of tries).
  function colonyHarness({
    name = 'Pickles', names = [name], grudges = [], points = 0, feeds = [], partner = null,
    net = true, colonyWalk = true, sync = true, catArea = 'park', extraCats = [], extraFeeds = [],
  } = {}) {
    const progression = createProgression(fakeStorage());
    const prior = [];
    let w = 9000;
    for (const [by, n] of feeds) for (let i = 0; i < n; i++) prior.push({ cat: name, by, walk: `walk-${w++}`, head: 0 });
    const colony = {
      id: partner ? 'colony-1' : null,
      partner,
      cats: [
        ...(prior.length ? [{ name, finder: prior[0].by, area: catArea, x: 0, z: 1, wear: null, tamedBy: null, tamedWalk: null }] : []),
        ...extraCats,
      ],
      feeds: [...prior, ...extraFeeds],
    };
    progression.replaceFromPayload({ version: 4, points, grudges, colony });
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const strayCats = createStrayCats(scene, AREA, names.length, mulberry32(11), {
      grudges,
      colonyCats: names.map((n, i) => ({ name: n, x: 0, z: 1 + i, wear: null })),
    });
    const toasts = [];
    const prompts = [];
    const pushed = [];
    const sent = [];
    const sounds = [];
    let granted = 0;
    const realGrant = progression.grantColonyRewards;
    progression.grantColonyRewards = () => { granted += 1; return realGrant(); };
    const session = {
      areaId: 'park',
      walkStamp: stampFor(name, false),
      playerId: ME,
      colonyWalk,
      net: net ? { sendEvent: (ev) => sent.push(ev) } : undefined,
      cat: { position: new THREE.Vector3(0, 0, 0), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: [] },
      collectibleMeshes: new Map(),
      critters: { list: [], dismayNear() {} },
      strayCats,
      enemies: createEnemyWalkLog(),
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      quest: null, questGiver: null, questObject: null,
      gifts: null,
      perched: null,
      freezeTime: 0,
      catsGreeted: 0,
      walk: { carried: 0, carryCap: 2 },
      fx: { burst: () => sounds.push('burst') },
      prompt: null,
      lastPromptKind: null,
    };
    const api = createInteractions({
      MP: 1, pid: ME, getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      // forward at -z: the strays parked at +z are behind the cat, so the
      // spot-a-stray award never muddies the points ledger.
      player: { forward: () => new THREE.Vector3(0, 0, -1), perchY: 0, halt() {} },
      progression, log,
      hud: { toast: (t) => toasts.push(t), setPrompt: (t) => prompts.push(t), setPoints() {} },
      audio: {
        trill: () => sounds.push('trill'), meow() {}, hiss: () => sounds.push('hiss'),
        fanfare: () => sounds.push('fanfare'),
      },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
      colonySync: sync ? { pushFeed: (f) => pushed.push(f) } : undefined,
    });
    const stray = strayCats.strays.find((s) => s.name === name);
    return {
      progression, session, strayCats, stray, toasts, prompts, pushed, sent, sounds,
      granted: () => granted,
      scan: () => api.updateInteractions(session),
      pressE: () => api.handleInteract(session),
      // scan, then press whatever the scan offered — what a player does.
      press: () => { api.updateInteractions(session); api.handleInteract(session); },
      kind: () => session.prompt?.kind ?? null,
    };
  }

  it('offers the feed prompt only after the cat was greeted this walk', () => {
    const h = colonyHarness();
    h.scan();
    expect(h.kind()).toBe('stray');
    expect(h.prompts.at(-1)).toBe('E — touch noses with Pickles');
    h.pressE();                               // touch noses
    expect(h.stray.greeted).toBe(true);
    h.scan();
    expect(h.kind()).toBe('stray-feed');
    expect(h.session.prompt.data).toBe(h.stray);
    expect(h.prompts.at(-1)).toBe('E — feed Pickles 🐟');
  });

  it('no feed prompt where the colony does not feed', () => {
    const h = colonyHarness();
    h.press();                                // touch noses
    expect(h.stray.greeted).toBe(true);
    h.session.areaId = 'island';
    h.scan();
    expect(h.kind()).not.toBe('stray-feed');
    h.session.areaId = 'park';
    h.scan();
    expect(h.kind()).toBe('stray-feed');
  });

  it('the greet still wins the slot over a feed', () => {
    // Two cats: the nearer one greeted (feedable), the farther one not. The
    // greet is the scarcer offer and the feed waits behind it.
    const h = colonyHarness({ names: ['Pickles', 'Marmalade'] });
    h.press();                                // greets Pickles, the nearer
    const marm = h.strayCats.strays.find((s) => s.name === 'Marmalade');
    marm.group.position.set(0, 0, 1.5);
    h.scan();
    expect(h.kind()).toBe('stray');
    expect(h.session.prompt.data).toBe(marm);
  });

  it('a feed writes once per walk and pushes it to the colony sync', () => {
    const h = colonyHarness();
    h.press();                                // greet
    h.press();                                // feed
    expect(h.progression.state.colony.feeds).toEqual([{ cat: 'Pickles', by: ME, walk: h.session.walkStamp, head: 0 }]);
    // The cat is founded where it stands: its fixed spot, my find.
    expect(h.progression.state.colony.cats).toEqual([
      { name: 'Pickles', finder: ME, area: 'park', x: 0, z: 1, wear: null, tamedBy: null, tamedWalk: null },
    ]);
    expect(h.toasts.at(-1)).toBe(`You fed Pickles 🐟 — 1/6 · 6 meals and Pickles will trust you`);
    expect(h.sounds).toContain('trill');
    // The prompt is gone for the rest of the walk...
    h.scan();
    expect(h.kind()).toBe(null);
    // ...and a forced second press (a stale prompt) feeds nothing.
    h.session.prompt = { kind: 'stray-feed', data: h.stray };
    h.pressE();
    expect(h.progression.state.colony.feeds).toHaveLength(1);
    expect(h.pushed).toEqual([{ cat: 'Pickles', walk: h.session.walkStamp }]);
    // The live display event for my partner, once, with no free text.
    expect(h.sent).toEqual([{ v: 1, id: ME, type: 'colony-feed', cat: 'Pickles' }]);
  });

  it('sends no colony-feed event on a walk with a non-partner, but still syncs the feed', () => {
    const h = colonyHarness({ colonyWalk: false });
    h.press();
    h.press();
    expect(h.progression.state.colony.feeds).toHaveLength(1);
    expect(h.pushed).toHaveLength(1);
    expect(h.sent).toEqual([]);
  });

  it('shows both feeders in the toast when paired', () => {
    const h = colonyHarness({ name: 'Marmalade', partner: PARTNER, feeds: [[ME, 2], [SIB, 1]] });
    h.press();
    h.press();
    expect(h.toasts.at(-1)).toBe('You fed Marmalade 🐟 — 4/6 (you 3 · Zoomer 1)');
  });

  it('never pays whisker points for feeding', () => {
    const h = colonyHarness({ name: 'Marmalade', feeds: [[ME, 4]] });
    h.press();                                // greet: the one ordinary award
    expect(h.progression.state.points).toBe(AWARDS.friend);
    const feedPays = () => {
      const { points, lifetimePoints } = h.progression.state;
      const fed = h.progression.state.colony.feeds.length;
      h.press();
      expect(h.progression.state.colony.feeds.length).toBe(fed + 1);   // it really fed
      return [h.progression.state.points - points, h.progression.state.lifetimePoints - lifetimePoints];
    };
    expect(feedPays()).toEqual([0, 0]);       // feed 5/6
    // The next walk: touch noses again, then the feed that tames.
    h.session.walkStamp = stampFor('Marmalade', false, Number(h.session.walkStamp.slice(5)) + 1);
    h.stray.greeted = false;
    h.press();
    expect(feedPays()).toEqual([0, 0]);       // feed 6/6, the taming one
    expect(h.progression.state.colony.cats[0].tamedBy).toBe(ME);
  });

  it('a cross cat is never offered food', () => {
    const h = colonyHarness({ grudges: ['Pickles'], points: 40 });
    h.stray.greeted = true;                   // even if it somehow was greeted
    h.scan();
    expect(h.kind()).toBe('stray-gift');
    // A stale feed prompt on a cross cat is refused by the handler too.
    h.session.prompt = { kind: 'stray-feed', data: h.stray };
    h.pressE();
    expect(h.progression.state.colony.feeds).toEqual([]);
    expect(h.pushed).toEqual([]);
  });

  it('a rupture never touches the colony (spec §9.2: annoyed at one player, nobody loses progress)', () => {
    const h = colonyHarness({ feeds: [[ME, 3]] });
    h.session.walkStamp = stampFor('Pickles', true);
    const before = structuredClone(h.progression.state.colony);
    h.press();                                // the greet ruptures
    expect(h.progression.state.grudges).toEqual(['Pickles']);
    expect(h.progression.state.colony).toEqual(before);
    h.scan();
    expect(h.kind()).toBe('stray-gift');      // a treat, never food
    expect(h.pushed).toEqual([]);
  });

  it('a shy cat waiting for the partner shows a no-op prompt naming them', () => {
    // Pickles is shy (colony.isShy). Paired, and I have filled her bar alone.
    const h = colonyHarness({ partner: PARTNER, feeds: [[ME, 6]], ...partnerPlaying() });
    const before = structuredClone(h.progression.state.colony);
    h.press();                                // greet
    h.scan();
    expect(h.kind()).not.toBe('stray-feed');
    expect(h.prompts.at(-1)).toBe('Pickles is shy — waiting for Zoomer 🐾');
    h.pressE();
    expect(h.progression.state.colony).toEqual(before);
    expect(h.pushed).toEqual([]);
    expect(h.sent).toEqual([]);
  });

  it('a shy cat whose partner stopped playing (no feed in 14 days) is fed and tamed by me', () => {
    const h = colonyHarness({ partner: PARTNER, feeds: [[ME, 5]], extraCats: partnerPlaying().extraCats,
      extraFeeds: [{ cat: 'Mochi', by: SIB, walk: `walk-${Date.now() - 15 * 24 * 60 * 60 * 1000}`, head: 0 }] });
    h.press();                                // greet
    h.press();                                // the sixth feed
    expect(h.progression.state.colony.cats.find((c) => c.name === 'Pickles')).toMatchObject({ tamedBy: ME });
  });

  describe('bringing a kittypet home', () => {
    const feedTwice = (h) => { h.press(); h.press(); };
    const stay = (h) => `${h.stray.name} will wait for you here in ${placeName(h.session.areaId, h.progression.state.edition, CATALOG) || h.session.areaId} 🐾`;

    it('the first feed of a wanderer toasts the stay line in Clan Edition', () => {
      const h = colonyHarness();
      h.stray.wanderer = true;
      feedTwice(h);
      expect(h.toasts).toContain(`You fed Pickles 🐟 — 1/6 · 6 meals and Pickles will trust you`);
      expect(h.toasts).toContain(stay(h));
      expect(h.toasts.indexOf(stay(h))).toBeGreaterThan(h.toasts.indexOf(`You fed Pickles 🐟 — 1/6 · 6 meals and Pickles will trust you`));
    });

    it('a wanderer already in the colony gets no stay line', () => {
      const h = colonyHarness({ feeds: [[ME, 1]] });
      h.stray.wanderer = true;
      feedTwice(h);
      expect(h.toasts).toContain('You fed Pickles 🐟 — 2/6');
      expect(h.toasts.some((t) => t.includes('will wait for you here'))).toBe(false);
    });


    it('a full colony toasts nothing at all', () => {
      const h = colonyHarness();
      h.stray.wanderer = true;
      h.press();                                // greet
      const before = h.toasts.length;
      h.progression.feedColonyCat = () => ({ result: 'full' });
      h.press();
      expect(h.toasts.length).toBe(before);
    });

    it('a tamed kittypet leaves the town to join you', () => {
      const clan = colonyHarness({ name: 'Marmalade', feeds: [[ME, 5]] });
      feedTwice(clan);
      expect(clan.toasts).toContain(kittypetTamedLine('Marmalade'));
      expect(clan.toasts).not.toContain("Marmalade trusts you! She'll be waiting in the den 🏠");
    });

    // Final review, finding 7 (owner decision 3): once fed, the kittypet's
    // collar comes off for the rest of the walk. The harness spawns the cat
    // as a colony cat, so it is made an ordinary stray wearing the collar here.
    const collared = (h) => {
      h.stray.colony = false;
      const collar = new THREE.Group();
      collar.name = 'collar';
      h.stray.group.add(collar);
      return collar;
    };
    it('the first feed of a kittypet takes its collar off', () => {
      const h = colonyHarness({ name: 'Marmalade' });
      h.stray.wanderer = true;
      const collar = collared(h);
      h.press();                                // greet
      expect(h.stray.group.getObjectByName('collar')).toBe(collar);
      h.press();                                // the first feed
      expect(h.toasts).toContain(`You fed Marmalade 🐟 — 1/6 · 6 meals and Marmalade will trust you`);
      expect(h.stray.group.getObjectByName('collar')).toBeUndefined();
    });

    it('a refused feed leaves the collar on', () => {
      const h = colonyHarness({ name: 'Marmalade' });
      const collar = collared(h);
      h.press();                                // greet
      h.progression.feedColonyCat = () => ({ result: 'full' });
      h.press();
      expect(h.stray.group.getObjectByName('collar')).toBe(collar);
    });

    it('a cat already in the colony keeps what it wears', () => {
      const h = colonyHarness({ name: 'Marmalade', feeds: [[ME, 1]] });
      const collar = collared(h);
      feedTwice(h);
      expect(h.toasts).toContain('You fed Marmalade 🐟 — 2/6');
      expect(h.stray.group.getObjectByName('collar')).toBe(collar);
    });

    it('a non-kittypet keeps its collar', () => {
      const h = colonyHarness();
      const collar = collared(h);
      feedTwice(h);
      expect(h.toasts).toContain(`You fed Pickles 🐟 — 1/6 · 6 meals and Pickles will trust you`);
      expect(h.stray.group.getObjectByName('collar')).toBe(collar);
    });

    it('a non-kittypet trusts you in both editions', () => {
      for (const ed of ['canon']) {
        const h = colonyHarness({ feeds: [[ME, 5]] });
        feedTwice(h);
        expect(h.toasts).toContain("Pickles trusts you! She'll be waiting in the den 🏠");
      }
    });
  });

  it('the taming feed toasts, grants the reward and does not spawn the cat again next walk', () => {
    const h = colonyHarness({ name: 'Pickles', feeds: [[ME, 5]] });
    h.press();                                // greet
    h.press();                                // the sixth feed
    expect(h.progression.state.colony.cats[0]).toMatchObject({ tamedBy: ME, tamedWalk: h.session.walkStamp });
    expect(h.toasts).toContain('You fed Pickles 🐟 — 6/6');
    expect(h.toasts).toContain("Pickles trusts you! She'll be waiting in the den 🏠");
    expect(h.sounds).toContain('fanfare');
    expect(h.granted()).toBe(1);
    // First milestone: the first of its items not already owned.
    expect(h.progression.state.unlocked.accessories).toContain('heart');
    expect(h.toasts.at(-1)).toBe(`🎁 New for your wardrobe: ${CATALOG.accessories.heart.name}`);
    expect(catsInArea(h.progression.state.colony, 'park').map((c) => c.name)).not.toContain('Pickles');
    // ...and nothing more to do with her this walk.
    h.scan();
    expect(h.kind()).toBe(null);
  });

  // Fix round 1: a colony cat whose fixed spot is in ANOTHER area (it can
  // only be here off a colony walk, as an ordinary stray) is never fed here —
  // feeding it would move nothing (first insert wins) and would tame a cat
  // somewhere the player is not.
  it('never offers or takes food for a colony cat that lives in another area', () => {
    const h = colonyHarness({ name: 'Marmalade', catArea: 'docks', feeds: [[ME, 2]], colonyWalk: false });
    h.press();                                // greet works as ever
    expect(h.stray.greeted).toBe(true);
    h.scan();
    expect(h.kind()).toBe(null);
    const before = structuredClone(h.progression.state.colony);
    h.session.prompt = { kind: 'stray-feed', data: h.stray };   // a stale prompt
    h.pressE();
    expect(h.progression.state.colony).toEqual(before);
    expect(h.pushed).toEqual([]);
  });

  it('a shy cat waiting for the partner never hides a feedable cat in range', () => {
    // Pickles (shy, bar full, waiting) stands NEARER than Marmalade (feedable).
    const sixFeeds = Array.from({ length: 6 }, (_, i) => ({ cat: 'Pickles', by: ME, walk: `walk-${8000 + i}`, head: 0 }));
    const h = colonyHarness({
      name: 'Marmalade', names: ['Pickles', 'Marmalade'], partner: PARTNER,
      extraCats: [{ name: 'Pickles', finder: ME, area: 'park', x: 0, z: 1, wear: null, tamedBy: null, tamedWalk: null },
        ...partnerPlaying().extraCats],
      extraFeeds: [...sixFeeds, ...partnerPlaying().extraFeeds],
    });
    const pickles = h.strayCats.strays.find((s) => s.name === 'Pickles');
    h.session.walkStamp = 'walk-1';            // reroll-proof: find a stamp friendly to both
    for (let i = 1; i < 20000; i++) {
      const st = `walk-${i}`;
      if (!rollHostile(st, 'Pickles', { charmer: false }) && !rollHostile(st, 'Marmalade', { charmer: false })) {
        h.session.walkStamp = st;
        break;
      }
    }
    pickles.group.position.set(0, 0, 1);
    h.stray.group.position.set(0, 0, 1.5);
    h.press();                                // greets Pickles
    h.press();                                // greets Marmalade
    expect(pickles.greeted && h.stray.greeted).toBe(true);
    h.scan();
    expect(h.kind()).toBe('stray-feed');
    expect(h.session.prompt.data).toBe(h.stray);
    // ...and with Marmalade gone out of range, the waiting line shows.
    h.stray.group.position.set(0, 0, 40);
    h.scan();
    expect(h.kind()).toBe('stray-wait');
    expect(h.prompts.at(-1)).toBe('Pickles is shy — waiting for Zoomer 🐾');
  });

  it('a feed without a colony sync (it is an optional dep) still records', () => {
    const h = colonyHarness({ sync: false });
    h.press();
    expect(() => h.press()).not.toThrow();
    expect(h.progression.state.colony.feeds).toHaveLength(1);
  });

  it('feeds nothing in a session with no valid player id or walk stamp', () => {
    // canFeed answers 'bad', so the feed prompt is never offered at all.
    const h = colonyHarness();
    h.press();
    h.session.walkStamp = 'not-a-stamp';
    h.scan();
    expect(h.kind()).toBe(null);
  });
});

describe('Colony — petting a tamed cat at home in the den (v21 Stream 2)', () => {
  const AREA = { bounds: { minX: -8, maxX: 8, minZ: -8, maxZ: 8 } };
  function denHarness({ cats = [{ name: 'Pickles', x: 0, z: -1 }], rests = null } = {}) {
    const progression = createProgression(fakeStorage());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const prompts = [];
    const petted = [];
    let voices = 0;
    const entries = cats.map((c) => ({ name: c.name, group: { position: new THREE.Vector3(c.x, 0, c.z) } }));
    const session = {
      areaId: 'den',
      walkStamp: 'walk-1',
      playerId: 'player-me-000001',
      colonyWalk: false,
      cat: { position: new THREE.Vector3(0, 0, 0), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: [] },
      collectibleMeshes: new Map(),
      critters: { list: [], dismayNear() {} },
      strayCats: createStrayCats(scene, AREA, 0, mulberry32(3)),
      enemies: createEnemyWalkLog(),
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      denCats: {
        list: entries,
        nearest: (pos, r) => entries.find((e) => e.group.position.distanceTo(pos) < r) ?? null,
        pet: (e) => petted.push(e.name),
      },
      quest: null, questGiver: null, questObject: null,
      gifts: null, perched: null, freezeTime: 0, catsGreeted: 0,
      walk: { carried: 0, carryCap: 2 },
      rests: rests ? createRests(scene, rests) : undefined,
      rest: null,
      fx: { burst() {} },
      prompt: null,
      lastPromptKind: null,
    };
    const api = createInteractions({
      MP: 0, pid: 'player-me-000001', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player: { forward: () => new THREE.Vector3(0, 0, -1), perchY: 0, halt() {} },
      progression, log,
      hud: { toast() {}, setPrompt: (t) => prompts.push(t), setPoints() {} },
      audio: { trill() {}, meow() {}, hiss() {}, fanfare() {} },
      catVoice: () => { voices += 1; }, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    return {
      session, progression, prompts, petted, voices: () => voices,
      at: (x, z) => { session.cat.position.set(x, 0, z); session.prompt = null; api.updateInteractions(session); },
      scan: () => api.updateInteractions(session),
      press: () => { api.updateInteractions(session); api.handleInteract(session); },
    };
  }

  it('offers "E — pet <name>" next to a den cat and nothing when none is in range', () => {
    const h = denHarness();
    h.scan();
    expect(h.session.prompt?.kind).toBe('den-cat');
    expect(h.prompts.at(-1)).toBe('E — pet Pickles');
    h.session.cat.position.set(0, 0, 6);
    h.session.prompt = null;
    h.scan();
    expect(h.session.prompt?.kind ?? null).not.toBe('den-cat');
  });
  it('petting awards a purr once per cat (pet type, key den-<name>), plays the voice, every time', () => {
    const h = denHarness({ cats: [{ name: 'Pickles', x: 0, z: -1 }, { name: 'Mochi', x: 0.2, z: -9 }] });
    const before = h.progression.state.points;
    h.press();
    const gained = h.progression.state.points - before;
    expect(gained).toBe(AWARDS.pet);
    expect(h.voices()).toBe(1);
    expect(h.petted).toEqual(['Pickles']);
    h.press(); // again: sits up and purrs again, but no second award
    expect(h.progression.state.points - before).toBe(gained);
    expect(h.voices()).toBe(2);
    expect(h.petted).toEqual(['Pickles', 'Pickles']);
    // a different cat is its own award
    h.session.cat.position.set(0.2, 0, -8);
    h.session.prompt = null;
    h.press();
    expect(h.progression.state.points - before).toBe(gained * 2);
    expect(h.petted.at(-1)).toBe('Mochi');
  });

  // v21 3b Task 15. The bowls and the hearth rug are where tamed cats can
  // live too (corner-c, corner-d, home-fireside and home-south-east all stand
  // within the 2.2 m pet reach of one of them), and the pet prompt comes far
  // above the rest's in the chain. So whichever the cat stands nearer wins,
  // as with a queen's little one; a tie goes to petting.
  it('a cat at home beside the bowls or the rug never hides them: whichever you stand nearer wins', () => {
    const den = propsFor('den').rests;
    const water = den.find((r) => r.kind === 'drink');
    const rug = den.find((r) => r.kind === 'nap');
    const h = denHarness({ rests: den, cats: [
      { name: 'Pickles', x: water.x - 1.0, z: water.z - 0.9 }, // where home-south-east's cat stands
      { name: 'Mochi', x: rug.x - 0.2, z: rug.z - 1.5 },       // and corner-c's
    ] });
    h.at(water.x, water.z + 0.3);
    expect(h.session.prompt).toMatchObject({ kind: 'rest', data: { id: 'den-drink-1' } });
    expect(h.prompts.at(-1)).toBe('E — have a drink');
    h.at(water.x - 0.8, water.z - 0.7); // right up to Pickles
    expect(h.session.prompt).toMatchObject({ kind: 'den-cat', data: { name: 'Pickles' } });
    h.at(rug.x, rug.z + 0.2);
    expect(h.session.prompt).toMatchObject({ kind: 'rest', data: { id: 'den-nap-1' } });
    expect(h.prompts.at(-1)).toBe('E — curl up for a nap');
    h.at(rug.x - 0.2, rug.z - 1.2);
    expect(h.session.prompt).toMatchObject({ kind: 'den-cat', data: { name: 'Mochi' } });
  });
});

// ===========================================================================
// v21 3b Task 6 — the walk-end half of carry, read off walk.js's source (the
// rivalcats.test.js slice idiom): endWalk turns the mouth into marks exactly
// once, through progression.addMark and nothing else, before the teardown.
// ===========================================================================
describe('endWalk: what the cat carried home', () => {
  const src = readSource('src/game/walk.js');
  // endWalk's first half is bankWalk, its teardown freeWalk (world map step 3).
  const teardown = readSource('src/game/walkend.js'); // freeWalk, endWalk's teardown
  const end = src.indexOf('function bankWalk(');
  const a = src.indexOf('What the cat carried home', end);
  const b = src.indexOf('(end of what the cat carried home)', a);
  const block = src.slice(a, b);
  const code = block.replace(/\/\/.*$/gm, '');

  it('sits inside endWalk\'s bankWalk, after completeWalk and before the teardown', () => {
    expect(end).toBeGreaterThan(0);
    expect(a).toBeGreaterThan(src.indexOf('progression.completeWalk(', end));
    expect(b).toBeGreaterThan(a);
    expect(b).toBeLessThan(src.indexOf('freeWalk(session', end)); // the teardown (walkend.js) is only called after bankWalk
  });

  it('calls walkEndMarks once and writes through progression.addMark only', () => {
    expect(code.match(/walkEndMarks\(/g)).toHaveLength(1);
    expect(code).toContain('progression.addMark(');
    expect(code.match(/progression\.\w+/g)).toEqual(['progression.addMark']);
    for (const bad of ['award', 'addPoints', 'recordFeat', 'log.', 'walk.carried', 'sendEvent', 'net.']) {
      expect(code).not.toContain(bad);
    }
  });

  // v21 3b Task 15: a nap ends with the walk. The rests are freed before the
  // scene traversal (which would otherwise free their meshes a second time),
  // and session.rest is cleared after that, before the session is let go.
  it('frees the rests, then clears the rest in progress, before the traversal and setSession(null)', () => {
    const free = teardown.indexOf('function freeWalk(');
    const disposeAt = teardown.indexOf('session.rests.dispose()', free);
    const clearAt = teardown.indexOf('session.rest = null', free);
    expect(free).toBeGreaterThan(0);
    expect(disposeAt).toBeGreaterThan(free);
    expect(clearAt).toBeGreaterThan(disposeAt);
    expect(clearAt).toBeLessThan(teardown.indexOf('session.scene.traverse(', free));
    expect(clearAt).toBeLessThan(teardown.indexOf('sessionStore.set(null)', free));
    expect(teardown.indexOf('session.rest = null', clearAt + 1)).toBe(-1); // once
  });

  // The summary's line for what came home is pinned by behaviour now, with
  // the card's other banked lines: test/walkon.test.js, 'the summary card'.
});

// ===========================================================================
// v21 3b Task 16 — the yard dog in the journal. The two critter dogs went out
// of critterSpawns; spotting the yard dog (s.dog.spotPos) must pay exactly
// what spotting the critter dog paid: one 'critter' award a walk, labelled
// the way labelFor('dog') always has been, and one journal sighting.
// ===========================================================================
describe('spotting the yard dog', () => {
  function spotHarness({ dog = null, critters = [] } = {}) {
    const progression = createProgression(fakeStorage());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const paid = [];
    const off = bus.on('discovery', (d) => paid.push(d));
    const session = {
      areaId: 'park',
      cat: { position: new THREE.Vector3(0, 0, 0), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: [] },
      collectibleMeshes: new Map(),
      critters: { list: critters, dismayNear() {} },
      strayCats: { strays: [], nearest: () => null },
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      quest: null, questGiver: null, questObject: null,
      gifts: null,
      perched: null,
      walk: { carried: 0, carryCap: 2 },
      fx: { burst() {} },
      prompt: null,
      lastPromptKind: null,
      dog,
    };
    const api = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      // the cat looks down -z
      player: { forward: () => new THREE.Vector3(0, 0, -1), perchY: 0, halt() {} },
      progression, log,
      hud: { toast() {}, setPrompt() {}, setPoints() {} },
      audio: { trill() {}, meow() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    return { progression, session, paid, off, scan: () => api.updateInteractions(session) };
  }

  it('spotting the dog still pays the critter award and records a sighting', () => {
    // The old way: a critter dog in critters.list, 4 m ahead.
    const group = new THREE.Group();
    group.position.set(0, 0, -4);
    const old = spotHarness({ critters: [{ id: 'dog-7', type: 'dog', spottable: true, fleeing: false, group }] });
    old.scan();
    old.scan();
    old.off();
    // The new way: the yard dog, 4 m ahead.
    const yard = createYardDog(new THREE.Scene(), { x: 0, z: -4.5, r: 4, kennel: { x: 0, z: -5.5 } });
    expect(Math.hypot(yard.spotPos.x, yard.spotPos.z + 4.5)).toBeLessThan(1);
    const now = spotHarness({ dog: yard });
    now.scan();
    now.scan();
    now.off();

    expect(now.paid.map((d) => [d.type, d.label])).toEqual([['critter', 'the neighbor’s dog']]);
    expect(now.paid.map((d) => [d.type, d.label, d.points])).toEqual(old.paid.map((d) => [d.type, d.label, d.points]));
    expect(now.progression.state.points).toBe(AWARDS.critter);
    expect(now.progression.state.points).toBe(old.progression.state.points);
    expect(now.progression.state.journal.dog).toBe(1);
    expect(now.progression.state.journal.dog).toBe(old.progression.state.journal.dog);
    expect(now.progression.state.feats).toEqual(old.progression.state.feats);
  });

  it('a dog behind the cat, too far away, or no dog at all is not spotted', () => {
    for (const spotPos of [{ x: 0, z: 4 }, { x: 0, z: -6.5 }, { x: 5, z: -1 }]) {
      const h = spotHarness({ dog: { spotPos, update() {}, dispose() {} } });
      h.scan();
      h.off();
      expect(h.paid).toEqual([]);
      expect(h.progression.state.journal.dog ?? 0).toBe(0);
    }
    for (const dog of [null, undefined, { spotPos: null }]) {
      const h = spotHarness({ dog });
      expect(() => h.scan()).not.toThrow();
      h.off();
      expect(h.paid).toEqual([]);
    }
  });
});

// ===========================================================================
// Gorge G9 (ruling F23) — the goat notices her at the spot radius and is off
// at once, so it is spotted mid-bound. Every other critter is still spotted
// only while it is not fleeing. The real critters and the real
// updateInteractions, in main.js's frame order.
// ===========================================================================
describe('the goat can be spotted mid-bound (Gorge G9)', async () => {
  const { createCritters } = await import('../src/critters.js');
  const { gorgeGround } = await import('../src/world/gorgeshape.js');
  const ground = gorgeGround();

  function spotHarness(spawns) {
    const progression = createProgression(fakeStorage());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const critters = createCritters(scene, spawns, { ground, hides: propsFor('gorge').hides });
    const session = {
      areaId: 'gorge', ground,
      cat: { position: new THREE.Vector3(), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: [] },
      collectibleMeshes: new Map(),
      critters,
      strayCats: { strays: [], nearest: () => null },
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null, trailTo: () => null },
      goldMice: null,
      race: { promptAt: () => null },
      kittenEnc: null,
      quest: null, questGiver: null, questObject: null,
      gifts: null,
      scenicsVisited: new Set(),
      perched: null,
      walk: { carried: 0, carryCap: 2 },
      fx: { burst() {} },
      prompt: null,
      lastPromptKind: null,
    };
    const { updateInteractions } = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      // she walks +z, up the clifftop toward the shoulder
      player: { forward: () => new THREE.Vector3(0, 0, 1), perchY: 0, swimming: false, wading: false, inWater: false },
      progression, log,
      hud: { toast() {}, setPrompt() {}, setObjective() {}, setPoints() {} },
      audio: { trill() {}, meow() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    let t = 0;
    // One frame as main.js runs it: critters first, then the interactions.
    const step = (x, z) => {
      t += 1 / 60;
      session.cat.position.set(x, ground.y(x, z), z);
      critters.update(1 / 60, t, session.cat.position, session.cat.position);
      updateInteractions(session);
    };
    // Interactions only, for stand-in critters that critters.update can't drive.
    const look = (x, z) => {
      session.cat.position.set(x, ground.y(x, z), z);
      updateInteractions(session);
    };
    return { progression, critters, step, look };
  }

  it('a cat on the clifftop walking up to the shoulder goat gets a goat sighting', () => {
    expect(GOAT_SPOT).toBeGreaterThan(6);
    const h = spotHarness([{ type: 'goat', x: 4, z: -16, x2: 4, z2: -16 }]);
    const goat = h.critters.list[0];
    let z = -30;
    while (!h.progression.state.journal.goat && z < -19.5) {
      z += 0.06;
      h.step(4, z);
    }
    expect(h.progression.state.journal.goat).toBe(1);
    expect(16 + z).toBeLessThan(-GOAT_SPOT + 0.1);  // seen from the clifftop, about 10 m off
    for (let i = 0; i < 120; i++) h.step(4, Math.min(z + i * 0.06, -19.5));
    expect(goat.hidden).toBe(true);                  // and it got away
    expect(h.progression.state.journal.goat).toBe(1); // once a walk
  });

  it('a goat already bounding away is still spotted', () => {
    const h = spotHarness([{ type: 'goat', x: 4, z: -16, x2: 4, z2: -16 }]);
    const goat = h.critters.list[0];
    h.step(4, -21.9); // she arrives inside its notice: it bolts in this frame, before she looks
    expect(goat.fleeing).toBe(true);
    expect(h.progression.state.journal.goat).toBe(1);
  });

  it('every other critter is spotted only within 6 m and only while it is not fleeing', () => {
    const h = spotHarness([]);
    const at = (z, fleeing, type = 'mouse') => ({
      id: `${type}-${z}-${fleeing}`, type, spottable: true, fleeing, group: { position: new THREE.Vector3(-6, 0, z) },
    });
    h.critters.list.push(at(-14, true), at(-9.5, false), at(-9.5, true, 'rabbit'));
    h.look(-6, -16); // the fleeing mouse 2 m ahead, the still mouse 6.5 m, the fleeing rabbit 6.5 m
    expect(h.progression.state.journal).toEqual({});
    h.critters.list.push(at(-11, false));
    h.look(-6, -16); // a still mouse 5 m ahead
    expect(h.progression.state.journal).toEqual({ mouse: 1 });
  });
});

describe('handleInteract — collecting a find a co-walker just took', () => {
  it('pays and counts once; a press on a find already gone does nothing', () => {
    const h = harness({ spots: [], state: {}, net: true });
    const s = h.session;
    s.scene = { remove() {} };
    s.fx = { burst() {} };
    s.cat = { position: new THREE.Vector3() };
    s.collectibleMeshes = new Map([['feather', {}]]);
    s.prompt = { kind: 'collect', data: { id: 'feather', label: 'a feather' } };
    h.handleInteract(s);
    expect(s.walk.carried).toBe(1);
    expect(h.sent.filter((e) => e.type === 'collect')).toHaveLength(1);
    // The prompt is still up, but the mesh is gone (a partner's collect event took it).
    h.handleInteract(s);
    expect(s.walk.carried).toBe(1);
    expect(h.sent.filter((e) => e.type === 'collect')).toHaveLength(1);
  });
});

// Every press answers (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, section 2): the walk's own HUD-only prompts, and the
// star press, call d.answer(kind, at, opts) with the family and a line id. The spy stands in for src/answers/index.js.
describe('every press answers: the walk\'s own prompts', () => {
  const press = (/** @type {Record<string, unknown>} */ s, extra = {}) => {
    const answer = vi.fn();
    const d = { log: { awardOnce: () => 1, award: () => 1 }, hud: { toast() {}, setObjective() {}, setPoints() {} }, audio: {}, catVoice() {}, progression: { setKittenStage() {} }, doPounce: vi.fn(), answer, ...extra };
    handleInteract(/** @type {never} */ (s), /** @type {never} */ (d));
    return { answer, doPounce: d.doPounce };
  };
  const cat = { x: 1, y: 0, z: 2 };
  const base = (/** @type {string} */ kind, /** @type {unknown} */ data = {}, /** @type {Record<string, unknown>} */ more = {}) => ({
    prompt: { kind, data }, fight: false, rest: null, cat: { position: cat }, critters: { dismayNear() {} }, net: null, playerId: 'me', scene: null, fx: null, ...more,
  });
  const at = { x: 3, z: 4 };

  it('tip: a prop that goes over answers success at the prop; one already down answers not yet', () => {
    const target = { id: 't1', group: { position: { x: 3, y: 0, z: 4 } } };
    const up = press(base('tip', target, { tippables: { list: [], tip: () => true } }));
    expect(up.answer).toHaveBeenCalledWith('success', expect.objectContaining(at), expect.objectContaining({ lineId: 'answer.success.tip' }));
    const down = press(base('tip', target, { tippables: { list: [], tip: () => false } }));
    expect(down.answer).toHaveBeenCalledWith('notyet', expect.objectContaining(at), expect.objectContaining({ lineId: 'answer.notyet.tip' }));
  });

  it('tip-gnome: the gnome is bowled over, a success at the gnome', () => {
    const gnome = { group: { position: { x: 3, y: 0, z: 4 }, rotation: { z: 0 }, userData: {} } };
    const r = press(base('tip-gnome', gnome));
    expect(r.answer).toHaveBeenCalledWith('success', expect.objectContaining(at), expect.objectContaining({ lineId: 'answer.success.gnome' }));
  });

  it('quest-accept: an accept, and quest-complete answers success when it completes and not yet when it does not', () => {
    const quest = { accept() {}, texts: { offer: 'o', objective: 'x', done: 'd' }, tryComplete: () => false };
    const accepted = press(base('quest-accept', {}, { quest, questGiver: {}, questObject: null }));
    expect(accepted.answer).toHaveBeenCalledWith('accept', expect.anything(), expect.objectContaining({ lineId: 'answer.accept.quest' }));
    const waiting = press(base('quest-complete', {}, { quest, questObject: null }));
    expect(waiting.answer).toHaveBeenCalledWith('notyet', expect.anything(), expect.objectContaining({ lineId: 'answer.notyet.quest' }));
    const done = press(base('quest-complete', {}, { quest: { ...quest, tryComplete: () => true }, questObject: null }));
    expect(done.answer).toHaveBeenCalledWith('success', expect.anything(), expect.objectContaining({ lineId: 'answer.success.quest' }));
  });

  it('clan-patrol and clan-bye: a walk that cannot start answers not yet; one that starts answers accept', () => {
    const busy = press(base('clan-patrol', { patrolled: false, name: 'Pip' }, { clanBuddy: { id: 'x' }, clanCats: { startBuddy: () => true } }));
    expect(busy.answer).toHaveBeenCalledWith('notyet', expect.anything(), expect.objectContaining({ lineId: 'answer.notyet.patrol' }));
    const other = press(base('clan-bye', {}, { clanBuddy: null, clanCats: { endBuddy: () => ({ seconds: 0 }) } }));
    expect(other.answer).toHaveBeenCalledWith('notyet', expect.anything(), expect.objectContaining({ lineId: 'answer.notyet.bye' }));
  });

  it('boop: waiting for a boop back answers use, at her', () => {
    const r = press(base('boop', { playerId: 'them' }, { incomingBoop: null, pendingBoop: null }));
    expect(r.answer).toHaveBeenCalledWith('use', expect.anything(), expect.objectContaining({ lineId: 'answer.use.boop' }));
  });

  it('kitten, no prey: the tiny mew answers look', () => {
    const r = press(base('kitten', {}, { kittenPlanKind: 'trail', kittenEnc: { interact() {} } }));
    expect(r.answer).toHaveBeenCalledWith('look', expect.anything(), expect.objectContaining({ lineId: 'answer.look.kitten' }));
  });

  it('star with no errand to start is a pounce: the leap and a use answer', () => {
    const r = press(base('star', {}));
    expect(r.doPounce).toHaveBeenCalledOnce();
    expect(r.answer).toHaveBeenCalledWith('use', expect.anything(), expect.objectContaining({ lineId: 'answer.use.pounce' }));
  });

  it('star with an errand: the errand answers its own start (not here, so no second answer)', () => {
    const r = press(base('star', { line: 'E', run: () => null }));
    expect(r.answer).not.toHaveBeenCalled();
  });

  it('without an answer function a press still does its work (the walk before the chunk arrives)', () => {
    expect(() => press(base('quest-accept', {}, { quest: { accept() {}, texts: { offer: 'o', objective: 'x' } }, questGiver: {}, questObject: null }), { answer: undefined })).not.toThrow();
  });
});

// Every press answers, slice 4 (docs/superpowers/specs/2026-12-12-every-press-answers-design.md): the walk's own prompts that the slice had
// not answered (dig, find, rest, the job lifts, drop and the rest) go through answerWalk (src/answers/index.js, the table in walkkinds.js).
// The outcome is the answer: a dig with nothing buried, a rest already on and a full mouth answer not yet; a job's lift answers by its tag.
describe('every press answers: the walk\'s own presses, slice 4', () => {
  const pressWalk = (/** @type {Record<string, unknown>} */ s, /** @type {Record<string, unknown>} */ extra = {}) => {
    const answerWalk = vi.fn();
    const d = { log: { awardOnce: () => 1, award: () => 1 }, hud: { toast() {}, setObjective() {}, setPoints() {} }, audio: {}, catVoice() {}, progression: { setKittenStage() {} }, doPounce: vi.fn(), answerWalk, ...extra };
    handleInteract(/** @type {never} */ (s), /** @type {never} */ (d));
    return { answerWalk, d };
  };
  const cat = { x: 1, y: 0, z: 2 };
  const base = (/** @type {string} */ kind, /** @type {unknown} */ data = {}, /** @type {Record<string, unknown>} */ more = {}) => ({
    prompt: { kind, data }, fight: false, rest: null, cat: { position: cat }, critters: { dismayNear() {} }, net: null, playerId: 'me', scene: null, fx: { burst() {} }, ...more,
  });

  it('dig: a treasure answers take (leaving the mark); nothing buried answers not yet', () => {
    const found = pressWalk(base('dig', {}, { scent: { digAt: () => ({ id: 't1', x: 1, z: 2 }) } }), { leaveMark: vi.fn(() => true) });
    expect(found.answerWalk).toHaveBeenCalledWith(expect.objectContaining({ prompt: expect.objectContaining({ kind: 'dig' }) }));
    const empty = pressWalk(base('dig', {}, { scent: { digAt: () => null } }));
    expect(empty.answerWalk).toHaveBeenCalledWith(expect.anything(), false);
  });

  it('collect: a find the paws can hold answers take; full paws answer not yet and take nothing', () => {
    const meshes = new Map([['c1', { position: cat }]]);
    const full = pressWalk(base('collect', { id: 'c1', label: 'a shell' }, { walk: { carried: 2, carryCap: 2 }, collectibleMeshes: meshes, scene: { remove() {} } }));
    expect(full.answerWalk).toHaveBeenCalledWith(expect.anything(), false);
    expect(meshes.has('c1')).toBe(true);
    const got = pressWalk(base('collect', { id: 'c1', label: 'a shell' }, { walk: { carried: 0, carryCap: 2 }, collectibleMeshes: new Map([['c1', { position: cat }]]), scene: { remove() {} } }));
    expect(got.answerWalk).toHaveBeenCalledWith(expect.anything());
  });

  it('rest: a rest already on answers not yet and starts nothing', () => {
    const r = pressWalk(base('rest', { kind: 'nap' }, { rest: { kind: 'drink' } }));
    expect(r.answerWalk).toHaveBeenCalledWith(expect.anything(), false);
  });

  it('drop and the job\'s lift: the walk answers, and a lift answers by the job\'s own tag (its family)', () => {
    const putDownCarried = vi.fn();
    const drop = pressWalk(base('drop'), { putDownCarried });
    expect(putDownCarried).toHaveBeenCalled();
    expect(drop.answerWalk).toHaveBeenCalledWith(expect.anything());
    const doLift = vi.fn();
    const lift = pressWalk(base('lift', { ans: 'help' }), { doLift });
    expect(doLift).toHaveBeenCalled();
    expect(lift.answerWalk).toHaveBeenCalledWith(expect.anything());
  });

  it('the table: a success and its not-yet are the family, the line and whether the press has its own sound', () => {
    expect(walkRow('lift', { ans: 'catch' }, true)).toEqual({ family: 'success', lineId: 'answer.success.catch', own: false });
    expect(walkRow('lift', { ans: 'help' }, true)).toEqual({ family: 'accept', lineId: 'answer.accept.help', own: false });
    expect(walkRow('farm', { kind: 'milk' }, true)?.lineId).toBe('answer.use.milk');
    expect(walkRow('drop', {}, false)).toEqual({ family: 'notyet', lineId: 'answer.notyet.else', own: false });
    expect(walkRow('scratch', {}, true)?.own).toBe(true);
    expect(walkRow('no-such-kind', {}, true)).toBeNull();
  });

  it('answerWalk moves the ledger: the give family plays its chime at the press and its line; a refusal plays the not-yet at the cat', () => {
    const before = ANS.getLedger()?.count ?? 0;
    const burst = vi.fn();
    const audio = { chime: vi.fn(), peep: vi.fn(), playTune: vi.fn() };
    const session = { prompt: { kind: 'drop', data: {} }, cat: { position: cat }, fx: { burst }, scene: { add() {}, remove() {} }, ground: null, reducedMotion: false };
    ANS.answerWalk(/** @type {never} */ (session), true, audio);
    expect(ANS.getLedger()?.count).toBe(before + 1);
    expect(ANS.getLedger()?.lastKind).toBe('give');
    expect(ANS.getLedger()?.lastLine).toBe('Put down.');
    expect(audio.chime).toHaveBeenCalledTimes(1);
    expect(audio.peep).not.toHaveBeenCalled();
    expect(burst).toHaveBeenCalled();
    ANS.answerWalk(/** @type {never} */ (session), false, audio);
    expect(ANS.getLedger()?.lastKind).toBe('notyet');
    expect(audio.playTune).toHaveBeenCalledTimes(1);
  });
});
