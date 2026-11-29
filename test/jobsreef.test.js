import './helpers/jobtools.js';
// Place jobs, the Reef (task 21): R1 Sela's lost hatchling, R2 The divers' camera, R3 The dark lanterns.
// Every recipe is good; every point is reachable on foot from the spawn (the float only for R2's divers); the octopus sneak has a fair route; the words, the endings and the budgets
// hold; the Reef's own code honours the job (no errand on a job walk, adopted Sela, the hooks); and with ?jobs=0 / no job the Reef is exactly today's.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { floodFrom } from './helpers/flood.js';
import { withOffWords } from './helpers/offwords.js';
import { memoryStorage } from './helpers/storage.js';
import { fakePage } from './helpers/moonpage.js';
import * as P from '../src/world/reefplan.js';
import * as S from '../src/world/reefstory.js';
import * as SE from '../src/world/reefseals.js';
import * as DV from '../src/world/reefdivers.js';
import * as DP from '../src/world/reefdeep.js';
import * as W from '../src/world/reefwing.js';
import * as G from '../src/world/reefguide.js';
import { REEF_COLLECTIBLES } from '../src/world/reeffindsplan.js';
import { build } from '../src/world/reef.js';
import { createProgression } from '../src/progression.js';
import { placeFloat } from '../src/placephysics.js';
import { jobsApply, setJobsForced } from '../src/jobs/jobflag.js';

const { RECIPES } = await import('../src/jobs/places/reef.js');
const R = await import('../src/jobs/places/reefdata.js');
const A = await import('../src/jobs/places/reefacts.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS, jobSeed } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { recordJobDone } = await import('../src/jobs/jobsave.js');

const byId = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
const SEEDS = [1, 2, 3, 4, 5, 6];
const resolved = (r, seed) => (typeof r.resolve === 'function' ? r.resolve(seed) : r);

// ---- the plan of the Reef the jobs stand on ---------------------------------------------------------------------------
const B = P.REEF_BOUNDS;
const cols = [...P.reefColliders(), ...S.storyColliders(), ...SE.lifeColliders()];
const CAT_R = 0.35;
const walkable = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ && cols.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R);
const flood = floodFrom({ bounds: B }, P.REEF_SPAWN, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);

describe('the Reef jobs: the recipes', () => {
  it('there are three, at the Reef, with the places and ids the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['reef-hatchling', 'reef-camera', 'reef-lanterns']);
    expect(RECIPES_BY_PLACE.reef).toBe(RECIPES);
    for (const r of RECIPES) expect(r.place).toBe('reef');
  });
  it('every recipe (every resolved variant) passes validateJob and has every hook (fx, actors, ending) it names', () => {
    for (const r of RECIPES) {
      for (const seed of SEEDS) {
        const v = resolved(r, seed);
        expect(validateJob(v), `${r.id} seed ${seed}`).toEqual([]);
        expect(v.steps.length).toBeGreaterThanOrEqual(3);
        expect(v.steps.length).toBeLessThanOrEqual(5);
      }
      expect(checkRecipeHooks(r, SEEDS), r.id).toEqual([]);
      expect(ENDINGS[r.ending], `${r.id}: ending ${r.ending}`).toBeTypeOf('function');
    }
  });
  it('is the job the spec says, kind by kind', () => {
    expect(byId['reef-hatchling'].steps.map((s) => s.kind)).toEqual(['listen', 'search', 'follow', 'lead']);
    expect(byId['reef-camera'].steps.map((s) => s.kind)).toEqual(['listen', 'sneak', 'carry', 'carry', 'reach']);
    expect(byId['reef-lanterns'].steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'lead', 'repeat']);
  });
  it('a step carries no words and says everything with a picture: stamp, sight parts, a one-grapheme stamp, a kidSays that is never shown', () => {
    for (const r of RECIPES) {
      for (const s of r.steps) {
        for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key], `${r.id} ${s.kind}`).toBeUndefined();
        expect(s.handoff.sight.length).toBeGreaterThan(10);
        expect(s.beacon.sight.length).toBeGreaterThan(10);
        expect(s.kidSays.length).toBeGreaterThan(10);
        expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      }
    }
  });
  it('the carry items are kinds the engine can draw; R2 swaps sea-glass for the camera and floats it up to the divers', () => {
    for (const r of RECIPES) for (const s of r.steps) if (s.kind === 'carry') expect(ITEM_KINDS).toContain(s.itemKind);
    const c = byId['reef-camera'].steps;
    expect([c[2].itemKind, c[3].itemKind, c[4].itemKind]).toEqual(['sea-glass', 'camera', 'camera']);
    expect(c[3].grab).toBe(true);
    expect(c[3].item).toBe(c[4].holding);
    expect(c[4].where.y).toBeGreaterThan(1.6); // she must float up
  });
  it('the dev switch deals them by id, and the pick can deal each one at the Reef', () => {
    for (const r of RECIPES) expect(devRecipe(`?jobs=1&jobdev=${r.id}`)).toBe(r);
    const got = new Set();
    for (let v = 0; v < 60; v++) got.add(planJob('reef', { visits: v, search: '' }).id);
    expect([...got].sort()).toEqual(['reef-camera', 'reef-hatchling', 'reef-lanterns']);
  });
  it('R3 plays a different order on different walks, in a room all the same; every order touches all three lanterns, never the same one twice running', () => {
    const lan = byId['reef-lanterns'];
    const orders = new Set();
    for (let visits = 0; visits < 40; visits++) {
      const seed = jobSeed(lan, undefined, visits);
      const order = lan.resolve(seed).steps[3].order;
      orders.add(order.join(''));
      expect(new Set(order)).toEqual(new Set([0, 1, 2]));
      for (let i = 1; i < order.length; i++) expect(order[i]).not.toBe(order[i - 1]);
      expect(lan.resolve(seed).steps[3].order).toEqual(order); // pure
    }
    expect(orders.size).toBeGreaterThanOrEqual(4);
    expect(lan.resolve(jobSeed(lan, 12345)).steps[3].order).toEqual(lan.resolve(jobSeed(lan, 12345)).steps[3].order);
    expect(lan.resolve(7).id).toBe('reef-lanterns');
  });
});

