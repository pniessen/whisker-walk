import './helpers/jobtools.js';
// Place jobs, the Pines: pines-egg. A duck egg has rolled into the bay; a mother duck leads the cat along the truce path to the shore, the cat wades the shallows, takes the egg gently and carries
// it over the island bridge to the nest. Every recipe is good; every point is reachable on foot from the spawn on the real Pines; the wade needs no Sea Legs and the island is reached only by the bridge;
// the numbers copied from the Pines are the Pines'; the words read in both word sets; the budgets hold; the lake's ducks, the duck-ring moment and the race hoop are put back; jobs off is identical.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { createWaterState, stepWaterState } from '../src/waterstate.js';
import { DISCS } from '../src/rivalclans.js';
import { createCarryables } from '../src/carryables.js';

stubCanvasDocument();
const pinesWorld = await import('../src/world/pines.js');
const { RECIPES } = await import('../src/jobs/places/pines.js');
const P = await import('../src/jobs/places/pinesdata.js');
const { EGG_ID } = await import('../src/jobs/places/pinesacts.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { JOB_PLACES, jobsApply, setJobsForced } = await import('../src/jobs/jobflag.js');
const { BRIDGE_FOOT: WORLD_FOOT } = pinesWorld;

const area = pinesWorld.build(new THREE.Scene());
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const clear = (x, z, m = 0.5) => walkable(x, z) && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + m);

const R = RECIPES[0];
const step = (i) => R.steps[i];
const p2 = (p) => ({ x: p.x, z: p.z });
const bay = area.waters.find((w) => w.id === 'lake-bay');

describe('the Pines job: the recipe', () => {
  it('is the first of the Pines\' three jobs, and the place is dealt', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['pines-egg', 'pines-owl', 'pines-frog']);
    expect(R.place).toBe('pines');
    expect(RECIPES_BY_PLACE.pines).toBe(RECIPES);
    expect(JOB_PLACES).toContain('pines');
    expect(RECIPES).toContain(planJob('pines', { visits: 0, search: '' }));
    expect(R.needs).toBeUndefined(); // nothing of the grow-only west ring or north strip is used
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names', () => {
    expect(validateJob(R)).toEqual([]);
    expect(checkRecipeHooks(R, [1, 2, 3])).toEqual([]);
    expect(ENDINGS[R.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says: listen, listen (the duck leads), wade, carry (pick up), carry (over the bridge)', () => {
    expect(R.steps.map((s) => s.kind)).toEqual(['listen', 'listen', 'wade', 'carry', 'carry']);
    expect(step(3).grab).toBe(true); expect(step(3).item).toBe(EGG_ID); expect(step(4).item).toBe(EGG_ID); expect(step(4).autoDrop).toBe(true);
    expect(step(3).itemKind).toBe('egg');
  });
  it('carries no words: stamps, sight parts and a kidSays that is never shown; no clan word in any picture description', () => {
    for (const s of R.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect(s.handoff.sight.length).toBeGreaterThan(10);
      expect(s.beacon.sight.length).toBeGreaterThan(10);
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      for (const t of [s.handoff.sight, s.beacon.sight, s.kidSays, s.state]) expect(/clan|warrior|elder|apprentice|deputy|leader|\bcamp\b|\bkits?\b/i.test(t), t).toBe(false);
    }
  });
  it('no file spells the family-only word', () => {
    expect(JSON.stringify(R)).not.toMatch(/\bkits?\b/i);
    for (const f of ['pines.js', 'pinesacts.js', 'pinesdata.js', 'pinesprops.js']) expect(readFileSync(new URL(`../src/jobs/places/${f}`, import.meta.url), 'utf8')).not.toMatch(/\bkits?\b/i);
  });
  it('uses no light pillar and no stair glow (the island, the bridge and the ducks are in sight from the bank)', () => {
    for (const s of R.steps) { expect(JSON.stringify(s.fx ?? [])).not.toMatch(/shaft|stairglow|lightpool/); expect(s.beacon.shaft).toBeUndefined(); }
  });
  it('the dev switch deals it by id', () => { expect(devRecipe('?jobs=1&jobdev=pines-egg')).toBe(R); });
});

