import './helpers/jobtools.js';
// The Crystal Cave's place job (src/jobs/places/crystal.js, crystalacts.js, crystaldata.js): the recipe, its words, its points (the real plan, walked), the live part (two bats of the job's own, ten of the cave's glow-bugs
// and Lumi, all driven through jobFlags), Lumi's errand and the written guide quieted on a job walk and handed back, and the flag. No person is in the job and nothing is built that stands still in the cave.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { floodFrom } from './helpers/flood.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();

const { loadCrystalStages } = await import('../src/world/crystalstages.js');
await loadCrystalStages();
const { build } = await import('../src/world/crystal.js');
const P = await import('../src/world/crystalplan.js');
const G = await import('../src/world/crystalgrottoplan.js');
const D = await import('../src/jobs/places/crystaldata.js');
const { RECIPES, NEEDS_PEOPLE } = await import('../src/jobs/places/crystal.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES, jobsApply, setJobsForced, storyDone } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { isWalkableAt } = await import('../src/player.js');
const { canReach, BASE_CLIMB_BUDGET } = await import('../src/climbing.js');
const { createProgression } = await import('../src/progression.js');
const { createCrystalCritters } = await import('../src/world/crystalcritters.js');
const { GATE_REACH } = await import('../src/gateways.js');
const { followMover, leadMover } = await import('../src/jobs/movers.js');

const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, FOLLOW, REACH, LEAD] = JOB.steps;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const area0 = build(new THREE.Scene());
const flood = floodFrom(area0, area0.spawn, (x, z) => isWalkableAt(area0, x, z));
const B = P.CRYSTAL_BOUNDS;
const inside = (p) => p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ;
const away = (p) => near(p, D.ARCH) > GATE_REACH + 0.3; // never walked into the gate

describe('the Crystal job: the recipe', () => {
  it('is one job in the place registry with the id the pick wants, and needs no person and no skill', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['crystal-bat']);
    expect(JOB.place).toBe('crystal');
    expect(RECIPES_BY_PLACE.crystal).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.crystal).toBe('function');
    expect(JOB_PLACES).toContain('crystal');
    expect(devRecipe('?jobs=1&jobdev=crystal-bat')).toBe(JOB);
    expect(planJob('crystal', { search: '' })).toBe(JOB);
    expect(NEEDS_PEOPLE).toBeUndefined();
    expect(JSON.stringify(JOB)).not.toMatch(/"type":"person"/);
    expect(JOB.needs).toBeUndefined();
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says: listen, follow (the drift), reach (the pup\'s ledge), lead (the pup home)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'reach', 'lead']);
    expect(FOLLOW.mover.type).toBe('follow');
    expect(LEAD.mover.type).toBe('lead');
    expect(LEAD.mover.trail).toBe(true); // the pup follows her footprints, so it never cuts across a wall
    expect(FOLLOW.mover.speed).toBeLessThan(2.4);
  });
  it('carries no words but a one-grapheme stamp; no light pillar, pool or stair glow; every step has a character', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const banned of ['shaft', 'lightpool', 'stairglow']) expect(fx).not.toContain(banned);
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      expect(s.handoff.actor ?? s.beacon.actor, s.kind).toBeTruthy();
      expect(s.beacon.shaft).toBeUndefined();
      expect(s.actors ?? []).toEqual([]);
    }
  });
  it('the cast is the cave\'s own Lumi, its own glow-bugs and two bats; every step names only cast members; the pup is big enough to find', () => {
    expect(JOB.cast.map((a) => a.who).sort()).toEqual(['bugs', 'lumi', 'mother', 'pup']);
    for (const s of JOB.steps) for (const who of [s.handoff.actor?.who, s.beacon.actor?.who, s.mover?.actor?.who].filter(Boolean)) expect(JOB.cast.map((a) => a.who)).toContain(who);
    expect(D.PUP_SCALE).toBeGreaterThanOrEqual(0.6);
    expect(D.BUG_COUNT).toBeLessThanOrEqual(12);
  });
  it('the job is not dealt until the whole of Lumi\'s story is told (step 7)', () => {
    setJobsForced(true);
    expect(jobsApply({ areaId: 'crystal', storyDone: storyDone('crystal', { crystal: { step: 6 } }) })).toBe(false);
    expect(jobsApply({ areaId: 'crystal', storyDone: storyDone('crystal', { crystal: { step: 7 } }) })).toBe(true);
    setJobsForced(null);
  });
});

describe('the Crystal job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/bat/);
    expect(jobText(JOB, 'finish')).toMatch(/crystals/);
  });
});

