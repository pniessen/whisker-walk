import './helpers/jobtools.js';
// Place jobs, the Docks (task 20): D1 Old Salty's sardine, D2 The rat with the key, D3 The kitten on the roof.
// Every recipe is good; every point is reachable on foot from the spawn and every height is a real perch of a real chain; each sneak has a fair route;
// the words, the endings and the budgets hold; the dynamic parts (the key's drop, the kitten's descent, the barge ending) behave.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { canReach, climbBudget } from '../src/climbing.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument();
const { build } = await import('../src/world/docks.js');
const { RECIPES } = await import('../src/jobs/places/docks.js');
const D = await import('../src/jobs/places/docksdata.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { triangleCount } = await import('../src/jobs/places/docksprops.js');
const { createCatActor } = await import('../src/jobs/actors.js');
const { setCuesForced } = await import('../src/cues.js');

const area = build(new THREE.Scene());
const CAT_RADIUS = 0.35;
const CANAL_HALF = 3.5;
const decks = area.waters[0].decks;
const onDeck = (x, z) => decks.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ);
// the same rule the walk applies to a cat with no Sea Legs: out of every collider, in the bounds, and out of the canal except on a bridge
const walkable = (x, z) => x >= area.bounds.minX && x <= area.bounds.maxX && z >= area.bounds.minZ && z <= area.bounds.maxZ
  && [...area.colliders, ...D.YARD_COLLIDERS].every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) && (Math.abs(z) > CANAL_HALF || onDeck(x, z));
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);

const byId = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
const SEEDS = [1, 2, 3];

describe('the Docks jobs: the recipes', () => {
  it('there are three, in the Docks, with the places and ids the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['docks-sardine', 'docks-key', 'docks-kitten']);
    expect(RECIPES_BY_PLACE.docks).toBe(RECIPES);
    for (const r of RECIPES) expect(r.place).toBe('docks');
  });
  it('every recipe passes validateJob and has every hook (fx, actors, ending) it names', () => {
    for (const r of RECIPES) {
      expect(validateJob(r), r.id).toEqual([]);
      expect(checkRecipeHooks(r, SEEDS), r.id).toEqual([]);
      expect(ENDINGS[r.ending], `${r.id}: ending ${r.ending}`).toBeTypeOf('function');
      expect(r.steps.length).toBeGreaterThanOrEqual(3);
      expect(r.steps.length).toBeLessThanOrEqual(5);
    }
  });
  it('is the job the spec says, kind by kind', () => {
    expect(byId['docks-sardine'].steps.map((s) => s.kind)).toEqual(['listen', 'sneak', 'carry', 'carry']);
    expect(byId['docks-key'].steps.map((s) => s.kind)).toEqual(['listen', 'search', 'follow', 'hunt', 'carry']);
    expect(byId['docks-kitten'].steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'carry', 'carry']);
  });
  it('a step carries no words and says everything with a picture: stamp, handoff and beacon sight parts, a one-grapheme stamp, a kidSays that is never shown', () => {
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
  it('the carry items are kinds the engine can draw, and a step that follows a pick-up names the same item', () => {
    for (const r of RECIPES) for (const s of r.steps) if (s.kind === 'carry') expect(ITEM_KINDS).toContain(s.itemKind);
    const sardine = byId['docks-sardine'].steps, kitten = byId['docks-kitten'].steps;
    expect(sardine[2].item).toBe(sardine[3].item);
    expect(sardine[2].grab).toBe(true);
    expect(kitten[2].item).toBe(kitten[3].item);
    expect(kitten[2].grab).toBe(true);
    expect(byId['docks-key'].steps[4].itemKind).toBe('key');
  });
  it('the dev switch deals them by id', () => {
    for (const r of RECIPES) expect(devRecipe(`?jobs=1&jobdev=${r.id}`)).toBe(r);
    expect(planJob('docks', { search: '' })).toBeTruthy();
  });
});

describe('the Docks jobs: the words', () => {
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
  it('Old Salty is named, and Lord Lantern is not', () => {
    expect(jobText(byId['docks-sardine'], 'premise')).toMatch(/Old Salty/);
    for (const r of RECIPES) expect(JSON.stringify(r)).not.toMatch(/Lantern/);
  });
});

