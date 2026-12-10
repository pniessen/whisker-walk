import './helpers/jobtools.js';
// Place jobs, the Old House (area-jobs): house-toymouse, "Mochi lost her toy mouse, and she will not nap without it."
// The recipe is good; every point is reachable on foot from the spawn, up the real stairs (no skill needed), and Mochi's three ways are clear; the sneak has a fair route for every rhythm
// and is a real sneak; Mochi is the house's own kitten (adopted, put back, never a second one); the old dog watches, tells, turns; the words, the ending and the budget hold.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { floodFrom } from './helpers/flood.js';
import { houseFlood } from './helpers/houseflood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { readSource } from './helpers/readsrc.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';

const Plan = await import('../src/world/houseplan.js');
const { HOUSE_FINDS } = await import('../src/world/housethings.js');
const D = await import('../src/jobs/places/housedata.js');
const { RECIPES } = await import('../src/jobs/places/house.js');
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
const { createKittenEncounter } = await import('../src/kitten.js');

const area = Plan.houseArea();
const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = houseFlood(area, area.spawn, 0.5);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const same = (a, b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
const [LISTEN, REACH, GRAB, SNEAK, DELIVER] = JOB.steps;
const inRoom = (id, p) => { const r = Plan.HOUSE_ROOMS.find((q) => q.id === id); return p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ; };
const stair = (id) => Plan.HOUSE_STAIRS.find((s) => s.id === id);
// a point is clear of every solid by a kitten's body and a little more
const clearAt = (x, z, m = 0.2) => walkable(x, z) && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + m);
function leg(a, b, m = 0.2) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
  let px = a.x, pz = a.z;
  for (let i = 0; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
    if (!clearAt(x, z, m)) return `${x.toFixed(1)},${z.toFixed(1)} is blocked`;
    if (i > 0 && !area.ground.canStep(px, pz, x, z)) return `${x.toFixed(1)},${z.toFixed(1)} is a step she cannot take`;
    px = x; pz = z;
  }
  return null;
}
const wayClear = (pts, from = null) => { const all = from ? [from, ...pts] : pts; for (let i = 1; i < all.length; i++) { const e = leg(all[i - 1], all[i]); if (e) return `leg ${i}: ${e}`; } return null; };

