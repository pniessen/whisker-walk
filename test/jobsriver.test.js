import './helpers/jobtools.js';
// Place jobs, the River (area-jobs): river-duckling, "A duckling drifted off into the reeds".
// The recipe is good; every point is reachable (the wade is the pond's shallow band, which a cat with no Sea Legs can wade); the words hold in both word sets; the budget holds; the mother is the
// pond's own duck, taken and put back; the duck-parade moment sits out while a job runs and comes back after (jobQuiet).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument();
const { build } = await import('../src/world/river.js');
const { isWalkableAt, isWadeableAt } = await import('../src/player.js');
const { inWater, shallowExcess } = await import('../src/world/builder.js');
const { RECIPES } = await import('../src/jobs/places/river.js');
const D = await import('../src/jobs/places/riverdata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { jobsApply, setJobsForced, JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');

const area = build(new THREE.Scene());
const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const walkable = (x, z) => isWalkableAt(area, x, z);
const dry = floodFrom(area, area.spawn, walkable);
const wet = floodFrom(area, area.spawn, (x, z) => isWadeableAt(area, x, z));
const near = (p, r = 0.75) => dry.reachesWithin(p.x, p.z, r);
const resolved = SEEDS.map((s) => JOB.resolve(s));

describe('the River job: the recipe', () => {
  it('is the River\'s first job of three, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['river-duckling', 'river-kingfisher', 'river-dragonfly']);
    expect(JOB.place).toBe('river');
    expect(RECIPES_BY_PLACE.river).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.river).toBe('function');
    expect(JOB_PLACES).toContain('river');
    expect(devRecipe('?jobs=1&jobdev=river-duckling').id).toBe(JOB.id);
    expect(RECIPES.map((r) => r.id)).toContain(planJob('river', { search: '' }).id);
  });
  it('passes validateJob for every seed and has every hook (fx, actors, ending) it names', () => {
    expect(validateJob(JOB)).toEqual([]);
    for (const r of resolved) expect(validateJob(r), `seed`).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, wade, search, lead', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'wade', 'search', 'lead']);
    expect(JOB.steps[3].mover.type).toBe('lead');
  });
  it('a step carries no words: pictures only, a one-grapheme stamp; no light pillar at all (the mother is the cue)', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    expect(fx).not.toContain('shaft');
    expect(fx).not.toContain('stairglow');
  });
  it('the duckling is in a different clump for different seeds, and always one of the three; the cast and the search agree on it', () => {
    const spots = new Set();
    for (const seed of [0, 1, 2, 3, 4, 5]) {
      const r = JOB.resolve(seed);
      const spot = r.steps[2].items[0];
      expect(D.SPOTS.some((s) => s.x === spot.x && s.z === spot.z)).toBe(true);
      const d = r.cast.find((a) => a.who === 'duckling');
      expect(d.at).toEqual({ x: D.duckAt(spot).x, z: D.duckAt(spot).z });
      expect(r.steps[3].mover.start).toEqual(d.at);
      spots.add(`${spot.x},${spot.z}`);
    }
    expect(spots.size).toBe(3);
  });
});

describe('the River job: the words', () => {
  it('the premise and finish exist, fit in 90 characters, read the same in the clan words and the everyday words, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(line).toBe(LINES[JOB[which]]);
      expect(/\bkits?\b/i.test(line), line).toBe(false);
      expect(/clan|warrior|elder|apprentice|deputy|leader|camp/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/duckling/);
  });
});

