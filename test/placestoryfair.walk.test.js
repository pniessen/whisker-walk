// The Ginger Show-off played through by a bot on a real walk (src/placestory/fair/): the challenge and the practice, the
// show he goes first in, losing it and the rematch, winning, the leg-up to the bandstand roof, later walks, rooms, jobs,
// a second device, and what the rival walks through (nothing).
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument, anything } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { createJobSet, createTroubleCue } from '../src/jobs/notice.js';
import { RECIPES } from '../src/jobs/places/fair.js';
import { MGR_SOUTH } from '../src/jobs/places/fairdata.js';
import { createInteractions } from '../src/game/interactions.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { climbBadge } from '../src/game/tips.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { coop } from '../src/coopseam.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { storyWearOwned } from '../src/placestory/save.js';
import { storyPagesHtml } from '../src/journal.js';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { isWalkableAt as walkable } from '../src/player.js';
import { canReach, climbBudget, SPRING_PAWS_CLIMB } from '../src/climbing.js';
import * as L from '../src/placestory/fair/layout.js';
import { runNeeded } from '../src/placestory/fair/rules.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

const DT = 1 / 20;
let clock = 5000;
beforeAll(async () => {
  await areas.ensureAll(['fair']);
  await loadPlaceStory('fair', false);
});
beforeEach(() => {
  globalThis.document = fakeDocument();
  vi.spyOn(performance, 'now').mockImplementation(() => clock * 1000); // the rides run on the time of day
});
afterEach(() => { delete globalThis.document; vi.restoreAllMocks(); });

// (the walk and the bot share one player, as the game's own does)
const atFair = (save = () => {}) => {
  const player = anything({
    speed: 0, speedFactor: 1, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false,
  });
  return { ...walkHarness({ player, save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('fair'); p.setArea('fair'); save(p); } }), player };
};
const friendSave = (p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 3, done: 1, flags: 1, keeps: 3, best: [3, 3, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } }; return true; });
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angleOf = (s) => Math.atan2(s.z, s.x);

