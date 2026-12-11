import './helpers/jobtools.js';
// Job sets B2, batch A: neighborhood-glasses, neighborhood-gate (the Neighbourhood) and park-feathers, park-butterfly (the Park).
// For each job: the recipe is good and says everything with a picture; every point is on open ground the cat reaches from the spawn on the real world; a BOT walks every step from the trouble to the
// finish (the cue, the retry spots, the pay, the record); the budgets hold; the yard's dog is only ever asleep or watching, never a chaser; nothing is left behind.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { createPeopleKit } from '../src/people/index.js';
import { isWalkableAt } from '../src/player.js';
import { canReach, climbBudget } from '../src/climbing.js';
import { propsFor, frameColliders } from '../src/propsets.js';
import { createYardDog } from '../src/yarddog.js';

stubCanvasDocument();
const hoodWorld = await import('../src/world/neighborhood.js');
const parkWorld = await import('../src/world/park.js');
const { loadPlace } = await import('../src/jobs/places/registry.js');
await loadPlace('neighborhood');
const { RECIPES: HOOD } = await import('../src/jobs/places/neighborhood.js');
const { RECIPES: PARK } = await import('../src/jobs/places/park.js');
const ND = await import('../src/jobs/places/neighborhooddata.js');
const PD = await import('../src/jobs/places/parkdata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { devRecipe } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { JOB_SET, jobsFor } = await import('../src/jobs/jobset.js');
const { createWatcher } = await import('../src/jobs/watcher.js');

const byId = (list, id) => list.find((r) => r.id === id);
const GLASSES = byId(HOOD, 'neighborhood-glasses'), GATE = byId(HOOD, 'neighborhood-gate');
const FEATHERS = byId(PARK, 'park-feathers'), BUTTERFLY = byId(PARK, 'park-butterfly');
const NEW = [GLASSES, GATE, FEATHERS, BUTTERFLY];
const same = (a, b) => { expect(a.x).toBeCloseTo(b.x, 6); expect(a.z).toBeCloseTo(b.z, 6); };

const hood = hoodWorld.build(new THREE.Scene());
const park = parkWorld.build(new THREE.Scene());
const POND = park.waters[0];
const CAT_RADIUS = 0.35;
const hoodWalkable = (x, z) => isWalkableAt(hood, x, z);
const parkWalkable = (x, z) => x >= park.bounds.minX && x <= park.bounds.maxX && z >= park.bounds.minZ && z <= park.bounds.maxZ
  && park.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) && Math.hypot(x - POND.x, z - POND.z) > POND.r;
const hoodFlood = floodFrom(hood, hood.spawn, hoodWalkable);
const parkFlood = floodFrom(park, park.spawn, parkWalkable);
const hoodNear = (p, r = 0.75) => hoodFlood.reachesWithin(p.x, p.z, r);
const parkNear = (p, r = 0.75) => parkFlood.reachesWithin(p.x, p.z, r);

describe('batch A: the four recipes', () => {
  it('are in their places, in the job set, and the loader and the dev switch know them', () => {
    expect(NEW.every(Boolean)).toBe(true);
    for (const r of [GLASSES, GATE]) { expect(r.place).toBe('neighborhood'); expect(HOOD).toContain(r); }
    for (const r of [FEATHERS, BUTTERFLY]) { expect(r.place).toBe('park'); expect(PARK).toContain(r); }
    for (const r of NEW) {
      const row = JOB_SET.find((x) => x.id === r.id);
      expect(row?.source, r.id).toBe('recipe');
      expect(row.place).toBe(r.place);
      expect(row.stats, r.id).toEqual(r.stats);
      expect(devRecipe(`?jobs=1&jobdev=${r.id}`)).toBe(r);
    }
    expect(jobsFor('neighborhood')).toHaveLength(3);
    expect(jobsFor('park')).toHaveLength(3);
  });
  it('pass validateJob, have every hook they name, and need no stat level (stats name what they train, nothing more)', () => {
    for (const r of NEW) {
      expect(validateJob(r), r.id).toEqual([]);
      expect(checkRecipeHooks(r), r.id).toEqual([]);
      expect(ENDINGS[r.ending], r.id).toBeTypeOf('function');
      expect(r.stats.length).toBeGreaterThanOrEqual(1);
      expect(r.stats.length).toBeLessThanOrEqual(2);
      expect(r.needs, r.id).toBeUndefined();
    }
  });
  it('are the jobs the premises say, step kind by step kind', () => {
    expect(GLASSES.steps.map((s) => s.kind)).toEqual(['listen', 'sneak', 'reach', 'carry']);
    expect(GATE.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'carry', 'carry']);
    expect(FEATHERS.steps.map((s) => s.kind)).toEqual(['listen', 'search', 'reach', 'reach']);
    expect(BUTTERFLY.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'carry', 'carry']);
    expect(GLASSES.steps[2]).toMatchObject({ holding: 'hood-glasses', itemKind: 'glasses' });
    expect(GLASSES.steps[2].where.y).toBe(ND.FENCE_TOP.y);
    expect(GATE.steps[2]).toMatchObject({ item: 'hood-key', itemKind: 'key', grab: true });
    expect(FEATHERS.steps[1].items).toHaveLength(2);
    expect(FEATHERS.steps[2].where.y).toBe(PD.RIM.y);
    expect(BUTTERFLY.steps[2]).toMatchObject({ item: 'park-hat', itemKind: 'hat', grab: true });
  });
  it('say everything with a picture or a sound: no text keys, a one-grapheme stamp, a sight part, a cue on the first step, no family word', () => {
    for (const r of NEW) {
      for (const s of r.steps) {
        for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key], `${r.id} ${s.kind}`).toBeUndefined();
        expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
        expect(s.handoff.sight.length).toBeGreaterThan(10);
        expect(s.beacon.sight.length).toBeGreaterThan(10);
      }
      const first = r.steps[0];
      expect(first.handoff.sound || first.handoff.actor || first.beacon.actor, `${r.id}: the trouble is a sound, a sparkle (the beacon) or an actor`).toBeTruthy();
      expect(/\bkits?\b/i.test(JSON.stringify(r))).toBe(false);
    }
  });
});

