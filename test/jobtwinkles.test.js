import './helpers/jobtools.js';
// Every glint or twinkle a job step shows must be something she can take in that step, or (for a listen step) the next step's target, which she may walk straight to:
// then the listen is done at once (live.js skip-ahead). The audit runs each recipe's steps with a recording sparkle and lists every point shown.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { createPeopleKit } from '../src/people/index.js';
stubCanvasDocument();
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { enterKind, exitKind, SEARCH } = await import('../src/jobs/kindslive.js');
const { atNextTarget, startJob } = await import('../src/jobs/live.js');
const { RECIPES } = await import('../src/jobs/places/fair.js');
const D = await import('../src/jobs/places/fairdata.js');
for (const p of JOB_PLACES) await loadPlace(p);

const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inZone = (p, w, slack = 0) => !!w && d2(p, w) <= (w.r ?? 0) + slack;
// the points a step lets her take: its zone, its items, its item, repeat points, the mover's spots, a sniff
const takeable = (s) => [s.where, ...(s.items ?? []).map((p) => ({ ...p, r: SEARCH.FOUND })), s.itemAt && { ...s.itemAt, r: 1.6 }, ...(s.points ?? []).map((p) => ({ ...p, r: 1.8 })), ...(s.mover?.spots ?? s.mover?.path ?? []).map((p) => ({ ...p, r: 1.5 })), s.sniff && { ...s.sniff.at, r: s.sniff.r ?? 1.5 }].filter(Boolean);

// pale rings round a thing the teller points at (a ring is a look-here mark, not a pickup, and nothing is to be taken there until the ball is back)
const RINGS = new Set(['fair-fortune:stand']);

function glintsOf(recipe, i) {
  const shown = [];
  const sparkle = { show: (id, at) => shown.push({ id, at: { x: at.x, z: at.z } }), hide() {}, pulse() {}, update() {}, dispose() {} };
  const cues = { play: () => ({ stop() {} }), update() {}, dispose() {} };
  const session = { cat: { position: new THREE.Vector3(1e4, 0, 1e4) }, notice: null, carry: { mouth: { held: null }, items: { addHidden: (c) => c, placeAt() {}, showAt() {}, take() {}, list: [] } }, remotes: { list: [] } };
  const k = { session, cues, sparkle, scene: new THREE.Scene(), reduced: true, groundY: () => 0, actorCtx: { scene: new THREE.Scene(), people: createPeopleKit, groundY: () => 0 }, note() {}, now: () => 0, seed: 1, saved: () => ({}), cast: { actors: new Map() } };
  const h = enterKind(k, recipe.steps[i], i);
  exitKind(h, 'done');
  return shown;
}

describe('every glint a job step shows can be taken in that step, or is the next step\'s target', () => {
  const caught = [];
  for (const place of JOB_PLACES) {
    for (const base of RECIPES_BY_PLACE[place] ?? []) {
      const recipe = typeof base.resolve === 'function' ? base.resolve(1) : base;
      it(`${recipe.id}`, () => {
        recipe.steps.forEach((s, i) => {
          for (const g of glintsOf(recipe, i).filter((x) => x.id !== `step${i}` && !RINGS.has(`${recipe.id}:${x.id}`))) { // (the step's own beacon marks its target or its actor, not a thing to take)
            const ok = takeable(s).some((w) => inZone(g.at, w, 0.5)) || (s.kind === 'listen' && recipe.steps[i + 1] && takeable(recipe.steps[i + 1]).some((w) => inZone(g.at, w, 0.5)));
            if (!ok) caught.push(`${recipe.id} step ${i} (${s.kind}) shows ${g.id} at ${g.at.x},${g.at.z}`);
            expect(ok, `${recipe.id} step ${i} (${s.kind}) shows ${g.id} at ${g.at.x},${g.at.z}`).toBe(true);
          }
        });
      });
    }
  }
});

