import './helpers/jobtools.js';
import { describe, it, expect, vi, afterAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { fakeTrialPage } from './helpers/trialpage.js';

stubCanvasDocument({ measureText: 10, pointerLock: true });

// ONE BUTTON (the owner, 2026-12-10): beside anything usable a line says what to press, E does it, climb and all, and E never answers
// "Nothing on the breeze" there. The real walk's E key, prompts and player on the real Rooftops: only E and walking, no jump.
const { createInteractions } = await import('../src/game/interactions.js');
const { createWalkKeys } = await import('../src/game/walkkeys.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { createCarryables } = await import('../src/carryables.js');
const { restingY } = await import('../src/game/walkreach.js'); // (what the walk's own chunk hands start-up: the lift and the resting height)
const { createMouth } = await import('../src/carry.js');
const { createTrialRunner } = await import('../src/trials/index.js');
const { COURSES: ROOFS_COURSES } = await import('../src/trials/courses/roofs.js');
const { telescopeLift } = await import('../src/roofslife.js');
const { bikeLift } = await import('../src/world/marketlife.js');
const { roofsArea, TELESCOPE_CRATE, ROOFS_DISCOVERIES } = await import('../src/world/roofsplan.js');
const { findAt } = await import('../src/world/roofsfinds.js');
const { yardWalk } = await import('./helpers/traversalwalk.js');
const { startJob } = await import('../src/jobs/live.js');
const { createJobSet } = await import('../src/jobs/notice.js');
const { createStepSay } = await import('../src/jobs/say.js');
const { liftFor } = await import('../src/jobs/lift.js');
const { lighthouseArea } = await import('../src/world/lighthouseplan.js');
const { bestPerch } = await import('../src/climbing.js');
const { deliverR } = await import('../src/jobs/kinds.js');
const { RECIPES_BY_PLACE } = await import('../src/jobs/index.js');
const RD = await import('../src/jobs/places/roofsdata.js');
const LD = await import('../src/jobs/places/lighthousedata.js');
const { makeDom, makeRig } = await import('./helpers/joblive.js');
const { createPeopleKit } = await import('../src/people/index.js');
const { phrase } = await import('../src/clanphrases.js');

const dom = makeDom();
afterAll(() => dom.restore());
const recipe = (place, id) => RECIPES_BY_PLACE[place].find((r) => r.id === id);

// A walk on the Rooftops with the real player, prompt ladder and E key. `parts(w)` adds the job, course or life under test.
function walk(at, parts) {
  const roofs = roofsArea();
  const w = yardWalk({ at: [at.x, at.z], area: roofs });
  roofs.ground.focus?.(at.y, at.x, at.z);
  w.cat.position.set(at.x, at.y, at.z);
  w.cat.userData.breed = 'tabby';
  const scene = new THREE.Scene();
  const map = new Map();
  const progression = createProgression({ getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)) });
  const log = createDiscoveryLog(progression);
  log.startWalk();
  const prompts = [], toasts = [];
  scene.add(w.cat);
  const items = createCarryables(scene, [], { ground: roofs.ground });
  const session = {
    areaId: 'roofs', ground: roofs.ground, scene, cat: w.cat,
    areaData: { collectibles: [], scenics: [], perches: roofs.perches, colliders: [], bounds: roofs.bounds },
    collectibleMeshes: new Map(),
    critters: { list: [], dismayNear() {} }, strayCats: { strays: [], nearest: () => null }, ghosts: { list: [], nearest: () => null },
    remotes: { nearest: () => null, list: [] }, secrets: { list: [] }, tippables: { nearest: () => null, list: [] },
    scent: { nearestMound: () => null, sniff: () => null, trailTo() {} },
    race: { promptAt: () => null }, quest: null, questGiver: null, perched: null, walk: { carried: 0, carryCap: 2 }, fx: { burst() {} },
    carry: { mouth: createMouth(), items }, traversal: w.live, prompt: null, lastPromptKind: null, freezeTime: 0, areaLife: {},
  };
  const player = w.player;
  const hud = { toast: (t) => toasts.push(t), setPrompt: (t) => prompts.push(t), setObjective() {}, onSoundTap() {} };
  const api = createInteractions({
    MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
    player, progression, log, hud, audio: { trill() {}, meow() {}, findChime() {} }, catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
  });
  let key = null;
  createWalkKeys({
    sessionStore: { get: () => session }, player: { get engaged() { return true; } }, hud, settings: {}, progression, homebase: {}, overlay: {},
    handleInteract: api.handleInteract, doMeow() {}, doPounceOrClimb: api.doPounceOrClimb, doCameraToggle() {}, doHopIfAny: api.doHopIfAny, zoomBy() {},
    doc: { addEventListener: (_e, f) => { key = f; }, activeElement: null },
  });
  const t = {
    roofs, w, session, scene, progression, prompts, toasts, items,
    tick: () => {},
    frames(n = 1) { for (let i = 0; i < n; i++) { w.frame(1 / 30); items.update(); t.tick(1 / 30); } api.updateInteractions(session); },
    line() { return prompts.at(-1) ?? null; },
    E() { api.updateInteractions(session); key({ code: 'KeyE', key: 'e', repeat: false, preventDefault() {} }); t.frames(2); },
  };
  parts?.(t);
  t.frames(2);
  return t;
}

