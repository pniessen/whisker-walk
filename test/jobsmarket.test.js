import './helpers/jobtools.js';
// Place jobs, the Market Square (area-jobs): market-cheese, "A cheese rolled off the cheese stall, and it is still rolling!".
// The recipe is good for every seed; every point is reachable on foot from the spawn and the rolling cheese's and the seller's ways are clear; the sneak has a fair route for every
// rhythm and is a real sneak; the words and the ending hold; the budget holds; the seller waits, then leads; the rolling cheese spins, bumps the fountain and waits for her.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';

const P = await import('../src/world/marketplan.js');
const D = await import('../src/jobs/places/marketdata.js');
const { RECIPES } = await import('../src/jobs/places/market.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { isWalkableAt } = await import('../src/player.js');

const area = P.marketArea();
const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const CAT_RADIUS = 0.35;
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = floodFrom(area, area.spawn, (x, z) => x >= P.MARKET_BOUNDS.minX && x <= P.MARKET_BOUNDS.maxX && z >= P.MARKET_BOUNDS.minZ && z <= P.MARKET_BOUNDS.maxZ && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS));
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const same = (a, b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
const [LISTEN, FOLLOW, SNEAK, CARRY] = JOB.steps;
const CHEESE = P.stallById('cheese');
// the solids a person or a rolling cheese must keep off (the fountain is the cheese's to bump, so it is measured by its basin instead)
const solids = area.colliders.filter((c) => !(c.x === P.FOUNTAIN.x && c.z === P.FOUNTAIN.z));
const clear = (a, b, margin, test = (x, z) => solids.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + margin) && Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) >= P.FOUNTAIN.r + margin) => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
  for (let i = 0; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (!test(x, z)) return `${x.toFixed(1)},${z.toFixed(1)}`; }
  return null;
};

describe('the Market job: the recipe', () => {
  it('is one job, in the Market, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['market-cheese']);
    expect(JOB.place).toBe('market');
    expect(RECIPES_BY_PLACE.market).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.market).toBe('function');
    expect(JOB_PLACES).toContain('market');
    expect(devRecipe('?jobs=1&jobdev=market-cheese')).toBe(JOB);
    expect(planJob('market', { search: '' })?.id).toBe('market-cheese');
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, follow, sneak, carry (a cheese)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'sneak', 'carry']);
    expect(CARRY.itemKind).toBe('cheese');
    expect(ITEM_KINDS).toContain('cheese');
    expect(CARRY.item).toBe('market-cheese');
    expect(CARRY.autoDrop).toBe(true);
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar, stair glow or light pool: the seller, the rolling cheese and the stray are the cues', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const f of ['shaft', 'stairglow', 'lightpool']) expect(fx).not.toContain(f);
    for (const s of JOB.steps) { expect(s.beacon.shaft).toBeUndefined(); expect(s.beacon.pools).toBeUndefined(); }
  });
  it('the seller, his cheese and the stray are in the cast, from the glimpse to the ending', () => {
    expect(JOB.cast.map((c) => c.who)).toEqual(['seller', 'cheese', 'stray']);
    expect(JOB.cast.map((c) => c.type)).toEqual(['market-seller', 'market-cheese', 'market-stray']);
  });
  it('the glimpse ends on the cheese stall\'s counter', () => {
    const last = JOB.glimpse.at(-1);
    expect(Math.hypot(last.lookX - CHEESE.at.x, last.lookZ - CHEESE.at.z)).toBeLessThan(2);
  });
});

describe('the Market job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/cheese/);
    expect(jobText(JOB, 'finish')).toMatch(/nibble/);
  });
  it('the cheese has a name for the E prompt', () => { expect(LINES['job.item.cheese']).toBe('cheese'); });
});

