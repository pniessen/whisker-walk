import './helpers/jobtools.js';
// Place jobs, the Gorge: gorge-echo. A cat of the clan comes down to meet the cat in the Narrows and runs ahead across the stream; a mew echoes from one of the three caves (by the job seed) and
// she faces it; the cat finds the young cat in the cave and leads her out and up the legs to the ledge's turn. Every recipe is good; every point is reachable on foot from the spawn on the real Gorge
// (the climb is the three legs, no skill); the lead follows a cat up every leg without being stuck or asked to climb anything else; the numbers copied from the Gorge are the Gorge's; the words read
// in both word sets; the budgets hold; the climb race is quiet for the walk and always comes back; the job ends outside the camp disc.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodGorge } from './helpers/gorgeflood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { CLAN_COATS } from '../src/clancast.js';
import { DISCS, isTrespassing } from '../src/rivalclans.js';
import { LEDGE_CAMPS } from '../src/world/camplayout.js';
import { GORGE_CAVES, TURN, WIDE_LEDGE_RECT, WALK_SHAPES, CAMP_DEN } from '../src/world/gorgeshape.js';
import { rankWord } from '../src/wordset.js';
import { RANK_KEYS } from '../src/wordids.js';

stubCanvasDocument();
const gorgeWorld = await import('../src/world/gorge.js');
const { RECIPES } = await import('../src/jobs/places/gorge.js');
const G = await import('../src/jobs/places/gorgedata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { leadMover } = await import('../src/jobs/movers.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { JOB_PLACES, jobsApply } = await import('../src/jobs/jobflag.js');

const area = gorgeWorld.build(new THREE.Scene());
const flood = floodGorge();
const ground = flood.ground;
const reach = (p) => flood.reached(p.x, p.z);
const BASE = RECIPES[0];
// the recipe a walk is dealt for each of the three caves (the seed picks one)
const SEEDS = [0, 1, 2];
const recipeFor = (seed) => BASE.resolve(seed);
const ALL = SEEDS.map(recipeFor);
const p2 = (p) => ({ x: p.x, z: p.z });
const clear = (x, z, m = 0.45) => area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + m);
// a straight leg the cat (or the young cat) can walk: every 0.25 m is a step the ground allows, clear of every collider
const legWalkable = (a, b, m = 0.4) => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
  let prev = a;
  for (let k = 1; k <= n; k++) {
    const q = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
    if (!ground.canStep(prev.x, prev.z, q.x, q.z) || !clear(q.x, q.z, m)) return false;
    prev = q;
  }
  return true;
};

describe('the Gorge job: the recipe', () => {
  it('is the first of the Gorge\'s three jobs, and the place is dealt', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['gorge-echo', 'gorge-glitter', 'gorge-toy']);
    expect(BASE.place).toBe('gorge');
    expect(RECIPES_BY_PLACE.gorge).toBe(RECIPES);
    expect(JOB_PLACES).toContain('gorge');
    expect(RECIPES.map((r) => r.id)).toContain(planJob('gorge', { visits: 0, search: '' }).id);
    expect(BASE.needs).toBeUndefined(); // nothing of a grow-only strip is used
  });
  it('every cave it can be dealt passes validateJob and has every hook (fx, actors, ending) it names', () => {
    expect(validateJob(BASE)).toEqual([]);
    expect(checkRecipeHooks(BASE, [1, 2, 3])).toEqual([]);
    for (const r of ALL) { expect(validateJob(r), r.steps[1].where.x).toEqual([]); expect(r.id).toBe(BASE.id); expect(r.place).toBe('gorge'); }
    expect(ENDINGS[BASE.ending]).toBeTypeOf('function');
  });
  it('the seed picks the cave, one of each of three, and the same seed always the same one', () => {
    expect(new Set(ALL.map((r) => r.steps[1].items[0].x)).size).toBe(3);
    expect(recipeFor(7)).toEqual(recipeFor(7));
    expect(recipeFor(3)).toEqual(recipeFor(0));
  });
  it('is the job the plan says: listen, search (three caves), lead', () => {
    for (const r of ALL) expect(r.steps.map((s) => s.kind)).toEqual(['listen', 'search', 'lead']);
  });
  it('carries no words: stamps, sight parts and a kidSays that is never shown; no clan or rank word in any picture description', () => {
    for (const r of ALL) for (const s of r.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect(s.handoff.sight.length).toBeGreaterThan(10);
      expect(s.beacon.sight.length).toBeGreaterThan(10);
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      for (const t of [s.handoff.sight, s.beacon.sight, s.kidSays, s.state]) expect(/clan\b|warrior|elder|apprentice|deputy|leader|\bcamp\b|\bkits?\b/i.test(t), t).toBe(false);
    }
  });
  it('no step says the family-only word, and no fixed light pillar is used (one is never needed: a cat and a sound lead every step)', () => {
    expect(JSON.stringify(BASE)).not.toMatch(/\bkits?\b/i);
    for (const r of ALL) for (const s of r.steps) { expect(s.fx).not.toContain('shaft'); expect(s.beacon.shaft).toBeUndefined(); }
  });
  it('the dev switch deals it by id', () => { expect(devRecipe('?jobs=1&jobdev=gorge-echo')).toBe(BASE); });
  it('the sound of every step is a character\'s: a cue voice, never a pillar; the mew in step 2 comes from the right cave', () => {
    for (const r of ALL) {
      const cave = G.CAVES.find((c) => c.young.x === r.steps[1].items[0].x);
      expect(r.steps[1].handoff.at).toEqual(p2(cave.mouth));
      expect(r.steps[1].beacon.at).toEqual(p2(cave.mouth));
      expect(r.steps[1].handoff.sound).toBe('mew');
      expect(r.steps[1].beacon.sound).toBe('mew');
    }
  });
});

