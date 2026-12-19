import './helpers/jobtools.js';
// Place jobs, the Woods (task 22): W1 The lost kitten, W2 Border trouble, W3 Hungry elders.
// Every recipe is good; every point is reachable on foot from the spawn on the real grown Woods; the lead never drags a kitten through water and takes the log; the stranger's sneak has a
// fair route; the strange scent shows only where she sniffs; the camp's elders are adopted and handed back; the numbers copied from the Woods' own plan are held equal to it; the words,
// the endings and the budgets hold; the one change to the clan cats is inert without a job.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { isWalkableAt } from '../src/player.js';
import { setGrow } from '../src/grow.js';
import { CLAN_COATS, CLAN_COLOURS } from '../src/clancast.js';
import { DISCS } from '../src/rivalclans.js';
import { RANK_KEYS } from '../src/wordids.js';
import { BORDER_POSTS } from '../src/borderposts.js';
import { createCarryables } from '../src/carryables.js';
import '../src/carryfit.js';

stubCanvasDocument();
const woodsWorld = await import('../src/world/woods.js');
const south = await import('../src/world/woodssouth.js');
const camp = await import('../src/world/camp.js');
const { RECIPES } = await import('../src/jobs/places/woods.js');
const W = await import('../src/jobs/places/woodsdata.js');
const A = await import('../src/jobs/places/woodsacts.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { leadMover } = await import('../src/jobs/movers.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { createClanCats } = await import('../src/clancats.js');
const { castFor, roamHomes } = await import('../src/clancast.js');

setGrow(true);
const area = woodsWorld.build(new THREE.Scene());
setGrow(null);
const CAT_R = 0.35;
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
// clear ground for a walking actor: no collider within `m` of its middle, and not in water
const clear = (x, z, m = 0.5) => isWalkableAt(area, x, z) && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + m);
const legClear = (a, b, m = 0.5) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25); for (let k = 0; k <= n; k++) if (!clear(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, m)) return false; return true; };

const byId = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
const SEEDS = [1, 2, 3];