// The kite job as a walk has it: the trouble waiting (rings), started by the job set.
function kiteWalk(at) {
  let live = null;
  const t = walk(at, (t) => {
    const start = (R) => {
      const r = makeRig(startJob, { dom, recipe: R, scene: t.scene, people: createPeopleKit, ground: { y: t.roofs.ground.y }, skipGlimpse: true });
      const own = r.session;
      Object.assign(t.session, { notice: null, autoTrot: null });
      own.carry = t.session.carry;
      Object.defineProperty(own, 'cat', { value: t.w.cat });
      live = r.job;
      return live;
    };
    const set = createJobSet({ session: t.session, scene: t.scene, audio: null, ground: { y: t.roofs.ground.y } }, [recipe('roofs', 'roofs-kite')], start);
    t.session.job = set;
    t.tick = (dt) => set.update(dt, (t.clock = (t.clock ?? 0) + dt), t.w.cat.position, t.w.camera, t.session);
  });
  t.job = () => live;
  t.step = () => live?.run.index ?? -1;
  return t;
}

describe('the Rooftops, with only E and walking', () => {
  it('the kite: E by the rings starts the job, E takes her up in the cone of light, E catches the kite, and a kite put down by the child counts', () => {
    const t = kiteWalk({ x: RD.KITE_STACK.x + 3, y: 6.6, z: RD.KITE_STACK.z + 1.5 });
    expect(t.line()).toBe('E — help here');
    t.E();
    expect(t.job()).not.toBeNull();
    expect(t.toasts).not.toContain('Nothing on the breeze.');
    // step 1: walk to the roof under it (the listen spot)
    t.w.cat.position.set(RD.KITE_LISTEN.x, 8.1, RD.KITE_LISTEN.z);
    t.roofs.ground.focus?.(8.1, RD.KITE_LISTEN.x, RD.KITE_LISTEN.z);
    t.frames(40);
    expect(t.step()).toBe(1);
    // step 2: standing on the terrace in the cone of light, under the ridge, is enough (the owner's screenshot)
    t.w.cat.position.set(RD.KITE_REACH.x, 6.6, RD.KITE_REACH.z);
    t.roofs.ground.focus?.(6.6, RD.KITE_REACH.x, RD.KITE_REACH.z);
    t.frames(10);
    expect(t.step()).toBe(2);
    // step 3: the kite runs; beside it E catches it, no pounce
    for (let i = 0; i < 60 && t.step() === 2; i++) {
      const k = t.scene.getObjectByName('roofs-kite');
      t.w.cat.position.set(k.position.x + 1.5, 8.1, 7.5);
      t.roofs.ground.focus?.(8.1, k.position.x + 1.5, 7.5);
      t.frames(5);
      if (t.line() === 'E — catch it') t.E();
    }
    expect(t.step()).toBe(3);
    // step 4: pick it up and put it down near the child, 3 m short of the glowing edge
    t.frames(5);
    const it4 = t.items.list.find((i) => i.id === 'roofs-kite-item');
    t.w.cat.position.copy(it4.mesh.position);
    t.roofs.ground.focus?.(it4.mesh.position.y, it4.mesh.position.x, it4.mesh.position.z);
    t.frames(2);

    expect(t.line()).toMatch(/^E — pick up/);
    t.E();
    expect(t.session.carry.mouth.held?.id).toBe('roofs-kite-item');
    t.w.cat.position.set(RD.EAVE.x + 3, 6.6, RD.EAVE.z);
    t.roofs.ground.focus?.(6.6, RD.EAVE.x + 3, RD.EAVE.z);
    t.w.cat.rotation.y = 0;
    t.frames(2);
    expect(t.line()).toMatch(/^E — put/);
    t.E();
    t.frames(10);
    expect(t.job().done).toBe(true);
    expect(t.toasts).not.toContain('Nothing on the breeze.');
  });

  it('the telescope: beside it one line says so, E hops onto the crate, and she is looking', () => {
    const a = ROOFS_DISCOVERIES.telescope;
    const t = walk({ x: TELESCOPE_CRATE.x - 2, y: a.y, z: TELESCOPE_CRATE.z + 1 }, (t) => { t.session.areaLife = { lift: (c) => telescopeLift(a, c) }; });
    expect(t.line()).toBe('E — look through the telescope');
    t.E();
    expect(findAt({ telescope: a }, { x: t.w.cat.position.x, y: t.w.cat.position.y, z: t.w.cat.position.z, perched: t.session.perched, still: 0 })).toBe('telescope');
    expect(t.line()).toBe(phrase('roofs.find.telescope'));
    t.E();
    expect(t.toasts).not.toContain('Nothing on the breeze.');
  });

  it('the skill course: below or beside its start one line says so, and E takes her there with the offer up', () => {
    const course = ROOFS_COURSES[0];
    const page = fakeTrialPage();
    const t = walk({ x: course.start.x + 3, y: 0, z: course.start.z + 2 }, (t) => {
      t.session.trial = createTrialRunner({
        scene: t.scene, hud: null, cat: t.w.cat, player: t.w.player, session: t.session, traversal: t.w.live, areaId: 'roofs',
        state: { version: 4, equipped: { cat: 'tabby' }, skills: [], catStatsSince: '2126-12-03', catStats: { tabby: { grow: {}, skills: ['tightrope-tail'] } }, tutorial: { first: 'done' } },
        ground: t.roofs.ground, reducedMotion: true, perches: t.roofs.perches, extraCourses: ROOFS_COURSES,
        input: { doc: page.doc, win: undefined, nav: page.nav }, onPass() {}, offerDue: null, now: () => 0, quiet: () => true,
      });
    });
    expect(t.line()).toBe('E — try the skill course');
    t.E();
    expect(t.w.cat.position.y).toBeCloseTo(course.start.y, 1);
    expect(page.button(phrase('trial.yes'))).toBeTruthy();
  });
});