describe('the Reef jobs: the words', () => {
  it('each premise and finish exists in the everyday set, fits in 90 characters, and has no series word and not the family word', () => {
    for (const r of RECIPES) {
      for (const which of ['premise', 'finish']) {
        expect(LINES[r[which]], `${r.id} ${which}`).toBeTypeOf('string');
        const line = jobText(r, which);
        expect(line.length).toBeLessThanOrEqual(90);
        expect(line).toBe(phrase(r[which]));
        withOffWords(() => { expect(jobText(r, which)).toBe(LINES[r[which]]); });
        expect(/\bkits?\b/i.test(line), line).toBe(false);
      }
    }
  });
});

describe('the Reef jobs: the numbers are the Reef\'s own', () => {
  it('the spawn, the bounds, the float, the lanterns, the octopus den, the cave and the divers are the plan\'s', () => {
    expect(R.SPAWN).toEqual(P.REEF_SPAWN);
    expect(R.BOUNDS).toEqual(P.REEF_BOUNDS);
    expect(R.FLOAT_MAX).toBe(placeFloat('reef').floatMax);
    expect(R.LANTERNS.map((l) => [l.x, l.z])).toEqual(W.LANTERNS.map((l) => [l.x, l.z]));
    expect(R.DEN).toMatchObject({ x: SE.OCTOPI[0].x, z: SE.OCTOPI[0].z, yaw: SE.OCTOPI[0].yaw });
    expect(R.MOUTH.x).toBeCloseTo(SE.denMouth(SE.OCTOPI[0]).x, 9);
    expect(R.MOUTH.z).toBeCloseTo(SE.denMouth(SE.OCTOPI[0]).z, 9);
    expect(R.CAVE_BACK.x).toBeGreaterThan(DP.GLOW.backX);
    expect(R.CAVE_BACK.x).toBeLessThan(DP.GLOW.mouthX);
    expect(R.CAVE_BACK.z).toBe(DP.GLOW.floorZ);
    expect(R.CAVE_MOUTH.z).toBe(DP.GLOW.floorZ);
    expect(R.CAVE_MOUTH.x).toBeGreaterThan(DP.GLOW.mouthX);
    expect(R.LANTERN_MID.x).toBeCloseTo(W.LANTERNS.reduce((n, l) => n + l.x, 0) / 3, 0);
    // the divers: the first two drift east of the Coral Garden at 3 m and over, above the float; the job holds them over (22, -1) a little lower, inside the float's reach
    expect(DV.DIVERS[0].cx).toBeGreaterThan(P.ZONES.find((z) => z.id === 'coral').x);
    expect(R.DIVER_PIN.level).toBeGreaterThan(R.FLOAT_MAX);
    expect(R.DIVER_WHERE.y).toBeCloseTo(P.reefY(R.DIVER_WHERE.x, R.DIVER_WHERE.z) + 1.9, 1);
    expect(R.DIVER_WHERE.y - 0.3).toBeLessThan(P.reefY(R.DIVER_WHERE.x, R.DIVER_WHERE.z) + R.FLOAT_MAX); // a float at its highest clears the step
    expect(R.DIVER_PIN.level - 1.9).toBeLessThan(2); // and the diver is close above her hand-off
    // Sela's model and loop (reefcritters.js), the sea-glass collectible beside the job's glass (reeffindsplan.js)
    const glass = REEF_COLLECTIBLES.find((c) => c.id === 'reef-8');
    expect(Math.hypot(R.GLASS.x - glass.x, R.GLASS.z - glass.z)).toBeLessThan(2.5);
    expect(Math.hypot(R.GLASS.x - glass.x, R.GLASS.z - glass.z)).toBeGreaterThan(0.9); // the collectible stays collectible: a separate spot
    expect(R.SELA_LIFT).toBeCloseTo(1.5, 5);
  });
  it('the octopus is the coral den\'s, which every rung draws (the low rungs keep one octopus)', () => {
    expect(SE.OCTOPI[0].name).toBe('coral');
    for (const rung of ['high', 'low', 'lite']) expect(SE.LIFE_COUNT[rung].octopuses).toBeGreaterThanOrEqual(1);
  });
});

