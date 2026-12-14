import './helpers/jobtools.js';
// Job sets B2, batch E: fair-fortune, fair-tune, roofs-kite, roofs-chimneys. A bot walks every step of each through the real recipe, from the trouble cue to the finish;
// every retry loses nothing; the pay is the standard job pay and the job is recorded; every place named is reached on foot (or on the roofs' own moves).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { floodTraversal } from './helpers/traversalflood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { createPeopleKit } from '../src/people/index.js';
import { isWalkableAt } from '../src/player.js';

stubCanvasDocument();
const fairWorld = await import('../src/world/fair.js');
const { RIDE_PAINT } = await import('../src/world/fairrides.js');
const roofsPlan = await import('../src/world/roofsplan.js');
const { BASE_ABILITIES } = await import('../src/traversal.js');
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
await loadPlace('fair'); await loadPlace('roofs');
const FD = await import('../src/jobs/places/fairdata.js');
const RD = await import('../src/jobs/places/roofsdata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob } = await import('../src/jobs/live.js');
const { createJobSet, troubleAnchor, NOTICE_R } = await import('../src/jobs/notice.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { jobsFor } = await import('../src/jobs/jobset.js');
const { triangleCount } = await import('../src/jobs/places/docksprops.js');

const area = fairWorld.build(new THREE.Scene());
const flood = floodFrom(area, area.spawn, (x, z) => isWalkableAt(area, x, z));
const roofs = roofsPlan.roofsArea();
const roofFlood = floodTraversal(roofs, { abilities: BASE_ABILITIES });
const roofReach = roofFlood.reachable(roofFlood.regionAt(roofsPlan.ROOFS_SPAWN.x, roofsPlan.ROOFS_SPAWN.z));
const onRoof = (p) => { const r = roofFlood.regionAt(p.x, p.z, p.y); return r >= 0 && roofReach.has(r); };
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const IDS = ['fair-fortune', 'fair-tune', 'roofs-kite', 'roofs-chimneys'];
const recipe = (id) => RECIPES_BY_PLACE[id.split('-')[0]].find((r) => r.id === id);
const GROUND = { fair: () => 0, roofs: (x, z) => roofs.ground.y(x, z) };

let dom;
beforeEach(() => { dom = makeDom(); });
afterEach(() => dom.restore());

// ---- the bot --------------------------------------------------------------------------------------------------------------------
function rig(id, extra = {}) {
  const R = recipe(id), place = R.place, scene = new THREE.Scene();
  // the world's own pieces the Fairground jobs touch
  const stubs = {};
  if (place === 'fair') for (const name of ['crystalBall', 'musicBox']) { const g = new THREE.Group(); g.name = name; scene.add(g); stubs[name] = g; }
  const log = { awardOnce: vi.fn((key) => (key === 'placejob' ? 60 : 20)) };
  const r = makeRig(startJob, { dom, recipe: R, scene, people: createPeopleKit, ground: { y: GROUND[place] }, log, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  const items = r.items;
  items.list = [];
  items.addHidden = vi.fn((c) => { const it = { ...c, mesh: c.mesh ?? new THREE.Group() }; items.list.push(it); return it; });
  const cat = r.session.cat.position;
  const bot = {
    ...r, R, scene, stubs, log,
    set(p) { cat.set(p.x, p.y ?? GROUND[place](p.x, p.z), p.z); },
    still(frames = 1, dt = 0.1) { r.player.speed = 0; r.player.inputActive = false; r.frames(frames, dt); },
    // walks in a straight line at `speed` m/s (2.5 is a walk, 4.5 a run)
    walk(p, speed = 2.5, until = () => false) {
      for (let i = 0; i < 600; i++) {
        const dx = p.x - cat.x, dz = p.z - cat.z, d = Math.hypot(dx, dz);
        if (d < 0.1 || until()) break;
        const step = Math.min(speed * 0.1, d);
        cat.set(cat.x + (dx / d) * step, p.y ?? GROUND[place](cat.x, cat.z), cat.z + (dz / d) * step);
        r.player.speed = speed; r.player.inputActive = true;
        r.frame(0.1);
      }
      r.player.speed = 0; r.player.inputActive = false;
    },
    pick(id2) { r.session.carry.mouth.held = { id: id2, job: true }; r.frames(1); },
    step: () => r.job.run.index,
    named: (n) => scene.getObjectByName(n),
  };
  return bot;
}
const finishUp = (b) => { for (let i = 0; i < 400 && !b.job.over; i++) { b.frame(0.1); } };
async function paidAndRecorded(b) {
  expect(b.job.done).toBe(true);
  finishUp(b);
  expect(b.log.awardOnce.mock.calls.filter((c) => c[0] === 'placejob')).toHaveLength(1);
  expect(b.log.awardOnce.mock.calls.find((c) => c[0] === 'placejob')[2]).toBe(jobText(b.R, 'finish'));
  expect(b.progression.state.jobs.last[b.R.place]).toBe(b.R.id);
  expect(b.progression.state.jobs.done[b.R.id]).toBe(1);
  expect(b.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
  for (const f of ['toast', 'setHint', 'setObjective']) expect(b.hud[f], f).not.toHaveBeenCalled();
}

// ---- common ---------------------------------------------------------------------------------------------------------------------
describe('batch E: the four recipes', () => {
  it('are good, have every hook, and are in the job set with one or two stats', () => {
    for (const id of IDS) {
      const R = recipe(id);
      expect(R, id).toBeTruthy();
      expect(validateJob(R), id).toEqual([]);
      if (R.resolve) expect(validateJob(R.resolve(3)), id).toEqual([]);
      expect(checkRecipeHooks(R), id).toEqual([]);
      expect(jobsFor(R.place).map((x) => x.id), id).toContain(id);
    }
    expect(recipe('fair-fortune').steps.map((s) => s.kind)).toEqual(['listen', 'hunt', 'carry']);
    expect(recipe('fair-tune').steps.map((s) => s.kind)).toEqual(['listen', 'repeat', 'sneak']);
    expect(recipe('roofs-kite').steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'hunt', 'carry']);
    expect(recipe('roofs-chimneys').steps.map((s) => s.kind)).toEqual(['listen', 'repeat', 'follow']);
  });
  it('have the premise lines of the premise file, in both word sets, at most 90 characters', () => {
    const want = {
      'fair-fortune': "The fortune teller's crystal ball rolled away down the midway!",
      'fair-tune': "The merry-go-round's music box lost its tune. Can you play it back?",
      'roofs-kite': 'A kite snagged on a chimney, and the wind keeps tugging it loose.',
      'roofs-chimneys': 'The pigeons play follow-the-pigeon across the chimneys. Can you copy them?',
    };
    for (const id of IDS) {
      const R = recipe(id);
      expect(jobText(R, 'premise')).toBe(want[id]);
      for (const which of ['premise', 'finish']) {
        const line = jobText(R, which);
        expect(line.length).toBeLessThanOrEqual(90);
        expect(line).toBe(phrase(R[which]));
        withOffWords(() => { expect(bannedIn(jobText(R, which)), line).toBeNull(); });
      }
    }
  });
  it('wait as troubles at least 12 m from every other trouble of their place, noticed within the notice distance with a sound, a sparkle and a creature, no text', () => {
    for (const place of ['fair', 'roofs']) {
      const list = RECIPES_BY_PLACE[place];
      for (const a of list) for (const b of list) if (a !== b) expect(d2(troubleAnchor(a), troubleAnchor(b)), `${a.id} ${b.id}`).toBeGreaterThan(2 * NOTICE_R);
    }
    for (const id of IDS) {
      const R = recipe(id), at = troubleAnchor(R), scene = new THREE.Scene(), session = {};
      const start = vi.fn(() => ({ active: true, done: false, over: false, recipe: R, update() {}, dispose() {}, snapshot: () => null }));
      const set = createJobSet({ session, scene, audio: null, ground: { y: GROUND[R.place] } }, [R], start);
      session.job = null;
      // (a roof job is noticed from up on a roof where it can be seen: noticeAt, noticeY; not from the alley under it)
      const from = R.noticeAt ?? at, y = R.noticeY ?? 0;
      set.update(0.1, 0, { x: from.x + NOTICE_R + 1, y, z: from.z }, null);
      expect(start, id).not.toHaveBeenCalled();
      expect(scene.getObjectByName('job-sparkle'), id).toBeTruthy();
      expect(scene.children.some((o) => o.name.startsWith('critter-')), id).toBe(true);
      expect(R.steps[0].handoff.sound, id).toBeTruthy();
      if (R.noticeY !== undefined) { set.update(0.1, 0.05, { x: from.x + 1, y: 0, z: from.z }, null); expect(start, `${id} from below`).not.toHaveBeenCalled(); }
      for (let i = 0; i < 15; i++) set.update(0.1, 0.1 + 0.1 * i, { x: from.x + 1, y, z: from.z }, null); // (she stops by it)
      expect(start, id).toHaveBeenCalledTimes(1);
      set.dispose();
    }
  });
  it('stays inside the budgets in every step, casts no shadow, and leaves nothing behind (also with reduced motion)', () => {
    for (const reducedMotion of [false, true]) {
      for (const id of IDS) {
        const b = rig(id, { reducedMotion });
        const base = b.scene.children.length - b.scene.children.filter((o) => !['crystalBall', 'musicBox'].includes(o.name)).length;
        for (let i = 0; i < b.R.steps.length; i++) {
          b.frames(25);
          let tris = 0, casters = 0, draws = 0;
          b.scene.traverseVisible((o) => { if (o.isMesh) { draws++; tris += triangleCount(o); if (o.castShadow) casters++; } else if (o.isPoints) draws++; });
          expect(casters, `${id} ${i}`).toBe(0);
          expect(draws, `${id} ${i}`).toBeLessThanOrEqual(60);
          expect(tris, `${id} ${i}`).toBeLessThanOrEqual(13000);
          expect(b.scene.children.filter((o) => o.name.startsWith('critter-')).length).toBeLessThanOrEqual(3);
          b.job.credit({ job: id, step: i });
          b.frames(2);
        }
        for (let i = 0; i < 60; i++) b.frame(0.1);
        expect(b.note.mock.calls.map((c) => c[1]?.message ?? c[1]), id).toEqual([]);
        b.job.dispose();
        expect(b.scene.children.length, `${id} left things`).toBe(base);
      }
    }
  });
});

// ---- places -----------------------------------------------------------------------------------------------------------------------
describe('batch E: every place is reached', () => {
  const near = (p, r = 0.6) => flood.reachesWithin(p.x, p.z, r);
  it('Fairground: the tent, the drop, the posts, the box and every retry spot are walked to from the spawn', () => {
    for (const p of [FD.TENT_LISTEN, FD.DROP, FD.TENT_CUE, FD.TELLER, FD.MGR_SOUTH, FD.BOX_STAND, FD.BOX_RETRY, ...FD.POSTS, ...FD.BALL_SPOTS]) expect(near(p), JSON.stringify(p)).toBe(true);
    expect(FD.STAND).toMatchObject({ x: area.anchors.fortuneBall.x, z: area.anchors.fortuneBall.z });
    expect(FD.BOX).toEqual({ x: fairWorld.MUSIC_BOX_AT.x, z: fairWorld.MUSIC_BOX_AT.z });
    expect(FD.POST_COLOURS).toEqual([RIDE_PAINT.red, RIDE_PAINT.blue, RIDE_PAINT.purple, RIDE_PAINT.green]);
  });
  it('Fairground: the rolling ball never goes through anything solid, all round its loop; the posts stand clear', () => {
    const S = FD.BALL_SPOTS;
    for (let i = 0; i < S.length; i++) {
      const a = S[i], c = S[(i + 1) % S.length];
      for (let k = 0; k <= 40; k++) {
        const x = a.x + ((c.x - a.x) * k) / 40, z = a.z + ((c.z - a.z) * k) / 40;
        for (const col of area.colliders) expect(Math.hypot(x - col.x, z - col.z), `leg ${i} at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(col.r + 0.1);
      }
    }
    for (const p of FD.POSTS) for (const col of area.colliders) expect(d2(p, col), JSON.stringify([p, col])).toBeGreaterThan(col.r + 0.3);
    for (const p of FD.POSTS) expect(d2(p, FD.BOX)).toBeGreaterThan(FD.HEAR_RUN); // the order never ends inside the shy box's hearing
  });
  it('Rooftops: every spot of both jobs is reached with no skill; the child waits on the pavement she cannot reach', () => {
    const pts = [RD.KITE_REACH, ...RD.KITE_RUN, RD.EAVE, ...RD.CHIMNEY_STACKS, RD.WARM_STACK, ...RD.LEADER_PATH, { ...RD.KITE_LISTEN, y: 8.1 }, { ...RD.KITE_NOTICE, y: 6.6 }, { ...RD.KITE_RETRY, y: 6.6 }];
    for (const p of pts) {
      const ridge = roofsPlan.ROOFS_TRAVERSAL.crossings.some((c) => c.kind === 'ridge' && p.y === 8.1 && p.x >= c.points[0].x && p.x <= c.points[1].x);
      if (!ridge) { expect(Math.abs(roofs.ground.y(p.x, p.z) - p.y), JSON.stringify(p)).toBeLessThan(0.06); expect(onRoof(p), JSON.stringify(p)).toBe(true); }
    }
    for (const x of [-30, -20, -10, 0, 5, 10, 20]) expect(onRoof({ x, z: 7.5, y: 8.1 }), `stack ${x}`).toBe(true);
    expect(RD.WARM_STACK).toMatchObject(roofsPlan.ROOFS_DISCOVERIES.chimney);
    expect(roofs.ground.y(RD.KITE_CHILD.x, RD.KITE_CHILD.z)).toBe(RD.KITE_CHILD.y);
    expect(RD.KITE_CHILD.z).toBeLessThan(RD.EAVE.z);
    expect(RD.EAVE.z - 3).toBeLessThan(1); // by the front eave, not over it
  });
});

// ---- the walks --------------------------------------------------------------------------------------------------------------------
describe('fair-fortune: the rolled-away ball', () => {
  it('walks from the tent, chases and pounces the ball, carries it back; the world\'s ball is hidden meanwhile and back at the end', async () => {
    const b = rig('fair-fortune');
    b.set({ x: 11, z: 31.4 });
    b.frames(15);
    expect(b.stubs.crystalBall.visible).toBe(false);
    b.walk(FD.TENT_LISTEN);
    expect(b.step()).toBe(1);
    const ball = b.named('fair-rolling-ball');
    // a miss only sets it rolling again
    const before = { x: ball.position.x, z: ball.position.z };
    b.session.pounceTime = 0.3; b.frames(1); b.session.pounceTime = 0;
    b.frames(10);
    expect(b.step()).toBe(1);
    expect(d2(ball.position, before)).toBeGreaterThan(0.5);
    let pounces = 0;
    for (let i = 0; i < 900 && b.step() === 1; i++) {
      const cat = b.session.cat.position, d = d2(cat, ball.position);
      if (d <= 1.1) { b.session.pounceTime = 0.3; pounces++; } else b.session.pounceTime = 0;
      if (d > 0.5) { cat.x += ((ball.position.x - cat.x) / d) * 0.3; cat.z += ((ball.position.z - cat.z) / d) * 0.3; }
      b.player.speed = 3; b.player.inputActive = true;
      b.frame(0.1);
    }
    b.session.pounceTime = 0;
    expect(b.step(), `pounces ${pounces}`).toBe(2);
    const item = b.items.list.find((it) => it.id === 'fair-ball');
    expect(item.label).toBe('crystal ball');
    expect(d2(item, ball.position)).toBeLessThan(0.1); // it lies where she caught it
    expect(recipe('fair-fortune').steps[2].itemAt).toEqual({ x: FD.BALL_SPOTS[0].x, z: FD.BALL_SPOTS[0].z }); // the registry's recipe was not moved
    b.pick('fair-ball');
    b.walk(FD.DROP);
    b.frames(5);
    await paidAndRecorded(b);
    expect(b.stubs.crystalBall.visible).toBe(true);
    b.job.dispose();
  });
  it('left half way, the world\'s ball comes back', () => {
    const b = rig('fair-fortune');
    b.frames(5);
    b.job.dispose();
    expect(b.stubs.crystalBall.visible).toBe(true);
  });
});

describe('fair-tune: the lost tune', () => {
  const lamps = (b) => b.scene.children.filter((o) => o.name === 'job-colour-posts').map((g) => g.userData.lamps[0].userData.on);
  it('listens, plays the posts in the order the lamps show (muted: no audio at all), then creeps to the box; running at it only puts her back', async () => {
    const b = rig('fair-tune');
    b.set({ x: 0, z: 11 });
    b.frames(15);
    expect(lamps(b)).toHaveLength(4);
    b.walk(FD.MGR_SOUTH);
    expect(b.step()).toBe(1);
    // the order is shown by the lamps alone
    const seen = [];
    for (let i = 0; i < 60; i++) { b.still(1); const on = lamps(b).findIndex(Boolean); if (on >= 0 && seen.at(-1) !== on) seen.push(on); if (seen.length === 3) break; }
    expect(seen).toEqual([...FD.TUNE_ORDER]);
    b.still(25);
    // a wrong post: nothing is lost, the show starts again
    b.walk(FD.POSTS[2]); b.still(10);
    expect(b.step()).toBe(1);
    b.walk({ x: 0, z: 9 }); b.still(60);
    for (const i of FD.TUNE_ORDER) { if (b.step() !== 1) break; b.walk(FD.POSTS[i]); b.still(10); }
    expect(b.step()).toBe(2);
    // running at the shy box: back to the retry spot, same step
    b.set({ x: 0, z: -13 }); b.still(5);
    b.walk(FD.BOX_STAND, 4.5, () => b.session.cat.position.z > -10.8);
    b.still(10);
    expect(b.step()).toBe(2);
    expect(d2(b.session.cat.position, FD.BOX_RETRY)).toBeLessThan(0.1);
    expect(b.jobLog.stepEnd.mock.calls.length).toBe(2);
    b.player.stalking = true;
    b.walk(FD.BOX_STAND, 1.4);
    b.player.stalking = false;
    b.frames(3);
    await paidAndRecorded(b);
    expect(b.stubs.musicBox.rotation.z).toBe(0);
    b.job.dispose();
  });
});

describe('roofs-kite: the snagged kite', () => {
  it('climbs to the ridge, follows the gusts, pins the kite and takes it to the eave over the child', async () => {
    const b = rig('roofs-kite');
    b.set({ x: 17, y: 3.6, z: 14 });
    b.frames(15);
    expect(b.named('roofs-kite')).toBeTruthy();
    expect(b.scene.children.some((o) => o.name === 'job-child' && o.position.y < -3)).toBe(true);
    b.walk({ ...RD.KITE_LISTEN, y: 6.6 });
    expect(b.step()).toBe(1);
    b.walk({ x: 19.9, y: 8.1, z: 7.5 });
    b.walk({ x: RD.KITE_REACH.x, y: 8.1, z: 7.5 });
    expect(b.step()).toBe(2);
    const kite = b.named('roofs-kite');
    b.still(1);
    const hops = new Set();
    for (let i = 0; i < 400 && b.step() === 2; i++) {
      hops.add(Math.round(kite.position.x));
      const cat = b.session.cat.position;
      if (cat.x - kite.position.x > 0.4) cat.x -= 0.2; // she walks the ridge west after it
      b.player.speed = 2; b.player.inputActive = true;
      b.frame(0.1);
      expect(Math.abs(kite.position.z - 7.5), 'it stays on the ridge').toBeLessThan(0.01);
      expect(kite.position.y, 'over the ridge, never down in the tiles').toBeGreaterThan(8.1);
    }
    expect(b.step()).toBe(3);
    expect(hops.size).toBeGreaterThan(2);
    expect(kite.position.x).toBeCloseTo(5, 1);
    b.frames(2);
    expect(kite.visible).toBe(false);
    expect(d2(b.items.list.find((it) => it.id === 'roofs-kite-item'), kite.position), 'it lies where she pinned it').toBeLessThan(0.1);
    b.pick('roofs-kite-item');
    b.walk({ x: 3.5, y: 6.6, z: 7.5 });
    b.walk({ x: RD.EAVE.x, y: 6.6, z: RD.EAVE.z });
    b.frames(3);
    await paidAndRecorded(b);
    expect(b.items.take).toHaveBeenCalledWith('roofs-kite-item');
    b.job.dispose();
  });
  it('a pounce that does land (off a ridge) pins the kite where it is, and the registry recipe is never moved', () => {
    const b = rig('roofs-kite');
    b.set({ x: 17, y: 6.6, z: 10 }); b.frames(3);
    b.job.credit({ job: 'roofs-kite', step: 1 });
    b.set({ x: RD.KITE_RUN[0].x, y: 8.1, z: 7.5 }); b.session.pounceTime = 0.3; b.frames(1); b.session.pounceTime = 0; b.frames(3);
    expect(b.step()).toBe(3);
    expect(d2(b.items.list.find((it) => it.id === 'roofs-kite-item'), b.named('roofs-kite').position)).toBeLessThan(0.1);
    expect(recipe('roofs-kite').steps[3].itemAt).toEqual({ x: RD.KITE_RUN[3].x, z: RD.KITE_RUN[3].z });
    b.job.dispose();
  });
  it('the kite waits while she is far off: nothing times out', () => {
    const b = rig('roofs-kite');
    b.set({ x: 17, y: 6.6, z: 10 }); b.frames(3);
    b.job.credit({ job: 'roofs-kite', step: 1 });
    b.set({ x: 30, y: 9.6, z: 0 }); b.still(300);
    expect(b.step()).toBe(2);
    expect(b.named('roofs-kite').position.x).toBeCloseTo(10, 5);
    b.job.dispose();
  });
});

describe('roofs-chimneys: follow-the-leader', () => {
  it('goes to the puffing chimney, copies the three in order (a wrong one does nothing but show again), and follows the pigeon to the warm chimney', async () => {
    const b = rig('roofs-chimneys');
    b.set({ x: -8, y: 6.6, z: 10 });
    b.frames(15);
    b.walk({ x: -20, y: 8.1, z: 7.5 });
    expect(b.step()).toBe(1);
    const puffs = () => b.scene.children.filter((o) => o.name === 'job-puff' && o.visible).map((o) => Math.round(o.position.x / 10) * 10 || 0);
    // wait out the first show, then touch a wrong chimney: nothing is lost, and the order plays again from the start
    b.set({ x: -8, y: 6.6, z: 10 }); b.still(70);
    b.set(RD.CHIMNEY_STACKS[2]); b.still(10);
    expect(b.step()).toBe(1);
    b.set({ x: -8, y: 6.6, z: 10 });
    const seen = [];
    for (let i = 0; i < 80 && seen.length < 3; i++) { b.still(1); for (const x of puffs()) if (!seen.includes(x)) seen.push(x); }
    expect(seen, 'the order reads by sight: smoke at each chimney in turn').toEqual(RD.CHIMNEY_ORDER.map((i) => RD.CHIMNEY_STACKS[i].x));
    b.still(30);
    for (const i of RD.CHIMNEY_ORDER) { b.set(RD.CHIMNEY_STACKS[i]); b.still(10); }
    expect(b.step()).toBe(2);
    const leader = b.scene.children.filter((o) => o.name === 'critter-roofs-guide').find((o) => d2(o.position, RD.CHIMNEY_STACKS[2]) < 1);
    expect(leader, 'the last pigeon leads').toBeTruthy();
    for (let i = 0; i < 400 && b.step() === 2 && !b.job.done; i++) {
      const cat = b.session.cat.position, d = d2(cat, leader.position);
      if (d > 2) cat.x += Math.sign(leader.position.x - cat.x) * 0.2;
      b.player.speed = 2; b.player.inputActive = true;
      b.frame(0.1);
    }
    expect(leader.position.x).toBeCloseTo(RD.WARM_STACK.x, 0);
    await paidAndRecorded(b);
    b.job.dispose();
  });
});
