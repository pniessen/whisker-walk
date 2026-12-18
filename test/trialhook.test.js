import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { COURSE_AREAS, trialOfferDue, wantsTrialChunk, startTrials, loadTrials } from '../src/game/trialhook.js';
import { quietMoment, walkQuietFacts, runnerOpts } from '../src/trials/hookup.js';
import { COURSE_AREAS_FOR } from '../src/trials/courses.js';
import { PLACE_FILES } from '../src/trials/places.js';
import { FLAT_GROUND } from '../src/ground.js';
import { coop } from '../src/coopseam.js';
import { readSource } from './helpers/readsrc.js';

// The start-up half of skill trials (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.3, §5, §6.3, §6.8):
// when an offer is due and when the lazy trial chunk is wanted; and, from the chunk (src/trials/hookup.js), what the runner
// is handed and when a moment is quiet enough to offer.
const ready = (extra = {}) => ({ feats: { leap: 15 }, skills: [], ...extra });
const SOLO = { solo: true };

describe('trialOfferDue', () => {
  it('offers Long Leap on the Rooftops with a full bar on a solo walk', () => {
    expect(trialOfferDue(ready(), 'roofs', SOLO)).toBe('long-leap');
  });
  it('offers it at Lighthouse Point too', () => {
    expect(trialOfferDue(ready(), 'lighthouse', SOLO)).toBe('long-leap');
  });
  it('waits in a place with no course (the park)', () => {
    expect(trialOfferDue(ready(), 'park', SOLO)).toBeNull();
  });
  it('waits on a co-walk or in couch co-op (not solo)', () => {
    expect(trialOfferDue(ready(), 'roofs', { solo: false })).toBeNull();
    expect(trialOfferDue(ready(), 'roofs', /** @type {any} */ ({}))).toBeNull();
  });
  it('is not offered once held', () => {
    expect(trialOfferDue(ready({ skills: ['long-leap'] }), 'roofs', SOLO)).toBeNull();
  });
  it('is not offered with 14 leaps', () => {
    expect(trialOfferDue({ feats: { leap: 14 }, skills: [] }, 'roofs', SOLO)).toBeNull();
  });
  it('survives a hostile state', () => {
    for (const s of [null, undefined, 7, 'x', [], { feats: null }]) expect(trialOfferDue(s, 'roofs', SOLO)).toBeNull();
  });
});

describe('wantsTrialChunk', () => {
  it('is wanted when the offer is due', () => {
    expect(wantsTrialChunk(ready(), 'roofs', SOLO)).toBe(true);
  });
  it('is wanted for the held skill in a course place (the replay marker)', () => {
    expect(wantsTrialChunk(ready({ skills: ['long-leap'] }), 'roofs', SOLO)).toBe(true);
    expect(wantsTrialChunk({ feats: { leap: 3 }, skills: ['long-leap'] }, 'lighthouse', SOLO)).toBe(true);
  });
  it('is not wanted at the park', () => {
    expect(wantsTrialChunk(ready(), 'park', SOLO)).toBe(false);
    expect(wantsTrialChunk(ready({ skills: ['long-leap'] }), 'park', SOLO)).toBe(false);
  });
  it('is not wanted when not solo, even with the skill held', () => {
    expect(wantsTrialChunk(ready(), 'roofs', { solo: false })).toBe(false);
    expect(wantsTrialChunk(ready({ skills: ['long-leap'] }), 'roofs', { solo: false })).toBe(false);
  });
  it('is not wanted at the lighthouse before the bar is full (its course has no lock to show)', () => {
    expect(wantsTrialChunk({ feats: { leap: 14 }, skills: [] }, 'lighthouse', SOLO)).toBe(false);
  });
  it('is wanted on the roofs before the bar is full, for the lock on the tank (the Long Leap job), and not once held and replayed elsewhere', () => {
    expect(wantsTrialChunk({ feats: { leap: 14 }, skills: [] }, 'roofs', SOLO)).toBe(true);
    expect(wantsTrialChunk({ feats: { leap: 14 }, skills: [] }, 'roofs', { solo: false })).toBe(false);
  });
});

describe('COURSE_AREAS', () => {
  it("is the start-up copy of the chunk's course places (Long Leap's, and the movement skills' in their own place files)", async () => {
    const extra = (await Promise.all(Object.values(PLACE_FILES).map((load) => load()))).flatMap((m) => m.COURSES);
    expect(Object.keys(COURSE_AREAS)).toEqual(['long-leap', 'spring-paws', 'tightrope-tail', 'sure-claws', 'sea-legs', 'fence-runner', 'long-zoomies']);
    for (const [id, areas] of Object.entries(COURSE_AREAS)) expect([...areas]).toEqual(COURSE_AREAS_FOR(id, extra));
    expect([...new Set(extra.map((c) => c.area))].sort()).toEqual(Object.keys(PLACE_FILES).sort());
  });
});