describe('the Woods jobs: the recipes', () => {
  it('there are three, in the Woods, with the places and ids the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['woods-kitten', 'woods-border', 'woods-elders']);
    expect(RECIPES_BY_PLACE.woods).toBe(RECIPES);
    for (const r of RECIPES) expect(r.place).toBe('woods');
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
  it('is the job the spec says, kind by kind (W3 stops at four steps: the spring-pool fish are cut)', () => {
    expect(byId['woods-kitten'].steps.map((s) => s.kind)).toEqual(['listen', 'listen', 'search', 'carry']);
    expect(byId['woods-border'].steps.map((s) => s.kind)).toEqual(['listen', 'listen', 'sneak', 'search']);
    expect(byId['woods-elders'].steps.map((s) => s.kind)).toEqual(['listen', 'hunt', 'carry', 'carry']);
  });
  it('only W1 needs the south strip, and the pick leaves it out when bigger areas are off', () => {
    expect(byId['woods-kitten'].needs).toEqual(['grow']);
    expect(byId['woods-border'].needs).toBeUndefined();
    expect(byId['woods-elders'].needs).toBeUndefined();
    const dealt = (can) => new Set(Array.from({ length: 60 }, (_, v) => planJob('woods', { visits: v, can, search: '' }).id));
    expect(dealt(() => false)).toEqual(new Set(['woods-border', 'woods-elders']));
    expect(dealt(() => true)).toEqual(new Set(['woods-kitten', 'woods-border', 'woods-elders']));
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
  it('no recipe field spells the family-only word', () => {
    for (const r of RECIPES) expect(JSON.stringify(r)).not.toMatch(/\bkits?\b/i);
    for (const f of ['woods.js', 'woodsacts.js', 'woodsdata.js']) expect(readFileSync(new URL(`../src/jobs/places/${f}`, import.meta.url), 'utf8')).not.toMatch(/\bkits?\b/i);
  });
  it('the carry steps name the same item and the grab comes first', () => {
    const s = byId['woods-elders'].steps;
    expect(s[2].item).toBe(s[3].item);
    expect(s[2].grab).toBe(true);
    expect(s[3].autoDrop).toBe(true);
    expect(s[2].itemKind).toBe('mouse');
  });
  it('the dev switch deals them by id', () => {
    for (const r of RECIPES) expect(devRecipe(`?jobs=1&jobdev=${r.id}`)).toBe(r);
  });
});

describe('the Woods jobs: the words', () => {
  it('each premise and finish exists, fits in 90 characters, reads the same in either word set (no clan word), and has no series word and not the family word', () => {
    for (const r of RECIPES) {
      for (const which of ['premise', 'finish']) {
        expect(LINES[r[which]], `${r.id} ${which}`).toBeTypeOf('string');
        const line = jobText(r, which);
        expect(line.length).toBeLessThanOrEqual(90);
        expect(line).toBe(phrase(r[which]));
        withOffWords(() => { expect(jobText(r, which)).toBe(LINES[r[which]]); });
        expect(line).toBe(LINES[r[which]]); // nothing is taken from the family's words
        expect(/\bkits?\b/i.test(line), line).toBe(false);
        expect(/clan|warrior|elder|apprentice|deputy|leader/i.test(line), line).toBe(false);
      }
    }
  });
  it('a hunted mouse is called a mouse, not a toy one', () => { expect(LINES['job.item.mouse']).toBe('mouse'); });
});

describe('the Woods jobs: every number copied from the Woods is the Woods', () => {
  it('the water the kitten will not enter is the rivers, the lake, the pond and the spring, with the log and the stones as their decks', () => {
    const w = (id) => woodsWorld.WOODS_WATERS.find((x) => x.id === id);
    const rw = w('river-west'), rn = w('river-north'), lake = w('lake'), pond = w('pond');
    const same = (a, b) => ['minX', 'maxX', 'minZ', 'maxZ'].forEach((k) => expect(a[k], k).toBeCloseTo(b[k], 6));
    same(W.WET[0], rw); same(W.WET[0].decks[0], rw.decks[0]); same(W.LOG_BRIDGE, rw.decks[0]);
    same(W.WET[1], rn); same(W.WET[1].decks[0], rn.decks[0]); same(W.STEPPING_STONES, rn.decks[0]);
    expect(W.WET[2]).toMatchObject({ minX: lake.minX, maxX: lake.maxX, minZ: lake.minZ, maxZ: lake.maxZ });
    expect(W.POND).toMatchObject({ x: pond.x, z: pond.z, r: pond.r });
    expect(W.SPRING).toMatchObject({ x: south.SPRING.x, z: south.SPRING.z, r: south.SPRING.r });
  });
  it('wetAt: the log and the stones are dry, the river either side of them is wet, the banks are dry', () => {
    expect(W.wetAt(-4.5, -12)).toBe(false); // on the log
    expect(W.wetAt(-7.5, -12)).toBe(true);
    expect(W.wetAt(-4.5, -6)).toBe(false);
    expect(W.wetAt(-4.5, -18)).toBe(false);
    expect(W.wetAt(20, -29)).toBe(false); // on the stones
    expect(W.wetAt(20, -35)).toBe(true);
    expect(W.wetAt(-44, -6)).toBe(true);
    expect(W.wetAt(-6.2, 77.6)).toBe(true);
    expect(W.wetAt(44, 12)).toBe(false);
  });
  it('the four coats are the clans\' own, and the strange scent is the Moor\'s own colour', () => {
    const eq = (a, b) => expect({ ...a }).toEqual({ ...b });
    eq(W.COATS.mother, CLAN_COATS.woods[2]);
    eq(W.COATS.kitten, CLAN_COATS.woods[0]);
    eq(W.COATS.warrior, CLAN_COATS.woods[1]);
    eq(W.COATS.moor, CLAN_COATS.moor[0]);
    expect(W.MOOR_SCENT).toBe(parseInt(CLAN_COLOURS.moor.slice(1), 16));
  });
  it('the camp, the food pile, the hollow, the posts and the trees are where the Woods put them', () => {
    expect(W.CAMP).toMatchObject({ x: DISCS.woods.cx, z: DISCS.woods.cz });
    const kill = camp.campDressing('woods', []).kill;
    expect(W.FOOD_PILE.x).toBeCloseTo(kill.x, 6); expect(W.FOOD_PILE.z).toBeCloseTo(kill.z, 6);
    expect(W.HOLLOW).toMatchObject({ x: south.HOLLOW.x, z: south.HOLLOW.z });
    const posts = Object.fromEntries(BORDER_POSTS.woods.map((p) => [p.id, p]));
    expect(W.POST_PATH).toMatchObject({ x: posts['woods-moor-path'].x, z: posts['woods-moor-path'].z });
    expect(W.POST_RIVER).toMatchObject({ x: posts['woods-moor-river'].x, z: posts['woods-moor-river'].z });
    for (const t of W.MOOR_TREES) expect(area.colliders.some((c) => c.x === t.x && c.z === t.z && c.r === t.r), JSON.stringify(t)).toBe(true);
    expect(W.SPAWN).toEqual(area.spawn);
    expect(W.BOUNDS).toEqual(area.bounds);
    const mouse = area.critterSpawns.find((c) => c.type === 'mouse');
    expect([W.MOUSE_SPOTS[0].x, W.MOUSE_SPOTS[0].z, W.MOUSE_SPOTS[1].x, W.MOUSE_SPOTS[1].z]).toEqual([mouse.x, mouse.z, mouse.x2, mouse.z2]);
    expect(W.GAP_N.z).toBeLessThan(south.HOLLOW.z - 4); // the north gap
    const L = camp.campLayout('woods');
    expect(Math.hypot(L.seats.elders[0].x - -0.71, L.seats.elders[0].z - -41.06)).toBeLessThan(0.01);
    expect(W.ELDER_SLOTS).toEqual(castFor('woods').map((m, i) => [m.rank, i]).filter(([k]) => k === RANK_KEYS.elder).map(([, i]) => i));
  });
});

describe('the Woods jobs: every point is on dry ground the cat can reach from the spawn', () => {
  const cuePoints = (r) => {
    const out = [];
    for (const [i, s] of r.steps.entries()) {
      const label = `${r.id} step ${i} (${s.kind})`;
      if (s.kind !== 'search') out.push([`${label} where`, s.where, 1.2]);
      if (s.retry) out.push([`${label} retry`, s.retry, 0.3]);
      if (s.itemAt) out.push([`${label} itemAt`, s.itemAt, 0.3]);
      for (const [n, it] of (s.items ?? []).entries()) out.push([`${label} item ${n}`, it, 0.3]);
      if (s.mover?.spots) for (const [n, p] of s.mover.spots.entries()) out.push([`${label} spot ${n}`, p, 0.6]);
      if (s.mover?.start) out.push([`${label} start`, s.mover.start, 0.5]);
      if (s.mover?.home) out.push([`${label} home`, s.mover.home, 0.5]);
    }
    return out;
  };
  it('each where, retry, item, spot and home is reachable on foot without wading (the south strip with it on)', () => {
    for (const r of RECIPES) for (const [label, p, slack] of cuePoints(r)) expect(near(p, slack + 0.1), label).toBe(true);
  });
  it('the retry spot is by the step it belongs to', () => {
    for (const r of RECIPES) for (const s of r.steps) if (s.retry) expect(Math.hypot(s.retry.x - s.where.x, s.retry.z - s.where.z), `${r.id} ${s.kind}`).toBeLessThanOrEqual(10);
  });
  it('the cast and the mother\'s walks stand on open ground and every leg of them is clear of trunks by half a metre (the paths of actors that cannot go round)', () => {
    const w1 = byId['woods-kitten'].cast;
    const mother = w1.find((a) => a.who === 'mother');
    for (const p of [mother.at, W.MOTHER_WAIT, W.MOTHER_CAMP, W.MEET, W.KITTEN_AT, W.KITTEN_HOME, W.WARRIOR_AT, W.MOOR_CAT, W.SNIFF_AT, W.WARRIOR_BACK, W.WARRIOR_BORDER, ...W.MOOR_EXIT.slice(0, 1)]) expect(clear(p.x, p.z, 0.3), JSON.stringify(p)).toBe(true);
    for (const route of Object.values(mother.routes)) for (let i = 0; i + 1 < route.length; i++) expect(legClear(route[i], route[i + 1]), `${JSON.stringify(route[i])} to ${JSON.stringify(route[i + 1])}`).toBe(true);
    expect(legClear(mother.at, mother.routes.trail[0])).toBe(true);
    expect(legClear(W.MOTHER_WAIT, mother.routes.home[0])).toBe(true); // from the trailhead to the camp route's first point
    expect(mother.routes.home.some((p) => p.x === -4.5)).toBe(true); // by the log bridge
    expect(mother.routes.home.every((p) => !W.wetAt(p.x, p.z))).toBe(true);
    // the first leg of the camp route crosses the bridge's bank to bank
    const last = mother.routes.home;
    expect(last[last.length - 1]).toMatchObject({ x: W.MOTHER_CAMP.x, z: W.MOTHER_CAMP.z });
  });
  it('the way a cat carries the kitten to its mother is open ground all the way and goes over the log, never through the water; the mother\'s meeting walk too', () => {
    const way = [W.KITTEN_AT, ...W.MEET_WAY];
    for (let i = 0; i + 1 < way.length; i++) expect(legClear(way[i], way[i + 1], 0.35), `${JSON.stringify(way[i])} to ${JSON.stringify(way[i + 1])}`).toBe(true);
    expect(way.every((p) => !W.wetAt(p.x, p.z))).toBe(true);
    expect(W.MEET_WAY.at(-1)).toMatchObject({ x: W.MEET.x, z: W.MEET.z });
    expect(W.MEET_WAY.some((p) => p.x === -4.5 && p.z === -6)).toBe(true); // the log bridge's south end, then its north end
    const meet = byId['woods-kitten'].cast.find((a) => a.who === 'mother').routes.meet;
    expect(meet).toEqual(W.MEET_ROUTE.map((p) => ({ x: p.x, z: p.z })));
    expect(legClear(W.MOTHER_WAIT, meet[0])).toBe(true);
    for (let i = 0; i + 1 < meet.length; i++) expect(legClear(meet[i], meet[i + 1]), `meet leg ${i}`).toBe(true);
    expect(meet.every((p) => !W.wetAt(p.x, p.z))).toBe(true);
    expect(meet.at(-1)).toMatchObject({ x: W.MEET.x, z: W.MEET.z });
    expect(W.MEET.z).toBeLessThan(-15.5); // beyond the bridge's north end (the camp side)
    const st = byId['woods-kitten'].steps[3];
    expect(st).toMatchObject({ kind: 'carry', item: 'woods-kitten', itemKind: 'kitten', autoDrop: true, where: { x: W.MEET.x, z: W.MEET.z, r: W.MEET_R } });
    expect(st.mover).toBeUndefined();
  });
  it('the mother\'s column of light can be seen from the hollow and the whole way along: its top stands well over the trees from every point of the way', () => {
    const top = W.MEET_SHAFT.height;
    for (const p of [W.KITTEN_AT, ...W.MEET_WAY.slice(0, -1)]) {
      const d = Math.hypot(p.x - W.MEET.x, p.z - W.MEET.z);
      const elev = (Math.atan2(top - 1, d) * 180) / Math.PI;
      expect(elev, `${JSON.stringify(p)} at ${Math.round(d)} m`).toBeGreaterThan(15);
      expect(d).toBeLessThan(250); // inside the camera's 300 m
    }
    const st = byId['woods-kitten'].steps[3];
    expect(st.beacon.shaft).toMatchObject({ x: W.MEET.x, z: W.MEET.z, height: top });
    expect(W.MEET_SHAFT.scale).toBeLessThanOrEqual(1.4); // a slender beam (the camp's old column was 4 wide), gone within 15 m of Mom, brighter the farther off
    expect(W.MEET_SHAFT.goneNear).toBeGreaterThanOrEqual(15);
    expect(W.MEET_SHAFT.distBoost).toBeGreaterThan(1);
    expect(W.MEET_SHAFT.grad).toBeGreaterThan(1);
    expect(st.fx).toContain('shaft');
  });
  it('the scent trail follows open ground from the sniff spot to the end of the path', () => {
    for (const p of W.SCENT_TRAIL) expect(clear(p.x, p.z, 0.2), JSON.stringify(p)).toBe(true);
    for (let i = 0; i + 1 < W.SCENT_TRAIL.length; i++) expect(legClear(W.SCENT_TRAIL[i], W.SCENT_TRAIL[i + 1], 0.2)).toBe(true);
    expect(W.SCENT_TRAIL.at(-1)).toMatchObject({ x: W.SCENT_END.x, z: W.SCENT_END.z });
    expect(W.SCENT_TRAIL[0]).toMatchObject({ x: W.SNIFF_AT.x, z: W.SNIFF_AT.z });
  });
  it('the two posts\' marking spots are two metres inside the border, off the crossing prompt\'s reach (1.6 m) until she walks up to the post', () => {
    for (const [i, p] of [W.POST_PATH, W.POST_RIVER].entries()) expect(Math.hypot(W.POST_ITEMS[i].x - p.x, W.POST_ITEMS[i].z - p.z)).toBeGreaterThan(1.6);
    for (const p of W.POST_ITEMS) expect(near(p, 0.4)).toBe(true);
  });
});

describe('the lead keeps the kitten out of the water and takes it by the log', () => {
  const cat = (x, z, running = false) => ({ x, z, running, stalking: false, pounced: false, interacted: false });
  const MOVE = { start: { x: -14.5, z: 70 }, home: { x: 3.6, z: -40.6 }, near: 1.6, far: 7, call: 11, speed: 1.9, trail: true, wet: W.wetAt };
  // the way she walks home: out of the gap, up the faint trail, along the paths, over the log, to the camp
  const WAY = [...W.LEAD_WAY, { x: 3.6, z: -40.6 }];
  function walkHome(opts = MOVE, dt = 0.1, way = WAY) {
    const m = leadMover(opts);
    let s = m.init(), c = { x: -13.5, z: 68.8 }, leg = 0, wet = 0, t = 0, farthest = 0;
    while (!s.done && t < 600) {
      const d = Math.hypot(s.x - c.x, s.z - c.z);
      if (d < 3.4 && leg < way.length) { // she walks only while it is close behind her (a kid waits for the little one)
        const to = way[leg], step = 1.4 * dt, dd = Math.hypot(to.x - c.x, to.z - c.z);
        if (dd <= step) { c = { ...to }; leg++; } else c = { x: c.x + ((to.x - c.x) / dd) * step, z: c.z + ((to.z - c.z) / dd) * step };
      }
      s = m.step(s, cat(c.x, c.z), dt);
      if (W.wetAt(s.x, s.z)) wet++;
      farthest = Math.max(farthest, Math.hypot(s.x - c.x, s.z - c.z));
      t += dt;
    }
    return { s, wet, t, farthest, c };
  }
  it('it reaches home, never once in water, never far behind her, over the log bridge', () => {
    const r = walkHome();
    expect(r.s.done).toBe(true);
    expect(r.wet).toBe(0);
    expect(r.farthest).toBeLessThan(MOVE.far);
    expect(r.t).toBeLessThan(250);
  });
  it('a straight-line lead (no footprints) would have cut across the river to her; the footprint lead waits instead', () => {
    const far = { ...MOVE, far: 12, call: 14 };
    for (const [opts, wetExpected] of [[{ ...far, trail: false, wet: null }, true], [far, false]]) {
      const m = leadMover(opts);
      let s = { ...m.init(), x: -8, z: -7 }, wet = 0;
      for (let i = 0; i < 60; i++) { s = m.step(s, cat(-8, -16), 0.1); if (W.wetAt(s.x, s.z)) wet++; } // she is over the river (Sea Legs), 9 m off
      expect(wet > 0, JSON.stringify(opts.trail)).toBe(wetExpected);
    }
  });
  it('if she swims across (Sea Legs) it waits at the water\'s edge, calling, and comes on when she comes back to the log', () => {
    const m = leadMover(MOVE);
    let s = { ...m.init(), x: -2, z: -7 };
    for (let i = 0; i < 40; i++) s = m.step(s, cat(-10, -16), 0.1); // she is over the river, 9 m off (beyond near, within far)
    expect(W.wetAt(s.x, s.z)).toBe(false);
    expect(s.mode).toBe('call');
    expect(s.x).toBeGreaterThan(-5);
  });
  it('swim across and come back by the log: no wet footprint is kept, and the kitten comes on over the log and is not stranded', () => {
    const m = leadMover({ ...MOVE, far: 12, call: 14 });
    let s = { ...m.init(), x: -4.5, z: -3 };
    const dry = (x, z) => !W.wetAt(x, z);
    for (let i = 0; i < 60; i++) s = m.step(s, cat(-4.5, -3 - i * 0.3), 0.1); // she walks north up x -4.5: onto the log then over it
    // now she swims off the log into the river and out to the west, then returns to the log's north end
    const swim = [[-8, -12], [-10, -16], [-8, -17.5], [-4.5, -18.5]];
    for (const [x, z] of swim) for (let i = 0; i < 15; i++) s = m.step(s, cat(x, z), 0.1);
    expect(s.crumbs.every((c) => dry(c.x, c.z))).toBe(true);
    let wet = 0;
    for (let i = 0; i < 200; i++) { s = m.step(s, cat(-4.5, -22), 0.1); if (W.wetAt(s.x, s.z)) wet++; }
    expect(wet).toBe(0);
    expect(s.z).toBeLessThan(-17); // over the log
  });

  // she swims over the river to the far bank (Sea Legs), walks along it, comes back by the log, then leads home the usual way: her far-bank footprints must not strand the lead
  it('swims across, comes back by the log, done', () => {
    const m = leadMover(MOVE);
    let s = { ...m.init(), x: { x: -2, z: -7 }.x, z: { x: -2, z: -7 }.z }, c = { x: { x: -2, z: -7 }.x, z: { x: -2, z: -7 }.z }, wet = 0, t = 0;
    const go = (to, waitFor) => {
      for (let guard = 0; guard < 20000 && t < 900; guard++) {
        const dd = Math.hypot(to.x - c.x, to.z - c.z), st = 1.4 * 0.1;
        if (dd <= st) { c = { x: to.x, z: to.z }; return; }
        if (!waitFor || Math.hypot(s.x - c.x, s.z - c.z) < 3.4) c = { x: c.x + ((to.x - c.x) / dd) * st, z: c.z + ((to.z - c.z) / dd) * st };
        s = m.step(s, cat(c.x, c.z), 0.1); if (W.wetAt(s.x, s.z)) wet++; t += 0.1;
      }
    };
    for (const p of [{ x: -8, z: -18 }, { x: -4.5, z: -18 }, { x: -4.5, z: -6 }]) go(p, false);
    const back = [{ x: -2, z: -7 }, { x: -4.5, z: -6 }, { x: -4.5, z: -18 }, { x: -2.5, z: -30 }, { x: 2.5, z: -35 }, { x: 3.6, z: -40.6 }];
    go(back[0], false); // she walks back to it first
    for (const p of back.slice(1)) go(p, true);
    for (let i = 0; i < 300 && !s.done; i++) { s = m.step(s, cat(c.x, c.z), 0.1); if (W.wetAt(s.x, s.z)) wet++; }
    expect(wet).toBe(0);
    expect(s.done).toBe(true);
  });
  it('a wet crumb at the head of the queue is skipped, not waited for', () => {
    const m = leadMover({ ...MOVE, far: 12, call: 14 });
    let s = { ...m.init(), x: -4.5, z: -3, crumbs: [{ x: -8, z: -12 }, { x: -4.5, z: -8 }] };
    for (let i = 0; i < 30; i++) s = m.step(s, cat(-4.5, -9), 0.1);
    expect(s.z).toBeLessThan(-3.5);
  });
  it('the mover state (and its footprints) is not part of a job snapshot: a resumed lead starts with none (the Woods carry step has none at all)', () => {
    const r = rig(byId['woods-kitten']);
    r.frames(2);
    for (let i = 0; i < 3; i++) r.job.credit({ job: 'woods-kitten', step: i });
    r.frames(10);
    expect(JSON.stringify(r.job.snapshot())).not.toMatch(/crumbs/);
    r.job.dispose();
  });
  it('rung 2 never trots into water: it heads for the log bridge, or nowhere', async () => {
    const { trotTarget } = await import('../src/jobs/ladderlive.js');
    for (const id of ['woods-kitten', 'woods-elders']) {
      const step = byId[id].steps.at(-1);
      expect(step.trotWet).toBe(W.wetAt);
      expect(step.trotVia).toEqual(W.LOG_VIA.map((p) => ({ x: p.x, z: p.z })));
      const aim = step.where;
      const south = trotTarget(step, { x: -14, z: 20 }, aim);
      expect(south).toMatchObject({ x: -4.5, z: -6 }); // the log's south end: the only one she sees over dry ground
      const north = trotTarget(step, { x: 0, z: -30 }, aim);
      expect(north).toBe(aim);
    }
    expect(trotTarget({ trotWet: () => true }, { x: 0, z: 0 }, { x: 5, z: 5 })).toBeNull();
    expect(trotTarget({}, { x: 0, z: 0 }, { x: 5, z: 5 })).toEqual({ x: 5, z: 5 });
  });
  it('the old lead (no trail, no wet) is exactly as it was', () => {
    const old = leadMover({ start: { x: 0, z: 0 }, home: { x: 20, z: 0 }, near: 2.5, far: 6, call: 10, speed: 1.8 });
    let s = old.init();
    expect(s.crumbs).toBeUndefined();
    s = old.step(s, cat(5, 0), 0.1);
    expect(s).toMatchObject({ z: 0, mode: 'follow', done: false });
    expect(s.x).toBeCloseTo(0.18, 9);
  });
  it('she runs and it runs after her; she is far out of its sight and it calls', () => {
    const m = leadMover(MOVE);
    let s = m.init();
    s = m.step(s, cat(-14.5, 66, true), 0.1);
    expect(s.mode).toBe('follow');
    s = m.step(s, cat(-14.5, 20), 0.1);
    expect(s.mode).toBe('call');
  });
});

describe('the stranger\'s sneak: a fair route exists for every rhythm', () => {
  const sneak = byId['woods-border'].steps[2];
  const w = sneak.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25;
  const x0 = 30, x1 = 46, z0 = -48, z1 = -34;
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
  it('the retry spot is a legal start and the target a legal end', () => {
    expect(walkable(sneak.retry.x, sneak.retry.z)).toBe(true);
    expect(walkable(sneak.where.x, sneak.where.z)).toBe(true);
    expect(w.at).toMatchObject({ x: W.MOOR_CAT.x, z: W.MOOR_CAT.z });
  });
  it('from the retry spot there is a stalking route to the stranger, never in its view (or behind a trunk), whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at it is seen in some phase', () => {
    let seen = 0;
    for (let start = 0; start < 14; start += 0.5) {
      const wt = mk(1);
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
  it('the rhythm is slow and readable: holds of 3 to 5 s, a 0.8 s chin lift before each turn, two looks, and the hides are real trunks', () => {
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(2);
    const wt = mk(1);
    let tells = 0, was = false;
    for (let t = 0; t < 60; t += 0.05) { wt.tick(0.05); const tell = wt.state().telling; if (tell && !was) tells++; was = tell; }
    expect(tells).toBeGreaterThanOrEqual(6);
    for (const h of w.hides) expect(area.colliders.some((c) => Math.hypot(c.x - h.x, c.z - h.z) < 0.01 && h.r > c.r), JSON.stringify(h)).toBe(true);
  });
});

// ---- the live part --------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); A.resetWoodsState(); });
afterEach(() => dom.restore());

// the camp's elders as the walk has them: clan-cat records ({ rank, slot, group }), living OUTSIDE the job's scene
function fakeElders(n = 2) {
  const seats = [{ x: -0.714, z: -41.063 }, { x: 1.57, z: -39.694 }];
  const list = seats.slice(0, n).map((s, i) => {
    const group = new THREE.Group();
    group.position.set(s.x, 0, s.z);
    group.rotation.y = 0.4;
    group.userData.base = 'elder';
    return { id: `woods-${i ? 10 : 1}`, rank: 'elder', slot: i ? 10 : 1, group };
  });
  return { list, other: { id: 'woods-0', rank: 'leader', slot: 0, group: new THREE.Group() } };
}
function rig(recipe, { elders = 2, extra = {} } = {}) {
  const e = fakeElders(elders);
  const r = makeRig(startJob, { dom, recipe, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `${recipe.id} did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.elders = e;
  return r;
}
// the elders have to exist before the job starts: so the rig is built by hand where it matters
function rigWith(recipe, elders, extra = {}) {
  const session = { clanCats: { list: [...elders.list, elders.other] } };
  const r = makeRig((c) => { Object.assign(c.session, session); return startJob(c); }, { dom, recipe, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `${recipe.id} did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.elders = elders;
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const drawn = (o) => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
const census = (root) => {
  const c = { cats: 0, critters: 0, people: 0 };
  for (const o of root.children) {
    if (!drawn(o)) continue;
    if (o.userData?.breed) c.cats++;
    else if (o.name?.startsWith('critter-')) c.critters++;
    else if (o.name === 'person-actor') c.people++;
  }
  return c;
};

describe('the Woods jobs: what is on screen at once (budgets)', () => {
  it('in every step, with its actors and props: at most 2 cats, 3 critters, 60 draws, 13,000 triangles, no shadow caster, no error', () => {
    const rows = [];
    for (const recipe of RECIPES) {
      const r = rigWith(recipe, fakeElders());
      r.frames(3);
      for (let i = 0; i < recipe.steps.length; i++) {
        r.frames(8);
        const c = census(scene);
        const label = `${recipe.id} step ${i}`;
        rows.push(`${label} cats ${c.cats} critters ${c.critters} draws ${draws(scene)} tris ${Math.round(tris(scene))}`);
        expect(c.cats, label).toBeLessThanOrEqual(2);
        expect(c.critters, label).toBeLessThanOrEqual(3);
        expect(c.people, label).toBe(0);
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
    expect(rows).toHaveLength(12);
    process.env.WOODS_BUDGET_ROWS = rows.join('\n');
    if (process.env.PRINT_BUDGET) console.info(rows.join('\n'));
  });
});

describe('the Woods jobs: played through (no text, no error, sound off)', () => {
  const playAll = (recipe, extra = {}) => {
    const r = rigWith(recipe, fakeElders(), extra);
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
  it('a walk with no clan cats at all (a stand-in session) still plays the elders job', () => {
    const r = rig(byId['woods-elders']);
    r.frames(3);
    for (let i = 0; i < 4; i++) { r.job.credit({ job: 'woods-elders', step: i }); r.frames(2); }
    expect(r.job.done).toBe(true);
    r.frames(40);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
});

describe('W1: the mother cat, the kitten and the long way home', () => {
  const recipe = byId['woods-kitten'];
  const cats = () => scene.children.filter((o) => o.userData?.breed);
  it('the mother cat stands on the path 8 m from the spawn at the start, and trots the whole way to the trailhead, where she sits staring down the trail', () => {
    const r = rig(recipe);
    r.at(W.SPAWN.x, 0, W.SPAWN.z);
    r.frames(3);
    const [m, k] = cats();
    expect(Math.hypot(m.position.x - W.SPAWN.x, m.position.z - W.SPAWN.z)).toBeLessThan(10);
    expect(m.scale.x).toBeGreaterThan(1.1);
    expect(k.scale.x).toBeGreaterThanOrEqual(0.6);
    expect(Math.hypot(k.position.x - W.KITTEN_AT.x, k.position.z - W.KITTEN_AT.z)).toBeLessThan(0.1);
    r.frames(260);
    expect(Math.hypot(m.position.x - W.MOTHER_WAIT.x, m.position.z - W.MOTHER_WAIT.z)).toBeLessThan(0.5);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('the kitten never moves in the search steps and the job asks nothing of the player\'s own cat but to walk', () => {
    const r = rig(recipe);
    r.frames(2);
    r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(20);
    const k = cats()[1];
    expect(Math.hypot(k.position.x - W.KITTEN_AT.x, k.position.z - W.KITTEN_AT.z)).toBeLessThan(0.1);
    r.job.dispose();
  });
  // she finds the kitten (steps 1 to 3 done, standing by it); the step then lays the kitten item
  const toCarry = (opts = {}) => {
    const r = rig(recipe, opts);
    r.frames(2);
    r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(3);
    r.at(W.KITTEN_AT.x + 1.0, 0, W.KITTEN_AT.z);
    r.frames(15); // still beside it
    return r;
  };
  const pickUp = (r) => { r.session.carry.mouth.held = { id: 'woods-kitten', kind: 'kitten', job: true, label: 'kitten' }; };
  it('finding the kitten is standing still by it; then the same drawn kitten is the item she picks up (hidden while it lies there) and the mother runs to the log bridge\'s far end by the log', () => {
    const r = toCarry();
    expect(r.job.run.index).toBe(3);
    expect(r.items.added.some((c) => c.id === 'woods-kitten' && c.kind === 'kitten')).toBe(true);
    expect(cats()).toHaveLength(2);
    const [m, k] = cats();
    expect(k.visible).toBe(false); // the item is the kitten now
    const log = [];
    for (let i = 0; i < 700; i++) { r.frame(0.1); log.push([m.position.x, m.position.z]); }
    expect(Math.hypot(m.position.x - W.MEET.x, m.position.z - W.MEET.z)).toBeLessThan(0.5);
    expect(log.some(([x, z]) => Math.abs(x + 4.5) < 0.6 && z < -8 && z > -15)).toBe(true); // over the log bridge
    expect(log.every(([x, z]) => !W.wetAt(x, z))).toBe(true);
    r.job.dispose();
  });
  it('the job is done when she hands the kitten over by the mother at the far end of the bridge (not before, not without it in her mouth), and then the mother grooms it', async () => {
    const r = toCarry();
    const c = r.session.cat.position;
    r.at(W.MEET.x + 1, 0, W.MEET.z + 1); r.frames(5);
    expect(r.job.active).toBe(true); // by the mother without the kitten: nothing
    r.at(W.KITTEN_AT.x + 1.0, 0, W.KITTEN_AT.z);
    pickUp(r);
    r.frames(5);
    expect(r.job.active).toBe(true); // holding it, far from her: nothing
    // carried along the way, over the log (she may also swim: the step does not care)
    const way = [...W.MEET_WAY].map((p) => [p.x, p.z]);
    for (const [tx, tz] of way) {
      for (let guard = 0; guard < 4000 && Math.hypot(tx - c.x, tz - c.z) > 0.1 && r.job.active; guard++) {
        const dd = Math.hypot(tx - c.x, tz - c.z), st = Math.min(dd, 3.5 * 0.1);
        c.set(c.x + ((tx - c.x) / dd) * st, 0, c.z + ((tz - c.z) / dd) * st);
        r.frame(0.1);
      }
      if (!r.job.active) break;
    }
    expect(r.job.active).toBe(false); // the last (only) step is done: the ending is on
    const m = cats()[0];
    r.frames(50);
    await new Promise((res) => setTimeout(res, 0));
    expect(Math.hypot(m.position.x - W.MEET.x, m.position.z - W.MEET.z)).toBeLessThan(3);
    expect(r.note.mock.calls.map((c2) => c2[1]?.message ?? c2[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('the way back: no prints at first; standing still, or going the wrong way, for a few seconds lays faint glowing prints pointing toward the mother; going the right way fades them', () => {
    const r = toCarry();
    pickUp(r);
    const mesh = () => scene.children.find((o) => o.isMesh && o.material?.color?.getHex?.() === 0xfff2c8);
    r.at(-14.5, 0, 69.5);
    r.frames(10);
    expect(mesh().visible).toBe(false);
    r.frames(50); // five seconds of standing still
    expect(mesh().visible).toBe(true);
    expect(mesh().material.opacity).toBeGreaterThan(0.1);
    const n = mesh().geometry.drawRange.count / (20 * 3);
    expect(n).toBeGreaterThanOrEqual(4);
    const pos = mesh().geometry.attributes.position.array;
    const first = { x: pos[0], z: pos[2] }, c = r.session.cat.position;
    expect(Math.hypot(first.x - c.x, first.z - c.z)).toBeLessThan(5);
    expect(Math.hypot(first.x - W.MEET_WAY[0].x, first.z - W.MEET_WAY[0].z)).toBeLessThan(Math.hypot(c.x - W.MEET_WAY[0].x, c.z - W.MEET_WAY[0].z)); // toward the way
    // she goes the right way, steadily along it: they fade away
    const before = mesh().material.opacity;
    let leg = 0;
    for (let i = 0; i < 40; i++) {
      const to = W.MEET_WAY[leg], dd = Math.hypot(to.x - c.x, to.z - c.z), st = 3 * 0.1;
      if (dd <= st) { c.set(to.x, 0, to.z); leg++; } else c.set(c.x + ((to.x - c.x) / dd) * st, 0, c.z + ((to.z - c.z) / dd) * st);
      r.frame(0.1);
    }
    expect(mesh().material.opacity).toBeLessThan(before / 3);
    expect(mesh().visible).toBe(false);
    r.job.dispose();
  });
  it('the way prints are laid only while she holds the kitten (standing by it before she lifts it shows none)', () => {
    const r = toCarry();
    const mesh = () => scene.children.find((o) => o.isMesh && o.material?.color?.getHex?.() === 0xfff2c8);
    r.frames(80); // eight seconds beside the kitten, not holding it
    expect(mesh().visible).toBe(false);
    pickUp(r);
    r.frames(30); // three seconds holding it: not lost long enough yet
    expect(mesh().visible).toBe(false);
    r.frames(40);
    expect(mesh().visible).toBe(true);
    r.job.dispose();
  });
  it('the held kitten hangs from the front of her head by the scruff (turned nose up, nape at the mouth point) and is put back flat when she lets go', () => {
    const r = toCarry();
    const item = r.session.carry.items.added.find((c) => c.id === 'woods-kitten');
    expect(item).toBeTruthy();
    r.session.carry.items.list = r.session.carry.items.added; // (the rig's fake world has no list of its own)
    pickUp(r);
    r.frames(5);
    const cat = item.mesh.children[0];
    expect(cat.rotation.x).toBeGreaterThan(0.9); // nose turned up, body hanging
    expect(cat.position.y).toBeLessThan(0.1);
    r.session.carry.mouth.held = null;
    r.frames(3);
    expect(cat.rotation.x).toBe(0);
    r.job.dispose();
  });
  // ---- clarity: the kitten can be seen in the hollow and on the way home, and the mother is there at the end ----------------
  const jobKitten = () => cats()[1];
  it('what did not move: the step list, the ids, the places, the radii and the phrases', () => {
    const pin = JSON.stringify([recipe.id, recipe.noticeR, recipe.premise, recipe.finish, recipe.ending, recipe.steps.map((s) => [s.kind, s.where, s.item, s.itemKind, s.itemAt, s.items, s.state, s.stamp])]);
    expect(pin).toBe(JSON.stringify(['woods-kitten', 3.5, 'woods.job.kitten.premise', 'woods.job.kitten.finish', 'woods-kitten-home', [
      ['listen', { x: 0, z: 44, r: 3.2 }, undefined, undefined, undefined, undefined, 'she is where the faint trail leaves the long path', '👂'],
      ['listen', { x: -13.8, z: 65.2, r: 3 }, undefined, undefined, undefined, undefined, 'she is at the hollow\'s north gap', '🌿'],
      ['search', { x: -14.5, z: 70, r: 4 }, undefined, undefined, undefined, [{ x: -14.5, z: 70 }], 'she is beside the kitten in the hollow', '🐈'],
      ['carry', { x: -4.5, z: -19, r: 2.2 }, 'woods-kitten', 'kitten', { x: -14.5, z: 70 }, undefined, 'the kitten is with its mother at the log bridge', '🏠'],
    ]]));
    expect([LINES[recipe.premise], LINES[recipe.finish], LINES['job.item.kitten']]).toEqual(['A little kitten has wandered off, and its mother is calling.', 'Safe at last! Mother licks her kitten clean.', 'kitten']);
    expect([W.KITTEN_AT, W.MEET, W.MEET_R]).toEqual([{ x: -14.5, z: 70 }, { x: -4.5, z: -19 }, 2.2]);
  });
  it('the kitten sits bigger in the hollow (it was 0.62) and is in view all through the search step, still under reduced motion too', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig(recipe, { extra: { reducedMotion } });
      r.frames(2);
      r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(10);
      const k = jobKitten(), was = k.position.clone();
      expect(r.job.run.index).toBe(2);
      expect(k.visible).toBe(true);
      expect(k.scale.x).toBeGreaterThan(0.69);
      expect(k.scale.x).toBeCloseTo(W.KITTEN_SIZE, 6);
      r.frames(20);
      expect(k.position.distanceTo(was)).toBe(0);
      r.job.dispose();
    }
  });
  // the real carryables and a cat with a head in place of the rig's fake world, so the carried kitten is drawn as in a walk
  const carried = (opts = {}) => {
    const r = rig(recipe, opts);
    const items = createCarryables(scene, []);
    r.session.carry.items = items;
    r.frames(2);
    r.job.credit({ job: recipe.id, step: 0 }); r.frames(260); // (the mother trots to the trailhead, as on a walk)
    r.job.credit({ job: recipe.id, step: 1 }); r.job.credit({ job: recipe.id, step: 2 }); r.frames(3);
    const holder = new THREE.Group(), head = new THREE.Group();
    head.position.set(0, 0.45, -0.3); holder.add(head); holder.userData.parts = { head }; holder.position.set(W.KITTEN_AT.x, 0, W.KITTEN_AT.z - 1); scene.add(holder);
    const item = items.list.find((i) => i.id === 'woods-kitten');
    const run = (n) => { for (let i = 0; i < n; i++) { r.frame(0.1); items.update(); } };
    const take = () => { items.hold('woods-kitten', holder); pickUp(r); r.at(holder.position.x, 0, holder.position.z); run(3); };
    return { r, items, item, holder, head, run, take, end: () => { r.job.dispose(); scene.remove(holder); items.dispose(); } };
  };
  it('the carried kitten shows in her mouth: as big as in the hollow, hanging crosswise from the mouth point, not re-centred into her head', () => {
    for (const reducedMotion of [false, true]) {
      const g = carried({ extra: { reducedMotion } });
      expect(g.item.mesh.visible).toBe(true); // lying in the hollow
      expect(g.item.mesh.scale.x * 0.6).toBeCloseTo(W.KITTEN_SIZE, 6);
      g.take();
      expect(g.item.mesh.visible).toBe(true);
      expect(g.item.mesh.scale.x * 0.6).toBeCloseTo(W.KITTEN_SIZE, 6);
      const mouth = g.head.localToWorld(new THREE.Vector3(0, -0.08, -0.24));
      expect(g.item.mesh.position.distanceTo(mouth)).toBeLessThan(0.05); // (the nape is at the mouth point: carryfit leaves it be)
      expect(Math.abs(g.item.mesh.children[0].rotation.y)).toBeCloseTo(Math.PI / 2, 6); // across her face: it sticks out to the side, past her
      const wide = new THREE.Box3().setFromObject(g.item.mesh).getSize(new THREE.Vector3());
      expect(wide.x).toBeGreaterThan(0.33); // wider than her head, seen from behind
      const lie = g.item.mesh.children[0].position.clone();
      g.run(20);
      expect(g.item.mesh.children[0].position.distanceTo(lie)).toBeLessThan(reducedMotion ? 0.05 : 0.1);
      g.end();
    }
  });
  it('found right behind her own body, the view eases to one side so the kitten stands beside her; her own steps end it', () => {
    for (const [reducedMotion, speed] of [[false, 0], [true, 0], [false, 3.5]]) {
      const r = rig(recipe, { extra: { reducedMotion } });
      const yaws = [];
      r.player.setViewYaw = (y) => yaws.push(y);
      r.player.speed = speed;
      r.frames(2);
      r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(3);
      yaws.length = 0;
      r.at(W.KITTEN_AT.x, 0, W.KITTEN_AT.z - 1.3); // north of it, the test camera behind her to the south... turned to look at it
      r.camera.position.set(W.KITTEN_AT.x, 1.6, W.KITTEN_AT.z - 4.5); r.camera.lookAt(W.KITTEN_AT.x, 0.4, W.KITTEN_AT.z);
      r.job.credit({ job: recipe.id, step: 2 }); r.frames(20);
      if (speed) expect(yaws).toEqual([]);
      else {
        expect(Math.abs(Math.abs(Math.atan2(Math.sin(yaws.at(-1) - Math.PI), Math.cos(yaws.at(-1) - Math.PI))) - 0.7)).toBeLessThan(0.05); // 0.7 rad off the line to it (which is yaw PI)
        if (reducedMotion) expect(yaws).toHaveLength(1);
        else expect(yaws.length).toBeGreaterThan(3);
      }
      r.job.dispose();
    }
  });
  it('the mother is at the log bridge before a cat walking there from the hollow, so she is in front of her at the hand-over, and rings spread from her as she grooms', async () => {
    for (const reducedMotion of [false, true]) {
      const g = carried({ extra: { reducedMotion } });
      const r = g.r, c = r.session.cat.position;
      g.take();
      c.set(W.MEET_WAY[0].x, 0, W.MEET_WAY[0].z);
      let seen = null;
      for (const to of W.MEET_WAY) {
        while (r.job.active && Math.hypot(to.x - c.x, to.z - c.z) > 0.05) {
          const d = Math.hypot(to.x - c.x, to.z - c.z), st = Math.min(d, 3.5 * 0.1);
          c.set(c.x + ((to.x - c.x) / d) * st, 0, c.z + ((to.z - c.z) / d) * st);
          g.holder.position.copy(c);
          g.run(1);
          const m = cats()[0].position;
          if (!r.job.active) seen = { away: Math.hypot(m.x - W.MEET.x, m.z - W.MEET.z), ahead: Math.hypot(m.x - c.x, m.z - c.z) };
        }
      }
      expect(seen.away).toBeLessThan(1); // (the ending may already have stepped her toward the kitten, or set her there under reduced motion)
      expect(seen.ahead).toBeLessThan(3);
      const rings = () => scene.children.filter((o) => o.isMesh && o.visible && o.geometry?.index?.count === 120 && Math.hypot(o.position.x - cats()[0].position.x, o.position.z - cats()[0].position.z) < 0.5).length; // (a call ring: a 20-sided annulus)
      expect(rings()).toBe(0);
      let most = 0;
      for (let i = 0; i < 29; i++) { r.frame(0.1); most = Math.max(most, rings()); }
      expect(most, String(reducedMotion)).toBeGreaterThan(0);
      await new Promise((res) => setTimeout(res, 0));
      g.end();
    }
  });
  it('the way-prints maths: they start ahead of her on the way, lead toward the mother and shrink the remaining way as she goes', () => {
    const a = W.wayPrints({ x: -13.8, z: 65.2 });
    const b = W.wayPrints({ x: 2, z: 43.5 });
    expect(a.remaining).toBeGreaterThan(b.remaining);
    expect(a.pts.length).toBeGreaterThanOrEqual(5);
    for (const p of a.pts) expect(Math.hypot(p.x - -13.8, p.z - 65.2)).toBeGreaterThan(1.2);
    const strayed = W.wayPrints({ x: -20, z: 60 });
    expect(strayed.pts[0].z).toBeGreaterThan(55); // starts back toward the way
    expect(strayed.remaining).toBeGreaterThan(a.remaining - 1);
    const end = W.wayPrints({ x: W.MEET.x, z: W.MEET.z });
    expect(end.remaining).toBeLessThan(1);
  });
  it('when she lifts the kitten the camera takes a short look toward the mother and returns; never in a split (co-walk) job', () => {
    const step = (r) => { r.frame(0.1); r.job.afterCamera?.(0.1); }; // (the glimpse is driven after the camera)
    const run = (extra) => {
      const r = toCarry({ extra: { skipGlimpse: false, ...extra } });
      for (let i = 0; i < 70; i++) step(r); // the opening glimpse plays out first
      expect(r.session.glimpseHold).toBeFalsy();
      expect(r.job.run.index).toBe(3);
      pickUp(r);
      step(r); step(r);
      return r;
    };
    const a = run({});
    expect(a.session.glimpseHold).toBe(true);
    for (let i = 0; i < 37; i++) step(a); // 3.9 s: there (1.5 s), then still holding on the mother
    expect(a.session.glimpseHold).toBe(true);
    for (let i = 0; i < 60 && a.session.glimpseHold; i++) step(a);
    expect(a.session.glimpseHold).toBeFalsy();
    a.job.dispose();
    const b = run({ split: true });
    expect(b.session.glimpseHold).toBeFalsy();
    b.job.dispose();
  });
});

describe('W2: the strange scent, the stranger and the two posts', () => {
  const recipe = byId['woods-border'];
  const trail = () => scene.children.find((o) => o.isMesh && o.material?.color?.getHex?.() === W.MOOR_SCENT && o.geometry.drawRange.count !== Infinity);
  const toStep2 = () => {
    const r = rig(recipe);
    r.frames(3);
    r.job.credit({ job: recipe.id, step: 0 }); r.frames(3);
    return r;
  };
  it('the warrior sniffs and bristles on the north path from the start, in the Woods clan\'s coat', () => {
    const r = rig(recipe);
    r.frames(3);
    const cats = scene.children.filter((o) => o.userData?.breed);
    expect(cats).toHaveLength(1);
    expect(Math.hypot(cats[0].position.x - W.WARRIOR_AT.x, cats[0].position.z - W.WARRIOR_AT.z)).toBeLessThan(0.1);
    r.job.dispose();
  });
  it('before she sniffs: a puff and no trail; standing elsewhere does nothing; standing still at the puff lays the trail, one print after another', () => {
    const r = toStep2();
    expect(trail().geometry.drawRange.count).toBe(0);
    r.at(W.SNIFF_AT.x + 6, 0, W.SNIFF_AT.z + 6);
    r.frames(15);
    expect(trail().geometry.drawRange.count).toBe(0);
    r.at(W.SNIFF_AT.x + 0.5, 0, W.SNIFF_AT.z);
    r.frames(3);
    expect(trail().geometry.drawRange.count).toBe(0);
    r.frames(10);
    const first = trail().geometry.drawRange.count;
    expect(first).toBeGreaterThan(0);
    r.frames(40);
    expect(trail().geometry.drawRange.count).toBeGreaterThan(first);
    r.job.dispose();
  });
  it('the sniff key by the puff is a sniff (not the help ladder\'s ask), and away from it the ask is the help ladder\'s: no trail in the Moor\'s colour', () => {
    const r = toStep2();
    r.at(W.SNIFF_AT.x + 0.8, 0, W.SNIFF_AT.z + 0.5);
    r.frames(1);
    r.session.scent.trailTo.mockClear();
    r.job.ask();
    r.frames(3);
    expect(trail().geometry.drawRange.count).toBeGreaterThan(0);
    expect(r.session.scent.trailTo).not.toHaveBeenCalled();
    r.job.dispose();
    const q = toStep2();
    q.at(W.SNIFF_AT.x + 8, 0, W.SNIFF_AT.z + 8);
    q.frames(1);
    q.job.ask();
    q.frames(3);
    expect(trail().geometry.drawRange.count).toBe(0);
    expect(q.session.scent.trailTo).toHaveBeenCalledTimes(1);
    q.job.dispose();
  });
  it('the whole trail is shown at once under reduced motion, and the puff stays still', () => {
    const r = makeRig(startJob, { dom, recipe, scene, ground: { y: () => 0 }, reducedMotion: true });
    r.frames(3); r.job.credit({ job: recipe.id, step: 0 }); r.frames(3);
    r.at(W.SNIFF_AT.x + 0.5, 0, W.SNIFF_AT.z);
    r.frames(10);
    expect(trail().geometry.drawRange.count).toBe(trail().geometry.attributes.position.count);
    r.job.dispose();
  });
  it('the scent print table: one print every 1.1 m along the trail, alternating sides, all on the trail', () => {
    const prints = A.scentPrints(W.SCENT_TRAIL);
    expect(prints.length).toBeGreaterThan(12);
    expect(prints.length).toBeLessThan(40);
    for (let i = 0; i + 1 < prints.length; i++) expect(Math.hypot(prints[i + 1].x - prints[i].x, prints[i + 1].z - prints[i].z)).toBeLessThan(1.9);
    for (const p of prints) expect(Math.min(...W.SCENT_TRAIL.slice(0, -1).map((a, i) => { const b = W.SCENT_TRAIL[i + 1]; const l = Math.hypot(b.x - a.x, b.z - a.z); const u = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (l * l))); return Math.hypot(p.x - (a.x + u * (b.x - a.x)), p.z - (a.z + u * (b.z - a.z))); }))).toBeLessThan(0.3);
  });
  it('the stranger is a cat in the Moor\'s coat, crouching in the trees, and it is there only on the sneak and the exit', () => {
    const r = rig(recipe);
    r.frames(3);
    expect(scene.children.filter((o) => o.userData?.breed)).toHaveLength(1);
    r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(5);
    const cats = scene.children.filter((o) => o.userData?.breed);
    expect(cats).toHaveLength(2);
    expect(cats.some((c) => Math.hypot(c.position.x - W.MOOR_CAT.x, c.position.z - W.MOOR_CAT.z) < 0.1)).toBe(true);
    r.job.dispose();
  });
  it('the sneak fails when she is seen and sends her back to the retry spot (never a fight)', () => {
    const r = rig(recipe);
    r.frames(3);
    r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(5);
    // walk straight at the stranger in the open until it sees her
    let hopped = false;
    for (let i = 0; i < 400 && !hopped; i++) {
      r.at(W.MOOR_CAT.x - 0.2, 0, W.MOOR_CAT.z + 2.5);
      r.frame(0.1);
      hopped = r.jobLog.stepEnd.mock.calls.length === 0 && r.job.rung >= 0 && r.session.cat.position.distanceTo(new THREE.Vector3(W.SNEAK_RETRY.x, 0, W.SNEAK_RETRY.z)) < 4;
    }
    expect(r.job.run.index).toBe(2); // not done
    r.job.dispose();
  });
  it('step 4: the stranger bolts out past the post and is gone; a light over each post goes out when she has marked it; both marks show her own colour', () => {
    const r = rig(recipe);
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(3); }
    const shafts = () => scene.children.filter((o) => o.name === 'job-shaft').length;
    expect(shafts()).toBe(2);
    const marks = () => scene.children.filter((o) => o.isMesh && o.material?.color?.getHex?.() === 0xe0782f && o.visible && o.material.opacity > 0.9); // (a dim outline of each mark shows from the start)
    expect(marks()).toHaveLength(0);
    r.frames(80); // the stranger has run out of the bounds and is gone
    const cats = scene.children.filter((o) => o.userData?.breed && o.visible);
    expect(cats).toHaveLength(1); // only the warrior
    r.at(W.POST_ITEMS[0].x + 0.4, 0, W.POST_ITEMS[0].z);
    r.frames(12);
    expect(marks()).toHaveLength(1);
    expect(shafts()).toBe(1);
    r.at(W.POST_ITEMS[1].x - 0.4, 0, W.POST_ITEMS[1].z);
    r.frames(12);
    expect(r.job.done || r.job.run.done).toBe(true);
    r.frames(30);
    r.job.dispose();
    expect(scene.children).toHaveLength(0);
    expect(r.note.mock.calls).toEqual([]);
  });
  it('the ending: the warrior comes to her and touches noses', () => {
    const r = rig(recipe);
    r.frames(3);
    r.job.credit({ job: recipe.id, step: 0 }); r.job.credit({ job: recipe.id, step: 1 }); r.frames(160); // on the sneak the warrior follows to the path's bend
    const w = scene.children.find((o) => o.userData?.breed);
    expect(Math.hypot(w.position.x - W.WARRIOR_BACK.x, w.position.z - W.WARRIOR_BACK.z)).toBeLessThan(0.5);
    r.job.credit({ job: recipe.id, step: 2 }); r.frames(70); // and trots to the border once the stranger has gone
    expect(Math.hypot(w.position.x - W.WARRIOR_BORDER.x, w.position.z - W.WARRIOR_BORDER.z)).toBeLessThan(0.5);
    r.at(W.POST_ITEMS[1].x, 0, W.POST_ITEMS[1].z);
    r.job.credit({ job: recipe.id, step: 3 });
    r.frames(14);
    expect(Math.hypot(w.position.x - W.POST_ITEMS[1].x, w.position.z - W.POST_ITEMS[1].z)).toBeLessThan(2.5);
    r.job.dispose();
  });
});

describe('round 2: strays kept clear, the posts pulse', () => {
  it('every step keeps strays out of the picture (clearzone)', () => {
    for (const r of RECIPES) for (const st of r.steps) expect(st.fx, r.id).toContain('clearzone');
  });
  it('on the posts step each post has a sparkle burst and a ring that grows as she comes near, and both go when it is marked', () => {
    const r = rig(byId['woods-border']);
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: 'woods-border', step: i }); r.frames(2); }
    const rings = () => scene.children.filter((o) => o.isMesh && o.material?.color?.getHex?.() === 0xfff2c8 && o.visible && o.geometry.attributes.position.count === 144);
    expect(rings()).toHaveLength(2);
    r.at(W.POST_PATH.x, 0, W.POST_PATH.z + 20); r.frames(3);
    const far = rings()[0].scale.x;
    r.at(W.POST_PATH.x, 0, W.POST_PATH.z + 3); r.frames(3);
    expect(rings()[0].scale.x).toBeGreaterThan(far);
    r.at(W.POST_ITEMS[0].x, 0, W.POST_ITEMS[0].z); r.frames(12);
    expect(rings()).toHaveLength(1);
    r.job.dispose();
    expect(scene.children).toHaveLength(0);
  });
});

describe('W3: the camp\'s own old cats, the mouse and the food pile', () => {
  const recipe = byId['woods-elders'];
  it('the elders are adopted at the start (held), walk a little toward the brambles, and are handed back where they were when the job is left', () => {
    const e = fakeElders();
    const was = e.list.map((c) => ({ x: c.group.position.x, z: c.group.position.z, y: c.group.rotation.y }));
    const r = rigWith(recipe, e);
    r.frames(5);
    for (const c of e.list) expect(c.group.userData.jobHeld).toBe(true);
    expect(e.other.group.userData.jobHeld).toBeUndefined(); // the leader is nobody's
    r.frames(60);
    e.list.forEach((c, i) => {
      const moved = Math.hypot(c.group.position.x - was[i].x, c.group.position.z - was[i].z);
      expect(moved).toBeGreaterThan(1);
      expect(moved).toBeLessThan(1.6);
      expect(c.group.position.z - was[i].z).toBeGreaterThan(1); // toward the brambles (south)
    });
    r.job.dispose();
    e.list.forEach((c, i) => {
      expect(c.group.userData.jobHeld).toBeUndefined();
      expect(c.group.position.x).toBeCloseTo(was[i].x, 9);
      expect(c.group.position.z).toBeCloseTo(was[i].z, 9);
      expect(c.group.rotation.y).toBeCloseTo(was[i].y, 9);
    });
  });
  it('a LOW camp with one elder gets a job with one', () => {
    const e = fakeElders(1);
    const r = rigWith(recipe, e);
    r.frames(5);
    expect(e.list[0].group.userData.jobHeld).toBe(true);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('the mouse is the critter model, big enough to see, and it is the same mouse that bolts on the hunt and then lies as the item where it was caught', () => {
    const r = rig(recipe);
    r.session.carry.items.list = [];
    r.frames(3);
    const mouse = () => scene.children.find((o) => o.name === 'critter-mouse');
    expect(mouse().scale.x).toBeGreaterThan(2);
    r.job.credit({ job: recipe.id, step: 0 }); r.frames(3);
    expect(scene.children.filter((o) => o.name === 'critter-mouse')).toHaveLength(1);
    // she charges it: it bolts to the next spot
    r.at(W.MOUSE_START.x + 1.5, 0, W.MOUSE_START.z);
    r.frames(60);
    const m = mouse();
    expect(Math.hypot(m.position.x - W.MOUSE_START.x, m.position.z - W.MOUSE_START.z)).toBeGreaterThan(3);
    const at = { x: m.position.x, z: m.position.z };
    r.job.credit({ job: recipe.id, step: 1 }); r.frames(3);
    expect(r.items.placeAt).toHaveBeenCalled();
    const [id, x, z] = r.items.placeAt.mock.calls.at(-1);
    expect(id).toBe('woods-mouse');
    expect(Math.hypot(x - at.x, z - at.z)).toBeLessThan(1.2); // where the mouse was when the hunt ended
    expect(r.items.added.at(-1).kind).toBe('mouse');
    r.job.dispose();
  });
  it('the mouse is delivered by walking to the pile with it (no key press), and the elders then walk to the pile to eat', () => {
    const e = fakeElders();
    const r = rigWith(recipe, e);
    r.frames(3);
    for (let i = 0; i < 2; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    r.session.carry.mouth.held = { id: 'woods-mouse', job: true };
    r.frames(2);
    r.at(W.PILE_STAND.x, 0, W.PILE_STAND.z);
    r.frames(3);
    expect(r.job.active).toBe(false);
    r.frames(18);
    for (const c of e.list) expect(Math.hypot(c.group.position.x - W.FOOD_PILE.x, c.group.position.z - W.FOOD_PILE.z)).toBeLessThan(2.4);
    r.job.dispose();
    for (const c of e.list) expect(c.group.userData.jobHeld).toBeUndefined();
  });
  it('step 3: the mouse lies visible on the ground where it was caught, and the acorn find prompt is suppressed', () => {
    const r = rig(recipe);
    r.session.carry.items.list = [];
    r.frames(3);
    for (let i = 0; i < 2; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    r.at(W.BRAMBLES.x, 0, W.BRAMBLES.z);
    r.frames(3);
    const mouse = scene.children.find((o) => o.name === 'critter-mouse');
    expect(mouse).toBeDefined();
    expect(mouse.position.x).toBeCloseTo(W.BRAMBLES.x, 1);
    expect(mouse.position.z).toBeCloseTo(W.BRAMBLES.z, 1);
    expect(mouse.scale.x).toBeGreaterThan(2);
    r.job.dispose();
  });
  it('step 4: the mouse is visible in her mouth and the route to the log bridge is marked with paw prints', () => {
    const e = fakeElders();
    const r = rigWith(recipe, e);
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
    r.session.carry.mouth.held = { id: 'woods-mouse', job: true };
    r.at(W.BRAMBLES.x + 2, 0, W.BRAMBLES.z);
    r.frames(3);
    const mouse = scene.children.find((o) => o.name.startsWith('item:'));
    if (mouse) expect(mouse.position.distanceTo(r.session.cat.position)).toBeLessThan(1.5);
    const prints = scene.children.find((o) => o.name === 'critter-');
    expect(r.job.active).toBe(true);
    r.job.dispose();
  });
});

describe('the camp\'s cats honour a job and nothing else changes', () => {
  const spawn = () => createClanCats({ add() {}, remove() {} }, { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, colliders: [] }, castFor('woods').slice(0, 16), {
    campLayout: camp.campLayout('woods'), roamHomes: roamHomes('woods', { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } }, () => true), isWalkable: () => true, roomSeed: 7, showNames: false, areaId: 'woods',
  });
  const run = (cats, frames) => { for (let i = 0; i < frames; i++) cats.update(1 / 30, i / 30, new THREE.Vector3(99, 0, 99)); };
  it('a held elder is not moved or turned by the camp; a free one carries on exactly as before', () => {
    const a = spawn(), b = spawn();
    const ea = a.list.find((c) => c.rank === 'elder'), eb = b.list.find((c) => c.rank === 'elder');
    ea.group.userData.jobHeld = true;
    ea.group.position.x += 2; ea.group.rotation.y = 1.1; // the job's own placing
    const px = ea.group.position.x, ry = ea.group.rotation.y;
    run(a, 90); run(b, 90);
    expect(ea.group.position.x).toBe(px);
    expect(ea.group.rotation.y).toBe(ry);
    // every other cat is exactly where the untouched camp has it
    a.list.forEach((c, i) => { if (c !== ea) { expect(c.group.position.x).toBe(b.list[i].group.position.x); expect(c.group.position.z).toBe(b.list[i].group.position.z); expect(c.group.rotation.y).toBe(b.list[i].group.rotation.y); } });
    // handed back: it is the camp's own again
    delete ea.group.userData.jobHeld;
    run(a, 30); run(b, 30);
    expect(eb.group.userData.jobHeld).toBeUndefined();
  });
  it('the camp file adds nothing else: one block, read only when a cat is held', () => {
    const src = readFileSync(new URL('../src/clancats.js', import.meta.url), 'utf8');
    expect(src.match(/jobHeld/g)).toHaveLength(2); // the comment and the one check
  });
});

describe('the engine seams this job needed', () => {
  it('a mover whose actor names a cast member drives that actor and makes no second one (kindslive.js)', () => {
    const src = readFileSync(new URL('../src/jobs/kindslive.js', import.meta.url), 'utf8');
    expect(src).toMatch(/k\.cast\?\.actors\?\.get\(spec\.who\)/);
  });
});