describe('batch A: the words, in both word sets', () => {
  const names = { 'neighborhood-glasses': 'job.name.neighborhood.glasses', 'neighborhood-gate': 'job.name.neighborhood.gate', 'park-feathers': 'job.name.park.feathers', 'park-butterfly': 'job.name.park.butterfly' };
  it('each premise and finish exists, fits in 90 characters, reads the same in either set, and has no banned word; each job has a name', () => {
    for (const r of NEW) {
      for (const which of ['premise', 'finish']) {
        expect(LINES[r[which]], `${r.id} ${which}`).toBeTypeOf('string');
        const line = jobText(r, which);
        expect(line.length, `${r.id} ${which}`).toBeLessThanOrEqual(90);
        expect(line).toBe(phrase(r[which]));
        withOffWords(() => { expect(jobText(r, which)).toBe(LINES[r[which]]); expect(bannedIn(jobText(r, which)), `${r.id} ${which}`).toBeNull(); });
      }
      expect(LINES[names[r.id]], r.id).toBeTypeOf('string');
      expect(phrase(names[r.id])).toBe(LINES[names[r.id]]);
      withOffWords(() => { expect(phrase(names[r.id])).toBe(LINES[names[r.id]]); expect(bannedIn(phrase(names[r.id]))).toBeNull(); });
      expect(JOB_SET.find((x) => x.id === r.id).nameKey).toBe(names[r.id]);
    }
    expect(jobText(GLASSES, 'premise')).toMatch(/glasses/);
    expect(jobText(GATE, 'premise')).toMatch(/flap/);
    expect(jobText(FEATHERS, 'premise')).toMatch(/feathers/);
    expect(jobText(BUTTERFLY, 'premise')).toMatch(/butterfly/);
  });
});