function bot(h, opts = {}) {
  h.w.startWalk({ areaOverride: 'fair', ...opts });
  const session = h.getSession();
  const prompts = [];
  let lunge = /** @type {{ vx: number, vz: number } | null} */ (null);
  let reach = 1.5;
  let heading = { x: 1, z: 0 };
  const { player } = h;
  Object.assign(player, {
    speed: 0, perchY: 0, inputActive: false,
    forward: () => new THREE.Vector3(heading.x, 0, heading.z), halt() { player.speed = 0; }, startClimb() {}, setViewYaw() {},
    pounce(arc) { lunge = { vx: (heading.x * reach) / arc.time, vz: (heading.z * reach) / arc.time }; },
  });
  const common = {
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, whiskerPing() {}, meow() {} }, catVoice() {}, petNameFor: () => 'x',
  };
  const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
  const acts = createInteractActions({ getSession: () => session, ...common });
  session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.gnome = null;
  session.secrets.list.length = 0;
  const camera = h.camera;
  camera.position.set(10, 3, 10);
  let t = 0;
  const watch = /** @type {((at: THREE.Vector3) => void)[]} */ ([]);
  const one = () => {
    t += DT; clock += DT;
    if (lunge && session.pounceTime > 0) {
      session.cat.position.x += lunge.vx * DT;
      session.cat.position.z += lunge.vz * DT;
      session.pounceTime -= DT;
      if (session.pounceTime <= 1e-9) { session.pounceTime = 0; lunge = null; player.speed = 0; }
    }
    if (session.pounceCooldown > 0) session.pounceCooldown -= DT;
    session.fair.update(DT, t, { cat: session.cat, player, session });
    session.story?.update(DT, t, session.cat.position);
    session.fair.late(DT, t, { cat: session.cat, player, session });
    for (const f of watch) f(session.cat.position);
  };
  const frames = (seconds = DT) => { for (let s = 0; s < seconds - 1e-9; s += DT) one(); };
  const until = (what, cond, most = 60) => {
    for (let s = 0; s < most; s += DT) { if (cond()) return s; one(); }
    throw new Error(`never: ${what}`);
  };
  const go = (p, y = 0) => { session.perched = null; player.perchY = 0; player.speed = 0; session.cat.position.set(p.x, y, p.z); frames(); };
  const line = () => { api.updateInteractions(session); return session.prompt ? prompts.at(-1) : null; };
  const press = (expected) => { expect(line()).toBe(expected); api.handleInteract(session); frames(); };
  const meow = () => { acts.doMeow(); frames(); };
  const jump = () => { acts.doPounceOrClimb(); frames(); for (let i = 0; i < 90 && session.fair.leaping; i++) frames(); }; // onto a ride she leaps (src/fairleap.js): wait for the landing
  const rec = () => h.progression.state.placeStories.fair ?? { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0] };
  const thing = (name) => session.scene.getObjectByName(`fairStory:${name}`);
  const ribbonsOf = (who) => (thing(who).visible ? thing(who).userData.shown : 0);
  const rival = () => thing('rival');
  const lent = () => session.fair.games.bell.lent;
  const offOnly = () => session.fair.sim.mgr.offOnly;
  const turn = () => thing('rings').userData.turn ?? null;

  // a run along the lane and a pounce: `from` metres of run-up, coming down `off` metres short of the middle
  function ding({ run = runNeeded(2) + 0.3, off = 0 } = {}) {
    const pad = L.PAD;
    session.pounceCooldown = 0;
    frames(1.5); // (a run-up she had before has faded)
    const press = pad.x - reach - off;
    go({ x: press - run, z: pad.z });
    heading = { x: 1, z: 0 };
    while (session.cat.position.x < press - 1e-6) {
      const step = Math.min(4 * DT, press - session.cat.position.x);
      session.cat.position.x += step;
      player.speed = 4;
      one();
    }
    jump();
    frames(0.6);
  }
  // onto the merry-go-round and a horse, then off it when the horse is `at` radians from the star
  function board() {
    if (session.fair.riding?.seatKind === 'horse') return;
    go({ x: 0, z: 6 });
    jump(); // onto the platform
    for (let i = 0; i < 60 && session.fair.riding?.seatKind !== 'horse'; i++) { frames(0.2); jump(); }
    expect(session.fair.riding?.seatKind).toBe('horse');
  }
  function hop({ at = L.HOP_ANGLE } = {}) {
    board();
    until('her horse comes round', () => Math.abs(Math.atan2(Math.sin(angleOf(session.fair.riding) - at), Math.cos(angleOf(session.fair.riding) - at))) < 0.04, 20);
    acts.doPounceOrClimb();
    frames(1.5);
  }
  const beside = () => { const r = rival().position; go({ x: r.x + 0.2, z: r.z + 1.0 }); };
  const herDing = () => until('her turn at the pad', () => turn() === 'hers', 90);
  const herHop = () => until('her turn at the star', () => offOnly() && lent(), 30);
  const over = () => until('the show is settled', () => !lent() && !offOnly(), 90);
  // her two goes made to add up to his total (2 to 6), whatever he rolled: a level show
  function drawLevel(his, atStar = () => {}) {
    const dingWant = Math.min(3, his - 1), hopWant = his - dingWant;
    ding(dingWant === 3 ? {} : dingWant === 2 ? { off: 0.8 } : { run: 1.5, off: 0.8 });
    herHop();
    atStar();
    hop({ at: L.HOP_ANGLE - [Math.PI, (0.85 / 13) * Math.PI * 2, (0.42 / 13) * Math.PI * 2, 0][hopWant] });
  }
  // One whole show. good: her best goes; else nothing hit. Ties are played out the same way.
  function show(good) {
    herDing();
    ding(good ? {} : { off: 3 });
    herHop();
    hop({ at: good ? L.HOP_ANGLE : Math.PI });
    for (let i = 0; i < 12; i++) {
      until('the verdict, or one more Ding!', () => !lent() || turn() === 'hers', 90);
      if (!lent()) return;
      ding(good ? {} : { off: 3 });
    }
    throw new Error('a tie for ever');
  }
  const start = (line_ = 'E — start the show') => { beside(); press(line_); };
  const accept = () => { go({ x: L.HOME.x + 0.2, z: L.HOME.z + 1.1 }); press('E — take up his challenge'); };
  return {
    h, session, player, camera, frames, until, go, line, press, meow, jump, rec, thing, rival, ribbonsOf, lent, offOnly, turn,
    ding, hop, board, beside, herDing, herHop, over, drawLevel, show, start, accept, watch,
    reach: (v) => { reach = v; }, end: () => h.w.endWalk(),
  };
}

const losses = (b) => b.rec().best[2];
const winOne = (b) => {
  b.accept();
  b.frames(30);
  b.start();
  b.show(true);
  for (let i = 0; i < 8 && !b.rec().done; i++) { b.frames(4); b.start(b.rec().best[2] ? 'E — one more show' : 'E — start the show'); b.show(true); }
  expect(b.rec().done).toBe(1);
};