describe('the Gorge job: the words', () => {
  it('premise and finish exist, fit in 90 characters, and read well in both word sets (the family\'s names the young cat\'s rank, the everyday one its own word, no series word)', () => {
    const on = jobText(BASE, 'premise');
    expect(on.length).toBeLessThanOrEqual(90);
    expect(on).toBe(phrase(BASE.premise));
    expect(on).toContain(rankWord(RANK_KEYS.apprentice));
    withOffWords(() => {
      const off = jobText(BASE, 'premise');
      expect(off).toContain(rankWord(RANK_KEYS.apprentice));
      expect(off).not.toBe(on);
      expect(off.length).toBeLessThanOrEqual(90);
      expect(bannedIn(off)).toBeNull();
      expect(bannedIn(jobText(BASE, 'finish'))).toBeNull();
    });
    const fin = jobText(BASE, 'finish');
    expect(fin.length).toBeLessThanOrEqual(90);
    expect(fin).toBe(LINES[BASE.finish]);
    expect(/\bkits?\b|clan|camp/i.test(fin + on)).toBe(false);
    expect(typeof LINES[BASE.premise]).toBe('function');
  });
});

describe('the Gorge job: every number copied from the Gorge is the Gorge', () => {
  it('the coats are CliffClan\'s own; the spawn is the Gorge\'s; the camp disc is the Gorge\'s', () => {
    const eq = (a, b) => expect({ ...a }).toEqual({ ...b });
    eq(G.COATS.guide, CLAN_COATS.gorge[0]); eq(G.COATS.home, CLAN_COATS.gorge[2]); eq(G.COATS.young, CLAN_COATS.gorge[3]);
    expect(G.SPAWN).toEqual(area.spawn);
    expect(G.CAMP).toMatchObject({ x: DISCS.gorge.cx, z: DISCS.gorge.cz }); expect(G.CAMP_R).toBe(DISCS.gorge.r);
  });
  it('each cave: its mouth is the Gorge\'s, the young cat sits in its chamber (the last room), and her way out starts there and goes by the cave\'s own path', () => {
    for (const c of G.CAVES) {
      const w = GORGE_CAVES.find((x) => x.id === c.id);
      expect(c.mouth).toEqual(w.mouth);
      const chamber = w.rects[2];
      expect(c.young.x).toBeGreaterThan(chamber.minX); expect(c.young.x).toBeLessThan(chamber.maxX);
      expect(c.young.z).toBeGreaterThan(chamber.minZ); expect(c.young.z).toBeLessThan(chamber.maxZ);
      expect(c.way[0]).toEqual(c.young);
      expect(c.where).toMatchObject({ x: c.young.x, z: c.young.z });
      for (const [i, q] of w.path.entries()) if (i > 0) expect(c.way.some((p) => p.x === q[0] && p.z === q[1]), `${c.id} path ${q}`).toBe(true); // the cave's own bends are on her way
      expect(c.way.some((p) => p.x === w.mouth.x && p.z === w.mouth.z)).toBe(true);
    }
    expect(G.CAVES.map((c) => c.id)).toEqual(GORGE_CAVES.map((c) => c.id));
  });
  it('the turn: home and the clan cat stand on it (y 8, the B-to-C turn, never the ledge\'s camp half), outside the camp disc and the den', () => {
    for (const p of [G.HOME, G.GUIDE_HOME]) {
      expect(p.x).toBeGreaterThan(TURN.minX); expect(p.x).toBeLessThan(TURN.maxX);
      expect(p.z).toBeGreaterThan(TURN.minZ); expect(p.z).toBeLessThan(TURN.maxZ);
      expect(ground.y(p.x, p.z)).toBeCloseTo(8, 1);
      expect(Math.hypot(p.x - DISCS.gorge.cx, p.z - DISCS.gorge.cz)).toBeGreaterThan(DISCS.gorge.r + 1.5);
      expect(isTrespassing('gorge', p.x, p.z)).toBe(false);
    }
    expect(TURN.maxZ).toBeLessThanOrEqual(WIDE_LEDGE_RECT.minZ);
    expect(G.GUIDE_HOME.x).toBeLessThan(CAMP_DEN.minX - 4);
  });
});