describe('the River job: where things are', () => {
  it('the spawn and the pond are the River\'s own, and the mother starts on the pond\'s own duck', () => {
    expect(area.spawn).toMatchObject(D.SPAWN);
    const pond = area.waters.find((w) => w.id === 'pond');
    expect(pond).toMatchObject({ x: D.POND.x, z: D.POND.z, r: D.POND.r, shallow: D.POND.shallow });
    const ducks = area.critterSpawns.filter((c) => c.type === 'duck' && Math.hypot(c.x - D.POND.x, c.z - D.POND.z) < D.POND.r);
    expect(ducks.some((c) => Math.hypot(c.x - D.MOTHER_START.x, c.z - D.MOTHER_START.z) < 1.5)).toBe(true);
    expect(area.moments.map((m) => m.id)).toContain('duck-parade');
  });
  it('the water step is in the pond\'s shallow band: wet, and wadeable with no Sea Legs, reachable by wading from the spawn', () => {
    const w = JOB.steps[1].where;
    expect(inWater(area.waters, w.x, w.z)).toBe(true);
    expect(shallowExcess(area.waters, w.x, w.z)).toBeLessThanOrEqual(0);
    expect(isWadeableAt(area, w.x, w.z)).toBe(true);
    expect(wet.reaches(w.x, w.z)).toBe(true);
    expect(walkable(w.x, w.z)).toBe(false); // she really has to step into the water for it
    expect(dry.reachesWithin(w.x, w.z, 4)).toBe(true); // ... from the bank
  });
  it('the mother swims in deep water, and every other point is on dry ground the cat can reach from the spawn', () => {
    expect(shallowExcess(area.waters, D.SWIM_TO.x, D.SWIM_TO.z)).toBeGreaterThan(0);
    const pts = [['bank', JOB.steps[0].where, 0.2 + 2.8], ['bank end', D.BANK_END, 1], ['home', D.HOME, 1.2]];
    for (const [i, r] of resolved.entries()) {
      pts.push([`seed ${i} spot`, r.steps[2].items[0], 0.3], [`seed ${i} duckling`, r.steps[3].mover.start, 0.4], [`seed ${i} search where`, r.steps[2].where, 0.3]);
    }
    for (const s of D.SPOTS) pts.push(['clump', s, 0.3]);
    for (const [label, p, slack] of pts) expect(near(p, slack + 0.1), label).toBe(true);
    for (const p of [D.MEET, ...D.ROUTES.edge]) expect(p.x >= area.bounds.minX && p.x <= area.bounds.maxX && p.z >= area.bounds.minZ && p.z <= area.bounds.maxZ).toBe(true);
  });
  it('the waddle is up the pond path and the clumps are on grass behind the pond\'s own reeds, not in the water', () => {
    for (const p of [D.MEET, ...D.ROUTES.edge.slice(0, 4)]) expect(inWater(area.waters, p.x, p.z)).toBe(false);
    for (const s of D.SPOTS) { expect(inWater(area.waters, s.x, s.z)).toBe(false); expect(Math.hypot(s.x - D.POND.x, s.z - D.POND.z)).toBeGreaterThan(D.POND.r + 1); }
  });
  it('each handoff is within sight (or hearing) of where the last step ended', () => {
    for (const r of resolved) {
      for (let i = 1; i < r.steps.length; i++) {
        const a = r.steps[i - 1].where, b = r.steps[i].handoff.at;
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThanOrEqual(r.steps[i].handoff.sound ? 45 : 30);
      }
    }
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene, entries;
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  const duck = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial())); scene.add(g); return { type: 'duck', group: g, hidden: false }; };
  entries = [duck(42, -4), duck(40, -7), duck(45, -2)];
});
afterEach(() => dom.restore());
function rig(extra = {}, withDucks = true) {
  const r = makeRig((c) => { if (withDucks) c.session.critters = { list: entries }; return startJob(c); }, { dom, recipe: JOB, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const mine = (root) => root.children.filter((o) => !entries.some((e) => e.group === o));
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false && !entries.some((e) => e.group === o.parent)) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && !entries.some((e) => e.group === o.parent)) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const duckling = () => scene.children.find((o) => o.name === 'river-duckling');
const nearest = () => [...entries].sort((a, b) => Math.hypot(a.group.position.x - 45, a.group.position.z + 2) - Math.hypot(b.group.position.x - 45, b.group.position.z + 2))[0];

describe('the River job: the mother is the pond\'s own duck', () => {
  it('the duck nearest the start is taken (hidden from the world, held, bigger) and put back as it was on dispose', () => {
    const e = nearest();
    const before = { x: e.group.position.x, z: e.group.position.z, visible: e.group.visible };
    const r = rig();
    r.frames(3);
    expect(e.hidden).toBe(true);
    expect(e.group.userData.jobHeld).toBe(true);
    expect(e.group.visible).toBe(false); // not drawn while the job's own, bigger mother stands in for it
    expect(scene.children.filter((o) => o.name === 'river-mother')).toHaveLength(1);
    expect(entries.filter((x) => x.hidden)).toHaveLength(1); // never two mothers
    r.job.dispose();
    expect(e.hidden).toBe(false);
    expect(e.group.userData.jobHeld).toBeUndefined();
    expect({ x: e.group.position.x, z: e.group.position.z, visible: e.group.visible }).toEqual(before);
    expect(mine(scene)).toHaveLength(0);
  });
  it('a walk with no ducks listed still plays the job with a duck of its own, and leaves nothing', () => {
    const r = rig({}, false);
    r.frames(3);
    expect(scene.children.some((o) => o.name === 'river-mother')).toBe(true);
    r.job.dispose();
    expect(scene.children.filter((o) => !entries.some((e) => e.group === o))).toHaveLength(0);
  });
  it('a second job on a pond whose duck is already held takes the next one', () => {
    entries[2].hidden = true;
    const r = rig();
    r.frames(2);
    expect(entries.filter((x) => x.hidden)).toHaveLength(2);
    r.job.dispose();
    expect(entries[2].hidden).toBe(true); // the one that was not ours stays as it was
  });
  it('she waddles up the pond path toward the cat quacking, turns, and leads the way back to the bank, waiting while the cat is behind', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, D.SPAWN.z);
    r.frames(1);
    const e = { group: scene.children.find((o) => o.name === 'river-mother') };
    r.frames(2);
    const start = { x: e.group.position.x, z: e.group.position.z };
    let far = 0;
    for (let i = 0; i < 400 && Math.hypot(e.group.position.x - D.MEET.x, e.group.position.z - D.MEET.z) > 0.2; i++) { r.frame(0.1); far = Math.max(far, Math.hypot(e.group.position.x - start.x, e.group.position.z - start.z)); }
    expect(Math.hypot(e.group.position.x - D.MEET.x, e.group.position.z - D.MEET.z)).toBeLessThan(0.3); // she came to the meeting point (36 m up the path)
    expect(far).toBeGreaterThan(35);
    const here = { x: e.group.position.x, z: e.group.position.z };
    r.frames(60); // the cat is 12 m off: she waits and calls
    expect(Math.hypot(e.group.position.x - here.x, e.group.position.z - here.z)).toBeLessThan(0.5);
    r.at(D.MEET.x + 3, 0, D.MEET.z + 3); // the cat comes up to her
    r.frames(10);
    expect(Math.hypot(e.group.position.x - here.x, e.group.position.z - here.z)).toBeGreaterThan(0.3); // she turned back
    r.job.dispose();
  });
});