describe('the walk begins', () => {
  it('the ginger rival has the little stray’s place, with the star and its flag, and nothing else shows yet', () => {
    const b = bot(atFair());
    b.frames(1);
    expect(b.session.story).toBeTruthy();
    expect(flat(b.rival().position, L.HOME)).toBeLessThan(0.1);
    expect(b.thing('flag').visible).toBe(true);
    const stray = b.session.scene.getObjectByName('fair:stray');
    if (stray) expect(stray.visible).toBe(false);
    for (const name of ['chalk', 'rosette', 'rings', 'bull', 'runup', 'his', 'hers']) expect(b.thing(name).visible, name).toBe(false);
    b.end();
    expect(b.session.scene.getObjectByName('fairStory:rival')).toBeUndefined();
    if (stray) expect(stray.userData.away).toBeFalsy();
  }, 90_000);

  it('the card is the hook and no more', () => {
    expect(placeStoryCard('fair', {}, true)).toEqual({ title: 'The Ginger Show-off', lines: ['A ginger cat is showing off, and the crowd loves him. He looks as if he would like some competition.'], finished: false });
  });

  it('the prompt does not disappear when the press handler is called', () => {
    const b = bot(atFair());
    b.accept();
    expect(b.rec().step).toBe(1);
    b.end();
  }, 90_000);
});

describe('the challenge and the practice', () => {
  it('he shows each trick slowly, and she practises as often as she likes: ribbons over her head, the stall as ever', () => {
    const b = bot(atFair());
    b.accept();
    expect(b.rec().step).toBe(1);
    b.until('he shows Ding!', () => b.ribbonsOf('his') > 0, 60);
    b.until('he shows the hop', () => Math.hypot(b.rival().position.x, b.rival().position.z) < 4.2, 60);
    b.until('he is home again', () => flat(b.rival().position, L.HOME) < 0.2, 60);
    // Ding!: the middle with a full run is three, short of the middle and a short run is one
    b.ding();
    expect(b.ribbonsOf('hers')).toBe(3);
    expect(b.session.fair.games.bell.hits).toBeGreaterThan(0); // the stall game rang for her too
    b.ding({ run: 1.5, off: 0.8 });
    expect(b.ribbonsOf('hers')).toBe(1);
    expect(b.rec().best.slice(0, 2)).toEqual([0, 0]); // practice is not written down
    // the star: practice is asked for at the flag
    b.go(L.FLAG_ASK);
    b.press('E — practise the star hop');
    expect(b.offOnly()).toBe(true);
    b.hop();
    expect(b.ribbonsOf('hers')).toBe(3);
    expect(b.session.fair.riding).toBeNull(); // she got off, not on to the next horse
    expect(walkable(b.session.areaData, b.session.cat.position.x, b.session.cat.position.z)).toBe(true);
    expect(b.offOnly()).toBe(false);
    // and with nothing asked, a jump on a horse is the next horse, as ever
    b.board();
    const was = b.session.fair.riding;
    b.jump();
    expect(b.session.fair.riding).not.toBe(was);
    expect(b.session.fair.riding?.seatKind).toBe('horse');
    b.end();
  }, 90_000);

  it('the practice hop is put away by asking again, or by walking off', () => {
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
    b.go(L.FLAG_ASK);
    b.press('E — practise the star hop');
    b.press('E — stop the star hop');
    expect(b.offOnly()).toBe(false);
    b.press('E — practise the star hop');
    b.go({ x: 0, z: 30 });
    b.frames(0.5);
    expect(b.offOnly()).toBe(false);
    b.end();
  }, 90_000);

  it('the camera shows her the flag while her horse comes round', () => {
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
    b.camera.aspect = 390 / 844; // a phone held upright
    b.camera.fov = 70;
    b.camera.updateProjectionMatrix();
    b.go(L.FLAG_ASK);
    b.press('E — practise the star hop');
    b.board();
    const star = b.thing('star');
    const inView = (p) => { const v = p.clone().project(b.camera); return v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95; };
    // two seconds before the star, and one, her horse and the star are both in the picture
    b.frames(2);
    for (const before of [2, 1]) {
      const ahead = (before / 13) * Math.PI * 2;
      b.until(`${before} s out`, () => Math.abs(Math.atan2(Math.sin(angleOf(b.session.fair.riding) + ahead), Math.cos(angleOf(b.session.fair.riding) + ahead))) < 0.04, 30);
      b.camera.updateMatrixWorld(true);
      expect(inView(star.position), `${before}: the star`).toBe(true);
      expect(inView(b.session.cat.position), `${before}: her horse`).toBe(true);
    }
    b.end();
  }, 90_000);
});