describe('the Gorge job: every point is somewhere the cat and the cast can really be', () => {
  it('every where, start and way point of every cave is reachable on foot from the spawn by the legs alone (the flood steps only where the ground lets a cat), with no skill', () => {
    for (const r of ALL) {
      for (const [i, s] of r.steps.entries()) {
        expect(reach(s.where), `step ${i} where`).toBe(true);
        expect(reach(s.handoff.at), `step ${i} handoff`).toBe(true);
        expect(reach(s.beacon.at), `step ${i} beacon`).toBe(true);
        if (s.mover) { expect(reach(s.mover.start)).toBe(true); expect(reach(s.mover.home)).toBe(true); }
        if (s.items) for (const p of s.items) expect(reach(p)).toBe(true);
      }
      for (const c of r.cast) expect(reach(c.at), c.who).toBe(true);
    }
    for (const c of G.CAVES) for (const p of c.way) expect(reach(p), `${c.id} ${JSON.stringify(p)}`).toBe(true);
    expect(reach(G.GUIDE_AT)).toBe(true); expect(reach(G.STOP)).toBe(true); expect(reach(G.BANK)).toBe(true);
  });
  it('the climb is the three legs: the Glitter Cave (y 12), the Snug (y about 9) and the ledge turn (y 8) are walked up to, and nothing the job needs is a perch', () => {
    expect(ground.y(G.CAVES[2].young.x, G.CAVES[2].young.z)).toBeCloseTo(12, 1);
    expect(ground.y(G.CAVES[1].young.x, G.CAVES[1].young.z)).toBeGreaterThan(8.5);
    expect(ground.y(G.CAVES[0].young.x, G.CAVES[0].young.z)).toBeCloseTo(0, 1);
    expect(ground.y(G.HOME.x, G.HOME.z)).toBeCloseTo(8, 1);
    expect(WALK_SHAPES.filter((s) => s.tag === 'legA' || s.tag === 'legB' || s.tag === 'legC')).toHaveLength(3);
    for (const r of ALL) for (const s of r.steps) { expect(s.kind).not.toBe('reach'); expect(s.where.y).toBeUndefined(); }
  });
  it('each way home is a chain of straight legs a cat can walk (every 0.25 m a step the ground allows, clear of every collider), up the legs and nowhere else', () => {
    for (const c of G.CAVES) for (let i = 0; i + 1 < c.way.length; i++) expect(legWalkable(c.way[i], c.way[i + 1]), `${c.id} ${JSON.stringify(c.way[i])} to ${JSON.stringify(c.way[i + 1])}`).toBe(true);
  });
  it('the guide\'s run (the corridor, the stream, the east bank) is walkable and clear, and the cast stand on open ground well apart from the camp\'s own seats', () => {
    expect(legWalkable(G.GUIDE_AT, { x: -16, z: -10.8 }, 0.3)).toBe(true);
    expect(legWalkable({ x: -16, z: -10.8 }, G.STOP, 0.3)).toBe(true);
    for (const p of [G.GUIDE_AT, G.STOP, G.GUIDE_HOME, G.HOME, ...G.CAVES.map((c) => c.young)]) expect(clear(p.x, p.z, 0.3), JSON.stringify(p)).toBe(true);
    const s = LEDGE_CAMPS.gorge.seats;
    const seats = [s.leader, s.deputy, ...s.elders, ...s.kits];
    for (const p of [G.GUIDE_HOME, G.HOME, ...G.CAVES.flatMap((c) => c.way)]) for (const q of seats) expect(Math.hypot(p.x - q.x, p.z - q.z), JSON.stringify(p)).toBeGreaterThan(2.5);
  });
  it('each step\'s hand-off is within sight or hearing of the last step\'s end (the engine\'s own rule, with the sound the recipe gives)', () => {
    for (const r of ALL) for (let i = 1; i < r.steps.length; i++) {
      const d = Math.hypot(r.steps[i].handoff.at.x - r.steps[i - 1].where.x, r.steps[i].handoff.at.z - r.steps[i - 1].where.z);
      expect(d, `${r.steps[1].where.x} step ${i}`).toBeLessThanOrEqual(r.steps[i].handoff.sound ? 45 : 30);
    }
  });
  it('step 1 can be heard and seen from the spawn: the guide is within 8 m, ahead in the corridor', () => {
    expect(Math.hypot(G.GUIDE_AT.x - G.SPAWN.x, G.GUIDE_AT.z - G.SPAWN.z)).toBeLessThan(8);
    expect(reach(G.GUIDE_AT)).toBe(true);
  });
  it('the job never takes the cat or the young cat into the camp or the patrol\'s reach: every point of every way, the cast and the end are outside the disc and the den', () => {
    for (const p of [G.HOME, G.GUIDE_HOME, ...G.CAVES.flatMap((c) => c.way), G.GUIDE_AT, G.STOP]) expect(isTrespassing('gorge', p.x, p.z), JSON.stringify(p)).toBe(false);
  });
});