describe('the House job: the recipe', () => {
  it('is one job, in the House, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['house-toymouse', 'house-robin', 'house-cheese']);
    expect(JOB.place).toBe('house');
    expect(RECIPES_BY_PLACE.house).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.house).toBe('function');
    expect(JOB_PLACES).toContain('house');
    expect(devRecipe('?jobs=1&jobdev=house-toymouse')).toBe(JOB);
    expect(RECIPES).toContain(planJob('house', { search: '' }));
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says (a listen, a climb, the mouse, a sneak past the old dog, the carry), and needs no skill', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'carry', 'sneak', 'carry']);
    expect(GRAB.itemKind).toBe('toymouse');
    expect(ITEM_KINDS).toContain('toymouse');
    expect(GRAB.grab).toBe(true);
    expect(DELIVER.item).toBe(GRAB.item);
    expect(DELIVER.autoDrop).toBe(true);
    expect(JOB.needs).toBeUndefined();
    expect(LINES['job.item.toymouse']).toBe('toy mouse');
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar, stair glow or light pool: Mochi, a squeak and the old dog are the cues', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const f of ['shaft', 'stairglow', 'lightpool']) expect(fx).not.toContain(f);
    for (const s of JOB.steps) { expect(s.beacon.shaft).toBeUndefined(); expect(s.beacon.pools).toBeUndefined(); expect(s.beacon.stairs).toBeUndefined(); }
  });
  it('Mochi and the old dog are in the cast, from the glimpse to the ending, and the glimpse ends on the rug', () => {
    expect(JOB.cast.map((c) => c.type)).toEqual(['house-mochi', 'house-dog']);
    const last = JOB.glimpse.at(-1);
    expect(Math.hypot(last.lookX - D.DOG_AT.x, last.lookZ - D.DOG_AT.z)).toBeLessThan(2.5);
  });
  it('clarity: the glimpse\'s last shot has Mochi in it (where she waits, and wherever she meets a cat that noticed her), with the old dog, over the hall wall', () => {
    const last = JOB.glimpse.at(-1), cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 300); // the walk's camera (main.js), at the pictures' 960 x 540
    cam.position.set(last.x, last.y, last.z); cam.lookAt(last.lookX, last.lookY, last.lookZ); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const seen = (p, y = 0.3) => { const v = new THREE.Vector3(p.x, y, p.z).project(cam); return Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.9 && v.z < 1; };
    const overWall = (p) => { const u = (4 - last.x) / (p.x - last.x); return last.x >= 4 || p.x <= 4 || last.y + (0.3 - last.y) * u > Plan.WALL_H + 0.2; }; // the hall-parlour wall (x 4)
    const home = JOB.cast.find((c) => c.who === 'mochi');
    expect(seen(home.at), 'her spawn').toBe(true);
    for (let a = 0; a < 12; a++) for (const r of [0.5, JOB.noticeR]) { // the cat noticed her standing anywhere in the notice circle
      const cat = { x: home.at.x + r * Math.cos((a * Math.PI) / 6), z: home.at.z + r * Math.sin((a * Math.PI) / 6) };
      const meet = D.meetSpot(cat, home.meet);
      expect(seen(meet), `meeting a cat at ${cat.x.toFixed(1)}, ${cat.z.toFixed(1)}`).toBe(true);
      expect(Math.hypot(meet.x - cat.x, meet.z - cat.z)).toBeCloseTo(D.MEET_GAP, 5); // in front of the cat, not on it
    }
    expect(seen(D.DOG_AT, 0.4)).toBe(true);
    expect(overWall(D.DOG_AT), 'the dog is seen over the wall').toBe(true);
    same(home.meet, D.STAIR_FOOT);
  });
  it('clarity: step 1 marks the landing with a column and leads motes up the stair toward the bedroom; step 2 leads them across it to the back stair', () => {
    const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.01;
    expect(LISTEN.fx).toEqual(expect.arrayContaining(['callring', 'spot', 'wisp']));
    expect(LISTEN.beacon.spot).toHaveLength(1);
    const col = LISTEN.beacon.spot[0];
    expect(near(col, D.LANDING) && col.y === D.LEVEL_Y.upstairs).toBe(true);
    expect(Math.hypot(col.x - LISTEN.where.x, col.z - LISTEN.where.z)).toBeLessThanOrEqual(LISTEN.where.r);
    const up = LISTEN.beacon.path;
    expect(near(up[0], D.STAIR_FOOT) && near(up[1], D.LANDING)).toBe(true);
    expect(near(up.at(-1), D.ROUTE_UP[1]), 'on toward the bedroom and the back stair (step 2\'s way)').toBe(true);
    expect(REACH.fx).toEqual(['callring', 'wisp']);
    const across = REACH.beacon.path;
    expect(near(across[0], D.LANDING)).toBe(true);
    expect(across.slice(1).map((p) => [p.x, p.z])).toEqual(D.ROUTE_UP.map((p) => [p.x, p.z]));
    for (const s of JOB.steps.slice(2)) expect(s.fx).toEqual(['callring']);
  });
  it('clarity: the steps are main\'s, byte for byte, but for the marks (fx, beacon.spot, beacon.path): ids, circles, words and positions', () => {
    const strip = (s) => { const { fx, ...rest } = s; const { spot, path, ...beacon } = s.beacon; return { ...rest, beacon }; };
    expect(createHash('sha256').update(JSON.stringify(JOB.steps.map(strip))).digest('hex').slice(0, 16)).toBe('6951d80adb43bd64');
  });
});

describe('the House job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
      expect(line).toMatch(/Mochi/);
    }
    expect(jobText(JOB, 'premise')).toMatch(/toy mouse/);
    expect(jobText(JOB, 'finish')).toMatch(/asleep/);
  });
});