describe('the other things that needed a jump', () => {
  it('the lighthouse keeper’s glasses: below the crab’s rock, E says to hop up', () => {
    const step = recipe('lighthouse', 'lighthouse-glasses').steps[2];
    expect(liftFor(step, { x: step.where.x + 2.5, y: 0, z: step.where.z }, null)).toMatchObject({ line: 'E — hop up', y: 0.72 });
    expect(liftFor(step, { x: step.where.x, y: 0.72, z: step.where.z }, null)).toBeNull(); // already up
  });

  it('a cat with no skill, walking at the rock from any side, can hop onto it', () => {
    const area = lighthouseArea();
    const rock = area.perches.find((p) => p.x === LD.LEDGE.x && p.z === LD.LEDGE.z);
    expect(rock).toBeTruthy();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, at = [rock.x + Math.cos(a) * 3, rock.z + Math.sin(a) * 3];
      const w = yardWalk({ at, face: [-Math.cos(a), -Math.sin(a)], area, colliders: area.colliders });
      w.push(-Math.cos(a), -Math.sin(a));
      let can = false;
      for (let f = 0; f < 240 && !can; f++) { w.frame(1 / 60); can = !!bestPerch(area.perches, w.cat.position, 0, null, undefined, { ground: area.ground }); }
      expect(can, `from ${Math.round((a * 180) / Math.PI)} degrees`).toBe(true);
    }
  });

  it('the market bicycle: beside it E hops into the basket, and in it E rings again', () => {
    const ring = vi.fn();
    const beside = bikeLift({ x: 9, y: 0, z: 21.5 }, { y: () => 0 }, false, ring);
    expect(beside).toMatchObject({ line: 'E — hop in and ring the bell' });
    expect(beside.y).toBeGreaterThan(0.8);
    bikeLift({ x: 9.6, y: 0.87, z: 22.7 }, { y: () => 0 }, true, ring).then();
    expect(ring).toHaveBeenCalled();
    expect(bikeLift({ x: 20, y: 0, z: 0 }, { y: () => 0 }, false, ring)).toBeNull();
  });
});