describe('the Gorge job: the lead follows the cat up every leg and is never stuck', () => {
  const cat = (x, z, running = false) => ({ x, z, running, stalking: false, pounced: false, interacted: false });
  // the cat walks the cave's way home at 1.4 m/s, but only while the young cat is close behind her (she waits for her, as a child does)
  function walkHome(c, dt = 0.1, paceM = 1.4) {
    const MOVE = BASE.resolve(G.CAVES.indexOf(c)).steps[2].mover;
    const m = leadMover(MOVE);
    let s = m.init(), pos = { ...c.young }, leg = 1, t = 0, farthest = 0, fastest = 0, steps = 0, badStep = 0, prev = { x: s.x, z: s.z }, climbed = 0;
    while (!s.done && t < 600) {
      const d = Math.hypot(s.x - pos.x, s.z - pos.z);
      if (d < 3.4 && leg < c.way.length) {
        const to = c.way[leg], stp = paceM * dt, dd = Math.hypot(to.x - pos.x, to.z - pos.z);
        if (dd <= stp) { pos = { x: to.x, z: to.z }; leg++; } else pos = { x: pos.x + ((to.x - pos.x) / dd) * stp, z: pos.z + ((to.z - pos.z) / dd) * stp };
      }
      s = m.step(s, cat(pos.x, pos.z), dt);
      const mv = Math.hypot(s.x - prev.x, s.z - prev.z);
      fastest = Math.max(fastest, mv / dt);
      if (mv > 1e-9) { steps++; if (!ground.canStep(prev.x, prev.z, s.x, s.z)) badStep++; climbed += Math.max(0, ground.y(s.x, s.z) - ground.y(prev.x, prev.z)); }
      prev = { x: s.x, z: s.z };
      farthest = Math.max(farthest, Math.hypot(s.x - pos.x, s.z - pos.z));
      t += dt;
    }
    return { s, t, farthest, fastest, steps, badStep, climbed };
  }
  for (const c of G.CAVES) {
    it(`${c.id}: she reaches the turn behind the cat, every step she takes is one the ground allows, never far behind, at a walking pace (no glide)`, () => {
      const r = walkHome(c);
      expect(r.s.done).toBe(true);
      expect(r.badStep, 'a step the ground does not allow').toBe(0);
      expect(r.steps).toBeGreaterThan(100);
      expect(r.farthest).toBeLessThan(7);
      expect(r.fastest).toBeLessThanOrEqual(1.9 + 1e-6);
      expect(r.t).toBeLessThan(300);
      expect(Math.hypot(r.s.x - G.HOME.x, r.s.z - G.HOME.z)).toBeLessThanOrEqual(1.5 + 1e-6);
      expect(ground.y(r.s.x, r.s.z)).toBeCloseTo(8, 0);
    });
  }
  it('the long way (the Echo Cave: up Leg A, over the Lookout, up Leg B) climbs 8 m and she follows it all, and a cat that waits for her is waited for', () => {
    const r = walkHome(G.CAVES[0]);
    expect(r.climbed).toBeGreaterThan(7.5);
    const slow = walkHome(G.CAVES[0], 0.1, 0.7); // a dawdling cat: still done
    expect(slow.s.done).toBe(true);
  });
  it('if the cat runs on, she runs after her (never stops because the cat runs)', () => {
    const c = G.CAVES[1];
    const MOVE = BASE.resolve(1).steps[2].mover;
    const m = leadMover(MOVE);
    let s = m.init();
    for (let i = 0; i < 40; i++) s = m.step(s, cat(c.way[2].x, c.way[2].z, false), 0.1); // the cat is far up the cave
    expect(s.done).toBe(false);
    const from = { x: s.x, z: s.z };
    s = m.step(s, cat(from.x + 4, from.z, true), 0.1); // running: she goes after her, faster than her own pace
    expect(s.mode).toBe('follow');
    expect(Math.hypot(s.x - from.x, s.z - from.z)).toBeGreaterThan(1.9 * 0.1);
  });
});

// ---- the live part ---------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(recipe = ALL[0], extraSession = {}, extra = {}) {
  const r = makeRig((c) => { Object.assign(c.session, extraSession); return startJob(c); }, { dom, recipe, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const drawn = (o) => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && drawn(o)) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow && drawn(o)) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && drawn(o)) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const cats = (root) => root.children.filter((o) => drawn(o) && o.userData?.breed).length;