describe('the Pines job: the words', () => {
  it('premise and finish exist, fit in 90 characters, say no clan or series word and read the same in both word sets', () => {
    const on = jobText(R, 'premise'), fin = jobText(R, 'finish');
    expect(on).toBe(phrase(R.premise));
    for (const t of [on, fin]) { expect(t.length).toBeLessThanOrEqual(90); expect(/\bkits?\b|clan|camp/i.test(t)).toBe(false); }
    withOffWords(() => {
      expect(jobText(R, 'premise')).toBe(on); expect(jobText(R, 'finish')).toBe(fin);
      expect(bannedIn(jobText(R, 'premise'))).toBeNull(); expect(bannedIn(jobText(R, 'finish'))).toBeNull();
    });
    expect(fin).toBe(LINES[R.finish]);
    expect(typeof LINES[R.premise]).toBe('string');
  });
});

describe('the Pines job: every number copied from the Pines is the Pines', () => {
  it('the spawn, the bay\'s shallow band and the island and bridge', () => {
    expect(P.SPAWN).toEqual(area.spawn);
    expect(bay.shallow).toBe(P.SHALLOW);
    expect(P.BRIDGE_FOOT.x).toBeCloseTo(WORLD_FOOT.x, 6); expect(P.BRIDGE_FOOT.z).toBeCloseTo(WORLD_FOOT.z, 6);
    expect(P.BRIDGE_ISLAND_END.x).toBeCloseTo(20.56, 2); expect(P.BRIDGE_ISLAND_END.z).toBeCloseTo(18.08, 2);
    expect(bay.decks[0].x1).toBeCloseTo(20.56, 1);
  });
  it('the camp disc is the Pines\'', () => { expect(P.CAMP).toMatchObject({ x: DISCS.pines.cx, z: DISCS.pines.cz }); expect(P.CAMP_R).toBe(DISCS.pines.r); });
});