describe('the show', () => {
  it('he goes first, both tricks, her go is borrowed from the stall, and a lost show costs nothing', () => {
    const h = atFair();
    const b = bot(h);
    b.accept();
    b.frames(2);
    const points = h.progression.state.points;
    b.start();
    expect(b.rec().step).toBe(2);
    expect(b.lent()).toBe(true);
    b.herDing();
    const his = b.ribbonsOf('his'); // both tricks, before she has had a go
    expect(his).toBeGreaterThanOrEqual(2);
    expect(b.ribbonsOf('hers')).toBe(0);
    // the crowd has gathered, and is held far
    const people = b.session.fair.show.people.filter((f) => !f.juggler);
    const near = people.filter((f) => f.v.led && flat(f.group.position, L.SHOW_MID) < 16);
    expect(near.length).toBeGreaterThanOrEqual(2);
    for (const f of people.filter((q) => q.v.led)) expect(f.person.holdFar).toBe(true);
    // her one go at Ding!: a pounce nowhere near is not her go
    b.session.pounceCooldown = 0;
    b.go({ x: -6, z: 10 });
    b.jump();
    b.frames(1);
    expect(b.turn()).toBe('hers');
    b.ding({ off: 3 }); // short of the pad: a miss
    b.herHop();
    b.hop({ at: Math.PI });
    b.over();
    expect(b.ribbonsOf('hers')).toBe(0);
    expect(b.rec()).toMatchObject({ done: 0, flags: 0, keeps: 0 });
    expect(losses(b)).toBe(1);
    expect(h.progression.state.points).toBe(points);
    // he and the crowd stay, his total still over him, and a meow beside him starts the next one at once
    b.frames(8);
    expect(people.some((f) => f.v.led)).toBe(true);
    expect(b.ribbonsOf('his')).toBe(his);
    expect(b.ribbonsOf('hers')).toBe(0); // hers do not hang over her for the rest of the walk
    b.beside();
    b.meow();
    expect(b.lent()).toBe(true);
    expect(b.ribbonsOf('his')).toBe(0);
    b.end();
    expect(b.session.fair).toBeTruthy();
  }, 120_000);

  it('walking away from a lost show lets the crowd go, and his ribbons with it', () => {
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
    b.start();
    b.show(false);
    expect(b.ribbonsOf('his')).toBeGreaterThan(0);
    b.go({ x: -38, z: -30 });
    b.frames(1);
    expect(b.ribbonsOf('his')).toBe(0);
    b.frames(3); // (his bow)
    b.beside();
    expect(b.line()).toBe('E — one more show');
    b.end();
  }, 90_000);

  it('after three lost shows the middle of the pad grows, for her only; a won one makes him her friend', () => {
    const h = atFair();
    const b = bot(h);
    b.accept();
    b.frames(2);
    b.start();
    for (let i = 0; i < 3; i++) {
      b.show(false);
      expect(losses(b)).toBe(i + 1);
      b.frames(4);
      if (i < 2) b.start('E — one more show');
    }
    // 0.7 m off the middle is only a hit as a rule; after three losses it is the middle too
    b.beside();
    b.meow();
    b.herDing();
    b.ding({ off: 0.7 });
    expect(b.ribbonsOf('hers')).toBe(3);
    b.herHop();
    b.hop();
    for (let i = 0; i < 12; i++) {
      b.until('verdict or tie', () => !b.lent() || b.turn() === 'hers', 90);
      if (!b.lent()) break;
      b.ding();
    }
    for (let i = 0; i < 8 && !b.rec().done; i++) { b.frames(4); b.start('E — one more show'); b.show(true); }
    expect(b.rec()).toMatchObject({ step: 3, done: 1, flags: 1, keeps: 3 });
    expect(b.rec().best.slice(0, 2)).toEqual([3, 3]);
    const state = h.progression.state;
    expect(state.unlocked.accessories).toContain('spangledcollar');
    expect(CATALOG.accessories.spangledcollar).toMatchObject({ name: 'Spangled Show Collar', slot: 'collar', price: 0, prize: true, story: 'fair' });
    expect(storyPagesHtml(state.placeStories)).toContain('The Ginger Show-off');
    // the stall is the stall's again, the rosette flutters on the bandstand and he walks there
    expect(b.lent()).toBe(false);
    expect(b.thing('rosette').visible).toBe(true);
    expect(b.thing('chalk').visible).toBe(true);
    b.until('he walks to the bandstand', () => flat(b.rival().position, L.BAND_WAIT) < 0.3, 60);
    expect([b.ribbonsOf('his'), b.ribbonsOf('hers')]).toEqual([0, 0]);
    b.end();
  }, 120_000);

  it('a tie is settled by one more Ding! each', () => {
    // a go of 4 ties with his commonest total: play until one is seen
    let seen = false;
    for (let seed = 0; seed < 14 && !seen; seed++) {
      const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
      b.frames(0.5 + seed * 0.2);
      b.start();
      b.herDing();
      const his = b.ribbonsOf('his');
      if (his === 6 || his === 5 || his === 4 || his === 3) {
        b.drawLevel(his);
        b.until('one more Ding!', () => b.turn() === 'hers', 90);
        expect(b.lent()).toBe(true);
        expect(b.ribbonsOf('hers')).toBe(0);
        expect(b.ribbonsOf('his')).toBeGreaterThanOrEqual(1);
        expect(b.rec().done).toBe(0);
        expect(losses(b)).toBe(0);
        seen = true;
      }
      b.end();
    }
    expect(seen).toBe(true);
  }, 120_000);

  it('a show half way is not saved: a walk picked up again starts at the challenge', () => {
    const h = atFair();
    let b = bot(h);
    b.accept();
    b.frames(1);
    b.start();
    b.herDing();
    b.end();
    expect(b.rec()).toMatchObject({ step: 2, done: 0 });
    b = bot(h);
    b.frames(1);
    expect(b.lent()).toBe(false);
    expect(flat(b.rival().position, L.HOME)).toBeLessThan(0.1);
    b.beside();
    expect(b.line()).toBe('E — start the show');
    b.end();
  }, 90_000);

  it('he walks, never slides, through nothing and under no ride, and never faster than a trot', () => {
    const b = bot(atFair());
    const solid = (p) => b.session.areaData.colliders.find((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.2);
    let was = null, wrong = [], walked = 0;
    b.watch.push(() => {
      const r = b.rival().position;
      if (was) {
        const step = flat(r, was);
        walked += step;
        const onRide = Math.hypot(r.x, r.z) < 5.1; // (on a horse, or leaping to or from one)
        if (step > 7 * DT && !onRide) wrong.push(`jumps ${step.toFixed(2)} m at ${r.x.toFixed(1)}, ${r.z.toFixed(1)}`);
        if (!onRide && r.y < 0.05) {
          if (solid(r)) wrong.push(`in a thing at ${r.x.toFixed(2)}, ${r.z.toFixed(2)}`);
          if (b.session.fair.sim.swept(r.x, r.z)) wrong.push(`under a ride at ${r.x.toFixed(2)}, ${r.z.toFixed(2)}`);
        }
      }
      was = r.clone();
    });
    b.accept();
    b.frames(45);
    b.start();
    b.show(true);
    b.frames(30);
    expect(walked).toBeGreaterThan(60);
    expect(wrong.slice(0, 5)).toEqual([]);
    b.end();
  }, 120_000);
});

describe('what a lost show writes, and what shows after three', () => {
  it('only the count of lost shows, however many ribbons she won in it', () => {
    let lostWithRibbons = false;
    for (let seed = 0; seed < 10 && !lostWithRibbons; seed++) {
      const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
      b.frames(0.5 + seed * 0.2);
      b.start();
      b.herDing();
      if (b.ribbonsOf('his') > 1) {
        b.ding({ run: 1.5, off: 0.8 }); // one ribbon, and a miss at the star
        b.herHop();
        b.hop({ at: Math.PI });
        b.over();
        expect(b.rec().best).toEqual([0, 0, 1, 0]);
        expect(b.rec()).toMatchObject({ step: 2, done: 0, flags: 0, keeps: 0 });
        lostWithRibbons = true;
      }
      b.end();
    }
    expect(lostWithRibbons).toBe(true);
  }, 90_000);

  it('after three lost shows the bull’s-eye and the star are visibly bigger; and the page keeps her best ribbons', () => {
    const plain = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 2, best: [0, 0, 2, 0] } }; return true; })));
    plain.frames(0.2);
    const small = [plain.thing('bull').scale.x, plain.thing('star').scale.x];
    plain.end();
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 2, best: [0, 0, 3, 0] } }; return true; })));
    b.frames(0.2);
    expect(b.thing('bull').scale.x).toBeGreaterThan(small[0] * 1.3);
    expect(b.thing('star').scale.x).toBeGreaterThan(small[1] * 1.2);
    b.end();
    const line = PLACE_STORIES.fair.journal.line({ step: 3, done: 1, best: [3, 2, 1, 0] });
    expect(line).toContain('bell 3');
    expect(line).toContain('star 2');
  }, 90_000);
});