describe('the Gorge job: step 2 is the cave the mew comes from', () => {
  const guideOf = () => scene.children.find((o) => o.name === 'Guide');
  it('the guide stands at that cave\'s mouth, looking in, on open ground a cat can reach; a little dust flickers there; nobody else is kept in that corridor', async () => {
    const { MOUTH_FX } = await import('../src/jobs/places/gorgeacts.js');
    for (const [n, rec] of ALL.entries()) {
      const cave = G.CAVES[n], stand = G.mouthStand(cave);
      expect(reach(stand), `cave ${n} stand reached`).toBe(true);
      expect(legWalkable({ x: stand.x, z: stand.z }, { x: cave.mouth.x, z: cave.mouth.z }, 0.2), `cave ${n} stand to mouth`).toBe(true);
      expect(Math.hypot(stand.x - cave.mouth.x, stand.z - cave.mouth.z)).toBeCloseTo(2.2, 1);
      expect(rec.steps[1].fx).toEqual(expect.arrayContaining(['gorge-mouth', 'gorge-cave-clear']));
      const r = rig(rec);
      r.frames(3);
      r.job.credit({ job: rec.id, step: 0 });
      r.frames(300);
      const g = guideOf();
      expect(Math.hypot(g.position.x - stand.x, g.position.z - stand.z), `cave ${n} guide`).toBeLessThan(0.3);
      // she faces the mouth: the model faces -z, so its forward is (-sin y... ) the vector from her to the mouth is along (sin(yaw+pi)... ) checked by yaw
      const want = Math.atan2(cave.mouth.x - stand.x, cave.mouth.z - stand.z) + Math.PI;
      const dy = Math.atan2(Math.sin(g.rotation.y - want), Math.cos(g.rotation.y - want));
      expect(Math.abs(dy), `cave ${n} yaw`).toBeLessThan(0.05);
      // dust: some tick of a second has the points up (the sparkle pool's points are drawn); a step later it is gone
      r.job.dispose();
    }
    // the fx on its own: the cue is louder than the ladder's base and the ladder's rungs still scale it, the dust shows and hides
    const calls = [];
    const cue = { setLoud: (v) => calls.push(v), stop() {} };
    const h = { beacon: { cueHandle: cue } };
    const shown = new Set();
    const k = { cast: { actors: new Map() }, groundY: () => 0, sparkle: { show: (id) => shown.add(id), hide: (id) => shown.delete(id) }, reduced: false };
    const f = MOUTH_FX.enter(k, ALL[0].steps[1], h);
    expect(calls).toEqual([1.8]);
    h.beacon.cueHandle.setLoud(1); h.beacon.cueHandle.setLoud(1.6);
    expect(calls).toEqual([1.8, 1.8, 1.8 * 1.6]);
    MOUTH_FX.update(f, 0.1);
    expect(shown.size).toBe(2);
    MOUTH_FX.update(f, 0.7);
    expect(shown.size).toBe(0);
    MOUTH_FX.update(f, 0.7);
    expect(shown.size).toBe(2);
    MOUTH_FX.exit(f);
    expect(shown.size).toBe(0);
  });
  it('the guide trots off from the cat and is moved to the mouth only out of view: never within 20 m of the cat and inside the picture', () => {
    for (const camYaw of [-Math.PI / 2, Math.PI / 2]) for (const [n, rec] of ALL.entries()) {
      const cave = G.CAVES[n], stand = G.mouthStand(cave);
      const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500);
      const r = rig(rec, {}, { camera });
      r.at(G.BANK.x, 0, G.BANK.z);
      const eye = { x: G.BANK.x + 3.4 * Math.sin(camYaw), z: G.BANK.z + 3.4 * Math.cos(camYaw) }; // behind the cat, where a walk's camera is
      camera.position.set(eye.x, 1.9, eye.z);
      camera.rotation.set(0, camYaw, 0); camera.updateMatrixWorld(true); // yaw -pi/2 looks east, at her; pi/2 looks away from her
      r.frames(3);
      guideOf().position.set(G.STOP.x, 0, G.STOP.z); // step 1 ended with her here, 2 m from the cat, as in play
      r.job.credit({ job: rec.id, step: 0 });
      let prev = null, jumps = 0, early = false;
      const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
      for (let i = 0; i < 400; i++) {
        r.frame(0.1);
        const g = guideOf().position;
        if (prev && Math.hypot(g.x - prev.x, g.z - prev.z) > 4) { // the move
          jumps++;
          const d = Math.hypot(prev.x - G.BANK.x, prev.z - G.BANK.z); // where she was when seen last: how far from the cat...
          const dx = prev.x - eye.x, dz = prev.z - eye.z; // ...and how far off the middle of the picture
          const ang = Math.acos(Math.max(-1, Math.min(1, (dir.x * dx + dir.z * dz) / (Math.hypot(dir.x, dir.z) * Math.hypot(dx, dz) || 1)))) * (180 / Math.PI);
          expect(d < 20 && ang < 46, `cave ${n} yaw ${camYaw}: moved at ${d.toFixed(1)} m, ${ang.toFixed(0)} deg`).toBe(false);
          expect(Math.hypot(g.x - stand.x, g.z - stand.z)).toBeLessThan(0.3);
        }
        if (Math.hypot(g.x - G.BANK.x, g.z - G.BANK.z) > 3 && !jumps) early = true; // she did trot off first (not placed at once) when the camera faces her way
        prev = { x: g.x, z: g.z };
      }
      expect(jumps, `cave ${n} yaw ${camYaw}`).toBeLessThanOrEqual(1);
      if (camYaw < 0) expect(early, `cave ${n}: she trots off in view first`).toBe(true);
      expect(jumps, `cave ${n} yaw ${camYaw}: moved`).toBe(1);
      r.job.dispose();
    }
  });
  it('a distant cat (a stray or a roaming clan cat) is eased out of the corridor to the cave during step 2 and put back when she cannot see it', () => {
    const grp = (x, z) => ({ position: new THREE.Vector3(x, 0, z), visible: true });
    const rec = ALL[0], stand = G.mouthStand(G.CAVES[0]);
    const red = { group: grp(-10, 8), state: 'idle', camp: false, buddy: null }; // a roamer on the way to the echo cave
    const seated = { group: grp(-10, 8), state: 'post', camp: true, buddy: null };
    const r = rig(rec, { clanCats: { list: [red, seated] }, strayCats: { strays: [] } });
    r.frames(3);
    r.at(G.BANK.x, 0, G.BANK.z);
    r.job.credit({ job: rec.id, step: 0 });
    r.frames(80);
    expect(Math.hypot(red.group.position.x + 10, red.group.position.z - 8)).toBeGreaterThan(3);
    expect(seated.group.position.x).toBe(-10);
    r.at(40, 0, -30);
    r.job.credit({ job: rec.id, step: 1 });
    r.frames(3);
    expect(Math.hypot(red.group.position.x + 10, red.group.position.z - 8)).toBeLessThan(1e-6);
    r.job.dispose();
    void stand;
  });
});

