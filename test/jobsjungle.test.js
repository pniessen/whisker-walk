import './helpers/jobtools.js';
// The Jungle Lodge's place job (src/jobs/places/jungle.js, jungleacts.js, jungledata.js): the recipe, its words, its points (the real plan, walked), the live part (two of the world's macaws driven through
// jobFlags, the hopping chick, the nest), Mossy's errand quieted on a job walk and handed back, and the flag. NO `people` kit is in the rig: nothing in this job is a person.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { floodFrom } from './helpers/flood.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();

const { loadJungleStages } = await import('../src/world/junglestages.js');
await loadJungleStages();
const { build } = await import('../src/world/jungle.js');
const P = await import('../src/world/jungleplan.js');
const W = await import('../src/world/junglewingplan.js');
const D = await import('../src/jobs/places/jungledata.js');
const { RECIPES, NEEDS_PEOPLE } = await import('../src/jobs/places/jungle.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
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
const { createJungleCritters } = await import('../src/world/junglecritters.js');
const { DELIVER_HEIGHT } = await import('../src/jobs/kinds.js');

const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, FOLLOW, GRAB, DELIVER] = JOB.steps;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const area0 = build(new THREE.Scene());
const flood = floodFrom(area0, area0.spawn, (x, z) => isWalkableAt(area0, x, z));
const B = P.JUNGLE_BOUNDS;
const inside = (p) => p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ;

describe('the Jungle job: the recipe', () => {
  it('is one job, in the place registry, with the id the pick wants, and needs no person', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['jungle-chick']);
    expect(JOB.place).toBe('jungle');
    expect(RECIPES_BY_PLACE.jungle).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.jungle).toBe('function');
    expect(JOB_PLACES).toContain('jungle');
    expect(devRecipe('?jobs=1&jobdev=jungle-chick')).toBe(JOB);
    expect(planJob('jungle', { search: '' })).toBe(JOB);
    expect(NEEDS_PEOPLE).toBeUndefined();
    expect(JSON.stringify(JOB)).not.toMatch(/"type":"person"/);
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says: listen, follow (the chick), carry (grab), carry (delivered at the nest\'s height)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'carry', 'carry']);
    expect(ITEM_KINDS).toContain('parrotchick');
    expect(GRAB.itemKind).toBe('parrotchick');
    expect(GRAB.grab).toBe(true);
    expect(DELIVER.item).toBe(GRAB.item);
    expect(FOLLOW.mover.type).toBe('follow');
    expect(FOLLOW.mover.speed).toBeLessThan(2.4); // a hopping chick, not a runner
    expect(DELIVER.where.y).toBe(W.branchY());
  });
  it('carries no words but a one-grapheme stamp; no light pillar, pool or stair glow; every step has a character (a parrot or the chick)', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const banned of ['shaft', 'lightpool', 'stairglow']) expect(fx).not.toContain(banned);
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      expect(s.handoff.actor ?? s.beacon.actor, s.kind).toBeTruthy();
      expect(s.beacon.shaft).toBeUndefined();
    }
  });
  it('the cast is the nest, the two parrots, the chick and the nest\'s own chick: no second copy of anything, and every step names only cast members', () => {
    expect(JOB.cast.map((a) => a.who).sort()).toEqual(['chick', 'guide', 'mum', 'nest', 'sibling']);
    expect(JOB.cast.filter((a) => a.type === 'jungle-macaw').map((a) => a.slot).sort()).toEqual([0, 1]);
    for (const s of JOB.steps) {
      expect(s.actors ?? []).toEqual([]);
      for (const who of [s.handoff.actor?.who, s.beacon.actor?.who, s.mover?.actor?.who].filter(Boolean)) expect(JOB.cast.map((a) => a.who)).toContain(who);
    }
  });
  it('needs no skill (the nest is one hop) and the job is not dealt until Mossy\'s story is told', () => {
    expect(JOB.needs).toBeUndefined();
    setJobsForced(true);
    expect(jobsApply({ areaId: 'jungle', storyDone: storyDone('jungle', { jungle: { step: 6 } }) })).toBe(false);
    expect(jobsApply({ areaId: 'jungle', storyDone: storyDone('jungle', { jungle: { step: 7 } }) })).toBe(true);
    setJobsForced(null);
  });
});