describe('the Market job: where things are', () => {
  it('the spawn, the fountain, the cheese stall\'s counter and keeper, and the fish stall\'s crate stack match the Market itself', () => {
    expect(area.spawn).toMatchObject(D.SPAWN);
    expect(D.FOUNTAIN).toMatchObject({ x: P.FOUNTAIN.x, z: P.FOUNTAIN.z, r: P.FOUNTAIN.r });
    same(D.COUNTER_AT, CHEESE.at);
    expect(D.COUNTER_Y).toBe(0.9);
    const crates = P.CLIMB_STACKS.find((c) => c.stall === 'fish');
    same(D.STACK, crates);
    // the cheese seller stands where the keeper's place is: just in front of the counter, to its left
    expect(Math.hypot(D.SELLER_HOME.x - CHEESE.keeper.x, D.SELLER_HOME.z - CHEESE.keeper.z)).toBeLessThan(4);
    expect(P.toStall(CHEESE, D.SELLER_HOME.x, D.SELLER_HOME.z).lz).toBeGreaterThan(CHEESE.d / 2);
    expect(P.toStall(CHEESE, D.DELIVER.x, D.DELIVER.z).lz).toBeGreaterThan(CHEESE.d / 2); // delivered at the counter's front
    expect(Math.hypot(D.DELIVER.x - CHEESE.at.x, D.DELIVER.z - CHEESE.at.z)).toBeLessThan(3.5);
    expect(Math.hypot(D.DELIVER.x - D.SELLER_HOME.x, D.DELIVER.z - D.SELLER_HOME.z)).toBeLessThan(D.DELIVER.r + 0.5); // he stands at the delivery
  });
  it('the cheese seller waits in plain view of the spawn: 5 to 10 m up the square, within 25 degrees of straight ahead, with his cheese at his feet', () => {
    const dx = D.SELLER_START.x - D.SPAWN.x, dz = D.SELLER_START.z - D.SPAWN.z, d = Math.hypot(dx, dz);
    expect(d).toBeGreaterThanOrEqual(5); expect(d).toBeLessThanOrEqual(10);
    expect(Math.abs(Math.atan2(dx, -dz))).toBeLessThan((25 * Math.PI) / 180);
    expect(near(D.SELLER_START, 0.3)).toBe(true);
    expect(Math.hypot(D.CHEESE_START.x - D.SELLER_START.x, D.CHEESE_START.z - D.SELLER_START.z)).toBeLessThan(2);
    expect(JOB.cast[0].at).toEqual({ x: D.SELLER_START.x, z: D.SELLER_START.z });
    expect(JOB.cast[1].at).toEqual({ x: D.CHEESE_START.x, z: D.CHEESE_START.z });
  });
  it('the cheese rolls from the seller to the first roll point, then the path ends where the step 2 where and the sneak\'s cheese are', () => {
    same(FOLLOW.mover.path[0], D.ROLL[0]);
    same(FOLLOW.where, D.CHEESE_REST);
    same(SNEAK.where, D.CHEESE_REST);
    same(CARRY.itemAt, D.CHEESE_REST);
    expect(FOLLOW.mover.path).toHaveLength(D.ROLL.length);
    expect(FOLLOW.mover.path.filter((p) => p.stop)).toHaveLength(1); // the one stop is the bump at the fountain
  });
  it('the cheese bumps the fountain\'s basin: the stop is on its rim, and every roll point keeps clear of the basin and of every solid', () => {
    const bump = D.ROLL.find((p) => p.stop);
    expect(Math.hypot(bump.x - P.FOUNTAIN.x, bump.z - P.FOUNTAIN.z)).toBeLessThan(P.FOUNTAIN.r + D.CHEESE_R + 0.4);
    expect(Math.hypot(bump.x - P.FOUNTAIN.x, bump.z - P.FOUNTAIN.z)).toBeGreaterThanOrEqual(P.FOUNTAIN.r + D.CHEESE_R - 0.01);
    const way = [D.CHEESE_START, ...D.ROLL];
    for (let i = 1; i < way.length; i++) expect(clear(way[i - 1], way[i], D.CHEESE_R - 0.01), `leg ${i}`).toBeNull();
  });
  it('the seller\'s ways (out to the cobbles north of the fountain, then home ahead of her) are clear of every solid and the basin', () => {
    const meet = [D.SELLER_START, ...D.SELLER_MEET_ROUTE];
    for (let i = 1; i < meet.length; i++) expect(clear(meet[i - 1], meet[i], 0.3), `meet leg ${i}`).toBeNull();
    expect(clear(D.SELLER_MEET, D.SELLER_HOME, 0.3), 'lead leg').toBeNull();
    same(D.SELLER_MEET, D.SELLER_MEET_ROUTE.at(-1));
  });
  it('every where, item, retry and stop is on ground she can reach from the spawn on foot', () => {
    const pts = [['seller', D.SELLER_START, 0.3], ['step 1', LISTEN.where, 0.5], ['cheese rest', D.CHEESE_REST, 0.5], ['stray', D.STRAY_AT, 0.5], ['sneak retry', SNEAK.retry, 0.3], ['seller meet', D.SELLER_MEET, 0.3],
      ['delivery', D.DELIVER, 0.5], ['seller home', D.SELLER_HOME, 0.3], ['follow retry', FOLLOW.retry, 0.3], ['sneak retry (where)', D.SNEAK_RETRY, 0.3]];
    for (const [label, p, slack] of pts) expect(near(p, slack + 0.1), label).toBe(true);
    for (const p of D.ROLL.slice(1)) expect(near(p, 0.9), JSON.stringify(p)).toBe(true); // the cat walks after the cheese, round the basin
  });
  it('the stray is the stray of the fish stall: a few metres from its north end, and a cat can stand beside the cheese', () => {
    const fish = P.stallById('fish');
    expect(Math.hypot(D.STRAY_AT.x - fish.at.x, D.STRAY_AT.z - fish.at.z)).toBeLessThan(6);
    expect(Math.hypot(D.STRAY_AT.x - D.CHEESE_REST.x, D.STRAY_AT.z - D.CHEESE_REST.z)).toBeGreaterThan(2);
    expect(walkable(D.CHEESE_REST.x, D.CHEESE_REST.z)).toBe(true);
  });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended', () => {
    for (let i = 1; i < JOB.steps.length; i++) {
      const a = JOB.steps[i - 1].where, b = JOB.steps[i].handoff;
      expect(Math.hypot(a.x - b.at.x, a.z - b.at.z)).toBeLessThanOrEqual(b.sound ? 45 : 30);
    }
  });
  it('there is no climb in this job: nothing needs a height', () => {
    for (const s of JOB.steps) expect(s.where.y).toBeUndefined();
  });
});