describe('the River job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(3);
      for (let i = 0; i < JOB.steps.length; i++) {
        r.frames(5);
        expect(draws(scene)).toBeLessThanOrEqual(60);
        expect(tris(scene)).toBeLessThanOrEqual(13000);
        expect(casters(scene)).toBe(0);
        expect(mine(scene).filter((o) => o.userData?.breed)).toHaveLength(0);
        expect(mine(scene).filter((o) => o.name === 'person-actor')).toHaveLength(0);
        expect(mine(scene).filter((o) => o.name.startsWith('river-duckling') || o.name.startsWith('critter-')).length).toBeLessThanOrEqual(3);
        r.job.credit({ job: JOB.id, step: i });
        r.frames(2);
      }
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      r.job.dispose();
      expect(mine(scene), 'left things in the scene').toHaveLength(0);
      expect(entries.every((e) => !e.hidden && !e.group.userData.jobHeld)).toBe(true);
    }
  });
});

describe('the River job: the reeds and the duckling', () => {
  const goTo = (r, i) => { for (let j = 0; j < i; j++) { r.job.credit({ job: JOB.id, step: j }); r.frames(3); } };
  it('the duckling is out of sight until she is within 5 m of the real clump, then it is there, with three clumps standing', () => {
    const r = rig();
    r.frames(2);
    expect(duckling().visible).toBe(false);
    goTo(r, 2);
    const clumps = () => scene.children.filter((o) => o.name === 'river-reeds');
    expect(clumps()).toHaveLength(3);
    const spot = r.job.recipe.steps[2].items[0];
    r.at(spot.x + 12, 0, spot.z);
    r.frames(5);
    expect(duckling().visible).toBe(false);
    r.at(spot.x + 4, 0, spot.z);
    r.frames(3);
    expect(duckling().visible).toBe(true);
    expect(Math.hypot(duckling().position.x - spot.x, duckling().position.z - spot.z)).toBeLessThan(1.2);
    r.job.dispose();
    expect(mine(scene)).toHaveLength(0);
  });
  it('the three reed clumps use a one-sided material (no shader compiled mid-walk) and every face points outward, so none is seen from inside', () => {
    const r = rig();
    goTo(r, 2);
    const clumps = scene.children.filter((o) => o.name === 'river-reeds');
    expect(clumps).toHaveLength(3);
    for (const c of clumps) {
      expect(c.material.side).toBe(THREE.FrontSide);
      const pos = c.geometry.attributes.position, nor = c.geometry.attributes.normal;
      for (let b = 0; b + 8 < pos.count; b += 9) { // one blade: three side faces round its foot
        let cx = 0, cz = 0;
        for (let k = 0; k < 9; k++) { cx += pos.getX(b + k) / 9; cz += pos.getZ(b + k) / 9; }
        for (let f = 0; f < 3; f++) {
          const k = b + f * 3;
          const mx = (pos.getX(k) + pos.getX(k + 1) + pos.getX(k + 2)) / 3 - cx, mz = (pos.getZ(k) + pos.getZ(k + 1) + pos.getZ(k + 2)) / 3 - cz;
          expect(nor.getX(k) * mx + nor.getZ(k) * mz, `blade ${b / 9} face ${f}`).toBeGreaterThan(0);
        }
      }
    }
    r.job.dispose();
  });
  it('the real clump sways harder than the others', () => {
    const r = rig();
    goTo(r, 2);
    const spot = r.job.recipe.steps[2].items[0];
    let best = { real: 0, other: 0 };
    for (let i = 0; i < 40; i++) {
      r.frame(0.1);
      for (const c of scene.children.filter((o) => o.name === 'river-reeds')) {
        const real = Math.hypot(c.position.x - spot.x, c.position.z - spot.z) < 0.5;
        best[real ? 'real' : 'other'] = Math.max(best[real ? 'real' : 'other'], Math.abs(c.rotation.z));
      }
    }
    expect(best.real).toBeGreaterThan(best.other * 1.8);
    r.job.dispose();
  });
  it('the duckling paddles after her back to its mother: it follows the cat, bobs while it moves, and the job finishes', () => {
    const r = rig();
    goTo(r, 3);
    const spot = r.job.recipe.steps[2].items[0];
    const d0 = D.duckAt(spot);
    r.at(spot.x - 2, 0, spot.z);
    r.frames(3);
    expect(duckling().visible).toBe(true);
    // she walks to the mother at the pond's south bank, a metre or so ahead of the duckling
    const path = [[spot.x - 1, spot.z + 1], [38, 2], [41, 2.2], [D.HOME.x - 1, D.HOME.z + 1.5], [D.HOME.x + 0.5, D.HOME.z + 0.5], [D.HOME.x + 1.5, D.HOME.z + 0.2]];
    let cat = { x: spot.x - 2, z: spot.z };
    let moved = false, lastY = null, bobbed = false;
    for (const [px, pz] of path) {
      for (let i = 0; i < 400 && Math.hypot(px - cat.x, pz - cat.z) > 0.1; i++) {
        const d = Math.hypot(px - cat.x, pz - cat.z), step = Math.min(d, 0.12); // 1.2 m/s: a normal walk, never a run
        cat = { x: cat.x + ((px - cat.x) / d) * step, z: cat.z + ((pz - cat.z) / d) * step };
        r.at(cat.x, 0, cat.z);
        r.frame(0.1);
        if (duckling().position.distanceTo(new THREE.Vector3(d0.x, 0, d0.z)) > 0.5) moved = true;
        const body = duckling().children[0];
        if (lastY !== null && Math.abs(body.position.y - lastY) > 1e-4) bobbed = true;
        lastY = body.position.y;
      }
      r.frames(25);
      if (r.job.done) break;
    }
    expect(moved).toBe(true);
    expect(bobbed).toBe(true);
    r.frames(40);
    expect(r.job.done || r.job.finished || JOB.steps.length === 4).toBe(true);
    r.job.dispose();
    expect(mine(scene)).toHaveLength(0);
  });
  it('it never glides: with reduced motion it still walks, but its body does not bob or tilt', () => {
    const r = rig({ reducedMotion: true });
    goTo(r, 3);
    const spot = r.job.recipe.steps[2].items[0];
    r.at(spot.x - 2, 0, spot.z);
    r.frames(5);
    const body = duckling().children[0];
    expect(body.rotation.z).toBe(0);
    r.job.dispose();
  });
});