describe('the House job: where things are', () => {
  it('the spawn, Mochi\'s circle, the old dog\'s rug and the old toys are the House\'s own', () => {
    expect(area.spawn).toMatchObject(D.SPAWN);
    same(D.KITTEN_HOME, Plan.HOUSE_KITTEN_HOME);
    const toys = HOUSE_FINDS.find((f) => f.id === 'toys');
    same(D.TOYS, toys);
    expect(Math.hypot(D.MOUSE_AT.x - toys.x, D.MOUSE_AT.z - toys.z)).toBeLessThan(1.2); // the mouse lies among the toys
    const src = readSource('src/world/housealive.js');
    const m = /const DX = ([\d.]+), DZ = ([\d.]+);/.exec(src.slice(src.indexOf('the old dog asleep')));
    expect(m, 'the dog block in housealive.js').not.toBeNull();
    same(D.DOG_AT, { x: Number(m[1]), z: Number(m[2]) });
  });
  it('the landing is the main stair\'s top, the attic is the attic, and Mochi\'s rest is on the parlour rug', () => {
    const main = stair('main'), back = stair('back');
    expect(D.STAIR_FOOT.x).toBeCloseTo(main.x0, 5);
    expect(D.STAIR_FOOT.z - main.z0).toBeLessThan(2); // in the hall, at the stair's foot (it rises north from z0)
    expect(D.STAIR_FOOT.z).toBeGreaterThan(main.z0);
    expect(inRoom('hall', D.STAIR_FOOT)).toBe(true);
    expect(inRoom('bedroom', D.LANDING)).toBe(true);
    expect(inRoom('bedroom', { x: D.ROUTE_UP[1].x, z: D.ROUTE_UP[1].z })).toBe(true);
    expect(Math.hypot(D.ROUTE_UP[1].x - back.x0, D.ROUTE_UP[1].z - back.z0)).toBeLessThan(3.5); // the back stair's foot is a few metres from the route's bend
    for (const p of [D.MOCHI_ATTIC, D.MOUSE_AT, D.ATTIC_WHERE, D.ATTIC_RETRY]) expect(inRoom('attic', p), JSON.stringify(p)).toBe(true);
    for (const p of [D.MOCHI_REST, D.DOG_AT, D.SNEAK_WHERE, D.DELIVER]) expect(inRoom('parlour', p), JSON.stringify(p)).toBe(true);
  });
  it('the heights are the plan\'s: the landing 2.4, the attic 4.2, the rug 0; the climb is the main stair then the back stair, plain stairs', () => {
    expect(area.ground.y(D.LANDING.x, D.LANDING.z)).toBeCloseTo(2.4, 5);
    expect(area.ground.y(D.MOCHI_ATTIC.x, D.MOCHI_ATTIC.z)).toBeCloseTo(4.2, 5);
    expect(area.ground.y(D.MOUSE_AT.x, D.MOUSE_AT.z)).toBeCloseTo(4.2, 5);
    expect(area.ground.y(D.MOCHI_REST.x, D.MOCHI_REST.z)).toBeCloseTo(0, 5);
    expect(REACH.where.y).toBe(Plan.HOUSE_LEVELS.find((l) => l.id === 'attic').y);
    expect(stair('main').rise ?? 2.4).toBeCloseTo(2.4, 5);
    expect(Plan.HOUSE_STAIRS.find((s) => s.id === 'back').from).toBe('upstairs');
    expect(Plan.HOUSE_STAIRS.find((s) => s.id === 'back').to).toBe('attic');
  });
  it('every where, retry, item and rest is reachable on foot from the spawn (the flood climbs only real stairs)', () => {
    const pts = [['landing', LISTEN.where], ['attic where', REACH.where], ['attic retry', REACH.retry], ['mochi attic', D.MOCHI_ATTIC], ['mouse', D.MOUSE_AT], ['grab where', GRAB.where],
      ['sneak where', SNEAK.where], ['sneak retry', SNEAK.retry], ['rest', D.MOCHI_REST], ['deliver', DELIVER.where], ['stair foot', D.STAIR_FOOT], ['spawn', D.SPAWN]];
    for (const [label, p] of pts) expect(near(p, 0.6), label).toBe(true);
    expect(flood.reachesWithin(D.ATTIC_WHERE.x, D.ATTIC_WHERE.z, 0.6)).toBe(true);
  });
  it('Mochi\'s three ways are clear of every solid and every step is one she can take: from her circle to the stair foot, up the stair, to the attic, and all the way back to the rug', () => {
    for (let a = 0; a < 12; a++) {
      const from = { x: D.KITTEN_HOME.x + 3 * Math.cos((a / 12) * Math.PI * 2), z: D.KITTEN_HOME.z + 3 * Math.sin((a / 12) * Math.PI * 2) };
      expect(leg(from, D.STAIR_FOOT, 0.15), `from circle ${a}`).toBeNull();
    }
    const run = (route) => route.map((_, i) => D.routeTarget(route, i)); // she runs a little to the cat's left: those are the points she really goes to
    expect(wayClear(D.ROUTE_STAIR)).toBeNull();
    expect(wayClear(D.ROUTE_UP, D.ROUTE_STAIR.at(-1))).toBeNull();
    expect(wayClear(D.ROUTE_DOWN, D.MOCHI_ATTIC)).toBeNull();
    for (const [name, route, from] of [['stair', D.ROUTE_STAIR, D.STAIR_FOOT], ['up', D.ROUTE_UP, D.ROUTE_STAIR.at(-1)], ['down', D.ROUTE_DOWN, D.MOCHI_ATTIC]]) {
      const pts = run(route);
      for (let i = 1; i < pts.length; i++) expect(leg(pts[i - 1], pts[i], 0.1), `${name} leg ${i} (offset)`).toBeNull();
      expect(leg(from, pts[0], 0.1), `${name} first leg (offset)`).toBeNull();
      same(pts.at(-1), route.at(-1)); // the last point is her own spot, exact
      expect(pts.some((q, i) => Math.hypot(q.x - route[i].x, q.z - route[i].z) > 0.3), `${name}: she runs to the side of her way`).toBe(true);
    }
    same(D.ROUTE_UP.at(-1), D.MOCHI_ATTIC);
    same(D.ROUTE_DOWN.at(-1), D.MOCHI_REST);
  });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended', () => {
    for (let i = 1; i < JOB.steps.length; i++) {
      const a = JOB.steps[i - 1].where, b = JOB.steps[i].handoff;
      expect(Math.hypot(a.x - b.at.x, a.z - b.at.z), `step ${i}`).toBeLessThanOrEqual(b.sound ? 45 : 30);
    }
  });
  it('the old dog lies where the world\'s dog lies, and the first picture has Mochi in view of the spawn', () => {
    same(JOB.cast[1].at, D.DOG_AT);
    expect(Math.hypot(D.KITTEN_HOME.x - D.SPAWN.x, D.KITTEN_HOME.z - D.SPAWN.z)).toBeLessThan(6); // her whole circle is within 5 m of the spawn
  });
});

