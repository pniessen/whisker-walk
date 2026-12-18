import './helpers/jobtools.js';
// Place jobs, the owner's two reports from Lighthouse Point (2026-12-10):
//  1. "I've found the crab with the keeper's glasses, but I can't get them back by pressing E": nothing said to JUMP. A press below a high target now answers
//     (she looks up, a hop arc and a paw mark on the perch, the hint line that names the jump control).
//  2. "I dropped the glasses next to the keeper's house, but nothing is happening": the delivery circle was small, and the crab's effect pulled the glasses
//     back to the beach every frame. An item put down near its destination counts; put down elsewhere it stays where it is, marked, and can be picked up.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';

stubCanvasDocument();
const { startJob } = await import('../src/jobs/live.js');
const { loadPlace, PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { KINDS, DROP_SLACK } = await import('../src/jobs/kinds.js');
const { jumpAnswer } = await import('../src/jobs/jumpanswer.js');
const { createCarryables } = await import('../src/carryables.js');
const { createAreaLoader } = await import('../src/game/areaload.js');
const { bestPerch, BASE_CLIMB_BUDGET } = await import('../src/climbing.js');
const { line } = await import('../src/tutorialwords.js');
const { bus } = await import('../src/events.js');

const areas = createAreaLoader();
const areaData = {};
const areaOf = async (place) => {
  if (!areaData[place]) { stubCanvasDocument(); const built = (await areas.ensure(place)).world.build(new THREE.Scene(), {}); areaData[place] = built.areaData ?? built; }
  return areaData[place];
};

let dom, scene, area, JOB, D, said, off;
beforeAll(async () => {
  expect(await loadPlace('lighthouse')).toBe(true);
  area = await areaOf('lighthouse');
  JOB = (await PLACE_LOADERS.lighthouse()).RECIPES[0];
  D = await import('../src/jobs/places/lighthousedata.js');
}, 120000);
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); said = []; off = bus.on('tip:answer', (e) => said.push(e?.id ?? null)); });
afterEach(() => { off(); dom.restore(); });