describe('jobs and other cats', () => {
  it('the show waits while a job runs, and he naps rather than going quiet without a sign', () => {
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
    const job = { active: true, update() {}, dispose() {}, afterCamera() {}, offer() {} };
    const was = b.session.job;
    b.session.job = job;
    b.beside();
    expect(b.line() ?? '').not.toMatch(/show|rematch|challenge/);
    b.meow();
    expect(b.lent()).toBe(false);
    b.go(L.FLAG_ASK);
    expect(b.line() ?? '').not.toMatch(/star/);
    expect(b.rival().userData.pose).toBe('nap');
    b.session.job = was;
    b.beside();
    b.press('E — start the show');
    expect(b.lent()).toBe(true);
    // a job begun in the middle puts the show off, and gives everything back
    b.session.job = job;
    b.frames(0.5);
    expect(b.lent()).toBe(false);
    expect(b.offOnly()).toBe(false);
    expect(b.session.fair.show.people.filter((f) => f.v).every((f) => !f.person.holdFar)).toBe(true);
    b.session.job = was;
    expect(losses(b)).toBe(0);
    b.end();
  }, 90_000);

  // The music box's trouble waits on the near side of the merry-go-round, where she comes back from the bell for the star:
  // stopping there must not start that job and so end the show. The job stays open, and starts once the story is done with her.
  it('no place job begins in the middle of the demo, the practice or the show; the music box waits its turn', () => {
    const b = bot(atFair());
    const tune = RECIPES.find((r) => r.id === 'fair-tune');
    const job = { active: true, over: false, recipe: tune, update() {}, dispose() {}, afterCamera() {}, offer() {} };
    const set = createJobSet({ session: b.session }, [tune], () => job, null, (r, at) => createTroubleCue(r, at));
    b.session.job = set;
    b.watch.push((at) => set.update(DT, 0, at, null, b.session));
    const south = () => { b.go(MGR_SOUTH); b.frames(3); };
    const AWAY = { x: 12, z: 9 }; // out of the box's notice
    const held = (what) => { expect(set.active, what).toBe(false); expect(set.troubles, what).toEqual(['fair-tune']); };
    b.accept();
    south();
    held('while he shows the tricks');
    b.go(AWAY);
    b.frames(70);
    b.go(L.FLAG_ASK);
    b.press('E — practise the star hop');
    south();
    held('in the practice');
    b.go(L.FLAG_ASK);
    b.press('E — stop the star hop');
    b.go(AWAY);
    b.start();
    b.herDing();
    // His roll is the walk's own chance, and a level show waits for her next Ding!. So she draws level here every time,
    // whatever he rolled, and loses the one more Ding!: that settles it, and both ways on are walked on every run.
    b.drawLevel(b.ribbonsOf('his'), () => {
      south();
      held('in the show, at her turn for the star');
      expect(b.lent()).toBe(true);
    });
    b.until('one more Ding!', () => b.turn() === 'hers', 90);
    south();
    held('in the show, at one more Ding! after a draw');
    expect(b.lent()).toBe(true);
    b.ding({ off: 3 });
    b.over();
    expect(losses(b)).toBe(1);
    south();
    // the show over, the box is hers to notice: with a story step still open it is offered quietly (E), else it starts at once (play-test 13)
    if (!set.active) set.lift(b.session.cat.position)?.then();
    expect(set.active, 'the show over, the box is hers to notice').toBe(true);
    b.end();
  }, 90_000);

  it('walking right away puts the show off, and the crowd goes back to its stroll', () => {
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; })));
    b.start();
    b.frames(10);
    b.go({ x: -38, z: -30 });
    b.frames(60);
    expect(b.lent()).toBe(false);
    expect(b.session.fair.show.visitors.list.some((v) => v.led)).toBe(false);
    expect([b.ribbonsOf('his'), b.ribbonsOf('hers')]).toEqual([0, 0]);
    expect(losses(b)).toBe(0);
    b.end();
  }, 90_000);

  it('a second cat on this screen puts the show off and closes the leg-up', () => {
    const b = bot(atFair(friendSave));
    b.start('E — ask for a rematch');
    expect(b.lent()).toBe(true);
    coop.two = true;
    try {
      b.frames(0.2);
      expect(b.lent()).toBe(false);
      expect(b.offOnly()).toBe(false);
      expect(b.thing('chalk').visible).toBe(false);
      b.go(L.MARKS[L.ROSETTE_MARK].mark);
      b.frames(30);
      b.jump();
      expect(b.session.perched).toBeFalsy();
    } finally { coop.two = false; }
    b.frames(0.2);
    expect(b.thing('chalk').visible).toBe(true);
    b.end();
  }, 90_000);

  it('rooms have none of it: no rival, no props, the stray as ever, no way up', () => {
    const b = bot(atFair(friendSave), { roomSeed: 1234 });
    b.frames(1);
    expect(b.session.story).toBeNull();
    expect(b.session.scene.getObjectByName('fairStory:rival')).toBeUndefined();
    expect(b.session.scene.getObjectByName('fairStory:rosette')).toBeUndefined();
    const stray = b.session.scene.getObjectByName('fair:stray');
    if (stray) expect(stray.userData.away).toBeFalsy();
    b.go(L.MARKS[L.ROSETTE_MARK].mark);
    b.frames(40);
    b.jump();
    expect(b.session.perched).toBeFalsy();
    b.end();
  }, 90_000);
});