describe('the Docks jobs: every point is reachable on foot, every height is a perch of a chain', () => {
  const cuePoints = (r) => {
    const out = [];
    for (const [i, s] of r.steps.entries()) {
      const label = `${r.id} step ${i} (${s.kind})`;
      if (s.kind !== 'follow' && s.kind !== 'hunt' && s.kind !== 'lead') out.push([`${label} where`, s.where, 1.0 + (s.where.r > 3 ? 0 : 0)]);
      if (s.retry) out.push([`${label} retry`, s.retry, 0.3]);
      if (s.itemAt) out.push([`${label} itemAt`, s.itemAt, 0.3]);
      for (const [n, it] of (s.items ?? []).entries()) out.push([`${label} item ${n}`, it, 0.3]);
      if (s.mover?.path) for (const [n, p] of s.mover.path.entries()) out.push([`${label} path ${n}`, p, 1.2]); // a path the cat can walk beside
      if (s.mover?.spots) for (const [n, p] of s.mover.spots.entries()) out.push([`${label} spot ${n}`, p, 0.6]);
    }
    return out;
  };
  it('each where, retry, item and path point is on cobbles or a bridge the cat can reach from the spawn without swimming', () => {
    for (const r of RECIPES) for (const [label, p, slack] of cuePoints(r)) expect(near(p, slack + 0.1), label).toBe(true);
  });
  it('the retry spot is by the step it belongs to: a few metres from where it ends, or from where it starts (a follow sends her back to the creature)', () => {
    for (const r of RECIPES) {
      for (const s of r.steps) {
        if (!s.retry) continue;
        const start = s.mover?.path?.[0] ?? s.where;
        const d = Math.min(Math.hypot(s.retry.x - s.where.x, s.retry.z - s.where.z), Math.hypot(s.retry.x - start.x, s.retry.z - start.z));
        expect(d, `${r.id} ${s.kind}`).toBeLessThanOrEqual(8);
      }
    }
  });
  it('the catching ground of the hunt and the follow end are open', () => {
    for (const p of D.RAT_SPOTS) expect(near(p, 0.8)).toBe(true);
    for (const p of [D.CORNER, D.BARGE_QUAY, D.BOX_AT, D.MOTHER, D.FOOT, D.KITTEN_LAND]) expect(near(p, 0.8)).toBe(true);
    for (const h of D.HOLES) expect(near(h.spot, 0.5), JSON.stringify(h.spot)).toBe(true);
  });

  // every perch the cat can stand on with no skill (the gated ones need Sure Claws), and the hop count from the ground
  const budget = climbBudget({});
  const perches = area.perches.filter((p) => !p.requires);
  const groundCells = [];
  for (let x = area.bounds.minX; x <= area.bounds.maxX; x += 0.5) for (let z = area.bounds.minZ; z <= area.bounds.maxZ; z += 0.5) if (flood.reaches(x, z)) groundCells.push({ x, z });
  const hops = new Map();
  for (const p of perches) if (groundCells.some((g) => canReach(p, g, 0, budget))) hops.set(p, 1);
  for (let round = 1; round < 8; round++) {
    for (const p of perches) {
      if (hops.has(p)) continue;
      for (const [q, n] of hops) if (n === round && canReach(p, q, q.y, budget)) { hops.set(p, round + 1); break; }
    }
  }
  const perchAt = (x, y, z) => perches.find((p) => Math.hypot(p.x - x, p.z - z) < 0.3 && Math.abs(p.y - y) < 0.2);

  it('chain C: the crane cab is four hops up on the baseline climb, and the delivery height is the cab roof', () => {
    const cab = perchAt(D.CAB.x, D.CAB.y, D.CAB.z);
    expect(cab, 'the cab perch').toBeTruthy();
    expect(hops.get(cab)).toBe(4);
    const last = byId['docks-sardine'].steps[3];
    expect(last.where).toMatchObject({ x: D.CAB.x, y: D.CAB.y, z: D.CAB.z });
    for (const p of D.D1_PATH) expect(perchAt(p.x, p.y, p.z), JSON.stringify(p)).toBeTruthy();
  });
  it('chain A: the parapet is four hops up on the baseline climb (the roof tank would be a fifth)', () => {
    const parapet = perchAt(D.PARAPET.x, D.PARAPET.y, D.PARAPET.z);
    expect(parapet, 'the parapet perch').toBeTruthy();
    expect(hops.get(parapet)).toBe(4);
    expect(byId['docks-kitten'].steps[1].where).toMatchObject({ x: D.PARAPET.x, y: D.PARAPET.y, z: D.PARAPET.z });
    for (const p of D.KITTEN_ROUTE.slice(0, 2)) expect(perches.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.2 && Math.abs(q.y - p.y) < 0.6), `the kitten's route passes the ${p.y} m perch`).toBe(true);
    expect(near(D.KITTEN_LAND, 0.7)).toBe(true);
  });
  it('Old Salty and the kitten sit on a roof the climbing cat can reach, not on the cat\'s own spot', () => {
    expect(Math.hypot(D.SALTY.x - D.CAB.x, D.SALTY.z - D.CAB.z)).toBeGreaterThan(0.5);
    expect(Math.hypot(D.SALTY.x - D.CAB.x, D.SALTY.z - D.CAB.z)).toBeLessThan(1.1); // on the 2.2 m cab roof
    expect(Math.hypot(D.KITTEN_ROOF.x - D.PARAPET.x, D.KITTEN_ROOF.z - D.PARAPET.z)).toBeGreaterThan(1);
  });
  it('the cosy box and the barge delivery stand on the south quay, clear of the water', () => {
    for (const p of [D.BARGE_QUAY, D.BOX_AT]) { expect(walkable(p.x, p.z)).toBe(true); expect(Math.abs(p.z)).toBeGreaterThan(CANAL_HALF + 0.5); }
    // the barge is at (-14, 0); the door is on its cabin's south wall, 3 m from where the key is delivered
    expect(Math.hypot(D.BARGE_QUAY.x - -15.95, D.BARGE_QUAY.z - -1.13)).toBeLessThan(4);
  });
  it('the follow route runs from the alley over the plank bridge (x -24) to the container yard, and every leg is a walk', () => {
    const path = byId['docks-key'].steps[2].mover.path;
    expect(path.some((p) => Math.abs(p.x - -24) < 0.5 && Math.abs(p.z) < 5)).toBe(true);
    for (let i = 1; i < path.length; i++) expect(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z), `leg ${i}`).toBeLessThan(10);
    expect(path.at(-1)).toMatchObject(D.CORNER);
  });
});

