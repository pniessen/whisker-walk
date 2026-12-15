// CUE CHECKS (the automatic half of the all-areas playtest, 2026-12-11; findings in docs/reviews/playtest/cue-checks.md): what a player who knows
// nothing beforehand needs from a step. The map pin leads to a spot where the step really completes; the lights point the same way; E is only offered
// where it is answered; a job that blocks another says so. Each KNOWN_ list is today's known gaps: a NEW gap fails, a fixed one does not.
import './helpers/jobtools.js';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { walkHarness, areas, fakeDocument, anything } from './helpers/walkharness.js';
import { readSource } from './helpers/readsrc.js';
import { createPeopleKit } from '../src/people/index.js';
import { setCuesForced } from '../src/cues.js';

stubCanvasDocument({ measureText: 10 });
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { JOB_SET } = await import('../src/jobs/jobset.js');
const { loadPlace, loadCueKit, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { startJob } = await import('../src/jobs/live.js');
const { createJobSet } = await import('../src/jobs/notice.js');
const { createWalkErrands, ERRAND_SPOTS, errandsFor } = await import('../src/errands/index.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { memStorage } = await import('./helpers/walkharness.js');
const { loadPlaceStory } = await import('../src/placestory/hook.js');
const { createInteractions } = await import('../src/game/interactions.js');
const { sockCue, SOFT_BIT } = await import('../src/placestory/neighborhood/cue.js');
const { FLAG } = await import('../src/placestory/neighborhood/rules.js');
const NL = await import('../src/placestory/neighborhood/layout.js');

for (const p of JOB_PLACES) await loadPlace(p);
const RECIPES = JOB_PLACES.flatMap((p) => RECIPES_BY_PLACE[p] ?? []);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const onlyKnown = (found, known) => expect(found.filter((f) => !known.includes(f)), 'new gaps (see docs/reviews/playtest/cue-checks.md)').toEqual([]);
beforeAll(() => { setCuesForced(true); return loadCueKit(); });
afterAll(() => setCuesForced(null));

// ---- jobs: a player who only follows the map pin ----------------------------------------------------------------------------------------------
const KNOWN_STUCK_STEPS = []; // 'job-id step': the pin does not lead to a spot where the step completes
const STRIDE = 0.25; // metres a frame
const FRAMES = 900;
// What a step's own parts throw while she plays it (an effect that never appears). None today.
const KNOWN_ERRORS = [];

// One frame of her: toward the pin; once there, doing what the step's kind asks (the verb is the player's, only the WHERE is under test).
function actAt(r, step, walk, n) {
  const pin = r.session.cuePin, c = r.session.cat.position, way = step.mover?.way;
  let to = pin;
  if (way) { // (a led creature keeps to its own way, over water too)
    while (walk.at < way.length && dist(way[walk.at], c) < 0.3) walk.at++;
    if (walk.at < way.length) to = way[walk.at];
  }
  const d = dist(to, c), s = Math.min(d, STRIDE);
  if (d > 0) { c.x += ((to.x - c.x) / d) * s; c.z += ((to.z - c.z) / d) * s; }
  const near = to === pin && d - s < 0.3;
  c.y = near ? (step.where.y ?? 0) : 0;
  Object.assign(r.player, { speed: near ? 0 : 2, stalking: true, water: step.kind === 'wade' && near ? 'wade' : 'dry' });
  const holds = step.kind === 'carry' ? step.item : step.kind === 'reach' ? step.holding : null;
  if (holds && near && !r.session.carry.mouth.held) r.session.carry.mouth.held = { id: holds, job: true };
  r.session.pounceTime = step.kind === 'hunt' && near && n % 4 === 0 ? 1 : 0;
  if (step.kind === 'repeat' && n > 80) { // the pattern, in its order
    const p = step.points?.[step.order[r.job.run.snapshot().state.at]];
    if (p) { c.set(p.x, 0, p.z); if (n % 12 === 0) r.job.ask(); }
  }
}

describe('every job step, following only the map pin', () => {
  it('walks every recipe of every job place', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(48);
    expect(new Set(RECIPES.map((r) => r.id.split('-')[0])).size).toBeGreaterThanOrEqual(22);
  });
  it.each(RECIPES.map((r) => [r.id, r]))('%s: the pin is there on every step and the step completes at it', (id, raw) => {
    const dom = makeDom();
    // (watchers are left out: they judge HOW she walks there, and this player walks straight lines)
    const r = makeRig(startJob, { dom, recipe: { ...raw, steps: raw.steps.map(({ watcher, ...s }) => s) }, scene: new THREE.Scene(), people: createPeopleKit });
    const stuck = [];
    r.expectJobErrors(); // (checked here instead, against the known ones)
    try {
      const { steps } = r.job.recipe;
      r.at(steps[0].where.x + 14, 0, steps[0].where.z + 14);
      r.frame();
      for (let guard = 0; r.job.active && guard < 30; guard++) {
        const i = r.job.run.index, walk = { at: 0 };
        let pinned = false;
        for (let n = 1; n <= FRAMES && r.job.active && r.job.run.index === i; n++) {
          if (r.session.cuePin) { pinned = true; actAt(r, steps[i], walk, n); }
          r.frame();
        }
        const done = !r.job.active || r.job.run.index !== i;
        if (!done || !pinned) stuck.push(`${id} ${i + 1}`);
        if (!done) break;
      }
      onlyKnown(stuck, KNOWN_STUCK_STEPS);
      onlyKnown([...new Set(r.note.mock.calls.map((c) => `${id}: ${String(c[1]?.message ?? c[1]).replace(/\S*THREE\./, "THREE.")}`))], KNOWN_ERRORS);
    } finally {
      r.job.dispose();
      dom.restore();
    }
  });
});

describe('every light of a job step points where the pin does', () => {
  const near = (p, step, slack) => [step.where, step.itemAt, step.beacon.at, ...(step.items ?? [])].some((q) => q && dist(p, q) <= slack);
  // 'job-id step light': these lead on past the pin, toward where a later step ends (or, the kite's twinkles, stop at the climb short of it)
  const KNOWN_ASTRAY = ['roofs-kite 1 path', 'roofs-kite 2 stair', 'house-toymouse 1 path'];
  it('a light pool, the top stair and the end of a mote path each lie by something the step names', () => {
    const astray = [];
    let seen = 0;
    for (const r of RECIPES) {
      r.steps.forEach((step, i) => {
        const b = step.beacon ?? {}, slack = (step.where.r ?? 0) + 3;
        const ends = [...(b.pools ?? []).map((p) => ['pool', p]), ['stair', b.stairs?.at(-1)], ['path', b.path?.at(-1)]];
        for (const [what, p] of ends) {
          if (!p) continue;
          seen++;
          if (!near(p, step, Math.max(slack, (p.r ?? 0) + 3))) astray.push(`${r.id} ${i + 1} ${what}`);
        }
      });
    }
    expect(seen).toBeGreaterThan(0);
    onlyKnown(astray, KNOWN_ASTRAY);
  });
});

// ---- one job at a time: a job that blocks another says so ------------------------------------------------------------------------------------
// The places where a hand-built job (or an errand of the day) she has begun keeps the place's own Big Job from starting, and nothing says why.
const KNOWN_SILENT = ['farm', 'market', 'lighthouse', 'greenhouse', 'moon', 'reef', 'crystal', 'treehouse', 'jungle', 'snowville'];
const SHARED = JOB_PLACES.filter((p) => JOB_SET.some((j) => j.place === p && j.source === 'recipe') && JOB_SET.some((j) => j.place === p && j.source !== 'recipe'));

describe('a job that blocks another job', () => {
  it('knows the places that have both sorts', () => expect(SHARED.length).toBeGreaterThanOrEqual(10));
  it('either lets the noticed job start or says why not', () => {
    const silent = [];
    for (const place of SHARED) {
      const own = JOB_SET.find((j) => j.place === place && j.source !== 'recipe');
      const [recipe] = RECIPES_BY_PLACE[place];
      let said = 0, started = 0;
      const spy = new Proxy({}, { get: () => () => { said++; } });
      const session = { cat: { position: new THREE.Vector3() }, areaData: {}, hud: spy };
      const set = createJobSet({ session, scene: new THREE.Scene(), hud: spy, audio: spy, note: (_, e) => { throw e; } },
        [recipe], () => { started++; return null; }, null, () => ({ update: () => 'noticed', dispose() {} }));
      session.job = set;
      expect(set.claim(own.id), place).toBe(true);
      set.update(0.1, 0.1, session.cat.position, null, session);
      if (!started && !said) silent.push(place);
      set.release(own.id);
      set.update(0.1, 0.2, session.cat.position, null, session);
      expect(started, `${place}: free again, the noticed job starts`).toBeGreaterThan(0);
      set.dispose();
    }
    onlyKnown(silent, KNOWN_SILENT);
  });
});

// ---- E prompts --------------------------------------------------------------------------------------------------------------------------------
describe('an offered E is answered', () => {
  const KNOWN_UNHANDLED = ['stray-wait']; // (its line has no "E —": it only says to wait)
  it('every kind of prompt the game sets is handled by the E button', () => {
    const kinds = [...new Set([...readSource('src/game/interactprompts.js').matchAll(/s\.prompt = \{ kind: '([^']+)'/g)].map((m) => m[1]))];
    const handlers = readSource('src/game/interacthandle.js') + readSource('src/game/interactcarry.js');
    expect(kinds.length).toBeGreaterThan(5);
    onlyKnown(kinds.filter((k) => !handlers.includes(`'${k}'`)), KNOWN_UNHANDLED);
  });
});

// ---- errands: a player who only goes where the errand cue says ------------------------------------------------------------------------------
describe('every errand, following only what its cue marks', () => {
  const ERRANDS = Object.keys(ERRAND_SPOTS).flatMap((place) => errandsFor(place).map((kind) => [place, kind]));
  const KNOWN_ENDLESS = []; // 'place kind'
  const open = { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: [], waters: [], collectibles: [], pois: [] };
  const walk = (place) => {
    const cat = new THREE.Object3D(), spot = ERRAND_SPOTS[place];
    cat.position.set(150, 0, 150);
    const points = Object.values(spot).map((s) => ({ x: s.x + 14, z: s.z + 14 })); // (sniff needs places to hide things)
    const session = { cat, critters: { list: [] }, areaData: { ...open, pois: points }, race: null, job: null, scent: null, fx: null };
    const at = spot.race; // (a stand-in daily course: the real ones are test/errandrace.test.js's)
    if (at) session.race = { rings: [1, 2, 3, 4, 5].map((n) => ({ x: at.x + n * 3, z: at.z + (n % 2) * 2 })), dispose() {} };
    const log = createDiscoveryLog(createProgression(memStorage()));
    const errands = createWalkErrands(session, { scene: new THREE.Scene(), areaId: place, ground: FLAT_GROUND, seed: 1, log, hud: { setObjective() {} }, player: { stalking: true } });
    return { cat, session, errands };
  };
  it('walks every place and kind', () => expect(ERRANDS.length).toBeGreaterThan(100));
  it.each(ERRANDS)('%s %s: finishes at the spots it marks', (place, kind) => {
    const { cat, session, errands } = walk(place);
    const e = errands[kind];
    expect(e, 'built').toBeTruthy();
    let done = false;
    const start = e.cue().to;
    cat.position.set(start.x + 5, 0, start.z);
    for (let n = 0; n < 6000 && !done; n++) {
      const cue = e.cue(), to = cue.to;
      if (to) {
        const d = dist(to, cat.position), s = Math.min(d, 0.25);
        if (d > 0) { cat.position.x += ((to.x - cat.position.x) / d) * s; cat.position.z += ((to.z - cat.position.z) / d) * s; }
        cat.position.y = d - s < 1 ? (e.kind === 'hop' && e.state === 'running' ? (ERRAND_SPOTS[place].hop.course[cue.n ?? 0].y ?? 0) : 0) : 0;
      }
      if (kind === 'race') session.race.update(0.1, cat.position, null);
      else e.update(0.1);
      done = e.state === 'done';
    }
    errands.dispose();
    onlyKnown(done ? [] : [`${place} ${kind}`], KNOWN_ENDLESS);
  });
  it('an E offered by an errand start begins it, or its line says why not', () => {
    let offered = 0;
    for (const [place, kind] of ERRANDS.filter(([, k]) => k === 'lend' || k === 'stalk')) {
      for (const busy of [false, true]) {
        const { cat, session, errands } = walk(place);
        const spot = ERRAND_SPOTS[place][kind];
        cat.position.set(spot.x + 2, 0, spot.z);
        if (busy) session.job = { active: true };
        const offer = errands[kind].offer();
        if (offer) {
          offered++;
          expect(offer.line.length, `${place} ${kind}`).toBeGreaterThan(0);
          if (offer.run) { offer.run(); expect(errands[kind].state, `${place} ${kind}`).toBe('running'); expect(busy, `${place} ${kind}`).toBe(false); } // (E begins it)
          else { expect(busy, `${place} ${kind}`).toBe(true); expect(offer.note, `${place} ${kind}`).toBe(true); } // (or its line says why not)
        }
        errands.dispose();
      }
    }
    expect(offered).toBeGreaterThan(0);
  });
});

// ---- stories: a player who only follows the pin and presses E when offered ------------------------------------------------------------------
describe('place stories, following only the pin and the E offers', () => {
  // The two whose whole story goes that way today: they must go on doing so. (The others need a verb, a height or a clock: the report.)
  const BY_PIN = [['seaside', 2], ['lighthouse', 3]]; // place, the saved step when nothing is left to point at
  it.each(BY_PIN)('%s: from its first step to its end', async (place, last) => {
    const was = { doc: globalThis.document, loc: globalThis.location };
    globalThis.location = { search: '?raft=1&pocket=1&roundup=1&teasel=1&jobs=0' };
    globalThis.document = fakeDocument();
    try {
      await areas.ensureAll([place]);
      await loadPlaceStory(place, false, (_, err) => { throw err; });
      const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); p.state.skills = ['long-leap']; p.state.catStats.tabby = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] }; p.state.trialRule = 1; p.state.journal.lhjobkitten = 2; } });
      h.w.startWalk({ areaOverride: place });
      const session = h.getSession();
      let line = null, t = 0;
      const player = { perchY: 0, speed: 0, halt() {}, viewYaw: () => 0, setViewYaw() {}, forward: () => new THREE.Vector3(0, 0, -1), stalking: false, zooming: false, inWater: false, swimming: false, inputActive: false, canFloat: false, pounce() {} };
      const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
        hud: { setPrompt: (s) => { line = s; }, toast() {}, setObjective() {}, setBadges() {}, setCamera() {} }, audio: anything(), catVoice() {}, petNameFor: () => 'x' });
      session.strayCats.nearest = () => null; session.critters.list.length = 0; session.secrets.list.length = 0;
      const frames = (n) => { for (let i = 0; i < n; i++) { t += 0.05; session.story.update(0.05, t, session.cat.position); session.story.afterCamera(0.05); session.carry?.items.update(); } };
      frames(40);
      let pressed = 0;
      for (let k = 0; k < 60 && session.cuePin; k++) {
        const pin = session.cuePin;
        session.cueAsk(); // the Pillar comes when she asks: it stands where the pin is
        const pillar = session.scene.getObjectByName('cue:pillar');
        if (pillar) expect(dist(pillar.position, pin), `${place}: the Pillar and the pin`).toBeLessThan(2.1);
        session.cat.position.set(pin.x, pillar?.position.y ?? 0, pin.z);
        frames(30);
        api.updateInteractions(session);
        if (session.prompt && line) { pressed++; api.handleInteract(session); }
        frames(20);
        if (!session.cuePin) frames(60);
      }
      expect(pressed).toBeGreaterThan(0);
      expect(session.cuePin, `${place}: the pin led to the end`).toBeFalsy();
      expect(h.progression.state.placeStories[place].step).toBe(last);
      h.w.endWalk();
    } finally {
      globalThis.document = was.doc;
      globalThis.location = was.loc;
    }
  }, 60000);

  // The Neighbourhood nest: the mouse hands the big towel and the wet flannel straight back, and only the pompom warms it.
  const KNOWN_LOOPS = []; // the soft thing the pin leads to, again and again, after the mouse refused it
  it('after the mouse refuses a soft thing, the pin leads to another', () => {
    const st = { trail: 0, flags: FLAG.THREAD | FLAG.DRAG | FLAG.HOOK_DOG | FLAG.HOOK_SQUIRREL | FLAG.HOOK_MOUSE | FLAG.NAMED | FLAG.NEST, mouth: '', open: false };
    // (from the nest the towel is nearest; then she has been refused the towel, then the flannel too)
    const loops = [['towel'], ['towel', 'flannel']].flatMap((no) => {
      const refused = no.reduce((bits, id) => bits | SOFT_BIT[id], 0);
      const cue = sockCue({ st, lying: ['pompom', 'flannel', 'towel'], fetched: false, following: false, canOpen: false, refused }, NL.NEST, { watching() {}, everybody() {} });
      return no.filter((id) => dist(cue.goal, NL.SOFT[id]) < 0.5);
    });
    onlyKnown(loops, KNOWN_LOOPS);
  });
});