describe('the sneak: a fair route exists for every rhythm', () => {
  const w = SNEAK.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25; // a stalking cat at a metre a second, a quarter-second at a time (slower than the game's own stalk)
  const x0 = 1, x1 = 12, z0 = 3, z1 = 12;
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
  it('from the retry spot there is a stalking route to Mochi that is never in the cone, whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at Mochi, stalking, is seen in some phase; walking, in every phase', () => {
    for (const stalking of [true, false]) {
      let seen = 0, phases = 0;
      for (let start = 0; start < 14; start += 0.5) {
        const wt = mk(1);
        for (let t = 0; t < start; t += DT) wt.tick(DT);
        const from = SNEAK.retry, to = SNEAK.where, len = Math.hypot(to.x - from.x, to.z - from.z);
        let spotted = false;
        for (let d = 0; d < len && !spotted; d += stalking ? SPEED : SPEED * 2.6) {
          wt.tick(DT);
          spotted = wt.sees({ x: from.x + ((to.x - from.x) * d) / len, z: from.z + ((to.z - from.z) * d) / len, high: false, stalking });
        }
        phases++;
        if (spotted) seen++;
      }
      if (stalking) expect(seen).toBeGreaterThan(0); else expect(seen, 'walking in the open is seen').toBeGreaterThan(phases * 0.5);
    }
  });
  it('the retry spot is out of the old dog\'s reach, the rhythm is slow and readable (holds of 3 to 5 s, two looks), and the watcher is the cast\'s dog', () => {
    expect(Math.hypot(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z)).toBeGreaterThan(w.depth);
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(2);
    expect(w.actor).toMatchObject({ type: 'house-ward', of: 'dog' });
    same(w.at, D.DOG_AT);
    // the stalking cat is only ever at risk in the last few metres: the end of the sneak is inside his stalking reach
    expect(Math.hypot(SNEAK.where.x - w.at.x, SNEAK.where.z - w.at.z)).toBeLessThan(w.depth * 0.6 - 0.5);
  });
  it('his two looks are west (along the rug, toward the hall door and Mochi) and north (away from them)', () => {
    expect(w.yaws[0]).toBeCloseTo(Math.atan2(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z), 0);
    expect(Math.abs(Math.atan2(Math.sin(w.yaws[1] - w.yaws[0]), Math.cos(w.yaws[1] - w.yaws[0])))).toBeCloseTo(Math.PI / 2, 5);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
const kittenGroup = (x = 1.5, z = 7.5) => { const g = new THREE.Group(); g.name = 'mochi-real'; g.position.set(x, 0, z); g.rotation.y = 0.7; return g; };
function rig(extra = {}, kitten = { group: kittenGroup() }) { // kitten 'none': the walk has not made her yet
  const r = makeRig(startJob, { dom, recipe: JOB, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.session.areaData = { jobFlags: { dog: { on: false, look: 0 } } };
  if (kitten !== 'none') r.session.kittenEnc = kitten;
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

describe('the House job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing of the job is left behind', () => {
    const sc = new THREE.Scene();
    const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, people: createPeopleKit, ground: { y: () => 0 } });
    r.session.kittenEnc = { group: null }; // no Mochi on this walk: a stand-in is drawn (the worst case for the count)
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
  it('the job never says anything: no toast, hint, objective or guide call from the first frame to the end', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(4); }
    expect(r.hudCalls() - r.hud.toast.mock.calls.length).toBe(0);
    r.job.dispose();
  });
});

describe('the House job: Mochi is the house\'s own kitten', () => {
  it('is found once the walk has made her (a moment after the job starts), adopted, and never doubled: no second Mochi is drawn', () => {
    const r = rig({}, 'none'); // the walk has not made her yet
    r.frames(5);
    expect(scene.children.filter((o) => o.name === 'Mochi' || o.userData?.breed)).toHaveLength(0);
    const real = kittenGroup();
    scene.add(real);
    r.session.kittenEnc = { group: real };
    r.frames(2);
    expect(real.userData.jobHeld).toBe(true);
    expect(scene.children.filter((o) => o.name === 'Mochi' || o.userData?.breed)).toHaveLength(0);
    r.job.dispose();
  });
  it('on a walk with no Mochi (a room, or before she comes home) a small calico stands in, and goes with the job', () => {
    const r = rig({}, { group: null });
    r.frames(3);
    const stand = scene.children.filter((o) => o.name === 'Mochi');
    expect(stand).toHaveLength(1);
    expect(stand[0].scale.x).toBeLessThan(0.7);
    r.job.dispose();
    expect(scene.children.filter((o) => o.name === 'Mochi')).toHaveLength(0);
  });
  it('the job lets go: her position, turn and hold come back as they were, when the job is left early or finished', () => {
    for (const finish of [false, true]) {
      const sc = new THREE.Scene();
      const real = kittenGroup(2.1, 8.3); sc.add(real);
      const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, people: createPeopleKit, ground: { y: () => 0 } });
      r.session.areaData = { jobFlags: { dog: { on: false, look: 0 } } };
      r.session.kittenEnc = { group: real };
      r.frames(3);
      r.job.credit({ job: JOB.id, step: 0 }); r.frames(60);
      expect(real.userData.jobHeld).toBe(true);
      if (finish) { for (let i = 1; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); } r.frames(40); }
      r.job.dispose();
      expect(real.userData.jobHeld, `finish ${finish}`).toBeUndefined();
      expect(real.position.x).toBeCloseTo(2.1, 5); expect(real.position.z).toBeCloseTo(8.3, 5); expect(real.rotation.y).toBeCloseTo(0.7, 5);
      expect(real.visible).toBe(true);
    }
  });
  it('kitten.js leaves a held kitten alone (her circle stops while the job has her) and takes her on from there after', () => {
    const scn = new THREE.Scene();
    const enc = createKittenEncounter(scn, { kind: 'home' }, { x: 0, z: 7.5 }, {});
    enc.update(0.5);
    const p = enc.group.position.clone();
    enc.group.userData.jobHeld = true;
    enc.update(1); enc.update(1);
    expect(enc.group.position.distanceTo(p)).toBe(0);
    enc.group.position.set(5, 0, 5);
    enc.update(1);
    expect(enc.group.position.x, 'held: nobody else places her').toBe(5);
    delete enc.group.userData.jobHeld;
    enc.update(1);
    expect(enc.group.position.x).not.toBe(5);
    enc.dispose();
  });
  it('clarity: when the job is noticed she trots from her circle to just in front of the cat, toward the stairs, before step 1 sends her up them', () => {
    const r = rig({}, 'none');
    r.at(0, 0, 8.9);
    const real = kittenGroup(-1.5, 8.6); scene.add(real);
    r.session.kittenEnc = { group: real };
    const meet = D.meetSpot({ x: 0, z: 8.9 }, D.STAIR_FOOT);
    for (let i = 0; i < 11; i++) r.frame(0.1); // under the hand-off's 1.2 s: the beacon has not sent her up the stair yet
    same(real.position, meet);
    expect(meet.z).toBeLessThan(8.9); // ahead of the cat, on the way to the stair foot
    r.job.dispose();
  });
  it('step 1: she mews, trots to the foot of the stair and up it to the landing, looking back for the cat; she waits when it is far behind', () => {
    const r = rig();
    const real = r.session.kittenEnc.group;
    r.frames(3);
    r.at(0, 0, 8.5);
    const way = [];
    for (let i = 0; i < 200; i++) { // the cat keeps 2.5 m behind her
      r.frame(0.1);
      way.push(real.position.clone());
      const p = real.position;
      r.at(p.x * 0.5, p.y, Math.min(9.5, p.z + 2.5));
    }
    same(real.position, D.LANDING);
    expect(real.position.y, 'up on the landing').toBeCloseTo(0, 1); // (the test's flat ground: the heights are the world's, checked above)
    expect(way.some((q) => Math.abs(q.z - D.STAIR_FOOT.z) < 0.2)).toBe(true); // by the foot of the stair
    // far behind: she waits
    const r2 = rig();
    const g2 = r2.session.kittenEnc.group;
    r2.frames(3); r2.at(0, 0, 9.5);
    r2.frames(150);
    expect(Math.hypot(g2.position.x - D.LANDING.x, g2.position.z - D.LANDING.z), 'she did not leave the cat behind').toBeGreaterThan(2);
    expect(Math.hypot(g2.position.x - 0, g2.position.z - 9.5), 'she stayed within a few metres').toBeLessThan(7.5);
    r.job.dispose(); r2.job.dispose();
  });
  it('steps 2 and 4: she runs the way up to the attic, and later the whole way back down to the rug by the old dog', () => {
    const r = rig();
    const real = r.session.kittenEnc.group;
    r.frames(3);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    const follow = (n) => { for (let i = 0; i < n; i++) { r.frame(0.1); r.at(real.position.x, 0, real.position.z + 1.5); } };
    follow(400);
    same(real.position, D.MOCHI_ATTIC);
    r.job.credit({ job: JOB.id, step: 1 }); r.job.credit({ job: JOB.id, step: 2 }); r.frames(3);
    follow(700);
    same(real.position, D.MOCHI_REST);
    r.job.dispose();
  });
});