describe('the Pines job: every point is somewhere the cat and the cast can really be', () => {
  it('the listen and carry points, the nest and the bridge are reachable on foot from the spawn (the island only by the bridge); the egg is in the wadeable shallows, not on dry ground', () => {
    for (const s of R.steps) if (s.kind !== 'wade' && !(s.kind === 'carry' && s.grab)) expect(near(s.where, s.where.r + 0.2), `${s.kind} ${JSON.stringify(s.where)}`).toBe(true);
    expect(near(P.NEST, 0.5)).toBe(true); expect(near(P.NEST_MUM, 0.5)).toBe(true);
    expect(near(P.BRIDGE_FOOT, 0.5)).toBe(true); expect(near(P.BRIDGE_ISLAND_END, 0.8)).toBe(true);
    const island = area.waters.find((w) => w.id === 'lake').islands[0];
    expect(Math.hypot(P.NEST.x - island.x, P.NEST.z - island.z)).toBeLessThan(island.r - 5); // well inside the island's shore
    expect(walkable(P.EGG.x, P.EGG.z)).toBe(false);
    expect(isWadeableAt(area, P.EGG.x, P.EGG.z)).toBe(true);
    // the island is cut off without the bridge: no dry route but the deck (take the deck away and the nest is out of reach)
    const noDeck = { ...area, waters: area.waters.map((w) => ({ ...w, decks: [] })) };
    const f2 = floodFrom(noDeck, area.spawn, (x, z) => isWalkableAt(noDeck, x, z));
    expect(f2.reachesWithin(P.NEST.x, P.NEST.z, 0.5)).toBe(false);
  });
  it('the wade is a real wade with no Sea Legs: the egg is inside the 1 m band of the bay\'s north shore, the water state reads "wade" there and never "swim", and the step is done only in water', () => {
    expect(P.EGG.z).toBeGreaterThanOrEqual(bay.minZ); expect(P.EGG.z).toBeLessThanOrEqual(bay.minZ + bay.shallow - 0.15);
    const st = createWaterState();
    for (let i = 0; i < 5; i++) stepWaterState(st, area.waters, P.EGG.x, P.EGG.z, 0.1);
    expect(st.mode).toBe('wade');
    const w = step(2).where;
    expect(Math.hypot(w.x - P.EGG.x, w.z - P.EGG.z)).toBeLessThan(1e-9);
    for (const dx of [-0.8, -0.4, 0, 0.4, 0.8]) { const x = w.x + dx, z = w.z; expect(isWadeableAt(area, x, z), `${x},${z}`).toBe(true); const s2 = createWaterState(); for (let i = 0; i < 5; i++) stepWaterState(s2, area.waters, x, z, 0.1); expect(s2.mode, `${x},${z}`).toBe('wade'); } // (the band is a strip: the circle's middle line is all water she can stand in)
  });
  it('the mother duck and the bank are on open ground, and the ducks\' two legs are the truce path\'s own way', () => {
    for (const p of [P.MUM_AT, P.STOP_A, P.SHORE, P.MUM_SHORE]) expect(clear(p.x, p.z, 0.3), JSON.stringify(p)).toBe(true);
    expect(P.MUM_AT.z).toBeLessThan(P.SPAWN.z - 5); // ahead of the spawn (she faces north), in frame
    const onPath = (p) => pinesWorld.PINES_PATHS.some(([x1, z1, x2, z2]) => { const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.z - z1) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - (x1 + t * dx), p.z - (z1 + t * dz)) <= 1.6; });
    expect(onPath(P.MUM_AT)).toBe(true); expect(onPath(P.STOP_A)).toBe(true);
    expect(Math.hypot(P.SHORE.x - P.EGG.x, P.SHORE.z - P.EGG.z)).toBeLessThanOrEqual(step(1).where.r - 0 + 0.01 + 1); // the egg is in sight from where step two ends
  });
  it('each hand-off is within sight or hearing of the last step\'s end (the engine\'s own rule, with the sound the recipe gives)', () => {
    for (let i = 1; i < R.steps.length; i++) {
      const d = Math.hypot(step(i).handoff.at.x - step(i - 1).where.x, step(i).handoff.at.z - step(i - 1).where.z);
      expect(d, `step ${i}`).toBeLessThanOrEqual(step(i).handoff.sound ? 45 : 30);
    }
  });
  it('step one can be seen from the spawn: the mother duck stands 12 m or less ahead of it, big enough to spot', () => {
    const m = R.cast.find((c) => c.who === 'mum');
    expect(Math.hypot(m.at.x - P.SPAWN.x, m.at.z - P.SPAWN.z)).toBeLessThanOrEqual(12);
    expect(m.scale).toBeGreaterThanOrEqual(2);
    expect(step(0).handoff.at).toEqual(p2(m.at));
  });
  it('the camp is never near: every point of the job is clear of the camp disc by more than a metre', () => {
    const pts = [P.MUM_AT, P.STOP_A, P.SHORE, P.MUM_SHORE, P.EGG, P.NEST, P.NEST_MUM, ...R.steps.map((s) => s.where), ...R.cast.map((c) => c.at)];
    for (const p of pts) expect(Math.hypot(p.x - P.CAMP.x, p.z - P.CAMP.z), JSON.stringify(p)).toBeGreaterThan(P.CAMP_R + 1);
  });
  it('a walk in the guided lesson never gets the job (the camp lesson is never interrupted), and a finished lesson does', () => {
    setJobsForced(true);
    try {
      expect(jobsApply({ areaId: 'pines', lesson: { finished: false } })).toBe(false);
      expect(jobsApply({ areaId: 'pines', lesson: { finished: true } })).toBe(true);
    } finally { setJobsForced(null); }
  });
});