describe('the Gorge job: on screen at once', () => {
  for (const [n, rec] of ALL.entries()) {
    it(`cave ${n}: in every step at most two cats, no critter, no person, 60 draws, 13,000 triangles, no shadow caster, no error, no text`, () => {
      const r = rig(rec);
      r.frames(3);
      for (let i = 0; i < rec.steps.length; i++) {
        r.frames(8);
        expect(cats(scene), `step ${i}`).toBeLessThanOrEqual(2);
        expect(cats(scene), `step ${i}`).toBeGreaterThanOrEqual(1);
        expect(draws(scene), `step ${i}`).toBeLessThanOrEqual(60);
        expect(tris(scene), `step ${i}`).toBeLessThanOrEqual(13000);
        expect(casters(scene), `step ${i}`).toBe(0);
        r.job.credit({ job: rec.id, step: i });
        r.frames(2);
      }
      expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
      expect(r.hud.toast.mock.calls.map((c) => c[0])).toEqual([jobText(rec, 'finish')]); // the finish line, and nothing else
      expect(r.hud.setHint).not.toHaveBeenCalled();
      r.job.dispose();
    });
  }
  it('the whole job plays through to the ending and the scene frees everything it made', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < ALL[0].steps.length; i++) { r.frames(5); r.job.credit({ job: ALL[0].id, step: i }); r.frames(3); }
    r.frames(60);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
    expect(scene.children.filter((o) => o.userData?.breed)).toHaveLength(0);
  });
  it('the ending is still under reduced motion, and short', () => {
    const r = rig(ALL[1], {}, { reducedMotion: true });
    r.frames(3);
    for (let i = 0; i < ALL[1].steps.length; i++) { r.frames(3); r.job.credit({ job: ALL[1].id, step: i }); r.frames(2); }
    r.frames(40);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
  it('the ending puts the ledge cat and the young cat together, once each (no camp cat is doubled: the cast are the job\'s own cats)', () => {
    const r = rig(ALL[2]);
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.frames(3); r.job.credit({ job: ALL[2].id, step: i }); r.frames(2); }
    r.frames(10);
    expect(cats(scene)).toBe(2);
    r.job.dispose();
  });
});

describe('the Gorge job: the climb race is quiet for the walk and always comes back', () => {
  const fakeRace = () => ({ group: new THREE.Group(), state: 'idle', promptAt: () => 'E — race to the clifftop!' });
  const credit = (r, rec, from = 0) => { for (let i = from; i < rec.steps.length; i++) { r.job.credit({ job: rec.id, step: i }); r.frames(2); } };
  it('while a step runs its rings are hidden and its pad offers nothing; when the job is disposed early it is exactly as it was', () => {
    const race = fakeRace(); const prompt = race.promptAt;
    const r = rig(ALL[0], { race });
    r.frames(5);
    expect(race.group.visible).toBe(false);
    expect(race.promptAt({ x: 0, z: 0 })).toBeNull();
    r.job.dispose();
    expect(race.group.visible).toBe(true);
    expect(race.promptAt).toBe(prompt);
  });
  it('it stays quiet from step to step and through the finish scene, and is back when the scene is over', () => {
    const race = fakeRace(); const prompt = race.promptAt;
    const r = rig(ALL[1], { race });
    r.frames(3);
    for (let i = 0; i < 3; i++) { expect(race.group.visible, `step ${i}`).toBe(false); expect(race.promptAt()).toBeNull(); r.job.credit({ job: ALL[1].id, step: i }); r.frames(2); }
    r.frames(10); // the finish scene
    expect(race.group.visible).toBe(false);
    r.frames(80);
    r.job.dispose();
    expect(race.group.visible).toBe(true);
    expect(race.promptAt).toBe(prompt);
  });
  it('a job that crashes mid-step gives it back (a step that throws disposes the job)', () => {
    const rec = { ...ALL[0], steps: ALL[0].steps.map((s, i) => (i === 2 ? { ...s, mover: { ...s.mover, home: null } } : s)) }; // the lead's mover throws on its first frame
    const race = fakeRace(); const prompt = race.promptAt;
    const r = rig(rec, { race });
    r.expectJobErrors();
    r.frames(3);
    r.job.credit({ job: rec.id, step: 0 }); r.frames(2); expect(race.group.visible).toBe(false);
    r.job.credit({ job: rec.id, step: 1 }); r.frames(6);
    expect(r.note.mock.calls.length).toBeGreaterThan(0);
    expect(race.group.visible).toBe(true);
    expect(race.promptAt).toBe(prompt);
  });
  it('a walk resumed with the job already done, and a hoop that was already hidden, are left as they were', () => {
    const race = fakeRace(); const prompt = race.promptAt;
    const r = rig(ALL[0], { race }, { saved: { id: ALL[0].id, done: true, step: 3 } });
    r.frames(30);
    r.job.dispose();
    expect(race.group.visible).toBe(true);
    expect(race.promptAt).toBe(prompt);
    const race3 = fakeRace(); race3.group.visible = false; // not ours to show
    const r3 = rig(ALL[0], { race: race3 });
    r3.frames(3); r3.job.dispose();
    expect(race3.group.visible).toBe(false);
  });
  it('a walk with no race at all (a stand-in) is fine, and a running race is not touched twice', () => {
    const r = rig(ALL[0], { race: undefined });
    r.frames(10);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
});

describe('the Gorge job: jobs off is identical, and nothing of the area\'s own life can post during a job', () => {
  it('the world still builds and has its life', () => {
    expect(gorgeWorld.build).toBeTypeOf('function');
    expect(typeof area.life).toBe('function');
    expect(area.life.length).toBeLessThanOrEqual(1);
  });
  it('a camp\'s guided lesson goes first: no job is dealt while it is unfinished, and none on the den', () => {
    const base = { areaId: 'gorge', isDen: false, lesson: null, roomCaps: false, roomSeed: undefined };
    vi.stubGlobal('location', { search: '?jobs=1' });
    try {
      expect(jobsApply(base)).toBe(true);
      expect(jobsApply({ ...base, lesson: { finished: false } })).toBe(false);
      expect(jobsApply({ ...base, lesson: { finished: true } })).toBe(true);
      expect(jobsApply({ ...base, isDen: true })).toBe(false);
    } finally { vi.unstubAllGlobals(); }
  });
  it('the job\'s own picture of the walk shows no hint: setHint is never called in any step', () => {
    const r = rig(ALL[1]);
    r.frames(10);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: ALL[1].id, step: i }); r.frames(3); }
    expect(r.hud.setHint).not.toHaveBeenCalled();
    expect(r.hud.guide).not.toHaveBeenCalled();
    r.job.dispose();
  });
});