describe('the Jungle job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/parrot/);
    expect(jobText(JOB, 'finish')).toMatch(/nest/);
  });
  it('the chick has a name for the E prompt', () => { expect(LINES['job.item.parrotchick']).toBe('parrot chick'); });
});

describe('the Jungle job: where things are', () => {
  it('the spawn, the grove, the log bridge, the low branch and the nest match the world\'s own', () => {
    expect(D.SPAWN).toEqual(P.JUNGLE_SPAWN);
    expect(near(D.CHICK_START, P.GROVE)).toBeLessThan(P.GROVE.r);
    expect(D.CHICK_END.z).toBeGreaterThan(P.LOG_BRIDGE.z + P.LOG_BRIDGE.len / 2 - 0.1); // the bridge's south end
    expect(Math.abs(D.CHICK_END.x - P.LOG_BRIDGE.x)).toBeLessThan(2);
    expect(D.BRANCH_Y).toBe(W.branchY());
    expect(D.PERCH).toMatchObject({ x: W.BRANCH.x, z: W.BRANCH.z, y: W.branchY() });
    expect(area0.perches.some((p) => p.x === D.PERCH.x && p.z === D.PERCH.z && Math.abs(P.jungleY(p.x, p.z) + p.y - D.PERCH.y) < 0.05)).toBe(true); // a perch's y is over the ground, the job's is the world height she sits at
    expect(near(D.NEST_AT, D.PERCH)).toBeLessThan(1.2);
    expect(near(D.NEST_AT, W.BRANCH_TREE)).toBeLessThan(3.2); // on the limb, near the trunk of the canopy walk's tree
    expect(near(D.MUM_HIGH, W.BRANCH_TREE)).toBeLessThan(4);
  });
  it('every where, retry, item and walking point is inside the walk, open ground, and reached on foot from the spawn', () => {
    const ground = [D.LISTEN_WHERE, D.FOLLOW_RETRY, D.FOLLOW_WHERE, D.GRAB_WHERE, D.CHICK_START, ...D.CHICK_PATH];
    for (const p of ground) { expect(inside(p)).toBe(true); expect(isWalkableAt(area0, p.x, p.z), JSON.stringify(p)).toBe(true); expect(flood.reachesWithin(p.x, p.z, 0.6), JSON.stringify(p)).toBe(true); }
    expect(flood.reachesWithin(D.PERCH.x, D.PERCH.z, 1.6)).toBe(true); // the ground beside the branch
    for (const s of JOB.steps) expect(inside(s.where)).toBe(true);
  });
  it('the chick\'s whole way (every half metre of it) is open ground, and well clear of the lodge', () => {
    for (let i = 0; i + 1 < D.CHICK_PATH.length; i++) {
      const a = D.CHICK_PATH[i], b = D.CHICK_PATH[i + 1], n = Math.ceil(near(a, b) / 0.5);
      for (let j = 0; j <= n; j++) {
        const x = a.x + ((b.x - a.x) * j) / n, z = a.z + ((b.z - a.z) * j) / n;
        expect(isWalkableAt(area0, x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
        expect(z, 'north of the lodge').toBeLessThan(P.LODGE.z0 - 2);
      }
    }
  });
  it('the nest is one hop of the base climb budget from the hill: no skill, and the ground beside it is too low to count as the nest\'s height', () => {
    const from = { x: D.PERCH.x - 1.0, z: D.PERCH.z + 0.9 };
    expect(flood.reachesWithin(from.x, from.z, 1)).toBe(true);
    expect(canReach(D.PERCH, from, P.jungleY(from.x, from.z), BASE_CLIMB_BUDGET)).toBe(true);
    expect(D.PERCH.y - P.jungleY(from.x, from.z)).toBeLessThanOrEqual(1.4);
    for (let a = 0; a < 24; a++) for (const r of [0.4, 0.8, 1.3]) {
      const x = D.NEST_WHERE.x + Math.cos((a / 24) * 6.283) * r, z = D.NEST_WHERE.z + Math.sin((a / 24) * 6.283) * r;
      expect(D.NEST_WHERE.y - P.jungleY(x, z), 'standing on the hill beside the branch is not the nest\'s height').toBeGreaterThan(DELIVER_HEIGHT);
    }
  });
  it('the canopy walk\'s own planks (6.2 m) are not climbable: no perch near it but the low branch, so the nest is not up there', () => {
    expect(W.WALK_HEIGHT).toBeGreaterThan(6);
    expect(area0.perches.filter((p) => near(p, W.WALK.a) < 14 && p.y > 3)).toEqual([]);
  });
  it('step 1 is readable from the spawn (the guide starts in the air within 30 m, ahead of her), and every hand-off is within sight (or hearing, with a sound) of where the last step ended', () => {
    expect(near(D.GUIDE_FROM, D.SPAWN)).toBeLessThan(30);
    expect(D.GUIDE_FROM.z).toBeLessThan(D.SPAWN.z); // north of her: in front of the camera
    expect(near(LISTEN.handoff.at, D.SPAWN)).toBeLessThanOrEqual(45);
    for (let i = 1; i < JOB.steps.length; i++) expect(near(JOB.steps[i - 1].where, JOB.steps[i].handoff.at)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
  });
  it('the guide\'s two routes fly over ground she can walk to (never more than 6 m from it), and the lodge is not in the way of the first', () => {
    for (const p of [...D.GUIDE_ROUTE, ...D.NEST_ROUTE]) expect(flood.reachesWithin(p.x, p.z, 6), JSON.stringify(p)).toBe(true);
    for (const p of D.GUIDE_ROUTE) expect(p.x < P.LODGE.x0 - 1 || p.z > P.LODGE.z1 + 1 || p.z < P.LODGE.z0 - 1, JSON.stringify(p)).toBe(true);
  });
  it('the chick and the nest lie clear of the finds and the golden mice', async () => {
    const Q = await import('../src/world/junglefindsplan.js');
    for (const id of Q.JUNGLE_FIND_IDS) { const z = Q.JUNGLE_FIND_ZONES[id][0]; expect(near(D.CHICK_END, z), id).toBeGreaterThan(0.5); }
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene, flags;
const makeFlags = (have = [true, true, true]) => ({ macaws: have.map((h) => ({ on: false, have: h, x: 0, y: 0, z: 0, yaw: 0, flap: 0, scale: 1 })) });
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); flags = makeFlags(); });
afterEach(() => dom.restore());
function rig(extra = {}, { withFlags = true } = {}) {
  const r = makeRig((c) => { if (withFlags) c.session.areaData = { jobFlags: flags }; return startJob(c); }, { dom, recipe: JOB, scene, ground: { y: (x, z) => P.jungleY(x, z) }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const named = (n) => scene.children.filter((o) => o.name === n);
const noteMsgs = (r) => r.note.mock.calls.map((c) => c[1]?.message ?? c[1]);

describe('the Jungle job: what is on screen at once (budgets)', () => {
  it('in every step: no person, one nest and one chick, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      expect(named('jungle-nest'), `step ${i}`).toHaveLength(1);
      expect(named('jungle-chick'), `step ${i}`).toHaveLength(1);
      expect(named('jungle-sibling'), `step ${i}`).toHaveLength(1);
      expect(scene.children.filter((o) => o.name === 'person-actor')).toHaveLength(0);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
    expect(named('jungle-nest')).toHaveLength(0);
    expect(named('jungle-chick')).toHaveLength(0);
    expect(named('jungle-sibling')).toHaveLength(0);
    expect(flags.macaws.every((m) => !m.on)).toBe(true);
  });
});

describe('the Jungle job: the parrots (the world\'s own macaws, driven)', () => {
  it('two macaws are driven from the first frame (slots 0 and 1), the third is left alone, and no second copy is drawn', () => {
    const r = rig();
    r.at(0, 0, 32);
    r.frames(3);
    expect(flags.macaws.map((m) => m.on)).toEqual([true, true, false]);
    expect(named('critter-bird')).toHaveLength(0);
    r.job.dispose();
  });
  it('the guide dives to the cat, circles her, then flies to the grove and waits there above the chick (and waits for a cat that falls behind)', () => {
    const r = rig();
    r.at(0, 0, 32);
    const g = flags.macaws[0];
    r.frames(3);
    const start = { x: g.x, z: g.z };
    expect(near(start, D.GUIDE_FROM)).toBeLessThan(10);
    r.frames(30); // 3 s: it has swooped to her and circles
    expect(near(g, { x: 0, z: 32 })).toBeLessThan(8);
    expect(g.y).toBeLessThan(6);
    r.frames(60); // the circle ends, the lead begins; she stays at the spawn: it stops and waits within LEAD_FAR
    const p = { x: g.x, z: g.z };
    r.frames(60);
    expect(near(g, p)).toBeLessThan(2.5); // circling in place
    expect(near(g, { x: 0, z: 32 })).toBeLessThan(D.LEAD_FAR + 3);
    let closest = 99;
    for (let i = 0; i < 600; i++) { r.at(g.x, 0, g.z + 3); r.frame(0.1); closest = Math.min(closest, near(g, D.CHICK_START)); } // the cat keeps three metres behind
    expect(closest).toBeLessThan(3); // it led her to the grove
    r.job.dispose();
  });
  it('the mum circles high over the canopy walk\'s tree and comes down to the nest when the cat is near the end', () => {
    const r = rig();
    r.at(0, 0, 32);
    r.frames(20);
    expect(near(flags.macaws[1], D.MUM_HIGH)).toBeLessThan(D.MUM_HIGH.r + 2);
    expect(flags.macaws[1].y).toBeGreaterThan(7);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.at(D.PERCH.x - 5, 0, D.PERCH.z + 5);
    r.frames(60);
    expect(near(flags.macaws[1], D.NEST_AT)).toBeLessThan(D.MUM_NEAR.r + 1.5);
    expect(flags.macaws[1].y).toBeLessThan(D.BRANCH_Y + 4);
    r.job.dispose();
  });
  it('the last step\'s lead is the nest: the nest\'s own chick is hidden until then, then peeps from the nest (hand-off and beacon point at it); the guide flies up the hill and lands beside the nest, calling', () => {
    expect(DELIVER.handoff.actor.who).toBe('sibling');
    expect(near(DELIVER.handoff.at, D.NEST_AT)).toBeLessThan(1);
    expect(DELIVER.handoff.sound).toBeTruthy();
    expect(DELIVER.handoff.sight).not.toMatch(/north|river/);
    const r = rig();
    r.at(0, 0, 32);
    r.frames(3);
    expect(named('jungle-sibling')[0].visible).toBe(false);
    for (let i = 0; i < 2; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    expect(named('jungle-sibling')[0].visible).toBe(false);
    r.job.credit({ job: JOB.id, step: 2 });
    r.frames(3);
    const sib = named('jungle-sibling')[0];
    expect(sib.visible).toBe(true);
    expect(near(sib.position, D.NEST_AT)).toBeLessThan(0.3);
    expect(sib.position.y).toBeGreaterThan(D.NEST_AT.y);
    const g = flags.macaws[0];
    for (let i = 0; i < 1200; i++) { r.at(g.x, 0, g.z + 3); r.frame(0.1); if (near(g, D.PARROT_PERCH) < 0.3) break; }
    expect(near(g, D.PARROT_PERCH)).toBeLessThan(0.3); // it led her up the hill and perched
    expect(near(g, D.NEST_AT)).toBeLessThan(1.5);
    expect(g.y).toBeLessThan(D.BRANCH_Y + 1);
    r.frames(20);
    expect(near(g, D.PARROT_PERCH)).toBeLessThan(0.3); // and stays
    r.job.dispose();
  });
  it('a rung with only one macaw (or none) gets a stand-in bird of the job\'s own for the missing one, freed with the job', () => {
    flags = makeFlags([true, false, false]);
    const r = rig();
    r.frames(5);
    expect(flags.macaws.map((m) => m.on)).toEqual([true, false, false]);
    expect(named('critter-bird')).toHaveLength(1);
    r.job.dispose();
    expect(named('critter-bird')).toHaveLength(0);
    flags = makeFlags([false, false, false]);
    const r2 = rig();
    r2.frames(5);
    expect(named('critter-bird')).toHaveLength(2);
    r2.job.dispose();
    expect(named('critter-bird')).toHaveLength(0);
  });
  it('a walk with no jobFlags at all (a bare scene) still runs with two stand-ins and no error', () => {
    const r = rig({}, { withFlags: false });
    r.frames(10);
    expect(named('critter-bird')).toHaveLength(2);
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
  });
  it('the world gives the macaw back: the flag is off after a dispose, a crash and the finish', () => {
    const r = rig();
    r.frames(5);
    expect(flags.macaws[0].on).toBe(true);
    r.job.dispose();
    expect(flags.macaws.every((m) => !m.on)).toBe(true);
    const r2 = rig();
    for (let i = 0; i < JOB.steps.length; i++) { r2.frames(2); r2.job.credit({ job: JOB.id, step: i }); }
    r2.frames(40);
    r2.job.dispose(); // (they stay by the nest until the walk ends)
    expect(flags.macaws.every((m) => !m.on)).toBe(true);
    expect(noteMsgs(r2)).toEqual([]);
  });
});

describe('the Jungle job: the chick', () => {
  it('sits in the grove, peeping, until she is near; then hops (an arc for every half metre), never gliding above the ground, and waits when she falls behind', () => {
    const r = rig();
    r.at(0, 0, 32);
    r.frames(20);
    const chick = named('jungle-chick')[0];
    expect(near(chick.position, D.CHICK_START)).toBeLessThan(0.2); // not moving for a far cat
    r.job.credit({ job: JOB.id, step: 0 });
    r.at(D.CHICK_START.x + 3, 0, D.CHICK_START.z);
    let maxLift = 0, minLift = 9;
    for (let i = 0; i < 120; i++) { r.at(chick.position.x + 2.5, 0, chick.position.z + 2.5); r.frame(0.05); const lift = chick.position.y - P.jungleY(chick.position.x, chick.position.z); maxLift = Math.max(maxLift, lift); minLift = Math.min(minLift, lift); }
    expect(near(chick.position, D.CHICK_START)).toBeGreaterThan(3); // it has gone on
    expect(maxLift).toBeGreaterThan(0.35); // hops...
    expect(minLift).toBeLessThan(0.25); // ...and lands on the ground between them
    const p = { x: chick.position.x, z: chick.position.z };
    r.at(p.x - 30, 0, p.z); // far behind
    r.frames(40);
    expect(near(chick.position, p)).toBeLessThan(0.3); // waiting
    r.job.dispose();
  });
  it('is hidden (the item she picks up takes its place) from the grab step, and sits in the nest at the finish; under reduced motion it never leaves the ground', () => {
    const r = rig();
    for (let i = 0; i < 2; i++) { r.frames(2); r.job.credit({ job: JOB.id, step: i }); }
    r.frames(3);
    expect(named('jungle-chick')[0].visible).toBe(false);
    expect(r.items.added.some((c) => c.id === 'jungle-chick' && c.kind === 'parrotchick')).toBe(true);
    for (let i = 2; i < JOB.steps.length; i++) { r.frames(2); r.job.credit({ job: JOB.id, step: i }); }
    r.frames(10);
    const chick = named('jungle-chick')[0];
    expect(chick.visible).toBe(true);
    expect(near(chick.position, D.NEST_AT)).toBeLessThan(0.3);
    expect(chick.position.y).toBeGreaterThan(D.NEST_AT.y);
    expect(r.items.take).toHaveBeenCalledWith('jungle-chick');
    r.frames(60);
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose(); // (the first walk's family stayed in this scene: it goes before the second)
    const rr = rig({ reducedMotion: true });
    rr.at(D.CHICK_START.x + 3, 0, D.CHICK_START.z);
    rr.job.credit({ job: JOB.id, step: 0 });
    for (let i = 0; i < 40; i++) { rr.at(named('jungle-chick')[0].position.x + 2, 0, named('jungle-chick')[0].position.z + 2); rr.frame(0.1); expect(named('jungle-chick')[0].position.y - P.jungleY(named('jungle-chick')[0].position.x, named('jungle-chick')[0].position.z)).toBeLessThan(0.25); }
    rr.job.dispose();
  });
  it('the item she carries and the chick that hops are the same little parrot (one model, big enough to find: about 0.4 m)', async () => {
    const { buildItemMesh } = await import('../src/jobs/itemmeshes.js');
    const m = buildItemMesh('parrotchick');
    const box = new THREE.Box3().setFromObject(m);
    expect(box.max.y - box.min.y).toBeGreaterThan(0.3);
    expect(box.max.y - box.min.y).toBeLessThan(0.55);
  });
  it('clarity: the chick is drawn large enough to be seen from the way in', () => {
    const r = rig();
    r.at(0, 0, 32);
    r.frames(5);
    const chick = named('jungle-chick')[0];
    const { scale } = chick;
    expect(D.CHICK_SCALE).toBeGreaterThan(1.7); // the chick is scaled up for clarity, about 25% larger than before
    expect(scale.x * D.CHICK_SCALE * 0.45).toBeGreaterThan(0.65); // the chick scaled up is at least 65 cm tall, legible
  });
});

describe('the Jungle job: Mossy\'s errand of the day sits out and comes back', () => {
  const lifeFor = (jobActive) => {
    const progression = createProgression(memoryStorage());
    progression.state.jungle = { ...progression.state.jungle, step: 7 };
    progression.addPoints(0);
    const sc = new THREE.Scene();
    const placed = build(sc);
    const life = placed.life({ scene: sc, progression, reducedMotion: false, tier: null, audio: null, roomSeed: 5, visits: 3, jobActive, sendEvent: () => {}, log: { count: () => 0, awardOnce: () => 0, startWalk() {} } });
    const props = () => sc.children.filter((o) => /^jungle:job/.test(o.name ?? '')).length;
    return { life, sc, placed, props };
  };
  it('a normal walk has the errand\'s props and no restoreErrand; a job walk has neither until it is handed back', () => {
    const a = lifeFor(false);
    expect(a.props()).toBeGreaterThan(0);
    expect(a.life.restoreErrand).toBeUndefined();
    a.life.dispose();
    const b = lifeFor(true);
    expect(b.props()).toBe(0);
    expect(typeof b.life.restoreErrand).toBe('function');
    b.life.restoreErrand();
    expect(b.props()).toBeGreaterThan(0);
    b.life.dispose();
  });
  it('a job that is gone lets every macaw go; on a dealt job\'s walk that ended mid-walk the errand stays away', () => {
    const c = lifeFor(true);
    const flags2 = c.placed.jobFlags;
    flags2.macaws[0].on = true; flags2.macaws[1].on = true;
    c.life.jobQuiet(false);
    c.life.restoreErrand({ midWalk: true });
    expect(c.props()).toBe(0);
    expect(flags2.macaws.every((m) => !m.on)).toBe(true);
    c.life.dispose();
  });
  it('a job walk\'s life posts nothing for Mossy\'s errand: no prompt anywhere on the errand\'s spots, and no words', () => {
    const c = lifeFor(true);
    const cat = { x: 0, y: 0, z: 30 };
    const way = [{ x: 0, z: 31 }, ...D.GUIDE_ROUTE, ...D.CHICK_PATH, ...D.NEST_ROUTE, D.PERCH]; // everywhere the cat goes on this job
    for (let i = 0; i + 1 < way.length; i++) for (let u = 0; u <= 1; u += 0.1) {
      Object.assign(cat, { x: way[i].x + (way[i + 1].x - way[i].x) * u, z: way[i].z + (way[i + 1].z - way[i].z) * u });
      c.life.update(0.05, 1, cat, null, { cat: { rotation: { y: 0 } } });
      expect(c.life.promptAt(cat), JSON.stringify(cat)).toBeNull();
    }
    c.life.dispose();
  });
  it('the critters leave a driven macaw alone and put it back to its own pose when the job lets go, also under reduced motion', () => {
    for (const reducedMotion of [false, true]) {
      const sc = new THREE.Scene();
      const jf = makeFlags([false, false, false]);
      const crit = createJungleCritters({ scene: sc, reducedMotion, tier: null, audio: null, jobFlags: jf });
      expect(jf.macaws.map((m) => m.have)).toEqual([true, true, true]);
      const mesh = sc.children.find((o) => o.name === 'jungle:macaw0');
      const own = mesh.position.clone();
      Object.assign(jf.macaws[0], { on: true, x: 3, y: 4, z: 5, yaw: 1, scale: 2 });
      crit.update(0.05, 1, { x: 0, z: 30 }, { strength: 0 });
      expect([mesh.position.x, mesh.position.y, mesh.position.z, mesh.scale.x]).toEqual([3, 4, 5, 2]);
      jf.macaws[0].on = false;
      crit.update(0.05, 2, { x: 0, z: 30 }, { strength: 0 });
      expect(mesh.position.x === 3 && mesh.position.z === 5).toBe(false);
      expect(mesh.scale.x).toBe(1);
      if (reducedMotion) expect(near(mesh.position, own)).toBeLessThan(1e-6);
      crit.dispose();
    }
  });
});

describe('the Jungle job: Mossy\'s errand is reachable once restoreErrand() has built it', () => {
  it('a job walk that does not start: after restoreErrand() the errand\'s prompts are offered (and a mid-walk end keeps them away)', () => {
    const probe = (jobActive, restore, opt) => {
      const progression = createProgression(memoryStorage());
      progression.state.jungle = { ...progression.state.jungle, step: 7 };
      progression.addPoints(0);
      const sc = new THREE.Scene();
      const placed = build(sc);
      const life = placed.life({ scene: sc, progression, reducedMotion: false, tier: null, audio: null, roomSeed: 5, visits: 3, jobActive, sendEvent: () => {}, log: { count: () => 0, awardOnce: () => 0, startWalk() {} } });
      if (restore) life.restoreErrand(opt);
      let lines = 0;
      const cat = { x: 0, y: 0, z: 30 };
      for (let x = -40; x <= 40; x += 2) for (let z = -36; z <= 36; z += 2) { Object.assign(cat, { x, z }); life.update(0.1, 1, cat, null, { cat: { rotation: { y: 0 } } }); if (life.promptAt({ x, z })) lines++; }
      life.dispose();
      return lines;
    };
    const normal = probe(false), job = probe(true), back = probe(true, true), mid = probe(true, true, { midWalk: true });
    expect(normal).toBeGreaterThan(job);
    expect(back).toBe(normal);
    expect(mid).toBe(job);
  });
});