// A walk on the lighthouse's own ground with the real carryables, the job's first `done` steps already done.
function walk(done) {
  const r = makeRig((c) => startJob(c), { dom, recipe: JOB, scene, ground: area.ground });
  const items = createCarryables(scene, [], { ground: area.ground });
  Object.assign(r.session, { areaData: area, areaId: 'lighthouse', ground: area.ground });
  r.session.carry = { mouth: { held: null }, items };
  r.player.perchY = 0;
  r.frame();
  for (let i = 0; i < done; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
  const to = (p, up = 0) => r.at(p.x, area.ground.y(p.x, p.z) + up, p.z);
  const pick = () => { r.session.carry.mouth.held = { id: 'light-glasses', job: true }; items.hold('light-glasses', null); r.frames(2); };
  const drop = (x, z) => { r.session.carry.mouth.held = null; items.placeAt('light-glasses', x, z); };
  const glasses = () => items.list.find((it) => it.id === 'light-glasses');
  return { r, items, to, pick, drop, glasses };
}
const mark = () => scene.getObjectByName('jump-mark');

describe('a press below a high target says to jump', () => {
  it('beside the lighthouse ledge: she looks up, a mark shows on the rock, and the line names the jump', () => {
    const { r, to } = walk(2);
    to({ x: 6, z: 13.8 });
    r.session.sniffTime = 1; // (the E key's own nose-down)
    r.job.ask();
    expect(said).toEqual(['jump']);
    expect(mark(), 'a mark in the world').toBeTruthy();
    const paw = mark().children[0].position;
    expect(Math.hypot(paw.x - D.LEDGE.x, paw.z - D.LEDGE.z)).toBeLessThan(0.01);
    expect(paw.y).toBeGreaterThan(D.LEDGE.y);
    expect(r.session.sniffTime).toBe(0);
    expect(r.session.notice.at.y).toBeGreaterThan(D.LEDGE.y);
    to(D.LEDGE, D.LEDGE.y); // up she goes: the mark and the line leave
    r.frames(2);
    expect(mark()).toBeUndefined();
    expect(said.at(-1)).toBeNull();
    r.job.dispose();
  });
  it('far from it, or on a walk step, a press says nothing about jumping', () => {
    const { r, to } = walk(2);
    to(D.SPAWN);
    r.job.ask();
    expect(said).toEqual([]);
    expect(mark()).toBeUndefined();
    r.job.dispose();
  });
  it('the line is there for the keyboard, touch and the gamepad', async () => {
    const { PAD_WORDS } = await import('../src/tv/padwords.js');
    expect(line('hint.jump')).toMatch(/Space/);
    expect(line('hint.jump', { touch: true })).toMatch(/paw/);
    expect(PAD_WORDS['hint.jump']).toMatch(/⟦jump⟧/);
    expect(line('hint.float')).toMatch(/Space/);
    expect(line('hint.float', { touch: true })).toMatch(/paw/);
    expect(PAD_WORDS['hint.float']).toMatch(/⟦jump⟧/);
  });
  it('every reach step above the ground answers a press from beside it, unless it is walked to', async () => {
    // (walked to: stairs and upper floors, where the ground under the spot is already that high, and the Rooftops' kite up its own stairs)
    const WALKED = ['roofs-kite'];
    const missed = [];
    let answered = 0;
    for (const place of Object.keys(PLACE_LOADERS)) {
      const recipes = (await PLACE_LOADERS[place]()).RECIPES;
      let a = null;
      for (const job of recipes) {
        const steps = (typeof job.resolve === 'function' ? job.resolve(1) : job).steps;
        for (const step of steps) {
          const w = step.where;
          if (step.kind !== 'reach' || w.y === undefined || WALKED.includes(job.id)) continue;
          a ??= await areaOf(place);
          const ground = a.ground ?? { flat: true, y: () => 0 };
          const gy = (x, z) => (ground.flat ? 0 : ground.y(x, z));
          if (gy(w.x, w.z) >= w.y - 0.3) continue;
          let hit = null;
          for (let d = 0; d <= w.r + 3 && !hit; d += 0.4) for (let n = 0; n < 24 && !hit; n++) {
            const cat = new THREE.Object3D();
            const x = w.x + Math.cos((n / 24) * Math.PI * 2) * d, z = w.z + Math.sin((n / 24) * Math.PI * 2) * d;
            cat.position.set(x, gy(x, z), z);
            hit = jumpAnswer(step, { cat, areaData: a, areaId: place, ground }, { perchY: 0, canFloat: place === 'reef' }, {});
          }
          if (hit) answered++; else missed.push(`${job.id} (${w.x}, ${w.z}) y ${w.y}`);
        }
      }
    }
    expect(missed).toEqual([]);
    expect(answered).toBeGreaterThanOrEqual(12);
  }, 180000);
  it('the lighthouse ledge is one hop for a cat with no skill from every side, with nothing in the way', () => {
    const ledge = area.perches.find((p) => p.label === 'the high pool ledge');
    for (let n = 0; n < 72; n++) for (const d of [0, 0.4, 0.8, 1.15]) {
      const at = { x: ledge.x + Math.cos((n / 72) * Math.PI * 2) * d, z: ledge.z + Math.sin((n / 72) * Math.PI * 2) * d };
      expect(area.colliders.some((c) => Math.hypot(at.x - c.x, at.z - c.z) < c.r + 0.35), `blocked at ${n}, ${d}`).toBe(false);
      expect(bestPerch(area.perches, at, 0, null, BASE_CLIMB_BUDGET, { state: {}, ground: area.ground }), `side ${n}, ${d} m`).toBe(ledge);
    }
  });
});

describe('a job item put down near its destination is never silent', () => {
  it('counts for a carry step within reach of the spot, on the right level only', () => {
    const tick = (step, dropped) => KINDS.carry.tick({}, { cat: { x: 0, y: 0, z: 0, carrying: null }, dropped }, step).done;
    const step = { item: 'a', where: { x: 10, z: 0, r: 2 } };
    expect(tick(step, { x: 10 + 2 + DROP_SLACK - 0.1, y: 0, z: 0 })).toBe(true);
    expect(tick(step, { x: 10 + 2 + DROP_SLACK + 0.1, y: 0, z: 0 })).toBe(false);
    expect(tick(step, null)).toBe(false);
    expect(tick({ ...step, grab: true }, { x: 10, y: 0, z: 0 })).toBe(false);
    expect(tick({ ...step, where: { ...step.where, y: 4 } }, { x: 10, y: 0, z: 0 })).toBe(false);
  });
  it('the glasses put down beside the keeper\'s house are delivered', () => {
    for (const at of [{ x: -27.2, z: -3 }, { x: -28.5, z: -11 }, { x: -23, z: -7 }]) {
      const { r, to, pick, drop } = walk(3);
      pick();
      to(at);
      drop(at.x, at.z);
      r.frames(3);
      expect(r.job.run.done, `${at.x}, ${at.z}`).toBe(true);
      r.job.dispose();
    }
  });
  it('put down on the way they stay there, marked, and can be picked up again and delivered', () => {
    const { r, items, to, pick, drop, glasses } = walk(3);
    r.frames(20);
    pick();
    const at = { x: -25, z: 8 };
    to(at);
    drop(at.x, at.z);
    r.frames(60);
    expect(r.job.run.done).toBe(false);
    expect(glasses().mesh.position.x, 'not pulled back to the beach').toBeCloseTo(at.x, 1);
    expect(glasses().mesh.position.z).toBeCloseTo(at.z, 1);
    expect(glasses().mesh.position.y).toBeCloseTo(area.ground.y(at.x, at.z) + glasses().lift, 1);
    expect(glasses().mesh.visible).toBe(true);
    expect(r.session.jobLies).toMatchObject({ x: at.x, z: at.z });
    expect(items.nearest(r.session.cat.position, 1.2, true)?.id, 'the E prompt finds them').toBe('light-glasses');
    pick();
    expect(r.session.jobLies).toBeNull();
    to(D.DELIVER);
    r.frames(3);
    expect(r.job.run.done).toBe(true);
    r.job.dispose();
  });
});