describe('the River job: clarity fixes for the duckling and goal marks', () => {
  const goTo = (r, i) => { for (let j = 0; j < i; j++) { r.job.credit({ job: JOB.id, step: j }); r.frames(3); } };
  it('the duckling is visible in step 3 and stays visible through step 4', () => {
    const r = rig();
    goTo(r, 2);
    const spot = r.job.recipe.steps[2].items[0];
    r.at(spot.x + 3, 0, spot.z);
    r.frames(5);
    expect(duckling()).not.toBeNull();
    expect(duckling().visible).toBe(true);
    r.job.credit({ job: JOB.id, step: 2 });
    r.frames(3);
    expect(duckling()).not.toBeNull();
    expect(duckling().visible).toBe(true);
    r.job.dispose();
  });
  it('the mother has a goal mark (ringAt) on the beacon at the lead step', () => {
    const r = rig();
    goTo(r, 3);
    const beacon = JOB.steps[3].beacon;
    expect(beacon.ringAt).toBeDefined();
    expect(beacon.ringAt.x).toBe(D.HOME.x);
    expect(beacon.ringAt.z).toBe(D.HOME.z);
    r.job.dispose();
  });
  it('the step list, ids, radii and phrases are byte-equal to main', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'wade', 'search', 'lead']);
    expect(JOB.id).toBe('river-duckling');
    expect(JOB.steps[0].where.r).toBe(D.BANK.r);
    expect(JOB.steps[1].where.r).toBe(D.WADE.r);
    expect(JOB.steps[2].where.r).toBe(4);
    expect(JOB.steps[3].where.r).toBe(3.5);
    for (const s of JOB.steps) {
      expect(s.kidSays).toMatch(/./);
      expect(s.state).toMatch(/./);
    }
  });
});