describe('the Reef jobs: every point is on open sand she can reach on foot from the spawn (only R2\'s last step needs the float)', () => {
  const pts = (r) => {
    const out = [];
    for (const [i, s] of r.steps.entries()) {
      const label = `${r.id} step ${i} (${s.kind})`;
      if (s.kind !== 'follow' && s.kind !== 'lead' && s.kind !== 'repeat' && !(s.kind === 'sneak')) out.push([`${label} where`, s.where, s.where.r + 0.2]);
      if (s.kind === 'sneak') out.push([`${label} where`, s.where, s.where.r]);
      if (s.retry) out.push([`${label} retry`, s.retry, 0.5]);
      if (s.itemAt) out.push([`${label} itemAt`, s.itemAt, 0.5]);
      for (const [n, it] of (s.items ?? []).entries()) out.push([`${label} item ${n}`, it, 0.5]);
      for (const [n, p] of (s.points ?? []).entries()) out.push([`${label} point ${n}`, p, 2.4]); // a lantern is solid: she stands beside it
      if (s.mover?.path) for (const [n, p] of s.mover.path.entries()) out.push([`${label} path ${n}`, p, 1.3]);
      if (s.mover?.home) out.push([`${label} home`, s.mover.home, 1.3]);
      if (s.mover?.start) out.push([`${label} start`, s.mover.start, 1.3]);
    }
    return out;
  };
  it('each where, retry, item, path and lantern is reachable from the spawn without floating', () => {
    for (const r of RECIPES) for (const [label, p, slack] of pts(r)) expect(near(p, slack), label).toBe(true);
  });
  it('and in bounds, a few metres inside the walk\'s edge', () => {
    for (const r of RECIPES) for (const [label, p] of pts(r)) expect(p.x > B.minX + 2 && p.x < B.maxX - 2 && p.z > B.minZ + 2 && p.z < B.maxZ - 2, label).toBe(true);
  });
  it('every item and search spot is 0.7 m clear of every solid thing, so it can be picked up on foot', () => {
    for (const r of RECIPES) for (const s of r.steps) for (const p of [...(s.items ?? []), ...(s.itemAt ? [s.itemAt] : [])]) for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z), `${r.id} ${JSON.stringify(p)}`).toBeGreaterThan(c.r + 0.7);
  });
  it('the retry spot is by the step it belongs to', () => {
    for (const r of RECIPES) for (const s of r.steps) {
      if (!s.retry) continue;
      const start = s.mover?.path?.[0] ?? s.where;
      const d = Math.min(Math.hypot(s.retry.x - s.where.x, s.retry.z - s.where.z), Math.hypot(s.retry.x - start.x, s.retry.z - start.z));
      expect(d, `${r.id} ${s.kind}`).toBeLessThanOrEqual(8);
    }
  });
  it('the lead from the cave to the lanterns is a walk she can make: the cave floor, the Deep, the Sandy Flats', () => {
    for (const p of [R.CAVE_MOUTH, R.CAVE_BACK, R.SCHOOL_START, R.LANTERN_MID]) expect(near(p, 1.2), JSON.stringify(p)).toBe(true);
    expect(P.zoneAt(R.CAVE_MOUTH.x, R.CAVE_MOUTH.z)).toBe('deep'); // the cave's mouth opens onto the Deep
    expect(DP.insideCave(R.CAVE_BACK.x, R.CAVE_BACK.z)).toBe(true);
  });
  it('the hatchling\'s hides are in the kelp and its path runs from the last clump to open sand', () => {
    const f = byId['reef-hatchling'].steps[2];
    expect(f.mover.path[0]).toMatchObject(R.HATCH.at(-1));
    expect(Math.hypot(f.where.x - R.HATCH_PATH.at(-1).x, f.where.z - R.HATCH_PATH.at(-1).z)).toBeLessThan(0.01);
    const kelp = P.ZONES.find((z) => z.id === 'kelp');
    for (const p of [...R.HATCH, ...R.HATCH_HIDES]) expect(Math.hypot(p.x - kelp.x, p.z - kelp.z), JSON.stringify(p)).toBeLessThan(kelp.r + 1);
    for (let i = 1; i < f.mover.path.length; i++) expect(Math.hypot(f.mover.path[i].x - f.mover.path[i - 1].x, f.mover.path[i].z - f.mover.path[i - 1].z)).toBeLessThan(10);
    const lead = byId['reef-hatchling'].steps[3];
    expect(lead.mover.start).toMatchObject({ x: f.where.x, z: f.where.z });
    expect(lead.mover.home).toMatchObject({ x: R.HATCH_HOME.x, z: R.HATCH_HOME.z });
    expect(Math.hypot(R.HATCH_HOME.x - R.SELA_HOME.x, R.HATCH_HOME.z - R.SELA_HOME.z)).toBeLessThan(3); // beside Sela
  });
  it('every hand-off is seen from where the last step ended (the engine\'s own rule: 30 m, 45 with a sound)', () => {
    for (const r of RECIPES) expect(validateJob(r), r.id).toEqual([]);
  });
});

