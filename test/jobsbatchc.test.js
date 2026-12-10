import './helpers/jobtools.js';
// Job sets B2, batch C: river-kingfisher, river-dragonfly, moor-skylark, moor-warren. A bot notices each trouble in the world, then walks every step through the real recipe to the finish
// (a path over the real place's walkable and wadeable ground), checks every retry spot loses nothing, the finish line, the standard pay and the save's `last`.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

stubCanvasDocument();
const riverWorld = await import('../src/world/river.js');
const moorWorld = await import('../src/world/moor.js');
const { isWalkableAt, isWadeableAt } = await import('../src/player.js');
const { RECIPES: RIVER } = await import('../src/jobs/places/river.js');
const { RECIPES: MOOR } = await import('../src/jobs/places/moor.js');
const R = await import('../src/jobs/places/riverdata.js');
const M = await import('../src/jobs/places/moordata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { createJobSet, troubleAnchor, NOTICE_R } = await import('../src/jobs/notice.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { REPEAT } = await import('../src/jobs/kindslive.js');
const { phrase } = await import('../src/clanphrases.js');

const AREAS = { river: riverWorld.build(new THREE.Scene()), moor: moorWorld.build(new THREE.Scene()) };
const byId = (id) => [...RIVER, ...MOOR].find((r) => r.id === id);
const IDS = ['river-kingfisher', 'river-dragonfly', 'moor-skylark', 'moor-warren'];
const KINDS = {
  'river-kingfisher': ['listen', 'follow', 'wade'],
  'river-dragonfly': ['listen', 'repeat', 'reach'],
  'moor-skylark': ['listen', 'follow', 'follow', 'reach'],
  'moor-warren': ['listen', 'sneak', 'reach'],
};
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- a path over the real ground ---------------------------------------------------------------------------------------
const CELL = 0.5;
function route(area, from, to) {
  const ok = (x, z) => isWalkableAt(area, x, z) || isWadeableAt(area, x, z);
  const key = (i, j) => `${i},${j}`;
  const start = [Math.round(from.x / CELL), Math.round(from.z / CELL)];
  const prev = new Map([[key(...start), null]]);
  const queue = [start];
  for (let n = 0; n < queue.length; n++) {
    const [i, j] = queue[n];
    if (Math.hypot(i * CELL - to.x, j * CELL - to.z) <= CELL) {
      const out = [{ x: to.x, z: to.z }];
      for (let c = [i, j]; c; c = prev.get(key(...c))) out.unshift({ x: c[0] * CELL, z: c[1] * CELL });
      return out;
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (prev.has(key(p, q)) || !ok(p * CELL, q * CELL)) continue;
      prev.set(key(p, q), [i, j]);
      queue.push([p, q]);
    }
  }
  throw new Error(`no way from ${from.x},${from.z} to ${to.x},${to.z}`);
}

// ---- the walk ------------------------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

function rig(id, extra = {}, sessionExtra = {}) {
  const recipe = byId(id);
  const awards = [];
  const log = { awardOnce: (...a) => { awards.push(a); if (a[0] === 'placejob') r.hud.toast(a[2]); return a[0] === 'placejob' ? 60 : 20; } };
  const r = makeRig((c) => { Object.assign(c.session, sessionExtra); return startJob(c); }, { dom, recipe, scene, ground: { y: () => 0 }, log, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.awards = awards;
  r.area = AREAS[recipe.place];
  const at = noticedFrom(r.area, recipe);
  r.at(at.x, 0, at.z);
  return r;
}
// where she stands when she notices the trouble: on ground, about NOTICE_R from it, on the spawn's side
function noticedFrom(area, recipe) {
  const a = troubleAnchor(recipe), d = Math.hypot(area.spawn.x - a.x, area.spawn.z - a.z);
  return nearGround(area, { x: a.x + ((area.spawn.x - a.x) / d) * (NOTICE_R - 0.5), z: a.z + ((area.spawn.z - a.z) / d) * (NOTICE_R - 0.5) });
}
const index = (r) => r.job.run.index;
const stepOf = (r) => r.job.recipe.steps[index(r)];
const moved = (r, i) => index(r) !== i || r.job.done;

// walk toward `to` along the ground at `speed` m/s; stops early once the step has moved on
function walk(r, to, speed = 3, { y = 0 } = {}) {
  const i = index(r);
  const from = { x: r.session.cat.position.x, z: r.session.cat.position.z };
  if (d2(from, to) < 0.05) { r.at(to.x, y, to.z); r.frame(); return; }
  const end = y > 0 && !isWalkableAt(r.area, to.x, to.z) ? nearGround(r.area, to) : to; // onto a perch: walk to its foot, then hop
  for (const p of route(r.area, from, end).slice(1)) {
    for (let n = 0; n < 2000 && !moved(r, i); n++) {
      const c = r.session.cat.position, d = Math.hypot(p.x - c.x, p.z - c.z), s = speed * 0.1;
      const x = d <= s ? p.x : c.x + ((p.x - c.x) / d) * s, z = d <= s ? p.z : c.z + ((p.z - c.z) / d) * s;
      r.player.speed = speed;
      r.player.water = !isWalkableAt(r.area, x, z) && isWadeableAt(r.area, x, z) ? 'wade' : 'dry';
      r.at(x, d2({ x, z }, to) < 0.4 ? y : 0, z);
      r.frame();
      if (d <= s) break;
    }
  }
  r.player.speed = 0;
  if (y > 0 && !moved(r, i)) { r.at(to.x, y, to.z); r.frame(); }
}
const still = (r, secs) => { r.player.speed = 0; r.frames(Math.ceil(secs / 0.1)); };
const creature = (r, who) => scene.children.find((o) => o.userData?.jobWho === who);

function playStep(r, speed = 3) {
  const i = index(r), step = stepOf(r), to = step.where;
  switch (step.kind) {
    case 'follow': {
      // she follows the bird: always toward where it is now, never ahead of it
      for (let n = 0; n < 3000 && !moved(r, i); n++) {
        const b = creature(r, step.mover.actor.who).position, c = r.session.cat.position;
        const d = Math.hypot(b.x - c.x, b.z - c.z);
        if (d > 2) {
          const way = route(r.area, c, nearGround(r.area, b));
          const p = way[Math.min(way.length - 1, 1)];
          const e = Math.hypot(p.x - c.x, p.z - c.z) || 1, s = Math.min(e, speed * 0.1);
          r.player.speed = speed;
          r.at(c.x + ((p.x - c.x) / e) * s, 0, c.z + ((p.z - c.z) / e) * s);
        } else r.player.speed = 0;
        r.frame();
      }
      break;
    }
    case 'repeat': {
      walk(r, to, speed);
      still(r, step.order.length * (REPEAT.LIT + REPEAT.GAP) + REPEAT.PAUSE + 0.5);
      for (const n of step.order) { walk(r, step.points[n], speed); still(r, REPEAT.STILL + 0.2); }
      break;
    }
    case 'sneak': {
      r.player.stalking = true;
      for (const p of [step.cover, to]) walk(r, p, 1.6);
      still(r, 0.5);
      r.player.stalking = false;
      break;
    }
    case 'reach': walk(r, to, speed, { y: to.y ?? 0 }); break;
    default: walk(r, to, speed); still(r, 0.5);
  }
  for (let k = 0; k < 40 && !moved(r, i); k++) r.frames(5);
}
// the nearest standable ground to a creature that may be over water
function nearGround(area, p) {
  for (let rad = 0; rad < 4; rad += 0.5) for (let a = 0; a < 16; a++) {
    const x = p.x + Math.cos((a / 16) * Math.PI * 2) * rad, z = p.z + Math.sin((a / 16) * Math.PI * 2) * rad;
    if (isWalkableAt(area, x, z)) return { x, z };
  }
  throw new Error(`no ground near ${p.x},${p.z}`);
}
const goTo = (r, n) => { while (index(r) < n) playStep(r); expect(index(r)).toBe(n); };
const messages = (r) => r.note.mock.calls.map((c) => c[1]?.message ?? c[1]);

describe('batch C: the recipes', () => {
  it('are registered beside each place\'s first job', () => {
    expect(RIVER.map((r) => r.id)).toEqual(['river-duckling', 'river-kingfisher', 'river-dragonfly']);
    expect(MOOR.map((r) => r.id)).toEqual([MOOR[0].id, 'moor-skylark', 'moor-warren']);
  });
  for (const id of IDS) {
    it(`${id}: passes validateJob, has every hook, the planned kinds and two stats`, () => {
      const r = byId(id);
      expect(validateJob(r)).toEqual([]);
      expect(checkRecipeHooks(r)).toEqual([]);
      expect(ENDINGS[r.ending]).toBeTypeOf('function');
      expect(r.steps.map((s) => s.kind)).toEqual(KINDS[id]);
      expect(r.stats).toHaveLength(2);
      expect(r.needs).toBeUndefined();
      expect(r.steps[0].handoff.sound).toBeTypeOf('string');
    });
    it(`${id}: premise, finish and name read in both word sets, never the family word, no series word in the everyday set`, () => {
      const r = byId(id);
      const [place, short] = id.split('-');
      const keys = [r.premise, r.finish, `job.name.${place}.${short}`];
      expect(keys.slice(0, 2)).toEqual([`${place}.job.${short}.premise`, `${place}.job.${short}.finish`]);
      const check = () => {
        for (const k of keys) {
          const line = phrase(k);
          expect(line, k).not.toBe(k);
          expect(line.length, k).toBeLessThanOrEqual(90);
          expect(/\bkits?\b/i.test(line), line).toBe(false);
          expect(bannedIn(line), line).toBeNull();
        }
      };
      check();
      withOffWords(check);
      expect(jobText(r, 'premise')).toBe(phrase(r.premise));
    });
  }
});

describe('batch C: where things are', () => {
  const stand = (place, p) => isWalkableAt(AREAS[place], p.x, p.z);
  for (const id of IDS) {
    it(`${id}: every where and retry can be walked to from the spawn, and the trouble can be noticed from ground`, () => {
      const r = byId(id), area = AREAS[r.place];
      let from = area.spawn;
      const at = troubleAnchor(r);
      expect(d2(nearGround(area, at), at)).toBeLessThan(NOTICE_R);
      for (const [i, s] of r.steps.entries()) {
        if (s.retry) expect(stand(r.place, s.retry), `step ${i} retry`).toBe(true);
        if (s.kind === 'wade') { expect(isWadeableAt(area, s.where.x, s.where.z)).toBe(true); expect(stand(r.place, s.where)).toBe(false); }
        else expect(() => route(area, from, s.where.y ? nearGround(area, s.where) : s.where), `step ${i}`).not.toThrow();
        from = s.retry ?? (s.kind === 'wade' ? from : s.where);
        if (!isWalkableAt(area, from.x, from.z)) from = nearGround(area, from);
      }
    });
  }
  it('the numbers copied from the River and the Moor are theirs', () => {
    const S = riverWorld.RIVER_STONES;
    for (const p of R.FLY_STONES) { expect(p.x).toBe(S.x); expect(p.z).toBeGreaterThanOrEqual(S.z1); expect(p.z).toBeLessThanOrEqual(S.z2); expect(stand('river', p)).toBe(true); }
    expect(AREAS.river.perches.some((p) => p.x === R.WARM_ROCK.x && p.z === R.WARM_ROCK.z && p.y === R.WARM_ROCK.y)).toBe(true);
    expect(AREAS.moor.perches.some((p) => p.x === M.BOULDER.x && p.z === M.BOULDER.z && p.y === M.BOULDER.y)).toBe(true);
    const rabbits = AREAS.moor.critterSpawns.filter((c) => c.type === 'rabbit');
    for (const p of [M.LOOKOUT, M.LOOKOUT_2]) expect(rabbits.some((c) => c.x === p.x && c.z === p.z)).toBe(true);
    for (const p of M.LARK_ROAD) { const s = moorWorld.MOOR_WATERS.find((w) => w.id === 'river-south'); if (p.x >= s.minX && p.x <= s.maxX) expect(stand('moor', p)).toBe(true); }
    expect(AREAS.moor.moments.map((m) => m.id)).toContain('rabbit-bolt');
  });
});

describe('batch C: noticing the trouble', () => {
  for (const id of IDS) {
    it(`${id}: a sound, a twinkle and a creature, no word; walking up to it starts this job`, () => {
      const recipe = byId(id);
      const session = { cat: { position: new THREE.Vector3(999, 0, 999) }, job: null, carry: { mouth: { held: null }, items: null } };
      const started = [];
      const set = createJobSet({ session, scene, audio: null, ground: { y: () => 0 }, note: (_k, e) => { throw e; } }, [recipe], (r) => { started.push(r.id); return { active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, ask() {}, snapshot: () => null, dispose() {} }; });
      session.job = set;
      expect(set.troubles).toEqual([id]);
      const at = troubleAnchor(recipe);
      set.update(0.1, 0, { x: at.x + NOTICE_R + 3, z: at.z }, null, session);
      expect(started).toEqual([]);
      expect(scene.children.length).toBeGreaterThan(1); // the twinkle and the creature
      for (let i = 0; i < 15; i++) set.update(0.1, 0.1 * i, { x: at.x, z: at.z }, null, session); // (she walks up and stops by it)
      expect(started).toEqual([id]);
      set.dispose();
      expect(scene.children).toHaveLength(0);
    });
  }
});

describe('batch C: a bot walks each job from the trouble to the finish', () => {
  for (const id of IDS) {
    for (const reducedMotion of [false, true]) {
      it(`${id}${reducedMotion ? ' (reduced motion)' : ''}`, async () => {
        const r = rig(id, { reducedMotion });
        r.frames(2);
        const recipe = byId(id);
        for (let n = 0; n < recipe.steps.length; n++) {
          expect(index(r), `at step ${n}`).toBe(n);
          expect(r.hudCalls(), 'no words between premise and finish').toBe(0);
          let tris = 0, casters = 0;
          scene.traverse((o) => { if (o.isMesh && o.visible) { tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; if (o.castShadow) casters++; } });
          expect(tris).toBeLessThanOrEqual(13000);
          expect(casters).toBe(0);
          playStep(r);
          expect(index(r) > n || r.job.done, `step ${n} (${recipe.steps[n].kind}) did not finish`).toBe(true);
        }
        expect(r.job.done).toBe(true);
        r.frames(80);
        await new Promise((res) => setTimeout(res, 0));
        expect(r.hud.toast.mock.calls.map((c) => c[0])).toEqual([jobText(recipe, 'finish')]);
        expect(r.hud.setHint).not.toHaveBeenCalled();
        expect(r.awards.map((a) => [a[0], a[1].split(':').slice(0, 2).join(':')])).toEqual([['placejob', `place-job:${id}`], ['placejobfirst', `place-job-first:${id}`]]);
        expect(r.progression.state.jobs.last[recipe.place]).toBe(id);
        expect(messages(r)).toEqual([]);
        r.job.dispose();
        expect(scene.children.map((o) => o.name)).toEqual([]);
      });
    }
    it(`${id}: leaving in any step leaves nothing behind`, () => {
      for (let stop = 0; stop < byId(id).steps.length; stop++) {
        const hoop = new THREE.Group();
        const r = rig(id);
        r.session.race = { group: hoop };
        r.frames(1);
        goTo(r, stop);
        r.frames(3);
        r.job.dispose();
        expect(scene.children.map((o) => o.name), `stop ${stop}`).toEqual([]);
        expect(hoop.visible).toBe(true);
      }
    });
  }
});

describe('batch C: nothing is ever lost', () => {
  const rush = (r) => { r.player.zooming = true; r.player.inputActive = true; };
  const calm = (r) => { r.player.zooming = false; r.player.inputActive = false; };

  it('kingfisher: rushing it sends it off, a calm walk brings the step on; standing on dry bank is not the wade', () => {
    const r = rig('river-kingfisher');
    r.frames(1);
    goTo(r, 1);
    rush(r);
    const b = () => creature(r, 'fisher').position;
    for (let n = 0; n < 50; n++) { const g = nearGround(r.area, b()); r.at(g.x, 0, g.z); r.frame(); }
    expect(index(r)).toBe(1);
    expect(r.job.done).toBe(false);
    calm(r);
    playStep(r);
    expect(index(r)).toBe(2);
    r.at(-13, 0, -28); r.player.water = 'dry'; r.frames(10);
    expect(index(r)).toBe(2);
    playStep(r);
    expect(r.job.done).toBe(true);
    r.job.dispose();
  });
  it('kingfisher: a child who runs the whole way (the zoomies from holding the arrows) sends it off, but it still flies on to the end and the wade works', () => {
    const r = rig('river-kingfisher');
    r.frames(1);
    goTo(r, 1);
    rush(r);
    playStep(r, 3.5 * 1.55);
    expect(index(r)).toBe(2);
    calm(r);
    r.at(-13, 0, -29.7); r.player.water = 'wade'; r.frames(10);
    expect(r.job.done).toBe(true);
    r.job.dispose();
  });
  it('dragonfly: a wrong stone shows the order again, and the right order still works; the flies show the order by sight', () => {
    const r = rig('river-dragonfly');
    r.frames(1);
    goTo(r, 1);
    const step = stepOf(r);
    walk(r, step.where);
    const wrong = step.points.findIndex((_p, n) => n !== step.order[0]);
    still(r, 6); // she watches the order from the bank
    walk(r, step.points[wrong]);
    still(r, REPEAT.STILL + 0.2);
    expect(index(r)).toBe(1);
    const seen = []; // the replay, watched from where she is
    for (let n = 0; n < 60; n++) { r.frame(); const lit = scene.children.find((o) => o.userData?.jobStone !== undefined && o.visible)?.userData.jobStone; if (lit !== undefined && seen.at(-1) !== lit) seen.push(lit); }
    expect(seen.join('')).toContain(step.order.join(''));
    walk(r, step.where);
    playStep(r);
    expect(index(r)).toBe(2);
    const rock = stepOf(r).where;
    r.at(rock.x, 0, rock.z); r.frames(10);
    expect(r.job.done).toBe(false); // she has to hop up
    playStep(r);
    expect(r.job.done).toBe(true);
    r.job.dispose();
  });
  it('skylark: a fast cat never overruns it, a slow cat is waited for', () => {
    for (const speed of [4.7, 0.8]) {
      const r = rig('moor-skylark');
      r.frames(1);
      while (!r.job.done && index(r) < 4) { const i = index(r); playStep(r, speed); expect(index(r) > i || r.job.done, `speed ${speed} step ${i}`).toBe(true); }
      expect(r.job.done, `speed ${speed}`).toBe(true);
      r.job.dispose();
    }
    const r = rig('moor-skylark');
    r.frames(1);
    goTo(r, 1);
    r.at(30, 0, 25.5);
    r.frames(200); // she stays where she is
    expect(index(r)).toBeLessThanOrEqual(2);
    expect(r.job.done).toBe(false);
    r.job.dispose();
  });
  it('warren: a spotted cat is only stepped back to the retry spot, the step stays, and the lookout dives', () => {
    const r = rig('moor-warren');
    r.frames(1);
    goTo(r, 1);
    const step = stepOf(r), w = step.watcher;
    const yaw = w.yaws[0] - 0.55; // inside the first look, past both gorse clumps
    r.at(w.at.x + Math.sin(yaw) * 5, 0, w.at.z + Math.cos(yaw) * 5);
    r.frames(12);
    expect(index(r)).toBe(1);
    expect(d2(r.session.cat.position, step.retry)).toBeLessThan(0.1);
    expect(r.job.done).toBe(false);
    playStep(r);
    expect(index(r)).toBe(2);
    r.job.dispose();
  });
  it('warren: the world\'s rabbits and the rabbit-bolt moment sit out while the job runs, and come back', () => {
    for (const finish of [false, true]) {
      const mk = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); return { type: 'rabbit', group: g, hidden: false }; };
      const list = [mk(32, -30), mk(36, -29), mk(4, 40)];
      const bolt = { id: 'rabbit-bolt' }, moments = [bolt];
      const r = rig('moor-warren', {}, { critters: { list }, areaData: { moments } });
      r.frames(3);
      expect(list.map((e) => e.hidden)).toEqual([true, true, false]);
      expect(moments).toEqual([]);
      if (finish) { while (!r.job.done) playStep(r); r.frames(80); }
      r.job.dispose();
      expect(list.map((e) => e.hidden)).toEqual([false, false, false]);
      expect(list.every((e) => e.group.visible)).toBe(true);
      expect(moments).toEqual([bolt]);
    }
  });
});