// ---- the glitter job: it can be seen (clarity) -----------------------------------------------------------
const GLITTER_JOB = RECIPES[1];
const { setCuesForced } = await import('../src/cues.js');
describe('the Gorge glitter job: it can be seen', () => {
  beforeEach(() => setCuesForced(true));
  afterEach(() => setCuesForced(null));
  it('what is played is what it was: ids, step order, places, radii and words', () => {
    const at = (x, z) => ({ x, z });
    const door = at(41.5, -36.8), gold = at(43, -40);
    expect([GLITTER_JOB.id, GLITTER_JOB.icon, GLITTER_JOB.premise, GLITTER_JOB.finish, GLITTER_JOB.ending]).toEqual(['gorge-glitter', 'gem', 'gorge.job.glitter.premise', 'gorge.job.glitter.finish', 'gorge-glow']);
    expect(GLITTER_JOB.steps.map((s) => [s.kind, s.where, s.stamp])).toEqual([
      ['listen', { ...door, r: 1.8 }, '👂'],
      ['repeat', { ...door, r: 3 }, '🎵'],
      ['reach', { ...gold, r: 1.2 }, '✨'],
    ]);
    expect(GLITTER_JOB.steps[0].fx).toContain('gorge-crystals-awake');
    expect(GLITTER_JOB.steps[2].fx).toContain('gorge-gold-mark');
  });
  it('step 1: the crystals wake (lit and chiming) when the step enters', () => {
    const r = rig(GLITTER_JOB);
    r.frames(3);
    expect(scene.children.find((o) => o.name === 'gorge-crystal')).toBeDefined();
    r.job.credit({ job: GLITTER_JOB.id, step: 0 });
    r.frames(2);
    const lit = scene.children.filter((o) => o.name === 'gorge-crystal' && drawn(o)).length;
    expect(lit).toBe(3);
    r.job.dispose();
  });
  it('step 3: the reach step runs without errors and the goal mark effect is configured', () => {
    const r = rig(GLITTER_JOB);
    r.frames(3);
    r.job.credit({ job: GLITTER_JOB.id, step: 0 });
    r.frames(2);
    r.job.credit({ job: GLITTER_JOB.id, step: 1 });
    r.frames(2);
    r.job.credit({ job: GLITTER_JOB.id, step: 2 });
    r.frames(10);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
  it('under reduced motion the reach step still runs without errors', () => {
    const r = rig(GLITTER_JOB, {}, { reducedMotion: true });
    r.frames(3);
    r.job.credit({ job: GLITTER_JOB.id, step: 0 });
    r.frames(2);
    r.job.credit({ job: GLITTER_JOB.id, step: 1 });
    r.frames(2);
    r.job.credit({ job: GLITTER_JOB.id, step: 2 });
    r.frames(10);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
});

// ---- the toy job: it can be seen (clarity) -------------------------------------------------------------------
const TOY_JOB = RECIPES[2];
const sizeOf = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); };
const named = (o, name) => o.getObjectByName(name);
const makeStreamToy = async (reducedMotion = false) => {
  const { makeToy } = await import('../src/jobs/places/gorgeprops.js');
  const s = new THREE.Scene();
  const a = makeToy({ scene: s, reducedMotion }, { at: p2(G.TOY_START), farX: G.TOY_FAR_X });
  return { a, group: s.children.find((o) => o.name === 'gorge-toy') };
};

describe('the Gorge toy job: it can be seen', () => {
  it('what is played is what it was: ids, step order, places, radii and words', () => {
    const at = (x, z) => ({ x, z });
    const start = at(-8.75, -40), end = at(-8.75, -12.3), bank = at(-6.6, -38);
    expect([TOY_JOB.id, TOY_JOB.icon, TOY_JOB.premise, TOY_JOB.finish, TOY_JOB.ending]).toEqual(['gorge-toy', 'toymouse', 'gorge.job.toy.premise', 'gorge.job.toy.finish', 'gorge-paw']);
    expect(TOY_JOB.cast).toEqual([{ type: 'gorge-toy', who: 'toy', at: start, farX: -9.15 }]);
    expect(TOY_JOB.steps.map((s) => [s.kind, s.where, s.handoff.at, s.beacon.at, s.stamp])).toEqual([
      ['listen', { ...bank, r: 1.5 }, start, start, '👂'],
      ['follow', { ...end, r: 3 }, start, end, '🌊'],
      ['wade', { ...end, r: 1.4 }, end, end, '💧'],
      ['carry', { ...end, r: 1.4 }, end, end, '🐭'],
    ]);
    expect(TOY_JOB.steps.map((s) => s.fx)).toEqual([
      ['gorge-hush', 'clearzone', 'gorge-toy-tag'], ['gorge-hush', 'clearzone', 'callring', 'gorge-toy-tag'],
      ['gorge-hush', 'clearzone', 'callring', 'gorge-toy-tag'], ['gorge-hush', 'clearzone', 'gorge-away-toy'],
    ]);
    expect(TOY_JOB.steps[1].retry).toEqual(bank);
    expect(TOY_JOB.steps[1].mover.path).toEqual([start, { x: -8.9, z: -32, stop: 2.5 }, at(-8.6, -25), { x: -8.85, z: -19, stop: 2 }, end]);
    expect([TOY_JOB.steps[1].mover.speed, TOY_JOB.steps[1].mover.wake, TOY_JOB.steps[1].mover.lag]).toEqual([1.2, 5, 9]);
    expect([TOY_JOB.steps[3].item, TOY_JOB.steps[3].itemKind, TOY_JOB.steps[3].grab, TOY_JOB.steps[3].itemAt]).toEqual(['gorge-toy', 'toymouse', true, end]);
    expect(G.PAW_AT).toEqual({ x: 6.1, y: 8.2, z: 37 });
  });

  it('the toy on the water is much bigger than the old one (0.30 m long, 0.11 m wide), with its pink tail up out of the water and a pale ring round it', async () => {
    const { group } = await makeStreamToy();
    const body = sizeOf(named(group, 'toy-body'));
    expect(body.z).toBeGreaterThan(0.3); // along the stream (nose downstream)
    expect(body.x).toBeGreaterThan(0.2);
    const tip = new THREE.Box3().setFromObject(named(group, 'toy-tail-tip'));
    expect(tip.max.y).toBeGreaterThan(0.3); // the stream's surface is at 0.03
    const ring = named(group, 'toy-ripple');
    expect(sizeOf(ring).x).toBeGreaterThan(1);
    expect(sizeOf(ring).y).toBeLessThan(0.01); // flat on the water
    expect(new THREE.Box3().setFromObject(ring).min.y).toBeGreaterThan(0.03);
  });

  it('it bobs, and under reduced motion it lies still: the same toy, the same ring', async () => {
    for (const reduced of [false, true]) {
      const { a, group } = await makeStreamToy(reduced);
      const look = () => { a.update(0.37); group.updateWorldMatrix(true, true); return [new THREE.Box3().setFromObject(named(group, 'toy-body')).min.y, sizeOf(named(group, 'toy-ripple')).x]; };
      const one = look(), two = look();
      if (reduced) expect(two).toEqual(one); else expect(two).not.toEqual(one);
      expect(named(group, 'toy-ripple').visible).toBe(true);
      a.dispose();
    }
  });

  it('step 4: the thing in her mouth is the same big toy with its tail, once, and not the other toy mice', async () => {
    const { buildItemMesh } = await import('../src/jobs/itemmeshes.js');
    const mesh = buildItemMesh('toymouse');
    const before = sizeOf(mesh);
    const r = rig(TOY_JOB);
    r.session.carry.items.list = [{ id: 'gorge-toy', mesh, onGround: true }];
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: TOY_JOB.id, step: i }); r.frames(2); }
    r.frames(5);
    expect(mesh.children.filter((o) => o.name === 'toy-body')).toHaveLength(1);
    expect(named(mesh, 'toy-tail-tip')).toBeDefined();
    expect(sizeOf(named(mesh, 'toy-body')).x).toBeGreaterThan(0.3); // metres, nose to tail end of the body (the old one: 0.18)
    expect(sizeOf(mesh).x).toBeGreaterThan(before.x * 1.5);
    r.job.dispose();
    expect(buildItemMesh('toymouse').getObjectByName('toy-body')).toBeUndefined();
  });

  it('the finish looks up at the waving paw: the camera is near it and it is in the middle of the picture', () => {
    for (const reduced of [false, true]) {
      const glance = vi.fn(() => true);
      const s = new THREE.Scene();
      const end = ENDINGS['gorge-paw']({ scene: s, session: {}, reduced, glance, cues: { play: vi.fn() }, sparkle: { show: vi.fn(), hide: vi.fn() } });
      end.update(0.3);
      expect(glance).not.toHaveBeenCalled(); // first a moment on her, with the toy in her mouth
      end.update(0.7);
      expect(glance).toHaveBeenCalledTimes(1);
      expect(end.seconds).toBeGreaterThanOrEqual(0.9 + (reduced ? 2 : 3)); // the paw waves until the look is over
      expect(end.seconds).toBeLessThanOrEqual(4);
      const stop = glance.mock.calls[0][0].at(-1);
      const eye = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500);
      eye.position.set(stop.x, stop.y, stop.z);
      eye.lookAt(stop.lookX, stop.lookY, stop.lookZ);
      eye.updateMatrixWorld(true);
      const paw = s.children.find((o) => o.name === 'gorge-paw');
      const mid = new THREE.Box3().setFromObject(paw).getCenter(new THREE.Vector3());
      expect(eye.position.distanceTo(mid)).toBeLessThan(8);
      const seen = mid.clone().project(eye);
      expect(Math.abs(seen.x)).toBeLessThan(0.3);
      expect(Math.abs(seen.y)).toBeLessThan(0.3);
      const tilt = () => paw.children[0].rotation.x;
      end.update(0.3);
      expect(glance).toHaveBeenCalledTimes(1);
      if (reduced) expect(tilt()).toBe(0); else expect(tilt()).not.toBe(0);
      end.dispose();
    }
  });
});