describe('the sneak: a fair route exists for every rhythm', () => {
  const w = SNEAK.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25; // a stalking cat at a metre a second, a quarter-second at a time (slower than the game's own stalk)
  const x0 = -20, x1 = -2, z0 = -12, z1 = 8;
  const nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL;
  const idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = walkable(px(i), pz(j)) ? 1 : 0;
  const mk = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });
  function route(seed, start) {
    const wt = mk(seed);
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((SNEAK.retry.x - x0) / CELL), Math.round((SNEAK.retry.z - z0) / CELL))] = 1;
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
          if (Math.hypot(px(a) - SNEAK.where.x, pz(b) - SNEAK.where.z) <= SNEAK.where.r) return true;
        }
      }
      if (!any) return false;
      front = next;
    }
    return false;
  }
  it('from the retry spot there is a stalking route to the cheese that is never in the cone (or is behind a hide), whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the cheese is seen in some phase', () => {
    let seen = 0;
    for (let start = 0; start < 14; start += 0.5) {
      const wt = mk(1);
      for (let t = 0; t < start; t += DT) wt.tick(DT);
      const from = SNEAK.retry, to = SNEAK.where, len = Math.hypot(to.x - from.x, to.z - from.z);
      let spotted = false;
      for (let d = 0; d < len && !spotted; d += SPEED) {
        wt.tick(DT);
        spotted = wt.sees({ x: from.x + ((to.x - from.x) * d) / len, z: from.z + ((to.z - from.z) * d) / len, high: false, stalking: true });
      }
      if (spotted) seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('the retry spot is out of the stray\'s reach, and the rhythm is slow and readable: holds of 3 to 5 s, two looks (toward her, then away)', () => {
    expect(Math.hypot(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z)).toBeGreaterThan(w.depth);
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(2);
    expect(Math.abs(Math.abs(w.yaws[1] - w.yaws[0]) - Math.PI)).toBeLessThan(1e-9);
  });
  it('the hides are the fish stall\'s crate stack and its counter, between her and the stray, and the watcher is the cast\'s stray', () => {
    expect(w.hides[0]).toMatchObject({ x: D.STACK.x, z: D.STACK.z });
    for (const h of w.hides) expect(Math.hypot(h.x - w.at.x, h.z - w.at.z)).toBeLessThan(w.depth);
    expect(w.actor).toMatchObject({ type: 'market-ward', of: 'stray' });
    same(w.at, D.STRAY_AT);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extra = {}) {
  const r = makeRig(startJob, { dom, recipe: JOB, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.session.areaData = { jobFlags: { quiet: true, keeperAway: true } };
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
const cheeseOf = () => scene.getObjectByName('market-cheese');
const sellerOf = () => scene.getObjectByName('person-actor');

describe('the Market job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const sc = new THREE.Scene();
    const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, people: createPeopleKit, ground: { y: () => 0 } });
    expect(r.job).not.toBeNull();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      const c = census(sc);
      expect(c.cats).toBeLessThanOrEqual(2);
      expect(c.critters).toBeLessThanOrEqual(3);
      expect(c.people).toBeLessThanOrEqual(1);
      expect(draws(sc)).toBeLessThanOrEqual(60);
      expect(tris(sc)).toBeLessThanOrEqual(13000);
      expect(casters(sc)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(sc.children.length, 'left things in the scene').toBe(0);
  });
  it('from the first frame the seller, his cheese and the stray stand where the data says, the cheese a good size (a radius of 0.3 m)', () => {
    const r = rig();
    r.frames(2);
    same(sellerOf().position, D.SELLER_START);
    expect(Math.hypot(cheeseOf().position.x - D.CHEESE_START.x, cheeseOf().position.z - D.CHEESE_START.z)).toBeLessThan(0.5); // it has just started to roll
    const stray = scene.children.find((o) => o.userData?.breed);
    same(stray.position, D.STRAY_AT);
    expect(D.CHEESE_R).toBeGreaterThanOrEqual(0.25);
    const box = new THREE.Box3().setFromObject(cheeseOf());
    expect(box.max.y - box.min.y).toBeGreaterThan(0.5); // a wheel on its edge, standing about 2 R tall
    expect(box.max.y - box.min.y).toBeLessThan(0.9);
    r.job.dispose();
  });
});

describe('the Market job: the cheese rolls', () => {
  it('on the first step it rolls from the seller\'s feet to the first roll point, spinning as it goes, and the seller waves', () => {
    const r = rig();
    r.frames(2);
    const wheel = cheeseOf().children[0].children[0];
    const turned0 = wheel.rotation.x;
    r.frames(70);
    same(cheeseOf().position, D.ROLL[0]);
    expect(wheel.rotation.x).toBeLessThan(turned0 - 3); // it turned: 4+ m at 0.3 m radius is 14 radians
    r.job.dispose();
  });
  it('it turns to face the way it rolls', () => {
    const r = rig();
    r.frames(4);
    const c = cheeseOf();
    const heading = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.rotation.y);
    expect(heading.z).toBeLessThan(-0.7); // north: toward the fountain
    r.job.dispose();
  });
  it('under the follow, it rolls on while she is near, waits when she falls back, and bumps the fountain with a hop', () => {
    const r = rig();
    r.frames(40);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    r.at(1.2, 0, 10); // near it
    let hop = 0, stopped = null;
    for (let i = 0; i < 400; i++) {
      const c = cheeseOf().position;
      r.at(c.x + 2, 0, c.z + 2.5); // she keeps up, 3 m behind
      r.frame(0.05);
      const p = cheeseOf().children[0].position.y;
      if (p > D.CHEESE_R + 0.05) hop++;
      if (Math.hypot(c.x - D.ROLL[1].x, c.z - D.ROLL[1].z) < 0.01 && !stopped) stopped = i;
    }
    expect(stopped, 'it reached the bump').not.toBeNull();
    expect(hop, 'it hopped at the basin').toBeGreaterThan(0);
    same(cheeseOf().position, D.CHEESE_REST);
    r.job.dispose();
  });
  it('where it comes to rest it bumps the fish stall too, and the stray steps up to it', () => {
    const r = rig();
    r.frames(40);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    r.at(1.2, 0, 10);
    const stray = scene.children.find((o) => o.userData?.breed);
    let bumped = 0, nearest = 99;
    for (let i = 0; i < 600; i++) {
      const c = cheeseOf().position;
      r.at(c.x + 2, 0, c.z + 2.5);
      r.frame(0.05);
      if (Math.hypot(c.x - D.CHEESE_REST.x, c.z - D.CHEESE_REST.z) < 0.5 && cheeseOf().children[0].position.y > D.CHEESE_R + 0.05) bumped++;
      if (Math.hypot(c.x - D.CHEESE_REST.x, c.z - D.CHEESE_REST.z) < 0.01) nearest = Math.min(nearest, Math.hypot(stray.position.x - c.x, stray.position.z - c.z));
    }
    expect(bumped, 'a bump at the stall').toBeGreaterThan(0);
    expect(nearest, 'the stray stepped up to the cheese').toBeLessThan(2);
    r.job.dispose();
  });
  it('it waits where it is while she stays far behind', () => {
    const r = rig();
    r.frames(40);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    r.at(0, 0, 20.5);
    r.frames(60);
    same(cheeseOf().position, D.ROLL[0]);
    r.job.dispose();
  });
});

describe('the Market job: the seller', () => {
  it('trots to the cobbles north of the fountain while she follows the cheese, then waits there waving', () => {
    const r = rig();
    r.frames(40);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    r.frames(260, 0.1);
    same(sellerOf().position, D.SELLER_MEET);
    r.job.dispose();
  });
  it('he stays at his meeting place until she has the cheese in her mouth, then walks home ahead of her, and waits whenever she is far behind', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(i === 0 ? 3 : 260); }
    same(sellerOf().position, D.SELLER_MEET);
    r.at(D.CHEESE_REST.x, 0, D.CHEESE_REST.z);
    r.frames(60);
    same(sellerOf().position, D.SELLER_MEET); // she has no cheese yet: he stays
    r.session.carry.mouth.held = { id: 'market-cheese', kind: 'cheese', job: true };
    r.frames(30);
    const was = sellerOf().position.clone();
    r.frames(10);
    expect(Math.hypot(sellerOf().position.x - was.x, sellerOf().position.z - was.z), 'she is far behind: he waits').toBeLessThan(0.01);
    expect(Math.hypot(was.x - D.SELLER_MEET.x, was.z - D.SELLER_MEET.z), 'he has gone a few steps').toBeGreaterThan(0.2);
    r.at(0, 0, -7.5); // she catches up
    r.frames(200);
    same(sellerOf().position, D.SELLER_HOME);
    r.job.dispose();
  });
});