describe('the leg-up', () => {
  const onMark = (b, i) => {
    b.go({ x: L.MARKS[i].mark.x, z: L.MARKS[i].mark.z });
    b.until('he comes and crouches', () => flat(b.rival().position, L.MARKS[i].crouch) < 0.15 && b.rival().userData.pose === 'stalk', 60);
  };

  it('from his back a jump reaches the roof only from the mark under the rosette; down again to free grass', () => {
    const b = bot(atFair(friendSave));
    b.frames(1);
    expect(b.thing('rosette').visible).toBe(true);
    for (const i of [0, 2]) {
      onMark(b, i);
      expect(climbBadge(b.session, b.player, b.h.progression.state)).toBe('up');
      b.jump();
      expect(b.session.perched?.storyBack).toBe(true);
      expect(b.player.perchY).toBeCloseTo(L.BACK_Y);
      b.jump(); // not the rosette's side: up, and down again to the grass
      expect(b.session.perched).toBeNull();
      expect(b.player.perchY).toBe(0);
      expect(walkable(b.session.areaData, b.session.cat.position.x, b.session.cat.position.z)).toBe(true);
      b.frames(2);
    }
    onMark(b, L.ROSETTE_MARK);
    b.jump();
    expect(b.session.perched?.storyBack).toBe(true);
    expect(climbBadge(b.session, b.player, b.h.progression.state)).toBe('up');
    b.jump();
    expect(b.session.perched).toMatchObject({ y: L.ROOF.y, storyRoof: true });
    expect(b.player.perchY).toBeCloseTo(L.ROOF.y);
    const roof = b.session.scene.getObjectByName('bandstandRoof');
    expect(roof.userData.fadeHold).toBe(true); // the roof does not fade from under her
    b.frames(5);
    expect(b.session.perched?.storyRoof).toBe(true);
    expect(climbBadge(b.session, b.player, b.h.progression.state)).toBe('down');
    // looking out from up there, the camera is over the middle: the gold finial does not stand in front of her
    const finial = b.session.scene.getObjectByName('bandstandFinial');
    expect(finial).toBeTruthy();
    b.camera.position.set(L.BAND.x + 0.2, 4.9, L.BAND.z - 0.5);
    b.frames(0.2);
    expect(finial.visible).toBe(false);
    b.camera.position.set(L.ROOF.x + 3, 4.9, L.ROOF.z - 4);
    b.frames(0.2);
    expect(finial.visible).toBe(true);
    b.camera.position.set(L.BAND.x, 4.9, L.BAND.z);
    b.frames(0.2);
    // getting down: the jump button, as off any perch
    b.jump();
    expect(b.player.perchY).toBeLessThan(1);
    b.frames(1);
    expect(roof.userData.fadeHold).toBeFalsy();
    expect(finial.visible).toBe(true);
    b.end();
  }, 90_000);

  it('getting down with the stick is the walk’s own: she is let down onto free grass', async () => {
    const { stickTakesOff } = await import('../src/climbing.js');
    const b = bot(atFair(friendSave));
    onMark(b, L.ROSETTE_MARK);
    b.jump();
    b.jump();
    b.player.inputActive = true;
    expect(stickTakesOff(b.session, true)).toBe(true);
    b.session.perched = null;
    b.player.perchY = 0;
    expect(walkable(b.session.areaData, b.session.cat.position.x, b.session.cat.position.z)).toBe(true);
    b.end();
  }, 90_000);

  it('there is no way up without him: no perch of the walk reaches the roof, even with Spring Paws, nor does a jump on a mark', () => {
    const b = bot(atFair(friendSave));
    const spring = { ...climbBudget({}), climb: SPRING_PAWS_CLIMB };
    for (const p of b.session.areaData.perches) {
      expect(p.storyRoof).toBeFalsy();
      if (flat(p, L.ROOF) < 8) expect(canReach(L.ROOF, p, p.y, spring), p.label).toBe(false);
    }
    // on the mark, before he has crouched: an ordinary pounce
    b.go(L.MARKS[L.ROSETTE_MARK].mark);
    b.session.pounceCooldown = 0;
    b.jump();
    expect(b.session.perched).toBeFalsy();
    b.end();
  }, 90_000);

  it('before he is her friend there are no marks and he does not come', () => {
    const b = bot(atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 2 } }; return true; })));
    b.go(L.MARKS[L.ROSETTE_MARK].mark);
    b.frames(20);
    expect(b.thing('chalk').visible).toBe(false);
    expect(flat(b.rival().position, L.HOME)).toBeLessThan(0.1);
    b.end();
  }, 90_000);

  it('after winning, the rosette, the collar, the bests and the leg-up are back on the next walk, and after two devices meet', () => {
    const h = atFair((p) => p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; }));
    let b = bot(h);
    b.start();
    b.show(true);
    for (let i = 0; i < 8 && !b.rec().done; i++) { b.frames(4); b.start('E — one more show'); b.show(true); }
    b.end();
    const won = h.progression.state.placeStories.fair;
    // the other device only practised, and lost twice
    const merged = mergePlaceStories({ fair: { step: 2, best: [1, 0, 2, 0] } }, { fair: won }, null, false);
    expect(merged.fair).toMatchObject({ step: 3, done: 1, flags: 1, keeps: 3 });
    expect(merged.fair.best[0]).toBe(3);
    expect(merged.fair.best[2]).toBe(Math.max(2, won.best[2]));
    expect(storyWearOwned(merged)).toContain('spangledcollar');
    const round = sanitizeSave(JSON.parse(JSON.stringify({ ...h.progression.state, placeStories: merged })));
    expect(round.placeStories.fair).toMatchObject({ done: 1, flags: 1, keeps: 3 });
    b = bot(h);
    b.frames(1);
    expect(b.thing('rosette').visible).toBe(true);
    onMark(b, L.ROSETTE_MARK);
    b.jump();
    b.jump();
    expect(b.session.perched?.storyRoof).toBe(true);
    b.end();
  }, 120_000);
});