describe('the House job: Mochi leads like a kitten', () => {
  it('she hops as she runs (up to 7 cm), is level when still, runs to the cat\'s side of her way, and stops at a turn to look back', () => {
    const r = rig();
    const real = r.session.kittenEnc.group;
    r.frames(3);
    r.at(0, 0, 8.5);
    let hop = 0, stoppedAtTurn = 0, still = 0;
    let prev = real.position.clone();
    for (let i = 0; i < 300; i++) {
      r.frame(0.05);
      const p = real.position;
      if (p.y > 0.01) hop++;
      expect(p.y).toBeLessThan(0.2); // (her own call-hop and the run's hop)
      const moved = Math.hypot(p.x - prev.x, p.z - prev.z) > 1e-4;
      if (!moved && p.y < 1e-9) still++;
      if (!moved && Math.hypot(p.x - D.routeTarget(D.ROUTE_STAIR, 0).x, p.z - D.routeTarget(D.ROUTE_STAIR, 0).z) < 0.1) stoppedAtTurn++;
      prev = p.clone();
      r.at(p.x * 0.5, 0, Math.min(9.5, p.z + 2.5));
    }
    expect(hop, 'she hopped').toBeGreaterThan(10);
    expect(still, 'level when still').toBeGreaterThan(0);
    expect(stoppedAtTurn, 'she stopped at the turn (the first point of the way) to look back').toBeGreaterThan(5);
    r.job.dispose();
    expect(real.position.y, 'the hop is taken off when the job lets go').toBeCloseTo(0, 5);
  });
});

