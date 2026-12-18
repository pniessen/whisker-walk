import './helpers/jobtools.js';
// Place jobs, the Reef (task 21): R1 Sela's lost hatchling, R2 The divers' camera, R3 The dark lanterns.
// Every recipe is good; every point is reachable on foot from the spawn (the float only for R2's divers); the octopus sneak has a fair route; the words, the endings and the budgets
// hold; the Reef's own code honours the job (no errand on a job walk, adopted Sela, the hooks); and with ?jobs=0 / no job the Reef is exactly today's.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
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
import { jobsApply, setJobsForced, storyDone } from '../src/jobs/jobflag.js';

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
const { buildItemMesh } = await import('../src/jobs/itemmeshes.js');
const { loadCueKit } = await import('../src/jobs/places/registry.js');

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
    expect(Math.hypot(R.GLASS.x - glass.x, R.GLASS.z - glass.z)).toBeGreaterThan(6); // the collectible stays collectible: a separate spot, well clear (and the job's glass is lilac, the collectible's is not)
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
  it('the fan starts at the den\'s middle; its two looks overlap in front of the mouth, so she goes round to the den\'s side, which is outside both', () => {
    expect(w.at).toEqual({ x: R.DEN.x, z: R.DEN.z });
    const mid = (w.yaws[0] + w.yaws[1]) / 2;
    expect(mid).toBeCloseTo(R.DEN.yaw, 5);
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const angleOf = (p) => Math.atan2(p.x - w.at.x, p.z - w.at.z);
    for (const yaw of w.yaws) {
      expect(Math.abs(wrap(angleOf(R.MOUTH) - yaw)), 'the mouth is in both looks').toBeLessThan(w.half);
      expect(Math.abs(wrap(angleOf(sneak.where) - yaw)), 'the side is out of both').toBeGreaterThan(w.half + 0.3);
    }
    expect(Math.hypot(sneak.where.x - R.MOUTH.x, sneak.where.z - R.MOUTH.z) + sneak.where.r).toBeLessThan(4.5); // and still beside the mouth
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
function reefRig(recipeOrNull, { reducedMotion = false, jobActive = true, step = 7, viewYaw = undefined } = {}) {
  const progression = createProgression(memoryStorage());
  progression.state.reef = { ...progression.state.reef, ...save(step) };
  const scene = new THREE.Scene();
  const area = build(scene);
  const page = fakePage();
  const mk = page.doc.createElement;
  page.doc.createElement = (tag) => Object.assign(mk(tag), { append(...k) { for (const c of k) this.appendChild(c); } });
  const log = { awardOnce: (kind, key, text) => { awards.push({ kind, key, text }); return 60; }, count: () => 0, mark() {} };
  const life = area.life({ jobActive, viewYaw, scene, ground: area.ground, audio: null, log, progression, reducedMotion, tier: { name: 'high' }, doc: page.doc, win: page.win, visits: 3, roomSeed: undefined, sendEvent: () => {} });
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
  it('a job that did not start (startJob gave null) gets the errand back: restoreErrand() builds it, the written guide mentions it, and a walk with no job has no such hook', () => {
    const rig = reefRig(null, { jobActive: true });
    expect(rig.life.errand.state.eligible).toBe(false);
    expect(typeof rig.life.restoreErrand).toBe('function');
    rig.life.restoreErrand();
    rig.life.restoreErrand(); // once only
    expect(rig.life.errand.quiet).toBeFalsy();
    expect(rig.life.errand.state.eligible).toBe(true);
    for (let i = 0; i < 60; i++) rig.frame(0.1);
    expect(rig.life.guide.els.line.textContent).toMatch(/errand of the day/);
    rig.life.dispose();
    expect(reefRig(null, { jobActive: false }).life.restoreErrand).toBeUndefined();
  });
  it('a job that ended mid-walk (crash, roomCheck) keeps the Reef quiet: restoreErrand({ midWalk: true }) builds nothing', () => {
    const rig = reefRig(null, { jobActive: true });
    rig.life.restoreErrand({ midWalk: true });
    expect(rig.life.errand.quiet).toBe(true);
    expect(rig.life.errand.state.eligible).toBe(false);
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
    expect(Object.keys(rig.scene.userData.reefJob).sort()).toEqual(['diver', 'lanterns', 'octo', 'parade', 'paradeOn', 'viewYaw']);
    rig.life.dispose();
    expect(rig.scene.userData.reefJob).toBeUndefined();
  });
  it('a Reef job is dealt only after Marlo\'s story (step 7), and only with ?jobs=1', () => {
    expect(jobsApply({ areaId: 'reef', storyDone: storyDone('reef', { reef: { step: 7 } }) })).toBe(true);
    expect(jobsApply({ areaId: 'reef', storyDone: storyDone('reef', { reef: { step: 6 } }) })).toBe(false);
    expect(jobsApply({ areaId: 'reef', storyDone: storyDone('reef', { reef: { step: 0 } }) })).toBe(false);
    setJobsForced(false);
    expect(jobsApply({ areaId: 'reef', storyDone: storyDone('reef', { reef: { step: 7 } }) })).toBe(false);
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
    if (process.env.PRINT_ROWS) console.log('ROWS\n' + rows.join('\n'));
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
      expect(Math.hypot(g.position.x - R.SELA_HOME.x, g.position.z - R.SELA_HOME.z), 'inside her circle').toBeLessThan(11);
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
    expect(mine.slice(0, hers.length)).toHaveLength(hers.length); // (then its own glow)
    mine.slice(0, hers.length).forEach((m, i) => { expect(m.geometry).toBe(hers[i].geometry); expect(m.material).toBe(hers[i].material); });
    expect(h.scale.x).toBeCloseTo(R.HATCH_SCALE, 5);
    expect(h.scale.x).toBeLessThan(0.9); // a hatchling: well under Sela's own size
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

  describe('R1: clarity fixes (steps 1–3)', () => {
    it('step 1: the notice is outside the listen circle, so she must swim toward Sela to complete the step', () => {
      const rig = reefRig(hatch);
      const step1 = hatch.steps[0];
      expect(Math.hypot(step1.notice.x - step1.where.x, step1.notice.z - step1.where.z)).toBeGreaterThan(step1.where.r + 1); // notice is well outside the circle
      expect(hatch.steps[0].notice.x).toBeLessThan(R.SELA_HOME.x); // notice is on the approach side
      rig.dispose();
    });
    it('step 2: each search clump has a visual cue mark (from reef-hatchclue fx) on the next unsearched clump', () => {
      const rig = reefRig(hatch);
      rig.credit(0); rig.frames(5);
      const step2 = hatch.steps[1];
      expect(step2.fx).toContain('reef-hatchclue');
      expect(step2.items).toHaveLength(3);
      rig.dispose();
    });
    it('step 3: the hatchling is larger and brighter when created with big=true (clarity pass)', () => {
      const rig = reefRig(hatch);
      rig.credit(0); rig.credit(1); rig.frames(5);
      const h = hatchling(rig);
      expect(h.scale.x).toBeCloseTo(R.HATCH_SCALE * 1.4, 5); // 1.4x bigger in step 3 follow
      const aura = h.children[1]; // the aura is the second child (after body, before bubbles)
      expect(aura?.material?.opacity).toBeGreaterThan(0.3); // brighter aura
      rig.dispose();
    });
  });
});

describe('R2: the octopus, the camera and the divers', () => {
  const cam = byId['reef-camera'];
  const spots = (rig, type) => rig.life.spottable.filter((s) => s.type === type);
  const octoProps = (rig) => rig.scene.children.find((o) => o.name === 'reef-octo-props');
  const octoSum = (rig) => { const m = rig.scene.getObjectByName('reef:octopuses'); const a = m.geometry.attributes.position.array; let n = 0; for (let i = 0; i < m.geometry.drawRange.count * 3 && i < a.length; i++) n += a[i] * (1 + (i % 7)); return Math.round(n * 100) / 100; };
  it('from the glimpse on the two drifting divers hover over (22, -1) at 3 m, higher than she can float, a little aside of each other; let go on dispose', () => {
    const rig = reefRig(cam);
    rig.frames(20);
    const start = spots(rig, 'rfdivers')[0].pos;
    expect(Math.hypot(start.x - R.DIVER_FROM.x, start.z - R.DIVER_FROM.z), 'they begin above the spawn court').toBeLessThan(2.5);
    for (let i = 0; i < 500; i++) { const d = spots(rig, 'rfdivers')[0].pos; rig.put(d.x - 4, d.z + 4); rig.frame(0.1); } // she keeps up, so they swim on to the den's side and wait there
    const ds = spots(rig, 'rfdivers').slice(0, 2);
    for (const [i, d] of ds.entries()) {
      expect(Math.hypot(d.pos.x - (R.DIVER_PIN.x + i * 1.6), d.pos.z - (R.DIVER_PIN.z + i * 0.7)), `diver ${i}`).toBeLessThan(2.3); // (they ease aside when she is near, and bob)
      expect(d.pos.y - P.reefY(d.pos.x, d.pos.z), `diver ${i}`).toBeGreaterThan(R.FLOAT_MAX);
    }
    rig.job.dispose();
    rig.frames(300); // her own loop again (the first diver drifts about (24, 8))
    expect(Math.hypot(spots(rig, 'rfdivers')[0].pos.x - R.DIVER_PIN.x, spots(rig, 'rfdivers')[0].pos.z - R.DIVER_PIN.z)).toBeGreaterThan(0.5);
    rig.life.dispose();
  });
  it('the octopus is held out of its den for the job (it would step back when she is within 2 m), and goes back to its own shyness after', () => {
    const rig = reefRig(cam);
    rig.credit(0); rig.credit(1); rig.frames(3);
    expect(rig.hooks.octo[0].hide).toBe(0);
    expect(rig.hooks.octo[1].hide).toBeNull(); // the kelp den's octopus is nobody's business
    rig.put(R.MOUTH.x + 0.6, R.MOUTH.z + 0.6); rig.frames(40);
    const held = octoSum(rig);
    rig.job.dispose();
    expect(rig.hooks.octo[0].hide).toBeNull();
    rig.frames(40); // the cat is still right at the mouth: it ducks in
    expect(octoSum(rig)).not.toBe(held);
    rig.life.dispose();
  });
  it('step 1: the camera flashes in the octopus\'s arms at the den\'s mouth, a diver\'s camera of a real size', () => {
    const rig = reefRig(cam);
    rig.frames(5);
    const g = octoProps(rig);
    expect(g).toBeTruthy();
    expect(Math.hypot(g.position.x - R.MOUTH.x, g.position.z - R.MOUTH.z)).toBeLessThan(0.8);
    const flashes = new Set();
    const lamp = []; g.traverse((o) => { if (o.isMesh && o.material?.transparent) lamp.push(o); });
    expect(lamp.length).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) { rig.frames(1); flashes.add(lamp[0].material.opacity.toFixed(2)); }
    expect(flashes.size).toBeGreaterThan(3); // it pulses
    const box = new THREE.Box3().setFromObject(g);
    expect(box.getSize(new THREE.Vector3()).x).toBeGreaterThan(0.3);
    rig.dispose();
  });
  it('step 2: seen creeping up in the fan, the octopus inks and jets into its den for a moment, the camera with it, and she is put back; it comes out again', () => {
    const rig = reefRig(cam);
    rig.credit(0); rig.frames(3);
    const w = cam.steps[1].watcher;
    // stand in its sight, upright, close: it sees at once (the watcher's own rule)
    const inFront = { x: w.at.x + Math.sin(w.yaws[0]) * 3, z: w.at.z + Math.cos(w.yaws[0]) * 3 };
    let jetted = false, backAt = null;
    for (let i = 0; i < 200 && !jetted; i++) { rig.put(inFront.x, inFront.z); rig.frames(1); jetted = rig.hooks.octo[0].hide === 1; }
    expect(jetted).toBe(true);
    const g = octoProps(rig);
    for (let i = 0; i < 12; i++) rig.frames(1);
    expect(g.children[0].visible, 'the camera went into the den with it').toBe(false);
    for (let i = 0; i < 40; i++) rig.frames(1); // hopped back to the retry spot, out of the fan
    backAt = rig.r.session.cat.position;
    expect(Math.hypot(backAt.x - cam.steps[1].retry.x, backAt.z - cam.steps[1].retry.z)).toBeLessThan(3.5);
    for (let i = 0; i < 40; i++) rig.frames(1);
    expect(rig.hooks.octo[0].hide).toBe(0); // it is out again, holding the camera
    expect(octoProps(rig).children[0].visible).toBe(true);
    expect(rig.job.run.index).toBe(1); // the step did not finish and nothing was lost
    expect(w).toBeTruthy();
    rig.dispose();
  });
  it('step 2: floating over it, more than a metre up, it never sees her (the engine\'s height rule), and she gets there', () => {
    const rig = reefRig(cam);
    rig.credit(0); rig.frames(3);
    rig.put(R.R2_TO.x, R.R2_TO.z, 1.8);
    let jetted = false;
    rig.walk({ x: R.SIDE.x, z: R.SIDE.z }, { speed: 1.2, lift: 1.8, secs: 40, stop: () => { jetted = jetted || rig.hooks.octo[0].hide === 1; return rig.job.run.index !== 1; } });
    expect(jetted).toBe(false);
    expect(rig.job.run.index).toBe(2);
    rig.dispose();
  });
  it('step 3: the sea-glass lies by the collectible one and not on it; she takes it to the octopus, who holds the glass afterwards and puts the camera on the sand', () => {
    const rig = reefRig(cam);
    rig.credit(0); rig.credit(1); rig.frames(4);
    const added = rig.r.items.added.find((a) => a.id === 'reef-glass');
    expect(added).toMatchObject({ kind: 'sea-glass', x: R.GLASS.x, z: R.GLASS.z });
    rig.put(R.GLASS.x, R.GLASS.z); rig.r.session.carry.mouth.held = { id: 'reef-glass', job: true }; rig.frames(3);
    rig.walk({ x: R.MOUTH.x + 0.7, z: R.MOUTH.z + 0.9 }, { speed: 1.5, secs: 30, stop: () => rig.job.run.index === 3 });
    expect(rig.job.run.index).toBe(3);
    rig.frames(3);
    const cameraAt = rig.r.items.added.find((a) => a.id === 'reef-camera');
    expect(cameraAt).toMatchObject({ kind: 'camera' });
    expect(Math.hypot(cameraAt.x - R.CAMERA_AT.x, cameraAt.z - R.CAMERA_AT.z)).toBeLessThan(0.01);
    const g = octoProps(rig);
    expect(g.children[0].children.some((c) => c.name === 'job-item-sea-glass')).toBe(true); // the glass in its arm
    expect(g.children[0].children.some((c) => c.name === 'job-item-camera')).toBe(false);
    rig.dispose();
  });
  it('step 5: only a float at the divers\' height with the camera in her mouth finishes it, and the ending is the diver\'s flash', () => {
    const rig = reefRig(cam);
    for (let i = 0; i < 4; i++) rig.credit(i);
    rig.frames(3);
    expect(rig.job.run.index).toBe(4);
    const w = cam.steps[4].where;
    rig.put(w.x, w.z, 2.2); rig.frames(5);
    expect(rig.job.run.index, 'no camera in her mouth').toBe(4);
    rig.r.session.carry.mouth.held = { id: 'reef-camera', job: true };
    rig.put(w.x, w.z, 0.3); rig.frames(5);
    expect(rig.job.run.index, 'on the sand').toBe(4);
    rig.put(w.x, w.z, 1.2); rig.frames(5);
    expect(rig.job.run.index, 'a float of 1.2 m is too low').toBe(4);
    rig.put(w.x, w.z, 2.0); rig.frames(5);
    expect(rig.job.done).toBe(true);
    // the flash: a glowing blob at the diver, white, that comes and goes
    const flash = rig.scene.children.find((o) => !rig.before.has(o) && o.isMesh && o.material?.transparent);
    expect(flash).toBeTruthy();
    const seen = new Set();
    for (let i = 0; i < 25; i++) { rig.frames(1); seen.add(flash.material.opacity > 0.1); }
    expect(seen.size).toBe(2);
    expect(errors(rig)).toEqual([]);
    rig.dispose();
  });
  // ---- clarity pass: the glass, the camera and the divers can be seen, and the next step is marked ------------------------------------------
  const atStep = (n, extra = {}) => { const rig = reefRig(cam, extra); rig.r.items.list = rig.r.items.added; rig.frames(3); for (let i = 0; i < n; i++) { rig.credit(i); rig.frames(3); } return rig; };
  const named = (rig, name) => rig.scene.getObjectByName(name);
  const diverSpan = (rig) => { // how wide the first diver is drawn: the first half of the divers' soup
    const g = named(rig, 'reef:divers').geometry, a = g.attributes.position.array, n = g.drawRange.count / rig.life.spottable.filter((s) => s.type === 'rfdivers').length;
    const box = new THREE.Box3(); const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) box.expandByPoint(v.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]));
    return { size: box.getSize(new THREE.Vector3()).length(), centre: box.getCenter(new THREE.Vector3()) };
  };

  it('words, step order, positions, radii, ids and stamps are the ones it had', () => {
    const p = (o) => (o ? [o.x, o.z, o.r].filter((n) => n !== undefined).map((n) => Math.round(n * 100) / 100).join(',') : '');
    expect([cam.id, cam.premise, cam.finish, cam.ending, cam.icon]).toEqual(['reef-camera', 'reef.job.camera.premise', 'reef.job.camera.finish', 'reef-photo', 'camera']);
    expect(cam.steps.map((s) => [s.kind, s.item ?? s.holding ?? '', p(s.where), p(s.itemAt), p(s.handoff.at), p(s.beacon.at), p(s.notice), s.stamp])).toEqual([
      ['listen', '', '15,-1.5,3.5', '', '11.06,-6.29', '11.06,-6.29', '11.06,-6.29', '📸'],
      ['sneak', '', '10.5,-8.9,1.3', '', '11.06,-6.29', '11.06,-6.29', '11.06,-6.29', '🤫'],
      ['carry', 'reef-glass', '11.06,-6.29,1.9', '11,-28', '11,-28', '11,-28', '11,-28', '🔷'],
      ['carry', 'reef-camera', '11.68,-5.51,1.4', '11.68,-5.51', '11.68,-5.51', '11.68,-5.51', '11.68,-5.51', '📷'],
      ['reach', 'reef-camera', '22,-1,2.2', '11.68,-5.51', '22,-1', '22,-1', '22,-1', '🤿'],
    ]);
  });
  it('step 3: the lilac glass stands in its own tall shaft, cue marks on or off, until it is in her mouth; the octopus\'s eyes and arm reach toward it', async () => {
    await loadCueKit();
    for (const cues of [false, true]) {
      setCuesForced(cues);
      const rig = atStep(2);
      const beam = named(rig, cues ? 'cue:pillar' : 'reef-glassbeam'); // with the cue marks the one tall column is the Pillar, up at once
      expect(beam.visible, `cues ${cues}`).toBe(true);
      expect(rig.scene.children.filter((o) => (o.name === 'cue:pillar' || o.name === 'reef-glassbeam') && o.visible)).toHaveLength(1);
      expect(new THREE.Box3().setFromObject(beam).getSize(new THREE.Vector3()).y).toBeGreaterThan(20);
      expect(Math.hypot(beam.position.x - R.GLASS.x, beam.position.z - R.GLASS.z)).toBeLessThan(0.01);
      const g = octoProps(rig), eye = g.children.find((c) => c.name === 'reef-octo-eye'), pupil = g.children.find((c) => c.name === 'reef-octo-pupil');
      expect(eye.visible).toBe(true);
      const toward = (o) => { const w = o.getWorldPosition(new THREE.Vector3()); return Math.hypot(w.x - R.GLASS.x, w.z - R.GLASS.z); };
      rig.scene.updateMatrixWorld(true);
      expect(toward(pupil), 'the pupil is on the glass side of its eye').toBeLessThan(toward(eye));
      rig.r.session.carry.mouth.held = { id: 'reef-glass', job: true }; rig.frames(2);
      expect(beam.visible).toBe(false);
      expect(errors(rig)).toEqual([]);
      rig.dispose();
    }
  });
  it('step 4: the camera on the sand is bigger than life and flashes; in her mouth the flash is gone', () => {
    for (const reducedMotion of [false, true]) {
      const rig = atStep(3, { reducedMotion });
      const mesh = rig.r.items.added.find((a) => a.id === 'reef-camera').mesh;
      expect(mesh.visible).toBe(true);
      expect(mesh.scale.x).toBeCloseTo(buildItemMesh('camera').scale.x * A.CAMERA_BIG);
      const flash = named(rig, 'reef-camflash'), seen = new Set();
      for (let i = 0; i < 24; i++) { rig.frames(1); seen.add(flash.material.opacity.toFixed(2)); }
      expect(seen.size === 1, 'still under reduced motion, pulsing otherwise').toBe(reducedMotion);
      rig.r.session.carry.mouth.held = { id: 'reef-camera', job: true }; rig.frames(2);
      expect(flash.visible).toBe(false);
      rig.dispose();
    }
  });
  it('step 5: the divers are over the spot even if she never walked near them, drawn twice the size, with the column of bubbles; still under reduced motion', () => {
    const small = atStep(0);
    const was = diverSpan(small).size;
    small.dispose();
    for (const reducedMotion of [false, true]) {
      const rig = atStep(4, { reducedMotion }); // (the cat is still at the spawn: left to themselves the divers would not have set off)
      expect([rig.hooks.diver.x, rig.hooks.diver.z, rig.hooks.diver.size]).toEqual([R.DIVER_PIN.x, R.DIVER_PIN.z, A.DIVER_BIG]);
      const now = diverSpan(rig);
      expect(now.size / was).toBeGreaterThan(1.6);
      expect(Math.hypot(now.centre.x - R.DIVER_PIN.x, now.centre.z - R.DIVER_PIN.z)).toBeLessThan(2.5);
      expect(named(rig, 'reef-column').visible).toBe(true);
      if (reducedMotion) { rig.frames(10); expect(diverSpan(rig).centre.distanceTo(now.centre)).toBeLessThan(1e-6); }
      rig.dispose();
    }
  });
  it('at the hand-over the camera leaves her mouth and arrives at the divers, who wave', () => {
    const rig = atStep(4);
    const w = cam.steps[4].where;
    rig.r.session.carry.mouth.held = { id: 'reef-camera', job: true };
    rig.put(w.x, w.z, 2.0); rig.frames(1);
    expect(rig.job.done).toBe(true);
    expect(rig.hooks.diver.wave).toBe(1);
    rig.frames(10);
    expect(rig.r.session.carry.mouth.held).toBeNull();
    const prop = named(rig, 'reef-photo-camera');
    expect(Math.hypot(prop.position.x - R.DIVER_PIN.x, prop.position.z - R.DIVER_PIN.z)).toBeLessThan(1.2);
    expect(prop.position.y).toBeGreaterThan(R.FLOAT_MAX);
    rig.dispose();
  });
  it('the glance turns her view to the far thing, and leaves the view alone when there is no glance (a co-walk, a resumed walk)', () => {
    for (const glanced of [true, false]) {
      const k = { session: { cat: { position: { x: 0, y: 0, z: 0 } } }, glance: vi.fn(() => glanced), player: { setViewYaw: vi.fn() }, groundY: () => 0 };
      expect(A.turnToward(k, R.GLASS, 2)).toBe(glanced);
      const stops = k.glance.mock.calls[0][0];
      expect([stops[0].lookX, stops[0].lookZ]).toEqual([R.GLASS.x, R.GLASS.z]);
      expect(k.player.setViewYaw.mock.calls).toEqual(glanced ? [[Math.atan2(-R.GLASS.x, -R.GLASS.z)]] : []);
    }
  });
  it('the diver\'s hover is reachable: a floating cat at the hand-off height is within a metre or two of a diver', () => {
    const rig = reefRig(cam);
    for (let i = 0; i < 500; i++) { const d = spots(rig, 'rfdivers')[0].pos; rig.put(d.x - 4, d.z + 4); rig.frame(0.1); }
    const w = cam.steps[4].where;
    const top = P.reefY(w.x, w.z) + R.FLOAT_MAX;
    const d = spots(rig, 'rfdivers')[0].pos;
    expect(Math.hypot(d.x - w.x, d.z - w.z)).toBeLessThan(w.r + 1);
    expect(d.y - top).toBeLessThan(2.2);
    rig.dispose();
  });
});