// Review Focus #1: an offer at a bad moment. It waits for a quiet moment on the ground or a roof.
describe('quietMoment', () => {
  const QUIET = { traversalBusy: false, grounded: true, cardOpen: false, paused: false, fighting: false, jobBoxOpen: false, storyCardOpen: false };
  it('is quiet once she is grounded with nothing open', () => {
    expect(quietMoment(QUIET)).toBe(true);
  });
  it('is not quiet mid-hop or on a crossing (the traversal is busy)', () => {
    expect(quietMoment({ ...QUIET, traversalBusy: true })).toBe(false);
  });
  it('is not quiet in the air (a pounce hop)', () => {
    expect(quietMoment({ ...QUIET, grounded: false })).toBe(false);
  });
  it('is not quiet over the story card, the pause card, a fight, a job box or another card', () => {
    expect(quietMoment({ ...QUIET, storyCardOpen: true })).toBe(false);
    expect(quietMoment({ ...QUIET, paused: true })).toBe(false);
    expect(quietMoment({ ...QUIET, fighting: true })).toBe(false);
    expect(quietMoment({ ...QUIET, jobBoxOpen: true })).toBe(false);
    expect(quietMoment({ ...QUIET, cardOpen: true })).toBe(false);
  });
});

// The same moments read off a real walk's state: the session's traversal, story card, fight and job, the player's hop
// and engagement, the pause overlay and the skill-unlock card queue.
describe('walkQuietFacts', () => {
  const overlayOf = ({ hidden = true, resume = false } = {}) => ({ classList: { contains: (c) => c === 'hidden' && hidden }, querySelector: (q) => (q === '#btn-resume' && resume ? {} : null) });
  const calm = () => ({
    session: { traversal: { busy: false }, storyCard: { isOpen: () => false }, clanFight: { uiShowing: null }, fight: null, job: null, findCard: null, crossing: null, walkingOn: false },
    player: { engaged: true, hopY: 0 },
    overlay: overlayOf(),
    celebration: { pending: 0 },
  });
  const quiet = (w) => quietMoment(walkQuietFacts(w.session, w));

  it('a calm walk on the ground is quiet', () => {
    expect(quiet(calm())).toBe(true);
  });
  it('mid-hop or on a crossing: not quiet', () => {
    const w = calm(); w.session.traversal.busy = true;
    expect(quiet(w)).toBe(false);
  });
  it('in a pounce hop: not quiet', () => {
    const w = calm(); w.player.hopY = 0.2;
    expect(quiet(w)).toBe(false);
  });
  it('over the story card: not quiet', () => {
    const w = calm(); w.session.storyCard = { isOpen: () => true };
    expect(quiet(w)).toBe(false);
  });
  it('paused (the pause card, or not engaged): not quiet', () => {
    const a = calm(); a.overlay = overlayOf({ hidden: false, resume: true });
    expect(quiet(a)).toBe(false);
    const b = calm(); b.player.engaged = false;
    expect(quiet(b)).toBe(false);
  });
  it('in a fight (the challenge, the fight sheet, a fight in progress): not quiet', () => {
    for (const ui of ['challenge', 'fight']) {
      const w = calm(); w.session.clanFight.uiShowing = ui;
      expect(quiet(w)).toBe(false);
    }
    const w = calm(); w.session.fight = {};
    expect(quiet(w)).toBe(false);
  });
  it('while a place job runs, or its finish box is up: not quiet; once it is over: quiet', () => {
    const w = calm(); w.session.job = { active: true, done: false, over: false };
    expect(quiet(w)).toBe(false);
    w.session.job = { active: false, done: true, over: false };
    expect(quiet(w)).toBe(false);
    w.session.job = { active: false, done: true, over: true };
    expect(quiet(w)).toBe(true);
  });
  it('over another card (an unlock card, the find card, a crossing card, an overlay): not quiet', () => {
    const a = calm(); a.celebration.pending = 1;
    expect(quiet(a)).toBe(false);
    const b = calm(); b.session.findCard = { id: 'x' };
    expect(quiet(b)).toBe(false);
    const c = calm(); c.session.crossing = { to: 'park' };
    expect(quiet(c)).toBe(false);
    const d = calm(); d.overlay = overlayOf({ hidden: false });
    expect(quiet(d)).toBe(false);
  });
  it('a session with nothing loaded yet is still read safely', () => {
    expect(quietMoment(walkQuietFacts(/** @type {any} */ ({}), { player: { engaged: true, hopY: 0 } }))).toBe(true);
  });
});