describe('the House job: the old dog (the world\'s own, driven)', () => {
  it('there is no second dog: nothing of his is drawn by the job, only the world dog\'s flags are driven; asleep at first, and let go with the job (finished, left early or crashed)', () => {
    for (const how of ['left', 'finished']) {
      const r = rig();
      const flags = r.session.areaData.jobFlags.dog;
      r.frames(5);
      expect(scene.getObjectByName('house-dog')?.children.length ?? 0, 'no mesh').toBe(0);
      expect(census(scene).cats + census(scene).critters).toBeLessThanOrEqual(1);
      expect(flags.on).toBe(true); expect(flags.look).toBeCloseTo(0, 5);
      if (how === 'finished') { for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); } r.frames(40); }
      r.job.dispose();
      expect(flags.on, how).toBe(false); expect(flags.look).toBe(0);
    }
  });
  it('a job that crashes in the middle lets him go too (the actor\'s dispose), and so does a resumed walk whose job was finished', () => {
    const r = rig();
    const flags = r.session.areaData.jobFlags.dog;
    r.frames(3);
    r.job.dispose(); // what the walk does when the job throws or the walk is left
    expect(flags.on).toBe(false);
    const sc2 = new THREE.Scene();
    const done = makeRig(startJob, { dom, recipe: JOB, scene: sc2, people: createPeopleKit, ground: { y: () => 0 }, saved: { v: 1, id: JOB.id, done: true } });
    done.session.areaData = { jobFlags: { dog: { on: false, look: 0 } } };
    done.job?.dispose?.();
    expect(done.session.areaData.jobFlags.dog.on).toBe(false);
  });
  it('on the sneak he lifts his chin (look 0.45) before he watches (look 1, an eye open), and sleeps again (look 0) when he looks away; the pale cone is there', () => {
    const r = rig();
    const flags = r.session.areaData.jobFlags.dog;
    r.frames(3);
    r.job.credit({ job: JOB.id, step: 0 }); r.job.credit({ job: JOB.id, step: 1 }); r.job.credit({ job: JOB.id, step: 2 });
    r.frames(2);
    r.at(D.SNEAK_RETRY.x, 0, D.SNEAK_RETRY.z);
    let watching = 0, asleep = 0, tell = 0, last = 0, lifted = 0;
    for (let i = 0; i < 400; i++) {
      r.frame(0.1);
      if (flags.look > 0.9) watching++;
      if (flags.look < 0.1) asleep++;
      if (flags.look > 0.3 && flags.look < 0.6) tell++;
      if (last < 0.3 && flags.look > 0.3) lifted++;
      last = flags.look;
    }
    expect(watching).toBeGreaterThan(20);
    expect(asleep).toBeGreaterThan(20);
    expect(tell, 'a chin lift').toBeGreaterThan(3);
    expect(lifted).toBeGreaterThan(0);
    expect(scene.children.some((o) => o.isMesh && o.material?.color?.getHex() === 0xffd166)).toBe(true);
    r.job.dispose();
  });
  it('while he watches his tail thumps softly (a cue sound from his rug), and it stops when he looks away', () => {
    const param = (v = 0) => ({ value: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(x) { this.value = x; } });
    let thumps = 0;
    const node = (extra = {}) => ({ connect: (t) => t, disconnect() {}, start() {}, stop() {}, ...extra });
    const ac = { currentTime: 0, sampleRate: 8000, createGain: () => node({ gain: param(1) }), createStereoPanner: () => node({ pan: param(0) }), createBiquadFilter: () => node({ frequency: param(), Q: param() }), createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), createBufferSource: () => node({ buffer: null }),
      createOscillator: () => { const o = node({ frequency: param(440), type: 'sine' }); const set = o.frequency.setValueAtTime; o.frequency.setValueAtTime = function (x, ...a) { if (x === 120 && o.type === 'sine') thumps++; return set.call(this, x, ...a); }; return o; } };
    const master = node({});
    const r = rig({ audio: { getContext: () => ac, getMaster: () => master, isMuted: () => false } });
    const flags = r.session.areaData.jobFlags.dog;
    r.frames(3);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.at(D.SNEAK_RETRY.x, 0, D.SNEAK_RETRY.z);
    let quietThumps = 0, watchThumps = 0, prev = 0;
    for (let i = 0; i < 400; i++) {
      const before = thumps, was = flags.look;
      r.frame(0.1);
      if (thumps > before) { if (flags.look > 0.9 && was > 0.9) watchThumps++; else if (flags.look < 0.3 && was < 0.3) quietThumps++; }
      prev = flags.look;
    }
    expect(watchThumps, 'a thump while he watches').toBeGreaterThan(2);
    expect(quietThumps, 'none while he looks away').toBe(0);
    r.job.dispose();
  });
  it('the sneak step\'s end sends him back to sleep', () => {
    const r = rig();
    r.frames(3);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.frames(60);
    r.job.credit({ job: JOB.id, step: 3 });
    r.frames(40);
    expect(r.session.areaData.jobFlags.dog.look).toBeLessThan(0.1);
    r.job.dispose();
  });
});

describe('the House job: the finish', () => {
  it('the scene runs about 2.5 seconds (1.5 reduced), with and without reduced motion, lets go of the world\'s dog, takes the toy mouse off the floor, and leaves nothing', () => {
    for (const reducedMotion of [false, true]) {
      const sc = new THREE.Scene();
      const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, people: createPeopleKit, ground: { y: () => 0 }, reducedMotion });
      const flags = { dog: { on: false, look: 0 } };
      r.session.areaData = { jobFlags: flags };
      r.session.kittenEnc = { group: null };
      r.frames(2);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(i === 1 || i === 3 ? 40 : 3); }
      expect(flags.dog.on, 'he is driven while the scene runs').toBe(true);
      let secs = 0;
      while (secs < 6 && flags.dog.on) { r.frame(0.1); secs += 0.1; }
      expect(flags.dog.on).toBe(false);
      expect(secs).toBeGreaterThanOrEqual(reducedMotion ? 1 : 2); expect(secs).toBeLessThanOrEqual(2.6);
      r.frames(3);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      expect(r.items.take).toHaveBeenCalledWith('house-toymouse');
      r.job.dispose();
      expect(sc.children.length, `reduced ${reducedMotion}`).toBe(0);
    }
  });
});