describe('batch A: every point is on open ground the cat reaches from the spawn', () => {
  it('the Neighbourhood jobs: each where, retry, item, the actors and the dog are reachable on foot (a perch where the step is high)', () => {
    for (const r of [GLASSES, GATE]) {
      for (const [i, s] of r.steps.entries()) {
        if (s.where.y === undefined) expect(hoodNear(s.where, 1.0), `${r.id} step ${i} where`).toBe(true);
        if (s.retry) expect(hoodNear(s.retry, 0.4), `${r.id} step ${i} retry`).toBe(true);
        if (s.itemAt) expect(hoodNear(s.itemAt, 0.4), `${r.id} step ${i} itemAt`).toBe(true);
      }
    }
    for (const [n, p] of Object.entries({ grandpa: ND.GRANDPA, glasses: ND.GLASSES_AT, dog: ND.DOG_AT, sneakStart: ND.SNEAK_START, fenceTop: ND.FENCE_TOP, feet: ND.GRANDPA_FEET, boy: ND.BOY, key: ND.KEY_AT, inside: ND.INSIDE, hand: ND.BOY_HAND })) expect(hoodNear(p, 0.4), n).toBe(true);
  });
  it('the Park jobs: each where, retry, item, feather, the girl, the woman, every butterfly point and the woman\'s way are reachable on foot', () => {
    for (const r of [FEATHERS, BUTTERFLY]) {
      for (const [i, s] of r.steps.entries()) {
        if (s.where.y === undefined) expect(parkNear(s.where, 1.0), `${r.id} step ${i} where`).toBe(true);
        if (s.retry) expect(parkNear(s.retry, 0.4), `${r.id} step ${i} retry`).toBe(true);
        if (s.itemAt) expect(parkNear(s.itemAt, 0.4), `${r.id} step ${i} itemAt`).toBe(true);
      }
    }
    for (const [n, p] of PD.FEATHERS.entries()) expect(parkNear(p, 0.4), `feather ${n}`).toBe(true);
    for (const [n, p] of Object.entries({ girl: PD.GIRL, rimRetry: PD.RIM_RETRY, girlFeet: PD.GIRL_FEET, woman: PD.WOMAN, hat: PD.HAT_AT, benchWoman: PD.BENCH_WOMAN })) expect(parkNear(p, 0.4), n).toBe(true);
    for (const [n, p] of PD.BUTTERFLY_PATH.entries()) expect(parkNear(p, 0.6), `butterfly path ${n}`).toBe(true);
    for (const [n, p] of PD.WOMAN_VIA.entries()) expect(parkNear(p, 0.6), `woman via ${n}`).toBe(true);
  });
  it('the numbers are the worlds\' own: the yard, its kennel, the fence top, the flap, the fountain rim, the park\'s gravel walks', () => {
    const yard = propsFor('neighborhood').dogYard;
    expect(yard).toMatchObject({ x: ND.YARD.x, z: ND.YARD.z, r: ND.YARD.r });
    same(yard.kennel, ND.YARD.kennel);
    expect(hood.perches.some((p) => Math.hypot(p.x - ND.FENCE_TOP.x, p.z - ND.FENCE_TOP.z) < 0.05 && p.y === ND.FENCE_TOP.y && !p.requires), 'the west fence top is an ungated perch').toBe(true);
    const flap = propsFor('neighborhood').flaps.find((f) => f.id === 'neighborhood-flap-1');
    same(flap, ND.FLAP);
    expect(park.perches.some((p) => p.x === PD.RIM.x && p.z === PD.RIM.z && p.y === PD.RIM.y && !p.requires)).toBe(true);
    // the dog's home is where yarddog.js lies him: 1 m from the kennel toward the middle of the lawn
    expect(Math.hypot(ND.DOG_AT.x - ND.YARD.kennel.x, ND.DOG_AT.z - ND.YARD.kennel.z)).toBeCloseTo(1, 6);
    // the butterfly's first and last points are the premise's bench and meadow; the park's walks pass within 1.5 m of every other point (gravel)
    expect(Math.hypot(PD.BUTTERFLY_START.x - -4, PD.BUTTERFLY_START.z - 14)).toBeLessThan(3);
    expect(Math.hypot(PD.BUTTERFLY_END.x - 12, PD.BUTTERFLY_END.z - -30)).toBeLessThan(3);
    for (const p of PD.BUTTERFLY_PATH) {
      let best = Infinity;
      for (const [x1, z1, x2, z2] of parkWorld.PARK_PATHS) {
        const dx = x2 - x1, dz = z2 - z1, k = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.z - z1) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(p.x - (x1 + k * dx), p.z - (z1 + k * dz)));
      }
      expect(best, JSON.stringify(p)).toBeLessThan(1.6);
    }
  });
  it('the flap is the way in: the gate\'s end posts block the line, the opening does not, and the key lies beyond it', () => {
    const flap = propsFor('neighborhood').flaps.find((f) => f.id === 'neighborhood-flap-1');
    const cols = frameColliders(flap);
    const blocked = (x, z) => cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS);
    expect(blocked(ND.FLAP.x, ND.FLAP.z), 'the opening is clear').toBe(false);
    expect(blocked(ND.FLAP.x, ND.FLAP.z + 1.4) || blocked(ND.FLAP.x, ND.FLAP.z - 1.4), 'the wings stand either side').toBe(true);
    for (let k = 0; k <= 20; k++) { const x = ND.LISTEN_GATE.x + ((ND.INSIDE.x - ND.LISTEN_GATE.x) * k) / 20; expect(blocked(x, ND.FLAP.z), `x ${x.toFixed(1)}`).toBe(false); expect(hoodWalkable(x, ND.FLAP.z), `walkable at x ${x.toFixed(1)}`).toBe(true); }
    for (const c of hood.colliders) expect(Math.hypot(ND.KEY_AT.x - c.x, ND.KEY_AT.z - c.z), 'the key is not inside a house').toBeGreaterThan(c.r + CAT_RADIUS);
    expect(Math.hypot(ND.KEY_AT.x - ND.FLAP.x, ND.KEY_AT.z - ND.FLAP.z)).toBeLessThan(3); // in view of the flap
  });
  it('the climbs are real: the fence top and the fountain rim are one hop from the ground on the baseline climb', () => {
    const budget = climbBudget({});
    const hop = (area, flood, p, near) => {
      const perch = area.perches.find((q) => !q.requires && Math.hypot(q.x - p.x, q.z - p.z) < 0.05 && q.y === p.y);
      expect(perch, 'the perch').toBeTruthy();
      let found = false;
      for (let a = 0; a < 16 && !found; a++) for (const d of [0.8, 1.2, 1.6]) {
        const g = { x: perch.x + Math.cos((a / 16) * Math.PI * 2) * d, z: perch.z + Math.sin((a / 16) * Math.PI * 2) * d };
        if (flood.reaches(g.x, g.z) && canReach(perch, g, 0, budget)) found = true;
      }
      expect(found, 'a ground spot within 1.6 m reaches it in one hop').toBe(true);
      expect(near).toBeTruthy();
    };
    hop(hood, hoodFlood, ND.FENCE_TOP, hoodNear(ND.FENCE_RETRY));
    hop(park, parkFlood, PD.RIM, parkNear(PD.RIM_RETRY));
  });
});