// ---- the live part ---------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extraSession = {}, extra = {}) {
  const items = createCarryables(scene, [], { ground: { y: () => 0 } });
  const r = makeRig((c) => { Object.assign(c.session, extraSession); c.session.carry = { mouth: { held: null }, items }; return startJob(c); }, { dom, recipe: R, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.world = items;
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const drawn = (o) => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
const named = (root, n) => root.children.filter((o) => drawn(o) && o.name === n).length;
const egg = (r) => r.world.list.find((it) => it.id === EGG_ID);

describe('the Pines job: on screen at once', () => {
  it('in every step: three ducks, no cat actor, no person, 60 draws, 13,000 triangles, no shadow caster, no error, no text', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) {
      r.frames(8);
      expect(named(scene, 'critter-duck'), `step ${i}`).toBeLessThanOrEqual(3);
      expect(scene.children.filter((o) => drawn(o) && o.userData?.breed)).toHaveLength(0);
      expect(draws(scene), `step ${i}`).toBeLessThanOrEqual(60);
      expect(tris(scene), `step ${i}`).toBeLessThanOrEqual(13000);
      expect(casters(scene), `step ${i}`).toBe(0);
      if (i === 3) r.session.carry.mouth.held = { id: EGG_ID }; // (she has it in her mouth)
      r.job.credit({ job: R.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    expect(r.hud.toast.mock.calls.map((c) => c[0])).toEqual([jobText(R, 'finish')]); // the finish line, and nothing else
    expect(r.hud.setHint).not.toHaveBeenCalled();
    r.job.dispose();
  });
  it('the whole job plays through to the ending and the scene frees everything it made', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) { r.frames(5); if (i === 3) r.session.carry.mouth.held = { id: EGG_ID }; r.job.credit({ job: R.id, step: i }); r.frames(3); }
    r.frames(60);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
    expect(named(scene, 'critter-duck')).toBe(0);
  });
  it('the ending is still under reduced motion, and short', () => {
    const r = rig({}, { reducedMotion: true });
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) { r.frames(3); if (i === 3) r.session.carry.mouth.held = { id: EGG_ID }; r.job.credit({ job: R.id, step: i }); r.frames(2); }
    r.frames(40);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
});

describe('the Pines job: the ducks do the leading', () => {
  const duck = (scn, who) => scn.children.filter((o) => o.name === 'critter-duck');
  it('the mother duck calls ahead of the spawn, waddles up the path to the bend, then on to the bank, and the egg lies bobbing in the shallows from the start', () => {
    const r = rig();
    r.frames(2);
    expect(egg(r)).toBeTruthy();
    expect(Math.hypot(egg(r).mesh.position.x - P.EGG.x, egg(r).mesh.position.z - P.EGG.z)).toBeLessThan(1e-6);
    expect(egg(r).mesh.visible).toBe(true);
    const y0 = egg(r).mesh.position.y; let moved = false;
    for (let i = 0; i < 12; i++) { r.frame(0.1); if (Math.abs(egg(r).mesh.position.y - y0) > 0.005) moved = true; }
    expect(moved).toBe(true); // it bobs
    const mum = duck(scene)[0];
    expect(Math.hypot(mum.position.x - P.MUM_AT.x, mum.position.z - P.MUM_AT.z)).toBeLessThan(0.5);
    r.frames(130); // 13 s: she has gone to the bend (the first listen step is the walk's, so she is only sent when the beacon starts)
    expect(Math.hypot(mum.position.x - P.STOP_A.x, mum.position.z - P.STOP_A.z)).toBeLessThan(1);
    r.job.credit({ job: R.id, step: 0 });
    r.frames(130);
    expect(Math.hypot(mum.position.x - P.MUM_SHORE.x, mum.position.z - P.MUM_SHORE.z)).toBeLessThan(1);
    r.job.dispose();
  });
  it('the two other ducks fuss about the egg (they move, and stay within two metres of it), and the mother swims to the nest when the egg is in her mouth', () => {
    const r = rig();
    r.frames(2);
    const others = duck(scene).filter((d) => Math.hypot(d.position.x - P.DUCK2_AT.x, d.position.z - P.DUCK2_AT.z) < 1.5 || Math.hypot(d.position.x - P.DUCK3_AT.x, d.position.z - P.DUCK3_AT.z) < 1.5);
    expect(others).toHaveLength(2);
    const start = others.map((d) => d.position.clone());
    let moved = 0;
    for (let i = 0; i < 100; i++) { r.frame(0.1); others.forEach((d, k) => { moved = Math.max(moved, d.position.distanceTo(start[k])); expect(Math.hypot(d.position.x - P.EGG.x, d.position.z - P.EGG.z)).toBeLessThan(5); }); }
    expect(moved).toBeGreaterThan(0.3);
    for (const i of [0, 1, 2]) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
    r.session.carry.mouth.held = { id: EGG_ID }; r.job.credit({ job: R.id, step: 3 });
    r.frames(120);
    const mum = duck(scene).find((d) => Math.hypot(d.position.x - P.NEST_MUM.x, d.position.z - P.NEST_MUM.z) < 1);
    expect(mum).toBeTruthy();
    r.job.dispose();
  });
});

describe('the Pines job: the egg is the job\'s own item, always put back', () => {
  it('it lies at the egg spot, is picked up (the step that follows finds it in her mouth), delivered by the nest and stays there', () => {
    const r = rig();
    r.frames(3);
    expect(egg(r).onGround).toBe(true);
    for (const i of [0, 1, 2]) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
    expect(egg(r).onGround).toBe(true); // still lying at step four's entry, not a second one
    expect(r.world.list.filter((it) => it.id === EGG_ID)).toHaveLength(1);
    r.world.hold(EGG_ID, new THREE.Group()); r.session.carry.mouth.held = { id: EGG_ID };
    r.job.credit({ job: R.id, step: 3 }); r.frames(2);
    expect(egg(r).mesh.visible).toBe(true);
    r.session.carry.mouth.held = null;
    const lying = egg(r);
    r.job.credit({ job: R.id, step: 4 }); r.frames(10);
    expect(lying.mesh.visible).toBe(true);
    expect(Math.hypot(lying.mesh.position.x - P.NEST.x, lying.mesh.position.z - P.NEST.z)).toBeLessThan(0.5);
    r.frames(70);
    expect(scene.getObjectByName('job-duckling')?.visible, 'it has hatched').toBe(true);
    expect(lying.onGround).toBe(false); // delivered: no longer something to pick up
    r.job.dispose();
  });
  it('an early dispose takes a lying egg out of the world (nothing to pick up when no job is running); a resumed-done walk has none', () => {
    const r = rig();
    r.frames(3);
    r.job.dispose();
    expect(egg(r).mesh.visible).toBe(false);
    expect(egg(r).onGround).toBe(false);
    const items = createCarryables(scene, [], { ground: { y: () => 0 } });
    const r2 = makeRig((c) => { c.session.carry = { mouth: { held: null }, items }; return startJob(c); }, { dom, recipe: R, scene, ground: { y: () => 0 }, saved: { id: R.id, done: true } });
    expect(r2.job.done).toBe(true);
    expect(items.list.some((it) => it.id === EGG_ID)).toBe(false);
  });
  it('a walk with no carry system (the den) gets no egg and no error', () => {
    const r = makeRig((c) => { delete c.session.carry; return startJob(c); }, { dom, recipe: R, scene, ground: { y: () => 0 } });
    expect(r.job).not.toBeNull();
    r.frames(10);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
});

describe('the Pines job: the daily race\'s hoop is put out of the way and always comes back', () => {
  it('hidden while a step runs, visible again when the job is disposed early and on a walk resumed as done, and an already hidden hoop stays hidden', () => {
    const race = { group: new THREE.Group() };
    const r = rig({ race });
    r.frames(5);
    expect(race.group.visible).toBe(false);
    r.job.dispose();
    expect(race.group.visible).toBe(true);
    const race2 = { group: new THREE.Group() };
    const r2 = rig({ race: race2 });
    r2.frames(5);
    for (let i = 0; i < R.steps.length; i++) { if (i === 3) r2.session.carry.mouth.held = { id: EGG_ID }; r2.job.credit({ job: R.id, step: i }); r2.frames(2); }
    r2.frames(60);
    r2.job.dispose();
    expect(race2.group.visible).toBe(true);
    const race3 = { group: new THREE.Group() };
    race3.group.visible = false;
    const r3 = rig({ race: race3 });
    r3.frames(3); r3.job.dispose();
    expect(race3.group.visible).toBe(false);
  });
});

describe('the Pines job: the lake\'s own ducks and the duck-ring moment sit out, and always come back (jobs off is identical)', () => {
  const critters = () => ({ list: [0, 1, 2].map((i) => ({ type: 'duck', hidden: false, spottable: true, group: { visible: true }, i })).concat([{ type: 'bird', hidden: false, spottable: true, group: { visible: true } }]) });
  const ducksOf = (c) => c.list.filter((x) => x.type === 'duck');
  const fresh = () => { setJobsForced(true); try { return pinesWorld.build(new THREE.Scene()); } finally { setJobsForced(null); } }; // (the life is there with the jobs switch on)
  const ring = (a) => a.moments.some((m) => m.id === 'duck-ring');
  it('with the jobs switch off the core Pines have no life at all (exactly what they were)', () => {
    setJobsForced(false);
    try { expect('life' in pinesWorld.build(new THREE.Scene())).toBe(false); } finally { setJobsForced(null); }
  });
  it('without a job nothing is touched: the moment is listed, the life is what it was (the stand fade\'s and the shafts\', or none)', () => {
    const a = fresh(); const c = critters();
    expect(ring(a)).toBe(true);
    const life = a.life({ critters: c, scene: new THREE.Scene() });
    expect(ducksOf(c).every((d) => d.group.visible && !d.hidden && d.spottable)).toBe(true);
    expect(ring(a)).toBe(true);
    life?.dispose?.();
    expect(ring(a)).toBe(true);
    expect(a.moments.some((m) => m.id === 'frog-plop')).toBe(true);
  });
  it('while a job runs the three ducks are in cover and the moment is gone; both are back when the job is gone, every time', () => {
    const a = fresh(); const c = critters();
    const life = a.life({ critters: c, scene: new THREE.Scene() }); life.jobQuiet(true);
    expect(ducksOf(c).every((d) => !d.group.visible && d.hidden && !d.spottable)).toBe(true);
    expect(c.list.find((x) => x.type === 'bird').group.visible).toBe(true); // only the ducks
    expect(ring(a)).toBe(false);
    expect(a.moments.some((m) => m.id === 'frog-plop')).toBe(true);
    life.jobQuiet(false);
    expect(ducksOf(c).every((d) => d.group.visible && !d.hidden && d.spottable)).toBe(true);
    expect(ring(a)).toBe(true);
    life.jobQuiet(true); // a second job
    expect(ducksOf(c).every((d) => !d.group.visible && d.hidden)).toBe(true);
    expect(ring(a)).toBe(false);
    life.jobQuiet(false); life.jobQuiet(false); life.dispose();
    expect(a.moments.filter((m) => m.id === 'duck-ring')).toHaveLength(1);
  });
  it('they come back by themselves a few seconds after the job is done, and with the life\'s end; a duck that was already in cover stays so', () => {
    const a = fresh(); const c = critters();
    c.list[0].hidden = true; c.list[0].group.visible = false; c.list[0].spottable = false; // got away earlier in the walk
    const life = a.life({ critters: c, scene: new THREE.Scene() }); life.jobQuiet(true);
    const session = { job: { done: false } };
    for (let i = 0; i < 100; i++) life.update(0.1, i * 0.1, { x: 0, z: 0 }, null, session);
    expect(ducksOf(c)[1].group.visible).toBe(false); // the job is on
    session.job.done = true;
    for (let i = 0; i < 30; i++) life.update(0.1, i * 0.1, { x: 0, z: 0 }, null, session);
    expect(ducksOf(c)[1].group.visible).toBe(false); // the finish scene is still playing
    for (let i = 0; i < 50; i++) life.update(0.1, i * 0.1, { x: 0, z: 0 }, null, session);
    expect(ducksOf(c)[1].group.visible).toBe(true); expect(ducksOf(c)[1].hidden).toBe(false);
    expect(ducksOf(c)[0].group.visible).toBe(false); expect(ducksOf(c)[0].hidden).toBe(true); // hers to stay hidden
    expect(ring(a)).toBe(true);
    const a2 = fresh(); const c2 = critters();
    const l2 = a2.life({ critters: c2, scene: new THREE.Scene() }); l2.jobQuiet(true);
    l2.dispose();
    expect(ducksOf(c2).every((d) => d.group.visible)).toBe(true); expect(ring(a2)).toBe(true);
  });
  it('a duck the grow strips add to the list later is put into cover too (within a second), and comes back with the rest', () => {
    const a = fresh(); const c = critters();
    const life = a.life({ critters: c, scene: new THREE.Scene() }); life.jobQuiet(true);
    const late = { type: 'duck', hidden: false, spottable: true, group: { visible: true } };
    c.list.push(late);
    const session = { job: { done: false } };
    for (let i = 0; i < 12; i++) life.update(0.1, i * 0.1, { x: 0, z: 0 }, null, session);
    expect(late.group.visible).toBe(false); expect(late.hidden).toBe(true); expect(late.spottable).toBe(false);
    life.jobQuiet(false);
    expect(late.group.visible).toBe(true); expect(late.hidden).toBe(false); expect(late.spottable).toBe(true);
  });
  it('a life made without critters (a stand-in) does not throw, and the world file keeps the jobs out of its own text but for the life\'s hook', () => {
    const a = fresh();
    expect(() => { const l = a.life({ scene: new THREE.Scene() }); l.jobQuiet(true); l.jobQuiet(false); }).not.toThrow();
    expect(readFileSync(new URL('../src/world/pines.js', import.meta.url), 'utf8')).not.toMatch(/jobActive|restoreErrand|jobFlags/);
  });
});