describe('the sneak: a fair route to the octopus exists for every rhythm', () => {
  const sneak = byId['reef-camera'].steps[1];
  const w = sneak.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25; // a stalking cat at a metre a second, a quarter-second at a time (slower than the game's own stalk)
  const x0 = 4, x1 = 20, z0 = -14, z1 = 4;
  const nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL;
  const idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = walkable(px(i), pz(j)) ? 1 : 0;
  const mkWatcher = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });
  function route(seed, start, high = false) {
    const wt = mkWatcher(seed);
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((sneak.retry.x - x0) / CELL), Math.round((sneak.retry.z - z0) / CELL))] = 1;
    for (let step = 0; step < 400; step++) {
      wt.tick(DT);
      const next = new Uint8Array(nx * nz);
      let any = false;
      const reach = Math.max(1, Math.round(SPEED / CELL));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (!front[idx(i, j)]) continue;
        for (let di = -reach; di <= reach; di++) for (let dj = -reach; dj <= reach; dj++) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz || !open[idx(a, b)] || next[idx(a, b)]) continue;
          if (wt.visible({ x: px(a), z: pz(b), high, stalking: true })) continue;
          next[idx(a, b)] = 1; any = true;
          if (Math.hypot(px(a) - sneak.where.x, pz(b) - sneak.where.z) <= sneak.where.r) return true;
        }
      }
      if (!any) return false;
      front = next;
    }
    return false;
  }
  it('from the retry spot there is a stalking route to the den that is never in the fan, whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the den is seen in some phase', () => {
    let seen = 0;
    for (let start = 0; start < 14; start += 0.5) {
      const wt = mkWatcher(1);
      for (let t = 0; t < start; t += DT) wt.tick(DT);
      const from = sneak.retry, to = sneak.where, len = Math.hypot(to.x - from.x, to.z - from.z);
      let spotted = false;
      for (let d = 0; d < len && !spotted; d += SPEED) {
        wt.tick(DT);
        spotted = wt.sees({ x: from.x + ((to.x - from.x) * d) / len, z: from.z + ((to.z - from.z) * d) / len, high: false, stalking: true });
      }
      if (spotted) seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('walking upright (not stalking) at it is seen at once, and a cat floating over it (more than 1 m up) is never seen: the engine\'s height rule, the soft way in', () => {
    const wt = mkWatcher(1);
    const inFront = { x: w.at.x + Math.sin(w.yaws[0]) * 3, z: w.at.z + Math.cos(w.yaws[0]) * 3 };
    let seenUpright = false;
    for (let t = 0; t < 8 && !seenUpright; t += 0.1) { wt.tick(0.1); seenUpright = wt.sees({ ...inFront, high: false, stalking: false }); }
    expect(seenUpright).toBe(true);
    const hi = mkWatcher(1);
    for (let t = 0; t < 30; t += 0.1) { hi.tick(0.1); expect(hi.sees({ ...inFront, high: true, stalking: false })).toBe(false); }
  });
  it('the rhythm is slow and readable: holds of 3.5 to 5.5 s, a 0.8 s tell, two looks', () => {
    expect(w.hold).toEqual([3.5, 5.5]);
    expect(w.yaws).toHaveLength(2);
    expect(w.depth).toBeLessThanOrEqual(6); // soft: a short fan
    expect(mkWatcher(1).tell).toBeCloseTo(0.8, 5);
  });
  it('the fan starts at the den\'s mouth and its middle looks out of it', () => {
    expect(w.at).toEqual({ x: R.MOUTH.x, z: R.MOUTH.z });
    const mid = (w.yaws[0] + w.yaws[1]) / 2;
    expect(mid).toBeCloseTo(R.DEN.yaw, 5);
  });
});

// ---- the live part: the real Reef scene (its own life: Sela, the octopus, the divers, the lanterns) with a job on it --------------------
let dom;
// (makeDom's canvas is enough for the jobs; the Reef's own build also wants gradients and pixel reads)
const richCanvas = () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) });
beforeEach(() => {
  dom = makeDom(); setJobsForced(true);
  const make = dom.doc.createElement;
  dom.doc.createElement = (t) => (t === 'canvas' ? richCanvas() : make(t));
});
afterEach(() => { dom.restore(); setJobsForced(null); });