describe('its words', () => {
  it('are plain in both word sets, never say "kit", and the card tells only what she has done', () => {
    withOffWords(() => {
      const row = PLACE_STORIES.fair;
      const full = { step: 3, done: 0, flags: 1, keeps: 3, best: [3, 3, 4, 0], time: [], slot: [] };
      const cards = [placeStoryCard('fair', {}, true), placeStoryCard('fair', { placeStories: { fair: { step: 1 } } }, true), placeStoryCard('fair', { placeStories: { fair: { ...full, done: 1 } } }, true)];
      const texts = [...cards.flatMap((c) => [c.title, ...c.lines]), row.journal.title, row.journal.line({ ...full, done: 1 }), row.journal.line(full), row.wear[0].name];
      expect(texts.map((s) => bannedIn(s)).filter(Boolean)).toEqual([]);
      expect(texts.filter((s) => /\bkits?\b/i.test(s))).toEqual([]);
    });
    expect(placeStoryCard('fair', {}, true).lines.join(' ')).not.toMatch(/friend|roof|rosette|collar/i);
    expect(placeStoryCard('fair', { placeStories: { fair: { step: 1 } } }, true).lines.join(' ')).not.toMatch(/friend|roof|rosette|collar/i);
    expect(sanitizeSave({ version: 4 }).unlocked.accessories).not.toContain('spangledcollar');
    expect(PLACE_STORIES.fair.quiet).toBeUndefined(); // the three place jobs stay open
  });
});