describe('batch A: the yard dog\'s watch is a fair sneak', () => {
  const sneak = GLASSES.steps[1], w = sneak.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25;
  const x0 = 17, x1 = 27, z0 = -29, z1 = -16;
  const nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL;
  const idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = hoodWalkable(px(i), pz(j)) ? 1 : 0;
  const mk = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });
  function route(seed, start) {
    const wt = mk(seed);
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((ND.SNEAK_START.x - x0) / CELL), Math.round((ND.SNEAK_START.z - z0) / CELL))] = 1;
    for (let step = 0; step < 400; step++) {
      wt.tick(DT);
      const next = new Uint8Array(nx * nz);
      let any = false;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (!front[idx(i, j)]) continue;
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz || !open[idx(a, b)] || next[idx(a, b)]) continue;
          if (wt.visible({ x: px(a), z: pz(b), high: false, stalking: true })) continue;
          next[idx(a, b)] = 1; any = true;
          if (Math.hypot(px(a) - sneak.where.x, pz(b) - sneak.where.z) <= sneak.where.r) return true;
        }
      }
      if (!any) return false;
      front = next;
    }
    return false;
  }
  it('from the retry spot there is a stalking route to the glasses that is never in his cone, whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the glasses, stalking, is seen in some phase; walking, in most', () => {
    for (const stalking of [true, false]) {
      let seen = 0, phases = 0;
      for (let start = 0; start < 14; start += 0.5) {
        const wt = mk(1);
        for (let t = 0; t < start; t += DT) wt.tick(DT);
        const from = ND.SNEAK_START, to = sneak.where, len = Math.hypot(to.x - from.x, to.z - from.z);
        let spotted = false;
        for (let d = 0; d < len && !spotted; d += stalking ? SPEED : SPEED * 2.6) {
          wt.tick(DT);
          spotted = wt.sees({ x: from.x + ((to.x - from.x) * d) / len, z: from.z + ((to.z - from.z) * d) / len, high: false, stalking });
        }
        phases++;
        if (spotted) seen++;
      }
      if (stalking) expect(seen).toBeGreaterThan(0); else expect(seen, 'walking in the open is seen').toBeGreaterThan(phases * 0.4);
    }
  });
  it('the retry spot is out of his reach, the rhythm is slow and readable (holds of 3 to 5 s, two looks: awake, down the lawn, and asleep, toward Grandpa), and the watcher is the cast\'s dog', () => {
    expect(Math.hypot(sneak.retry.x - w.at.x, sneak.retry.z - w.at.z)).toBeGreaterThan(w.depth);
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(2);
    expect(w.actor).toMatchObject({ type: 'hood-ward', of: 'dog' });
    same(w.at, ND.DOG_AT);
    expect(w.yaws[0]).toBeCloseTo(Math.atan2(sneak.retry.x - w.at.x, sneak.retry.z - w.at.z), 6);
    expect(Math.abs(Math.atan2(Math.sin(w.yaws[1] - w.yaws[0]), Math.cos(w.yaws[1] - w.yaws[0])))).toBeCloseTo(Math.PI / 2, 5);
    // the way from Grandpa's pavement round the fence to the retry spot stays out of his reach (so a cat walking to the start is never in his cone)
    const path = [ND.LISTEN_GLASSES, { x: 15.5, z: -19 }, ND.SNEAK_START];
    for (let i = 1; i < path.length; i++) for (let k = 0; k <= 20; k++) {
      const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 20, z = path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 20;
      expect(Math.hypot(x - w.at.x, z - w.at.z), `leg ${i} at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(w.depth - 0.3);
    }
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

// A started job in a rig. For the glasses job the walk's own yard dog is made and handed in as session.dog (walk.js does: the job drives it).
function rig(recipe, extra = {}) {
  let dog = null, realUpdate = null;
  const area = recipe.place === 'neighborhood' ? hood : park;
  const r = makeRig((c) => {
    if (recipe === GLASSES) {
      dog = createYardDog(new THREE.Scene(), ND.YARD, { reducedMotion: !!extra.reducedMotion, isWalkable: (x, z) => isWalkableAt(hood, x, z), ground: null, canChase: () => true, fearless: false, onBark() { r.barks++; }, onChase() { r.chases++; }, onSettled() {} });
      c.session.dog = dog;
      realUpdate = dog.update;
    }
    c.session.areaData = { colliders: area.colliders };
    return startJob(c);
  }, { dom, recipe, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.barks = 0; r.chases = 0; r.dog = dog; r.realUpdate = realUpdate;
  r.finish = () => { r.job.dispose(); dog?.dispose(); };
  return r;
}
const notes = (r) => r.note.mock.calls.map((c) => c[1]?.message ?? c[1]);
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const census = (root) => {
  const c = { cats: 0, critters: 0, people: 0 };
  for (const o of root.children) {
    if (o.userData?.breed) c.cats++;
    else if (o.name?.startsWith('critter-')) c.critters++;
    else if (o.name === 'person-actor') c.people++;
  }
  return c;
};

// The bot: a cat the test moves by hand, a tenth of a second a frame, at a speed in m/s, the way the walk would (stalking, still, running).
function bot(r) {
  const cat = r.session.cat.position;
  const b = {
    index: () => r.job.run.index,
    put(x, z, y = 0) { r.at(x, y, z); },
    frames(n) { r.frames(n); },
    walk(to, { speed = 1.4, stalking = false, y = 0, stop = () => false, freeze = () => false, max = 4000 } = {}) {
      r.player.stalking = stalking; r.player.inputActive = true;
      for (let g = 0; g < max; g++) {
        if (stop()) break;
        const d = Math.hypot(to.x - cat.x, to.z - cat.z);
        if (d <= 0.06) break;
        if (freeze()) { r.player.speed = 0; r.frame(0.1); continue; }
        const k = Math.min(1, (speed * 0.1) / d);
        r.at(cat.x + (to.x - cat.x) * k, y, cat.z + (to.z - cat.z) * k);
        r.player.speed = speed;
        r.frame(0.1);
      }
      r.player.speed = 0; r.player.inputActive = false; r.player.stalking = false;
    },
    still(seconds) { r.player.speed = 0; r.player.inputActive = false; r.frames(Math.ceil(seconds / 0.1)); },
    grab(id) { r.session.carry.mouth.held = { id, job: true }; r.frame(0.1); }, // (the walk's E key: the item is in her mouth)
  };
  return b;
}
// What a finished job leaves: the finish line shown once, the job counted and the place's last, no words on the HUD, no error, and the pay is the standard job pay.
function expectPaid(r, recipe) {
  expect(r.job.done, 'the job is done').toBe(true);
  expect(r.hud.toast).toHaveBeenCalledWith(jobText(recipe, 'finish'));
  expect(r.progression.state.jobs.done[recipe.id], 'recordJobDone counted it').toBe(1);
  expect(r.progression.state.jobs.last[recipe.place], 'it is the place\'s last (recordFinish\'s S1 rule)').toBe(recipe.id);
  expect(r.hud.setHint).not.toHaveBeenCalled();
  expect(r.hud.setObjective).not.toHaveBeenCalled();
  expect(r.hud.guide).not.toHaveBeenCalled();
  expect(notes(r)).toEqual([]);
}
const headUp = (dog) => dog.group.userData.parts.head.position.y;

describe('neighborhood-glasses: a bot walks it from the trouble to the finish', () => {
  it('Grandpa and the glasses are the cue (an actor, a glint, a snore); she creeps in while the dog is down, takes the glasses, goes out over the fence top and puts them at Grandpa\'s feet', async () => {
    const r = rig(GLASSES);
    const b = bot(r);
    r.items.list = [];
    r.frames(3);
    // the cue: Grandpa stands where the data says, the dog lies by his kennel with his Zs, the glasses glint; the world's chase is out
    const grandpa = scene.children.find((o) => o.name === 'person-actor');
    expect(grandpa, 'Grandpa').toBeTruthy();
    same(grandpa.position, ND.GRANDPA);
    expect(scene.getObjectByName('hood-dog'), 'the dog\'s Zs').toBeTruthy();
    expect(scene.getObjectByName('hood-dog').children.filter((z) => z.visible)).toHaveLength(3);
    expect(r.session.notice?.at ?? null).not.toBeUndefined();
    b.put(ND.GRANDPA.x - 5.6, ND.GRANDPA.z);
    expect(b.index()).toBe(0);
    b.walk({ x: ND.LISTEN_GLASSES.x, z: ND.LISTEN_GLASSES.z });
    expect(b.index(), 'step 1 done: she stands by Grandpa').toBe(1);
    // step 2: round the fence's south end to the retry spot, then in, freezing whenever his chin lifts or his head is up
    b.walk({ x: 15.5, z: -19 }, { speed: 1.4 });
    b.walk(ND.SNEAK_START, { speed: 1.4 });
    expect(b.index(), 'she was not seen on the way round').toBe(1);
    const hold = () => headUp(r.dog) > 0.14;
    b.walk({ x: ND.GLASSES_AT.x, z: ND.GLASSES_AT.z }, { speed: 1.0, stalking: true, freeze: hold, stop: () => b.index() === 2 });
    expect(b.index(), 'step 2 done: she reached the glasses unseen').toBe(2);
    expect(r.chases, 'the dog never chased').toBe(0);
    expect(r.barks).toBe(0);
    // step 3: the item is set up like a carry's; she takes it, hops to the fence top
    r.frames(2);
    expect(r.items.added.some((i) => i.id === 'hood-glasses' && i.kind === 'glasses'), 'the glasses are an item she can pick up').toBe(true);
    b.grab('hood-glasses');
    b.walk({ x: ND.FENCE_TOP.x + 1.1, z: ND.FENCE_TOP.z }, { speed: 1.2 });
    expect(b.index(), 'the fence top is not reached by walking the ground').toBe(2);
    b.put(ND.FENCE_TOP.x, ND.FENCE_TOP.z, ND.FENCE_TOP.y);
    r.frames(2);
    expect(b.index(), 'step 3 done: on the fence top with the glasses').toBe(3);
    // step 4: down to the pavement and to Grandpa's feet
    b.walk({ x: ND.GRANDPA_FEET.x, z: ND.GRANDPA_FEET.z }, { speed: 1.3, y: 0 });
    r.frames(3);
    expectPaid(r, GLASSES);
    r.frames(60);
    expectPaid(r, GLASSES);
    r.finish();
    expect(scene.children.length, 'nothing left behind').toBe(0);
  });
  it('a rush at the glasses is seen and she is put back at the retry spot with nothing lost: the step is the same, the glasses stay where they lay, the dog never chases', () => {
    const r = rig(GLASSES);
    const b = bot(r);
    r.frames(3);
    b.put(ND.LISTEN_GLASSES.x, ND.LISTEN_GLASSES.z);
    r.frames(2);
    expect(b.index()).toBe(1);
    b.put(ND.SNEAK_START.x, ND.SNEAK_START.z);
    // walk straight at him, fast, until the job puts her back (a failed sneak hops her to the retry spot): at most a minute of rushing
    let hopped = false;
    for (let attempt = 0; attempt < 20 && !hopped; attempt++) {
      b.walk({ x: ND.GLASSES_AT.x, z: ND.GLASSES_AT.z }, { speed: 3, stalking: false, stop: () => Math.hypot(r.session.cat.position.x - ND.SNEAK_START.x, r.session.cat.position.z - ND.SNEAK_START.z) < 0.01 && attempt > 0 });
      r.frames(8);
      const c = r.session.cat.position;
      hopped = Math.hypot(c.x - ND.SNEAK_START.x, c.z - ND.SNEAK_START.z) < 0.05;
      if (!hopped) b.put(ND.SNEAK_START.x, ND.SNEAK_START.z);
      r.player.speed = 0;
      r.frames(Math.floor(((attempt * 7) % 5) + 1) * 10); // (let him turn to a different look each time)
    }
    expect(hopped, 'being seen puts her back at the retry spot').toBe(true);
    expect(b.index(), 'the same step: nothing was lost').toBe(1);
    expect(r.session.carry.mouth.held).toBeNull();
    expect(r.chases).toBe(0);
    expect(r.barks).toBe(0);
    expect(notes(r)).toEqual([]);
    r.finish();
  });
  it('the lawn return is safe: with the glasses in her mouth she may walk or run back across the lawn, and he sleeps on (no look, no chase, no bark)', () => {
    const r = rig(GLASSES);
    const b = bot(r);
    r.items.list = [];
    r.frames(3);
    r.credit?.();
    r.job.credit({ job: GLASSES.id, step: 0 });
    r.job.credit({ job: GLASSES.id, step: 1 });
    r.frames(3);
    expect(b.index()).toBe(2);
    b.put(ND.GLASSES_AT.x, ND.GLASSES_AT.z);
    b.grab('hood-glasses');
    let up = 0;
    for (const [to, speed] of [[ND.SNEAK_START, 3], [{ x: ND.GLASSES_AT.x, z: ND.GLASSES_AT.z }, 3], [ND.FENCE_RETRY, 2.5], [{ x: 19.5, z: -26 }, 3]]) {
      b.walk(to, { speed, stop: () => { up = Math.max(up, headUp(r.dog)); return false; } });
    }
    r.frames(80);
    expect(up, 'the head stays down: nothing wakes him (he is only awake in the sneak step)').toBeLessThan(0.14);
    expect(r.chases).toBe(0);
    expect(r.barks).toBe(0);
    expect(r.session.carry.mouth.held?.id).toBe('hood-glasses');
    expect(b.index()).toBe(2);
    r.finish();
  });
  it('he is the world\'s own dog: driven while the job runs (his chase is out), and put back as he was when it ends or is left', () => {
    const r = rig(GLASSES);
    r.frames(3);
    const real = r.realUpdate;
    expect(r.session.dog.update, 'his update is swapped for nothing while the job holds him').not.toBe(real);
    const home = { yaw: r.dog.group.rotation.y, head: r.dog.group.userData.parts.head.position.y };
    r.job.credit({ job: GLASSES.id, step: 0 }); r.frames(40);
    r.job.dispose();
    expect(r.session.dog.update, 'the walk\'s own update is back').toBe(real);
    expect(r.dog.group.userData.parts.head.position.y).toBeCloseTo(0.22, 6);
    expect(r.dog.group.userData.parts.head.rotation.x).toBeCloseTo(0, 6);
    expect(Number.isFinite(home.yaw)).toBe(true);
    r.dog.dispose();
    expect(scene.children.length).toBe(0);
  });
});

describe('neighborhood-gate: a bot walks it from the trouble to the finish', () => {
  it('the boy at the gate is the cue; she squeezes through the flap, takes the key, and carries it back out', () => {
    const r = rig(GATE);
    const b = bot(r);
    r.items.list = [];
    r.frames(3);
    const boy = scene.children.find((o) => o.name === 'person-actor');
    expect(boy, 'the boy').toBeTruthy();
    same(boy.position, ND.BOY);
    b.put(ND.BOY.x + 5.5, ND.BOY.z + 1.5);
    expect(b.index()).toBe(0);
    b.walk({ x: ND.LISTEN_GATE.x, z: ND.LISTEN_GATE.z });
    expect(b.index(), 'step 1 done: she is at the gate').toBe(1);
    r.frames(2);
    expect(scene.children.some((o) => o.name === 'glowMesh' || (o.isMesh && o.material?.transparent)), 'the flap glows').toBe(true);
    b.walk({ x: ND.FLAP.x - 0.6, z: ND.FLAP.z }, { speed: 1.0 }); // up to the flap, then through it along the way the gate runs (x), centred on the opening
    b.walk({ x: ND.INSIDE.x, z: ND.INSIDE.z }, { speed: 1.0 });
    expect(b.index(), 'step 2 done: she is through the flap').toBe(2);
    r.frames(2);
    expect(r.items.added.some((i) => i.id === 'hood-key' && i.kind === 'key')).toBe(true);
    b.walk({ x: ND.KEY_AT.x, z: ND.KEY_AT.z }, { speed: 1.0 });
    b.grab('hood-key');
    r.frames(2);
    expect(b.index(), 'step 3 done: the key is in her mouth').toBe(3);
    b.walk({ x: ND.FLAP.x + 0.4, z: ND.FLAP.z }, { speed: 1.0 });
    b.walk({ x: ND.BOY_HAND.x, z: ND.BOY_HAND.z }, { speed: 1.2 });
    r.frames(3);
    expectPaid(r, GATE);
    r.frames(60);
    expectPaid(r, GATE);
    r.finish();
    expect(scene.children.length, 'nothing left behind').toBe(0);
  });
});

describe('neighborhood-gate: the key shows and the gate swings open (clarity)', () => {
  const leafOf = () => scene.children.find((o) => o.name === 'hood-gate-leaf');
  const swing = (g) => g.children.find((c) => c.isGroup).rotation.y;
  it('from the flap side the key lies bigger in the grass under a column; a column rides on her while she carries it', () => {
    const r = rig(GATE);
    r.items.list = [];
    r.frames(3);
    r.job.credit({ job: GATE.id, step: 0 }); r.frames(3);
    expect(GATE.steps[1].beacon.spot, 'a column over the key in step 2').toHaveLength(1);
    const lying = scene.children.filter((o) => o.isGroup && Math.hypot(o.position.x - ND.KEY_AT.x, o.position.z - ND.KEY_AT.z) < 0.05);
    expect(lying.length, 'the key lies in the grass in step 2').toBeGreaterThan(0);
    r.job.credit({ job: GATE.id, step: 1 }); r.frames(3);
    r.job.credit({ job: GATE.id, step: 2 }); r.frames(3);
    expect(GATE.steps[3].fx).toContain('hood-hand');
    expect(notes(r)).toEqual([]);
    r.finish();
    expect(scene.children.length, 'nothing left behind').toBe(0);
  });
  it('at the hand-over the leaf starts shut and ends open; under reduced motion it stands open from the start', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig(GATE, { reducedMotion });
      r.items.list = [];
      r.frames(3);
      for (let i = 0; i < GATE.steps.length; i++) { r.job.credit({ job: GATE.id, step: i }); r.frames(2); }
      const g = leafOf();
      expect(g, 'the gate leaf is in the scene during the ending').toBeTruthy();
      if (reducedMotion) expect(swing(g), 'open as a still').toBeGreaterThan(1);
      else { expect(swing(g)).toBeLessThan(0.2); r.frames(21, 0.1); expect(swing(g), 'swung open').toBeGreaterThan(1); }
      r.frames(40, 0.1);
      expect(notes(r)).toEqual([]);
      r.finish();
      expect(scene.children.length, 'nothing left behind').toBe(0);
    }
  });
});

describe('park-feathers: a bot walks it from the trouble to the finish', () => {
  it('the girl with her crown is the cue; two feathers are found by standing by them, the third is on the fountain rim, and the girl has them all', () => {
    const r = rig(FEATHERS);
    const b = bot(r);
    r.frames(3);
    const girl = scene.children.find((o) => o.name === 'person-actor');
    expect(girl, 'the girl').toBeTruthy();
    expect(girl.children.some((c) => c.name === 'park-crown'), 'she holds up her crown').toBe(true);
    b.put(PD.GIRL.x, PD.GIRL.z + 6);
    b.walk({ x: PD.LISTEN_GIRL.x, z: PD.LISTEN_GIRL.z });
    expect(b.index(), 'step 1 done').toBe(1);
    r.frames(3);
    const feathers = () => scene.children.filter((o) => o.name === 'park-feather' && o.visible);
    expect(feathers()).toHaveLength(2);
    b.walk({ x: PD.FEATHER_A.x + 0.6, z: PD.FEATHER_A.z }, { speed: 1.4 });
    expect(b.index(), 'a feather is found by standing by it, not by walking past').toBe(1);
    b.still(1);
    expect(feathers(), 'the first is gone').toHaveLength(1);
    b.walk({ x: PD.FEATHER_B.x, z: PD.FEATHER_B.z + 0.6 }, { speed: 1.4 });
    b.still(1);
    expect(b.index(), 'step 2 done: both found').toBe(2);
    r.frames(3);
    expect(scene.children.some((o) => o.name === 'park-feather' && o.visible), 'the third feather flutters on the rim').toBe(true);
    b.walk({ x: -3, z: 24 }, { speed: 1.6 });
    b.walk({ x: PD.RIM.x + 1.2, z: PD.RIM.z + 1.1 }, { speed: 1.4 });
    expect(b.index(), 'the rim is not reached from the ground').toBe(2);
    b.put(PD.RIM.x, PD.RIM.z, PD.RIM.y);
    r.frames(2);
    expect(b.index(), 'step 3 done: on the rim').toBe(3);
    b.walk({ x: PD.RIM_RETRY.x, z: PD.RIM_RETRY.z }, { speed: 1.4 });
    b.walk({ x: PD.GIRL_FEET.x, z: PD.GIRL_FEET.z }, { speed: 1.4 });
    r.frames(3);
    expectPaid(r, FEATHERS);
    r.frames(60);
    expectPaid(r, FEATHERS);
    r.finish();
    expect(scene.children.length, 'nothing left behind').toBe(0);
  });
  it('the crown has two feathers in it and three bare gaps, and is whole at the finish', () => {
    const r = rig(FEATHERS);
    r.frames(3);
    const crowns = () => scene.getObjectByName('park-crown');
    const slots = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh) n = o.geometry.attributes.position.count / 3; }); return n; };
    const before = slots(crowns());
    for (const s of [0, 1, 2, 3]) { r.job.credit({ job: FEATHERS.id, step: s }); r.frames(2); }
    r.frames(3);
    expect(slots(crowns()), 'the crown now has its three feathers').toBeGreaterThan(before);
    r.finish();
    expect(scene.children.length).toBe(0);
  });
  it('the three spots are within 15 m of one another (a gentle gathering), and the search is shown by a puff of down, never a wide empty lawn', () => {
    const spots = [...PD.FEATHERS, PD.RIM];
    for (const a of spots) for (const b of spots) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThanOrEqual(15);
    expect(FEATHERS.steps[1].fx).toContain('park-feathers');
    expect(FEATHERS.steps[1].handoff.sight).toMatch(/puff of down/);
    for (const p of PD.FEATHERS) expect(Math.hypot(p.x - PD.SEARCH_WHERE.x, p.z - PD.SEARCH_WHERE.z)).toBeLessThan(PD.SEARCH_WHERE.r);
  });
});

describe('park-butterfly: a bot walks it from the trouble to the finish', () => {
  const flyer = () => scene.children.find((o) => o.name === 'critter-butterfly');
  it('the old woman and the blue butterfly are the cue; she follows it slowly down the path, takes the hat from the grass and carries it to the woman at the meadow bench', () => {
    const r = rig(BUTTERFLY);
    const b = bot(r);
    r.items.list = [];
    r.frames(3);
    const woman = scene.children.find((o) => o.name === 'person-actor');
    expect(woman, 'the old woman').toBeTruthy();
    same(woman.position, PD.WOMAN);
    expect(flyer(), 'the butterfly').toBeTruthy();
    expect(flyer().scale.x).toBeGreaterThanOrEqual(3);
    b.put(PD.WOMAN.x + 2, PD.WOMAN.z + 6);
    b.walk({ x: PD.LISTEN_WOMAN.x, z: PD.LISTEN_WOMAN.z });
    expect(b.index(), 'step 1 done').toBe(1);
    // follow: stay behind it, never closer than 2.5 m, at a walk (a pace it can lead)
    let last = Infinity;
    for (let g = 0; g < 3000 && b.index() === 1; g++) {
      const f = flyer().position, c = r.session.cat.position, d = Math.hypot(f.x - c.x, f.z - c.z);
      if (d > 2.5) b.walk({ x: f.x, z: f.z }, { speed: 1.4, max: 1, stop: () => b.index() !== 1 }); else b.still(0.1);
      last = d;
    }
    expect(b.index(), 'step 2 done: the butterfly led her to the meadow').toBe(2);
    expect(last).toBeLessThan(9);
    r.frames(5);
    expect(Math.hypot(flyer().position.x - PD.HAT_AT.x, flyer().position.z - PD.HAT_AT.z), 'it circles the hat').toBeLessThan(2.2);
    b.walk({ x: PD.HAT_AT.x, z: PD.HAT_AT.z }, { speed: 1.2 });
    r.frames(2);
    expect(r.items.added.some((i) => i.id === 'park-hat' && i.kind === 'hat')).toBe(true);
    b.grab('park-hat');
    r.frames(2);
    expect(b.index(), 'step 3 done: the hat is in her mouth').toBe(3);
    const w = scene.children.find((o) => o.name === 'person-actor').position;
    expect(Math.hypot(w.x - PD.BENCH_WOMAN.x, w.z - PD.BENCH_WOMAN.z), 'the old woman has walked down to the meadow bench').toBeLessThan(1.6);
    b.walk({ x: PD.BENCH_WOMAN.x, z: PD.BENCH_WOMAN.z }, { speed: 1.4 });
    r.frames(3);
    expectPaid(r, BUTTERFLY);
    r.frames(60);
    expectPaid(r, BUTTERFLY);
    r.finish();
    expect(scene.children.length, 'nothing left behind').toBe(0);
  });
  it('a rush makes it hover where it is: it never flees, and it never goes on without her', () => {
    const r = rig(BUTTERFLY);
    const b = bot(r);
    r.frames(3);
    r.job.credit({ job: BUTTERFLY.id, step: 0 });
    r.frames(3);
    b.put(PD.BUTTERFLY_START.x + 2, PD.BUTTERFLY_START.z + 2);
    r.player.zooming = true; // the walk's own "running"
    r.player.inputActive = true;
    r.player.speed = 6;
    const before = { x: flyer().position.x, z: flyer().position.z };
    r.frames(40);
    const after = flyer().position;
    expect(Math.hypot(after.x - before.x, after.z - before.z), 'it hangs in the air while she rushes').toBeLessThan(1.0);
    expect(b.index()).toBe(1);
    r.finish();
  });
  it('the old woman\'s walk keeps to the gravel and is slow enough that she is at the bench when the cat brings the hat', () => {
    const via = PD.WOMAN_VIA;
    let len = Math.hypot(via[0].x - PD.WOMAN.x, via[0].z - PD.WOMAN.z);
    for (let i = 1; i < via.length; i++) len += Math.hypot(via[i].x - via[i - 1].x, via[i].z - via[i - 1].z);
    expect(len / 1.5, 'seconds for her to walk it').toBeLessThan(80);
    for (const c of park.colliders) for (let i = 1; i < via.length; i++) for (let k = 0; k <= 20; k++) {
      const x = via[i - 1].x + ((via[i].x - via[i - 1].x) * k) / 20, z = via[i - 1].z + ((via[i].z - via[i - 1].z) * k) / 20;
      expect(Math.hypot(x - c.x, z - c.z), `leg ${i} at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(c.r);
    }
    expect(BUTTERFLY.steps[1].mover.hides, 'a rush never sends it to a hide').toEqual([]);
    expect(BUTTERFLY.steps[1].mover.path.filter((p) => p.stop).length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < BUTTERFLY.steps[1].mover.path.length; i++) {
      const a = BUTTERFLY.steps[1].mover.path[i - 1], p = BUTTERFLY.steps[1].mover.path[i];
      expect(Math.hypot(p.x - a.x, p.z - a.z), `leg ${i}`).toBeLessThan(14);
    }
  });
});