describe('skip-ahead and the juggler\'s pins', () => {
  let dom;
  beforeEach(() => { dom = makeDom(); });
  afterEach(() => dom.restore());
  const R = RECIPES[0];
  const rig = () => {
    const r = makeRig(startJob, { dom, recipe: R, scene: new THREE.Scene(), people: createPeopleKit, ground: { y: () => 0 }, skipGlimpse: true });
    r.items.list = [];
    r.items.addHidden = (c) => { const it = { ...c, mesh: c.mesh ?? new THREE.Group() }; r.items.list.push(it); return it; };
    r.items.hold = () => {};
    return r;
  };
  it('atNextTarget: only a listen step, and only at the next step\'s item or zone', () => {
    expect(atNextTarget(R.steps[0], R.steps[1], D.PIN1)).toBe(true);
    expect(atNextTarget(R.steps[0], R.steps[1], D.SPAWN)).toBe(false);
    expect(atNextTarget(R.steps[1], R.steps[2], D.PIN1)).toBe(false);
  });
  it('walking straight to the first pin, never near the juggler: the listen completes and the pin is found, into her mouth', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, D.SPAWN.z); r.frames(2);
    expect(r.job.run.index).toBe(0);
    r.at(D.PIN1.x, 0, D.PIN1.z); r.frames(2);
    expect(r.job.run.index).toBe(1);
    r.frames(10); // stands still 0.6 s
    expect(r.session.carry.mouth.held?.kind).toBe('pin');
  });
  it('a walk to the juggler first behaves as before: listen at the juggler, then the pin', () => {
    const r = rig();
    r.at(D.LISTEN.x, 0, D.LISTEN.z); r.frames(2);
    expect(r.job.run.index).toBe(1);
    r.at(D.PIN1.x, 0, D.PIN1.z); r.frames(10);
    expect(r.session.carry.mouth.held?.kind).toBe('pin');
  });
  it('E beside the juggler while the listen is open is answered: he calls and she turns to look at him', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, D.SPAWN.z); r.frames(2);
    r.session.notice = null;
    r.at(D.JUGGLER.x, 0, D.JUGGLER.z + 3.5); r.session.cat.position.z = D.SPAWN.z; // far: no answer needed
    r.at(D.JUGGLER.x + 2.9, 0, D.JUGGLER.z + 0.1);
    r.session.notice = null;
    r.job.ask();
    expect(r.session.notice).toBeTruthy();
  });
  it('the pin she carries is handed to the juggler by arriving beside him: the mouth empties, the pin counts', () => {
    const r = rig();
    r.at(D.PIN1.x, 0, D.PIN1.z); r.frames(14);
    const held = r.session.carry.mouth.held;
    expect(held).toBeTruthy();
    const jug = r.scene.getObjectByName('fair-juggler-actor');
    expect(jug).toBeTruthy();
    r.at(jug.position.x + 1, 0, jug.position.z); r.frames(3);
    expect(r.session.carry.mouth.held).toBeNull();
    expect(r.job.run.snapshot().state.found).toEqual([0]);
  });
  it('a pin put down while she finds the other can still be picked up and handed over (review 2026-12-09)', () => {
    const r = rig();
    const jug = () => r.scene.getObjectByName('fair-juggler-actor');
    r.at(D.PIN1.x, 0, D.PIN1.z); r.frames(14);
    const first = r.session.carry.mouth.held;
    expect(first?.id).toBe('fair-pin-0');
    r.session.carry.mouth.held = null; r.frames(1); // E: she puts the first pin down
    r.at(D.PIN2.x, 0, D.PIN2.z); r.frames(14);
    expect(r.session.carry.mouth.held?.id).toBe('fair-pin-1');
    r.at(jug().position.x + 1, 0, jug().position.z); r.frames(3); // the second pin is given
    expect(r.session.carry.mouth.held).toBeNull();
    r.session.carry.mouth.held = first; r.frames(1); // she picks the first one up again
    r.at(jug().position.x + 1, 0, jug().position.z); r.frames(3);
    expect(r.session.carry.mouth.held).toBeNull();
    expect(r.job.run.index).toBeGreaterThan(1); // both pins given: the search step is done
  });
});