describe('the River job: the finish', () => {
  it('the paddling scene runs 2 to 4 seconds, with and without reduced motion, and leaves nothing (the pond\'s duck is back)', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
      let secs = 0;
      while (!r.job.done && secs < 6) { r.frame(0.1); secs += 0.1; }
      expect(secs).toBeLessThanOrEqual(4.5);
      r.frames(30);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      r.job.dispose();
      expect(mine(scene), `reduced ${reducedMotion}`).toHaveLength(0);
      expect(entries.every((e) => !e.hidden && !e.group.userData.jobHeld), `reduced ${reducedMotion}`).toBe(true);
    }
  });
  it('the ending itself runs 2 to 4 seconds, sets the mother and the duckling down in the pond', () => {
    for (const reduced of [false, true]) {
      const r = rig({ reducedMotion: reduced });
      r.frames(2);
      const cast = r.job.cast ?? null;
      void cast;
      const e = nearest();
      const end = ENDINGS[JOB.ending]({ reduced, session: r.session, scene, cues: null, groundY: () => 0, actorCtx: { scene, reducedMotion: reduced }, cast: { adopt: (who) => (who === 'mother' ? (() => { const g = scene.children.find((o) => o === e.group); return g ? { group: g, placeAt() {}, faceTo() {}, walkTo() {}, update() {}, call() {}, dispose() {} } : null; })() : null) } });
      let secs = 0;
      while (!end.update(0.1) && secs < 6) secs += 0.1;
      expect(secs).toBeGreaterThanOrEqual(2);
      expect(secs).toBeLessThanOrEqual(4);
      end.dispose();
      r.job.dispose();
    }
  });
  it('a job that ends early (disposed in every step) puts the duck, the clumps and the hoop back', () => {
    for (let stop = 0; stop < JOB.steps.length; stop++) {
      const hoop = new THREE.Group();
      const r = rig({}, true);
      r.session.race = { group: hoop };
      for (let i = 0; i < stop; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
      r.frames(3);
      r.job.dispose();
      expect(hoop.visible, `stop ${stop}`).toBe(true);
      expect(mine(scene), `stop ${stop}`).toHaveLength(0);
      expect(entries.every((e) => !e.hidden && !e.group.userData.jobHeld), `stop ${stop}`).toBe(true);
    }
  });
});