describe('the sneak: a fair route exists for every rhythm', () => {
  const sneak = byId['docks-sardine'].steps[1];
  const w = sneak.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25; // a stalking cat at a metre a second, a quarter-second at a time (slower than the game's own stalk)
  const x0 = 1, x1 = 13, z0 = -36, z1 = -25;
  const nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL;
  const idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = walkable(px(i), pz(j)) ? 1 : 0;
  const mkWatcher = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });

  // from the retry spot at time `start` (the watcher's own clock), is there a way to the crate that is never seen? (unseen = not visible at any step)
  function route(seed, start) {
    const wt = mkWatcher(seed);
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((sneak.retry.x - x0) / CELL), Math.round((sneak.retry.z - z0) / CELL))] = 1;
    const r2 = sneak.where.r;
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
          if (wt.visible({ x: px(a), z: pz(b), high: false, stalking: true })) continue;
          next[idx(a, b)] = 1; any = true;
          if (Math.hypot(px(a) - sneak.where.x, pz(b) - sneak.where.z) <= r2) return true;
        }
      }
      if (!any) return false;
      front = next;
    }
    return false;
  }
  it('from the retry spot there is a stalking route to the crate that is never in the cone (or is behind a hide), whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the crate is seen in some phase (the hides and the rhythm matter)', () => {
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
  it('the rhythm is slow and readable: holds of 3 to 5 s, a 0.8 s chin-lift tell, two looks (the crate, then away)', () => {
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(2);
    const wt = mkWatcher(1);
    let tells = 0, was = false;
    for (let t = 0; t < 60; t += 0.05) { wt.tick(0.05); const tell = wt.state().telling; if (tell && !was) tells++; was = tell; }
    expect(tells).toBeGreaterThanOrEqual(6);
    expect(wt.tell).toBeCloseTo(0.8, 5);
  });
  it('the hides are in the yard, between the cat and the fishmonger, not behind him', () => {
    for (const h of w.hides) {
      expect(Math.hypot(h.x - w.at.x, h.z - w.at.z)).toBeLessThan(w.depth);
      expect(h.r).toBeGreaterThan(0.5);
    }
  });
});

// ---- the live part --------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