describe('R3: the lanterns, the school and the parade', () => {
  const lan = byId['reef-lanterns'];
  const house = (rig) => rig.life.house;
  const level = (rig, i) => house(rig).orbs[i].level;
  const school = (rig) => rig.scene.children.find((o) => o.name === 'reef-school');
  it('the three lantern corals are dark from the glimpse on (the story had lit them), light again when the job is left', () => {
    const rig = reefRig(lan);
    rig.frames(60);
    for (let i = 0; i < 3; i++) expect(level(rig, i), `lantern ${i}`).toBeLessThan(0.05);
    rig.job.dispose();
    rig.frames(60);
    for (let i = 0; i < 3; i++) expect(level(rig, i), `lantern ${i}`).toBeGreaterThan(0.9);
    rig.life.dispose();
  });
  it('without the job the lanterns are lit (step 7: the story has lit them): the job changes nothing it does not own', () => {
    const rig = reefRig(null, { jobActive: false });
    rig.frames(60);
    for (let i = 0; i < 3; i++) expect(rig.life.house.orbs[i].level).toBeGreaterThan(0.9);
    rig.life.dispose();
  });
  it('steps 1 and 2: the school sleeps dim in the cave and brightens as she comes in', () => {
    const rig = reefRig(lan);
    rig.frames(3);
    let s = school(rig);
    expect(s).toBeTruthy();
    expect(Math.hypot(s.position.x - R.SCHOOL_START.x, s.position.z - R.SCHOOL_START.z)).toBeLessThan(0.5);
    rig.put(-20, -30); rig.frames(5);
    const far = s.children[0].material.color.r;
    expect(far).toBeLessThan(0.65);
    rig.put(R.CAVE_BACK.x + 2.5, R.CAVE_BACK.z); rig.frames(5);
    s = school(rig); // (the step changed: the next step's school lies in the same spot)
    expect(s.children[0].material.color.r).toBeGreaterThan(far + 0.25);
    expect(s.position.y - P.reefY(s.position.x, s.position.z)).toBeGreaterThan(1); // it floats above the sand where she can see it
    rig.dispose();
  });
  it('step 3: the awake school follows her, bright, out of the cave and through the Deep to the lanterns', () => {
    const rig = reefRig(lan);
    rig.credit(0); rig.credit(1); rig.frames(4);
    expect(rig.job.run.index).toBe(2);
    rig.put(R.CAVE_BACK.x + 1, R.CAVE_BACK.z); rig.frames(5);
    const s = school(rig);
    expect(s.children[0].material.color.r).toBeGreaterThan(0.9);
    const route = [{ x: -36, z: -37 }, { x: -28, z: -22 }, { x: -12, z: -22 }, { x: 5, z: -20 }, { x: 14, z: -17 }];
    for (const p of route) rig.walk(p, { speed: 1.5, secs: 40, stop: () => rig.job.run.index === 3 });
    rig.walk({ x: R.LANTERN_MID.x + 1.5, z: R.LANTERN_MID.z + 1 }, { speed: 1.2, secs: 40, stop: () => rig.job.run.index === 3 });
    expect(rig.job.run.index).toBe(3);
    expect(errors(rig)).toEqual([]);
    rig.dispose();
  });
  it('step 4: the lanterns show the order, light as she touches them right, and dim for a wrong one; the whole order lights the corals and starts the parade', () => {
    const rig = reefRig(lan);
    const seed = jobSeed(lan, undefined, 3); // the rig's visits (3) are the recipe's walk count, as planJob hands it
    const recipe = { ...lan, visits: 3 };
    rig.dispose();
    const rig2 = reefRig(recipe);
    const order = lan.resolve(seed).steps[3].order;
    for (let i = 0; i < 3; i++) rig2.credit(i);
    rig2.frames(3);
    expect(rig2.job.run.index).toBe(3);
    expect(rig2.job.recipe.steps[3].order).toEqual(order);
    // the pattern plays: each lantern in the order glows in turn while the others stay dark
    const glowed = [];
    for (let i = 0; i < 60; i++) {
      rig2.frames(1);
      const lit = [0, 1, 2].filter((n) => rig2.hooks.lanterns[n] === 1);
      if (lit.length === 1 && glowed.at(-1) !== lit[0]) glowed.push(lit[0]);
      if (rig2.job.recipe && glowed.length >= 4) break;
    }
    expect(glowed.slice(0, 4)).toEqual(order);
    rig2.frames(15); // ... and the pattern is done: play
    // touch the first right, then a wrong one: all dim, and the order shows again
    const at = (n) => R.LANTERNS[n];
    const touch = (n) => { rig2.put(at(n).x + 1.2, at(n).z + 0.5); rig2.frames(8); };
    touch(order[0]);
    expect(rig2.hooks.lanterns[order[0]]).toBe(1);
    const wrong = [0, 1, 2].find((n) => n !== order[1] && n !== order[0]);
    touch(wrong);
    rig2.frames(2);
    expect(rig2.hooks.lanterns.every((v) => v === 0)).toBe(true);
    rig2.frames(40);
    // the whole order, right
    let tries = 0;
    while (rig2.job.active && tries++ < 12) {
      rig2.frames(50); // the pattern shows again (about 4 s) and then it is her turn
      for (const n of order) { if (!rig2.job.active) break; touch(n); }
    }
    expect(rig2.job.done).toBe(true);
    rig2.frames(3);
    expect(house(rig2).paradeOn(), 'the parade is on').toBe(true);
    for (let i = 0; i < 3; i++) expect(level(rig2, i), `lantern ${i}`).toBeGreaterThan(0.5); // lit
    // played 2.5 times faster: over in 8 s, not 20
    rig2.frames(95);
    expect(house(rig2).paradeOn()).toBe(false);
    expect(errors(rig2)).toEqual([]);
    rig2.dispose();
  });
  it('with the cue marks on (the default) step 4 puts a halo and a column on each coral and lights them, drawn with the walk\'s own three.js set', () => {
    setCuesForced(true);
    const rig = reefRig(lan);
    for (let i = 0; i < 3; i++) rig.credit(i);
    // each coral's two marks by their vertex counts (other marks stand there too): the halo's 32 triangles and the column's 8
    const marks = () => R.LANTERNS.map((p) => rig.scene.children.filter((o) => o.isMesh && o.position.x === p.x && o.position.z === p.z).map((o) => o.geometry.attributes.position.count).filter((n) => n === 96 || n === 24).sort((a, b) => a - b));
    const lit = new Set();
    for (let f = 0; f < 60; f++) { rig.frames(1); rig.hooks.lanterns.forEach((v, i) => { if (v === 1) lit.add(i); }); }
    expect(errors(rig)).toEqual([]);
    expect(marks()).toEqual([[24, 96], [24, 96], [24, 96]]);
    expect(lit.size).toBe(3);
    rig.dispose();
    expect(marks()).toEqual([[], [], []]);
  });
  it('the parade at a normal speed is untouched: 20 s, no job (the story\'s own replay)', () => {
    const rig = reefRig(null, { jobActive: false });
    expect(rig.life.house.start({ own: true })).toBe(true);
    rig.frames(150);
    expect(rig.life.house.paradeOn()).toBe(true);
    rig.frames(60);
    expect(rig.life.house.paradeOn()).toBe(false);
    rig.life.dispose();
  });
  it('the parade a job starts says nothing and pays nothing (a replay), and a started one is not restarted', () => {
    const rig = reefRig(null, { jobActive: true });
    const before = awards.length;
    expect(rig.hooks.parade(2.5)).toBe(true);
    expect(rig.hooks.parade(2.5)).toBe(false);
    rig.frames(120);
    expect(awards.length).toBe(before);
    rig.life.dispose();
  });
});