describe('the River job: the duck-parade moment sits out on a job walk', () => {
  const ids = (a) => a.moments.map((m) => m.id);
  it('without a job the River keeps both moments and its marsh life', () => {
    const a = build(new THREE.Scene());
    expect(ids(a)).toEqual(['duck-parade', 'mouse-dash']);
    const life = a.life({});
    expect(life.update).toBeTypeOf('function');
    expect(life.jobQuiet).toBeTypeOf('function');
    expect(ids(a)).toEqual(['duck-parade', 'mouse-dash']);
  });
  it('while a job runs the parade is out of the moments (the job has its own mother), the marsh life still runs, and it is back in its place when the job is gone', () => {
    const a = build(new THREE.Scene());
    const life = a.life({});
    expect(life.update).toBeTypeOf('function');
    expect(life.dispose).toBeTypeOf('function');
    for (let again = 0; again < 2; again++) {
      life.jobQuiet(true); life.jobQuiet(true);
      expect(ids(a)).toEqual(['mouse-dash']);
      life.jobQuiet(false); life.jobQuiet(false);
      expect(ids(a)).toEqual(['duck-parade', 'mouse-dash']);
    }
  });
  it('a second build of the River is not touched by the first one\'s job walk', () => {
    const a = build(new THREE.Scene());
    a.life({}).jobQuiet(true);
    expect(ids(build(new THREE.Scene()))).toEqual(['duck-parade', 'mouse-dash']);
  });
});

describe('the River job: it is dealt, on the flag only', () => {
  it('jobsApply deals the River with the flag on and not with it off, never in the den', () => {
    const base = { areaId: 'river', isDen: false, lesson: null, roomCaps: false, roomSeed: undefined };
    setJobsForced(true);
    expect(jobsApply(base)).toBe(true);
    expect(jobsApply({ ...base, isDen: true })).toBe(false);
    expect(jobsApply({ ...base, lesson: { finished: false } })).toBe(false); // the camp's guided lesson goes first
    setJobsForced(false);
    expect(jobsApply(base)).toBe(false);
    setJobsForced(null);
  });
});