describe('the Market job: the finish', () => {
  it('the scene runs about 2.5 seconds (1.5 reduced), with and without reduced motion, lets the keeper back, puts a cheese on the counter, and leaves nothing', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(i === 1 ? 260 : 3); }
      expect(r.session.areaData.jobFlags.keeperAway, 'the keeper stays out while the scene runs').toBe(true);
      let secs = 0, onCounter = false;
      while (secs < 6 && r.session.areaData.jobFlags.keeperAway) {
        r.frame(0.1); secs += 0.1;
        const c = cheeseOf();
        if (c && Math.hypot(c.position.x - D.COUNTER_AT.x, c.position.z - D.COUNTER_AT.z) < 0.05 && Math.abs(c.position.y - D.COUNTER_Y) < 0.01) onCounter = true;
      }
      expect(onCounter).toBe(true);
      expect(secs).toBeGreaterThanOrEqual(reducedMotion ? 1 : 2); expect(secs).toBeLessThanOrEqual(2.6); // (the engine ends a scene at 2.5 s, or 1.5 s reduced; the first 0.3 s ran before the count)
      r.frames(3);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      expect(r.items.take).toHaveBeenCalledWith('market-cheese');
      r.job.dispose();
      expect(scene.children.length, `reduced ${reducedMotion}`).toBe(0);
    }
  });
  it('the rolling cheese gives way to the carried one on the last step, and stays gone', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
    expect(cheeseOf().visible).toBe(false);
    r.job.dispose();
  });
});