const M = await import('../src/reefmission.js');
const save = (step) => ({ step, shells: M.SHELLS_AT[step] });
const awards = [];
function reefRig(recipeOrNull, { reducedMotion = false, jobActive = true, step = 7 } = {}) {
  const progression = createProgression(memoryStorage());
  progression.state.reef = { ...progression.state.reef, ...save(step) };
  const scene = new THREE.Scene();
  const area = build(scene);
  const page = fakePage();
  const mk = page.doc.createElement;
  page.doc.createElement = (tag) => Object.assign(mk(tag), { append(...k) { for (const c of k) this.appendChild(c); } });
  const log = { awardOnce: (kind, key, text) => { awards.push({ kind, key, text }); return 60; }, count: () => 0, mark() {} };
  const life = area.life({ jobActive, scene, ground: area.ground, audio: null, log, progression, reducedMotion, tier: { name: 'high' }, doc: page.doc, win: page.win, visits: 3, roomSeed: undefined, sendEvent: () => {} });
  const before = new Set(scene.children);
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 600);
  const rig = { scene, area, life, progression, camera, before, page, hooks: scene.userData.reefJob ?? null, log };
  const sess = { cat: { rotation: { y: 0 }, position: new THREE.Vector3(P.REEF_SPAWN.x, 0, P.REEF_SPAWN.z) } };
  rig.sess = sess;
  if (recipeOrNull) {
    const r = makeRig(startJob, { dom, recipe: recipeOrNull, scene, ground: area.ground, reducedMotion, progression, log: { ...log, awardOnce: (k, key, t) => { log.awardOnce(k, key, t); return k === 'placejob' ? 60 : 20; } }, camera, skipGlimpse: true });
    expect(r.job, `${recipeOrNull.id} did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
    r.session.cat.rotation = { y: 0 };
    rig.r = r; rig.job = r.job;
    r.at(P.REEF_SPAWN.x, P.reefY(P.REEF_SPAWN.x, P.REEF_SPAWN.z), P.REEF_SPAWN.z);
  }
  let t = 0;
  rig.frame = (dt = 0.1) => {
    t += dt;
    const c = rig.r ? rig.r.session.cat.position : sess.cat.position;
    camera.position.set(c.x, c.y + 3, c.z + 4.4); camera.updateMatrixWorld(true);
    life.update(dt, t, c, camera, rig.r?.session ?? sess);
    rig.r?.frame(dt);
  };
  rig.frames = (n, dt = 0.1) => { for (let i = 0; i < n; i++) rig.frame(dt); };
  // the cat stands somewhere on the sand, floating `lift` metres up (position.y includes the float, as the walk's avatar does)
  rig.put = (x, z, lift = 0) => rig.r.at(x, P.reefY(x, z) + lift, z);
  rig.walk = (to, { secs = 60, speed = 1.0, lift = 0, stop = () => false } = {}) => {
    const c = rig.r.session.cat.position;
    for (let i = 0; i < secs * 10 && !stop(); i++) {
      const dx = to.x - c.x, dz = to.z - c.z, d = Math.hypot(dx, dz);
      if (d < 0.2) break;
      const k = Math.min(1, (speed * 0.1) / d);
      rig.put(c.x + dx * k, c.z + dz * k, lift);
      rig.frame(0.1);
    }
  };
  rig.credit = (i) => { rig.job.credit({ job: recipeOrNull.id, step: i }); };
  rig.dispose = () => { rig.job?.dispose(); life.dispose(); };
  return rig;
}
const jobTris = (rig) => { let n = 0; for (const o of rig.scene.children) if (!rig.before.has(o)) o.traverse((m) => { if (m.isMesh && m.geometry && m.visible !== false) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
const jobDraws = (rig) => { let n = 0; for (const o of rig.scene.children) if (!rig.before.has(o)) o.traverse((m) => { if ((m.isMesh || m.isPoints) && m.visible !== false) n++; }); return n; };
const jobCasters = (rig) => { let n = 0; for (const o of rig.scene.children) if (!rig.before.has(o)) o.traverse((m) => { if (m.isMesh && m.castShadow) n++; }); return n; };
const jobCats = (rig) => rig.scene.children.filter((o) => !rig.before.has(o) && o.userData?.breed).length;
const sela = (rig) => { let g = null; rig.scene.traverse((o) => { if (!g && o.isGroup && o.name === 'reef:sela') g = o; }); return g; };
const errors = (rig) => rig.r.note.mock.calls.map((c) => c[1]?.message ?? c[1]);

describe('a job walk has no errand of the day, and the written guide says nothing about one', () => {
  it('with a job (jobActive) the story life makes no errand: its stand-in is never eligible, never prompts, never pays', () => {
    const rig = reefRig(null, { jobActive: true });
    expect(rig.life.errand.state.eligible).toBe(false);
    rig.frames(30);
    expect(rig.life.errand.promptAt({ x: 0, z: 36, y: 0 })).toBeNull();
    expect(rig.life.errand.interact()).toBeNull();
    expect(awards.filter((a) => a.kind === 'reefjob')).toEqual([]);
    expect(rig.scene.children.some((o) => /^reef:errand/.test(o.name))).toBe(false);
    rig.life.dispose();
  });
  it('the written guide at step 7 shows no line, no chip and no arrow (the \'rest\' case has no errand to mention)', () => {
    const rig = reefRig(null, { jobActive: true });
    const g = rig.life.guide;
    for (let i = 0; i < 60; i++) rig.frame(0.1);
    expect(g.els.line.textContent).toBe(''); // (not even the Sealab's fuse line: a job speaks in pictures)
    expect(g.state.arrowOn).toBe(false);
    expect(g.state.chipOn).toBe(false);
    expect(G.goalWords({ goal: { g: { kind: 'rest' } }, errand: false })).toBe('');
    expect(G.chipWords({ kind: 'rest' }, false)).toBe('');
    rig.life.dispose();
  });
  it('without a job (?jobs=0 or no pick) the Reef is today\'s: the errand exists and waits, the guide mentions it, and no hook is put up', () => {
    const rig = reefRig(null, { jobActive: false });
    expect(rig.scene.userData.reefJob).toBeUndefined();
    expect(rig.life.errand.state.eligible).toBe(true);
    for (let i = 0; i < 60; i++) rig.frame(0.1);
    expect(rig.life.guide.els.line.textContent).toMatch(/errand of the day/);
    rig.life.dispose();
  });
  it('the hooks go with the life', () => {
    const rig = reefRig(null, { jobActive: true });
    expect(rig.scene.userData.reefJob).toBeTruthy();
    expect(Object.keys(rig.scene.userData.reefJob).sort()).toEqual(['diver', 'lanterns', 'octo', 'parade', 'paradeOn']);
    rig.life.dispose();
    expect(rig.scene.userData.reefJob).toBeUndefined();
  });
  it('a Reef job is dealt only after Marlo\'s story (step 7), and only with ?jobs=1', () => {
    expect(jobsApply({ areaId: 'reef', reefStep: 7 })).toBe(true);
    expect(jobsApply({ areaId: 'reef', reefStep: 6 })).toBe(false);
    expect(jobsApply({ areaId: 'reef', reefStep: 0 })).toBe(false);
    setJobsForced(false);
    expect(jobsApply({ areaId: 'reef', reefStep: 7 })).toBe(false);
  });
});

describe('the Reef jobs: what is on screen at once (budgets)', () => {
  it('in every step, with its actors and props: no cat actor, at most 9,000 triangles from the job, no shadow caster, no error; nothing left behind', () => {
    const rows = [];
    for (const recipe of RECIPES) {
      const rig = reefRig(recipe);
      rig.frames(4);
      for (let i = 0; i < recipe.steps.length; i++) {
        rig.frames(5);
        const label = `${recipe.id} step ${i}`;
        expect(jobCats(rig), label).toBe(0);
        expect(jobTris(rig), label).toBeLessThanOrEqual(9000);
        expect(jobDraws(rig), label).toBeLessThanOrEqual(40);
        expect(jobCasters(rig), label).toBe(0);
        rows.push(`${label}: tris ${Math.round(jobTris(rig))} draws ${jobDraws(rig)}`);
        rig.credit(i); rig.frames(2);
      }
      expect(errors(rig), recipe.id).toEqual([]);
      rig.job.dispose();
      expect(rig.scene.children.filter((o) => !rig.before.has(o)).map((o) => o.name), `${recipe.id} left things in the scene`).toEqual([]);
      rig.life.dispose();
    }
    process.env.REEF_BUDGET_ROWS = rows.join('\n');
    expect(rows.length).toBe(13);
  });
  it('every Reef thing a job held is let go on dispose: Sela, the octopus, the divers, the lanterns', () => {
    for (const recipe of RECIPES) {
      const rig = reefRig(recipe);
      rig.frames(10);
      for (let i = 0; i < recipe.steps.length - 1; i++) { rig.credit(i); rig.frames(3); }
      rig.job.dispose();
      expect(sela(rig).userData.jobHeld, recipe.id).toBeUndefined();
      expect(rig.hooks.octo.map((o) => o.hide), recipe.id).toEqual([null, null]);
      expect(rig.hooks.diver, recipe.id).toBeNull();
      expect(rig.hooks.lanterns, recipe.id).toEqual([null, null, null]);
      rig.life.dispose();
    }
  });
});

describe('the Reef jobs: played through (no text, no error, sound off)', () => {
  const playAll = (recipe, extra = {}) => {
    const rig = reefRig(recipe, extra);
    rig.frames(3);
    for (let i = 0; i < recipe.steps.length; i++) { rig.credit(i); rig.frames(2); }
    return rig;
  };
  it('each job runs to its ending and its finish with only the one finish line in the HUD', async () => {
    for (const recipe of RECIPES) {
      const rig = playAll(recipe);
      expect(rig.job.done).toBe(true);
      rig.frames(80, 0.1);
      await new Promise((res) => setTimeout(res, 0));
      const h = rig.r.hud;
      expect(h.setHint).not.toHaveBeenCalled();
      expect(h.setObjective).not.toHaveBeenCalled();
      expect(h.guide).not.toHaveBeenCalled();
      expect(errors(rig), recipe.id).toEqual([]);
      rig.dispose();
    }
  });
  it('and under reduced motion: a still pose, no error, nothing left behind', () => {
    for (const recipe of RECIPES) {
      const rig = playAll(recipe, { reducedMotion: true });
      rig.frames(30, 0.1);
      expect(errors(rig), recipe.id).toEqual([]);
      rig.dispose();
    }
  });
  it('finishing sets the Reef\'s existing album bit and counts the job', () => {
    for (const recipe of RECIPES) {
      const rig = playAll(recipe);
      expect(rig.progression.state.reef.album, recipe.id).toBeGreaterThan(0);
      expect(rig.progression.state.jobs.done[recipe.id]).toBe(1);
      rig.dispose();
    }
  });
});

describe('R1: Sela and her hatchling', () => {
  const hatch = byId['reef-hatchling'];
  const pos = (o) => ({ x: o.position.x, y: o.position.y, z: o.position.z });
  const hatchling = (rig) => rig.scene.children.find((o) => o.name === 'reef-hatchling');
  it('Sela is adopted from the glimpse on: held, at the kelp\'s edge, swimming her fast circle, and the Reef\'s own loop leaves her alone', () => {
    const rig = reefRig(hatch);
    const g = sela(rig);
    expect(g.userData.jobHeld).toBe(true);
    rig.frames(60); // 6 s
    for (let i = 0; i < 5; i++) {
      rig.frames(10);
      expect(Math.hypot(g.position.x - R.SELA_HOME.x, g.position.z - R.SELA_HOME.z), 'inside her circle').toBeLessThan(5.5);
      expect(g.position.y - P.reefY(g.position.x, g.position.z)).toBeGreaterThan(1.2); // she swims at her own height
    }
    // she really swims (not stuck, not the Reef's loop at the Sandy Flats)
    const a0 = pos(g); rig.frames(20); const b0 = pos(g);
    expect(Math.hypot(a0.x - b0.x, a0.z - b0.z)).toBeGreaterThan(1.5);
    // and she is drawn the right way round: her head is where she goes (her model faces +z)
    let good = 0;
    for (let i = 0; i < 12; i++) {
      const a = pos(g); rig.frames(3); const b = pos(g);
      const dx = b.x - a.x, dz = b.z - a.z;
      if (Math.hypot(dx, dz) > 0.2 && Math.cos(g.rotation.y - Math.atan2(dx, dz)) > 0.8) good++;
    }
    expect(good).toBeGreaterThanOrEqual(8);
    rig.dispose();
  });
  it('she keeps her flippers moving while held (the Reef still animates her pose) and her turn is not undone by the Reef', () => {
    const rig = reefRig(hatch);
    rig.frames(5);
    const g = sela(rig);
    const flip = g.children[2];
    const seen = new Set();
    for (let i = 0; i < 30; i++) { rig.frames(2); seen.add(flip.rotation.z.toFixed(2)); }
    expect(seen.size).toBeGreaterThan(3);
    rig.dispose();
  });
  it('when the job lets her go she swims home to her own loop at a turtle\'s pace, never in a pop', () => {
    const rig = reefRig(hatch);
    rig.frames(10);
    const g = sela(rig);
    const last = pos(g);
    rig.job.dispose();
    expect(g.userData.jobHeld).toBeUndefined();
    let prev = last;
    for (let i = 0; i < 40; i++) {
      rig.life.update(0.1, 100 + i * 0.1, rig.sess.cat.position, rig.camera, rig.sess);
      const now = pos(g);
      expect(Math.hypot(now.x - prev.x, now.z - prev.z), `frame ${i}`).toBeLessThan(2.2 * 0.1 + 0.06 + 0.5 * 0.1 + 0.6); // her own loop crawls (0.45 m/s) and the swim home is 2.2 m/s
      prev = now;
    }
    expect(Math.hypot(prev.x - last.x, prev.z - last.z)).toBeGreaterThan(1); // she has begun to leave
    rig.life.dispose();
  });
  it('the hatchling is a clone of Sela\'s own model: at least 0.6 m across, shares her geometry and materials, and adds no triangle the Reef does not already draw', () => {
    const rig = reefRig(hatch);
    rig.frames(3);
    rig.credit(0); rig.frames(3);
    const h = hatchling(rig);
    expect(h).toBeTruthy();
    const box = new THREE.Box3().setFromObject(h);
    const size = box.getSize(new THREE.Vector3());
    expect(Math.max(size.x, size.z)).toBeGreaterThanOrEqual(0.6);
    const mine = [], hers = [];
    h.traverse((o) => { if (o.isMesh) mine.push(o); });
    sela(rig).traverse((o) => { if (o.isMesh) hers.push(o); });
    expect(mine).toHaveLength(hers.length);
    mine.forEach((m, i) => { expect(m.geometry).toBe(hers[i].geometry); expect(m.material).toBe(hers[i].material); });
    expect(h.scale.x).toBeCloseTo(R.HATCH_SCALE, 5);
    expect(h.scale.x).toBeLessThan(0.7); // a hatchling: well under Sela's own size
    expect(h.userData.jobHeld).toBe(true);
    rig.dispose();
    expect(hers[0].geometry.attributes.position).toBeTruthy(); // freeing the hatchling never freed Sela's drawing
  });
  it('step 2: the little turtle sits in the last clump, and three clumps are searched', () => {
    const rig = reefRig(hatch);
    rig.frames(3);
    rig.credit(0); rig.frames(5);
    const h = hatchling(rig);
    expect(Math.hypot(h.position.x - R.HATCH[2].x, h.position.z - R.HATCH[2].z)).toBeLessThan(0.5);
    // looking in each clump finds it; all three finish the step
    for (const p of R.HATCH) { rig.put(p.x, p.z); rig.frames(10); }
    expect(rig.job.run.index).toBe(2);
    rig.dispose();
  });
  it('step 3: she follows the darting hatchling slowly and it reaches the clearing; rushing sends it into the kelp', () => {
    const rig = reefRig(hatch);
    rig.frames(3);
    rig.credit(0); rig.credit(1); rig.frames(5);
    expect(rig.job.run.index).toBe(2);
    const h = hatchling(rig);
    rig.put(R.HATCH_PATH[0].x - 2, R.HATCH_PATH[0].z + 1.5);
    // a rush: the player's running flag makes the mover hide
    rig.r.player.inputActive = true; rig.r.player.speed = 9; rig.r.player.zooming = true;
    rig.frames(5);
    rig.r.player.inputActive = false; rig.r.player.speed = 0; rig.r.player.zooming = false;
    rig.frames(30);
    const hide = R.HATCH_HIDES.some((p) => Math.hypot(h.position.x - p.x, h.position.z - p.z) < 1);
    expect(hide, 'it ran to a hiding clump').toBe(true);
    // slowly, with her walking behind it, it goes the whole way
    for (let i = 0; i < 4 && rig.job.run.index === 2; i++) {
      for (const p of R.HATCH_PATH.slice(1)) {
        rig.walk({ x: p.x - 1.8, z: p.z - 1.2 }, { speed: 1.0, secs: 40, stop: () => rig.job.run.index !== 2 });
        if (rig.job.run.index !== 2) break;
      }
    }
    expect(rig.job.run.index).toBe(3);
    expect(errors(rig)).toEqual([]);
    rig.dispose();
  });
  it('step 4: it follows her to Sela and the ending shows it tuck in beside her and swim off with her', () => {
    const rig = reefRig(hatch);
    rig.frames(3);
    for (let i = 0; i < 3; i++) rig.credit(i);
    rig.frames(5);
    expect(rig.job.run.index).toBe(3);
    rig.put(R.HATCH_END.x - 1.5, R.HATCH_END.z - 1.5); rig.frames(5);
    rig.walk({ x: R.SELA_HOME.x - 3, z: R.SELA_HOME.z + 1 }, { speed: 1.2, secs: 80, stop: () => rig.job.done });
    rig.walk({ x: R.SELA_HOME.x - 1, z: R.SELA_HOME.z }, { speed: 1.0, secs: 20, stop: () => rig.job.done });
    expect(rig.job.done).toBe(true);
    rig.frames(2);
    const g = sela(rig);
    const kid = hatchling(rig);
    expect(kid, 'the ending\'s hatchling').toBeTruthy();
    rig.frames(15);
    expect(Math.hypot(kid.position.x - g.position.x, kid.position.z - g.position.z), 'tucked in beside her').toBeLessThan(1.4);
    const a = pos(g);
    rig.frames(20);
    expect(Math.hypot(g.position.x - a.x, g.position.z - a.z), 'and they swim off').toBeGreaterThan(0.5);
    expect(errors(rig)).toEqual([]);
    rig.dispose();
  });
});