describe('startTrials', () => {
  function harness({ state = ready(), areaId = 'roofs', roomSeed = undefined } = {}) {
    const made = [];
    const progression = { state };
    const store = { current: /** @type {any} */ (null), isCurrent(s) { return store.current === s; } };
    const session = /** @type {any} */ ({ scene: {}, cat: {}, traversal: { busy: false }, ground: {}, reducedMotion: false, walkTime: 4 });
    store.current = session;
    const shown = [];
    let loads = 0;
    const ctx = {
      sessionStore: store, progression, areaId, roomSeed, hud: {}, player: { engaged: true, hopY: 0 }, overlay: null, celebration: { pending: 0 },
      note: () => {}, onPass: (id) => shown.push(id),
      load: async () => { loads++; return { runnerOpts, createTrialRunner: (opts) => { const r = { opts, busy: false, update() {}, dispose() {} }; made.push(r); return r; } }; },
    };
    return { session, ctx, made, shown, store, loads: () => loads };
  }
  const settle = () => new Promise((r) => setTimeout(r, 0));

  it('loads the runner on a solo walk in a course place, onto session.trial, with the offer due', async () => {
    const h = harness();
    startTrials(h.session, h.ctx);
    expect(h.session.trial).toBeNull();
    await settle();
    expect(h.made.length).toBe(1);
    expect(h.session.trial).toBe(h.made[0]);
    const o = h.made[0].opts;
    expect(o.offerDue).toBe('long-leap');
    expect(o.areaId).toBe('roofs');
    expect(o.scene).toBe(h.session.scene);
    expect(o.cat).toBe(h.session.cat);
    expect(o.traversal).toBe(h.session.traversal);
    expect(o.now()).toBe(4);
    expect(o.quiet()).toBe(true);
    h.session.traversal.busy = true;
    expect(o.quiet()).toBe(false);
    o.onPass('long-leap');
    expect(h.shown).toEqual(['long-leap']);
  });

  it('stops offering while cat two is in (couch co-op joined mid-walk)', async () => {
    const h = harness();
    startTrials(h.session, h.ctx);
    await settle();
    coop.two = true;
    try { expect(h.made[0].opts.quiet()).toBe(false); } finally { coop.two = false; }
    expect(h.made[0].opts.quiet()).toBe(true);
  });

  it('the real chunk loads and makes a runner that is not busy', async () => {
    const h = harness();
    // the game hands the runner a real Scene, cat group and ground (walk.js createSession); the harness's {} stand-ins have none of them
    h.session.scene = new THREE.Scene(); h.session.cat = new THREE.Group(); h.session.ground = FLAT_GROUND;
    delete h.ctx.load;
    startTrials(h.session, h.ctx);
    await loadTrials();
    await vi.waitFor(() => expect(h.session.trial).toBeTruthy()); // the place's own course file comes first
    expect(h.session.trial).toBeTruthy();
    expect(h.session.trial.busy).toBe(false);
    h.session.trial.update(0.016);
    h.session.trial.dispose();
  });

  it('loads nothing at the park, in a room, or in couch co-op', async () => {
    const park = harness({ areaId: 'park' });
    startTrials(park.session, park.ctx);
    const room = harness({ roomSeed: 12 });
    startTrials(room.session, room.ctx);
    const couch = harness();
    coop.two = true;
    try { startTrials(couch.session, couch.ctx); } finally { coop.two = false; }
    await settle();
    expect([park.loads(), room.loads(), couch.loads()]).toEqual([0, 0, 0]);
    expect(park.session.trial).toBeNull();
  });

  it('drops a runner that arrives after the walk ended', async () => {
    const h = harness();
    startTrials(h.session, h.ctx);
    h.store.current = null; // freeWalk
    await settle();
    expect(h.made.length).toBe(0);
    expect(h.session.trial).toBeNull();
  });

  it('a leap that fills the bar mid-walk loads it then, once', async () => {
    const h = harness({ state: { feats: { leap: 14 }, skills: [] }, areaId: 'lighthouse' });
    startTrials(h.session, h.ctx);
    await settle();
    expect(h.loads()).toBe(0);
    h.session.trialWake(); // a leap landed, still 14
    await settle();
    expect(h.loads()).toBe(0);
    h.ctx.progression.state.feats.leap = 15;
    h.session.trialWake();
    h.session.trialWake();
    await settle();
    expect(h.loads()).toBe(1);
    h.session.trialWake();
    await settle();
    expect(h.loads()).toBe(1);
    expect(h.session.trial).toBe(h.made[0]);
  });
});

describe('the start-up hook stays small', () => {
  it('trialhook.js never imports the trial chunk statically (only through import())', () => {
    const src = readSource('src/game/trialhook.js');
    expect(src).not.toMatch(/^\s*import\s[^(]*['"][^'"]*\/trials\//m);
    expect(src).not.toMatch(/^\s*export\s[^(]*\sfrom\s+['"][^'"]*\/trials\//m);
    expect(src).toContain("import('../trials/index.js')");
  });
});