describe('the first view looks at the first cue (the arch ahead would hide it)', () => {
  const cueOf = { 'reef-hatchling': R.SELA_HOME, 'reef-camera': R.MOUTH, 'reef-lanterns': R.CAVE_GLOW };
  it('on a job walk the job sets the player\'s view heading toward the first cue, once, at the start; the Reef\'s own heading is left alone without a job', () => {
    for (const recipe of RECIPES) {
      const seen = [];
      const viewYaw = { get: () => 0, set: (v) => seen.push(v) };
      const rig = reefRig(recipe, { viewYaw });
      expect(seen, recipe.id).toHaveLength(1);
      const cue = recipe.cast.find((a) => a.type === 'reef-look').at;
      const want = Math.atan2(-(cue.x - 0), -(cue.z - 0)) + (recipe.cast.find((a) => a.type === 'reef-look').turn * Math.PI) / 180; // (the rig's cat stands at the origin when the job starts; the walk's, at the spawn)
      expect(seen[0]).toBeCloseTo(want, 6);
      rig.frames(20);
      expect(seen, recipe.id).toHaveLength(1);
      rig.dispose();
    }
    const seen = [];
    const rig = reefRig(null, { jobActive: false, viewYaw: { get: () => 0, set: (v) => seen.push(v) } });
    rig.frames(20);
    expect(seen).toEqual([]);
    rig.life.dispose();
  });
});