function rig(recipe, extra = {}) {
  const r = makeRig(startJob, { dom, recipe, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `${recipe.id} did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const census = (root) => {
  const c = { cats: 0, critters: 0, people: 0 };
  for (const o of root.children) {
    if (o.userData?.breed) c.cats++;
    else if (o.name?.startsWith('critter-')) c.critters++;
    else if (o.name === 'person-actor') c.people++;
  }
  return c;
};

describe('the Docks jobs: what is on screen at once (budgets)', () => {
  it('in every step, with its actors and props: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error', () => {
    for (const recipe of RECIPES) {
      const r = rig(recipe);
      r.frames(3);
      for (let i = 0; i < recipe.steps.length; i++) {
        r.frames(5);
        const c = census(scene);
        const label = `${recipe.id} step ${i}`;
        expect(c.cats, label).toBeLessThanOrEqual(2);
        expect(c.critters, label).toBeLessThanOrEqual(3);
        expect(c.people, label).toBeLessThanOrEqual(1);
        expect(draws(scene), label).toBeLessThanOrEqual(60);
        expect(tris(scene), label).toBeLessThanOrEqual(13000);
        expect(casters(scene), label).toBe(0);
        r.job.credit({ job: recipe.id, step: i });
        r.frames(2);
      }
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1]), recipe.id).toEqual([]);
      r.job.dispose();
      expect(scene.children.length, `${recipe.id} left things in the scene`).toBe(0);
    }
  });
  it('the heaviest step is measured (printed for the report)', () => {
    const rows = [];
    for (const recipe of RECIPES) {
      const r = rig(recipe);
      r.frames(3);
      for (let i = 0; i < recipe.steps.length; i++) {
        r.frames(5);
        const c = census(scene);
        rows.push(`${recipe.id}[${i}] cats ${c.cats} critters ${c.critters} people ${c.people} draws ${draws(scene)} tris ${Math.round(tris(scene))}`);
        r.job.credit({ job: recipe.id, step: i }); r.frames(2);
      }
      r.job.dispose();
    }
    expect(rows.length).toBe(13);
    process.env.DOCKS_BUDGET_ROWS = rows.join('\n');
  });
  it('every prop is small and lit: no prop over 1,200 triangles, none casts a shadow', () => {
    const P = {};
    return import('../src/jobs/places/docksprops.js').then((m) => {
      for (const [n, make] of Object.entries({ stack: m.buildCrateStack, barrow: m.buildBarrow, sardines: m.buildSardineCrate, hole: m.buildHole, can: m.buildCan, door: m.buildBargeDoor, box: m.buildCosyBox })) {
        const g = make();
        P[n] = triangleCount(g);
        expect(P[n], n).toBeLessThanOrEqual(1200);
        expect(casters(g), n).toBe(0);
      }
      expect(draws(m.buildGull().group) + 0).toBeLessThanOrEqual(3);
    });
  });
});

describe('the Docks jobs: played through (no text, no error, sound off)', () => {
  const playAll = (recipe, extra = {}) => {
    const r = rig(recipe, extra);
    r.frames(3);
    for (let i = 0; i < recipe.steps.length; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    return r;
  };
  it('each job runs to its ending and its finish with only the one finish line in the HUD', async () => {
    for (const recipe of RECIPES) {
      const r = playAll(recipe);
      expect(r.job.done).toBe(true);
      r.frames(60, 0.1);
      await new Promise((res) => setTimeout(res, 0));
      expect(r.hud.setHint).not.toHaveBeenCalled();
      expect(r.hud.setObjective).not.toHaveBeenCalled();
      expect(r.hud.guide).not.toHaveBeenCalled();
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1]), recipe.id).toEqual([]);
      r.job.dispose();
      expect(scene.children.length, recipe.id).toBe(0);
    }
  });
  it('and under reduced motion: a still pose, no error, nothing left behind', () => {
    for (const recipe of RECIPES) {
      const r = playAll(recipe, { reducedMotion: true });
      r.frames(30, 0.1);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1]), recipe.id).toEqual([]);
      r.job.dispose();
      expect(scene.children.length, recipe.id).toBe(0);
    }
  });
});

describe('D1: Old Salty and the fishmonger', () => {
  it('Old Salty is a big scruffy tom with a scratched face (the cat builder\'s ear nick), and he sits on the cab', () => {
    const r = rig(byId['docks-sardine']);
    r.frames(2);
    const cat = scene.children.find((o) => o.userData?.breed);
    expect(cat).toBeTruthy();
    expect(cat.position.y).toBeCloseTo(D.SALTY.y, 2);
    expect(Math.hypot(cat.position.x - D.SALTY.x, cat.position.z - D.SALTY.z)).toBeLessThan(0.01);
    const plain = createCatActor({}, { breed: 'mainecoon', coat: D.SALTY_COAT, at: D.SALTY });
    const nicked = createCatActor({}, { breed: 'mainecoon', coat: D.SALTY_COAT, scars: D.SALTY_SCARS, at: D.SALTY });
    expect(tris(nicked.group)).toBeGreaterThan(tris(plain.group));
    expect(nicked.group.scale.x).toBeGreaterThan(1.2); // big
    plain.dispose(); nicked.dispose();
    r.job.dispose();
  });
  it('the fishmonger is a person with a watcher, and he is there only on the sneak (and standing, back turned, while she grabs)', () => {
    const r = rig(byId['docks-sardine']);
    r.frames(2);
    expect(census(scene).people).toBe(0);
    r.job.credit({ job: 'docks-sardine', step: 0 }); r.frames(3);
    expect(census(scene).people).toBe(1);
    r.job.credit({ job: 'docks-sardine', step: 1 }); r.frames(3);
    expect(census(scene).people).toBe(1);
    r.job.credit({ job: 'docks-sardine', step: 2 }); r.frames(3);
    expect(census(scene).people).toBe(0);
    r.job.dispose();
  });
  it('the sardine lies by the crate and is picked up there, then goes down at the cab', () => {
    const r = rig(byId['docks-sardine']);
    r.frames(2);
    r.job.credit({ job: 'docks-sardine', step: 0 }); r.job.credit({ job: 'docks-sardine', step: 1 }); r.frames(2);
    const added = r.items.added.find((a) => a.id === 'docks-sardine');
    expect(added).toMatchObject({ kind: 'sardine' });
    expect(Math.hypot(added.x - D.SARDINE_CRATE.x, added.z - D.SARDINE_CRATE.z)).toBeLessThan(1.2);
    r.job.dispose();
  });
  it('the monger is dressed by hand with MONGER_DRESS in both spawn entries, and two builds compare equal', async () => {
    const { MONGER_DRESS } = await import('../src/jobs/places/docksacts.js');
    const sardine = byId['docks-sardine'];
    const step1 = sardine.steps[1];
    const step2 = sardine.steps[2];
    // the recipe names the monger only by who (its text, and so its JOBS_KEY, do not move); the look comes from the registry
    expect(step1.watcher.actor.dress).toBeUndefined();
    expect(step2.actors[0].dress).toBeUndefined();
    expect(step1.watcher.actor.who).toBe('monger');
    expect(step2.actors[0].who).toBe('monger');
    const { personDressOf } = await import('../src/jobs/kindslive.js');
    expect(personDressOf('monger')).toBe(MONGER_DRESS);
    const kit = createPeopleKit({ camera: new THREE.PerspectiveCamera(60, 1, 0.1, 200) });
    const { createPersonActor } = await import('../src/jobs/actors.js');
    const a1 = createPersonActor({ people: kit }, { kind: 'adult', dress: MONGER_DRESS, at: D.MONGER });
    const a2 = createPersonActor({ people: kit }, { kind: 'adult', dress: MONGER_DRESS, at: D.MONGER });
    expect(tris(a1.group)).toBe(tris(a2.group));
    a1.dispose(); a2.dispose(); kit.dispose();
  });
  it('under Reduced motion, the monger holds still', async () => {
    const { MONGER_DRESS } = await import('../src/jobs/places/docksacts.js');
    const kit = createPeopleKit({ camera: new THREE.PerspectiveCamera(60, 1, 0.1, 200), reducedMotion: true });
    const { createPersonActor } = await import('../src/jobs/actors.js');
    const a = createPersonActor({ people: kit, reducedMotion: true }, { kind: 'adult', dress: MONGER_DRESS, at: D.MONGER });
    const p0 = { x: a.group.position.x, y: a.group.position.y, z: a.group.position.z };
    for (let i = 0; i < 50; i++) a.update(0.05);
    const p1 = { x: a.group.position.x, y: a.group.position.y, z: a.group.position.z };
    expect(p0.x).toBe(p1.x);
    expect(p0.y).toBe(p1.y);
    expect(p0.z).toBe(p1.z);
    a.dispose(); kit.dispose();
  });
});

describe('D1: the yard props are solid while they are out', () => {
  it('their footprints join session.areaData.colliders for the steps that have them and leave with them, and leave room beside', () => {
    const colliders = [{ x: 0, z: 0, r: 1 }];
    const q = rig(byId['docks-sardine']);
    q.session.areaData = { colliders }; // set before the first frame: the first step enters then
    q.frames(3);
    q.job.credit({ job: 'docks-sardine', step: 0 }); q.frames(3);
    expect(colliders.length).toBe(1 + D.YARD_COLLIDERS.length);
    for (const c of D.YARD_COLLIDERS) expect(colliders.some((x) => x.x === c.x && x.z === c.z && x.r === c.r)).toBe(true);
    q.job.credit({ job: 'docks-sardine', step: 1 }); q.frames(3);
    expect(colliders.length).toBe(1 + D.YARD_COLLIDERS.length); // the next step puts the same props out again, once
    q.job.credit({ job: 'docks-sardine', step: 2 }); q.job.credit({ job: 'docks-sardine', step: 3 }); q.frames(3);
    q.job.dispose();
    expect(colliders).toEqual([{ x: 0, z: 0, r: 1 }]);
    // the cat can stand beside the stack inside the watcher's hide, and at the sardine crate's item and where radius
    const hide = byId['docks-sardine'].steps[1].watcher.hides[0];
    const w = byId['docks-sardine'].steps[1].watcher;
    const wt = createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed: 1 });
    const beside = { x: hide.x - 1.4, z: hide.z + 0.2 }; // right behind the stack, as the watcher sees it
    expect(walkable(beside.x, beside.z)).toBe(true);
    expect(wt.hidden({ ...beside, high: false, stalking: true })).toBe(true);
    expect(near(byId['docks-sardine'].steps[2].itemAt, 0.5)).toBe(true);
  });
});

describe('D2: the rat, the key and the barge', () => {
  it('step 2 has three holes with a rat each (two shy, the key rat peeks), and they pop up with a squeak', () => {
    const r = rig(byId['docks-key']);
    r.frames(2);
    r.job.credit({ job: 'docks-key', step: 0 }); r.frames(3);
    const rats = scene.children.filter((o) => o.name === 'critter-rat');
    expect(rats).toHaveLength(3);
    expect(census(scene).critters).toBe(3);
    r.at(D.HOLES[0].spot.x, 0, D.HOLES[0].spot.z);
    r.frames(40);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('the shy rat dives into its hole when the cat comes close and stays out of sight', () => {
    const r = rig(byId['docks-key']);
    r.frames(2);
    r.job.credit({ job: 'docks-key', step: 0 }); r.frames(3);
    const rat0 = scene.children.filter((o) => o.name === 'critter-rat').find((g) => Math.hypot(g.position.x - D.HOLES[0].x, g.position.z - D.HOLES[0].z) < 0.6);
    expect(rat0, 'a rat at hole 0').toBeTruthy();
    r.at(D.HOLES[0].spot.x, 0, D.HOLES[0].spot.z + 0.2); // within 1.9 m of its home
    r.frames(60);
    expect(rat0.visible).toBe(false);
    r.job.dispose();
  });
  it('the key drops where the rat was caught, the sparkle follows it, and then moves to the barge when the key is in her mouth', () => {
    const recipe = byId['docks-key'];
    const r = rig(recipe);
    r.frames(2);
    r.job.credit({ job: 'docks-key', step: 2 }); r.frames(4); // on the hunt
    expect(r.job.run.index).toBe(3);
    r.job.credit({ job: 'docks-key', step: 3 }); r.frames(4);
    expect(r.job.run.index).toBe(4);
    const placed = r.placed.filter((p) => p.id === 'docks-key');
    expect(placed.length).toBeGreaterThan(0);
    const last = placed.at(-1);
    expect(Math.hypot(last.x - D.CORNER.x, last.z - D.CORNER.z), 'near the corner where the hunt began').toBeLessThan(8);
    r.session.carry.mouth.held = { id: 'docks-key', job: true };
    r.frames(3);
    r.at(D.BARGE_QUAY.x, 0, D.BARGE_QUAY.z); r.frames(4);
    expect(r.job.done).toBe(true);
    r.job.dispose();
  });
  it('the barge ending opens the door, lights the lantern, shows a box on the quay for good and lets her sit in it', () => {
    const recipe = byId['docks-key'];
    const boxes = [];
    const r = rig(recipe);
    r.session.areaData = { boxes };
    for (let i = 0; i < recipe.steps.length; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    expect(r.job.done).toBe(true);
    r.frames(30, 0.1);
    expect(r.items.addHidden.mock.calls.some(([c]) => c.id === 'docks-cosy-box')).toBe(true);
    expect(r.items.showAt).toHaveBeenCalledWith('docks-cosy-box', D.BOX_AT.x, D.BOX_AT.z);
    expect(boxes).toEqual([{ x: D.BOX_AT.x, z: D.BOX_AT.z }]); // "if I fits I sits" counts it
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });

  // clarity pass (docks-key steps 4 and 5): what changes in view at the pounce, the key in her mouth, the door before the finish line
  const keyRig = (extra) => {
    const r = rig(byId['docks-key'], extra);
    const mesh = new THREE.Group();
    mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), new THREE.MeshBasicMaterial()));
    r.items.list = [{ id: 'docks-key', mesh }];
    scene.add(mesh);
    r.frames(2);
    r.job.credit({ job: 'docks-key', step: 2 }); r.frames(4);
    r.job.credit({ job: 'docks-key', step: 3 }); // the pounce
    return { r, mesh };
  };
  const hinge = () => scene.getObjectByName('docks-barge-hinge');
  it('after the pounce the key falls where the rat stood, bigger than life, and floats there shown; the rat scampers off', async () => {
    const { KEY_DROP } = await import('../src/jobs/places/docksacts.js');
    const { r, mesh } = keyRig();
    r.frame();
    expect(r.job.run.index).toBe(4);
    expect(mesh.visible).toBe(true);
    expect(mesh.scale.x).toBeCloseTo(KEY_DROP.big);
    expect(mesh.position.y, 'still falling from the rat\'s mouth').toBeGreaterThan(KEY_DROP.float + 0.3);
    const rat = scene.children.find((o) => o.name === 'critter-rat' && o.scale.x === 2);
    expect(rat, 'the rat that dropped it, big enough to see').toBeTruthy();
    const from = { x: rat.position.x, z: rat.position.z };
    r.frames(10);
    expect(mesh.position.y).toBeGreaterThan(KEY_DROP.float - 0.1);
    expect(mesh.position.y).toBeLessThan(KEY_DROP.float + 0.1);
    expect(Math.hypot(rat.position.x - from.x, rat.position.z - from.z), 'it scampers off').toBeGreaterThan(1);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('reduced motion still shows the key, big, but still: no fall, no spin, no bob', async () => {
    const { KEY_DROP } = await import('../src/jobs/places/docksacts.js');
    const { r, mesh } = keyRig({ reducedMotion: true });
    r.frame();
    const y = mesh.position.y, turn = mesh.rotation.y;
    expect(mesh.visible).toBe(true);
    expect(mesh.scale.x).toBeCloseTo(KEY_DROP.big);
    expect(y).toBeCloseTo(KEY_DROP.float);
    r.frames(12);
    expect(mesh.position.y).toBe(y);
    expect(mesh.rotation.y).toBe(turn);
    r.job.dispose();
  });
  it.each([['?cues=0', false], ['the cue language', true]])('with %s: the key in her mouth is back to its own size and carries the job glint with it', (_, cues) => {
    setCuesForced(cues);
    const { r, mesh } = keyRig();
    r.frames(8);
    r.session.carry.mouth.held = { id: 'docks-key', job: true };
    mesh.position.set(-24, 0.55, -6);
    r.at(-23.8, 0, -6);
    r.frames(6);
    expect(mesh.scale.x).toBe(1);
    // what rides on the key, as seen: the job sparkle's points (?cues=0), or a Twinkle (the cue language)
    const glints = () => {
      const at = [];
      scene.traverse((o) => {
        if (o.name === 'cue:twinkle' && o.visible) at.push(o.position);
        if (o.isPoints) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) at.push({ x: a.getX(i), y: a.getY(i), z: a.getZ(i) }); }
      });
      return at.some((p) => Math.hypot(p.x - mesh.position.x, p.z - mesh.position.z) < 0.6 && p.y > 0.2);
    };
    expect(glints(), 'twinkles ride on the carried key').toBe(true);
    mesh.position.set(-22, 0.55, -6);
    r.at(-21.8, 0, -6);
    r.frames(6);
    expect(glints(), 'and go where it goes').toBe(true);
    r.job.dispose();
    setCuesForced(null);
  });
  it('bringing the key, the barge door swings ajar on a lit doorway before she is there, and is open as the finish line shows', () => {
    const { r } = keyRig();
    r.frames(8);
    r.session.carry.mouth.held = { id: 'docks-key', job: true };
    r.at(D.CORNER.x, 0, D.CORNER.z); r.frames(4);
    expect(hinge().rotation.y, 'shut while she is far off').toBeCloseTo(Math.PI);
    r.at(-19.5, 0, -4.0); r.frames(12); // 4.6 m from the door, still outside the delivery circle
    expect(r.job.run.index).toBe(4);
    const ajar = hinge().rotation.y;
    expect(ajar, 'ajar').toBeLessThan(Math.PI - 0.5);
    const atToast = [];
    r.hud.toast.mockImplementation(() => { atToast.push(hinge()?.rotation.y); });
    r.at(D.BARGE_QUAY.x, 0, D.BARGE_QUAY.z); r.frames(2);
    expect(r.job.done).toBe(true);
    expect(atToast.length).toBeGreaterThan(0);
    expect(atToast[0], 'the ending swings on from where it was, never shut again at the finish line').toBeLessThanOrEqual(ajar + 1e-6);
    r.frames(16, 0.1);
    expect(hinge().rotation.y, 'wide open').toBeCloseTo(Math.PI - 1.7);
    r.job.dispose();
  });
  it('even a barge reached without the walk up (credited) is ajar as the finish line shows', () => {
    const recipe = byId['docks-key'];
    const r = rig(recipe);
    const atToast = [];
    r.hud.toast.mockImplementation(() => { atToast.push(hinge()?.rotation.y); });
    for (let i = 0; i < recipe.steps.length; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    expect(atToast[0]).toBeLessThan(Math.PI - 0.3);
    r.job.dispose();
  });
  it('the job itself is as it was: steps, ids, places, circles and words unchanged (pinned)', async () => {
    const { createHash } = await import('node:crypto');
    const recipe = byId['docks-key'];
    const pin = createHash('sha256').update(JSON.stringify(recipe)).digest('hex').slice(0, 12);
    expect(pin).toBe('ae6a134b66f4'); // (re-recorded 2026-12-10: the plain kidSays lines the owner asked for)
  });
});

describe('D3: the kitten', () => {
  const kittenRig = () => {
    const recipe = byId['docks-kitten'];
    const r = rig(recipe);
    const mesh = new THREE.Group();
    const item = { id: 'docks-kitten', mesh };
    r.session.carry.items.list = [item];
    return { r, mesh, recipe };
  };
  it('the kitten sits on the parapet; on step 3 it scrambles down by the fire escape and crates, and only then does the kitten to pick up show', () => {
    const { r, mesh } = kittenRig();
    r.frames(2);
    r.job.credit({ job: 'docks-kitten', step: 0 }); r.frames(3);
    expect(scene.children.find((o) => o.name === 'dock-kitten').position.y).toBeCloseTo(D.KITTEN_ROOF.y, 2);
    r.job.credit({ job: 'docks-kitten', step: 1 }); r.frames(2);
    const kit = scene.children.find((o) => o.name === 'dock-kitten'); // the next step's own kitten, redeclared at the same spot
    mesh.visible = true; // the carry system shows an item it has placed
    r.frames(3);
    expect(mesh.visible, 'hidden while the kitten is on its way').toBe(false);
    let low = Infinity;
    for (let i = 0; i < 120; i++) { r.frame(0.1); low = Math.min(low, kit.position.y); if (mesh.visible) break; }
    expect(low).toBeLessThan(0.3);
    expect(mesh.visible, 'shown once it has landed').toBe(true);
    expect(kit.visible).toBe(false);
    r.job.dispose();
  });
  it('clarity: the glimpse ends close in front of the mother cat; the kitten waits visible on its ledge before it starts down; the way home has rings and a pool of light on the mother', () => {
    const { r, recipe } = kittenRig();
    const last = recipe.glimpse.at(-1);
    expect(Math.hypot(last.lookX - D.MOTHER.x, last.lookZ - D.MOTHER.z)).toBeLessThan(1);
    expect(Math.hypot(last.x - D.MOTHER.x, last.z - D.MOTHER.z)).toBeLessThan(7);
    const home = recipe.steps[3].beacon;
    expect(home.ringAt).toMatchObject({ x: D.MOTHER_END.x, z: D.MOTHER_END.z });
    expect(home.pools[0]).toMatchObject({ x: D.MOTHER_END.x, z: D.MOTHER_END.z });
    r.frames(2);
    r.job.credit({ job: 'docks-kitten', step: 0 }); r.job.credit({ job: 'docks-kitten', step: 1 }); r.frames(3);
    const kit = scene.children.find((o) => o.name === 'dock-kitten');
    r.frame(0.5);
    expect(kit.visible).toBe(true);
    expect(kit.position.y, 'still on its ledge a moment after she arrives').toBeCloseTo(D.KITTEN_ROOF.y, 1);
    for (let i = 0; i < 60; i++) r.frame(0.1);
    expect(kit.position.y, 'then it scrambles down').toBeLessThan(D.KITTEN_ROOF.y - 0.5);
    r.job.dispose();
  });
  it('a kitten picked up early is never hidden or shown again by the actor', () => {
    const { r, mesh } = kittenRig();
    r.frames(2);
    r.job.credit({ job: 'docks-kitten', step: 0 }); r.job.credit({ job: 'docks-kitten', step: 1 }); r.frames(3);
    r.session.carry.mouth.held = { id: 'docks-kitten', job: true };
    mesh.visible = true;
    r.frames(60);
    expect(mesh.visible).toBe(true);
    r.job.dispose();
  });
  it('the quest-giving villager is walked off the crates for the job (her mesh only) and put back, E-prompt position and all, when the job is over or left', () => {
    const vg = new THREE.Group(); vg.userData.people = [{}]; vg.position.set(D.VILLAGER_HOME.x, 0, D.VILLAGER_HOME.z); scene.add(vg);
    const { r } = kittenRig();
    r.frames(400);
    expect(Math.hypot(vg.position.x - D.VILLAGER_AWAY.x, vg.position.z - D.VILLAGER_AWAY.z)).toBeLessThan(0.3);
    expect(vg.userData.jobHeld).toBe(true);
    r.job.dispose();
    expect(vg.position.x).toBe(D.VILLAGER_HOME.x); expect(vg.position.z).toBe(D.VILLAGER_HOME.z);
    expect(vg.userData.jobHeld).toBeUndefined();
  });
  it('the mother cat is in view at the start, walks partway toward the warehouse, runs to the bridge end when the kitten comes home, and the ending has the two cats', () => {
    const { r, recipe } = kittenRig();
    const mother = scene.children.find((o) => o.userData?.breed);
    expect(Math.hypot(mother.position.x - D.MOTHER.x, mother.position.z - D.MOTHER.z)).toBeLessThan(0.01); // built before the first frame
    expect(mother.scale.x).toBeGreaterThan(1.2); // big
    r.frames(120);
    expect(Math.hypot(mother.position.x - D.MOTHER_MID.x, mother.position.z - D.MOTHER_MID.z)).toBeLessThan(0.3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    r.frames(60);
    expect(Math.hypot(mother.position.x - D.MOTHER_END.x, mother.position.z - D.MOTHER_END.z)).toBeLessThan(0.3);
    r.job.credit({ job: recipe.id, step: 3 }); r.frames(3);
    expect(census(scene).cats).toBe(2);
    r.job.dispose();
  });
});

describe('the Docks jobs: nothing outside the jobs files was touched for them', () => {
  it('Lord Lantern keeps his odds: src/legendary.js is not mentioned by the Docks files', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['docks.js', 'docksacts.js', 'docksdata.js', 'docksprops.js']) {
      const src = readFileSync(new URL(`../src/jobs/places/${f}`, import.meta.url), 'utf8');
      expect(src).not.toMatch(/legendary/);
    }
  });
});

describe('the sight-cue pass', () => {
  it('the yard colliders are gone when the job is left in the middle of a step', () => {
    const colliders = [];
    const r = rig(byId['docks-sardine']);
    r.session.areaData = { colliders };
    r.frames(3);
    expect(colliders.length).toBe(D.YARD_COLLIDERS.length);
    r.job.dispose();
    expect(colliders).toEqual([]);
  });
  it('the key rat dashes from beside the spawn along the road and over the bridge to the alley, leaving dust, and is gone at the end', () => {
    const r = rig(byId['docks-key']);
    r.frames(2);
    const rat = scene.children.find((o) => o.name === 'critter-rat');
    expect(Math.hypot(rat.position.x - D.RUNNER_START.x, rat.position.z - D.RUNNER_START.z)).toBeLessThan(3);
    expect(Math.hypot(D.RUNNER_START.x - area.spawn.x, D.RUNNER_START.z - area.spawn.z)).toBeLessThan(15); // in view at the start
    r.frames(30);
    expect(rat.position.z).toBeGreaterThan(D.RUNNER_START.z); // already heading north along the road
    expect(scene.children.filter((o) => o.isMesh && o.material?.transparent && o.visible).length).toBeGreaterThan(1); // dust puffs
    r.frames(250);
    expect(rat.visible).toBe(false);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('the kitten stops halfway down and looks back up at the cat, and the cast actors an ending did not adopt leave cast.all', () => {
    const recipe = byId['docks-kitten'];
    const r = rig(recipe);
    r.session.carry.items.list = [{ id: 'docks-kitten', mesh: new THREE.Group() }];
    r.frames(2);
    r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(2);
    const kit = scene.children.find((o) => o.name === 'dock-kitten');
    let still = 0, was = kit.position.clone();
    for (let i = 0; i < 80; i++) { r.frame(0.1); if (kit.position.y > 1 && kit.position.distanceTo(was) < 1e-6) still++; was = kit.position.clone(); }
    expect(still).toBeGreaterThan(5); // paused on the crate top
    expect(kit.position.y).toBeLessThan(3);
    r.job.dispose();
  });
  it('every step of every job has a visible cue beyond a sparkle: a shaft, rings, a character act or a mover', () => {
    for (const r of RECIPES) {
      for (const [i, s] of r.steps.entries()) {
        const fx = [...(s.fx ?? []), ...(s.beacon.fx ?? []), ...(s.handoff.fx ?? [])];
        const visible = fx.includes('shaft') || fx.includes('callring') || fx.includes('docks-tell') || !!s.handoff.actor || !!s.mover;
        expect(visible, `${r.id} step ${i}`).toBe(true);
      }
    }
  });
});

describe('the blind-test pass', () => {
  it('the hide behind the crate stack really hides her from the fishmonger', () => {
    const w = byId['docks-sardine'].steps[1].watcher;
    const wt = createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed: 1 });
    expect(wt.hidden({ x: D.SAFE_SPOT.x, z: D.SAFE_SPOT.z, high: false, stalking: true })).toBe(true);
    expect(walkable(D.SAFE_SPOT.x, D.SAFE_SPOT.z)).toBe(true);
  });
  it('the key rat stops looking back at the alley mouth and at both ends of the plank bridge', () => {
    const path = byId['docks-key'].steps[2].mover.path;
    const stops = path.filter((p) => p.stop > 0);
    expect(stops.length).toBe(3);
    expect(stops.some((p) => Math.abs(p.x + 24) < 0.5 && p.z > 0)).toBe(true);
    expect(stops.some((p) => Math.abs(p.x + 24) < 0.5 && p.z < 0)).toBe(true);
  });
  it('the villager no longer stands at the warehouse crates, and both climbs and the key drop have their cues', () => {
    expect(area.critterSpawns.find((c) => c.type === 'villager')).toMatchObject({ x: 14, z: 7 }); // she is the first villager (the quest giver): never moved in the area
    expect(byId['docks-sardine'].steps[3].fx).toContain('stairglow');
    expect(byId['docks-kitten'].steps[1].fx).toContain('stairglow');
    expect(byId['docks-key'].steps[4].beacon.shaft).toHaveLength(2); // the key and the barge door
    expect(byId['docks-key'].steps[3].fx).toContain('lightpool');
  });
});