describe('the Crystal job: where things are', () => {
  it('the spawn, the arch and the shelf match the world\'s own', () => {
    expect(D.SPAWN).toEqual(P.CRYSTAL_SPAWN);
    expect(D.ARCH).toMatchObject({ x: P.ARCH.x, z: P.ARCH.z });
    expect(D.SHELF).toMatchObject({ x: G.SHELF.x, z: G.SHELF.z, y: G.SHELF_PERCH.y });
    expect(area0.perches.some((p) => p.x === D.SHELF.x && p.z === D.SHELF.z && p.y === D.SHELF.y)).toBe(true);
    expect(D.SHELF_FROM).toEqual(G.SHELF.reachFrom);
    expect(D.ARCH_LINTEL_Y).toBeCloseTo(P.ARCH.h - 0.25 - 0.09, 5);
    expect(D.MOTHER_AT.y).toBeLessThan(D.ARCH_LINTEL_Y);
    expect(D.MOTHER_AT.y).toBeGreaterThan(P.ARCH.h - 1.2);
    expect(Math.abs(D.PUP_AT.x - G.SHELF.x)).toBeLessThan(G.SHELF.w / 2); // on the shelf's top
    expect(near(D.PUP_AT, D.SHELF)).toBeLessThan(1);
    expect(D.SHELF_TOP).toBeCloseTo(P.crystalY(G.SHELF_MOUSE.x, G.SHELF_MOUSE.z) + G.SHELF.h, 2);
  });
  it('every where, retry and walking point is inside the cave, open ground, reached on foot from the spawn, and clear of the arch\'s gate', () => {
    const ground = [D.LISTEN_WHERE, D.FOLLOW_RETRY, D.FOLLOW_WHERE, D.REACH_RETRY, D.SHELF_FROM, D.PUP_HOME, D.LEAD_WHERE, ...D.BUG_PATH];
    for (const p of ground) { expect(inside(p)).toBe(true); expect(isWalkableAt(area0, p.x, p.z), JSON.stringify(p)).toBe(true); expect(flood.reachesWithin(p.x, p.z, 0.6), JSON.stringify(p)).toBe(true); expect(away(p), JSON.stringify(p)).toBe(true); }
    for (const s of JOB.steps) expect(inside(s.where)).toBe(true);
    expect(away(D.PUP_HOME)).toBe(true);
  });
  it('the drift\'s whole way (every half metre) is open ground, and the first step ends a hearing\'s distance from the spawn', () => {
    for (let i = 0; i + 1 < D.BUG_PATH.length; i++) {
      const a = D.BUG_PATH[i], b = D.BUG_PATH[i + 1], n = Math.ceil(near(a, b) / 0.5);
      for (let j = 0; j <= n; j++) { const x = a.x + ((b.x - a.x) * j) / n, z = a.z + ((b.z - a.z) * j) / n; expect(isWalkableAt(area0, x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); }
    }
    expect(near(D.LISTEN_WHERE, D.SPAWN)).toBeGreaterThan(D.LISTEN_WHERE.r + 1); // she must walk to finish it
  });
  it('the shelf is one hop of the base climb budget (no skill), and the floor round it is too low to count as the shelf\'s height', () => {
    expect(canReach(D.SHELF, D.SHELF_FROM, P.crystalY(D.SHELF_FROM.x, D.SHELF_FROM.z), BASE_CLIMB_BUDGET)).toBe(true);
    expect(D.SHELF.y - P.crystalY(D.SHELF_FROM.x, D.SHELF_FROM.z)).toBeLessThanOrEqual(1.4);
    expect(JOB.steps[2].where.y).toBe(D.SHELF.y);
    for (let a = 0; a < 24; a++) for (const r of [0.4, 0.8, 1.2, 1.6]) {
      const x = REACH.where.x + Math.cos((a / 24) * 6.283) * r, z = REACH.where.z + Math.sin((a / 24) * 6.283) * r;
      expect(P.crystalY(x, z), 'standing on the floor beside the shelf is not the shelf\'s height').toBeLessThan(REACH.where.y - 0.3);
    }
  });
  it('step 1 is readable from the spawn (the mother within sight, ahead of her), and every hand-off is within sight (or hearing, with a sound) of where the last step ended', () => {
    expect(near(D.MOTHER_AT, D.SPAWN)).toBeLessThan(10);
    expect(D.MOTHER_AT.z).toBeLessThan(D.SPAWN.z);
    for (let i = 1; i < JOB.steps.length; i++) expect(near(JOB.steps[i - 1].where, JOB.steps[i].handoff.at)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
  });
  it('the lead\'s home is south of the arch, and the pup\'s way (shelf to home) never needs the cat to go through the gate', () => {
    expect(D.PUP_HOME.z).toBeGreaterThan(D.ARCH.z + GATE_REACH);
    expect(D.LEAD_WHERE.z - D.LEAD_WHERE.r).toBeGreaterThan(D.ARCH.z - 0.1);
  });
});

// ---- the live part ---------------------------------------------------------------------------------------------
let dom, scene, flags;
const makeFlags = () => ({ lumi: { on: false, glow: 0, yaw: 0, yawNow: 0.3, x: 3.4, z: 21.2 }, bugs: { on: false, n: 0, size: 1, pts: Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0 })) } });
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); flags = makeFlags(); });
afterEach(() => dom.restore());
function rig(extra = {}, { withFlags = true } = {}) {
  const r = makeRig((c) => { if (withFlags) c.session.areaData = { jobFlags: flags }; return startJob(c); }, { dom, recipe: JOB, scene, ground: { y: (x, z) => P.crystalY(x, z) }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const named = (n) => scene.children.filter((o) => o.name === n);
const noteMsgs = (r) => r.note.mock.calls.map((c) => c[1]?.message ?? c[1]);

describe('the Crystal job: what is on screen at once (budgets)', () => {
  it('in every step: two bats and nothing else solid, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      expect(named('crystal-mother'), `step ${i}`).toHaveLength(1);
      expect(named('crystal-pup'), `step ${i}`).toHaveLength(1);
      expect(scene.children.filter((o) => o.name === 'person-actor')).toHaveLength(0);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
    expect(named('crystal-mother')).toHaveLength(0);
    expect(named('crystal-pup')).toHaveLength(0);
    expect(flags.bugs.on).toBe(false);
    expect(flags.lumi.on).toBe(false);
  });
});

describe('the Crystal job: the bats', () => {
  it('the mother hangs head down under the arch\'s lintel, in front of its door of light; the pup clings to the shelf, over its top', () => {
    const r = rig();
    r.frames(10);
    const m = named('crystal-mother')[0], pup = named('crystal-pup')[0];
    expect(m.position.x).toBeCloseTo(D.MOTHER_AT.x, 3); expect(m.position.y).toBeCloseTo(D.MOTHER_AT.y, 3); expect(m.position.z).toBeCloseTo(D.MOTHER_AT.z, 3);
    expect(m.children[0].rotation.z).toBeCloseTo(-Math.PI / 2, 1); // head down
    expect(near(pup.position, D.PUP_AT)).toBeLessThan(0.05);
    expect(pup.position.y).toBeCloseTo(D.PUP_AT.y, 3);
    expect(pup.position.y).toBeGreaterThan(P.crystalY(G.SHELF_MOUSE.x, G.SHELF_MOUSE.z) + G.SHELF.h); // over the drawn top of the shelf, not in it
    expect(pup.scale.x).toBeGreaterThanOrEqual(0.6);
    r.job.dispose();
  });
  it('a call spreads the wings and they fold again; the pup stays on its shelf until she leads it, and the mother stays under the arch through steps 1-3', () => {
    const r = rig();
    const m = named('crystal-mother')[0], wing = m.children[0].children[1]; // the right wing's pivot
    r.frames(2);
    const folded = wing.rotation.x;
    let moved = false;
    for (let i = 0; i < 40; i++) { r.frame(0.1); if (Math.abs(wing.rotation.x - folded) > 0.15) moved = true; }
    expect(moved).toBe(false); // (she hangs quiet through the first step: the lead is Lumi and the hall, not the mother's wings)
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(2);
    for (let i = 0; i < 40; i++) { r.frame(0.1); if (Math.abs(wing.rotation.x - folded) > 0.15) moved = true; }
    expect(moved).toBe(true); // she calls every few seconds in the steps after
    for (let i = 1; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(5); expect(near(m.position, D.MOTHER_AT)).toBeLessThan(0.01); expect(near(named('crystal-pup')[0].position, D.PUP_AT)).toBeLessThan(0.01); }
    r.job.dispose();
  });
  it('the pup, led, flutters after her over the real floor, from the shelf back to its mother, and a walked path never sticks it: it ends at its home within the lead\'s 1.5 m', () => {
    const r = rig();
    r.at(D.SHELF_FROM.x, P.crystalY(D.SHELF_FROM.x, D.SHELF_FROM.z), D.SHELF_FROM.z); // (she is by the shelf when the lead begins)
    for (let i = 0; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    const pup = named('crystal-pup')[0];
    const way = [{ x: D.SHELF_FROM.x, z: D.SHELF_FROM.z }, { x: -22, z: 22.6 }, { x: -16, z: 24.5 }, { x: -9, z: 25.8 }, { x: -3, z: 27 }, { x: 0, z: 26.2 }];
    expect(way.every((p) => isWalkableAt(area0, p.x, p.z))).toBe(true);
    let minLift = 9, maxFar = 0, leg = 0, cat = { ...way[0] };
    r.at(cat.x, P.crystalY(cat.x, cat.z), cat.z);
    for (let n = 0; n < 6000 && !r.job.done; n++) {
      const to = way[Math.min(leg + 1, way.length - 1)], d = near(cat, to);
      if (d < 0.2) leg = Math.min(leg + 1, way.length - 2); else { cat = { x: cat.x + ((to.x - cat.x) / d) * 0.08, z: cat.z + ((to.z - cat.z) / d) * 0.08 }; }
      r.at(cat.x, P.crystalY(cat.x, cat.z), cat.z);
      r.frame(0.05);
      minLift = Math.min(minLift, pup.position.y - P.crystalY(pup.position.x, pup.position.z));
      maxFar = Math.max(maxFar, near(pup.position, cat));
      expect(inside(pup.position)).toBe(true);
    }
    expect(r.job.done, `the job finished when she walked it (step ${r.job.run?.index}, pup ${pup.position.x.toFixed(1)},${pup.position.z.toFixed(1)}, cat ${cat.x.toFixed(1)},${cat.z.toFixed(1)}, leg ${leg})`).toBe(true);
    expect(minLift).toBeGreaterThan(0.3); // never down in the rock
    expect(maxFar).toBeLessThan(D.LEAD.call + 1);
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
  });
  it('the pup waits for a cat who stays far behind (the lead\'s own rule) and never runs ahead alone', () => {
    const r = rig();
    for (let i = 0; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    const pup = named('crystal-pup')[0];
    r.at(-24, 0.4, 22);
    r.frames(10);
    r.at(-24, 0.4, 22 + 20);
    r.frames(60);
    expect(near(pup.position, D.PUP_AT)).toBeLessThan(3.5);
    r.job.dispose();
  });
});

describe('the Crystal job: the drift and Lumi (the cave\'s own, driven)', () => {
  it('ten of the cave\'s glow-bugs are driven from the first frame, near the hall\'s mouth, and wait there for a cat who is far; the world is told how many and how big', () => {
    const r = rig();
    r.at(0, 0, 28);
    r.frames(5);
    expect(flags.bugs.on).toBe(true);
    expect(flags.bugs.n).toBe(D.BUG_COUNT);
    expect(flags.bugs.size).toBeGreaterThan(1);
    for (let i = 0; i < flags.bugs.n; i++) expect(near(flags.bugs.pts[i], D.BUG_START)).toBeLessThan(D.BUG_RING + 0.2);
    r.job.dispose();
  });
  it('the drift leads her west along the hall to the forge: a cat who keeps three metres behind sees it reach the end of its path, over open ground', () => {
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(2);
    let cat = { x: D.BUG_START.x + 3, z: D.BUG_START.z };
    for (let n = 0; n < 1500 && !(r.job.run.index >= 2); n++) {
      const c = { x: flags.bugs.pts[0].x, z: flags.bugs.pts[0].z };
      cat = { x: c.x + 3, z: c.z + 1 };
      r.at(cat.x, 0, cat.z);
      r.frame(0.1);
      for (const q of flags.bugs.pts.slice(0, flags.bugs.n)) expect(inside(q)).toBe(true);
    }
    expect(r.job.run.index).toBeGreaterThanOrEqual(2);
    r.job.dispose();
  });
  it('Lumi turns toward the hall and glows for a few seconds, then she is the cave\'s again; a dispose lets her go at once', () => {
    const r = rig();
    r.frames(15);
    expect(flags.lumi.on).toBe(true);
    expect(flags.lumi.glow).toBeGreaterThan(0.5);
    const want = Math.atan2(D.HALL_LOOK.x - flags.lumi.x, D.HALL_LOOK.z - flags.lumi.z);
    expect(Math.abs(Math.atan2(Math.sin(flags.lumi.yaw - want), Math.cos(flags.lumi.yaw - want)))).toBeLessThan(0.2);
    r.frames(D.LUMI_HOLD * 10 + 20);
    expect(flags.lumi.on).toBe(true); // (the first step has her wait at the hall's mouth longer)
    r.frames((D.LUMI_WAIT - D.LUMI_HOLD) * 10 + 20);
    expect(flags.lumi.on).toBe(false);
    expect(flags.lumi.to).toBeNull();
    expect(flags.lumi.glow).toBe(0);
    const r2 = rig();
    r2.frames(10);
    expect(flags.lumi.on).toBe(true);
    r2.job.dispose();
    expect(flags.lumi.on).toBe(false);
    expect(flags.bugs.on).toBe(false);
    r.job.dispose();
  });
  it('a walk with no jobFlags at all (a bare scene) still runs: a stand-in glow, no error; the stand-in is freed with the job', () => {
    const r = rig({}, { withFlags: false });
    r.frames(10);
    expect(named('crystal-bugs')).toHaveLength(1);
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
    expect(named('crystal-bugs')).toHaveLength(0);
  });
  it('the world lets go after the finish and after a crash: no flag is left on', () => {
    const r2 = rig();
    for (let i = 0; i < JOB.steps.length; i++) { r2.frames(2); r2.job.credit({ job: JOB.id, step: i }); }
    r2.frames(60);
    expect(flags.bugs.on).toBe(false);
    expect(flags.lumi.on).toBe(false);
    expect(named('crystal-mother')).toHaveLength(0);
    expect(noteMsgs(r2)).toEqual([]);
  });
  it('under reduced motion the finish is a still pose and nothing errors', () => {
    const rr = rig({ reducedMotion: true });
    for (let i = 0; i < JOB.steps.length; i++) { rr.frames(2); rr.job.credit({ job: JOB.id, step: i }); }
    rr.frames(5);
    expect(noteMsgs(rr)).toEqual([]);
    rr.frames(40);
    expect(flags.bugs.on).toBe(false);
  });
});

describe('the Crystal job: the first step\'s lead is Lumi and the hall, not the mother', () => {
  it('the hand-off and the beacon look and sound toward the hall\'s mouth (not the arch), by Lumi, and the mother\'s spread wings are not part of it', () => {
    expect(LISTEN.handoff.actor.who).toBe('lumi');
    expect(LISTEN.beacon.actor.who).toBe('lumi');
    expect(LISTEN.handoff.sound).toBe('squeak');
    for (const c of [LISTEN.handoff, LISTEN.beacon]) { expect(c.at.x).toBeLessThan(D.ARCH.x - 5); expect(near(c.at, D.ARCH)).toBeGreaterThan(8); }
    expect(near(D.LUMI_PAUSE, D.LISTEN_WHERE)).toBeLessThan(D.LISTEN_WHERE.r);
  });
});

describe('the Crystal job: Lumi\'s errand and the written guide sit out and come back', () => {
  const lifeFor = (jobActive) => {
    dom.restore(); // (the cave's life draws textures: the canvas document, not the rig's)
    const progression = createProgression(memoryStorage());
    progression.state.crystal = { ...progression.state.crystal, step: 7 };
    progression.addPoints(0);
    const sc = new THREE.Scene();
    const placed = build(sc);
    const life = placed.life({ scene: sc, progression, reducedMotion: false, tier: null, audio: null, roomSeed: 5, visits: 3, jobActive, sendEvent: () => {}, log: { count: () => 0, awardOnce: () => 0, startWalk() {} } });
    const props = () => sc.children.filter((o) => /^crystal:errand/.test(o.name ?? '')).length;
    const guideOn = () => !!globalThis.document?.querySelector?.('[data-crystal-guide]');
    return { life, sc, placed, props, guideOn };
  };
  it('the cave\'s own Lumi drifts to the hall\'s mouth, pauses there, and is not walked through a collider', () => {
    const c = lifeFor(true);
    Object.assign(c.placed.jobFlags.lumi, { on: true, glow: 1, yaw: 0, to: { x: D.LUMI_PAUSE.x, z: D.LUMI_PAUSE.z } });
    const cat = { x: 0, y: 0, z: 28 };
    const f = c.placed.jobFlags.lumi;
    c.life.update(0.1, 1, cat, null, { cat: { rotation: { y: 0 } } });
    const start = { x: f.x, z: f.z };
    for (let i = 0; i < 200; i++) c.life.update(0.1, 2 + i * 0.1, cat, null, { cat: { rotation: { y: 0 } } });
    expect(near(f, D.LUMI_PAUSE)).toBeLessThan(0.6);
    expect(near(start, D.LUMI_PAUSE)).toBeGreaterThan(near(f, D.LUMI_PAUSE));
    f.on = false; f.to = null;
    c.life.dispose();
  });
  it('a normal walk has the errand and the guide and no restoreErrand; a job walk has neither until it is handed back', () => {
    const a = lifeFor(false);
    expect(a.props()).toBeGreaterThan(0);
    expect(a.life.errand).toBeTruthy();
    expect(a.life.guide).toBeTruthy();
    expect(a.life.restoreErrand).toBeUndefined();
    a.life.dispose();
    const b = lifeFor(true);
    expect(b.props()).toBe(0);
    expect(b.life.errand).toBeNull();
    expect(b.life.guide).toBeNull();
    expect(typeof b.life.restoreErrand).toBe('function');
    b.life.update(0.1, 1, { x: 0, y: 0, z: 28 }, null, { cat: { rotation: { y: 0 } } }); // runs with neither
    b.life.restoreErrand();
    expect(b.props()).toBeGreaterThan(0);
    expect(b.life.errand).toBeTruthy();
    expect(b.life.guide).toBeTruthy();
    b.life.update(0.1, 2, { x: 0, y: 0, z: 28 }, null, { cat: { rotation: { y: 0 } } });
    b.life.dispose();
  });
  it('a walk with no job gives the critters no job flags at all: the old glow-bug code runs (flags set from outside change nothing)', () => {
    const a = lifeFor(false);
    Object.assign(a.placed.jobFlags.bugs, { on: true, n: 5, size: 3 });
    a.life.update(0.1, 1, { x: 0, y: 0, z: 28 }, null, { cat: { rotation: { y: 0 } } });
    const bugs = a.sc.getObjectByName('crystal:bugs');
    expect(bugs.material.size).toBeCloseTo(0.2, 6);
    a.life.dispose();
    const b = lifeFor(true);
    Object.assign(b.placed.jobFlags.bugs, { on: true, n: 5, size: 3 });
    b.life.update(0.1, 1, { x: 0, y: 0, z: 28 }, null, { cat: { rotation: { y: 0 } } });
    expect(b.sc.getObjectByName('crystal:bugs').material.size).toBeCloseTo(0.6, 6); // (a job walk does)
    b.life.dispose();
  });
  it('a job that ended mid-walk (a crash, a walk left early) keeps the errand away, brings the guide back, and lets Lumi and the bugs go', () => {
    const c = lifeFor(true);
    c.placed.jobFlags.lumi.on = true; c.placed.jobFlags.bugs.on = true;
    c.life.restoreErrand({ midWalk: true });
    expect(c.props()).toBe(0);
    expect(c.life.errand).toBeNull();
    expect(c.life.guide).toBeTruthy();
    expect(c.placed.jobFlags.lumi.on).toBe(false);
    expect(c.placed.jobFlags.bugs.on).toBe(false);
    c.life.dispose();
  });
  it('a job walk\'s life posts no prompt anywhere on the job\'s route (not the errand, the forge, the cart, the boat or the pads)', () => {
    const c = lifeFor(true);
    const cat = { x: 0, y: 0, z: 30 };
    const way = [{ x: 0, z: 28 }, D.LISTEN_WHERE, ...D.BUG_PATH, D.REACH_RETRY, D.SHELF_FROM, D.SHELF, D.PUP_HOME];
    for (let i = 0; i + 1 < way.length; i++) for (let u = 0; u <= 1; u += 0.1) {
      Object.assign(cat, { x: way[i].x + (way[i + 1].x - way[i].x) * u, z: way[i].z + (way[i + 1].z - way[i].z) * u });
      c.life.update(0.05, 1, cat, null, { cat: { rotation: { y: 0 } } });
      expect(c.life.promptAt(cat), JSON.stringify(cat)).toBeNull();
    }
    c.life.dispose();
  });
  it('Lumi stands still, faces where the job says and glows while driven, and follows again once let go', () => {
    const c = lifeFor(true);
    const jf = c.placed.jobFlags.lumi;
    const cat = { x: 0, y: 0, z: 28 };
    const sess = { cat: { rotation: { y: 0 } } };
    for (let i = 0; i < 20; i++) c.life.update(0.1, i * 0.1, cat, null, sess);
    expect(Math.abs(jf.x - 3.4)).toBeLessThan(6); // she followed (the story is told)
    Object.assign(jf, { on: true, yaw: 1.25, glow: 1 });
    const at = { x: jf.x, z: jf.z };
    for (let i = 0; i < 20; i++) c.life.update(0.1, 3 + i * 0.1, { x: 0, y: 0, z: 40 }, null, sess);
    expect(near(c.life.lumi.lumi, at)).toBeLessThan(0.001);
    expect(c.life.lumi.lumi.yaw).toBeCloseTo(1.25, 5);
    const halo = c.sc.children.find((o) => o.name === 'crystal:lumi:halo');
    expect(halo.scale.x).toBeGreaterThan(2.3);
    jf.on = false;
    for (let i = 0; i < 20; i++) c.life.update(0.1, 6 + i * 0.1, { x: 0, y: 0, z: 40 }, null, sess);
    expect(halo.scale.x).toBeCloseTo(1.5, 5); // (her own lit-tail size: the job's extra is gone)
    expect(near(c.life.lumi.lumi, at)).toBeGreaterThan(0.3); // she follows again
    c.life.dispose();
  });
  it('the critters leave the cluster of driven bugs where the job says, bigger, and put every bug back when it lets go, also under reduced motion', () => {
    for (const reducedMotion of [false, true]) {
      const sc = new THREE.Scene();
      const jf = makeFlags();
      const crit = createCrystalCritters({ scene: sc, reducedMotion, tier: null, jobFlags: jf });
      crit.update(0.05);
      const pos = () => crit.bugs.pts.geometry.attributes.position;
      const before = [pos().getX(0), pos().getZ(0)];
      Object.assign(jf.bugs, { on: true, n: 3, size: 2 });
      jf.bugs.pts.slice(0, 3).forEach((q, i) => Object.assign(q, { x: -10 + i, y: 1.5, z: 24 }));
      crit.update(0.05);
      expect([pos().getX(0), pos().getY(0), pos().getZ(0)]).toEqual([-10, 1.5, 24]);
      expect(pos().getX(3)).not.toBe(-7); // the fourth is the cave's again
      expect(crit.bugs.pts.material.size).toBeCloseTo(0.4, 5);
      jf.bugs.on = false;
      crit.update(0.05);
      expect(crit.bugs.pts.material.size).toBeCloseTo(0.2, 5);
      if (reducedMotion) expect([pos().getX(0), pos().getZ(0)]).toEqual(before);
      crit.dispose();
    }
  });
});

describe('the pure movers on the real plan', () => {
  it('the drift\'s follow mover reaches the end of its path for a cat who keeps close, and the lead mover brings the pup home along her footprints', () => {
    const fm = followMover({ path: D.BUG_PATH, wake: 4.5, lag: 9, speed: D.BUG_SPEED });
    let s = fm.init();
    for (let i = 0; i < 4000 && !s.done; i++) s = fm.step(s, { x: s.x + 2, z: s.z + 1.5, running: false }, 0.1);
    expect(s.done).toBe(true);
    expect(near(s, D.BUG_END)).toBeLessThan(0.1);
    const lm = leadMover({ start: D.PUP_AT, home: D.PUP_HOME, near: D.LEAD.near, far: D.LEAD.far, call: D.LEAD.call, speed: D.LEAD.speed, trail: true });
    let l = lm.init();
    const cat = { x: D.SHELF_FROM.x, z: D.SHELF_FROM.z, running: false };
    for (let i = 0; i < 9000 && !l.done; i++) { const to = { x: 0, z: 26.2 }; const d = near(cat, to) || 1; cat.x += ((to.x - cat.x) / d) * Math.min(0.16, d); cat.z += ((to.z - cat.z) / d) * Math.min(0.16, d); l = lm.step(l, cat, 0.1); }
    expect(l.done).toBe(true);
  });
});

describe('the Crystal job: a visible first step and a clear way back (clarity pass, 2026-12-11)', () => {
  const bugY = () => flags.bugs.pts[0].y - P.crystalY(flags.bugs.pts[0].x, flags.bugs.pts[0].z);
  const arch = () => named('cue:pillar');

  it('the words, the step list, the ids and the radii are as they were', () => {
    expect([JOB.id, JOB.place, JOB.noticeR, JOB.icon, JOB.premise, JOB.finish, JOB.ending]).toEqual(['crystal-bat', 'crystal', 5.5, 'batpup', 'crystal.job.bat.premise', 'crystal.job.bat.finish', 'crystal-reunion']);
    expect(JOB.cast.map((a) => a.who)).toEqual(['lumi', 'bugs', 'pup', 'mother']);
    expect(JOB.steps.map((s) => [s.kind, s.where.r, s.stamp])).toEqual([['listen', 2, '🦇'], ['follow', 2.2, '✨'], ['reach', 1.6, '🧗'], ['lead', 2.6, '💜']]);
    expect(JOB.steps.map((s) => s.state)).toEqual(['she is at the mouth of the west hall', 'the glow-bugs have settled in the hall by the forge', 'she is up on the shelf beside the pup', 'the pup is by its mother under the arch']);
    expect(JOB.steps.map((s) => s.kidSays)).toEqual([
      'Lumi glows and floats ahead to the dark hall, and something squeaks in there! I go that way.',
      'The glow-bugs float away down the dark hall and wait for me every time I fall behind. I follow them to the forge.',
      'There is the baby bat, hanging on the stone shelf! I hop up beside it.',
      'The baby bat flutters after me, and its mother is squeaking under the arch! I take it back across the hall.',
    ]);
    expect(LINES[JOB.premise]).toBe('A baby bat is lost in the dark, and its mother is squeaking.');
  });
  it('step 1 is not done when the job is noticed: from any side she is noticed 3 m or more short of the listen spot', () => {
    expect(JOB.noticeAt).toBeUndefined();
    expect(JOB.noticeR - near(LISTEN.handoff.at, LISTEN.where) - LISTEN.where.r).toBeGreaterThanOrEqual(3);
    expect(near(D.SPAWN, D.LISTEN_WHERE)).toBeGreaterThan(JOB.noticeR);
    expect(isWalkableAt(area0, D.LUMI_PAUSE.x, D.LUMI_PAUSE.z)).toBe(true);
    const r = rig();
    r.at(0, 0, 28);
    r.frames(10);
    expect(r.job.run.index).toBe(0);
    r.job.dispose();
  });
  it('arriving is seen: the drift rests low and Lumi glows softly, then the drift lifts off by her side and Lumi flares', () => {
    const r = rig();
    r.at(0, 0, 28);
    r.frames(15);
    expect(bugY()).toBeLessThan(0.9);
    const soft = flags.lumi.glow;
    r.at(D.LISTEN_WHERE.x, 0, D.LISTEN_WHERE.z);
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(12);
    expect(flags.lumi.glow).toBeGreaterThan(soft * 2);
    expect(bugY()).toBeGreaterThan(1);
    expect(near(D.BUG_START, D.LISTEN_WHERE) + D.LISTEN_WHERE.r, 'the drift wakes for her at once').toBeLessThan(4.5);
    r.job.dispose();
  });
  it('the pup clings bigger than life, in pale rings while the drift leads there, and is its own size once it follows', () => {
    const r = rig();
    r.frames(5);
    const pup = named('crystal-pup')[0];
    expect(pup.visible).toBe(true);
    expect(pup.scale.x).toBeCloseTo(D.PUP_PERCH_SCALE, 3);
    expect(D.PUP_PERCH_SCALE).toBeGreaterThanOrEqual(D.PUP_SCALE * 1.5);
    expect(FOLLOW.beacon.ringAt).toEqual({ ...D.PUP_AT });
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(5);
    const rings = named('cue:rings');
    expect(rings).toHaveLength(1);
    expect(near(rings[0].position, D.PUP_AT)).toBeLessThan(0.01);
    for (let i = 1; i < 3; i++) r.job.credit({ job: JOB.id, step: i });
    r.at(-19, P.crystalY(-19, 23), 23); // she sets off: it takes wing after her
    r.frames(60);
    expect(pup.scale.x).toBeCloseTo(D.PUP_SCALE, 1);
    r.job.dispose();
  });
  it('once the pup follows, the shared pillar stands under the arch (not before), and goes with the job', () => {
    const r = rig();
    r.at(-19, P.crystalY(-19, 23), 23); // far from the arch (the pillar fades as she gets near it)
    for (let i = 0; i < 3; i++) { r.frames(2); expect(arch(), `step ${i}`).toHaveLength(0); r.job.credit({ job: JOB.id, step: i }); }
    r.frames(5);
    expect(arch()).toHaveLength(1);
    expect(arch()[0].visible).toBe(true);
    expect(near(arch()[0].position, D.ARCH)).toBeLessThan(1);
    expect(draws(scene)).toBeLessThanOrEqual(60);
    expect(casters(scene)).toBe(0);
    r.job.dispose();
    expect(arch()).toHaveLength(0);
  });
  it('under reduced motion the marks are there and still', () => {
    const r = rig({ reducedMotion: true });
    r.frames(5);
    expect(named('crystal-pup')[0].scale.x).toBeCloseTo(D.PUP_PERCH_SCALE, 3);
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(2);
    const ringSizes = () => named('cue:rings')[0].children.map((m) => m.scale.x);
    const a = ringSizes();
    r.frames(7);
    expect(ringSizes()).toEqual(a);
    r.job.credit({ job: JOB.id, step: 1 });
    r.job.credit({ job: JOB.id, step: 2 });
    r.frames(2);
    const p = () => [arch()[0].position.toArray(), arch()[0].scale.toArray()];
    const b = p();
    r.frames(7);
    expect(p()).toEqual(b);
    r.job.dispose();
  });
});