describe('a delivery is generous, and a dropped thing stays in sight', () => {
  it('put down anywhere round the keeper’s door counts, never as wide as the pickup spot', () => {
    for (const list of Object.values(RECIPES_BY_PLACE)) {
      for (const R of list) {
        for (const s of R.steps.filter((x) => x.kind === 'carry' && !x.grab)) {
          const r = deliverR(s);
          expect(r, R.id).toBeGreaterThanOrEqual(s.where.r);
          if (s.itemAt && r > s.where.r) expect(Math.hypot(s.itemAt.x - s.where.x, s.itemAt.z - s.where.z), R.id).toBeGreaterThan(r);
        }
      }
    }
    expect(deliverR(recipe('lighthouse', 'lighthouse-glasses').steps[3])).toBeGreaterThanOrEqual(3);
  });

  it('a thing put down on a porch slab rests on top of it, not hidden under it', () => {
    const scene = new THREE.Scene();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 4), new THREE.MeshBasicMaterial());
    slab.position.set(LD.DELIVER.x, 0.15, LD.DELIVER.z);
    scene.add(slab);
    expect(restingY(scene, LD.DELIVER.x, LD.DELIVER.z, 0)).toBeCloseTo(0.3);
    const items = createCarryables(scene, [{ id: 'g', kind: 'key', x: 50, z: 50 }]);
    items.placeAt('g', LD.DELIVER.x, LD.DELIVER.z);
    expect(new THREE.Box3().setFromObject(items.list[0].mesh).min.y).toBeGreaterThanOrEqual(0.29);
  });
});

describe('the job card’s next-step line', () => {
  it('every step of every job has a short line of what to do, naming the button of the device', () => {
    for (const list of Object.values(RECIPES_BY_PLACE)) {
      for (const R of list) {
        const say = createStepSay(R, null);
        R.steps.forEach((s, i) => {
          const line = say.line(i);
          expect(line, `${R.id} ${i}`).toBeTruthy();
          expect(line.length, line).toBeLessThanOrEqual(72);
          expect(line, line).not.toMatch(/[{}⟦⟧]|\bI\b/);
        });
      }
    }
    expect(createStepSay(recipe('lighthouse', 'lighthouse-glasses'), null).line(2)).toBe('The crab is on the rock. Press E to hop up.');
  });
});