describe('the first steps lead the eye (the runner pattern)', () => {
  it('R3: one glowing fish swims out beside the arch, pauses in view, then leads toward the Glow Cave, waits for a cat far behind, and is gone in the cave', () => {
    const rig = reefRig(byId['reef-lanterns']);
    const fish = () => rig.scene.children.find((o) => o.name === 'reef-lure');
    rig.frames(1);
    const f = fish();
    expect(Math.hypot(f.position.x - R.LURE_ROUTE[0].x, f.position.z - R.LURE_ROUTE[0].z)).toBeLessThan(0.5);
    expect(Math.hypot(R.LURE_ROUTE[0].x - R.SPAWN.x, R.LURE_ROUTE[0].z - R.SPAWN.z)).toBeLessThan(6); // by the spawn
    rig.put(0, 36); rig.frames(80); // glimpse time over; it moves out and pauses at the second point
    const pauseAt = { x: f.position.x, z: f.position.z };
    expect(Math.hypot(pauseAt.x - R.LURE_ROUTE[1].x, pauseAt.z - R.LURE_ROUTE[1].z)).toBeLessThan(3);
    rig.frames(150); // she stays at the spawn: after the pause it goes on until she is 14 m behind, then waits
    const wait1 = { x: f.position.x, z: f.position.z }; rig.frames(50);
    expect(Math.hypot(f.position.x - wait1.x, f.position.z - wait1.z)).toBeLessThan(0.01);
    expect(Math.hypot(wait1.x - 0, wait1.z - 36)).toBeLessThan(20);
    // she follows: it reaches the cave and vanishes
    for (const p of [{ x: -8, z: 22 }, { x: -22, z: 4 }, { x: -32, z: -16 }, { x: -38, z: -30 }, { x: -40, z: -36 }]) rig.walk(p, { speed: 2.5, secs: 60, stop: () => !fish()?.visible });
    rig.frames(30);
    expect(fish() ? fish().visible : false).toBe(false);
    expect(errors(rig)).toEqual([]);
    rig.dispose();
  });
  it('R2: the divers hover above the spawn court first and a trail of bubbles runs from there to the den, one draw', () => {
    const rig = reefRig(byId['reef-camera']);
    rig.frames(30);
    const pts = rig.scene.children.find((o) => o.name === 'reef-trail');
    expect(pts).toBeTruthy();
    const a = pts.geometry.attributes.position.array;
    expect(Math.hypot(a[0] - R.TRAIL_FROM.x, a[2] - R.TRAIL_FROM.z)).toBeLessThan(6);
    expect(Math.hypot(a[45] - R.MOUTH.x, a[47] - R.MOUTH.z)).toBeLessThan(8);
    rig.dispose();
    expect(rig.scene.children.some((o) => !rig.before.has(o))).toBe(false);
  });
});
