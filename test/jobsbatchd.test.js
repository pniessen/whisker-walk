import './helpers/jobtools.js';
// Job sets B2, batch D: pines-owl, pines-frog, gorge-glitter, gorge-toy. A bot walks each from its trouble cue to the finish through the real recipe, the real job set and the real Pines and
// Gorge: every leg she takes is ground a cat can walk, every retry loses nothing, the job pays the standard pay and is recorded, and nothing but the premise and the finish is ever said.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { floodGorge } from './helpers/gorgeflood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { memoryStorage } from './helpers/storage.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { createCarryables } from '../src/carryables.js';
import { createProgression } from '../src/progression.js';
import { createDiscoveryLog, AWARDS } from '../src/discoveries.js';
import { bus } from '../src/events.js';

stubCanvasDocument();
const pinesWorld = await import('../src/world/pines.js');
const gorgeWorld = await import('../src/world/gorge.js');
const { RECIPES: PINES } = await import('../src/jobs/places/pines.js');
const { RECIPES: GORGE } = await import('../src/jobs/places/gorge.js');
const P = await import('../src/jobs/places/pinesdata.js');
const G = await import('../src/jobs/places/gorgedata.js');
const { FEATHER_ID } = await import('../src/jobs/places/pinesacts.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { createJobSet, troubleAnchor, troubleVoice, NOTICE_R } = await import('../src/jobs/notice.js');
const { CUE_VOICES } = await import('../src/jobs/cuesound.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { triangleCount } = await import('../src/jobs/places/docksprops.js');

const pines = pinesWorld.build(new THREE.Scene());
const gorge = gorgeWorld.build(new THREE.Scene());
const recipe = (list, id) => list.find((r) => r.id === id);
const OWL = recipe(PINES, 'pines-owl'), FROG = recipe(PINES, 'pines-frog'), GLITTER = recipe(GORGE, 'gorge-glitter'), TOY = recipe(GORGE, 'gorge-toy');
const JOBS = [OWL, FROG, GLITTER, TOY];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gorgeY = floodGorge().ground;
const gorgeClear = (x, z) => gorge.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + 0.2);
const pinesFlood = floodFrom(pines, pines.spawn, (x, z) => isWalkableAt(pines, x, z));

// where a cat can be: in the Pines dry ground, the wadeable band, or up on the low Frog Stone; in the Gorge a step the ground allows, clear of the rocks
const PLACES = {
  pines: { area: pines, spawn: pines.spawn, y: () => 0, ok: (_a, b) => isWalkableAt(pines, b.x, b.z) || isWadeableAt(pines, b.x, b.z) || dist(b, P.STONE_PERCH) < 2 },
  gorge: { area: gorge, spawn: gorge.spawn, y: (x, z) => gorgeY.y(x, z), ok: (a, b) => gorgeY.canStep(a.x, a.z, b.x, b.z) && gorgeClear(b.x, b.z) },
};

let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

function walk(R, { seed = 1, reducedMotion = false } = {}) {
  const place = PLACES[R.place];
  const progression = createProgression(memoryStorage());
  const log = createDiscoveryLog(progression);
  const said = [];
  const off = bus.on('discovery', (e) => said.push(e.label));
  const items = createCarryables(scene, [], { ground: { y: place.y } });
  const frogs = [{ type: 'frog', hidden: false, spottable: true, group: { visible: true } }];
  const race = { group: new THREE.Group(), promptAt: () => 'race' };
  const moments = [{ id: 'frog-plop' }, { id: 'other' }];
  const rig = makeRig((c) => {
    Object.assign(c.session, { carry: { mouth: { held: null }, items }, critters: { list: frogs }, areaData: { moments }, race });
    c.session.cat.position.set(place.spawn.x, place.y(place.spawn.x, place.spawn.z), place.spawn.z);
    const set = createJobSet(c, [R], (r, saved) => startJob({ ...c, recipe: r, saved }), null);
    c.session.job = set;
    return set;
  }, { dom, recipe: R, scene, ground: { y: place.y }, progression, log, roomSeed: seed, reducedMotion });
  const s = rig.session, pl = rig.player;
  const pos = s.cat.position;
  const w = {
    rig, s, pl, pos, progression, said, off, items, frogs, race, moments, place,
    set: rig.job,
    get step() { return rig.job.run?.index ?? -1; },
    frame(n = 1) { for (let i = 0; i < n; i++) rig.frame(0.1); },
    still() { pl.speed = 0; pl.inputActive = false; pl.stalking = false; pl.zooming = false; },
    // one tenth of a second toward `to`, every move checked against the place
    move(to, speed = 2.4, { stalk = false, run = false } = {}) {
      const d = dist(pos, to);
      const m = Math.min(speed * 0.1, d);
      if (d > 1e-6) {
        const next = { x: pos.x + ((to.x - pos.x) / d) * m, z: pos.z + ((to.z - pos.z) / d) * m };
        expect(place.ok(pos, next), `${R.id}: cannot walk to ${next.x.toFixed(2)},${next.z.toFixed(2)}`).toBe(true);
        pos.set(next.x, place.y(next.x, next.z), next.z);
      }
      pl.speed = speed; pl.inputActive = true; pl.stalking = stalk; pl.zooming = run;
      w.frame();
      return dist(pos, to) < 1e-6;
    },
    go(points, speed, opts, until = () => false) {
      for (const p of points) for (let i = 0; i < 2000 && !until(); i++) if (w.move(p, speed, opts)) break;
      w.still();
    },
    named: (n) => scene.children.find((o) => o.name === n),
    hold(id) { items.hold(id, new THREE.Group()); s.carry.mouth.held = { id, job: true }; },
    stamps: () => rig.job.run.stamps(),
    // the end: the ending and the finish box play out; what was paid and recorded
    finish() {
      w.still(); w.frame(150);
      expect(rig.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
      expect(w.set.done).toBe(true);
      expect(progression.state.points).toBe(AWARDS.placejob + AWARDS.placejobfirst);
      expect(progression.state.jobs.done[R.id]).toBe(1);
      expect(progression.state.jobs.last[R.place]).toBe(R.id);
      expect(said).toEqual([jobText(R, 'finish'), phrase('job.first')]);
      expect(rig.hud.toast).not.toHaveBeenCalled();
      expect(rig.hud.setHint).not.toHaveBeenCalled();
      expect(rig.hud.setObjective).not.toHaveBeenCalled();
      expect(race.group.visible).toBe(true);
      expect(race.promptAt()).toBe('race');
      w.set.dispose(); off();
    },
  };
  return w;
}

// From the spawn, along `way`, to the trouble: it waits with a sound, a twinkle and a little creature, no words, and noticing it starts the job.
function notice(w, R, way) {
  const anchor = troubleAnchor(R);
  w.frame(3);
  expect(w.set.active).toBe(false);
  expect(w.set.troubles).toEqual([R.id]);
  expect(CUE_VOICES).toContain(troubleVoice(R));
  expect(scene.children.some((o) => o.isPoints && o.visible)).toBe(true); // the twinkle
  expect(scene.children.some((o) => o.name?.startsWith('critter-'))).toBe(true); // the little creature
  w.go([...way, anchor], 2.4, {}, () => w.set.active || dist(w.pos, anchor) < NOTICE_R - 0.5);
  if (!w.set.active) w.frame(15); // (a trouble on her way waits for her to stop by it)
  expect(w.set.active).toBe(true);
  expect(dist(w.pos, anchor)).toBeLessThanOrEqual(NOTICE_R + 0.25);
  expect(w.said).toEqual([]);
  w.frame(40); // (the glimpse)
  expect(w.step).toBe(0);
}

describe('batch D: the recipes', () => {
  it('Pines and Gorge have three jobs each', () => {
    expect(PINES.map((r) => r.id)).toEqual(['pines-egg', 'pines-owl', 'pines-frog']);
    expect(GORGE.map((r) => r.id)).toEqual(['gorge-echo', 'gorge-glitter', 'gorge-toy']);
  });
  it('each is good for every seed, names only hooks that exist, and its steps are the premise\'s', () => {
    for (const R of JOBS) {
      for (let seed = 0; seed < 6; seed++) expect(validateJob(R.resolve ? R.resolve(seed) : R), `${R.id} ${seed}`).toEqual([]);
      expect(checkRecipeHooks(R, [0, 1, 2, 3, 4, 5]), R.id).toEqual([]);
      expect(ENDINGS[R.ending]).toBeTypeOf('function');
      expect(R.needs).toBeUndefined();
    }
    expect(JOBS.map((r) => r.steps.map((s) => s.kind).join())).toEqual(['listen,sneak,carry', 'listen,hunt,reach', 'listen,repeat,reach', 'listen,follow,wade,carry']);
  });
  it('premise, finish and name read in both word sets, short, with no banned word in the everyday one', () => {
    for (const R of JOBS) {
      const name = `job.name.${R.place}.${R.id.slice(R.place.length + 1)}`;
      const check = () => [jobText(R, 'premise'), jobText(R, 'finish'), phrase(name)];
      for (const t of check()) { expect(t.length).toBeGreaterThan(3); expect(t.length).toBeLessThanOrEqual(90); expect(t).not.toMatch(/\bkits?\b/i); }
      withOffWords(() => { for (const t of check()) expect(bannedIn(t), t).toBeNull(); });
    }
  });
  it('no picture description spells a clan word, and no step carries words', () => {
    for (const R of JOBS) for (const s of R.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      for (const t of [s.handoff.sight, s.beacon.sight, s.kidSays, s.state]) expect(t).not.toMatch(/clan|warrior|elder|apprentice|\bcamp\b|\bkits?\b|truce/i);
    }
  });
  it('the new troubles wait apart from each other and from the old one, away from the spawn', () => {
    for (const [list, area] of [[PINES, pines], [GORGE, gorge]]) {
      const at = list.map(troubleAnchor);
      for (let i = 1; i < at.length; i++) {
        expect(dist(at[i], area.spawn), list[i].id).toBeGreaterThan(NOTICE_R * 2);
        for (let j = 0; j < i; j++) expect(dist(at[i], at[j]), `${list[i].id} ${list[j].id}`).toBeGreaterThan(NOTICE_R * 2);
      }
    }
  });
  it('the numbers copied from the world are the world\'s; every spot is reachable, outside the camps', () => {
    const { near, stand } = pinesWorld.pinesTrees();
    const trunk = (p) => [...near, ...stand].some((t) => t.x === p.x && t.z === p.z);
    expect(trunk(P.TRUNK)).toBe(true);
    for (const h of P.OWL_HIDES) expect(trunk(h), `${h.x},${h.z}`).toBe(true);
    for (const p of [P.OWL_TROUBLE, P.OWL_LISTEN, P.OWL_RETRY, P.FEATHER, P.STONES_SPOT, ...P.FROG_SPOTS, P.FROG_RETRY, ...P.FROG_WAY.slice(0, -1), P.STONE_RETRY, ...P.FROG_CHOIR]) expect(pinesFlood.reachesWithin(p.x, p.z, 0.5), JSON.stringify(p)).toBe(true);
    expect(pines.perches.some((q) => q.x === P.STONE_PERCH.x && q.z === P.STONE_PERCH.z && q.y === P.STONE_TOP)).toBe(true);
    const flood = floodGorge();
    for (const p of [G.GLINT_BANK, G.GLITTER_DOOR, ...G.CRYSTALS, G.GOLD_STONE, G.TOY_BANK, G.TOY_END, ...G.GLITTER_STAIRS]) expect(flood.reached(p.x, p.z), JSON.stringify(p)).toBe(true);
    for (const p of G.GLITTER_STAIRS) expect(gorgeY.y(p.x, p.z), JSON.stringify(p)).toBeCloseTo(p.y, 1);
    for (const p of [...G.TOY_PATH, ...G.TOY_HIDES]) expect(isWadeableAt(gorge, p.x, p.z), JSON.stringify(p)).toBe(true);
    for (const R of [OWL, FROG]) for (const s of R.steps) expect(dist(s.where, { x: -38, z: 41 })).toBeGreaterThan(10);
    for (const R of [GLITTER, TOY]) for (const s of R.steps) expect(dist(s.where, G.CAMP)).toBeGreaterThan(G.CAMP_R + 5);
  });
});

describe('pines-owl: the bot walks it', () => {
  const awayNow = (owl) => Math.cos(owl.rotation.y - (P.OWL_YAWS[1] + Math.PI)) > 0.99;
  it('hoot, a sneak under the owl\'s tree while it looks away, and the feather to the standing stones; being seen only hops her back', () => {
    const w = walk(OWL);
    notice(w, OWL, [{ x: -26, z: 34 }, { x: -12, z: 20 }]);
    const owl = w.named('pines-owl').children[1];
    expect(triangleCount(w.named('pines-owl'))).toBeLessThanOrEqual(600);
    w.go([{ x: -4, z: 2 }, P.OWL_LISTEN], 2.4, {}, () => w.step === 1);
    expect(w.step).toBe(1);
    const feather = () => w.items.list.find((it) => it.id === FEATHER_ID);
    expect(feather().onGround).toBe(true);
    // walking straight in while it looks: back to the retry spot, nothing lost
    w.go([P.OWL_RETRY], 2.4, {}, () => w.step !== 1);
    for (let i = 0; i < 300 && awayNow(owl); i++) w.frame();
    let caught = false;
    for (let i = 0; i < 200 && !caught; i++) { const before = { x: w.pos.x, z: w.pos.z }; w.move({ x: 12.6, z: -9.9 }, 2); if (dist(w.pos, P.OWL_RETRY) < 0.8 && dist(before, P.OWL_RETRY) > 1) caught = true; }
    expect(caught).toBe(true);
    w.still(); w.frame(10);
    expect(w.step).toBe(1);
    expect(feather().onGround).toBe(true);
    expect(dist(feather().mesh.position, P.FEATHER)).toBeLessThan(0.01);
    // creep to the edge of its sight, wait for it to turn away, then creep in
    const edge = { x: 10.8, z: -9.4 };
    expect(dist(edge, P.OWL_AT)).toBeGreaterThan(4.2);
    w.go([edge], 1.2, { stalk: true });
    w.pl.stalking = true; // (crouched, waiting)
    for (let i = 0; i < 400 && awayNow(owl); i++) w.frame();
    for (let i = 0; i < 400 && !awayNow(owl); i++) w.frame();
    expect(w.step).toBe(1);
    w.go([P.FEATHER], 1.4, { stalk: true }, () => w.step === 2);
    expect(w.step).toBe(2);
    w.hold(FEATHER_ID); w.frame(3);
    w.go([{ x: 11.5, z: -4 }, { x: 11, z: 0 }, P.STONES_SPOT], 2.4, {}, () => !w.set.active);
    expect(w.set.done).toBe(true);
    w.finish();
    expect(dist(feather().mesh.position, P.STONES_SPOT)).toBeLessThan(P.STONES_R + 0.5);
  });
});

describe('pines-frog: the bot walks it', () => {
  it('croak, a creeping hunt and a pounce, then up the stepping stones to the low Frog Stone; a rush only sends the frog on', () => {
    const w = walk(FROG);
    notice(w, FROG, [{ x: -26, z: 34 }, { x: -29, z: 24 }]);
    expect(w.frogs[0].group.visible).toBe(false);
    expect(w.moments.map((m) => m.id)).toEqual(['other']);
    const frog = w.named('pines-frog');
    expect(frog.position).toMatchObject({ x: P.FROG_SPOTS[0].x, z: P.FROG_SPOTS[0].z });
    w.go([P.FROG_LISTEN], 1, { stalk: true }, () => w.step === 1);
    expect(w.step).toBe(1);
    w.go([{ x: -30, z: 16 }], 2);
    for (let i = 0; i < 60; i++) w.move(frog.position, 3.4, { run: true });
    expect(w.step).toBe(1); // it only got away
    const creep = () => { for (let i = 0; i < 300 && dist(w.pos, frog.position) > 1; i++) w.move(frog.position, 1.2, { stalk: true }); };
    w.still(); w.frame(30);
    creep();
    w.s.pounceTime = 0.3; w.frame(); w.s.pounceTime = 0; w.frame(2);
    expect(w.step).toBe(2);
    const wet = [];
    for (const p of P.FROG_WAY.slice(0, -1)) for (let i = 0; i < 600; i++) { const there = w.move(p, 2.2); wet.push(isWalkableAt(pines, w.pos.x, w.pos.z)); if (there) break; }
    expect(wet.every(Boolean)).toBe(true); // over the stepping stones, never through the water
    w.still(); w.frame(80);
    expect(dist(frog.position, P.STONE_PERCH)).toBeLessThan(P.ON_STONE_R);
    expect(frog.position.y).toBeCloseTo(P.STONE_TOP, 1);
    expect(w.step).toBe(2);
    w.pos.set(P.STONE_PERCH.x + 0.3, P.STONE_TOP, P.STONE_PERCH.z + 0.3); w.frame(2); // the hop up
    expect(w.set.done).toBe(true);
    w.finish();
    expect(w.frogs[0]).toMatchObject({ hidden: false, spottable: true, group: { visible: true } });
    expect(w.moments.map((m) => m.id).sort()).toEqual(['frog-plop', 'other']);
  });
});

describe('gorge-glitter: the bot walks it', () => {
  const crystals = () => scene.children.filter((o) => o.name === 'gorge-crystal');
  it('a chime from the bank, the lit way up, the order copied (a wrong touch only plays it again), and the gold stone; each seed has its order', () => {
    expect(new Set([0, 1, 2, 3, 4, 5].map((n) => GLITTER.resolve(n).steps[1].order.join())).size).toBe(6);
    const w = walk(GLITTER, { seed: 4 });
    notice(w, GLITTER, [{ x: -12, z: -11 }]);
    const order = w.set.recipe && w.rig.job.run.recipe.steps[1].order;
    expect([...order].sort()).toEqual([0, 1, 2]);
    expect(crystals()).toHaveLength(3);
    const way = [{ x: -3, z: -8 }, { x: -3, z: 10 }, { x: -1, z: 30 }, { x: 0, z: 37 }, { x: 3.9, z: 36.5 }, { x: 3.9, z: -5 }, { x: 7.3, z: -5 }, { x: 7.3, z: 32.5 }, { x: 9, z: 33.7 }, { x: 10.7, z: 31 }, { x: 10.7, z: -19 }, { x: 14, z: -20 }, { x: 30, z: -21 }, G.GLITTER_MOUTH, { x: 41.5, z: -24.5 }, G.GLITTER_DOOR];
    w.go(way, 3, {}, () => w.step === 1);
    expect(w.step).toBe(1);
    // the pattern is shown by sight: the crystals light one at a time, in the order
    const seen = [];
    for (let i = 0; i < 50; i++) { w.frame(); const lit = crystals().findIndex((c) => c.scale.x > 1.1); if (lit >= 0 && seen[seen.length - 1] !== lit) seen.push(lit); }
    expect(seen).toEqual(order);
    const touch = (i) => { w.go([G.CRYSTALS[i]], 2.4); w.frame(9); };
    touch(order[1]); // wrong: everything dims and it plays again
    expect(w.step).toBe(1);
    w.go([{ x: 41.5, z: -39 }], 2.4); w.frame(60);
    for (const i of order) touch(i);
    expect(w.step).toBe(2);
    expect(crystals().every((c) => c.scale.x > 1.1)).toBe(true);
    w.go([G.GOLD_STONE], 2, {}, () => w.set.done);
    expect(w.set.done).toBe(true);
    for (const c of crystals()) expect(triangleCount(c)).toBeLessThanOrEqual(600);
    w.finish();
    expect(crystals()).toHaveLength(0);
  });
});

describe('gorge-toy: the bot walks it', () => {
  it('a squeak up the stream, along the bank beside the bobbing toy (a rush spins it to the far bank), a paw-deep wade, and the toy in her mouth', () => {
    const w = walk(TOY);
    notice(w, TOY, [{ x: -12, z: -11 }, { x: -7, z: -11 }, { x: -6.6, z: -34 }]);
    const toy = w.named('gorge-toy');
    expect(triangleCount(toy)).toBeLessThanOrEqual(600);
    w.go([G.TOY_BANK], 2, {}, () => w.step === 1);
    expect(w.step).toBe(1);
    for (let i = 0; i < 15; i++) w.move({ x: -7.4, z: toy.position.z }, 2);
    for (let i = 0; i < 12; i++) { w.pl.running = true; w.move({ x: -7.4 + (i % 2) * 0.2, z: toy.position.z }, 4, { run: true }); }
    expect(toy.position.x).toBeLessThan(G.TOY_FAR_X); // out by the far bank
    expect(w.step).toBe(1);
    w.still(); w.frame(50);
    const from = toy.position.z;
    for (let i = 0; i < 900 && w.step === 1; i++) w.move({ x: -6.6, z: Math.min(-12.6, toy.position.z) }, 1.8);
    expect(toy.position.z).toBeGreaterThan(from);
    expect(w.step).toBe(2);
    expect(isWadeableAt(gorge, G.TOY_END.x, G.TOY_END.z)).toBe(true);
    w.go([{ x: -7.4, z: -12.4 }], 2);
    expect(w.step).toBe(2); // dry on the bank: not yet
    w.pl.water = 'wade';
    w.go([G.TOY_END], 1.2, {}, () => w.step === 3);
    expect(w.step).toBe(3);
    w.frame(3);
    expect(w.items.list.find((it) => it.id === 'gorge-toy').onGround).toBe(true);
    w.hold('gorge-toy'); w.frame(2);
    expect(w.set.done).toBe(true);
    expect(w.named('gorge-paw')).toBeTruthy();
    w.pl.water = 'dry';
    w.finish();
    expect(w.named('gorge-paw')).toBeUndefined();
    expect(w.named('gorge-toy')).toBeUndefined();
  });
});

describe('batch D: reduced motion and leaving early', () => {
  it('every job starts, steps and ends still, and leaving at any step frees what it made', () => {
    for (const R of JOBS) {
      const before = scene.children.length;
      const w = walk(R, { reducedMotion: true });
      const a = troubleAnchor(R);
      w.pos.set(a.x, w.place.y(a.x, a.z), a.z);
      w.frame(45);
      for (let i = 0; i < R.steps.length; i++) { w.set.credit({ job: R.id, step: i }); w.frame(8); }
      w.frame(80);
      expect(w.rig.note.mock.calls.map((c) => c[1]?.message), R.id).toEqual([]);
      expect(w.set.done, R.id).toBe(true);
      w.set.dispose(); w.off();
      const left = scene.children.slice(before).filter((o) => /^(pines-|gorge-|job-)/.test(o.name) && o.visible);
      expect(left.filter((o) => !o.name.startsWith('job-item-') && o.name !== 'pines-feather').map((o) => o.name), R.id).toEqual([]);
    }
  });
});