describe('batch A: budgets, reduced motion and tidy endings, for all four', () => {
  for (const recipe of NEW) {
    it(`${recipe.id}: in every step at most 2 cats, 3 critters, 1 person, 80 draws, 15,000 triangles, no shadow caster, no error; nothing is left behind`, () => {
      const r = rig(recipe);
      r.items.list = [];
      r.frames(3);
      for (let i = 0; i < recipe.steps.length; i++) {
        r.frames(6);
        const c = census(scene);
        expect(c.cats, `step ${i}`).toBeLessThanOrEqual(2);
        expect(c.critters, `step ${i}`).toBeLessThanOrEqual(3);
        expect(c.people, `step ${i}`).toBeLessThanOrEqual(1);
        expect(draws(scene), `step ${i} draws`).toBeLessThanOrEqual(80);
        expect(tris(scene), `step ${i} triangles`).toBeLessThanOrEqual(15000);
        expect(casters(scene), `step ${i} shadow casters`).toBe(0);
        r.job.credit({ job: recipe.id, step: i });
        r.frames(2);
      }
      r.frames(10);
      expect(notes(r)).toEqual([]);
      r.finish();
      expect(scene.children.length, 'left things in the scene').toBe(0);
    });
    it(`${recipe.id}: under reduced motion it runs to its end and leaves nothing; left half-way it frees everything`, () => {
      const r = rig(recipe, { reducedMotion: true });
      r.items.list = [];
      r.frames(3);
      for (let i = 0; i < recipe.steps.length; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
      r.frames(40, 0.1);
      expect(notes(r)).toEqual([]);
      r.finish();
      expect(scene.children.length).toBe(0);
      const q = rig(recipe);
      q.items.list = [];
      q.frames(3);
      q.job.credit({ job: recipe.id, step: 0 }); q.frames(5);
      q.job.credit({ job: recipe.id, step: 1 }); q.frames(5);
      q.finish();
      expect(scene.children.length, 'left half-way').toBe(0);
      expect(notes(q)).toEqual([]);
    });
  }
});
